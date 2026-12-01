// ========== META CONVERSIONS API (CAPI) CONTROLLER ==========
// Pixel-level CAPI integratsiyasi. App Review talab qilmaydi — Events Manager'dan olinadigan token bilan ishlaydi.
//
// Saqlash: crm_integration_config (platform='meta_capi')
//   - page_id      → Pixel ID (Dataset ID)
//   - access_token → CAPI Access Token (Events Manager → Pixel → Settings → Generate)
//   - extra_config → {
//       test_event_code,
//       api_version,
//       event_mapping: { lead_created: 'Lead', won: 'Purchase' },   // lead_created bo'sh bo'lsa — Lead yuborilmaydi
//       stage_events:  { "<stageId>": "EventNomi", ... },            // bosqichga o'tganda yuboriladigan event
//       lead_mode:     'web' | 'crm'                                 // 'crm' — Conversion Leads (CRM dataset) payload
//     }
//
// Jurnal: crm_capi_log — har bir yuborilgan event (muvaffaqiyat/xato). Bir xil event_id ikki marta yuborilmaydi.
//
// API:
//   GET    /api/integrations/meta-capi          — joriy sozlama (token maskirovkalanadi)
//   PUT    /api/integrations/meta-capi          — saqlash (token bo'sh bo'lsa eskisi saqlanadi)
//   DELETE /api/integrations/meta-capi          — o'chirish
//   POST   /api/integrations/meta-capi/test     — test event
//   POST   /api/integrations/meta-capi/send     — qo'lda event
//   GET    /api/integrations/meta-capi/log      — oxirgi eventlar jurnali

const https = require('https');
const crypto = require('crypto');

const PLATFORM = 'meta_capi';
const DEFAULT_API_VERSION = 'v25.0';
const MIN_API_MAJOR = 23;            // undan eski versiyalar (masalan v18.0) avtomatik yangilanadi
const LEAD_EVENT_SOURCE = 'Mizon CRM';

// Saqlangan eski versiyani (v18.0 ...) joriy minimumga ko'taramiz
function effectiveVersion(v) {
  const m = /^v(\d+)/.exec(String(v || ''));
  return m && Number(m[1]) >= MIN_API_MAJOR ? v : DEFAULT_API_VERSION;
}

// SHA-256 hash — Meta PII normalizatsiyasi: lowercase + trim
function sha256(value) {
  if (value == null || value === '') return null;
  const normalized = String(value).trim().toLowerCase();
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

// Telefon raqamini xeshlashga tayyorlash — faqat raqamlar, mamlakat kodi bilan
// (9 xonali o'zbek raqami "901234567" → "998901234567": Meta mamlakat kodisiz moslashtirmaydi)
function normalizePhone(phone) {
  if (!phone) return null;
  let digits = String(phone).replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 9) digits = '998' + digits;
  return sha256(digits);
}

// Lidning Meta Lead ID'si (Lead Ads): facebook_lead_id ustuni yoki custom_data.meta_lead_id
function metaLeadId(lead) {
  if (!lead) return null;
  let cd = lead.custom_data;
  if (typeof cd === 'string') { try { cd = JSON.parse(cd); } catch { cd = null; } }
  const raw = lead.meta_lead_id || lead.facebook_lead_id || cd?.meta_lead_id;
  const digits = String(raw || '').replace(/\D/g, ''); // "l:2615049168914961" → "2615049168914961"
  return /^\d{10,20}$/.test(digits) ? digits : null;
}

// Event nomini tozalash (Meta: harf/raqam/_ va bo'shliq)
function cleanEventName(s) {
  const v = String(s == null ? '' : s).trim().slice(0, 50);
  return /^[A-Za-z0-9_ ]+$/.test(v) ? v : '';
}

// Meta CAPI POST helper — Promise qaytaradi
function postCapi(apiVersion, pixelId, payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const opts = {
      hostname: 'graph.facebook.com',
      path: `/${apiVersion}/${pixelId}/events`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
      timeout: 15000,
    };
    const req = https.request(opts, (resp) => {
      let chunks = '';
      resp.on('data', (c) => (chunks += c));
      resp.on('end', () => {
        try {
          const parsed = JSON.parse(chunks);
          resolve({ status: resp.statusCode, body: parsed });
        } catch {
          resolve({ status: resp.statusCode, body: { raw: chunks } });
        }
      });
    });
    req.on('timeout', () => req.destroy(new Error('Meta API javob bermadi (timeout)')));
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// Vaqtinchalik xatoda (tarmoq, 429, 5xx) bir marta qayta urinadi
async function postWithRetry(apiVersion, pixelId, payload) {
  const transient = (r) => r.status === 429 || r.status >= 500;
  try {
    const r = await postCapi(apiVersion, pixelId, payload);
    if (!transient(r)) return r;
  } catch { /* qayta uriniladi */ }
  await new Promise((res) => setTimeout(res, 2000));
  return postCapi(apiVersion, pixelId, payload);
}

// DBdan joriy CAPI konfiguratsiyasini olish
async function loadConfig(db, companyId) {
  if (!db) return null;
  const r = await db.query(
    `SELECT id, page_id, access_token, extra_config, created_at
       FROM crm_integration_config
      WHERE platform=$1 AND company_id=$2
      LIMIT 1`,
    [PLATFORM, companyId]
  );
  if (!r.rows.length) return null;
  const row = r.rows[0];
  const extra = row.extra_config || {};
  const mapping = extra.event_mapping || { lead_created: 'Lead', won: 'Purchase' };
  return {
    id: row.id,
    pixel_id: row.page_id,
    access_token: row.access_token,
    test_event_code: extra.test_event_code || null,
    api_version: effectiveVersion(extra.api_version),
    event_mapping: mapping,
    // undefined → eski sozlama: faqat "yutildi" bosqichi → Purchase
    stage_events: extra.stage_events && typeof extra.stage_events === 'object' ? extra.stage_events : undefined,
    lead_mode: extra.lead_mode === 'crm' ? 'crm' : 'web',
    created_at: row.created_at,
  };
}

// Tokenni maskirovkalash — frontendga to'liq token yubormaslik
function maskToken(token) {
  if (!token) return null;
  if (token.length < 12) return '***';
  return token.slice(0, 6) + '...' + token.slice(-4);
}

// ── Jurnal ─────────────────────────────────────────────────────────────────
async function logEvent(db, row) {
  try {
    await db.query(
      `INSERT INTO crm_capi_log (company_id, lead_id, event_name, event_id, status, http_status, error, fbtrace_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [row.company_id, row.lead_id || null, row.event_name, row.event_id, row.status,
       row.http_status || null, row.error ? String(row.error).slice(0, 400) : null, row.fbtrace_id || null]
    );
  } catch (e) {
    console.error('[CAPI] jurnal yozilmadi:', e.message);
  }
}

async function alreadySent(db, companyId, eventId) {
  try {
    const r = await db.query(
      `SELECT 1 FROM crm_capi_log WHERE company_id=$1 AND event_id=$2 AND status='ok' LIMIT 1`,
      [companyId, eventId]
    );
    return r.rows.length > 0;
  } catch { return false; }
}

// ── Event qurish ───────────────────────────────────────────────────────────
// Server tomondan (action_source=system_generated) yuboriladi — brauzer ma'lumotlari
// (client_user_agent / IP) yo'q, shuning uchun ularni to'qib chiqarmaymiz.
function buildEvent(cfg, eventName, lead, opts = {}) {
  const userData = {};
  if (lead?.email) { const e = sha256(lead.email); if (e) userData.em = [e]; }
  if (lead?.phone) { const p = normalizePhone(lead.phone); if (p) userData.ph = [p]; }
  if (lead?.name) {
    const parts = String(lead.name).trim().split(/\s+/);
    if (parts[0]) userData.fn = [sha256(parts[0])];
    if (parts[1]) userData.ln = [sha256(parts.slice(1).join(' '))];
  }
  const leadId = metaLeadId(lead);
  if (leadId) userData.lead_id = leadId; // string — 16-17 xonali ID JS number'da aniqligini yo'qotadi

  const customData = {};
  const value = Number(opts.value) || 0;
  customData.currency = opts.currency || 'UZS';
  customData.value = value;
  // Conversion Leads (CRM dataset): faqat Meta lead ID bor bo'lsa
  if (cfg.lead_mode === 'crm' && leadId) {
    customData.event_source = 'crm';
    customData.lead_event_source = LEAD_EVENT_SOURCE;
  }

  return {
    event_name: eventName,
    event_time: Math.floor(Date.now() / 1000),
    event_id: opts.event_id || `mizon_${eventName}_${lead?.id || Date.now()}`,
    action_source: 'system_generated',
    user_data: userData,
    custom_data: customData,
  };
}

// Yuborish + jurnal + dedupe. Hech qachon throw qilmaydi.
async function dispatch(db, cfg, companyId, eventName, lead, opts = {}) {
  const event = buildEvent(cfg, eventName, lead, opts);
  const logBase = { company_id: companyId, lead_id: lead?.id, event_name: eventName, event_id: event.event_id };

  if (opts.dedupe !== false && await alreadySent(db, companyId, event.event_id)) {
    return { skipped: true, reason: 'already_sent' };
  }
  const payload = { data: [event], access_token: cfg.access_token };
  if (cfg.test_event_code) payload.test_event_code = cfg.test_event_code;

  try {
    const resp = await postWithRetry(cfg.api_version, cfg.pixel_id, payload);
    const ok = resp.status >= 200 && resp.status < 300 && !!resp.body?.events_received;
    await logEvent(db, {
      ...logBase,
      status: ok ? 'ok' : 'error',
      http_status: resp.status,
      error: ok ? null : (resp.body?.error?.message || resp.body?.error || 'Meta xato qaytardi'),
      fbtrace_id: resp.body?.fbtrace_id,
    });
    return { success: ok, status: resp.status, body: resp.body };
  } catch (e) {
    await logEvent(db, { ...logBase, status: 'error', error: e.message });
    return { success: false, error: e.message };
  }
}

// ── GET /api/integrations/meta-capi ────────────────────────────────────────
exports.getConfig = async (req, res) => {
  if (!req.db) return res.json({ configured: false });
  try {
    const cfg = await loadConfig(req.db, req.user?.companyId);
    if (!cfg) return res.json({ configured: false });
    res.json({
      configured: true,
      pixel_id: cfg.pixel_id,
      access_token_masked: maskToken(cfg.access_token),
      test_event_code: cfg.test_event_code,
      api_version: cfg.api_version,
      event_mapping: cfg.event_mapping,
      stage_events: cfg.stage_events || null,
      lead_mode: cfg.lead_mode,
      created_at: cfg.created_at,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// ── PUT /api/integrations/meta-capi ────────────────────────────────────────
exports.saveConfig = async (req, res) => {
  if (!req.db) return res.status(503).json({ error: 'DB ulangan emas' });
  const cid = req.user?.companyId;
  const { pixel_id, access_token, test_event_code, stage_events, lead_mode, lead_created_event } = req.body || {};

  if (!pixel_id || !String(pixel_id).trim()) {
    return res.status(400).json({ error: 'Pixel ID majburiy' });
  }

  try {
    const existing = await loadConfig(req.db, cid);
    // Token bo'sh bo'lsa — mavjudi saqlanadi (faqat bosqich sozlamasini o'zgartirish uchun qayta kiritish shart emas)
    const token = (access_token && String(access_token).trim()) || existing?.access_token;
    if (!token) return res.status(400).json({ error: 'Access Token majburiy' });

    // Bosqich → event moslamasi: faqat raqamli stage ID va to'g'ri event nomi
    let stageEvents = existing?.stage_events;
    if (stage_events && typeof stage_events === 'object') {
      stageEvents = {};
      for (const [sid, name] of Object.entries(stage_events)) {
        const n = cleanEventName(name);
        if (/^\d+$/.test(sid) && n) stageEvents[sid] = n;
      }
    }

    const mapping = { ...(existing?.event_mapping || { lead_created: 'Lead', won: 'Purchase' }) };
    if (lead_created_event !== undefined) mapping.lead_created = cleanEventName(lead_created_event); // '' = o'chiq

    const extra = {
      test_event_code: test_event_code || null,
      api_version: DEFAULT_API_VERSION,
      event_mapping: mapping,
      lead_mode: lead_mode === 'crm' ? 'crm' : 'web',
    };
    if (stageEvents !== undefined) extra.stage_events = stageEvents;

    // Bitta kompaniyada faqat bitta CAPI sozlama bo'ladi — eskisini o'chirib qaytadan qo'yamiz
    await req.db.query(
      'DELETE FROM crm_integration_config WHERE platform=$1 AND company_id=$2',
      [PLATFORM, cid]
    );
    const r = await req.db.query(
      `INSERT INTO crm_integration_config
         (platform, page_id, access_token, extra_config, company_id)
       VALUES ($1,$2,$3,$4,$5) RETURNING id, created_at`,
      [PLATFORM, String(pixel_id).trim(), token, JSON.stringify(extra), cid]
    );
    res.json({ success: true, id: r.rows[0].id, created_at: r.rows[0].created_at });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// ── DELETE /api/integrations/meta-capi ────────────────────────────────────
exports.deleteConfig = async (req, res) => {
  if (!req.db) return res.status(503).json({ error: 'DB ulangan emas' });
  try {
    await req.db.query(
      'DELETE FROM crm_integration_config WHERE platform=$1 AND company_id=$2',
      [PLATFORM, req.user?.companyId]
    );
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// ── POST /api/integrations/meta-capi/test ─────────────────────────────────
// Diagnostika: hozirgi konfiguratsiya bilan test event yuboradi (dedupe va jurnalsiz — har safar yuboriladi)
exports.testEvent = async (req, res) => {
  if (!req.db) return res.status(503).json({ error: 'DB ulangan emas' });
  try {
    const cfg = await loadConfig(req.db, req.user?.companyId);
    if (!cfg) return res.status(400).json({ error: 'Avval Meta CAPI sozlamasini saqlang' });
    const { email, phone, event_name } = req.body || {};

    const event = buildEvent(
      { ...cfg, lead_mode: 'web' }, // test — lead_id'siz oddiy payload
      event_name || 'Lead',
      { email: email || 'test@mizon-crm.uz', phone: phone || '+998901234567' },
      { event_id: `mizon_test_${Date.now()}`, value: 0 }
    );
    event.custom_data.content_name = 'Mizon CRM Test Event';
    const payload = { data: [event], access_token: cfg.access_token };
    if (cfg.test_event_code) payload.test_event_code = cfg.test_event_code;

    const resp = await postCapi(cfg.api_version, cfg.pixel_id, payload);
    if (resp.status >= 200 && resp.status < 300 && resp.body?.events_received) {
      return res.json({
        success: true,
        events_received: resp.body.events_received,
        messages: resp.body.messages || [],
        fbtrace_id: resp.body.fbtrace_id,
        test_event_code: cfg.test_event_code,
        api_version: cfg.api_version,
      });
    }
    return res.status(400).json({
      success: false,
      error: resp.body?.error?.message || resp.body?.error || 'Meta API xato qaytardi',
      details: resp.body,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// ── POST /api/integrations/meta-capi/send ──────────────────────────────────
// Server-tomondan event yuborish (automation / webhook trigger uchun)
// Body: { event_name, lead: { name, email, phone, id }, value, currency, event_id? }
exports.sendEvent = async (req, res) => {
  if (!req.db) return res.status(503).json({ error: 'DB ulangan emas' });
  try {
    const cid = req.user?.companyId;
    const cfg = await loadConfig(req.db, cid);
    if (!cfg) return res.status(400).json({ error: 'Meta CAPI sozlanmagan' });
    const { event_name, lead, value, currency, event_id } = req.body || {};
    if (!event_name) return res.status(400).json({ error: 'event_name majburiy' });

    const r = await dispatch(req.db, cfg, cid, event_name, lead, {
      event_id: event_id || `mizon_lead_${lead?.id || Date.now()}`, value, currency,
    });
    if (r.skipped) return res.json({ success: true, skipped: true, reason: r.reason, events_received: 0 });
    res.status(r.success ? 200 : 400).json({
      success: !!r.success,
      events_received: r.body?.events_received || 0,
      error: r.success ? null : (r.body?.error?.message || r.error || 'Meta xato qaytardi'),
      details: r.body,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// ── GET /api/integrations/meta-capi/log ────────────────────────────────────
exports.getLog = async (req, res) => {
  if (!req.db) return res.json({ rows: [], stats: {} });
  try {
    const cid = req.user?.companyId;
    const rows = await req.db.query(
      `SELECT id, lead_id, event_name, status, http_status, error, fbtrace_id, created_at
         FROM crm_capi_log WHERE company_id=$1 ORDER BY id DESC LIMIT 30`, [cid]);
    const stats = await req.db.query(
      `SELECT COUNT(*) FILTER (WHERE status='ok')::int    AS ok,
              COUNT(*) FILTER (WHERE status='error')::int AS error
         FROM crm_capi_log WHERE company_id=$1 AND created_at > NOW() - INTERVAL '7 days'`, [cid]);
    res.json({ rows: rows.rows, stats: stats.rows[0] });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// ── Ichki yordamchilar (boshqa kontrollerlardan) ───────────────────────────

// Umumiy: berilgan nom bilan event yuborish (dedupe + jurnal + qayta urinish)
exports._send = async (db, companyId, eventName, leadObj, opts = {}) => {
  const cfg = await loadConfig(db, companyId);
  if (!cfg) return { skipped: true, reason: 'not_configured' };
  return dispatch(db, cfg, companyId, eventName, leadObj, opts);
};

// Yangi lid yaratilganda: event nomi sozlamadagi event_mapping.lead_created (bo'sh bo'lsa — yuborilmaydi)
exports._sendLeadCreated = async (db, companyId, leadObj, opts = {}) => {
  const cfg = await loadConfig(db, companyId);
  if (!cfg) return { skipped: true, reason: 'not_configured' };
  const name = cfg.event_mapping?.lead_created;
  if (!name) return { skipped: true, reason: 'lead_created_disabled' };
  return dispatch(db, cfg, companyId, name, leadObj, opts);
};

// Lid bosqichi o'zgarganda: stage_events[stage.id] bo'yicha event.
// Sozlama hali yo'q (eski) bo'lsa — faqat "yutildi" bosqichi → Purchase (avvalgi xatti-harakat).
exports._sendStage = async (db, companyId, lead, stage, dealValue) => {
  const cfg = await loadConfig(db, companyId);
  if (!cfg) return { skipped: true, reason: 'not_configured' };
  let eventName = null;
  if (cfg.stage_events) eventName = cfg.stage_events[String(stage.id)] || null;
  else if (stage.is_won) eventName = cfg.event_mapping?.won || 'Purchase';
  if (!eventName) return { skipped: true, reason: 'stage_not_mapped' };

  // Eski Purchase event_id'si saqlanadi (qayta yuborilmasligi uchun)
  const eventId = stage.is_won && eventName === 'Purchase'
    ? `purchase_${lead.id}`
    : `stage_${lead.id}_${stage.id}`;
  return dispatch(db, cfg, companyId, eventName, lead, {
    event_id: eventId,
    value: stage.is_won ? dealValue : 0,
    currency: 'UZS',
  });
};

exports._metaLeadId = metaLeadId;
