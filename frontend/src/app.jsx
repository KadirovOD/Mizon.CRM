    const { useState, useEffect, useRef } = React;

    // ===== ICON COMPONENT (Material Symbols Outlined) =====
    const Ico = ({ n, s = 16, c = {} }) => {
      const m = { logout:'logout', sun:'light_mode', moon:'dark_mode', users:'group', user:'person', settings:'settings', layers:'stacked_line_chart', file:'description', plug:'extension', link:'link', bulb:'lightbulb', phone:'call', save:'save', pencil:'edit', check:'check', x:'close', alert:'warning', clock:'schedule', alarm:'timer', pin:'push_pin', star:'star', trending:'trending_up', download:'download', upload:'upload', message:'chat_bubble', plus:'add', chart:'bar_chart', funnel:'filter_alt', zap:'bolt', door:'meeting_room' };
      return <span className="material-symbols-outlined" style={{ fontSize: s + 2, lineHeight: 1, verticalAlign: 'middle', flexShrink: 0, display: 'inline-block', ...c }}>{m[n] || n}</span>;
    };

    // ===== GLASS DROPDOWN (Material Symbols icon'lar bilan) =====
    // options: [{ value, label, icon?, color? }]
    const GlassDropdown = ({ value, onChange, options, placeholder = '', minWidth = 150, style = {} }) => {
      const [open, setOpen] = useState(false);
      const wrapRef = useRef(null);
      useEffect(() => {
        if (!open) return;
        const onDoc = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
        const onEsc = (e) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', onDoc);
        document.addEventListener('keydown',   onEsc);
        return () => {
          document.removeEventListener('mousedown', onDoc);
          document.removeEventListener('keydown',   onEsc);
        };
      }, [open]);
      const current = options.find(o => o.value === value) || options[0];
      return (
        <div ref={wrapRef} className={`glass-dd ${open ? 'open' : ''}`} style={{ minWidth, ...style }}>
          <button
            type="button"
            className="filter-glass glass-dd-trigger"
            onClick={() => setOpen(o => !o)}
            aria-haspopup="listbox"
            aria-expanded={open}
          >
            {current?.icon && (
              <span className="material-symbols-outlined glass-icon" style={current.color ? { color: current.color } : undefined}>
                {current.icon}
              </span>
            )}
            <span className="glass-dd-label">{current?.label || placeholder}</span>
            <span className="material-symbols-outlined glass-dd-caret">
              {open ? 'expand_less' : 'expand_more'}
            </span>
          </button>
          {open && (
            <div className="glass-dd-menu" role="listbox">
              {options.map(opt => (
                <div
                  key={opt.value}
                  role="option"
                  aria-selected={opt.value === value}
                  className={`glass-dd-item ${opt.value === value ? 'active' : ''}`}
                  onClick={() => { onChange(opt.value); setOpen(false); }}
                >
                  {opt.icon && (
                    <span className="material-symbols-outlined" style={{ fontSize: '17px', lineHeight: 1, flexShrink: 0, color: opt.color || undefined }}>
                      {opt.icon}
                    </span>
                  )}
                  <span className="glass-dd-item-label">{opt.label}</span>
                  {opt.value === value && (
                    <span className="material-symbols-outlined glass-dd-check">check</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    };

    // ===== SLA HELPERS =====
    const calculateSLAHours = (deadlineStr) => {
      if(!deadlineStr) return null;
      return (new Date(deadlineStr).getTime() - new Date().getTime()) / (1000 * 60 * 60);
    };
    const determineSLAType = (deadlineStr) => {
      const diff = calculateSLAHours(deadlineStr);
      if(diff === null) return 'none';
      if(diff < 0) return 'danger';
      if(diff <= 2) return 'warning';
      return 'safe';
    };

    // ===== INITIAL DATA =====
    const initialPipelines = [
      { id: 'p1', name: 'Asosiy B2C Sotuvlar' },
      { id: 'p2', name: 'B2B Hamkorlik' }
    ];
    const initialColumns = {
      'p1': [
        { id: 'NEW', title: 'Yangi Lead' },
        { id: 'CONTACTED', title: 'Aloqa qilindi' },
        { id: 'QUALIFIED', title: 'Ehtiyoj aniqlandi' },
        { id: 'PROPOSAL', title: 'Taklif yuborildi' },
        { id: 'NEGOTIATION', title: 'Muzokaralar' },
        { id: 'WON', title: 'Yutildi ✅' },
        { id: 'LOST', title: 'Muvaffaqiyatsiz 🚫' },
      ],
      'p2': [
        { id: 'NEW', title: 'Korporativ Lead' },
        { id: 'MEETING', title: 'Uchrashuv' },
        { id: 'CONTRACT', title: 'Shartnoma' },
        { id: 'WON', title: 'Zafarabod' }
      ]
    };

    // Demo lead ma'lumotlari olib tashlandi — har bir kompaniya null holatdan boshlanadi
    const initialLeads = [];

    // ===== HELPERS =====
    const getInitials = (name) => {
      if(!name) return '?';
      const p = name.trim().split(' ');
      return p.length >= 2 ? (p[0][0] + p[1][0]).toUpperCase() : name[0].toUpperCase();
    };
    const colColors = { NEW:'#6366f1', CONTACTED:'#3b82f6', QUALIFIED:'#8b5cf6', PROPOSAL:'#f59e0b', NEGOTIATION:'#f97316', WON:'#01a750', LOST:'#ef4444', MEETING:'#06b6d4', CONTRACT:'#8b5cf6' };

    // ===== DASHBOARD =====
    const DashboardOverview = ({ leads, role, setSelectedLeadId, importLeadsFromCsv, exportLeadsToCsv, columnsMap, activePipe, pipelines }) => {
      const dashCsvInputRef = React.useRef(null);
      const lostLeads = leads.filter(l => l.status === 'LOST');
      const wonLeads = leads.filter(l => l.status === 'WON');
      const tasksDanger = leads.filter(l => determineSLAType(l.deadline) === 'danger');
      const activeLeads = leads.filter(l => l.deadline);
      const [viewModal, setViewModal] = useState({ state: false, title: '', items: [], withImportExport: false });
      const openDrillDown = (title, itemsArr, impExp) => setViewModal({ state: true, title, items: itemsArr, withImportExport: impExp });

      // Kompaniya xodimlarini API dan yuklash (KPI uchun)
      const [companyUsers, setCompanyUsers] = useState([]);
      useEffect(() => {
        const token = localStorage.getItem('mizon_token');
        if (!token) return;
        fetch('/api/company/users', { headers: { 'Authorization': 'Bearer ' + token } })
          .then(r => r.ok ? r.json() : null)
          .then(d => { if (Array.isArray(d)) setCompanyUsers(d); })
          .catch(() => {});
      }, []);

      // ── Varonka diagrammasi bosqichlari columnsMap dan olinadi (API bosqichlari) ──
      // Avval bu ro'yxat hardcode qilingan edi: ['NEW','CONTACTED','QUALIFIED',...] va
      // o'zbekcha yorliqlar ham qo'lda yozilgan edi. Haqiqiy bosqichlar esa 'STAGE_<id>'
      // kalitlari bilan keladi (reloadLeadsFromApi → stageKey), shuning uchun o'rtadagi
      // barcha bosqichlar hech qachon mos kelmay, diagramma faqat Yangi/Yutildi/Lost
      // ustunlarida ma'lumot ko'rsatardi. Endi nomlar ham DB dan keladi.
      const funnelPipe   = (columnsMap && columnsMap[activePipe]) ? activePipe : Object.keys(columnsMap || {})[0];
      const funnelStages = (columnsMap && columnsMap[funnelPipe]) || [];
      const funnelName   = pipelines?.find(p => String(p.id) === String(funnelPipe))?.name || '';
      const p1Leads      = leads.filter(l => String(l.pipelineId) === String(funnelPipe));
      const maxCount     = Math.max(1, ...funnelStages.map(c => p1Leads.filter(l => l.status === c.id).length));
      // Rang: yutildi — yashil, yo'qotildi — qizil, qolganlari bosqich tartibiga qarab
      const FUNNEL_PALETTE = ['#6366f1','#3b82f6','#06b6d4','#8b5cf6','#f59e0b','#f97316'];
      const stageColor = (c, i) =>
        (c.is_won  || c.id === 'WON')  ? '#01a750' :
        (c.is_lost || c.id === 'LOST') ? '#ef4444' :
        (colColors[c.id] || FUNNEL_PALETTE[i % FUNNEL_PALETTE.length]);

      const metrics = [
        { title: "Jami Leadlar", value: leads.length, icon: 'people', color: '#6366f1', bg: 'rgba(99,102,241,0.1)', items: leads, impExp: true },
        { title: "Muvaffaqiyatli", value: wonLeads.length, icon: 'emoji_events', color: '#01a750', bg: 'rgba(1,167,80,0.1)', items: wonLeads, impExp: false },
        { title: "Yo'qotilgan", value: lostLeads.length, icon: 'cancel', color: '#ef4444', bg: 'rgba(239,68,68,0.1)', items: lostLeads, impExp: false },
        { title: "Kechikkan", value: tasksDanger.length, icon: 'timer_off', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', items: tasksDanger, impExp: false },
        { title: "Faol Vazifalar", value: activeLeads.length, icon: 'task_alt', color: '#3b82f6', bg: 'rgba(59,130,246,0.1)', items: activeLeads, impExp: false },
      ];

      return (
        <div style={{display:'flex', flexDirection:'column', gap:'22px'}}>
          <div>
            <h2 style={{fontSize:'21px', fontWeight:700, letterSpacing:'-0.5px'}}>
              {role === 'CEO' ? 'Boshqaruv paneli' : 'Mening KPIm'}
            </h2>
            <p style={{fontSize:'12px', color:'var(--text-muted)', marginTop:'4px'}}>
              {new Date().toLocaleDateString('uz-UZ', {weekday:'long', year:'numeric', month:'long', day:'numeric'})}
            </p>
          </div>

          <div style={{display:'grid', gridTemplateColumns:'repeat(5, 1fr)', gap:'12px'}}>
            {metrics.map((m, i) => (
              <div key={i} className="card clickable" onClick={() => openDrillDown(m.title, m.items, m.impExp)} style={{padding:'16px'}}>
                <div style={{width:'36px', height:'36px', borderRadius:'9px', background:m.bg, display:'flex', alignItems:'center', justifyContent:'center', marginBottom:'12px'}}>
                  <span className="material-symbols-outlined" style={{fontSize:'19px', color:m.color}}>{m.icon}</span>
                </div>
                <div style={{fontSize:'10px', textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--text-muted)', fontWeight:600, fontFamily:'var(--font-label)', marginBottom:'5px'}}>{m.title}</div>
                <div style={{fontSize:'26px', fontWeight:700, letterSpacing:'-0.03em', color: i===1?'#01a750': i===2?'#ef4444': i===3?'#f59e0b':'var(--text-main)'}}>{m.value}</div>
              </div>
            ))}
          </div>

          <div style={{display:'grid', gridTemplateColumns: role === 'CEO' ? '1fr 1fr' : '1fr', gap:'14px'}}>
            <div className="card">
              <div className="card-title" style={{marginBottom:'14px'}}>
                Varonka holati
                {funnelName && (
                  <span style={{fontWeight:500, color:'var(--text-muted)', textTransform:'none', letterSpacing:0}}> · {funnelName}</span>
                )}
              </div>
              {funnelStages.length === 0 ? (
                <div style={{textAlign:'center', padding:'20px', color:'var(--text-muted)', fontSize:'13px'}}>
                  Bosqichlar topilmadi. Sozlamalar → Varonkalar bo'limida bosqich yarating.
                </div>
              ) : funnelStages.map((c, i) => {
                const cnt = p1Leads.filter(l => l.status === c.id).length;
                return (
                  <div key={c.id} className="chart-bar-row">
                    <span className="chart-bar-label" title={c.title}>{c.title}</span>
                    <div className="chart-bar-track">
                      <div className="chart-bar-fill" style={{width: (cnt/maxCount*100)+'%', background:stageColor(c, i)}}></div>
                    </div>
                    <span className="chart-bar-val">{cnt}</span>
                  </div>
                );
              })}
            </div>

            {role === 'CEO' && (
              <div className="card">
                <div className="card-title" style={{marginBottom:'14px'}}>Sotuvchi xodimlar (KPI)</div>
                {companyUsers.length === 0 ? (
                  <div style={{textAlign:'center', padding:'20px', color:'var(--text-muted)', fontSize:'13px'}}>
                    Xodimlar yuklanmoqda...
                  </div>
                ) : (
                  <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                    {companyUsers.map(u => {
                      const mLeads = leads.filter(l => l.owner === u.username);
                      const mWon   = mLeads.filter(l => l.status === 'WON').length;
                      const mLost  = mLeads.filter(l => l.status === 'LOST').length;
                      const roleLabel = u.role === 'CEO' ? 'CEO' : u.role === 'MANAGER' ? 'Menejer' : u.role;
                      const statusLabel = u.is_active === false ? 'Nofaol' : 'Faol';

                      // ── Qo'ng'iroq statistikasi (chatlogs'dan, CallCenterModule bilan bir xil mantiq) ──
                      const mCalls = [];
                      mLeads.forEach(lead => {
                        (lead.chatLogs || []).forEach(log => {
                          if (!log.text) return;
                          const isCallEntry = log.type === 'call' || log.text.includes('📞') || log.text.includes('⛔');
                          if (!isCallEntry) return;
                          const isMissed = log.text.includes('⛔') || /missed|no.?answer/i.test(log.text);
                          mCalls.push({ missed: isMissed, duration: Number(log.duration) || 0 });
                        });
                      });
                      const mCallsTotal = mCalls.length;
                      const mAnswered   = mCalls.filter(c => !c.missed).length;
                      const mAnsRate    = mCallsTotal ? Math.round(mAnswered / mCallsTotal * 100) : 0;
                      const withDur     = mCalls.filter(c => c.duration > 0);
                      const mAvgDurSec  = withDur.length ? Math.round(withDur.reduce((s,c)=>s+c.duration,0) / withDur.length) : 0;
                      const mAvgDurStr  = mAvgDurSec ? `${Math.floor(mAvgDurSec/60)}:${String(mAvgDurSec%60).padStart(2,'0')}` : '—';

                      // ── Kechikkan (SLA "danger") vazifalar shu xodimda ──
                      const mOverdue = mLeads.filter(l => determineSLAType(l.deadline) === 'danger').length;

                      return (
                        <div key={u.id || u.username} style={{padding:'14px', background:'var(--bg-base)', borderRadius:'10px', border:'1px solid var(--border-light)'}}>
                          <div style={{display:'flex', alignItems:'center', gap:'10px', marginBottom:'12px'}}>
                            <div className="avatar" style={{width:'36px', height:'36px', fontSize:'13px'}}>
                              {(u.full_name || u.username)[0].toUpperCase()}
                            </div>
                            <div>
                              <div style={{fontWeight:600, fontSize:'14px'}}>{u.full_name || u.username}</div>
                              <div style={{fontSize:'11px', color:'var(--text-muted)'}}>{roleLabel} • {statusLabel}</div>
                            </div>
                          </div>
                          <div style={{display:'grid', gridTemplateColumns:'repeat(3, 1fr)', gap:'8px', textAlign:'center', marginBottom:'8px'}}>
                            {[
                              ['Jami',    mLeads.length, 'var(--text-main)', 'var(--surface-variant)'],
                              ['Yutildi', mWon,          '#01a750',          'rgba(1,167,80,0.1)'],
                              ["Yo'qotildi", mLost,      '#ef4444',          'rgba(239,68,68,0.08)']
                            ].map(([label, val, clr, bg]) => (
                              <div key={label} style={{padding:'8px', background:bg, borderRadius:'8px'}}>
                                <div style={{fontSize:'20px', fontWeight:700, color:clr}}>{val}</div>
                                <div style={{color:'var(--text-muted)', fontSize:'10px', marginTop:'2px'}}>{label}</div>
                              </div>
                            ))}
                          </div>
                          <div style={{display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:'8px', textAlign:'center'}}>
                            {[
                              ["Qo'ng'iroq", mCallsTotal, 'var(--text-main)',  'var(--surface-variant)'],
                              ['Javob %',    mAnsRate+'%', mAnsRate>=70?'#01a750':mAnsRate>=40?'#f59e0b':'#ef4444', 'rgba(59,130,246,0.08)'],
                              ['O\'rt. vaqt', mAvgDurStr, '#3b82f6',          'rgba(59,130,246,0.08)'],
                              ['Kechikkan',  mOverdue,    mOverdue>0?'#ef4444':'var(--text-main)', 'rgba(245,158,11,0.08)'],
                            ].map(([label, val, clr, bg]) => (
                              <div key={label} style={{padding:'8px', background:bg, borderRadius:'8px'}}>
                                <div style={{fontSize:'16px', fontWeight:700, color:clr}}>{val}</div>
                                <div style={{color:'var(--text-muted)', fontSize:'9px', marginTop:'2px'}}>{label}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {viewModal.state && (
            <div className="login-overlay">
              <div className="large-modal-box">
                <div style={{display:'flex', justifyContent:'space-between', marginBottom:'20px', alignItems:'center'}}>
                  <h2 style={{fontSize:'18px', fontWeight:700}}>{viewModal.title}</h2>
                  <button className="btn-outline" onClick={()=>setViewModal({...viewModal, state:false})}><Ico n="x" s={13}/> Yopish</button>
                </div>
                {viewModal.withImportExport && (
                  <div style={{display:'flex', gap:'10px', marginBottom:'18px', paddingBottom:'16px', borderBottom:'1px solid var(--border-light)'}}>
                    <input type="file" ref={dashCsvInputRef} accept=".csv,text/csv" style={{display:'none'}}
                      onChange={e => { const f = e.target.files?.[0]; if (f && importLeadsFromCsv) importLeadsFromCsv(f); e.target.value=''; }} />
                    <button className="btn-outline" onClick={()=>dashCsvInputRef.current?.click()} title="CSV (.csv) faylidan lidlarni yuklash">
                      <Ico n="download" s={13}/> Excel Import
                    </button>
                    <button className="btn-outline" onClick={()=>{ if (exportLeadsToCsv) exportLeadsToCsv(viewModal.items); }}>
                      <Ico n="upload" s={13}/> Export
                    </button>
                  </div>
                )}
                <table>
                  <thead>
                    <tr><th>ID</th><th>Mijoz</th><th>Mas'ul</th><th>SLA</th><th>Holat</th></tr>
                  </thead>
                  <tbody>
                    {viewModal.items.length === 0 && <tr><td colSpan="5" style={{textAlign:'center', padding:'20px', color:'var(--text-muted)'}}>Ma'lumot topilmadi</td></tr>}
                    {viewModal.items.map(l => (
                      <tr key={l.id} style={{cursor:'pointer'}} onClick={()=>{setViewModal({...viewModal, state:false}); setSelectedLeadId(l.id);}}>
                        <td style={{color:'var(--text-muted)', fontSize:'12px'}}>#{l.id}</td>
                        <td style={{fontWeight:600, color:'var(--accent)'}}>{l.name}</td>
                        <td><span style={{background:'var(--surface-variant)', padding:'2px 8px', borderRadius:'10px', fontSize:'11px'}}>{l.owner}</span></td>
                        <td style={{fontSize:'12px'}}>{l.deadline ? <span style={{color:determineSLAType(l.deadline)==='danger'?'var(--danger)':'inherit'}}>{new Date(l.deadline).toLocaleString()}</span> : <span style={{color:'var(--text-muted)'}}>—</span>}</td>
                        <td><span style={{fontSize:'11px', fontWeight:600, padding:'2px 8px', borderRadius:'4px', background:(colColors[l.status]||'#888')+'22', color:colColors[l.status]||'var(--text-muted)'}}>{l.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      );
    };

    // ===== PIPELINE EDITOR =====
    const PipelineEditor = ({ pipelines, setPipelines, columnsMap, setColumnsMap, stageMapRef, onStagesUpdated, leads }) => {
      const [pId, setPId] = useState(pipelines[0]?.id);
      const pipe = pipelines.find(p => p.id === pId);
      const [localCols, setLocalCols] = useState(columnsMap[pId] || []);
      const [isAddingPipe, setIsAddingPipe] = useState(false);
      const [newPipeName, setNewPipeName] = useState('');
      const [saving, setSaving] = useState(false);
      const [dragIdx, setDragIdx] = useState(null);
      const moveStage = (from, to) => {
        const arr = [...localCols];
        const [item] = arr.splice(from, 1);
        arr.splice(to, 0, item);
        setLocalCols(arr);
      };
      // faqat pId o'zganda reset — columnsMap tashqi yangilanishi lokal tahririyatni o'chirmaydi
      useEffect(() => { setLocalCols(columnsMap[pId] || []); }, [pId]); // eslint-disable-line react-hooks/exhaustive-deps
      if(!pipe) return null;
      // Har bir bosqichdagi lead sonini sanash (faqat shu pipeline ichida)
      const countLeadsInStage = (stageId) => (leads || []).filter(l => l.status === stageId && (l.pipelineId === pId || (!l.pipelineId && pId === 'p1'))).length;
      const addCol = () => setLocalCols([...localCols, {id:'STAGE_'+Date.now(), title:'Yangi bosqich', is_won:false, is_lost:false}]);
      const updateColTitle = (id, val) => setLocalCols(localCols.map(c => c.id===id?{...c,title:val}:c));
      const removeCol = (id) => {
        if(localCols.length <= 1) return alert("Kamida 1 bosqich bo'lishi shart!");
        const cnt = countLeadsInStage(id);
        if (cnt > 0) {
          if (!confirm(`Diqqat! Bu bosqichda ${cnt} ta lead bor.\n\nO'chirilsa, bu leadlar bosqichsiz qoladi (ko'rinmay qolishi mumkin).\n\nDavom etamizmi?`)) return;
        }
        setLocalCols(localCols.filter(c => c.id!==id));
      };
      // Bosqichni Yutildi / Muvoffaqiyatsiz / Normal qilib belgilash
      // Bir varonkada faqat bitta WON va bitta LOST bo'lishi mumkin
      const setStageOutcome = (id, kind) => {
        const target = localCols.find(c => c.id === id);
        if (!target) return;
        const isCurrentlyOn = kind === 'won' ? !!target.is_won : !!target.is_lost;
        // YONIB QILINMOQDA (off → on): leadlar bormi tekshiramiz va ogohlantiramiz
        if (!isCurrentlyOn) {
          const cnt = countLeadsInStage(id);
          if (cnt > 0) {
            const label = kind === 'won' ? "Yutildi (WON)" : "Muvaffaqiyatsiz (LOST)";
            const msg = `⚠️ DIQQAT!\n\n"${target.title}" bosqichida ${cnt} ta lead bor.\n\nAgar uni "${label}" deb belgilasangiz:\n• Bu bosqich Kanban ko'rinishidan YASHIRINADI\n• ${cnt} ta lead avtomatik tarzda ${kind === 'won' ? 'YUTILGAN' : 'YO\u02BCQOTILGAN'} sifatida hisoblanadi\n• Hisobotlarda ular ${kind === 'won' ? 'savdo (deal)' : 'mag\u02BClubiyat'} sifatida ko'rinadi\n\nDavom etamizmi?`;
            if (!confirm(msg)) return;
          }
        }
        // FAQAT off→on paytida boshqalardan stripping qilamiz (on→off paytida boshqa to'g'ri WON/LOST bosqichlar ta'sirlanmasligi kerak)
        const willEnable = !isCurrentlyOn;
        setLocalCols(localCols.map(c => {
          if (c.id === id) {
            if (kind === 'won')  return {...c, is_won:!c.is_won, is_lost:false};
            if (kind === 'lost') return {...c, is_lost:!c.is_lost, is_won:false};
          }
          // Faqat YOQILAYOTGAN paytda boshqalardan o'sha turdagi belgini olib tashlaymiz
          if (willEnable) {
            if (kind === 'won'  && c.is_won)  return {...c, is_won:false};
            if (kind === 'lost' && c.is_lost) return {...c, is_lost:false};
          }
          return c;
        }));
      };
      const savePipe = async () => {
        setSaving(true);
        // 1. Lokalga saqlash
        setColumnsMap({...columnsMap,[pId]:localCols});
        // 2. DB ga saqlash (faqat asosiy pipeline p1)
        const token = localStorage.getItem('mizon_token');
        if (token) {
          try {
            // Har bir col uchun: agar stageMapRef.current.toDbId[col.id] mavjud bo'lsa — mavjud bosqich (DB ID bilan)
            const toDbId = stageMapRef?.current?.toDbId || {};
            const stageData = localCols.map((col, i) => {
              const dbId = toDbId[col.id]; // undefined → yangi bosqich
              return {
                ...(dbId != null ? { id: dbId } : {}),
                name: col.title,
                sequence: i + 1,
                // V50: faqat is_won/is_lost flagiga ishonamiz. Avval `|| col.id === 'WON'` deb
                // qo'shilardi — bu pozitsional _STAGE_KEYS tufayli yandi-davr kabi
                // kompaniyalarda 6-bosqich avtomatik is_won=true bo'lib qolardi har save'da.
                is_won:  !!col.is_won,
                is_lost: !!col.is_lost,
              };
            });
            const r = await fetch('/api/stages/sync', {
              method: 'PUT',
              headers: {'Content-Type':'application/json','Authorization':'Bearer '+token},
              body: JSON.stringify({ stages: stageData }),
            });
            const d = await r.json();
            if (d.success && onStagesUpdated) onStagesUpdated(d.stages);
            alert(d.success ? "✅ Bosqichlar saqlandi!" : "❌ " + (d.error || 'Xato'));
          } catch(e) {
            alert("❌ Server xatosi: " + e.message);
          }
        } else {
          alert("Bosqichlar lokal saqlandi.");
        }
        setSaving(false);
      };
      const updateName = (e) => setPipelines(pipelines.map(p => p.id===pId?{...p,name:e.target.value}:p));
      const deletePipe = () => {
        if(pipelines.length<=1) return alert("Ohirgi quvurni o'chira olmaysiz!");
        if(!confirm("Haqiqatdan ham bu quvurni o'chirasizmi?")) return;
        const newList = pipelines.filter(p => p.id!==pId);
        setPipelines(newList); setPId(newList[0].id);
      };
      const createNewPipelineForm = () => {
        if(!newPipeName) return alert("Quvur nomini kiriting!");
        const newId = 'pipe_'+Date.now();
        setPipelines([...pipelines,{id:newId,name:newPipeName}]);
        setColumnsMap({...columnsMap,[newId]:[{id:'STAGE_'+Date.now(),title:'Yangi bosqich'}]});
        setPId(newId); setIsAddingPipe(false); setNewPipeName('');
      };
      return (
        <div style={{display:'flex', flexDirection:'column', gap:'16px'}}>
          <div style={{padding:'20px', background:'var(--bg-hover)', border:'1px solid var(--border-light)', borderRadius:'8px'}}>
            <span className="label-sm">Tahrirlanadigan Quvur:</span>
            <select className="input-base" style={{marginBottom:'12px'}} value={pId} onChange={e=>setPId(e.target.value)}>
              {pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <span className="label-sm">Quvur nomi:</span>
            <input className="input-base" value={pipe.name} onChange={updateName} />
            <span className="label-sm" style={{marginTop:'8px'}}>Bosqichlar:</span>
            <div style={{display:'flex', flexDirection:'column', gap:'7px', marginBottom:'14px'}}>
              {localCols.map((col, idx) => {
                const leadCnt = countLeadsInStage(col.id);
                const isHiddenInKanban = !!(col.is_won || col.is_lost);
                return (
                <div key={col.id} className="stage-row"
                  draggable
                  onDragStart={()=>setDragIdx(idx)}
                  onDragOver={e=>e.preventDefault()}
                  onDrop={()=>{ if(dragIdx!==null && dragIdx!==idx){ moveStage(dragIdx,idx); setDragIdx(null); } }}
                  onDragEnd={()=>setDragIdx(null)}
                  style={{display:'flex', gap:'8px', alignItems:'center', opacity:dragIdx===idx?0.4:1, transition:'opacity 0.15s',
                    background: dragIdx!==null && dragIdx!==idx ? 'rgba(99,102,241,0.06)' : (isHiddenInKanban && leadCnt > 0 ? 'rgba(245,158,11,0.08)' : 'transparent'),
                    border: isHiddenInKanban && leadCnt > 0 ? '1px solid rgba(245,158,11,0.35)' : '1px solid transparent',
                    borderRadius:'6px', padding:'4px 6px'}}>
                  <span style={{color:'var(--text-muted)', fontSize:'18px', cursor:'grab', userSelect:'none', padding:'0 6px', letterSpacing:'-2px'}}>⠿</span>
                  <span style={{color:'var(--text-muted)', fontSize:'11px', minWidth:'18px', textAlign:'center'}}>{idx+1}</span>
                  <input className="input-base" style={{marginBottom:0, flex:1}} value={col.title} onChange={e=>updateColTitle(col.id, e.target.value)} />
                  <span title={leadCnt + ' ta lead bu bosqichda'}
                    style={{minWidth:'48px', textAlign:'center', fontSize:'11px', fontWeight:700,
                      background: leadCnt>0 ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.04)',
                      color: leadCnt>0 ? 'var(--primary)' : 'var(--text-muted)',
                      padding:'5px 8px', borderRadius:'6px', border:'1px solid ' + (leadCnt>0 ? 'rgba(99,102,241,0.3)' : 'var(--border-light)')}}>
                    {leadCnt} 👤
                  </span>
                  {isHiddenInKanban && (
                    <span title="Bu bosqich Kanban ko'rinishidan yashirin (is_won/is_lost)"
                      style={{fontSize:'10px', fontWeight:700, color:'#f59e0b', background:'rgba(245,158,11,0.15)', padding:'4px 6px', borderRadius:'4px', border:'1px solid rgba(245,158,11,0.35)', whiteSpace:'nowrap'}}>
                      🙈 Yashirin
                    </span>
                  )}
                  <button
                    title={col.is_won ? "Yutildi belgisini olib tashlash" : "Yutilgan bosqich sifatida belgilash"}
                    onClick={()=>setStageOutcome(col.id, 'won')}
                    style={{padding:'7px 10px', fontSize:'12px', fontWeight:600, borderRadius:'6px', cursor:'pointer',
                      border: '1px solid ' + (col.is_won ? '#22c55e' : 'var(--border-light)'),
                      background: col.is_won ? '#22c55e' : 'transparent',
                      color: col.is_won ? '#fff' : 'var(--text-secondary)'}}>
                    🏆 Yutildi
                  </button>
                  <button
                    title={col.is_lost ? "Muvoffaqiyatsiz belgisini olib tashlash" : "Muvoffaqiyatsiz bosqich sifatida belgilash"}
                    onClick={()=>setStageOutcome(col.id, 'lost')}
                    style={{padding:'7px 10px', fontSize:'12px', fontWeight:600, borderRadius:'6px', cursor:'pointer',
                      border: '1px solid ' + (col.is_lost ? '#ef4444' : 'var(--border-light)'),
                      background: col.is_lost ? '#ef4444' : 'transparent',
                      color: col.is_lost ? '#fff' : 'var(--text-secondary)'}}>
                    ❌ Muvoffaqiyatsiz
                  </button>
                  <button className="btn-danger" style={{padding:'7px 10px'}} onClick={()=>removeCol(col.id)}>O'chirish</button>
                </div>
                );
              })}
              <button className="btn-outline" onClick={addCol}>+ Bosqich Qo'shish</button>
            </div>
            <div style={{display:'flex', justifyContent:'space-between', borderTop:'1px solid var(--border-light)', paddingTop:'14px'}}>
              <button className="btn-primary" onClick={savePipe} disabled={saving}>{saving?'Saqlanmoqda...':'Saqlash'}</button>
              <button className="btn-danger" onClick={deletePipe}>Quvurni O'chirish</button>
            </div>
          </div>
          {isAddingPipe ? (
            <div style={{padding:'16px', background:'var(--bg-hover)', border:'1px dashed var(--border-light)', borderRadius:'8px'}}>
              <span className="label-sm">Yangi quvur nomi:</span>
              <input className="input-base" placeholder="Asosiy savdolar yoki VIP..." value={newPipeName} onChange={e=>setNewPipeName(e.target.value)} />
              <div style={{display:'flex', gap:'8px'}}>
                <button className="btn-success" onClick={createNewPipelineForm}>Yaratish</button>
                <button className="btn-outline" onClick={()=>setIsAddingPipe(false)}>Bekor qilish</button>
              </div>
            </div>
          ) : (
            <button className="btn-outline" style={{width:'100%', padding:'12px'}} onClick={()=>setIsAddingPipe(true)}>+ Yangi Pipeline Yaratish</button>
          )}
        </div>
      );
    };

    // ===== USER MANAGEMENT =====
    const UserManagement = ({ users, setUsers }) => {
      const [isAdding, setIsAdding] = useState(false);
      const [editId,   setEditId]   = useState(null);
      const [form,     setForm]     = useState({username:'', password:'', role:'MANAGER', email:'', moizvonki_email:''});
      const [apiUsers, setApiUsers] = useState(null); // null = not fetched yet
      const [saving,   setSaving]   = useState(false);
      const token = localStorage.getItem('mizon_token');
      const authH = token ? {'Content-Type':'application/json','Authorization':'Bearer '+token} : {'Content-Type':'application/json'};

      // Load users from API
      const loadApiUsers = () => {
        if (!token) return;
        fetch('/api/company/users', {headers: authH})
          .then(r => r.ok ? r.json() : null)
          .then(d => { if (Array.isArray(d)) setApiUsers(d); })
          .catch(() => {});
      };
      useEffect(() => { loadApiUsers(); }, []);

      const displayUsers = apiUsers !== null ? apiUsers : users;

      const saveNewUser = async () => {
        if (!form.username || !form.password) return alert("Barcha qatorlarni to'ldiring!");
        setSaving(true);
        if (token) {
          const r = await fetch('/api/company/users', {method:'POST', headers:authH, body:JSON.stringify(form)});
          const d = await r.json();
          if (!r.ok) { alert(d.error || 'Xato'); setSaving(false); return; }
          loadApiUsers();
        } else {
          setUsers([...users, {...form, id:Date.now().toString()}]);
        }
        setSaving(false); setIsAdding(false); setForm({username:'',password:'',role:'MANAGER',email:'',moizvonki_email:''});
      };

      const deleteU = async (u) => {
        if (!window.confirm(`"${u.username}" ni o'chirasizmi?`)) return;
        if (token && u.id) {
          await fetch(`/api/company/users/${u.id}`, {method:'DELETE', headers:authH});
          loadApiUsers();
        } else {
          setUsers(users.filter(us => us.username !== u.username));
        }
      };

      const saveEdit = async () => {
        if (token && editId) {
          const r = await fetch(`/api/company/users/${editId}`, {method:'PUT', headers:authH, body:JSON.stringify(form)});
          if (!r.ok) { const d=await r.json(); alert(d.error||'Xato'); return; }
          loadApiUsers();
        } else {
          setUsers(users.map(u => u.username===form.username ? form : u));
        }
        setEditId(null);
      };

      return (
        <div style={{marginTop:'8px'}}>
          <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
            {displayUsers.map(u => {
              const uid = u.id || u.username;
              if (editId === uid) return (
                <div key={uid} style={{padding:'12px', background:'var(--bg-hover)', border:'1px solid var(--border-light)', borderRadius:'8px', display:'flex', gap:'8px', flexWrap:'wrap'}}>
                  <input className="input-base" style={{marginBottom:0,flex:1,minWidth:'100px'}} value={form.username} disabled />
                  <input className="input-base" style={{marginBottom:0,flex:1,minWidth:'120px'}} placeholder="Yangi parol (ixtiyoriy)" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} />
                  <input className="input-base" style={{marginBottom:0,flex:1,minWidth:'180px'}} type="email" placeholder="Moizvonki email (ixtiyoriy)" value={form.moizvonki_email||''} onChange={e=>setForm({...form,moizvonki_email:e.target.value})} />
                  <select className="input-base" style={{marginBottom:0}} value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>
                    <option value="MANAGER">MANAGER</option>
                    <option value="CEO">CEO</option>
                    <option value="WATCHER">KUZATUVCHI</option>
                  </select>
                  <button className="btn-primary" onClick={saveEdit}>Saqlash</button>
                  <button className="btn-outline" onClick={()=>setEditId(null)}>Bekor</button>
                </div>
              );
              const roleColor = {CEO:'#01a750', MANAGER:'#3b82f6', WATCHER:'#8b5cf6'}[u.role] || '#888';
              return (
                <div key={uid} style={{display:'flex', justifyContent:'space-between', alignItems:'center', padding:'12px 14px', background:'var(--bg-base)', border:'1px solid var(--border-light)', borderRadius:'8px'}}>
                  <div style={{display:'flex', alignItems:'center', gap:'10px'}}>
                    <div className="avatar" style={{width:'34px', height:'34px', fontSize:'13px', background:`${roleColor}22`, color:roleColor}}>{u.username[0].toUpperCase()}</div>
                    <div>
                      <div style={{fontWeight:600, color:'var(--accent)'}}>{u.username}</div>
                      <div style={{fontSize:'11px', color:'var(--text-muted)', display:'flex', gap:'6px', alignItems:'center'}}>
                        <span style={{padding:'1px 7px', borderRadius:'10px', fontSize:'10px', fontWeight:700, background:`${roleColor}18`, color:roleColor}}>{u.role==='WATCHER'?'KUZATUVCHI':u.role}</span>
                        {u.full_name && u.full_name!==u.username && <span>{u.full_name}</span>}
                        {u.email && <span>{u.email}</span>}
                        {u.moizvonki_email && <span style={{color:'#01a750'}}>📞 {u.moizvonki_email}</span>}
                      </div>
                    </div>
                  </div>
                  <div style={{display:'flex', gap:'8px'}}>
                    <button className="btn-outline" style={{padding:'6px 12px'}} onClick={()=>{setEditId(uid);setForm({username:u.username,password:'',role:u.role||'MANAGER',email:u.email||'',moizvonki_email:u.moizvonki_email||''});}}>Tahrirlash</button>
                    <button className="btn-danger" style={{padding:'6px 12px'}} onClick={()=>deleteU(u)}>O'chirish</button>
                  </div>
                </div>
              );
            })}
          </div>
          {isAdding ? (
            <div style={{padding:'16px', background:'var(--bg-hover)', border:'1px solid var(--border-light)', borderRadius:'8px', marginTop:'14px', display:'flex', flexDirection:'column', gap:'6px'}}>
              <span className="label-sm">Yangi Xodim Ma'lumotlari</span>
              <input className="input-base" placeholder="Login (username)" value={form.username} onChange={e=>setForm({...form,username:e.target.value})} />
              <input className="input-base" placeholder="Email (login uchun)" type="email" value={form.email||''} onChange={e=>setForm({...form,email:e.target.value})} />
              <input className="input-base" placeholder="Maxfiy parol" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} />
              <input className="input-base" placeholder="Moizvonki email (ixtiyoriy — xodim Moizvonki ilovasiga qaysi email bilan kiradi)" type="email" value={form.moizvonki_email||''} onChange={e=>setForm({...form,moizvonki_email:e.target.value})} />
              <select className="input-base" value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>
                <option value="MANAGER">MANAGER (Sotuvchi)</option>
                <option value="CEO">CEO (Boshqaruvchi)</option>
                <option value="WATCHER">KUZATUVCHI (Faqat ko'rish)</option>
              </select>
              <div style={{display:'flex', gap:'8px'}}>
                <button className="btn-primary" onClick={saveNewUser} disabled={saving}>{saving?'Saqlanmoqda...':'Qo\'shish'}</button>
                <button className="btn-outline" onClick={()=>setIsAdding(false)}>Bekor qilish</button>
              </div>
            </div>
          ) : (
            <button className="btn-outline" style={{marginTop:'14px'}} onClick={()=>{setForm({username:'',password:'',role:'MANAGER',email:'',moizvonki_email:''});setIsAdding(true);}}>+ Yangi xodim qo'shish</button>
          )}
        </div>
      );
    };

    // ===== GLOBAL LIMITS =====
    const GlobalLimitsConfig = ({ globalCallLimit, setGlobalCallLimit }) => {
      const [tlimit, setTlimit] = useState(globalCallLimit);
      const [saving, setSaving] = useState(false);
      const [saved,  setSaved]  = useState(false);

      const saveLimit = async () => {
        setSaving(true);
        try {
          const t = localStorage.getItem('mizon_token');
          const r = await fetch('/api/company/settings', {
            method:'PUT',
            headers:{'Content-Type':'application/json','Authorization':'Bearer '+t},
            body: JSON.stringify({ call_limit: tlimit }),
          });
          const d = await r.json();
          if (d.success) {
            setGlobalCallLimit(tlimit);
            localStorage.setItem('mizon_callLimit', String(tlimit));
            setSaved(true); setTimeout(()=>setSaved(false), 2500);
          } else { alert('❌ ' + (d.error || 'Saqlashda xato')); }
        } catch(e) { alert('❌ Server xatosi'); }
        setSaving(false);
      };

      return (
        <div style={{padding:'20px', background:'var(--bg-hover)', border:'1px solid var(--border-light)', borderRadius:'8px'}}>
          <span className="label-sm">Avtomatik LOST Limit (Call Limit)</span>
          <p style={{fontSize:'12px', color:'var(--text-muted)', marginBottom:'16px'}}>
            Ushbu raqam mijoz bilan bog'lanish uchun berilgan maksimal urinishlar soni. Limit tugasa tizim mijozni LOST statusiga o'tkazadi.
          </p>
          <div style={{display:'flex', gap:'12px', alignItems:'center'}}>
            <input type="number" className="input-base" style={{marginBottom:0, width:'100px', fontSize:'18px'}} value={tlimit} min={1} max={50} onChange={e=>setTlimit(Number(e.target.value))} />
            <button className="btn-primary" onClick={saveLimit} disabled={saving} style={{minWidth:'110px'}}>
              {saving ? 'Saqlanmoqda...' : saved ? '✅ Saqlandi!' : 'Tasdiqlash'}
            </button>
          </div>
        </div>
      );
    };

    // ===== V63: DUBLIKAT LIDLARNI ANIQLASH VA BIRLASHTIRISH =====
    // Bir xil telefon raqamiga ega bir nechta mustaqil lid (masalan Facebook forma
    // qayta to'ldirilganda yoki qo'lda ikkinchi marta kiritilganda paydo bo'ladi) —
    // KPI/hisobotlarda bitta mijozni ikki marta ko'rsatadi. Bu panel shunday
    // guruhlarni topadi va CEO birini "asosiy" qilib qolgan(lar)ini birlashtira oladi.
    const DuplicateLeadsPanel = () => {
      const [groups,  setGroups]  = useState(null); // null = hali skan qilinmagan
      const [loading, setLoading] = useState(false);
      const [keepSel, setKeepSel] = useState({}); // { [phoneTail]: leadId }
      const [msg,     setMsg]     = useState('');
      const flash = (m) => { setMsg(m); setTimeout(()=>setMsg(''), 4000); };

      const token = localStorage.getItem('mizon_token');
      const H = { 'Content-Type':'application/json', ...(token ? {'Authorization':'Bearer '+token} : {}) };

      const scan = () => {
        setLoading(true);
        fetch('/api/leads/duplicates', { headers: H })
          .then(r => r.json())
          .then(d => {
            const gs = Array.isArray(d.groups) ? d.groups : [];
            setGroups(gs);
            const initSel = {};
            gs.forEach(g => { initSel[g.phoneTail] = g.leads[0]?.id; });
            setKeepSel(initSel);
          })
          .catch(() => setGroups([]))
          .finally(() => setLoading(false));
      };

      const merge = async (group) => {
        const keepId = keepSel[group.phoneTail];
        const removeIds = group.leads.map(l => l.id).filter(id => id !== keepId);
        if (!removeIds.length) return;
        if (!window.confirm(`${removeIds.length} ta dublikat lid asosiy lidga birlashtirilsin va o'chirilsinmi? Bu amalni ortga qaytarib bo'lmaydi.`)) return;
        const r = await fetch('/api/leads/merge', { method:'POST', headers:H, body: JSON.stringify({ keepId, removeIds }) });
        const d = await r.json();
        if (d.success) { flash('✅ Birlashtirildi'); scan(); }
        else flash('❌ ' + (d.error || 'Xato'));
      };

      return (
        <div>
          <h3 style={{marginBottom:'6px', fontWeight:600}}>Dublikat lidlar</h3>
          <p style={{fontSize:'12px', color:'var(--text-muted)', marginBottom:'14px'}}>
            Bir xil telefon raqamiga ega, lekin alohida yaratilgan lidlarni topadi (masalan bitta mijoz Facebook formasini ikki marta to'ldirsa). Har bir guruhda qaysi lid "asosiy" bo'lib qolishini tanlang — qolganlari shu lidga birlashtiriladi (chatlogs birlashadi) va o'chiriladi.
          </p>
          <button className="btn-outline" onClick={scan} disabled={loading} style={{marginBottom:'16px'}}>
            {loading ? 'Skanerlanmoqda...' : (groups === null ? 'Dublikatlarni qidirish' : 'Qayta skanerlash')}
          </button>

          {msg && (
            <div style={{padding:'8px 14px', borderRadius:'8px', marginBottom:'14px', fontSize:'13px',
              background: msg.startsWith('✅') ? 'rgba(90,223,129,0.1)' : 'rgba(255,80,80,0.1)',
              color: msg.startsWith('✅') ? 'var(--success)' : 'var(--danger)'}}>{msg}</div>
          )}

          {groups !== null && groups.length === 0 && (
            <div style={{padding:'20px', textAlign:'center', color:'var(--text-muted)', background:'var(--bg-base)', borderRadius:'8px', border:'1px dashed var(--border-light)'}}>
              Dublikat topilmadi 🎉
            </div>
          )}

          {groups && groups.map(g => (
            <div key={g.phoneTail} style={{border:'1px solid var(--border-light)', borderRadius:'10px', padding:'14px', marginBottom:'12px'}}>
              <div style={{fontSize:'12px', color:'var(--text-muted)', marginBottom:'10px'}}>
                Telefon: ...{g.phoneTail} · {g.leads.length} ta lid
              </div>
              {g.leads.map(l => (
                <label key={l.id} style={{display:'flex', alignItems:'center', gap:'10px', padding:'8px', borderRadius:'6px', cursor:'pointer',
                  background: keepSel[g.phoneTail] === l.id ? 'rgba(1,167,80,0.08)' : 'transparent'}}>
                  <input type="radio" name={`keep_${g.phoneTail}`} checked={keepSel[g.phoneTail] === l.id}
                    onChange={()=>setKeepSel({...keepSel, [g.phoneTail]: l.id})} />
                  <div style={{flex:1, fontSize:13}}>
                    <b>#{l.id} {l.name}</b>
                    <span style={{color:'var(--text-muted)', marginLeft:'8px'}}>
                      {l.owner} · {l.stage_name || '—'} {l.is_won ? '🏆' : l.is_lost ? '❌' : ''} · {l.chatlogs_count} ta yozuv · {l.created_at ? new Date(l.created_at).toLocaleDateString('uz-UZ') : ''}
                    </span>
                  </div>
                  {keepSel[g.phoneTail] === l.id && <span style={{fontSize:11, fontWeight:700, color:'var(--success)'}}>ASOSIY</span>}
                </label>
              ))}
              <button className="btn-primary" style={{marginTop:'10px', fontSize:'12px', padding:'6px 12px'}} onClick={()=>merge(g)}>
                Qolganlarini shu lidga birlashtirish
              </button>
            </div>
          ))}
        </div>
      );
    };

    const LostReasonsConfig = () => {
      const [reasons, setReasons] = useState(null); // null = hali yuklanmagan
      const [newLabel, setNewLabel] = useState('');
      const [editingId, setEditingId] = useState(null);
      const [editingLabel, setEditingLabel] = useState('');
      const [saving, setSaving] = useState(false);
      const [msg, setMsg] = useState('');
      const flash = (m) => { setMsg(m); setTimeout(()=>setMsg(''), 4000); };

      const token = localStorage.getItem('mizon_token');
      const H = { 'Content-Type':'application/json', ...(token ? {'Authorization':'Bearer '+token} : {}) };

      const load = () => {
        fetch('/api/lost-reasons', { headers: H })
          .then(r => r.json())
          .then(d => setReasons(Array.isArray(d.reasons) ? d.reasons : []))
          .catch(() => setReasons([]));
      };

      useEffect(() => { load(); }, []);

      const add = async () => {
        if (!newLabel.trim()) return;
        setSaving(true);
        try {
          const r = await fetch('/api/lost-reasons', { method:'POST', headers:H, body: JSON.stringify({ label:newLabel.trim() }) });
          const d = await r.json();
          if (d.success) { setNewLabel(''); load(); }
          else flash('❌ ' + (d.error || 'Xato'));
        } finally { setSaving(false); }
      };

      const save = async (id) => {
        if (!editingLabel.trim()) return;
        const r = await fetch(`/api/lost-reasons/${id}`, { method:'PUT', headers:H, body: JSON.stringify({ label:editingLabel.trim() }) });
        const d = await r.json();
        if (d.success) { setEditingId(null); load(); }
        else flash('❌ ' + (d.error || 'Xato'));
      };

      const remove = async (id) => {
        if (!window.confirm("Ushbu sababni o'chirishni tasdiqlaysizmi?")) return;
        const r = await fetch(`/api/lost-reasons/${id}`, { method:'DELETE', headers:H });
        const d = await r.json();
        if (d.success) load();
        else flash('❌ ' + (d.error || 'Xato'));
      };

      return (
        <div>
          <h3 style={{marginBottom:'6px', fontWeight:600}}>Muvaffaqiyatsizlik sabablari</h3>
          <p style={{fontSize:'12px', color:'var(--text-muted)', marginBottom:'14px'}}>
            Lid "Yo'qotildi" bosqichiga o'tkazilganda xodim shu ro'yxatdan sababni tanlashi majburiy bo'ladi. Ro'yxatni faqat CEO boshqara oladi.
          </p>

          {msg && (
            <div style={{padding:'8px 14px', borderRadius:'8px', marginBottom:'14px', fontSize:'13px',
              background: msg.startsWith('✅') ? 'rgba(90,223,129,0.1)' : 'rgba(255,80,80,0.1)',
              color: msg.startsWith('✅') ? 'var(--success)' : 'var(--danger)'}}>{msg}</div>
          )}

          <div style={{display:'flex', gap:'8px', marginBottom:'16px'}}>
            <input className="input-base" style={{flex:1}} placeholder="Yangi sabab matni..." value={newLabel}
              onChange={e=>setNewLabel(e.target.value)} onKeyDown={e=>{ if(e.key==='Enter') add(); }} />
            <button className="btn-primary" disabled={saving || !newLabel.trim()} onClick={add}>Qo'shish</button>
          </div>

          {reasons === null && <div style={{color:'var(--text-muted)', fontSize:13}}>Yuklanmoqda...</div>}
          {reasons !== null && reasons.length === 0 && (
            <div style={{padding:'20px', textAlign:'center', color:'var(--text-muted)', background:'var(--bg-base)', borderRadius:'8px', border:'1px dashed var(--border-light)'}}>
              Hali sabab qo'shilmagan
            </div>
          )}

          {reasons && reasons.map(r => (
            <div key={r.id} style={{display:'flex', alignItems:'center', gap:'10px', border:'1px solid var(--border-light)', borderRadius:'8px', padding:'10px 12px', marginBottom:'8px'}}>
              {editingId === r.id ? (
                <>
                  <input className="input-base" style={{flex:1}} value={editingLabel} onChange={e=>setEditingLabel(e.target.value)}
                    onKeyDown={e=>{ if(e.key==='Enter') save(r.id); }} autoFocus />
                  <button className="btn-primary" style={{padding:'6px 12px', fontSize:12}} onClick={()=>save(r.id)}>Saqlash</button>
                  <button className="btn-outline" style={{padding:'6px 12px', fontSize:12}} onClick={()=>setEditingId(null)}>Bekor</button>
                </>
              ) : (
                <>
                  <div style={{flex:1, fontSize:13}}>{r.label}</div>
                  <button className="btn-outline" style={{padding:'6px 12px', fontSize:12}} onClick={()=>{ setEditingId(r.id); setEditingLabel(r.label); }}>Tahrirlash</button>
                  <button className="btn-outline" style={{padding:'6px 12px', fontSize:12, color:'var(--danger)'}} onClick={()=>remove(r.id)}>O'chirish</button>
                </>
              )}
            </div>
          ))}
        </div>
      );
    };

    // ===== INTEGRATIONS =====
    // ┌──────────────────────────────────────────────────────────────────────────┐
    // │ WEBHOOK STATE RESET BUG — TUSHUNTIRISH (kod bilmaydigan uchun ham):        │
    // │ WebhookFlow komponenti IntegrationsModule ICHIDA yaratilgan. Integrations   │
    // │ Module har safar qayta chizilganda (masalan, "Nusxalash" tugmasi bosilganda │
    // │ yoki har 30 soniyalik yangilanishda) WebhookFlow YANGI funksiya bo'lib       │
    // │ qayta tug'ilardi. React buni "boshqa komponent" deb bilib, eskisini o'chirib │
    // │ yangisini chizardi → foydalanuvchi tanlagan funnel, test natijasi, ochilgan  │
    // │ bo'limlar — HAMMASI nolga qaytardi.                                          │
    // │ YECHIM: WebhookFlow funksiyasini bir marta yaratamiz va shu yerda saqlaymiz  │
    // │ (kesh). Keyingi safar o'sha bitta funksiyani qayta ishlatamiz — identifikatsi-│
    // │ yasi o'zgarmaydi, shuning uchun React uni o'chirmaydi va holat saqlanib qoladi.│
    // │ Barcha tashqi ma'lumotlar (URL, kalit, funnel ro'yxati va h.k.) PROPS orqali  │
    // │ uzatiladi — shuning uchun eski (stale) qiymat muammosi ham bo'lmaydi.         │
    // └──────────────────────────────────────────────────────────────────────────┘
    let __WebhookFlowImpl = null;
    let __VoipDiagnosticsImpl = null;

    const IntegrationsModule = ({ formSettings, setFormSettings, formFields, setFormFields }) => {
      const [configs,     setConfigs]     = useState(() => { try { return JSON.parse(localStorage.getItem('mizon_integrations')||'{}'); } catch{return {};} });
      const [apiKeys,     setApiKeys]     = useState(() => { try { return JSON.parse(localStorage.getItem('mizon_api_keys_local')||'[]'); } catch{return [];} });
      // Pipelines list (for webform link generation)
      const [intgPipelines] = useState(() => { try { return JSON.parse(localStorage.getItem('mizon_pipelines')||'[]'); } catch{return [];} });
      // Company slug (subdomain → URL param → session dan ketma-ket qidirish)
      const intgCompanySlug = (() => {
        // 1. Subdomain: kompaniya.mizon-crm.uz
        const host = window.location.hostname;
        const DOMAIN = 'mizon-crm.uz';
        if (host !== DOMAIN && host !== 'www.'+DOMAIN && host.endsWith('.'+DOMAIN)) {
          const sub = host.slice(0, host.length - DOMAIN.length - 1);
          if (sub && sub !== 'www') return sub;
        }
        // 2. URL parametr: ?company=slug
        const urlSlug = new URLSearchParams(window.location.search).get('company');
        if (urlSlug) return urlSlug;
        // 3. Kirgan foydalanuvchining session ma'lumotlaridan
        try {
          const session = JSON.parse(localStorage.getItem('mizon_session') || 'null');
          if (session?.companySlug) return session.companySlug;
        } catch {}
        return '';
      })();
      const [activeModal, setActiveModal] = useState(null);
      const [formData,    setFormData]    = useState({});
      const [copiedItem,  setCopiedItem]  = useState(null);
      const [msg,         setMsg]         = useState('');
      const [saving,      setSaving]      = useState(false);

      // ── Webform modal state — IIFE ichida emas, top-level da (React hooks qoidasi) ──
      const [wfPipe,        setWfPipe]        = useState('');
      const [wfLink,        setWfLink]        = useState('');
      const [wfCopied,      setWfCopied]      = useState(false);
      const [wfSaving,      setWfSaving]      = useState(false);
      const [wfSaved,       setWfSaved]       = useState(false);
      const [localTitle,    setLocalTitle]    = useState('');
      const [localSubtitle, setLocalSubtitle] = useState('');
      const [localFields,   setLocalFields]   = useState([]);
      const [activeWfTab,   setActiveWfTab]   = useState('design');

      const authH = () => {
        const t = localStorage.getItem('mizon_token');
        return {'Content-Type':'application/json', 'Authorization':'Bearer '+t};
      };

      // Load existing integrations from backend on mount
      useEffect(() => {
        const H = {'Authorization':'Bearer '+localStorage.getItem('mizon_token')};

        // API tomonidan boshqariladigan barcha platformalar
        // Bu ro'yxatdagi platformalar faqat DB dan yuklanadi — localStorage dagi eskilar tozalanadi
        const API_PLATFORMS = ['facebook','instagram','telegram','webhook','google_sheets','meta_capi'];

        // Load platform integrations
        fetch('/api/integrations', {headers:H}).then(r=>r.ok?r.json():null).then(list => {
          if (!Array.isArray(list)) return;
          const loaded = {};
          list.forEach(cfg => {
            if (['facebook','instagram'].includes(cfg.platform)) {
              if (!loaded[cfg.platform]) loaded[cfg.platform] = [];
              loaded[cfg.platform].push({
                id:            cfg.id,
                page_id:       cfg.page_id || '',
                form_id:       cfg.form_id || '',
                _connected_at: cfg.created_at || new Date().toISOString(),
                ...(cfg.extra_config || {}),
              });
            } else {
              loaded[cfg.platform] = {
                page_id:       cfg.page_id      || '',
                form_id:       cfg.form_id      || '',
                _connected_at: cfg.created_at   || new Date().toISOString(),
                ...(cfg.extra_config || {}),
              };
            }
          });
          setConfigs(prev => {
            // localStorage dagi eski platform ma'lumotlarini tozalash,
            // so'ng faqat DB dan kelganlarni qo'yish
            const cleaned = {...prev};
            API_PLATFORMS.forEach(p => { delete cleaned[p]; });
            const merged = {...cleaned, ...loaded};
            localStorage.setItem('mizon_integrations', JSON.stringify(merged));
            return merged;
          });
        }).catch(()=>{});

        // Load VoIP config
        fetch('/api/voip/config', {headers:H}).then(r=>r.ok?r.json():null).then(d => {
          setConfigs(prev => {
            const upd = {...prev};
            if (d?.configured) {
              // VoIP ulangan — ma'lumotlarni yangilash
              upd.voip = { user_name:d.user_name, caller_id:d.caller_id, subdomain:d.subdomain, _connected_at:d.created_at||new Date().toISOString() };
            } else {
              // VoIP ulangan emas — localStorage dagi eski ma'lumotni o'chirish
              delete upd.voip;
            }
            localStorage.setItem('mizon_integrations', JSON.stringify(upd));
            return upd;
          });
        }).catch(()=>{});

        // Load API keys
        fetch('/api/api-keys', {headers:H}).then(r=>r.ok?r.json():null).then(list => {
          if (!Array.isArray(list)) return;
          const keys = list.map(k=>({id:k.id, token:k.key_value||k.label, created_at:k.created_at}));
          if (keys.length) { setApiKeys(keys); localStorage.setItem('mizon_api_keys_local', JSON.stringify(keys)); }
        }).catch(()=>{});
      }, []);

      // Webform modal ochilganda local state ni yangilash
      useEffect(() => {
        if (activeModal === 'webformlink') {
          setWfPipe(intgPipelines[0]?.id || '');
          setWfLink(''); setWfCopied(false); setWfSaving(false); setWfSaved(false);
          setLocalTitle(formSettings?.form_title || '');
          setLocalSubtitle(formSettings?.form_subtitle || '');
          setLocalFields(formFields ? [...formFields] : []);
          setActiveWfTab('design');
        }
      }, [activeModal]);

      // Webform modal funksiyalari (yuqoridagi state larga murojaat qiladi)
      const generateLink = () => {
        if (!wfPipe) return alert('Avval quvurni tanlang!');
        const base = window.location.origin + window.location.pathname;
        const slugParam = intgCompanySlug && !window.location.hostname.endsWith('.mizon-crm.uz')
          ? `&company=${intgCompanySlug}` : '';
        const link = `${base}?leadForm=true&pipe=${wfPipe}${slugParam}`;
        setWfLink(link);
        navigator.clipboard?.writeText(link).catch(()=>{});
        setWfCopied(true); setTimeout(()=>setWfCopied(false), 2500);
      };
      const wfSaveAll = async () => {
        setWfSaving(true);
        const t = localStorage.getItem('mizon_token');
        if (t) {
          try {
            await fetch('/api/company/settings', {
              method:'PUT',
              headers:{'Content-Type':'application/json','Authorization':'Bearer '+t},
              body:JSON.stringify({form_title:localTitle, form_subtitle:localSubtitle})
            });
            if (setFormSettings) setFormSettings({form_title:localTitle, form_subtitle:localSubtitle});
          } catch(e) { console.error('Saqlashda xato:', e); }
        }
        if (setFormFields) setFormFields(localFields);
        localStorage.setItem('mizon_formFields', JSON.stringify(localFields));
        setWfSaving(false); setWfSaved(true);
        setTimeout(()=>setWfSaved(false), 2500);
      };
      const wfTabSt = (id) => ({
        padding:'8px 18px', fontSize:'12px', fontWeight:600, cursor:'pointer', borderRadius:'8px',
        background: activeWfTab===id ? 'var(--primary-container)' : 'transparent',
        color: activeWfTab===id ? '#fff' : 'var(--text-muted)',
        border: 'none', transition:'all 0.15s'
      });

      const flash = (m) => { setMsg(m); setTimeout(()=>setMsg(''), 3200); };
      const copyText = (text, id) => {
        navigator.clipboard?.writeText(text).catch(()=>{});
        setCopiedItem(id); setTimeout(()=>setCopiedItem(null), 2000);
      };

      const saveConfig = async (key, data) => {
        setSaving(true);
        const intgName = ALL_INTG.find(i=>i.key===key)?.name || key;
        try {
          let ok = false;
          if (key === 'voip') {
            // VoIP: dedicated endpoint
            const r = await fetch('/api/voip/config', {method:'POST', headers:authH(), body:JSON.stringify({
              user_name: data.user_name, api_key: data.api_key,
              caller_id: data.caller_id, subdomain: data.subdomain,
            })});
            ok = r.ok;
            if (!r.ok) { const e=await r.json(); throw new Error(e.error||'Server xatosi'); }
          } else if (key === 'telegram') {
            // Telegram: register webhook with Telegram Bot API
            const r = await fetch('/api/integrations/telegram/setup', {method:'POST', headers:authH(), body:JSON.stringify({
              bot_token: data.bot_token, chat_id: data.chat_id||'',
            })});
            const d = await r.json();
            if (!r.ok) throw new Error(d.error||'Telegram webhook ro\'yxatdan o\'tmadi');
            ok = true;
          } else {
            // Facebook, Instagram, Custom Webhook
            const r = await fetch('/api/integrations', {method:'POST', headers:authH(), body:JSON.stringify({
              platform:      key,
              page_id:       data.page_id       || data.account_id || null,
              form_id:       data.form_id        || null,
              access_token:  data.access_token   || null,
              field_mapping: data._fm            || {},   // AmoCRM-style field mapping
              extra_config:  {name: data.name, secret: data.secret, account_id: data.account_id},
            })});
            ok = r.ok;
            if (!r.ok) { const e=await r.json(); throw new Error(e.error||'Server xatosi'); }
          }
          const updated = {...configs, [key]: {...data, _connected_at: new Date().toISOString()}};
          setConfigs(updated); localStorage.setItem('mizon_integrations', JSON.stringify(updated));
          flash('✅ ' + intgName + ' integratsiyasi saqlandi');
        } catch(e) {
          flash('❌ ' + e.message);
        }
        setSaving(false);
        setActiveModal(null);
      };

      const disconnectIntg = async (key) => {
        if (!window.confirm('Integratsiyani uzasizmi?')) return;
        try {
          if (key === 'voip') {
            await fetch('/api/voip/config', {method:'DELETE', headers:authH()});
          } else if (key !== 'telegram') {
            await fetch(`/api/integrations/${encodeURIComponent(key)}`, {method:'DELETE', headers:authH()});
          }
        } catch {}
        const updated = {...configs}; delete updated[key];
        setConfigs(updated); localStorage.setItem('mizon_integrations', JSON.stringify(updated));
        flash('🔌 Integratsiya uzildi'); setActiveModal(null);
      };

      const openModal = (intg) => {
        const saved = configs[intg.key] || {};
        // Load saved field mapping or default for Facebook
        const fm = saved._fm || (intg.showMapping ? {...DEFAULT_FM} : {});
        setFormData({...saved, _fm: fm});
        setActiveModal(intg);
      };
      const genApiKey = async () => {
        const token = 'mzk_'+Math.random().toString(36).substr(2,14)+Date.now().toString(36);
        try {
          const r = await fetch('/api/api-keys', {method:'POST', headers:authH(), body:JSON.stringify({service:'mizon_crm', label:'API Key '+new Date().toLocaleDateString(), key_value:token})});
          if (r.ok) {
            const k = await r.json();
            const upd = [...apiKeys, {id:k.id||Date.now(), token:k.label||token, created_at:k.created_at||new Date().toISOString()}];
            setApiKeys(upd); localStorage.setItem('mizon_api_keys_local', JSON.stringify(upd));
            return;
          }
        } catch {}
        // Fallback: local only
        const k = {id:Date.now(), token, created_at:new Date().toISOString()};
        const upd = [...apiKeys, k]; setApiKeys(upd); localStorage.setItem('mizon_api_keys_local', JSON.stringify(upd));
      };
      const delApiKey = async (id) => {
        try { await fetch(`/api/api-keys/${id}`, {method:'DELETE', headers:authH()}); } catch {}
        const upd = apiKeys.filter(k=>k.id!==id); setApiKeys(upd); localStorage.setItem('mizon_api_keys_local', JSON.stringify(upd));
      };

      const origin = window.location.origin;

      // AmoCRM uslubida Facebook maydon nomlari → CRM maydonlari moslash
      const FB_FIELDS = [
        {fb:'full_name',    lbl:'Ism va familiya (full_name)'},
        {fb:'first_name',   lbl:'Ism (first_name)'},
        {fb:'last_name',    lbl:'Familiya (last_name)'},
        {fb:'email',        lbl:'Elektron pochta (email)'},
        {fb:'phone_number', lbl:'Telefon raqami (phone_number)'},
        {fb:'city',         lbl:'Shahar (city)'},
        {fb:'country',      lbl:'Mamlakat (country)'},
        {fb:'company_name', lbl:'Kompaniya (company_name)'},
        {fb:'job_title',    lbl:'Lavozim (job_title)'},
        {fb:'comments',     lbl:'Izoh/xabar (comments)'},
      ];
      const CRM_OPTS = [
        {v:'',           l:'— O\'tkazib yuborish —'},
        {v:'name',       l:'Ism (name)'},
        {v:'email',      l:'Email'},
        {v:'phone',      l:'Telefon (phone)'},
        {v:'region',     l:'Hudud / Shahar'},
        {v:'company',    l:'Kompaniya'},
        {v:'note',       l:'Izoh / Vazifa tavsifi'},
      ];
      // Default field mapping (Odoo crm.lead uslubi)
      const DEFAULT_FM = {full_name:'name', email:'email', phone_number:'phone', city:'region', company_name:'company', comments:'note'};

      const ALL_INTG = [
        { key:'telegram',  name:'Telegram Bot', logo:'send', color:'#0088cc', bg:'rgba(0,136,204,0.12)',
          desc:'Bot orqali leadlarni avtomatik qabul qiling va mijozlarga xabar yuboring',
          fields:[
            {k:'bot_token', label:'Bot Token — @BotFather dan /newbot buyrug\'i orqali oling', ph:'7123456789:AAFxyz...', t:'text'},
            {k:'chat_id',   label:'Admin Chat ID — sizga xabarnomalar keladigan chat (ixtiyoriy)', ph:'-100123456789 yoki 123456789', t:'text'},
          ],
          wh:{label:'Webhook — saqlash tugmasini bossangiz avtomatik ro\'yxatdan o\'tkaziladi', url:`${origin}/api/webhook/telegram`} },

        { key:'instagram', name:'Instagram', logo:'photo_camera', color:'#E4405F', bg:'rgba(228,64,95,0.12)',
          desc:'Instagram Direct xabarlardan avtomatik lead yaratish — maydon moslash shart emas',
          igNote:true,
          fields:[
            {k:'access_token', label:'Page Access Token — Meta Business Suite → Sozlamalar → API', ph:'EAABwzLjNMZB...', t:'password'},
            {k:'account_id',   label:'Instagram Business Account ID (Sahifangizning IG ID si)', ph:'17841400000000000', t:'text'},
          ],
          wh:{label:'Webhook URL — Meta Developer Dashboard → Webhooks ga kiriting', url:`${origin}/api/webhook/meta`},
          verifyToken:'mizon_meta_webhook_v1' },

        { key:'facebook', name:'Facebook Ads', logo:'groups', color:'#1877F2', bg:'rgba(24,119,242,0.12)',
          desc:'Lead Ads formalarini real-time CRM ga yuklash — maydon moslash bilan',
          showMapping:true,
          fields:[
            {k:'access_token', label:'Page Access Token — Meta Business Suite → Sozlamalar → API', ph:'EAABwzLjNMZB...', t:'password'},
            {k:'page_id',      label:'Facebook Page ID — sahifa sozlamalaridan topasiz', ph:'123456789012345', t:'text'},
            {k:'form_id',      label:'Lead Form ID — ixtiyoriy (bo\'sh = barcha formalar qabul qilinadi)', ph:'', t:'text'},
          ],
          wh:{label:'Webhook URL — Meta Developer Dashboard → Webhooks → leadgen ga kiriting', url:`${origin}/api/webhook/meta`},
          verifyToken:'mizon_meta_webhook_v1' },

        { key:'webhook', name:'Custom Webhook', logo:'webhook', color:'#6366f1', bg:'rgba(99,102,241,0.12)',
          desc:'Istalgan sayt yoki tizimdan POST so\'rov orqali lead yuborish imkoniyati',
          customUI: true },                  // V57: interactive WebhookFlow komponent ishlatiladi

        { key:'voip', name:'Moizvonki VoIP', logo:'call', color:'#01a750', bg:'rgba(1,167,80,0.12)',
          desc:'Mobil ilova orqali qo\'ng\'iroqlar avtomatik CRM ga yoziladi (kiruvchi + chiquvchi + yozuv)',
          intro:{
            title:'Moizvonki qanday ishlaydi?',
            steps:[
              'Xodim smartfoniga Moizvonki ilovasini o\'rnatadi va o\'z hisobiga kiradi.',
              'Mijoz qo\'ng\'iroq qilganda yoki xodim qo\'ng\'iroq qilganda — ilova qo\'ng\'iroqni qayd etib, Moizvonki serveriga yuboradi.',
              'Sozlamani saqlaganingizda CRM o\'zi Moizvonki API ga "webhook.subscribe" so\'rovini yuboradi — kabinetda hech narsani qo\'lda kiritish shart emas. Moizvonki shundan keyin har bir hodisani CRM ga uzatadi.',
              'CRM dan "Qo\'ng\'iroq qilish" tugmasi bosilsa — Moizvonki avval xodim telefonini, keyin mijozni jiringlatadi (click-to-call).',
            ],
            note:'Moizvonki — bu SIP/VoIP-trunk emas, balki mobil ilova asosli xizmat. "Operator telefoni" — bu xodim smartfonining raqami (Moizvonki ilovasi o\'rnatilgan), tashqi telefoniya raqami emas. Kabinetda webhook URL kiritish maydoni umuman yo\'q — webhook\'lar faqat API orqali ro\'yxatdan o\'tkaziladi (CRM buni avtomatik qiladi).',
          },
          fields:[
            {k:'subdomain',  label:'Subdomain — kompaniya prefiksi (https://___.moizvonki.ru)', ph:'mycompany', t:'text',
              hint:'Moizvonki kabinetingiz manzili masalan https://mycompany.moizvonki.ru bo\'lsa — bu yerga faqat "mycompany" yozing (".moizvonki.ru" qismini qo\'shmang).'},
            {k:'user_name',  label:'User Name — Moizvonki kabinetiga kirish email', ph:'admin@example.com', t:'text',
              hint:'Moizvonki kabineti (mycompany.moizvonki.ru) ga qaysi email bilan kirsangiz — shuni kiriting. API so\'rovlarda autentifikatsiya uchun ishlatiladi.'},
            {k:'api_key',    label:'API Key — Moizvonki kabineti → Настройки → Интеграции → API', ph:'mz_abc123...', t:'password',
              hint:'Kalit kabinetning "Настройки → Интеграции" bo\'limidan olinadi ("Ваш ключ API" qatori). Har bir akkaunt uchun individual beriladi.'},
            {k:'caller_id',  label:'Operator telefoni — Moizvonki ilovasi o\'rnatilgan smartfon raqami', ph:'+998901234567', t:'text',
              hint:'CRM dan "Qo\'ng\'iroq" tugmasi bosilganda Moizvonki avval shu telefonni jiringlatadi, javob bersangiz — mijozga ulaydi. Bu xodim shaxsiy telefoni, SIP raqami emas.'},
          ],
          // wh — endi qo'lda kiritish shart emas (webhook.subscribe API orqali avtomatik ro'yxatdan o'tadi).
          //      Lekin diagnostika uchun URL ni baribir ko'rsatamiz (CRM Moizvonki ga shu URL ni jo'natadi).
          wh:{label:'ℹ️  CRM Moizvonki ga shu URL ni avtomatik ro\'yxatdan o\'tkazadi (qo\'lda kiritish shart emas)',
              url:`${origin}/api/webhook/moizvonki${(()=>{ try { const s = JSON.parse(localStorage.getItem('mizon_session')||'null'); return s?.companyId ? '?company_id='+s.companyId : ''; } catch { return ''; } })()}`} },

        { key:'google_sheets', name:'Google Sheets', logo:'table_chart', color:'#0f9d58', bg:'rgba(15,157,88,0.12)',
          desc:'Facebook Lead Ads → Google Sheets → CRM: Apps Script orqali avtomatik sinxronizatsiya',
          customUI: true },

        { key:'meta_capi', name:'Meta Conversions API', logo:'trending_up', color:'#1877F2', bg:'rgba(24,119,242,0.12)',
          desc:'Server-tomondan Meta\'ga konversiya eventlari (Lead/Purchase) yuborish — App Review kerak emas',
          customUI: true },
      ];

      const cfgIsOn = (key) => { const c = configs[key]; return Array.isArray(c) ? c.length > 0 : !!c; };
      const cfgCount = (key) => { const c = configs[key]; return Array.isArray(c) ? c.length : (cfgIsOn(key) ? 1 : 0); };
      const connected = ALL_INTG.filter(i => cfgIsOn(i.key));

      // ── Card component ──────────────────────────────────────────────
      const IntgCard = ({intg}) => {
        const isOn  = cfgIsOn(intg.key);
        const count = cfgCount(intg.key);
        return (
          <div onClick={()=>openModal(intg)} style={{background:'var(--bg-surface)', border:`1px solid ${isOn?intg.color+'50':'var(--outline-variant)'}`, borderRadius:'13px', padding:'18px', cursor:'pointer', transition:'border-color 0.18s, box-shadow 0.18s', position:'relative', overflow:'hidden'}}
            onMouseEnter={e=>{e.currentTarget.style.borderColor=intg.color+'90'; e.currentTarget.style.boxShadow=`0 4px 18px ${intg.color}25`;}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=isOn?intg.color+'50':'var(--outline-variant)'; e.currentTarget.style.boxShadow='none';}}>
            {isOn && <div style={{position:'absolute',top:'12px',right:'12px',width:'8px',height:'8px',borderRadius:'50%',background:'#01a750',boxShadow:'0 0 0 3px rgba(1,167,80,0.2)'}}></div>}
            <div style={{width:'46px',height:'46px',background:intg.bg,borderRadius:'12px',display:'flex',alignItems:'center',justifyContent:'center',marginBottom:'12px'}}><span className="material-symbols-outlined" style={{fontSize:'24px',color:intg.color}}>{intg.logo}</span></div>
            <div style={{fontWeight:700,fontSize:'14px',marginBottom:'5px'}}>{intg.name}</div>
            <div style={{fontSize:'12px',color:'var(--text-muted)',lineHeight:'1.55',marginBottom:'14px',minHeight:'36px'}}>{intg.desc}</div>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <span style={{fontSize:'10px',fontWeight:700,padding:'3px 9px',borderRadius:'20px',background:isOn?'rgba(1,167,80,0.14)':'var(--surface-variant)',color:isOn?'#01a750':'var(--text-muted)',border:isOn?'1px solid rgba(1,167,80,0.3)':'1px solid transparent'}}>
                {isOn ? (count > 1 ? `● ${count} ta ulangan` : '● Ulangan') : '○ Ulanmagan'}
              </span>
              <span style={{fontSize:'12px',color:intg.color,fontWeight:600}}>{isOn ? (count > 1 ? `+Ulash →` : 'Tahrirlash →') : 'Ulash →'}</span>
            </div>
          </div>
        );
      };

      // ── Divider with label ──────────────────────────────────────────
      const Divider = ({label}) => (
        <div style={{display:'flex',alignItems:'center',gap:'12px',margin:'8px 0 16px'}}>
          <div style={{flex:1,height:'1px',background:'var(--outline-variant)'}}></div>
          <span style={{fontSize:'10px',fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.1em',whiteSpace:'nowrap'}}>{label}</span>
          <div style={{flex:1,height:'1px',background:'var(--outline-variant)'}}></div>
        </div>
      );

      return (
        <div style={{maxWidth:'920px',margin:'0 auto'}}>
          {msg && <div style={{background:msg.startsWith('✅')?'rgba(1,167,80,0.1)':'rgba(239,68,68,0.08)',border:`1px solid ${msg.startsWith('✅')?'rgba(1,167,80,0.3)':'rgba(239,68,68,0.3)'}`,color:msg.startsWith('✅')?'#01a750':'#ef4444',padding:'10px 16px',borderRadius:'8px',marginBottom:'16px',fontSize:'13px'}}>{msg}</div>}

          {/* Header */}
          <div style={{display:'flex',alignItems:'center',gap:'12px',marginBottom:'26px'}}>
            <div style={{width:'42px',height:'42px',background:'rgba(1,167,80,0.12)',borderRadius:'11px',display:'flex',alignItems:'center',justifyContent:'center'}}>
              <span className="material-symbols-outlined" style={{fontSize:'22px',color:'var(--primary)'}}>extension</span>
            </div>
            <div>
              <h2 style={{fontSize:'18px',fontWeight:700}}>Integratsiyalar</h2>
              <p style={{fontSize:'12px',color:'var(--text-muted)'}}>Messenger, reklama va tashqi tizimlarni ulang</p>
            </div>
          </div>

          {/* ── CONNECTED ─────────────────────────────────────── */}
          {connected.length > 0 && (
            <div style={{marginBottom:'28px'}}>
              <Divider label={`Ulangan platformalar (${connected.length})`} />
              <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
                {connected.map(intg => {
                  const cfg = configs[intg.key];
                  return (
                    <div key={intg.key} style={{background:'var(--bg-surface)',border:`1px solid ${intg.color}40`,borderLeft:`3px solid ${intg.color}`,borderRadius:'10px',padding:'13px 18px',display:'flex',alignItems:'center',gap:'14px',flexWrap:'wrap'}}>
                      <div style={{width:'38px',height:'38px',background:intg.bg,borderRadius:'9px',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}><span className="material-symbols-outlined" style={{fontSize:'20px',color:intg.color}}>{intg.logo}</span></div>
                      <div style={{flex:1,minWidth:'140px'}}>
                        <div style={{fontWeight:700,fontSize:'13px',display:'flex',alignItems:'center',gap:'7px'}}>
                          {intg.name}
                          <span style={{padding:'2px 7px',borderRadius:'20px',fontSize:'9px',fontWeight:700,background:'rgba(1,167,80,0.13)',color:'#01a750',border:'1px solid rgba(1,167,80,0.3)'}}>● FAOL</span>
                        </div>
                        <div style={{fontSize:'11px',color:'var(--text-muted)',marginTop:'2px'}}>
                          {cfg?.name || intg.desc.split(',')[0]}
                          {cfg?._connected_at && <span style={{marginLeft:'8px',opacity:0.7}}>· {new Date(cfg._connected_at).toLocaleDateString()}</span>}
                        </div>
                      </div>
                      {intg.wh && (
                        <div style={{display:'flex',alignItems:'center',gap:'6px',background:'var(--bg-base)',border:'1px solid var(--outline-variant)',borderRadius:'6px',padding:'4px 10px',flexShrink:0}}>
                          <code style={{fontSize:'10px',color:'var(--text-muted)',maxWidth:'180px',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{intg.wh.url}</code>
                          <button onClick={e=>{e.stopPropagation();copyText(intg.wh.url,intg.key+'_wh');}} style={{background:'none',border:'none',cursor:'pointer',fontSize:'11px',padding:'0 2px',color:copiedItem===intg.key+'_wh'?'#01a750':'var(--text-muted)',fontWeight:700,display:'inline-flex',alignItems:'center'}}>
                            {copiedItem===intg.key+'_wh'?'✓':<span className="material-symbols-outlined" style={{fontSize:'16px'}}>content_copy</span>}
                          </button>
                        </div>
                      )}
                      <div style={{display:'flex',gap:'7px'}}>
                        <button className="btn-outline" style={{padding:'5px 13px',fontSize:'12px',display:'inline-flex',alignItems:'center',gap:'4px'}} onClick={()=>openModal(intg)}><span className="material-symbols-outlined" style={{fontSize:'15px'}}>edit</span>Tahrirlash</button>
                        <button style={{padding:'5px 11px',fontSize:'12px',background:'none',border:'1px solid rgba(239,68,68,0.3)',color:'#ef4444',borderRadius:'7px',cursor:'pointer'}} onClick={()=>disconnectIntg(intg.key)}>Uzish</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── AVAILABLE GRID ────────────────────────────────── */}
          <Divider label="Barcha integratsiyalar" />
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))',gap:'13px',marginBottom:'28px'}}>
            {ALL_INTG.map(intg => <IntgCard key={intg.key} intg={intg}/>)}

            {/* API Keys card */}
            <div onClick={()=>setActiveModal('apikeys')} style={{background:'var(--bg-surface)',border:'1px solid var(--outline-variant)',borderRadius:'13px',padding:'18px',cursor:'pointer',transition:'border-color 0.18s,box-shadow 0.18s'}}
              onMouseEnter={e=>{e.currentTarget.style.borderColor='rgba(245,158,11,0.6)';e.currentTarget.style.boxShadow='0 4px 18px rgba(245,158,11,0.15)';}}
              onMouseLeave={e=>{e.currentTarget.style.borderColor='var(--outline-variant)';e.currentTarget.style.boxShadow='none';}}>
              <div style={{width:'46px',height:'46px',background:'rgba(245,158,11,0.12)',borderRadius:'12px',display:'flex',alignItems:'center',justifyContent:'center',marginBottom:'12px'}}><span className="material-symbols-outlined" style={{fontSize:'24px',color:'#f59e0b'}}>key</span></div>
              <div style={{fontWeight:700,fontSize:'14px',marginBottom:'5px'}}>API Kalitlar</div>
              <div style={{fontSize:'12px',color:'var(--text-muted)',lineHeight:'1.55',marginBottom:'14px',minHeight:'36px'}}>Sayt, 1C va tashqi dasturlar uchun xavfsiz kirish kalitlari</div>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                <span style={{fontSize:'10px',fontWeight:700,padding:'3px 9px',borderRadius:'20px',background:'rgba(245,158,11,0.12)',color:'#f59e0b',border:'1px solid rgba(245,158,11,0.3)'}}>
                  {apiKeys.length} ta kalit
                </span>
                <span style={{fontSize:'12px',color:'#f59e0b',fontWeight:600}}>Boshqarish →</span>
              </div>
            </div>

            {/* Veb Forma Havolasi card */}
            <div onClick={()=>setActiveModal('webformlink')} style={{background:'var(--bg-surface)',border:'1px solid var(--outline-variant)',borderRadius:'13px',padding:'18px',cursor:'pointer',transition:'border-color 0.18s,box-shadow 0.18s'}}
              onMouseEnter={e=>{e.currentTarget.style.borderColor='rgba(139,92,246,0.6)';e.currentTarget.style.boxShadow='0 4px 18px rgba(139,92,246,0.15)';}}
              onMouseLeave={e=>{e.currentTarget.style.borderColor='var(--outline-variant)';e.currentTarget.style.boxShadow='none';}}>
              <div style={{width:'46px',height:'46px',background:'linear-gradient(135deg,rgba(90,223,129,0.15),rgba(139,92,246,0.15))',borderRadius:'12px',display:'flex',alignItems:'center',justifyContent:'center',marginBottom:'12px'}}><span className="material-symbols-outlined" style={{fontSize:'24px',color:'#8b5cf6'}}>link</span></div>
              <div style={{fontWeight:700,fontSize:'14px',marginBottom:'5px'}}>Tashqi Havola</div>
              <div style={{fontSize:'12px',color:'var(--text-muted)',lineHeight:'1.55',marginBottom:'14px',minHeight:'36px'}}>Mijozlar to'ldirishi uchun tashqi ro'yxatdan o'tish havolasini yarating</div>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                <span style={{fontSize:'10px',fontWeight:700,padding:'3px 9px',borderRadius:'20px',background:'rgba(139,92,246,0.12)',color:'#8b5cf6',border:'1px solid rgba(139,92,246,0.3)'}}>
                  Veb Forma
                </span>
                <span style={{fontSize:'12px',color:'#8b5cf6',fontWeight:600}}>Havola olish →</span>
              </div>
            </div>
          </div>

          {/* ── INTEGRATION MODAL ─────────────────────────────── */}
          {activeModal && typeof activeModal === 'object' && (() => {
            // ── Facebook OAuth multi-step flow ─────────────────────
            const FbOAuthFlow = () => {
              const [fbStep,   setFbStep]   = useState(0); // 0=list+btn, 1=waiting, 2=pages, 3=forms+mapping
              const [fbToken,  setFbToken]  = useState('');
              const [fbPages,  setFbPages]  = useState([]);
              const [fbPage,   setFbPage]   = useState(null);
              const [fbForms,  setFbForms]  = useState([]);
              const [fbForm,   setFbForm]   = useState(null);
              const [fbFm,     setFbFm]     = useState({...DEFAULT_FM});
              const [fbSaving, setFbSaving] = useState(false);
              const [loadingF, setLoadingF] = useState(false);
              const connList = Array.isArray(configs.facebook) ? configs.facebook : (configs.facebook ? [configs.facebook] : []);

              useEffect(() => {
                const handler = (e) => {
                  if (e.data?.type === 'fb_oauth_success') { setFbToken(e.data.token||''); setFbPages(e.data.pages||[]); setFbStep(2); }
                  else if (e.data?.type === 'fb_oauth_error') { flash('❌ Facebook: '+(e.data.error||'Xato')); setFbStep(0); }
                };
                window.addEventListener('message', handler);
                return () => window.removeEventListener('message', handler);
              }, []);

              const startFbOAuth = () => {
                const popup = window.open('/api/oauth/facebook/init', 'fb_oauth', 'width=600,height=700,left=200,top=100');
                if (!popup) { flash('❌ Popup bloklandi. Brauzer sozlamalarini tekshiring.'); return; }
                setFbStep(1);
              };

              const selectFbPage = async (pg) => {
                setFbPage(pg); setLoadingF(true); setFbForm(null);
                try {
                  const r = await fetch(`/api/oauth/facebook/forms?page_id=${pg.id}&page_token=${encodeURIComponent(pg.access_token)}`);
                  setFbForms(r.ok ? (await r.json()) : []);
                } catch { setFbForms([]); }
                setLoadingF(false); setFbStep(3);
              };

              const saveFb = async () => {
                if (!fbPage) return;
                setFbSaving(true);
                try {
                  const r = await fetch('/api/integrations', {method:'POST', headers:authH(), body:JSON.stringify({
                    platform:'facebook', page_id:fbPage.id, form_id:fbForm?.id||null,
                    access_token:fbPage.access_token, field_mapping:fbFm,
                    extra_config:{page_name:fbPage.name, form_name:fbForm?.name||''},
                  })});
                  const d = await r.json();
                  if (!r.ok) throw new Error(d.error||'Xato');
                  const newEntry = {id:d.id, page_id:fbPage.id, page_name:fbPage.name, form_id:fbForm?.id, form_name:fbForm?.name||'', _connected_at:new Date().toISOString()};
                  const newList  = [...connList, newEntry];
                  const updated  = {...configs, facebook: newList};
                  setConfigs(updated); localStorage.setItem('mizon_integrations', JSON.stringify(updated));
                  flash('✅ '+fbPage.name+' ulandi'); setFbStep(0); setFbPage(null); setFbForm(null);
                } catch(e) { flash('❌ '+e.message); }
                setFbSaving(false);
              };

              const disconnectFbPage = async (item) => {
                if (!window.confirm(`"${item.page_name||item.page_id}" ni uzasizmi?`)) return;
                if (item.id) { try { await fetch(`/api/integrations/id/${item.id}`,{method:'DELETE',headers:authH()}); } catch {} }
                const newList = connList.filter(p=>p!==item);
                const updated = {...configs};
                if (newList.length > 0) updated.facebook = newList;
                else delete updated.facebook;
                setConfigs(updated); localStorage.setItem('mizon_integrations',JSON.stringify(updated));
                flash(newList.length?`🔌 "${item.page_name||item.page_id}" uzildi`:'🔌 Facebook integratsiyasi uzildi');
              };

              return (
                <div style={{padding:'20px 22px'}}>
                  {/* Step 0: Connected list + OAuth button */}
                  {fbStep === 0 && (<>
                    {connList.length > 0 && (
                      <div style={{marginBottom:'14px'}}>
                        <div style={{fontSize:'11px',fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:'8px'}}>Ulangan sahifalar ({connList.length})</div>
                        {connList.map((p,i)=>(
                          <div key={p.id||i} style={{display:'flex',alignItems:'center',gap:'10px',padding:'10px 13px',background:'rgba(24,119,242,0.07)',border:'1px solid rgba(24,119,242,0.25)',borderRadius:'8px',marginBottom:'6px'}}>
                            <div style={{flex:1}}>
                              <div style={{fontWeight:600,fontSize:'13px'}}>{p.page_name||p.page_id}</div>
                              {p.form_name&&<div style={{fontSize:'11px',color:'var(--text-muted)',marginTop:'1px'}}><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>description</span>{p.form_name}</div>}
                              {p._connected_at&&<div style={{fontSize:'10px',color:'var(--text-muted)',marginTop:'1px'}}>{new Date(p._connected_at).toLocaleDateString()}</div>}
                            </div>
                            <span style={{padding:'2px 8px',borderRadius:'20px',fontSize:'10px',fontWeight:700,background:'rgba(1,167,80,0.12)',color:'#01a750',border:'1px solid rgba(1,167,80,0.3)'}}>● Faol</span>
                            <button style={{padding:'4px 10px',fontSize:'11px',background:'none',border:'1px solid rgba(239,68,68,0.3)',color:'#ef4444',borderRadius:'6px',cursor:'pointer'}} onClick={()=>disconnectFbPage(p)}>Uzish</button>
                          </div>
                        ))}
                      </div>
                    )}
                    {/* Webhook URL */}
                    <div style={{background:'rgba(24,119,242,0.07)',border:'1px solid rgba(24,119,242,0.2)',borderRadius:'9px',padding:'10px 14px',marginBottom:'12px'}}>
                      <div style={{fontSize:'10px',fontWeight:700,color:'#1877F2',marginBottom:'5px',textTransform:'uppercase'}}>Webhook URL — Meta Developer → Webhooks → leadgen</div>
                      <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                        <code style={{flex:1,fontSize:'11px',color:'var(--text-main)',wordBreak:'break-all'}}>{origin}/api/webhook/meta</code>
                        <button onClick={()=>copyText(origin+'/api/webhook/meta','fb_wh')} style={{padding:'3px 9px',fontSize:'11px',fontWeight:700,background:copiedItem==='fb_wh'?'#01a750':'#1877F2',color:'white',border:'none',borderRadius:'5px',cursor:'pointer',whiteSpace:'nowrap',flexShrink:0,display:'inline-flex',alignItems:'center'}}>
                          {copiedItem==='fb_wh'?'✓':<><span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>content_copy</span>Nusxa</>}
                        </button>
                      </div>
                    </div>
                    <div style={{background:'var(--bg-base)',border:'1px solid var(--outline-variant)',borderRadius:'8px',padding:'9px 13px',marginBottom:'14px',display:'flex',alignItems:'center',gap:'10px'}}>
                      <span style={{fontSize:'10px',fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase'}}>Verify Token:</span>
                      <code style={{flex:1,fontSize:'12px',color:'var(--primary)',fontWeight:600}}>mizon_meta_webhook_v1</code>
                      <button onClick={()=>copyText('mizon_meta_webhook_v1','fbvt')} style={{padding:'2px 8px',fontSize:'10px',background:'var(--surface-variant)',border:'1px solid var(--outline-variant)',borderRadius:'4px',cursor:'pointer',color:copiedItem==='fbvt'?'#01a750':'var(--text-muted)',fontWeight:700,display:'inline-flex',alignItems:'center'}}>{copiedItem==='fbvt'?'✓':<span className="material-symbols-outlined" style={{fontSize:'14px'}}>content_copy</span>}</button>
                    </div>
                    <button onClick={startFbOAuth} style={{width:'100%',padding:'14px',background:'#1877F2',color:'white',border:'none',borderRadius:'10px',fontSize:'14px',fontWeight:700,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:'10px',marginBottom:'8px'}}>
                      <span className="material-symbols-outlined" style={{fontSize:'18px'}}>groups</span> Facebook bilan kirish
                    </button>
                    <div style={{fontSize:'11px',color:'var(--text-muted)',textAlign:'center',lineHeight:'1.5'}}>
                      Tugma bosilsa Facebook login oynasi ochiladi. Sahifangizga admin ekanligingizni tasdiqlang.
                    </div>
                  </>)}

                  {/* Step 1: Waiting */}
                  {fbStep === 1 && (
                    <div style={{textAlign:'center',padding:'36px 20px'}}>
                      <div style={{marginBottom:'14px',animation:'spin 1s linear infinite',display:'inline-block'}}><span className="material-symbols-outlined" style={{fontSize:'36px',color:'#1877F2'}}>progress_activity</span></div>
                      <div style={{fontWeight:700,fontSize:'15px',marginBottom:'6px'}}>Facebook oynasi ochiq...</div>
                      <div style={{fontSize:'12px',color:'var(--text-muted)',marginBottom:'20px'}}>Yangi oynada Facebook ga kiring va ruxsat bering</div>
                      <button className="btn-outline" onClick={()=>setFbStep(0)}>← Bekor qilish</button>
                    </div>
                  )}

                  {/* Step 2: Page selection */}
                  {fbStep === 2 && (<>
                    <div style={{fontWeight:700,fontSize:'14px',marginBottom:'12px',display:'flex',alignItems:'center',gap:'8px'}}>
                      <span style={{background:'#1877F2',color:'white',borderRadius:'50%',width:'20px',height:'20px',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:'11px',fontWeight:800}}>2</span>
                      Qaysi sahifani ulash?
                    </div>
                    {fbPages.length === 0 && <div style={{padding:'20px',textAlign:'center',color:'var(--text-muted)',fontSize:'13px'}}><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>warning</span>Sahifalar topilmadi. Sahifangizning admin ekanligingizni tekshiring.</div>}
                    <div style={{display:'flex',flexDirection:'column',gap:'8px',marginBottom:'14px'}}>
                      {fbPages.map(pg=>(
                        <button key={pg.id} onClick={()=>selectFbPage(pg)} style={{padding:'13px 16px',background:'var(--bg-base)',border:'2px solid var(--outline-variant)',borderRadius:'10px',cursor:'pointer',display:'flex',alignItems:'center',gap:'12px',textAlign:'left',transition:'all 0.15s'}}
                          onMouseEnter={e=>{e.currentTarget.style.borderColor='#1877F2';e.currentTarget.style.background='rgba(24,119,242,0.06)';}}
                          onMouseLeave={e=>{e.currentTarget.style.borderColor='var(--outline-variant)';e.currentTarget.style.background='var(--bg-base)';}}>
                          <div style={{width:'36px',height:'36px',background:'rgba(24,119,242,0.12)',borderRadius:'9px',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}><span className="material-symbols-outlined" style={{fontSize:'20px',color:'#1877F2'}}>groups</span></div>
                          <div style={{flex:1}}><div style={{fontWeight:600,fontSize:'13px'}}>{pg.name}</div><div style={{fontSize:'10px',color:'var(--text-muted)',marginTop:'1px'}}>ID: {pg.id}</div></div>
                          <span style={{color:'#1877F2',fontSize:'12px',fontWeight:600}}>Tanlash →</span>
                        </button>
                      ))}
                    </div>
                    <button className="btn-outline" style={{width:'100%'}} onClick={()=>setFbStep(0)}>← Orqaga</button>
                  </>)}

                  {/* Step 3: Forms + field mapping */}
                  {fbStep === 3 && fbPage && (<>
                    {loadingF ? (
                      <div style={{textAlign:'center',padding:'24px',color:'var(--text-muted)'}}><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>description</span>Formalar yuklanmoqda...</div>
                    ) : (<>
                      <div style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'12px'}}>
                        <span style={{background:'#1877F2',color:'white',borderRadius:'50%',width:'20px',height:'20px',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:'11px',fontWeight:800}}>3</span>
                        <div style={{fontWeight:700,fontSize:'13px'}}><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>description</span>Sahifa: <span style={{color:'#1877F2'}}>{fbPage.name}</span></div>
                      </div>
                      <div style={{marginBottom:'14px'}}>
                        <div style={{fontSize:'11px',fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase',marginBottom:'7px'}}>Forma tanlang</div>
                        <div style={{display:'flex',flexDirection:'column',gap:'5px'}}>
                          <button onClick={()=>setFbForm(null)} style={{padding:'9px 13px',background:fbForm===null?'rgba(24,119,242,0.1)':'var(--bg-base)',border:fbForm===null?'2px solid #1877F2':'1px solid var(--outline-variant)',borderRadius:'7px',cursor:'pointer',textAlign:'left',fontSize:'12px',fontWeight:fbForm===null?700:400,color:fbForm===null?'#1877F2':'var(--text-main)'}}>
                            <span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>list_alt</span>Barcha formalar (filtr yo'q)
                          </button>
                          {fbForms.map(f=>(
                            <button key={f.id} onClick={()=>setFbForm(f)} style={{padding:'9px 13px',background:fbForm?.id===f.id?'rgba(24,119,242,0.1)':'var(--bg-base)',border:fbForm?.id===f.id?'2px solid #1877F2':'1px solid var(--outline-variant)',borderRadius:'7px',cursor:'pointer',textAlign:'left',fontSize:'12px',fontWeight:fbForm?.id===f.id?700:400,color:fbForm?.id===f.id?'#1877F2':'var(--text-main)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                              <span>{f.name}</span>
                              {f.status&&<span style={{fontSize:'10px',color:'var(--text-muted)',padding:'2px 6px',background:'var(--surface-variant)',borderRadius:'4px'}}>{f.status}</span>}
                            </button>
                          ))}
                          {fbForms.length===0&&<div style={{fontSize:'12px',color:'var(--text-muted)',padding:'8px 12px',background:'rgba(245,158,11,0.07)',border:'1px solid rgba(245,158,11,0.2)',borderRadius:'7px'}}><span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>warning</span>Bu sahifada lead formalar topilmadi. Barcha eventlar qabul qilinadi.</div>}
                        </div>
                      </div>
                      {/* Field Mapping */}
                      <div style={{marginBottom:'14px'}}>
                        <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'9px'}}>
                          <div style={{flex:1,height:'1px',background:'var(--outline-variant)'}}></div>
                          <span style={{fontSize:'10px',fontWeight:700,color:'#1877F2',textTransform:'uppercase',letterSpacing:'0.08em',whiteSpace:'nowrap'}}><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>list_alt</span>Maydon Moslash</span>
                          <div style={{flex:1,height:'1px',background:'var(--outline-variant)'}}></div>
                        </div>
                        <div style={{background:'rgba(24,119,242,0.05)',border:'1px solid rgba(24,119,242,0.15)',borderRadius:'9px',overflow:'hidden'}}>
                          <div style={{display:'grid',gridTemplateColumns:'1fr 20px 1fr',padding:'7px 13px',background:'rgba(24,119,242,0.1)',borderBottom:'1px solid rgba(24,119,242,0.15)'}}>
                            <span style={{fontSize:'10px',fontWeight:700,color:'#1877F2',textTransform:'uppercase'}}>Facebook maydoni</span>
                            <span></span>
                            <span style={{fontSize:'10px',fontWeight:700,color:'#1877F2',textTransform:'uppercase'}}>CRM maydoni</span>
                          </div>
                          {FB_FIELDS.map((row,i)=>(
                            <div key={row.fb} style={{display:'grid',gridTemplateColumns:'1fr 20px 1fr',padding:'6px 13px',borderBottom:i<FB_FIELDS.length-1?'1px solid rgba(24,119,242,0.08)':'none',alignItems:'center'}}>
                              <div style={{fontSize:'11px',color:'var(--text-secondary)'}}>{row.lbl}</div>
                              <div style={{textAlign:'center',fontSize:'11px',color:'var(--text-muted)'}}>→</div>
                              <select value={fbFm[row.fb]||''} onChange={e=>setFbFm({...fbFm,[row.fb]:e.target.value})} style={{background:'var(--bg-surface)',border:'1px solid var(--outline-variant)',borderRadius:'5px',padding:'4px 7px',fontSize:'11px',color:'var(--text-main)',cursor:'pointer',outline:'none',width:'100%'}}>
                                {CRM_OPTS.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}
                              </select>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div style={{display:'flex',gap:'8px'}}>
                        <button className="btn-primary" style={{flex:1,padding:'11px'}} disabled={fbSaving} onClick={saveFb}>{fbSaving?'Ulanmoqda...':(<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>link</span>Ulash</>)}</button>
                        <button className="btn-outline" style={{padding:'11px 15px'}} onClick={()=>setFbStep(2)}>← Sahifalar</button>
                      </div>
                    </>)}
                  </>)}
                </div>
              );
            };

            // ── Instagram OAuth multi-step flow ────────────────────
            const IgOAuthFlow = () => {
              const [igStep,     setIgStep]     = useState(0); // 0=list+btn, 1=waiting, 2=accounts, 3=type+save
              const [igAccounts, setIgAccounts] = useState([]);
              const [igAccount,  setIgAccount]  = useState(null);
              const [igConnType, setIgConnType] = useState('direct'); // 'direct' | 'comments'
              const [igSaving,   setIgSaving]   = useState(false);
              const connList = Array.isArray(configs.instagram) ? configs.instagram : (configs.instagram ? [configs.instagram] : []);

              useEffect(() => {
                const handler = (e) => {
                  if (e.data?.type === 'ig_oauth_success') { setIgAccounts(e.data.accounts||[]); setIgStep(2); }
                  else if (e.data?.type === 'ig_oauth_error') { flash('❌ Instagram: '+(e.data.error||'Xato')); setIgStep(0); }
                };
                window.addEventListener('message', handler);
                return () => window.removeEventListener('message', handler);
              }, []);

              const startIgOAuth = () => {
                const popup = window.open('/api/oauth/instagram/init', 'ig_oauth', 'width=600,height=700,left=200,top=100');
                if (!popup) { flash('❌ Popup bloklandi.'); return; }
                setIgStep(1);
              };

              const saveIg = async () => {
                if (!igAccount) return;
                setIgSaving(true);
                try {
                  const r = await fetch('/api/integrations', {method:'POST', headers:authH(), body:JSON.stringify({
                    platform:'instagram', page_id:igAccount.ig_id||igAccount.page_id,
                    access_token:igAccount.access_token,
                    extra_config:{account_name:igAccount.ig_username||igAccount.ig_name, page_name:igAccount.page_name, ig_id:igAccount.ig_id, connection_type:igConnType},
                  })});
                  const d = await r.json();
                  if (!r.ok) throw new Error(d.error||'Xato');
                  const newEntry = {id:d.id, account_name:igAccount.ig_username||igAccount.ig_name, page_name:igAccount.page_name, connection_type:igConnType, _connected_at:new Date().toISOString()};
                  const newList  = [...connList, newEntry];
                  const updated  = {...configs, instagram: newList};
                  setConfigs(updated); localStorage.setItem('mizon_integrations',JSON.stringify(updated));
                  flash('✅ @'+(igAccount.ig_username||igAccount.ig_name)+' ulandi'); setIgStep(0); setIgAccount(null);
                } catch(e) { flash('❌ '+e.message); }
                setIgSaving(false);
              };

              const disconnectIgAccount = async (item) => {
                if (!window.confirm(`"@${item.account_name||item.ig_id}" ni uzasizmi?`)) return;
                if (item.id) { try { await fetch(`/api/integrations/id/${item.id}`,{method:'DELETE',headers:authH()}); } catch {} }
                const newList = connList.filter(p=>p!==item);
                const updated = {...configs};
                if (newList.length > 0) updated.instagram = newList;
                else delete updated.instagram;
                setConfigs(updated); localStorage.setItem('mizon_integrations',JSON.stringify(updated));
                flash(newList.length?`🔌 "@${item.account_name}" uzildi`:'🔌 Instagram integratsiyasi uzildi');
              };

              return (
                <div style={{padding:'20px 22px'}}>
                  {/* Step 0 */}
                  {igStep === 0 && (<>
                    {connList.length > 0 && (
                      <div style={{marginBottom:'14px'}}>
                        <div style={{fontSize:'11px',fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:'8px'}}>Ulangan Instagram hisoblari ({connList.length})</div>
                        {connList.map((a,i)=>(
                          <div key={a.id||i} style={{display:'flex',alignItems:'center',gap:'10px',padding:'10px 13px',background:'rgba(228,64,95,0.07)',border:'1px solid rgba(228,64,95,0.25)',borderRadius:'8px',marginBottom:'6px'}}>
                            <div style={{flex:1}}>
                              <div style={{fontWeight:600,fontSize:'13px'}}>@{a.account_name||a.ig_id}</div>
                              {a.page_name&&<div style={{fontSize:'11px',color:'var(--text-muted)',marginTop:'1px'}}><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>description</span>{a.page_name}</div>}
                              {a.connection_type&&<div style={{fontSize:'10px',color:'var(--text-muted)',marginTop:'1px'}}>{a.connection_type==='direct'?<><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>chat</span>Direct xabarlar</>:<><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>forum</span>Izohlar</>}</div>}
                            </div>
                            <span style={{padding:'2px 8px',borderRadius:'20px',fontSize:'10px',fontWeight:700,background:'rgba(1,167,80,0.12)',color:'#01a750',border:'1px solid rgba(1,167,80,0.3)'}}>● Faol</span>
                            <button style={{padding:'4px 10px',fontSize:'11px',background:'none',border:'1px solid rgba(239,68,68,0.3)',color:'#ef4444',borderRadius:'6px',cursor:'pointer'}} onClick={()=>disconnectIgAccount(a)}>Uzish</button>
                          </div>
                        ))}
                      </div>
                    )}
                    <div style={{background:'rgba(228,64,95,0.07)',border:'1px solid rgba(228,64,95,0.2)',borderRadius:'9px',padding:'10px 14px',marginBottom:'12px'}}>
                      <div style={{fontSize:'10px',fontWeight:700,color:'#E4405F',marginBottom:'5px',textTransform:'uppercase'}}>Webhook URL — Meta Developer → Webhooks → messages</div>
                      <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                        <code style={{flex:1,fontSize:'11px',color:'var(--text-main)',wordBreak:'break-all'}}>{origin}/api/webhook/meta</code>
                        <button onClick={()=>copyText(origin+'/api/webhook/meta','ig_wh')} style={{padding:'3px 9px',fontSize:'11px',fontWeight:700,background:copiedItem==='ig_wh'?'#01a750':'#E4405F',color:'white',border:'none',borderRadius:'5px',cursor:'pointer',whiteSpace:'nowrap',flexShrink:0,display:'inline-flex',alignItems:'center'}}>{copiedItem==='ig_wh'?'✓':<><span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>content_copy</span>Nusxa</>}</button>
                      </div>
                    </div>
                    <button onClick={startIgOAuth} style={{width:'100%',padding:'14px',background:'linear-gradient(135deg,#f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%)',color:'white',border:'none',borderRadius:'10px',fontSize:'14px',fontWeight:700,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:'10px',marginBottom:'8px'}}>
                      <span className="material-symbols-outlined" style={{fontSize:'18px'}}>photo_camera</span> Instagram bilan kirish
                    </button>
                    <div style={{fontSize:'11px',color:'var(--text-muted)',textAlign:'center',lineHeight:'1.5'}}>
                      Instagram Business hisobingiz Facebook Sahifasiga ulangan bo'lishi kerak.
                    </div>
                  </>)}

                  {/* Step 1: Waiting */}
                  {igStep === 1 && (
                    <div style={{textAlign:'center',padding:'36px 20px'}}>
                      <div style={{marginBottom:'14px',animation:'spin 1s linear infinite',display:'inline-block'}}><span className="material-symbols-outlined" style={{fontSize:'36px',color:'#E4405F'}}>progress_activity</span></div>
                      <div style={{fontWeight:700,fontSize:'15px',marginBottom:'6px'}}>Instagram oynasi ochiq...</div>
                      <div style={{fontSize:'12px',color:'var(--text-muted)',marginBottom:'20px'}}>Yangi oynada Facebook orqali kiring va ruxsat bering</div>
                      <button className="btn-outline" onClick={()=>setIgStep(0)}>← Bekor qilish</button>
                    </div>
                  )}

                  {/* Step 2: Account selection */}
                  {igStep === 2 && (<>
                    <div style={{fontWeight:700,fontSize:'14px',marginBottom:'12px',display:'flex',alignItems:'center',gap:'8px'}}>
                      <span style={{background:'#E4405F',color:'white',borderRadius:'50%',width:'20px',height:'20px',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:'11px',fontWeight:800}}>2</span>
                      Instagram Business hisobini tanlang
                    </div>
                    {igAccounts.length===0&&<div style={{padding:'20px',textAlign:'center',color:'var(--text-muted)',fontSize:'12px'}}><span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>warning</span>Instagram Business hisobi topilmadi. Sahifangizga Instagram ulangan ekanligini tekshiring.</div>}
                    <div style={{display:'flex',flexDirection:'column',gap:'8px',marginBottom:'14px'}}>
                      {igAccounts.map((a,i)=>(
                        <button key={a.ig_id||i} onClick={()=>{setIgAccount(a);setIgStep(3);}} style={{padding:'13px 16px',background:'var(--bg-base)',border:'2px solid var(--outline-variant)',borderRadius:'10px',cursor:'pointer',display:'flex',alignItems:'center',gap:'12px',textAlign:'left',transition:'all 0.15s'}}
                          onMouseEnter={e=>{e.currentTarget.style.borderColor='#E4405F';e.currentTarget.style.background='rgba(228,64,95,0.06)';}}
                          onMouseLeave={e=>{e.currentTarget.style.borderColor='var(--outline-variant)';e.currentTarget.style.background='var(--bg-base)';}}>
                          <div style={{width:'36px',height:'36px',background:'rgba(228,64,95,0.12)',borderRadius:'9px',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}><span className="material-symbols-outlined" style={{fontSize:'20px',color:'#E4405F'}}>photo_camera</span></div>
                          <div style={{flex:1}}>
                            <div style={{fontWeight:600,fontSize:'13px'}}>@{a.ig_username||a.ig_name}</div>
                            <div style={{fontSize:'10px',color:'var(--text-muted)',marginTop:'1px'}}><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>description</span>{a.page_name} · ID: {a.ig_id}</div>
                          </div>
                          <span style={{color:'#E4405F',fontSize:'12px',fontWeight:600}}>Tanlash →</span>
                        </button>
                      ))}
                    </div>
                    <button className="btn-outline" style={{width:'100%'}} onClick={()=>setIgStep(0)}>← Orqaga</button>
                  </>)}

                  {/* Step 3: Connection type + save */}
                  {igStep === 3 && igAccount && (<>
                    <div style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'14px'}}>
                      <span style={{background:'#E4405F',color:'white',borderRadius:'50%',width:'20px',height:'20px',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:'11px',fontWeight:800}}>3</span>
                      <div style={{fontWeight:700,fontSize:'13px'}}>@{igAccount.ig_username||igAccount.ig_name}</div>
                    </div>
                    <div style={{marginBottom:'16px'}}>
                      <div style={{fontSize:'11px',fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase',marginBottom:'8px'}}>Ulanish turini tanlang</div>
                      {[
                        {v:'direct',  label:(<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>chat</span>Direct xabarlar</>), desc:'Instagram DM ga kelgan har bir xabar — yangi lead'},
                        {v:'comments',label:(<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>forum</span>Izohlar (Comments)</>), desc:'Post izohlaridan lead yaratish'},
                      ].map(opt=>(
                        <button key={opt.v} onClick={()=>setIgConnType(opt.v)} style={{width:'100%',padding:'12px 16px',background:igConnType===opt.v?'rgba(228,64,95,0.1)':'var(--bg-base)',border:igConnType===opt.v?'2px solid #E4405F':'1px solid var(--outline-variant)',borderRadius:'9px',cursor:'pointer',textAlign:'left',marginBottom:'7px',transition:'all 0.15s'}}>
                          <div style={{fontWeight:600,fontSize:'13px',color:igConnType===opt.v?'#E4405F':'var(--text-main)'}}>{opt.label}</div>
                          <div style={{fontSize:'11px',color:'var(--text-muted)',marginTop:'3px'}}>{opt.desc}</div>
                        </button>
                      ))}
                    </div>
                    <div style={{display:'flex',gap:'8px'}}>
                      <button style={{flex:1,padding:'11px',background:'linear-gradient(135deg,#f09433,#e6683c,#dc2743,#cc2366)',color:'white',border:'none',borderRadius:'9px',fontSize:'13px',fontWeight:700,cursor:'pointer',opacity:igSaving?0.7:1}} disabled={igSaving} onClick={saveIg}>{igSaving?'Ulanmoqda...':(<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>photo_camera</span>Ulash</>)}</button>
                      <button className="btn-outline" style={{padding:'11px 15px'}} onClick={()=>setIgStep(2)}>← Hisob</button>
                    </div>
                  </>)}
                </div>
              );
            };

            // ── Google Sheets custom UI ─────────────────────────────
            const SheetsFlow = () => {
              const GS = '#0f9d58';
              const saved = configs.google_sheets || {};
              const [gsSaving,   setGsSaving]   = useState(false);
              const [testStatus, setTestStatus] = useState(null); // null|'loading'|'ok'|'err'

              const webhookUrl = `${origin}/api/webhook/sheets`;
              const slug = intgCompanySlug || '';

              // Apps Script — sarlavha nomidan avtomatik ustun aniqlash
              const script = [
                `// ╔════════════════════════════════════════════════════╗`,
                `// ║   Mizon CRM — Google Sheets (Meta Lead Ads)        ║`,
                `// ║   Extensions → Apps Script ga joylashtiring        ║`,
                `// ╚════════════════════════════════════════════════════╝`,
                ``,
                `const CRM_WEBHOOK  = '${webhookUrl}';`,
                `const COMPANY_SLUG = '${slug}';`,
                ``,
                `// Meta sheet sarlavhalaridan CRM maydonlariga avtomatik moslash`,
                `// Chap: sheetdagi ustun nomi | O'ng: CRM maydoni`,
                `// Aniq Meta nomlari`,
                `const HEADER_MAP = {`,
                `  'full_name':    'name_meta',`,
                `  'first_name':   'name_meta',`,
                `  'last_name':    'name_last',`,
                `  'phone_number': 'phone_meta',`,
                `  'phone':        'phone_meta',`,
                `  'email':        'email_meta',`,
                `  'city':         'region_meta',`,
                `  'country':      'region_meta',`,
                `  'comments':     'note_meta',`,
                `  'message':      'note_meta',`,
                `  // Rus tilidagi Meta formalar (Meta sarlavhani forma savoli nomidan oladi)`,
                `  'имя':               'name_meta',`,
                `  'полное_имя':        'name_meta',`,
                `  'фамилия':           'name_last',`,
                `  'номер_телефона':    'phone_meta',`,
                `  'номер телефона':    'phone_meta',`,
                `  'телефон':           'phone_meta',`,
                `  'город':             'region_meta',`,
                `  'почта':             'email_meta',`,
                `  'электронная_почта': 'email_meta',`,
                `};`,
                ``,
                `// Meta/reklama ma'lumotlari — CRM'ga o'z nomi bilan yuboriladi`,
                `// (ad_name, form_name lid kartasining o'z ustunlariga yoziladi)`,
                `const META_FIELDS = {`,
                `  'ad_name':'ad_name', 'form_name':'form_name',`,
                `  'campaign_name':'campaign_name', 'adset_name':'adset_name',`,
                `  'platform':'platform', 'lead_status':'lead_status',`,
                `  'created_time':'meta_created_time',`,
                `  // Meta lead ID ("l:2615...") — Meta Conversions API (CAPI) eventlarini lidga bog'lash uchun`,
                `  'id':'meta_lead_id', 'lead_id':'meta_lead_id', 'leadgen_id':'meta_lead_id'`,
                `};`,
                ``,
                `// MUTLAQO E'TIBORSIZ ustunlar (texnik ID'lar) — CRM'ga yuborilmaydi`,
                `const SKIP_HEADERS = [`,
                `  'created_date','updated_time',`,
                `  'ad_id','adset_id','campaign_id','form_id','page_id','page_name',`,
                `  'is_organic','partner_name','partner','source','status'`,
                `];`,
                ``,
                `// Foydalanuvchi qo'lda yozgan custom maydonlar (Meta nomlardan USTUN qo'yiladi)`,
                `// Masalan: "telefon_raqamingizni_yozing!", "ismingizni_yozing!" va h.k.`,
                `const UZ_PATTERNS = [`,
                `  { rx: /(\\bism\\b|ismi|ismingiz|familiya|f_i_o|fish)/i, field: 'name_uz' },`,
                `  { rx: /(telefon|raqam|\\btel\\b|nomer|\\bphone\\b)/i,    field: 'phone_uz' },`,
                `  // max: uzun savol sarlavhalari ("...shaharda joylashgan. qatnab o'qiy olasizmi?") region emas`,
                `  { rx: /(manzil|shahar|hudud|viloyat|address)/i,         field: 'region_uz', max: 30 },`,
                `  { rx: /(email|mail|pochta)/i,                            field: 'email_uz' },`,
                `  { rx: /(izoh|sharh|\\bcomment\\b|xabar|\\bnote\\b)/i,    field: 'note_uz' },`,
                `];`,
                ``,
                `// Qiymat haqiqiy telefon raqamga o'xshashligini tekshirish`,
                `function looksLikePhone(s) {`,
                `  if (!s) return false;`,
                `  var str = s.toString();`,
                `  // ISO timestamp emasligi`,
                `  if (/^\\d{4}-\\d{2}-\\d{2}[T ]/.test(str)) return false;`,
                `  var digits = str.replace(/\\D/g, '');`,
                `  return digits.length >= 7 && digits.length <= 15;`,
                `}`,
                `function cleanPhone(s) {`,
                `  return s.toString().trim().replace(/^p\\s*:/i, '').trim();`,
                `}`,
                `// Katak qiymatini matnga aylantirish (sana → "2026-11-12 10:30")`,
                `function cellText(v) {`,
                `  if (v === null || v === undefined) return '';`,
                `  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');`,
                `  return String(v).trim();`,
                `}`,
                `// Qiymat haqiqiy ismga o'xshashligini tekshirish`,
                `function looksLikeName(s) {`,
                `  if (!s) return false;`,
                `  var str = s.toString().trim();`,
                `  if (!str) return false;`,
                `  if (/^[a-z]+\\s*:\\s*\\d{6,}$/i.test(str)) return false; // Meta id (l:12345...)`,
                `  if (/^\\d{4}-\\d{2}-\\d{2}[T ]/.test(str)) return false; // timestamp`,
                `  if (/^\\d{8,}$/.test(str)) return false;                 // sof raqam`,
                `  return true;`,
                `}`,
                ``,
                `// ─── Asosiy funksiya ──────────────────────────────────────`,
                `// Spreadsheetdagi BARCHA varaqlar (listlar) aylanib chiqiladi; har biri uchun alohida hisob`,
                `function syncNewLeads() {`,
                `  SpreadsheetApp.getActiveSpreadsheet().getSheets().forEach(function(sh, idx) { syncSheet(sh, idx); });`,
                `}`,
                ``,
                `function syncSheet(sheet, idx) {`,
                `  const lastRow = sheet.getLastRow();`,
                `  const props   = PropertiesService.getScriptProperties();`,
                `  const countKey = 'mizon_last_row_' + sheet.getSheetId();`,
                `  var saved = props.getProperty(countKey);`,
                `  // Eski versiyadan o'tish: u faqat birinchi varaqni o'qigan`,
                `  if (saved === null && idx === 0) saved = props.getProperty('mizon_last_row');`,
                `  const lastProcessed = parseInt(saved || '1');`,
                `  if (lastRow <= lastProcessed) return;`,
                ``,
                `  // Sarlavha qatorini o'qib ustun indekslarini aniqlash`,
                `  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];`,
                `  const colIdx  = {};`,
                `  headers.forEach(function(h, i) {`,
                `    var hl = (h || '').toString().toLowerCase().trim();`,
                `    if (!hl) return;`,
                `    // 0) Noise ustunlarni tashlab yuborish (id, created_time, ad_name, ...)`,
                `    if (SKIP_HEADERS.indexOf(hl) >= 0) return;`,
                `    // 1) Aniq Meta nomlari`,
                `    var exact = HEADER_MAP[hl];`,
                `    if (exact && colIdx[exact] === undefined) colIdx[exact] = i;`,
                `    // 2) Custom (Uzbek/foydalanuvchi yozgan) maydonlar — bular ustunroq`,
                `    UZ_PATTERNS.forEach(function(p) {`,
                `      if (HEADER_MAP[hl]) return; // aniq Meta nomi bo'lsa custom emas`,
                `      if (p.max && hl.length > p.max) return;`,
                `      if (p.rx.test(hl) && colIdx[p.field] === undefined) colIdx[p.field] = i;`,
                `    });`,
                `  });`,
                `  Logger.log('Varaq "' + sheet.getName() + '" — aniqlangan ustunlar: ' + JSON.stringify(colIdx));`,
                `  // Lid ustunlari (ism/telefon) yo'q varaq (izohlar, hisobot...) — o'tkazib yuboriladi`,
                `  if (colIdx['phone_uz'] === undefined && colIdx['phone_meta'] === undefined &&`,
                `      colIdx['name_uz']  === undefined && colIdx['name_meta']  === undefined) {`,
                `    Logger.log('Varaq "' + sheet.getName() + '" — lid ustunlari topilmadi, o\\'tkazib yuborildi');`,
                `    return;`,
                `  }`,
                ``,
                `  const startRow = lastProcessed + 1;`,
                `  const data = sheet.getRange(startRow, 1, lastRow - lastProcessed, sheet.getLastColumn()).getValues();`,
                ``,
                `  var processed = lastProcessed;`,
                `  for (var i = 0; i < data.length; i++) {`,
                `    var row = data[i];`,
                ``,
                `    // ISM: avval foydalanuvchi yozgan custom maydon, keyin Meta full_name`,
                `    var nmUz  = colIdx['name_uz']   !== undefined ? String(row[colIdx['name_uz']]   || '').trim() : '';`,
                `    var nmMt  = colIdx['name_meta'] !== undefined ? String(row[colIdx['name_meta']] || '').trim() : '';`,
                `    var lastN = colIdx['name_last'] !== undefined ? String(row[colIdx['name_last']] || '').trim() : '';`,
                `    var fullName = '';`,
                `    if (looksLikeName(nmUz)) fullName = nmUz;`,
                `    else if (looksLikeName(nmMt) || looksLikeName(lastN)) fullName = [nmMt, lastN].filter(Boolean).join(' ').trim();`,
                ``,
                `    // TELEFON: bir nechta nomzodlar — birinchisi haqiqiy raqamga o'xshasa olamiz`,
                `    var phoneCandidates = [];`,
                `    if (colIdx['phone_uz']   !== undefined) phoneCandidates.push(cleanPhone(row[colIdx['phone_uz']]   || ''));`,
                `    if (colIdx['phone_meta'] !== undefined) phoneCandidates.push(cleanPhone(row[colIdx['phone_meta']] || ''));`,
                `    var rawPhone = '';`,
                `    for (var j = 0; j < phoneCandidates.length; j++) {`,
                `      if (looksLikePhone(phoneCandidates[j])) { rawPhone = phoneCandidates[j]; break; }`,
                `    }`,
                `    // Fallback: hamma ustunlardan haqiqiy telefon qidirish`,
                `    if (!rawPhone) {`,
                `      for (var k = 0; k < row.length; k++) {`,
                `        if (k === colIdx['phone_uz'] || k === colIdx['phone_meta']) continue;`,
                `        // Texnik ustunlar (id, ad_id, created_time...) telefon bo'lishi mumkin emas`,
                `        var hk = (headers[k] || '').toString().toLowerCase().trim();`,
                `        if (META_FIELDS[hk] || SKIP_HEADERS.indexOf(hk) >= 0) continue;`,
                `        var cand = cleanPhone(row[k] || '');`,
                `        if (looksLikePhone(cand)) { rawPhone = cand; break; }`,
                `      }`,
                `    }`,
                ``,
                `    var email  = (colIdx['email_uz']  !== undefined ? row[colIdx['email_uz']]  : (colIdx['email_meta']  !== undefined ? row[colIdx['email_meta']]  : '')) || '';`,
                `    var region = (colIdx['region_uz'] !== undefined ? row[colIdx['region_uz']] : (colIdx['region_meta'] !== undefined ? row[colIdx['region_meta']] : '')) || '';`,
                `    var note   = (colIdx['note_uz']   !== undefined ? row[colIdx['note_uz']]   : (colIdx['note_meta']   !== undefined ? row[colIdx['note_meta']]   : '')) || '';`,
                ``,
                `    var payload = {`,
                `      company_slug: COMPANY_SLUG,`,
                `      name:   fullName,`,
                `      phone:  rawPhone,`,
                `      email:  String(email).trim(),`,
                `      region: String(region).trim(),`,
                `      note:   String(note).trim(),`,
                `      row_index: startRow + i,`,
                `    };`,
                ``,
                `    // Yuqoridagi standart maydonlarga ishlatilgan ustunlar`,
                `    var usedIdx = {};`,
                `    Object.keys(colIdx).forEach(function(f) { usedIdx[colIdx[f]] = true; });`,
                `    // Telefon ustuniga raqam emas (masalan Telegram @username) yozilgan bo'lsa — yo'qolmasin`,
                `    [colIdx['phone_uz'], colIdx['phone_meta']].forEach(function(ci) {`,
                `      if (ci !== undefined && cleanPhone(row[ci] || '') !== rawPhone) delete usedIdx[ci];`,
                `    });`,
                `    if (rawPhone) row.forEach(function(v, ci) { if (cleanPhone(v || '') === rawPhone) usedIdx[ci] = true; });`,
                ``,
                `    // QOLGAN BARCHA ustunlar (forma savollari, reklama, kampaniya...) sarlavha nomi bilan`,
                `    // yuboriladi — CRM ularni lid kartasidagi qo'shimcha maydonlarga saqlaydi`,
                `    for (var c = 0; c < headers.length; c++) {`,
                `      var hRaw = (headers[c] || '').toString().trim();`,
                `      var hLow = hRaw.toLowerCase();`,
                `      if (!hRaw || usedIdx[c] || SKIP_HEADERS.indexOf(hLow) >= 0) continue;`,
                `      var val = cellText(row[c]);`,
                `      if (!val) continue;`,
                `      if (!META_FIELDS[hLow] && Object.prototype.hasOwnProperty.call(payload, hRaw)) continue;`,
                `      payload[META_FIELDS[hLow] || hRaw] = val;`,
                `    }`,
                ``,
                `    if (!payload.name && !payload.phone) { processed++; continue; }`,
                `    try {`,
                `      var resp = UrlFetchApp.fetch(CRM_WEBHOOK, {`,
                `        method: 'post', contentType: 'application/json',`,
                `        payload: JSON.stringify(payload), muteHttpExceptions: true,`,
                `      });`,
                `      var code = resp.getResponseCode();`,
                `      // Vaqtinchalik xato (server uxlayapti/qayta ishga tushyapti) — qatorni O'TKAZIB YUBORMAYMIZ,`,
                `      // keyingi triggerda (5 daqiqadan keyin) shu joydan davom etamiz`,
                `      if (code === 429 || code === 502 || code === 503 || code === 504) {`,
                `        Logger.log('Qator '+(startRow+i)+': server band ('+code+') — keyingi triggerda qayta uriniladi');`,
                `        break;`,
                `      }`,
                `      var result = {};`,
                `      try { result = JSON.parse(resp.getContentText()); } catch (pe) {}`,
                `      Logger.log('Qator '+(startRow+i)+': '+(result.duplicate ? '⚠️ Takrorlangan' : (result.id ? '✅ id='+result.id : '❌ '+code+' '+(result.error||''))));`,
                `    } catch(e) {`,
                `      Logger.log('Tarmoq xatosi: '+e.message+' — keyingi triggerda qayta uriniladi');`,
                `      break;`,
                `    }`,
                `    processed++;`,
                `    props.setProperty(countKey, String(processed));`,
                `  }`,
                `}`,
                ``,
                `// ─── Trigger o'rnatish — BIR MARTA ishga tushiring ───────`,
                `function createTrigger() {`,
                `  ScriptApp.getProjectTriggers()`,
                `    .filter(function(t){ return t.getHandlerFunction() === 'syncNewLeads'; })`,
                `    .forEach(function(t){ ScriptApp.deleteTrigger(t); });`,
                `  ScriptApp.newTrigger('syncNewLeads').timeBased().everyMinutes(5).create();`,
                `  Logger.log("✅ Trigger o'rnatildi — har 5 daqiqada sinxronlanadi");`,
                `}`,
              ].join('\n');

              const saveGs = async () => {
                setGsSaving(true);
                try {
                  await fetch('/api/integrations', {method:'POST', headers:authH(), body:JSON.stringify({
                    platform: 'google_sheets',
                    extra_config: { auto_detect: true },
                  })});
                  const updated = {...configs, google_sheets:{ auto_detect:true, _connected_at:new Date().toISOString() }};
                  setConfigs(updated); localStorage.setItem('mizon_integrations', JSON.stringify(updated));
                  flash('✅ Google Sheets sozlamalari saqlandi');
                  setActiveModal(null);
                } catch(e) { flash('❌ '+e.message); }
                setGsSaving(false);
              };

              const testConn = async () => {
                if (!slug) { flash('❌ Kompaniya slug topilmadi'); return; }
                setTestStatus('loading');
                try {
                  const r = await fetch('/api/webhook/sheets', {
                    method:'POST', headers:{'Content-Type':'application/json'},
                    body: JSON.stringify({ company_slug:slug, name:'Test Mijoz (Google Sheets)', phone:'', note:'CRM dan yuborilgan sinov lead' }),
                  });
                  const d = await r.json();
                  setTestStatus((r.ok && d.success) ? 'ok' : 'err');
                } catch { setTestStatus('err'); }
                setTimeout(()=>setTestStatus(null), 3000);
              };

              return (
                <div style={{padding:'20px 22px'}}>
                  {/* Yo'riqnoma */}
                  <div style={{marginBottom:'16px'}}>
                    {[
                      {n:1, title:'Facebook Lead Ads → Google Sheets', desc:'Ads Manager → Lead Ads formasi → "Connect to Spreadsheet" — Meta tasdiq talab qilmaydi'},
                      {n:2, title:'Расширения → Apps Script → kodni paste qiling', desc:'Sheetni oching → yuqori menyu → Расширения (Extensions) → Apps Script → kodni joylashtiring → createTrigger() ni bir marta ▶️ Run qiling'},
                      {n:3, title:'Tayyor! Har 5 daqiqada avtomatik', desc:'Skript sarlavhadan ustunlarni o\'zi topadi — full_name, phone_number, email va boshqalar avtomatik aniqlanadi'},
                    ].map(s=>(
                      <div key={s.n} style={{display:'flex',gap:'11px',marginBottom:'11px',alignItems:'flex-start'}}>
                        <div style={{width:'22px',height:'22px',borderRadius:'50%',background:GS,color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'11px',fontWeight:800,flexShrink:0}}>{s.n}</div>
                        <div>
                          <div style={{fontWeight:700,fontSize:'13px'}}>{s.title}</div>
                          <div style={{fontSize:'11px',color:'var(--text-muted)',marginTop:'2px',lineHeight:'1.5'}}>{s.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Avtomatik aniqlanadigan sarlavhalar */}
                  <div style={{background:'rgba(15,157,88,0.06)',border:'1px solid rgba(15,157,88,0.2)',borderRadius:'10px',padding:'12px 14px',marginBottom:'14px'}}>
                    <div style={{fontSize:'10px',fontWeight:700,color:GS,textTransform:'uppercase',marginBottom:'8px',letterSpacing:'0.07em'}}>✅ Avtomatik aniqlanadigan sarlavhalar</div>
                    <div style={{display:'flex',flexWrap:'wrap',gap:'6px'}}>
                      {['full_name','first_name','phone_number','phone','email','city','country','comments','message'].map(h=>(
                        <span key={h} style={{fontSize:'10px',fontWeight:600,padding:'3px 8px',borderRadius:'20px',background:'rgba(15,157,88,0.12)',color:GS,border:'1px solid rgba(15,157,88,0.25)',fontFamily:'monospace'}}>{h}</span>
                      ))}
                    </div>
                    <div style={{fontSize:'10px',color:'var(--text-muted)',marginTop:'7px'}}>Meta sheet sarlavhasi yuqoridagilardan biriga mos kelsa — avtomatik CRM ga o'tkaziladi</div>
                  </div>

                  {/* Apps Script kodi */}
                  <div style={{marginBottom:'14px'}}>
                    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'6px'}}>
                      <span style={{fontSize:'11px',fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase'}}>Google Apps Script kodi</span>
                      <button onClick={()=>copyText(script,'gs_script')} style={{padding:'4px 12px',fontSize:'11px',fontWeight:700,background:copiedItem==='gs_script'?'rgba(1,167,80,0.15)':'rgba(15,157,88,0.12)',color:copiedItem==='gs_script'?'#01a750':GS,border:`1px solid ${copiedItem==='gs_script'?'rgba(1,167,80,0.3)':'rgba(15,157,88,0.3)'}`,borderRadius:'6px',cursor:'pointer',whiteSpace:'nowrap'}}>
                        {copiedItem==='gs_script'?'✓ Nusxalandi':<><span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>content_copy</span>Kodni Nusxalash</>}
                      </button>
                    </div>
                    <pre style={{background:'var(--bg-base)',border:'1px solid var(--outline-variant)',borderRadius:'8px',padding:'12px',fontSize:'10px',lineHeight:'1.65',color:'var(--text-secondary)',overflow:'auto',maxHeight:'220px',margin:0,fontFamily:'monospace',whiteSpace:'pre'}}>{script}</pre>
                  </div>

                  {/* Amallar */}
                  <div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
                    <button style={{flex:1,padding:'10px',background:GS,color:'white',border:'none',borderRadius:'8px',fontSize:'13px',fontWeight:700,cursor:'pointer',opacity:gsSaving?0.7:1}} disabled={gsSaving} onClick={saveGs}>
                      {gsSaving?'Saqlanmoqda...':(cfgIsOn('google_sheets')?(<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>save</span>Yangilash</>):(<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>power_settings_new</span>Faollashtirish</>))}
                    </button>
                    <button onClick={testConn} disabled={testStatus==='loading'} style={{padding:'10px 14px',background:testStatus==='ok'?'rgba(1,167,80,0.12)':testStatus==='err'?'rgba(239,68,68,0.1)':'var(--surface-variant)',border:`1px solid ${testStatus==='ok'?'rgba(1,167,80,0.3)':testStatus==='err'?'rgba(239,68,68,0.3)':'var(--outline-variant)'}`,color:testStatus==='ok'?'#01a750':testStatus==='err'?'#ef4444':'var(--text-secondary)',borderRadius:'8px',cursor:'pointer',fontSize:'12px',fontWeight:600,whiteSpace:'nowrap'}}>
                      {testStatus==='loading'?'Test...':testStatus==='ok'?'✅ Ishlaydi':testStatus==='err'?'❌ Xato':<><span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>science</span>Test</>}
                    </button>
                    {cfgIsOn('google_sheets') && (
                      <button style={{padding:'10px 12px',background:'none',border:'1px solid rgba(239,68,68,0.35)',color:'#ef4444',borderRadius:'8px',cursor:'pointer',fontSize:'12px',fontWeight:600}} onClick={()=>disconnectIntg('google_sheets')}>Uzish</button>
                    )}
                  </div>
                </div>
              );
            };

            // ── Meta CAPI custom UI ─────────────────────────────────
            const CapiFlow = () => {
              const CAPI = '#1877F2';
              const [cfg, setCfg] = useState(null); // {configured, pixel_id, access_token_masked, test_event_code, ...}
              const [pixelId, setPixelId] = useState('');
              const [accessToken, setAccessToken] = useState('');
              const [testEventCode, setTestEventCode] = useState('');
              const [saving, setSaving] = useState(false);
              const [tStat, setTStat] = useState(null); // null | 'loading' | {ok|err, msg, details}
              const [showToken, setShowToken] = useState(false);
              const [stages, setStages] = useState([]);          // kompaniya bosqichlari
              const [stageEvents, setStageEvents] = useState({}); // { stageId: 'EventNomi' }
              const [leadCreated, setLeadCreated] = useState('Lead'); // '' = yuborilmaydi
              const [leadMode, setLeadMode] = useState('web');   // 'web' | 'crm'
              const [capiLog, setCapiLog] = useState(null);      // { rows, stats }

              const loadLog = () => fetch('/api/integrations/meta-capi/log', {headers:authH()})
                .then(r=>r.ok?r.json():null).then(d => { if (d) setCapiLog(d); }).catch(()=>{});

              useEffect(() => {
                Promise.all([
                  fetch('/api/integrations/meta-capi', {headers:authH()}).then(r=>r.ok?r.json():null).catch(()=>null),
                  fetch('/api/stages', {headers:authH()}).then(r=>r.ok?r.json():null).catch(()=>null),
                ]).then(([d, st]) => {
                  const list = (st && st.stages) || [];
                  setStages(list);
                  if (!d) return;
                  setCfg(d);
                  if (d.configured) {
                    setPixelId(d.pixel_id || '');
                    setTestEventCode(d.test_event_code || '');
                    setLeadMode(d.lead_mode === 'crm' ? 'crm' : 'web');
                    const lc = d.event_mapping && d.event_mapping.lead_created;
                    setLeadCreated(lc === undefined || lc === null ? 'Lead' : lc);
                    if (d.stage_events) setStageEvents(d.stage_events);
                    else {
                      // Eski sozlama: faqat "yutildi" bosqichi → Purchase
                      const won = list.find(s => s.is_won);
                      setStageEvents(won ? {[won.id]: (d.event_mapping && d.event_mapping.won) || 'Purchase'} : {});
                    }
                    loadLog();
                    // Token o'zgaruvchisini bo'sh qoldiramiz — eski token DB'da saqlangan, bo'sh qoldirilsa eskisi saqlanadi
                  }
                });
              }, []);

              const saveCapi = async () => {
                if (!pixelId.trim()) return flash('❌ Pixel ID majburiy');
                // Yangi ulashda token majburiy; mavjudni yangilashda bo'sh qoldirilsa eskisi saqlanadi
                if (!cfg?.configured && !accessToken.trim()) return flash('❌ Access Token majburiy. Events Manager → Pixel → Settings → Generate');
                setSaving(true);
                try {
                  const r = await fetch('/api/integrations/meta-capi', {method:'PUT', headers:authH(), body:JSON.stringify({
                    pixel_id: pixelId.trim(),
                    access_token: accessToken.trim() || undefined,
                    test_event_code: testEventCode.trim() || null,
                    stage_events: stageEvents,
                    lead_mode: leadMode,
                    lead_created_event: leadCreated.trim(),
                  })});
                  const d = await r.json();
                  if (!r.ok) throw new Error(d.error || 'Saqlash xatosi');
                  const updated = {...configs, meta_capi:{pixel_id:pixelId.trim(), _connected_at:new Date().toISOString()}};
                  setConfigs(updated); localStorage.setItem('mizon_integrations', JSON.stringify(updated));
                  flash('✅ Meta CAPI sozlamalari saqlandi');
                  // Tokenni input'dan tozalaymiz va status'ni qaytadan yuklaymiz
                  setAccessToken(''); setShowToken(false);
                  const r2 = await fetch('/api/integrations/meta-capi', {headers:authH()});
                  if (r2.ok) setCfg(await r2.json());
                } catch(e) { flash('❌ '+e.message); }
                setSaving(false);
              };

              const testCapi = async () => {
                setTStat('loading');
                try {
                  const r = await fetch('/api/integrations/meta-capi/test', {method:'POST', headers:authH(), body:JSON.stringify({})});
                  const d = await r.json();
                  if (r.ok && d.success) {
                    setTStat({ok:true, msg:`✅ Meta qabul qildi (${d.events_received} event)`, details:d});
                  } else {
                    setTStat({ok:false, msg: '❌ '+(d.error || 'Xato'), details:d});
                  }
                } catch(e) { setTStat({ok:false, msg:'❌ '+e.message}); }
              };

              const disconnectCapi = async () => {
                if (!window.confirm('Meta CAPI sozlamalarini o\'chirib tashlaysizmi?')) return;
                try {
                  await fetch('/api/integrations/meta-capi', {method:'DELETE', headers:authH()});
                  const upd = {...configs}; delete upd.meta_capi;
                  setConfigs(upd); localStorage.setItem('mizon_integrations', JSON.stringify(upd));
                  setCfg({configured:false}); setPixelId(''); setAccessToken(''); setTestEventCode(''); setTStat(null);
                  flash('✅ Meta CAPI o\'chirildi');
                } catch(e) { flash('❌ '+e.message); }
              };

              return (
                <div style={{padding:'20px 22px'}}>
                  {/* Yo'riqnoma */}
                  <div style={{marginBottom:'16px'}}>
                    {[
                      {n:1, title:'Events Manager\'ni oching', desc:'business.facebook.com/events_manager2 → Pixel/Dataset tanlang yoki yarating'},
                      {n:2, title:'Conversions API Access Token oling', desc:'Pixel → Settings → "Conversions API" bo\'limi → "Generate Access Token" — App Review kerak EMAS'},
                      {n:3, title:'Pixel ID + Token\'ni quyiga kiriting va saqlang', desc:'CRM avtomatik ravishda Lead/Purchase eventlarini Meta\'ga server-tomondan yuboradi'},
                    ].map(s=>(
                      <div key={s.n} style={{display:'flex',gap:'11px',marginBottom:'11px',alignItems:'flex-start'}}>
                        <div style={{width:'22px',height:'22px',borderRadius:'50%',background:CAPI,color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'11px',fontWeight:800,flexShrink:0}}>{s.n}</div>
                        <div>
                          <div style={{fontWeight:700,fontSize:'13px'}}>{s.title}</div>
                          <div style={{fontSize:'11px',color:'var(--text-muted)',marginTop:'2px',lineHeight:'1.5'}}>{s.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Joriy holat */}
                  {cfg?.configured && (
                    <div style={{background:'rgba(1,167,80,0.06)',border:'1px solid rgba(1,167,80,0.25)',borderRadius:'10px',padding:'12px 14px',marginBottom:'14px',fontSize:'12px'}}>
                      <div style={{fontWeight:700, color:'#01a750', marginBottom:'4px'}}>● Ulangan</div>
                      <div style={{color:'var(--text-secondary)'}}>Pixel ID: <code style={{background:'var(--surface-variant)',padding:'1px 6px',borderRadius:'4px'}}>{cfg.pixel_id}</code></div>
                      <div style={{color:'var(--text-muted)',fontSize:'11px',marginTop:'3px'}}>Token: {cfg.access_token_masked}</div>
                      {cfg.test_event_code && <div style={{color:'var(--text-muted)',fontSize:'11px',marginTop:'3px'}}>Test code: <code>{cfg.test_event_code}</code></div>}
                    </div>
                  )}

                  {/* Pixel ID */}
                  <div style={{marginBottom:'12px'}}>
                    <span className="label-sm">Pixel ID (Dataset ID) *</span>
                    <input className="input-base" type="text" placeholder="1234567890123456" value={pixelId} onChange={e=>setPixelId(e.target.value)} style={{marginBottom:0,fontFamily:'monospace'}}/>
                  </div>

                  {/* Access Token */}
                  <div style={{marginBottom:'12px'}}>
                    <span className="label-sm">Conversions API Access Token *</span>
                    <div style={{position:'relative'}}>
                      <input className="input-base" type={showToken?'text':'password'} placeholder="EAABwzLjNMZBxxxxx..." value={accessToken} onChange={e=>setAccessToken(e.target.value)} style={{marginBottom:0, paddingRight:'40px', fontFamily:'monospace'}}/>
                      <button type="button" onClick={()=>setShowToken(v=>!v)} style={{position:'absolute',right:'8px',top:'50%',transform:'translateY(-50%)',background:'none',border:'none',cursor:'pointer',color:'var(--text-muted)',fontSize:'14px'}} title={showToken?'Yashirish':'Ko\'rsatish'}><span className="material-symbols-outlined" style={{fontSize:'16px'}}>{showToken?'visibility_off':'visibility'}</span></button>
                    </div>
                    {cfg?.configured && !accessToken && <div style={{fontSize:'10px', color:'var(--text-muted)', marginTop:'4px'}}>Token allaqachon saqlangan. O'zgartirish uchun yangisini kiriting.</div>}
                  </div>

                  {/* Test Event Code (optional) */}
                  <div style={{marginBottom:'12px'}}>
                    <span className="label-sm">Test Event Code (ixtiyoriy — diagnostika uchun)</span>
                    <input className="input-base" type="text" placeholder="TEST12345" value={testEventCode} onChange={e=>setTestEventCode(e.target.value)} style={{marginBottom:0,fontFamily:'monospace'}}/>
                    <div style={{fontSize:'10px',color:'var(--text-muted)',marginTop:'3px'}}>Events Manager → "Test Events" tabidan oling. Faqat sinov uchun! Real eventlar uchun bo'sh qoldiring.</div>
                  </div>

                  {/* Yangi lid eventi */}
                  <div style={{marginBottom:'12px'}}>
                    <span className="label-sm">Yangi lid yaratilganda yuboriladigan event</span>
                    <input className="input-base" type="text" list="capi-event-names" placeholder="Lead (bo'sh = yuborilmaydi)" value={leadCreated} onChange={e=>setLeadCreated(e.target.value)} style={{marginBottom:0}}/>
                    <div style={{fontSize:'10px',color:'var(--text-muted)',marginTop:'3px'}}>Qo'lda, API yoki veb-forma orqali yaratilgan lidlar uchun. Meta Lead Ads/Sheets lidlari uchun bo'sh qoldiring — Meta ularni o'zi biladi.</div>
                  </div>

                  {/* Bosqich → event moslamasi */}
                  <div style={{marginBottom:'12px'}}>
                    <span className="label-sm">Bosqich → Meta event</span>
                    <div style={{fontSize:'10px',color:'var(--text-muted)',margin:'0 0 6px'}}>Lid shu bosqichga o'tganda Meta'ga event yuboriladi. Bo'sh qoldirilsa — yuborilmaydi. Har bir lid uchun bitta bosqich eventi faqat bir marta ketadi.</div>
                    <datalist id="capi-event-names">
                      {['Lead','Contact','Schedule','QualifiedLead','SubmitApplication','CompleteRegistration','Purchase'].map(n=><option key={n} value={n}/>)}
                    </datalist>
                    {stages.length === 0 && <div style={{fontSize:'11px',color:'var(--text-muted)'}}>Bosqichlar yuklanmadi.</div>}
                    {stages.map(s => (
                      <div key={s.id} style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'6px'}}>
                        <div style={{flex:1,fontSize:'12px',color:'var(--text-secondary)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                          {s.name}{s.is_won && <span style={{marginLeft:'6px',fontSize:'10px',color:'#01a750',fontWeight:700}}>YUTILDI</span>}{s.is_lost && <span style={{marginLeft:'6px',fontSize:'10px',color:'#ef4444',fontWeight:700}}>YO'QOTILDI</span>}
                        </div>
                        <input className="input-base" type="text" list="capi-event-names" placeholder="—" value={stageEvents[s.id] || ''}
                          onChange={e=>{ const v=e.target.value; setStageEvents(prev=>{ const n={...prev}; if (v.trim()) n[s.id]=v; else delete n[s.id]; return n; }); }}
                          style={{marginBottom:0,width:'180px'}}/>
                      </div>
                    ))}
                    <div style={{fontSize:'10px',color:'var(--text-muted)',marginTop:'3px'}}>Event nomi faqat lotin harflari, raqam, _ va bo'shliqdan iborat bo'lishi kerak. "Yutildi" bosqichiga <b>Purchase</b> qo'ying — summa lid kartasidagi <code>deal_amount</code>/<code>summa</code> maydonidan olinadi.</div>
                  </div>

                  {/* Conversion Leads rejimi */}
                  <div style={{marginBottom:'12px'}}>
                    <label style={{display:'flex',alignItems:'flex-start',gap:'8px',cursor:'pointer'}}>
                      <input type="checkbox" checked={leadMode==='crm'} onChange={e=>setLeadMode(e.target.checked?'crm':'web')} style={{marginTop:'3px'}}/>
                      <span style={{fontSize:'12px',color:'var(--text-secondary)'}}>
                        <b>Conversion Leads (CRM dataset)</b> rejimi
                        <span style={{display:'block',fontSize:'10px',color:'var(--text-muted)',marginTop:'2px',lineHeight:'1.5'}}>Faqat Meta lead ID'si bor lidlar uchun (Meta Lead Ads → Sheets). Event <code>lead_id</code> va <code>event_source=crm</code> bilan ketadi. Buning uchun Events Manager'da <b>CRM turidagi dataset</b> yaratib, uning ID'sini yuqoriga kiriting. Pixel ID bilan ishlatmang.</span>
                      </span>
                    </label>
                  </div>

                  {/* Test natijasi */}
                  {tStat && tStat !== 'loading' && (
                    <div style={{background: tStat.ok?'rgba(1,167,80,0.08)':'rgba(239,68,68,0.08)', border:`1px solid ${tStat.ok?'rgba(1,167,80,0.3)':'rgba(239,68,68,0.3)'}`, borderRadius:'8px', padding:'10px 12px', marginBottom:'12px', fontSize:'12px'}}>
                      <div style={{fontWeight:700, color: tStat.ok?'#01a750':'#ef4444'}}>{tStat.msg}</div>
                      {tStat.details?.fbtrace_id && <div style={{fontSize:'10px',color:'var(--text-muted)',marginTop:'4px',fontFamily:'monospace'}}>fbtrace_id: {tStat.details.fbtrace_id}</div>}
                      {tStat.details?.messages && tStat.details.messages.length > 0 && (
                        <div style={{fontSize:'10px',color:'var(--text-muted)',marginTop:'4px'}}>{tStat.details.messages.join(' • ')}</div>
                      )}
                    </div>
                  )}

                  {/* Amallar */}
                  <div style={{display:'flex',gap:'8px',flexWrap:'wrap',marginTop:'16px'}}>
                    <button style={{flex:1,padding:'10px',background:CAPI,color:'white',border:'none',borderRadius:'8px',fontSize:'13px',fontWeight:700,cursor:'pointer',opacity:saving?0.7:1}} disabled={saving} onClick={saveCapi}>
                      {saving?'Saqlanmoqda...':(cfg?.configured?(<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>save</span>Yangilash</>):(<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>save</span>Saqlash</>))}
                    </button>
                    {cfg?.configured && (
                      <button onClick={testCapi} disabled={tStat==='loading'} style={{padding:'10px 14px',background:'var(--surface-variant)',border:'1px solid var(--outline-variant)',color:'var(--text-secondary)',borderRadius:'8px',cursor:'pointer',fontSize:'12px',fontWeight:600,whiteSpace:'nowrap'}}>
                        {tStat==='loading'?'Yuborilmoqda...':<><span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>science</span>Test event</>}
                      </button>
                    )}
                    {cfg?.configured && (
                      <button style={{padding:'10px 12px',background:'none',border:'1px solid rgba(239,68,68,0.35)',color:'#ef4444',borderRadius:'8px',cursor:'pointer',fontSize:'12px',fontWeight:600}} onClick={disconnectCapi}>Uzish</button>
                    )}
                  </div>

                  {/* Yuborilgan eventlar jurnali */}
                  {cfg?.configured && (
                    <div style={{marginTop:'16px'}}>
                      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'6px'}}>
                        <span className="label-sm" style={{margin:0}}>Oxirgi eventlar</span>
                        <button onClick={loadLog} style={{background:'none',border:'none',color:CAPI,cursor:'pointer',fontSize:'11px',fontWeight:600}}>Yangilash</button>
                      </div>
                      {capiLog?.stats && (
                        <div style={{fontSize:'11px',color:'var(--text-muted)',marginBottom:'6px'}}>
                          So'nggi 7 kun: <b style={{color:'#01a750'}}>{capiLog.stats.ok} muvaffaqiyatli</b>
                          {capiLog.stats.error > 0 && <>, <b style={{color:'#ef4444'}}>{capiLog.stats.error} xato</b></>}
                        </div>
                      )}
                      {(!capiLog || capiLog.rows.length === 0) ? (
                        <div style={{fontSize:'11px',color:'var(--text-muted)'}}>Hali event yuborilmagan.</div>
                      ) : (
                        <div style={{maxHeight:'180px',overflowY:'auto',border:'1px solid var(--outline-variant)',borderRadius:'8px'}}>
                          {capiLog.rows.map(r => (
                            <div key={r.id} style={{display:'flex',gap:'8px',alignItems:'baseline',padding:'6px 10px',fontSize:'11px',borderBottom:'1px solid var(--outline-variant)'}}>
                              <span style={{color:r.status==='ok'?'#01a750':'#ef4444',fontWeight:700}}>{r.status==='ok'?'✓':'✗'}</span>
                              <span style={{fontWeight:600}}>{r.event_name}</span>
                              <span style={{color:'var(--text-muted)'}}>lid #{r.lead_id || '—'}</span>
                              <span style={{color:'var(--text-muted)',marginLeft:'auto',whiteSpace:'nowrap'}}>{new Date(r.created_at).toLocaleString()}</span>
                              {r.error && <span style={{color:'#ef4444',flexBasis:'100%'}}>{r.error}</span>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Foydali ma'lumot */}
                  <div style={{marginTop:'16px',padding:'10px 12px',background:'rgba(24,119,242,0.05)',border:'1px solid rgba(24,119,242,0.15)',borderRadius:'8px',fontSize:'11px',color:'var(--text-muted)',lineHeight:'1.6'}}>
                    <div style={{fontWeight:700,color:CAPI,marginBottom:'4px',display:'flex',alignItems:'center',gap:'5px'}}><span className="material-symbols-outlined" style={{fontSize:'15px'}}>info</span>Qachon eventlar yuboriladi?</div>
                    Yangi lid yaratilganda va lid yuqorida moslangan bosqichga o'tganda — avtomatik, server tomondan.
                    Xato bo'lsa bir marta qayta uriniladi, natija "Oxirgi eventlar"da ko'rinadi.
                    Email/telefon/ism Meta talabiga ko'ra SHA-256 bilan hash qilinadi.
                  </div>
                </div>
              );
            };

            // ── Custom Webhook (V57+V58+V59+V61+V62) ─────────────────────
            // V61: Qayta yozildi — oddiy qadam-ba-qadam (step-by-step) UI.
            // V62: STATE RESET BUG yechildi — komponent bir marta yaratilib keshlanadi
            //      (yuqoridagi __WebhookFlowImpl izohiga qarang). Barcha tashqi qiymatlar
            //      endi PROPS orqali keladi, IIFE scope'idan emas.
            const WebhookFlow = __WebhookFlowImpl || (__WebhookFlowImpl = ({ origin, intgCompanySlug, intgPipelines, apiKeys, authH, copyText, copiedItem, genApiKey, setActiveModal }) => {
              const WH = '#6366f1';
              const webhookUrl = `${origin}/api/public/leads`;
              const slug = intgCompanySlug || 'sizning_slug';

              // Asosiy holatlar — barchasi shu yerda, 30s timer yo'q
              const [selectedPipe, setSelectedPipe] = useState(intgPipelines[0]?.id || 'p1');
              const [testStatus,   setTestStatus]   = useState(null);   // null | 'loading' | {ok,err,...}
              const [devOpen,      setDevOpen]       = useState(false);  // "Dasturchi uchun" section
              const [actOpen,      setActOpen]       = useState(false);  // Aktivlik jurnali section
              const [keyOpen,      setKeyOpen]       = useState(false);  // API kalit section
              const [devTab,       setDevTab]        = useState('curl'); // curl|js|fields|security

              // API kalit — V58
              const [selectedKeyId, setSelectedKeyId] = useState('');
              const selectedKey = apiKeys.find(k => String(k.id) === String(selectedKeyId));
              const bearerToken = selectedKey?.token || '';
              const hasAuth = Boolean(bearerToken);

              // Aktivlik jurnal — V59 (BUGFIX: setInterval YO'Q, faqat manual load)
              const [actLogs,  setActLogs]  = useState([]);
              const [actStats, setActStats] = useState(null);
              const [actLoad,  setActLoad]  = useState(false);
              const [actErr,   setActErr]   = useState(null);
              const loadActivity = async () => {
                setActLoad(true); setActErr(null);
                try {
                  const [r1, r2] = await Promise.all([
                    fetch('/api/webhook-log/recent?limit=50', { headers: authH() }),
                    fetch('/api/webhook-log/stats',           { headers: authH() }),
                  ]);
                  if (!r1.ok || !r2.ok) throw new Error(`HTTP ${r1.status}/${r2.status}`);
                  const [d1, d2] = await Promise.all([r1.json(), r2.json()]);
                  setActLogs(d1.items || []);
                  setActStats(d2);
                } catch (e) { setActErr(e.message); }
                finally { setActLoad(false); }
              };
              // Aktivlik bo'limi ochilganda bir martta yuklanadi (timer yo'q)
              useEffect(() => { if (actOpen && !actLogs.length && !actLoad) loadActivity(); }, [actOpen]);

              // Test yuborish funksiyasi
              const sendTestRequest = async () => {
                setTestStatus('loading');
                try {
                  const ts = Date.now().toString().slice(-7);
                  const headers = { 'Content-Type': 'application/json' };
                  if (hasAuth) headers['Authorization'] = 'Bearer ' + bearerToken;
                  const r = await fetch(webhookUrl, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                      company_slug: slug,
                      name: 'Test Mijoz (Webhook sinov)',
                      phone: '+99800' + ts,
                      source: 'webhook_test',
                      pipelineId: selectedPipe,
                      extra: 'CRM Integratsiya panelidan yuborilgan sinov',
                      custom_data: { test: 'true', sent_from: 'crm_ui' },
                    }),
                  });
                  const data = await r.json();
                  if (r.ok && data.success) setTestStatus({ ok: true, id: data.id, duplicate: !!data.duplicate });
                  else setTestStatus({ ok: false, msg: data.error || `HTTP ${r.status}` });
                } catch (e) { setTestStatus({ ok: false, msg: e.message }); }
              };

              // Dasturchi uchun misol matni
              const curlExample = hasAuth
? `curl -X POST ${webhookUrl} \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${bearerToken}" \\
  -d '{"company_slug":"${slug}","name":"Ali Karimov","phone":"+998901234567","email":"ali@example.com","pipelineId":"${selectedPipe}"}'`
: `curl -X POST ${webhookUrl} \\
  -H "Content-Type: application/json" \\
  -d '{"company_slug":"${slug}","name":"Ali Karimov","phone":"+998901234567","email":"ali@example.com","pipelineId":"${selectedPipe}"}'`;

              const jsExample =
`// Sayt formangizdagi submit eventiga ulang:
fetch('${webhookUrl}', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',${hasAuth ? `\n    'Authorization': 'Bearer ${bearerToken}',` : ''}
  },
  body: JSON.stringify({
    company_slug: '${slug}',       // o'zgartirmang
    name:  document.getElementById('ism').value,
    phone: document.getElementById('telefon').value,
    email: document.getElementById('email').value,
    pipelineId: '${selectedPipe}',
    // qo'shimcha ma'lumotlar (ixtiyoriy):
    kasb:       document.getElementById('kasb')?.value,
    utm_source: new URLSearchParams(location.search).get('utm_source'),
  }),
})
.then(r => r.json())
.then(d => {
  if (d.success) window.location.href = '/rahmat.html';
  else alert('Xato: ' + d.error);
});`;

              const STANDARD_FIELDS = [
                ['company_slug','MAJBURIY','Kompaniya kaliti — yuqoridagi sariq qiymat'],
                ['name',        'MAJBURIY','Mijoz ismi (to\'liq)'],
                ['phone',       'ixtiyoriy','+998901234567 formatida'],
                ['email',       'ixtiyoriy','Elektron pochta'],
                ['region',      'ixtiyoriy','Shahar/viloyat (default: "Veb-Sayt")'],
                ['source',      'ixtiyoriy','Manba: website, landing, facebook_ad ...'],
                ['pipelineId',  'ixtiyoriy','Funnel ID (default: birinchi funnel)'],
                ['extra',       'ixtiyoriy',"Qo'shimcha izoh matni"],
                ['custom_data', 'ixtiyoriy','{ istalgan_maydon: "qiymat" } — lid kartasida chiqadi'],
              ];

              // Collapsible bo'lim sarlavhasi uchun yordamchi
              const SectionToggle = ({open, onToggle, label, badge}) => (
                <button onClick={onToggle} style={{width:'100%',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px 14px',background:'var(--bg-base)',border:'1px solid var(--outline-variant)',borderRadius:open?'8px 8px 0 0':'8px',cursor:'pointer',textAlign:'left',fontWeight:600,fontSize:'12px',color:'var(--text-main)'}}>
                  <span>{label}</span>
                  <span style={{display:'flex',alignItems:'center',gap:'6px'}}>
                    {badge && <span style={{fontSize:'10px',padding:'1px 7px',background:`${WH}18`,color:WH,borderRadius:'10px',fontWeight:700}}>{badge}</span>}
                    <span style={{fontSize:'14px',color:'var(--text-muted)',transform:open?'rotate(180deg)':'none',display:'inline-block',transition:'transform 0.2s'}}>▾</span>
                  </span>
                </button>
              );

              return (
                <div style={{padding:'20px 22px'}}>

                  {/* ── KIRISH BANNERI — qanday ishlaydi? ──────────── */}
                  <div style={{background:`linear-gradient(135deg, ${WH}15 0%, ${WH}05 100%)`,border:`1px solid ${WH}25`,borderRadius:'12px',padding:'16px',marginBottom:'18px'}}>
                    <div style={{fontWeight:700,fontSize:'13px',color:'var(--text-main)',marginBottom:'10px',display:'flex',alignItems:'center',gap:'8px'}}>
                      <span className="material-symbols-outlined" style={{fontSize:'20px',color:WH}}>sensors</span> Webhook — saytdan CRM ga avtomatik ulash
                    </div>
                    {/* Vizual sxema */}
                    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'4px',marginBottom:'10px',flexWrap:'nowrap',overflow:'hidden'}}>
                      {[
                        {ico:'language',t:'Saytingiz',d:'Mijoz forma to\'ldiradi'},
                        {ico:'→',t:'',d:''},
                        {ico:'mail',t:'Webhook',d:'Ma\'lumot avtomatik yuboriladi'},
                        {ico:'→',t:'',d:''},
                        {ico:'inventory_2',t:'CRM',d:'Lead ro\'yxatiga tushadi'},
                      ].map((s,i)=> i%2===1
                        ? <span key={i} style={{fontSize:'16px',color:`${WH}80`,flexShrink:0}}>→</span>
                        : <div key={i} style={{flex:1,textAlign:'center',background:'var(--bg-surface)',borderRadius:'8px',padding:'7px 4px',border:`1px solid ${WH}20`,minWidth:0}}>
                            <div><span className="material-symbols-outlined" style={{fontSize:'20px',color:WH}}>{s.ico}</span></div>
                            <div style={{fontSize:'10px',fontWeight:700,color:'var(--text-main)',marginTop:'2px'}}>{s.t}</div>
                            <div style={{fontSize:'9px',color:'var(--text-muted)',lineHeight:1.3,marginTop:'1px'}}>{s.d}</div>
                          </div>
                      )}
                    </div>
                    <div style={{fontSize:'11px',color:'var(--text-secondary)',lineHeight:1.5,padding:'8px 10px',background:'var(--bg-surface)',borderRadius:'7px',border:`1px solid ${WH}15`}}>
                      <span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>lightbulb</span><b>Qanday ishlaydi?</b> Saytingizda mijoz formani to'ldirib "Yuborish" tugmasini bosganda, uning ismi, telefoni va boshqa ma'lumotlari <b>bir zumda</b> CRM ga tushadi. Siz alohida hech narsa qilmaysiz — hamma narsa avtomatik.
                    </div>
                  </div>

                  {/* ── BOSQICH SARLAVHASI ─────────────────────────── */}
                  <div style={{fontSize:'11px',fontWeight:700,color:`${WH}`,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:'12px',display:'flex',alignItems:'center',gap:'6px'}}>
                    <span>Ulash uchun 3 qadam</span>
                    <span style={{flex:1,height:'1px',background:`${WH}20`}}></span>
                    <span style={{fontSize:'10px',color:'var(--text-muted)',textTransform:'none',fontWeight:400,letterSpacing:0}}>faqat 1-2 daqiqa</span>
                  </div>

                  {/* ── QADAM 1: URL ───────────────────────────────── */}
                  <div style={{display:'flex',gap:'12px',marginBottom:'14px',alignItems:'flex-start'}}>
                    <div style={{width:'30px',height:'30px',borderRadius:'50%',background:WH,color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800,fontSize:'14px',flexShrink:0,marginTop:'1px',boxShadow:`0 2px 8px ${WH}40`}}>1</div>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:700,fontSize:'13px',marginBottom:'3px'}}>
                        CRM manzilini nusxalang va sayt yaratuvchiga yuboring
                      </div>
                      <div style={{fontSize:'11px',color:'var(--text-muted)',marginBottom:'8px',lineHeight:1.45}}>
                        Bu manzil saytdagi formalardan <b>ma'lumot qabul qiladigan joy</b>.
                        Sayt yaratuvchi yoki dasturchi bo'lsa — shu manzilni ularga yuboring. O'zingiz biladigan bo'lsangiz — quyidagi kodlarni ishlating.
                      </div>
                      <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
                        <code style={{flex:1,fontSize:'11px',padding:'10px 12px',background:'var(--bg-base)',border:`2px solid ${WH}40`,borderRadius:'8px',wordBreak:'break-all',fontFamily:'ui-monospace, Menlo, monospace',color:'var(--text-main)',lineHeight:1.4}}>{webhookUrl}</code>
                        <button onClick={()=>copyText(webhookUrl,'wh_url')} style={{flexShrink:0,padding:'10px 16px',fontSize:'12px',fontWeight:700,background:copiedItem==='wh_url'?'#01a750':WH,color:'#fff',border:'none',borderRadius:'8px',cursor:'pointer',whiteSpace:'nowrap',transition:'background 0.2s',boxShadow:copiedItem==='wh_url'?'none':`0 2px 6px ${WH}40`}}>
                          {copiedItem==='wh_url'?'✓ Nusxalandi':<><span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>content_copy</span>Nusxalash</>}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* ── QADAM 2: SLUG ──────────────────────────────── */}
                  <div style={{display:'flex',gap:'12px',marginBottom:'14px',alignItems:'flex-start'}}>
                    <div style={{width:'30px',height:'30px',borderRadius:'50%',background:WH,color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800,fontSize:'14px',flexShrink:0,marginTop:'1px',boxShadow:`0 2px 8px ${WH}40`}}>2</div>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:700,fontSize:'13px',marginBottom:'3px'}}>
                        Kompaniya kalitini ham yuboring
                      </div>
                      <div style={{fontSize:'11px',color:'var(--text-muted)',marginBottom:'8px',lineHeight:1.45}}>
                        Bu kalit CRM ga <b>qaysi kompaniyaga</b> lead tushishini bildiradi.
                        Sayt yaratuvchiga 1-qadamdagi manzil bilan birga ushbu kalitni ham yuboring.
                      </div>
                      <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
                        <div style={{flex:1,padding:'10px 16px',background:'#fef9c3',border:'2px solid #fde047',borderRadius:'8px',fontFamily:'ui-monospace, Menlo, monospace',fontSize:'15px',fontWeight:800,color:'#92400e',letterSpacing:'0.05em'}}>{slug}</div>
                        <button onClick={()=>copyText(slug,'wh_slug')} style={{flexShrink:0,padding:'10px 16px',fontSize:'12px',fontWeight:700,background:copiedItem==='wh_slug'?'#01a750':'var(--surface-variant)',color:copiedItem==='wh_slug'?'#fff':'var(--text-main)',border:'1px solid var(--outline-variant)',borderRadius:'8px',cursor:'pointer',whiteSpace:'nowrap',transition:'background 0.2s'}}>
                          {copiedItem==='wh_slug'?'✓ Nusxalandi':<><span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>content_copy</span>Nusxalash</>}
                        </button>
                      </div>
                      <div style={{marginTop:'7px',fontSize:'10px',color:'var(--text-muted)',padding:'6px 10px',background:'rgba(254,243,199,0.4)',border:'1px solid rgba(253,224,71,0.4)',borderRadius:'5px'}}>
                        <span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>warning</span>Bu kalit <b>sir emas</b> — lekin o'zgartirmang, har doim shu qiymatni ishlating.
                      </div>
                    </div>
                  </div>

                  {/* ── QADAM 3: PIPELINE ──────────────────────────── */}
                  <div style={{display:'flex',gap:'12px',marginBottom:'18px',alignItems:'flex-start'}}>
                    <div style={{width:'30px',height:'30px',borderRadius:'50%',background:WH,color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800,fontSize:'14px',flexShrink:0,marginTop:'1px',boxShadow:`0 2px 8px ${WH}40`}}>3</div>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:700,fontSize:'13px',marginBottom:'3px'}}>
                        Kelgan leadlar qaysi yo'nalishga tushsin?
                      </div>
                      <div style={{fontSize:'11px',color:'var(--text-muted)',marginBottom:'8px',lineHeight:1.45}}>
                        Sayt orqali yangi kelgan mijoz <b>qaysi sotuv varonkasiga</b> avtomatik qo'shilsin — tanlang.
                      </div>
                      {intgPipelines.length > 0 ? (
                        <select className="input-base" style={{marginBottom:0,height:'42px',padding:'0 14px',fontSize:'13px',fontWeight:600}}
                          value={selectedPipe} onChange={e=>setSelectedPipe(e.target.value)}>
                          {intgPipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      ) : (
                        <div style={{fontSize:'11px',color:'var(--text-muted)',padding:'8px 12px',background:'var(--surface-variant)',borderRadius:'7px'}}>
                          Funnel topilmadi — default birinchi funnel ishlatiladi.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ── SINOV TUGMASI ─────────────────────────────── */}
                  <div style={{background:'var(--bg-base)',border:`1px solid ${WH}30`,borderRadius:'12px',padding:'16px',marginBottom:'14px'}}>
                    <div style={{display:'flex',alignItems:'center',gap:'12px',flexWrap:'wrap'}}>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:'13px',fontWeight:700,marginBottom:'3px'}}>
                          <span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>science</span>Ulash ishlayaptimi? Hoziroq sinab ko'ring
                        </div>
                        <div style={{fontSize:'11px',color:'var(--text-muted)',lineHeight:1.45}}>
                          Tugmani bosing — CRM ga sinov mijoz yuboriladi va Sotuv varonkasida paydo bo'ladi.
                        </div>
                      </div>
                      <button onClick={sendTestRequest} disabled={testStatus==='loading'}
                        style={{padding:'11px 22px',fontSize:'13px',fontWeight:700,background:testStatus==='loading'?'var(--surface-variant)':(testStatus?.ok===true?'#01a750':WH),color:'#fff',border:'none',borderRadius:'9px',cursor:testStatus==='loading'?'wait':'pointer',whiteSpace:'nowrap',flexShrink:0,transition:'background 0.25s',boxShadow:testStatus==='loading'?'none':`0 2px 8px ${WH}40`}}>
                        {testStatus==='loading' ? 'Yuborilmoqda...' : testStatus?.ok===true ? '✓ Ishlayapti!' : (<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>play_arrow</span>Sinab ko'rish</>)}
                      </button>
                    </div>
                    {testStatus && testStatus !== 'loading' && (
                      <div style={{marginTop:'12px',padding:'12px 14px',background:testStatus.ok?(testStatus.duplicate?'rgba(245,158,11,0.08)':'rgba(1,167,80,0.08)'):'rgba(239,68,68,0.08)',border:`1px solid ${testStatus.ok?(testStatus.duplicate?'rgba(245,158,11,0.4)':'rgba(1,167,80,0.4)'):'rgba(239,68,68,0.4)'}`,borderRadius:'9px',lineHeight:1.55}}>
                        <div style={{fontSize:'13px',fontWeight:700,color:testStatus.ok?(testStatus.duplicate?'#d97706':'#01a750'):'#ef4444'}}>
                          {testStatus.ok
                            ? (testStatus.duplicate
                                ? `⚠️ Spam himoyasi ishlayapti — bu telefon allaqachon bazada bor (Lead #${testStatus.id})`
                                : `✅ Ajoyib! Ulash muvaffaqiyatli ishlayapti (Test lead #${testStatus.id} yaratildi)`)
                            : `❌ Xato: ${testStatus.msg}`}
                        </div>
                        {testStatus.ok && !testStatus.duplicate && (
                          <div style={{marginTop:'8px',fontSize:'11px',color:'var(--text-secondary)',borderTop:'1px solid rgba(1,167,80,0.2)',paddingTop:'8px'}}>
                            <span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>celebration</span>Endi sayt formangizdagi "Yuborish" tugmasi bosilganda, <b>mijoz ma'lumotlari avtomatik CRM ga tushadi</b>.<br/>
                            Sotuv varonkasiga o'ting va "Test Mijoz (Webhook sinov)" nomli yozuvni ko'ring.
                          </div>
                        )}
                        {testStatus.ok === false && (
                          <div style={{marginTop:'6px',fontSize:'11px',color:'var(--text-muted)'}}>
                            Server bilan ulanishda muammo. Internet mavjudligini tekshiring yoki tizim adminga murojaat qiling.
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* ── QO'SHIMCHA HIMOYA (API Kalit) — collapsible ── */}
                  <div style={{marginBottom:'8px'}}>
                    <SectionToggle open={keyOpen} onToggle={()=>setKeyOpen(p=>!p)}
                      label={<><span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'5px'}}>lock</span>Qo'shimcha himoya — API kalit (ixtiyoriy)</>}
                      badge={apiKeys.length ? apiKeys.length + ' kalit' : null} />
                    {keyOpen && (
                      <div style={{border:'1px solid var(--outline-variant)',borderTop:'none',borderRadius:'0 0 8px 8px',padding:'14px',background:'var(--bg-base)'}}>
                        <div style={{fontSize:'11px',color:'var(--text-secondary)',marginBottom:'12px',lineHeight:1.6,padding:'8px 10px',background:'rgba(99,102,241,0.04)',borderRadius:'7px',border:'1px solid rgba(99,102,241,0.12)'}}>
                          <b>Bu nima?</b> Odatda faqat kompaniya kaliti (2-qadam) yetarli himoya beradi.
                          Lekin agar begona odam sizning kalitingizni bilib, spam yuborishidan qo'rqsangiz — API kalit yarating.
                          Bu qo'shimcha maxfiy parol bo'lib, faqat sizning saytingiz biladi.
                        </div>
                        <button onClick={genApiKey} style={{padding:'8px 16px',fontSize:'11px',fontWeight:700,background:`${WH}18`,color:WH,border:`1px solid ${WH}40`,borderRadius:'7px',cursor:'pointer',marginBottom:'10px'}}>
                          + Yangi maxfiy kalit yaratish
                        </button>
                        {apiKeys.length > 0 && (
                          <div>
                            <div style={{fontSize:'10px',color:'var(--text-muted)',marginBottom:'5px',fontWeight:600}}>Yaratilgan kalitlar:</div>
                            <select className="input-base" style={{marginBottom:'8px',height:'36px',padding:'0 10px',fontSize:'12px'}}
                              value={selectedKeyId} onChange={e=>setSelectedKeyId(e.target.value)}>
                              <option value="">— Kalitsiz ishlash (slug-faqat) —</option>
                              {apiKeys.map(k=>(
                                <option key={k.id} value={k.id}>
                                  {k.token ? String(k.token).slice(0,20)+'…' : 'Kalit #'+k.id}
                                  {k.created_at ? ' · '+new Date(k.created_at).toLocaleDateString() : ''}
                                </option>
                              ))}
                            </select>
                            {selectedKey?.token && (
                              <div style={{display:'flex',gap:'6px',alignItems:'center'}}>
                                <code style={{flex:1,fontSize:'10px',padding:'7px 10px',background:'var(--surface-variant)',border:'1px solid var(--outline-variant)',borderRadius:'6px',fontFamily:'ui-monospace, Menlo, monospace',wordBreak:'break-all',color:'var(--text-secondary)'}}>{selectedKey.token}</code>
                                <button onClick={()=>copyText(selectedKey.token,'wh_key')} style={{padding:'7px 11px',fontSize:'10px',fontWeight:700,background:copiedItem==='wh_key'?'#01a750':'var(--surface-variant)',color:copiedItem==='wh_key'?'#fff':'var(--text-main)',border:'1px solid var(--outline-variant)',borderRadius:'6px',cursor:'pointer',display:'inline-flex',alignItems:'center'}}>
                                  {copiedItem==='wh_key'?'✓':<span className="material-symbols-outlined" style={{fontSize:'14px'}}>content_copy</span>}
                                </button>
                              </div>
                            )}
                            {hasAuth && <div style={{marginTop:'7px',fontSize:'10px',color:'#01a750',fontWeight:600}}>✅ Tanlangan kalit quyidagi dasturchi kod misollariga avtomatik qo'shiladi</div>}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* ── FAOLLIK JURNALI — collapsible ──────────────── */}
                  <div style={{marginBottom:'8px'}}>
                    <SectionToggle open={actOpen} onToggle={()=>setActOpen(p=>!p)} label={<><span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'5px'}}>bar_chart</span>Kirish jurnali — qachon va kim yubordi</>} />
                    {actOpen && (
                      <div style={{border:'1px solid var(--outline-variant)',borderTop:'none',borderRadius:'0 0 8px 8px',padding:'12px 14px',background:'var(--bg-base)'}}>
                        <div style={{display:'flex',justifyContent:'flex-end',marginBottom:'10px'}}>
                          <button onClick={loadActivity} disabled={actLoad} style={{padding:'5px 12px',fontSize:'10px',fontWeight:700,background:`${WH}18`,color:WH,border:`1px solid ${WH}40`,borderRadius:'5px',cursor:actLoad?'wait':'pointer'}}>
                            {actLoad?'...':<><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>refresh</span>Yangilash</>}
                          </button>
                        </div>
                        {actErr && <div style={{padding:'7px 10px',background:'rgba(239,68,68,0.1)',border:'1px solid rgba(239,68,68,0.3)',borderRadius:'6px',fontSize:'11px',color:'#ef4444',marginBottom:'8px'}}>❌ {actErr}</div>}
                        {actStats && (
                          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:'6px',marginBottom:'10px'}}>
                            {[{l:'Hammasi',v:actStats.day.total,c:'var(--text-main)',bg:'var(--surface-variant)'},{l:'OK',v:actStats.day.success,c:'#01a750',bg:'rgba(1,167,80,0.1)'},{l:'Takror',v:actStats.day.duplicate,c:'#d97706',bg:'rgba(245,158,11,0.1)'},{l:'Xato',v:actStats.day.error,c:'#ef4444',bg:'rgba(239,68,68,0.1)'}].map(s=>(
                              <div key={s.l} style={{padding:'8px 6px',background:s.bg,borderRadius:'6px',border:'1px solid var(--outline-variant)',textAlign:'center'}}>
                                <div style={{fontSize:'18px',fontWeight:800,color:s.c,lineHeight:1}}>{s.v}</div>
                                <div style={{fontSize:'9px',color:'var(--text-muted)',marginTop:'2px',fontWeight:600}}>{s.l}</div>
                              </div>
                            ))}
                          </div>
                        )}
                        {actStats && actStats.top_errors?.length > 0 && (
                          <div style={{marginBottom:'10px',padding:'8px 10px',background:'rgba(239,68,68,0.05)',border:'1px solid rgba(239,68,68,0.2)',borderRadius:'6px'}}>
                            <div style={{fontSize:'10px',fontWeight:700,color:'#ef4444',marginBottom:'4px'}}><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>error</span>Xatolar:</div>
                            {actStats.top_errors.map((e,i)=>(
                              <div key={i} style={{display:'flex',justifyContent:'space-between',fontSize:'10px',color:'var(--text-secondary)',padding:'2px 0'}}><span style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',flex:1}}>{e.msg}</span><b style={{color:'#ef4444',marginLeft:'8px',flexShrink:0}}>×{e.cnt}</b></div>
                            ))}
                          </div>
                        )}
                        {actLogs.length === 0 ? (
                          <div style={{padding:'16px',textAlign:'center',background:'var(--surface-variant)',borderRadius:'6px',fontSize:'11px',color:'var(--text-muted)'}}>
                            {actLoad?'Yuklanmoqda...':<><span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>inbox</span>Hali so'rov yo'q — yuqoridagi "Sinab ko'rish" tugmasini bosing</>}
                          </div>
                        ) : (
                          <div style={{overflow:'auto',maxHeight:'260px',border:'1px solid var(--outline-variant)',borderRadius:'6px'}}>
                            <table style={{width:'100%',fontSize:'10px',borderCollapse:'collapse'}}>
                              <thead style={{position:'sticky',top:0,background:'var(--bg-surface)'}}>
                                <tr style={{borderBottom:'1px solid var(--outline-variant)'}}>
                                  {['Vaqt','Holat','Ism','Telefon','IP'].map(h=><th key={h} style={{padding:'5px 7px',textAlign:'left',fontWeight:700,color:'var(--text-muted)',fontSize:'9px'}}>{h}</th>)}
                                </tr>
                              </thead>
                              <tbody>
                                {actLogs.map(l=>{
                                  const s=l.status==='success'?{c:'#01a750',t:'✓ OK'}:l.status==='duplicate'?{c:'#d97706',t:'⚠ Takror'}:{c:'#ef4444',t:'✗ Xato'};
                                  return <tr key={l.id} style={{borderBottom:'1px solid var(--outline-variant)'}} title={l.error_msg||''}>
                                    <td style={{padding:'5px 7px',color:'var(--text-muted)',whiteSpace:'nowrap'}}>{new Date(l.ts).toLocaleTimeString()}</td>
                                    <td style={{padding:'5px 7px',whiteSpace:'nowrap',color:s.c,fontWeight:700}}>{s.t}</td>
                                    <td style={{padding:'5px 7px',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:'100px'}}>{l.name||'—'}</td>
                                    <td style={{padding:'5px 7px',fontFamily:'monospace',whiteSpace:'nowrap'}}>{l.phone_mask||'—'}</td>
                                    <td style={{padding:'5px 7px',color:'var(--text-muted)',fontFamily:'monospace',fontSize:'9px',whiteSpace:'nowrap'}}>{l.source_ip||'—'}</td>
                                  </tr>;
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* ── DASTURCHI UCHUN — collapsible ──────────────── */}
                  <div style={{marginBottom:'16px'}}>
                    <SectionToggle open={devOpen} onToggle={()=>setDevOpen(p=>!p)} label={<><span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'5px'}}>code</span>Dasturchi/Webmaster uchun — tayyor kod misollari</>} />
                    {devOpen && (
                      <div style={{border:'1px solid var(--outline-variant)',borderTop:'none',borderRadius:'0 0 8px 8px',background:'var(--bg-base)'}}>
                        {/* Sub-tabs */}
                        <div style={{display:'flex',gap:'0',borderBottom:'1px solid var(--outline-variant)'}}>
                          {[{id:'curl',l:'cURL'},{id:'js',l:'JavaScript'},{id:'fields',l:'Maydonlar'},{id:'security',l:'Xavfsizlik'}].map(t=>(
                            <button key={t.id} onClick={()=>setDevTab(t.id)} style={{padding:'8px 14px',fontSize:'11px',fontWeight:600,background:devTab===t.id?`${WH}14`:'transparent',color:devTab===t.id?WH:'var(--text-muted)',border:'none',borderRight:'1px solid var(--outline-variant)',cursor:'pointer',borderBottom:devTab===t.id?`2px solid ${WH}`:'none'}}>
                              {t.l}
                            </button>
                          ))}
                        </div>
                        <div style={{padding:'14px'}}>
                          {(devTab==='curl'||devTab==='js') && (
                            <div style={{position:'relative'}}>
                              <button onClick={()=>copyText(devTab==='curl'?curlExample:jsExample,'wh_ex')} style={{position:'absolute',top:'8px',right:'8px',padding:'4px 9px',fontSize:'10px',fontWeight:700,background:copiedItem==='wh_ex'?'#01a750':WH,color:'#fff',border:'none',borderRadius:'4px',cursor:'pointer',zIndex:2}}>
                                {copiedItem==='wh_ex'?'✓':<><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>content_copy</span>Nusxa</>}
                              </button>
                              <pre style={{margin:0,padding:'12px',background:'var(--surface-variant)',borderRadius:'7px',fontSize:'10px',overflow:'auto',maxHeight:'280px',lineHeight:1.55,fontFamily:'ui-monospace, Menlo, monospace',whiteSpace:'pre',color:'var(--text-main)'}}>
                                {devTab==='curl'?curlExample:jsExample}
                              </pre>
                            </div>
                          )}
                          {devTab==='fields' && (
                            <div>
                              <table style={{width:'100%',fontSize:'11px',borderCollapse:'collapse',marginBottom:'12px'}}>
                                <thead><tr style={{borderBottom:'2px solid var(--outline-variant)'}}>
                                  <th style={{padding:'5px 8px',textAlign:'left',fontWeight:700,color:'var(--primary)'}}>Maydon</th>
                                  <th style={{padding:'5px 8px',textAlign:'left',fontWeight:700,color:'var(--text-muted)'}}>Majburiy?</th>
                                  <th style={{padding:'5px 8px',textAlign:'left',fontWeight:700,color:'var(--text-muted)'}}>Izoh</th>
                                </tr></thead>
                                <tbody>
                                  {STANDARD_FIELDS.map(([k,req,note])=>(
                                    <tr key={k} style={{borderBottom:'1px solid var(--outline-variant)'}}>
                                      <td style={{padding:'6px 8px',fontFamily:'ui-monospace, Menlo, monospace',color:'var(--primary)',fontWeight:700}}>{k}</td>
                                      <td style={{padding:'6px 8px',color:req==='MAJBURIY'?'#ef4444':'var(--text-muted)',fontWeight:req==='MAJBURIY'?700:400,whiteSpace:'nowrap'}}>{req}</td>
                                      <td style={{padding:'6px 8px',color:'var(--text-secondary)',fontSize:'10px'}}>{note}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              <div style={{padding:'10px',background:'var(--surface-variant)',borderRadius:'6px',fontSize:'10px',color:'var(--text-secondary)',lineHeight:1.55}}>
                                <span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>lightbulb</span><b>Qo'shimcha maydon</b> — standart bo'lmagan har qanday maydon (masalan: <code>kasb</code>, <code>byudjet</code>, <code>utm_source</code>) avtomatik lid kartasida chiqadi. Alohida belgilash shart emas.
                              </div>
                            </div>
                          )}
                          {devTab==='security' && (
                            <div style={{fontSize:'11px',lineHeight:1.6}}>
                              {[
                                {ico:'block',t:'Dublikat blok',d:"Bir telefon ikkinchi marta kelsa — yangi lead yaratilmaydi, eskisi qaytariladi (success:true + duplicate:true)"},
                                {ico:'key',t:'API Key Bearer',d:"Authorization: Bearer <kalit> headerida — server kalitni va kompaniya mosligini tekshiradi (401/403)"},
                                {ico:'mail',t:'Email/telefon format',d:"Format noto'g'ri bo'lsa 400 qaytariladi; telefon 7-15 raqam, email RFC 5322"},
                                {ico:'cleaning_services',t:'XSS sanitizatsiya',d:"name, extra, region, source va custom_data — HTML/script/javascript: URI tozalanadi"},
                                {ico:'public',t:'CORS',d:"/api/public/* — har qanday domenden fetch ishlaydi (preflight 24 soat cache)"},
                              ].map((r,i)=>(
                                <div key={i} style={{display:'flex',gap:'10px',padding:'8px 0',borderBottom:i<4?'1px solid var(--outline-variant)':'none'}}>
                                  <span className="material-symbols-outlined" style={{fontSize:'16px',flexShrink:0,color:WH}}>{r.ico}</span>
                                  <div><b style={{color:'var(--text-main)'}}>{r.t}</b> — <span style={{color:'var(--text-secondary)'}}>{r.d}</span></div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* ── YOPISH ────────────────────────────────────── */}
                  <button className="btn-outline" style={{width:'100%',padding:'10px'}} onClick={()=>setActiveModal(null)}>
                    Yopish
                  </button>
                </div>
              );
            });

            // ── VoIP DIAGNOSTIKA komponenti (cache pattern — remount muammosini oldini olish) ──
            //   • Test tugmasi: Moizvonki API ga so'rov yuborib, raw javobni ko'rsatadi
            //   • Webhook log: Moizvonki bizga so'rov yuboryaptimi yo'qmi — ko'rsatadi
            //   Ikkalasi ham diagnostika — operator nima bo'layotganini ko'radi.
            const VoipDiagnostics = __VoipDiagnosticsImpl || (__VoipDiagnosticsImpl = ({ authH, copyText, copiedItem }) => {
              const [testResult, setTestResult] = useState(null);
              const [testLoading, setTestLoading] = useState(false);
              const [testPhone, setTestPhone] = useState('');
              const [whItems, setWhItems] = useState([]);
              const [whLoading, setWhLoading] = useState(false);
              const [subInfo, setSubInfo] = useState(null);
              const [subLoading, setSubLoading] = useState(false);
              const [showRaw, setShowRaw] = useState(false);

              const runTest = async (withCall) => {
                setTestLoading(true); setTestResult(null);
                try {
                  const body = withCall && testPhone ? { to_number: testPhone } : {};
                  const r = await fetch('/api/voip/test', { method:'POST', headers:authH(), body:JSON.stringify(body) });
                  const d = await r.json();
                  setTestResult(d);
                } catch (e) {
                  setTestResult({ ok:false, error: e.message });
                }
                setTestLoading(false);
              };
              const loadActivity = async () => {
                setWhLoading(true);
                try {
                  const r = await fetch('/api/voip/webhook-activity', { headers:authH() });
                  const d = await r.json();
                  setWhItems(d.items || []);
                } catch { setWhItems([]); }
                setWhLoading(false);
              };
              const loadSubs = async () => {
                setSubLoading(true);
                try {
                  const r = await fetch('/api/voip/webhook-subscriptions', { headers:authH() });
                  const d = await r.json();
                  setSubInfo(d);
                } catch (e) { setSubInfo({ error: e.message }); }
                setSubLoading(false);
              };
              const resubscribe = async () => {
                setSubLoading(true);
                try {
                  const r = await fetch('/api/voip/subscribe-webhooks', { method:'POST', headers:authH(), body:'{}' });
                  const d = await r.json();
                  setSubInfo({ ...d, refreshed_at: Date.now() });
                  // Auto-refresh list after subscribe
                  setTimeout(loadSubs, 500);
                } catch (e) { setSubInfo({ error: e.message }); }
                setSubLoading(false);
              };

              // hooks count helpers
              const subscribed = subInfo?.hooks && typeof subInfo.hooks === 'object' ? Object.keys(subInfo.hooks).length : 0;
              const expectedUrl = subInfo?.expected || testResult?.webhooks?.expected_url || '';
              const subscribedUrls = subInfo?.hooks && typeof subInfo.hooks === 'object' ? Object.values(subInfo.hooks) : [];
              const allMatchExpected = expectedUrl && subscribedUrls.length > 0 && subscribedUrls.every(u => u === expectedUrl);

              return (
                <div style={{marginTop:'18px',padding:'14px',background:'rgba(1,167,80,0.05)',border:'1px solid rgba(1,167,80,0.25)',borderRadius:'10px'}}>
                  <div style={{fontSize:'12px',fontWeight:700,color:'#01a750',marginBottom:'10px',display:'flex',alignItems:'center',gap:'6px'}}>
                    <span className="material-symbols-outlined" style={{fontSize:'15px'}}>search</span>Diagnostika
                  </div>

                  {/* 1. Webhook subscription status */}
                  <div style={{marginBottom:'14px'}}>
                    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'6px',flexWrap:'wrap',gap:'6px'}}>
                      <div style={{fontSize:'11px',fontWeight:600,color:'var(--text-secondary)'}}>1. Moizvonki webhook ro'yxati (kabinet o'rniga API)</div>
                      <div style={{display:'flex',gap:'5px'}}>
                        <button onClick={loadSubs} disabled={subLoading} style={{padding:'4px 9px',fontSize:'10px',fontWeight:600,background:'var(--surface-variant)',color:'var(--text-secondary)',border:'1px solid var(--outline-variant)',borderRadius:'5px',cursor:subLoading?'wait':'pointer'}}>
                          {subLoading ? '...' : <><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>refresh</span>Tekshirish</>}
                        </button>
                        <button onClick={resubscribe} disabled={subLoading} style={{padding:'4px 9px',fontSize:'10px',fontWeight:600,background:'#01a750',color:'#fff',border:'none',borderRadius:'5px',cursor:subLoading?'wait':'pointer'}}>
                          {subLoading ? '...' : <><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>settings</span>Qayta ro'yxatdan o'tkazish</>}
                        </button>
                      </div>
                    </div>
                    {subInfo === null ? (
                      <div style={{padding:'8px 11px',background:'var(--bg-base)',border:'1px solid var(--outline-variant)',borderRadius:'6px',fontSize:'11px',color:'var(--text-muted)'}}>
                        "Tekshirish" tugmasini bosing — Moizvonki da ro'yxatdan o'tgan callback URL'lari ko'rsatiladi.
                      </div>
                    ) : subInfo.error ? (
                      <div style={{padding:'9px 11px',background:'rgba(239,68,68,0.08)',border:'1px solid rgba(239,68,68,0.3)',borderRadius:'6px',fontSize:'11px',color:'#ef4444'}}>❌ {subInfo.error}</div>
                    ) : (
                      <div style={{padding:'9px 11px',background:allMatchExpected?'rgba(1,167,80,0.08)':'rgba(245,158,11,0.08)',border:`1px solid ${allMatchExpected?'rgba(1,167,80,0.3)':'rgba(245,158,11,0.3)'}`,borderRadius:'6px',fontSize:'11px',lineHeight:'1.55'}}>
                        <div style={{fontWeight:700,marginBottom:'4px',color:allMatchExpected?'#01a750':'#d97706'}}>
                          {allMatchExpected ? `✅ ${subscribed} ta webhook to'g'ri ro'yxatdan o'tgan` : (subscribed === 0 ? '⚠️  Birorta webhook ro\'yxatdan o\'tmagan' : `⚠️  ${subscribed} ta ro'yxatda, lekin URL mos kelmaydi`)}
                        </div>
                        {Object.entries(subInfo.hooks || {}).length > 0 ? (
                          <div style={{marginTop:'5px',display:'flex',flexDirection:'column',gap:'3px'}}>
                            {Object.entries(subInfo.hooks).map(([ev,url]) => (
                              <div key={ev} style={{fontSize:'10.5px',fontFamily:'monospace',color:'var(--text-secondary)'}}>
                                <strong style={{color:'#01a750'}}>{ev}</strong> → <span style={{color:url===expectedUrl?'var(--text-secondary)':'#d97706'}}>{url}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div style={{fontSize:'10.5px',color:'var(--text-muted)',marginTop:'4px'}}>
                            "Qayta ro'yxatdan o'tkazish" tugmasini bosing. Ro'yxat yana bo'sh qolsa — kiritilgan
                            Moizvonki login <strong>Administrator</strong> emas: subscribe faqat Administrator
                            hisobidan ishlaydi, oddiy xodim bilan so'rov "OK" qaytaradi-yu, hodisa kelmaydi.
                          </div>
                        )}
                        {expectedUrl && (
                          <div style={{marginTop:'7px',paddingTop:'6px',borderTop:'1px dashed var(--outline-variant)',fontSize:'10.5px',color:'var(--text-muted)'}}>
                            Kutilgan URL: <code style={{fontSize:'10px'}}>{expectedUrl}</code>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 2. Test bloki */}
                  <div style={{marginBottom:'14px'}}>
                    <div style={{fontSize:'11px',fontWeight:600,marginBottom:'6px',color:'var(--text-secondary)'}}>2. Moizvonki API bilan ulanishni tekshirish</div>
                    <div style={{display:'flex',gap:'6px',marginBottom:'8px',flexWrap:'wrap'}}>
                      <button onClick={()=>runTest(false)} disabled={testLoading} style={{padding:'7px 12px',fontSize:'11px',fontWeight:600,background:'#01a750',color:'#fff',border:'none',borderRadius:'6px',cursor:testLoading?'wait':'pointer'}}>
                        {testLoading ? 'Tekshirilmoqda...' : (<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>power</span>Ulanishni sinab ko'rish</>)}
                      </button>
                      <input className="input-base" placeholder="+998901234567 (test qo'ng'iroq)" value={testPhone} onChange={e=>setTestPhone(e.target.value)} style={{flex:1,minWidth:'140px',marginBottom:0,fontSize:'11px',padding:'7px 10px'}} />
                      <button onClick={()=>runTest(true)} disabled={testLoading || !testPhone} style={{padding:'7px 12px',fontSize:'11px',fontWeight:600,background:!testPhone?'var(--surface-variant)':'#f59e0b',color:!testPhone?'var(--text-muted)':'#fff',border:'none',borderRadius:'6px',cursor:testLoading?'wait':(testPhone?'pointer':'not-allowed')}}>
                        <span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>call</span>Test qo'ng'iroq
                      </button>
                    </div>

                    {testResult && (
                      <div style={{padding:'10px 12px',background:testResult.ok?'rgba(1,167,80,0.08)':'rgba(239,68,68,0.08)',border:`1px solid ${testResult.ok?'rgba(1,167,80,0.3)':'rgba(239,68,68,0.3)'}`,borderRadius:'7px',fontSize:'11px',lineHeight:'1.6'}}>
                        <div style={{fontWeight:700,marginBottom:'4px',color:testResult.ok?'#01a750':'#ef4444'}}>
                          {testResult.ok ? '✅ Auth tekshiruvi muvaffaqiyatli' : '❌ Auth xato'}
                        </div>
                        {testResult.target_url && <div style={{color:'var(--text-muted)',fontFamily:'monospace',fontSize:'10px',marginBottom:'4px'}}>{testResult.target_url}</div>}
                        {testResult.config && (
                          <div style={{marginBottom:'4px'}}>
                            <span style={{color:'var(--text-muted)'}}>Login:</span> <code style={{fontSize:'10px'}}>{testResult.config.user_name}</code>
                            {' • '}
                            <span style={{color:'var(--text-muted)'}}>API Key:</span> <code style={{fontSize:'10px'}}>{testResult.config.api_key_preview}</code>
                          </div>
                        )}
                        {testResult.auth_check && (
                          <div style={{marginBottom:'4px'}}>
                            <span style={{color:'var(--text-muted)'}}>Auth check (company.list_employee):</span> HTTP <strong>{testResult.auth_check.status}</strong>
                            {testResult.auth_check.parsed_employees != null && <> • <strong>{testResult.auth_check.parsed_employees}</strong> ta xodim topildi</>}
                          </div>
                        )}
                        {testResult.webhooks && (
                          <div style={{marginBottom:'4px'}}>
                            <span style={{color:'var(--text-muted)'}}>Webhook ro'yxati:</span> <strong>{Object.keys(testResult.webhooks.registered || {}).length}</strong> ta ro'yxatdan o'tgan
                          </div>
                        )}
                        {testResult.call_test && (
                          <div style={{marginBottom:'4px'}}>
                            <span style={{color:'var(--text-muted)'}}>Test qo'ng'iroq:</span> HTTP <strong>{testResult.call_test.status}</strong> • <code style={{fontSize:'10px'}}>{testResult.call_test.body || '(bo\'sh)'}</code>
                          </div>
                        )}
                        {testResult.hint && <div style={{marginTop:'6px',color:'var(--text-secondary)'}}><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>lightbulb</span>{testResult.hint}</div>}
                        {testResult.error && <div style={{marginTop:'4px',color:'#ef4444'}}>Xato: {testResult.error}</div>}
                        {testResult.auth_check?.body && (
                          <div style={{marginTop:'6px'}}>
                            <button onClick={()=>setShowRaw(!showRaw)} style={{padding:'2px 8px',fontSize:'10px',background:'none',border:'1px solid var(--outline-variant)',borderRadius:'4px',cursor:'pointer',color:'var(--text-muted)'}}>{showRaw?'▼':'▶'} Moizvonki javob (raw)</button>
                            {showRaw && (
                              <pre style={{marginTop:'6px',padding:'8px',background:'var(--surface-variant)',borderRadius:'5px',fontSize:'10px',overflow:'auto',maxHeight:'140px',whiteSpace:'pre-wrap',wordBreak:'break-all'}}>{testResult.auth_check.body || '(bo\'sh)'}</pre>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 3. Webhook log bloki */}
                  <div>
                    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'6px'}}>
                      <div style={{fontSize:'11px',fontWeight:600,color:'var(--text-secondary)'}}>3. Moizvonki bizga so'rov yuboryaptimi?</div>
                      <button onClick={loadActivity} disabled={whLoading} style={{padding:'4px 10px',fontSize:'10px',fontWeight:600,background:'var(--surface-variant)',color:'var(--text-secondary)',border:'1px solid var(--outline-variant)',borderRadius:'5px',cursor:whLoading?'wait':'pointer'}}>
                        {whLoading ? '...' : <><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>refresh</span>Yangilash</>}
                      </button>
                    </div>
                    {whItems.length === 0 ? (
                      <div style={{padding:'10px 12px',background:'rgba(245,158,11,0.08)',border:'1px solid rgba(245,158,11,0.25)',borderRadius:'7px',fontSize:'11px',color:'var(--text-secondary)',lineHeight:'1.55',display:'flex',gap:'6px'}}>
                        <span className="material-symbols-outlined" style={{fontSize:'15px',flexShrink:0}}>info</span>
                        <span>Hozircha Moizvonki dan so'rov kelmagan. Avval webhook ro'yxatga olinganligini (1-bo'lim) tekshiring, keyin smartfondagi Moizvonki ilovasidan haqiqiy qo'ng'iroq qiling.</span>
                      </div>
                    ) : (
                      <div style={{maxHeight:'180px',overflowY:'auto',display:'flex',flexDirection:'column',gap:'5px'}}>
                        {whItems.map((it, i) => (
                          <div key={i} style={{padding:'7px 10px',background:'var(--bg-base)',border:'1px solid var(--outline-variant)',borderRadius:'6px',fontSize:'10.5px'}}>
                            <div style={{display:'flex',justifyContent:'space-between',gap:'8px',marginBottom:'2px'}}>
                              <strong style={{color:'#01a750'}}>{Array.isArray(it.body_keys) ? it.body_keys.join(', ') : '(no keys)'}</strong>
                              <span style={{color:'var(--text-muted)',fontSize:'10px'}}>{new Date(it.at).toLocaleTimeString()}</span>
                            </div>
                            <div style={{color:'var(--text-secondary)'}}>IP: <code style={{fontSize:'10px'}}>{it.ip || '?'}</code> • UA: <code style={{fontSize:'10px'}}>{(it.headers?.['user-agent']||'').slice(0,40)}</code></div>
                            {it.raw_body && <div style={{marginTop:'3px',fontFamily:'monospace',fontSize:'10px',color:'var(--text-muted)',wordBreak:'break-all',maxHeight:'60px',overflow:'auto'}}>{it.raw_body}</div>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            });

            // ── Modal wrapper ───────────────────────────────────────
            const isCustomUI = activeModal.key === 'facebook' || activeModal.key === 'instagram' || activeModal.key === 'google_sheets' || activeModal.key === 'meta_capi' || activeModal.key === 'webhook';
            const isFbIg = activeModal.key === 'facebook' || activeModal.key === 'instagram';
            return (
              <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.55)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:'20px'}} onClick={e=>{if(e.target===e.currentTarget)setActiveModal(null);}}>
                <div style={{background:'var(--bg-surface)',borderRadius:'16px',width:'100%',maxWidth:isCustomUI?'520px':(activeModal.showMapping?'580px':'460px'),maxHeight:'92vh',overflow:'auto',boxShadow:'0 24px 64px rgba(0,0,0,0.4)'}}>

                  {/* Header */}
                  <div style={{padding:'18px 22px 14px',display:'flex',alignItems:'center',gap:'12px',borderBottom:'1px solid var(--outline-variant)',position:'sticky',top:0,background:'var(--bg-surface)',zIndex:1}}>
                    <div style={{width:'42px',height:'42px',background:activeModal.bg,borderRadius:'11px',display:'flex',alignItems:'center',justifyContent:'center'}}><span className="material-symbols-outlined" style={{fontSize:'22px',color:activeModal.color}}>{activeModal.logo}</span></div>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:700,fontSize:'16px'}}>{activeModal.name}</div>
                      <div style={{fontSize:'11px',color:'var(--text-muted)'}}>
                        {activeModal.key==='google_sheets' ? 'Ustun moslash va Apps Script' : isFbIg ? 'OAuth orqali ulash' : 'Integratsiya sozlamalari'}
                      </div>
                    </div>
                    <button onClick={()=>setActiveModal(null)} style={{background:'none',border:'none',fontSize:'20px',cursor:'pointer',color:'var(--text-muted)',lineHeight:1,padding:'4px'}}>✕</button>
                  </div>

                  {/* Facebook OAuth */}
                  {activeModal.key === 'facebook' && <FbOAuthFlow />}

                  {/* Instagram OAuth */}
                  {activeModal.key === 'instagram' && <IgOAuthFlow />}

                  {/* Google Sheets */}
                  {activeModal.key === 'google_sheets' && <SheetsFlow />}

                  {/* Meta CAPI */}
                  {activeModal.key === 'meta_capi' && <CapiFlow />}

                  {/* V57: Custom Webhook (interactive) */}
                  {activeModal.key === 'webhook' && <WebhookFlow origin={origin} intgCompanySlug={intgCompanySlug} intgPipelines={intgPipelines} apiKeys={apiKeys} authH={authH} copyText={copyText} copiedItem={copiedItem} genApiKey={genApiKey} setActiveModal={setActiveModal} />}

                  {/* Standard form modal (telegram, voip) */}
                  {!isCustomUI && (
                    <div style={{padding:'20px 22px'}}>
                      {/* Intro blok — qadamma-qadam tushuntirish (kod bilmaydiganlar uchun) */}
                      {activeModal.intro && (
                        <div style={{background:'var(--bg-base)',border:`1px solid ${activeModal.color}35`,borderRadius:'10px',padding:'14px 16px',marginBottom:'16px'}}>
                          <div style={{fontSize:'12px',fontWeight:700,color:activeModal.color,marginBottom:'10px',display:'flex',alignItems:'center',gap:'6px'}}>
                            <span className="material-symbols-outlined" style={{fontSize:'15px'}}>lightbulb</span>{activeModal.intro.title}
                          </div>
                          <div style={{display:'flex',flexDirection:'column',gap:'8px',marginBottom:activeModal.intro.note?'12px':0}}>
                            {activeModal.intro.steps.map((s,i)=>(
                              <div key={i} style={{fontSize:'12px',color:'var(--text-secondary)',lineHeight:'1.55',display:'flex',gap:'9px',alignItems:'flex-start'}}>
                                <span style={{flexShrink:0,width:'19px',height:'19px',borderRadius:'50%',background:activeModal.color+'22',color:activeModal.color,display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:'11px',fontWeight:800,marginTop:'1px'}}>{i+1}</span>
                                <span>{s}</span>
                              </div>
                            ))}
                          </div>
                          {activeModal.intro.note && (
                            <div style={{fontSize:'11px',color:'var(--text-muted)',lineHeight:'1.55',padding:'9px 11px',background:'rgba(245,158,11,0.08)',border:'1px solid rgba(245,158,11,0.25)',borderRadius:'7px',display:'flex',gap:'6px'}}>
                              <span className="material-symbols-outlined" style={{fontSize:'15px',flexShrink:0,color:'#f59e0b'}}>warning</span>
                              <span>{activeModal.intro.note}</span>
                            </div>
                          )}
                        </div>
                      )}
                      {activeModal.wh && (
                        <div style={{background:activeModal.bg,border:`1px solid ${activeModal.color}30`,borderRadius:'9px',padding:'11px 14px',marginBottom:'16px'}}>
                          <div style={{fontSize:'10px',fontWeight:700,color:activeModal.color,marginBottom:'6px',textTransform:'uppercase',letterSpacing:'0.07em'}}>{activeModal.wh.label}</div>
                          <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                            <code style={{flex:1,fontSize:'11px',color:'var(--text-main)',wordBreak:'break-all',lineHeight:'1.5'}}>{activeModal.wh.url}</code>
                            <button onClick={()=>copyText(activeModal.wh.url,'modal_wh')} style={{padding:'4px 10px',fontSize:'11px',fontWeight:700,background:copiedItem==='modal_wh'?'#01a750':activeModal.color,color:'white',border:'none',borderRadius:'6px',cursor:'pointer',whiteSpace:'nowrap',flexShrink:0,transition:'background 0.15s'}}>
                              {copiedItem==='modal_wh'?'✓ Nusxalandi':<><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'4px'}}>content_copy</span>Nusxa</>}
                            </button>
                          </div>
                        </div>
                      )}
                      {activeModal.verifyToken && (
                        <div style={{background:'var(--bg-base)',border:'1px solid var(--outline-variant)',borderRadius:'8px',padding:'10px 14px',marginBottom:'14px'}}>
                          <div style={{fontSize:'10px',fontWeight:700,color:'var(--text-muted)',marginBottom:'5px',textTransform:'uppercase',letterSpacing:'0.07em'}}>Verify Token — Meta Developer Dashboard → Webhooks sahifasiga kiriting</div>
                          <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                            <code style={{flex:1,fontSize:'12px',color:'var(--primary)',fontWeight:600}}>{activeModal.verifyToken}</code>
                            <button onClick={()=>copyText(activeModal.verifyToken,'vtok')} style={{padding:'3px 9px',fontSize:'11px',background:'var(--surface-variant)',border:'1px solid var(--outline-variant)',borderRadius:'5px',cursor:'pointer',color:copiedItem==='vtok'?'#01a750':'var(--text-muted)',fontWeight:700}}>
                              {copiedItem==='vtok'?'✓':<span className="material-symbols-outlined" style={{fontSize:'14px'}}>content_copy</span>}
                            </button>
                          </div>
                        </div>
                      )}
                      {activeModal.fields.map(f => (
                        <div key={f.k} style={{marginBottom:'14px'}}>
                          <span className="label-sm">{f.label}</span>
                          <input className="input-base" type={f.t} placeholder={f.ph} value={formData[f.k]||''} onChange={e=>setFormData({...formData,[f.k]:e.target.value})} style={{marginBottom:0}}/>
                          {f.hint && (
                            <div style={{fontSize:'10.5px',color:'var(--text-muted)',marginTop:'4px',lineHeight:'1.5',paddingLeft:'2px',display:'flex',gap:'5px'}}>
                              <span className="material-symbols-outlined" style={{fontSize:'14px',flexShrink:0}}>info</span>
                              <span>{f.hint}</span>
                            </div>
                          )}
                        </div>
                      ))}
                      {/* VoIP diagnostika — faqat ulangan bo'lsa ko'rsatamiz */}
                      {activeModal.key === 'voip' && cfgIsOn('voip') && (
                        <VoipDiagnostics authH={authH} copyText={copyText} copiedItem={copiedItem} />
                      )}
                      <div style={{display:'flex',gap:'9px',marginTop:'20px'}}>
                        <button className="btn-primary" style={{flex:1,padding:'10px'}} disabled={saving} onClick={()=>saveConfig(activeModal.key, formData)}>
                          {saving ? 'Saqlanmoqda...' : (cfgIsOn(activeModal.key)?(<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>save</span>Yangilash</>):(<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>link</span>Ulash</>))}
                        </button>
                        {cfgIsOn(activeModal.key) && (
                          <button style={{padding:'10px 14px',background:'none',border:'1px solid rgba(239,68,68,0.35)',color:'#ef4444',borderRadius:'8px',cursor:'pointer',fontSize:'13px',fontWeight:600}} onClick={()=>disconnectIntg(activeModal.key)}>Uzish</button>
                        )}
                        <button className="btn-outline" style={{padding:'10px 14px'}} onClick={()=>setActiveModal(null)}>Bekor</button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* ── API KEYS MODAL ─────────────────────────────────── */}
          {activeModal === 'apikeys' && (
            <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.55)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:'20px'}} onClick={e=>{if(e.target===e.currentTarget)setActiveModal(null);}}>
              <div style={{background:'var(--bg-surface)',borderRadius:'16px',width:'100%',maxWidth:'500px',maxHeight:'88vh',overflow:'auto',boxShadow:'0 24px 64px rgba(0,0,0,0.4)'}}>
                <div style={{padding:'20px 22px 16px',display:'flex',alignItems:'center',gap:'12px',borderBottom:'1px solid var(--outline-variant)'}}>
                  <div style={{width:'42px',height:'42px',background:'rgba(245,158,11,0.12)',borderRadius:'11px',display:'flex',alignItems:'center',justifyContent:'center'}}><span className="material-symbols-outlined" style={{fontSize:'22px',color:'#f59e0b'}}>key</span></div>
                  <div style={{flex:1}}><div style={{fontWeight:700,fontSize:'16px'}}>API Kalitlar</div><div style={{fontSize:'11px',color:'var(--text-muted)'}}>Tashqi tizimlar uchun kirish kalitlari</div></div>
                  <button onClick={()=>setActiveModal(null)} style={{background:'none',border:'none',fontSize:'20px',cursor:'pointer',color:'var(--text-muted)',lineHeight:1}}>✕</button>
                </div>
                <div style={{padding:'20px 22px'}}>
                  <div style={{background:'rgba(245,158,11,0.08)',border:'1px solid rgba(245,158,11,0.2)',borderRadius:'8px',padding:'12px 14px',marginBottom:'16px',fontSize:'12px',color:'var(--text-secondary)',lineHeight:'1.65'}}>
                    Kalit header orqali yuboring: <code style={{background:'var(--surface-variant)',padding:'2px 7px',borderRadius:'4px',fontSize:'11px'}}>Authorization: Bearer {'<'}token{'>'}</code><br/>
                    Endpoint: <code style={{background:'var(--surface-variant)',padding:'2px 7px',borderRadius:'4px',fontSize:'11px'}}>POST {origin}/api/public/leads</code>
                  </div>
                  <button className="btn-primary" onClick={genApiKey} style={{width:'100%',padding:'10px',marginBottom:'14px'}}>+ Yangi API Kalit Yaratish</button>
                  {apiKeys.length === 0 && <div style={{textAlign:'center',padding:'28px',color:'var(--text-muted)',fontSize:'13px'}}>Hali kalit yaratilmagan</div>}
                  <div style={{display:'flex',flexDirection:'column',gap:'8px'}}>
                    {apiKeys.map(k => (
                      <div key={k.id} style={{padding:'10px 13px',background:'rgba(245,158,11,0.07)',border:'1px solid rgba(245,158,11,0.2)',borderRadius:'8px',display:'flex',alignItems:'center',gap:'10px'}}>
                        <code style={{flex:1,fontSize:'11px',color:'var(--text-main)',wordBreak:'break-all'}}>{k.token}</code>
                        <button onClick={()=>copyText(k.token,k.id)} style={{padding:'4px 9px',fontSize:'11px',fontWeight:700,background:copiedItem===k.id?'rgba(1,167,80,0.15)':'rgba(245,158,11,0.12)',color:copiedItem===k.id?'#01a750':'#f59e0b',border:`1px solid ${copiedItem===k.id?'rgba(1,167,80,0.3)':'rgba(245,158,11,0.3)'}`,borderRadius:'5px',cursor:'pointer',whiteSpace:'nowrap',flexShrink:0,display:'inline-flex',alignItems:'center'}}>
                          {copiedItem===k.id?'✓':<span className="material-symbols-outlined" style={{fontSize:'14px'}}>content_copy</span>}
                        </button>
                        <button onClick={()=>delApiKey(k.id)} style={{padding:'4px 8px',fontSize:'12px',background:'none',border:'1px solid rgba(239,68,68,0.3)',color:'#ef4444',borderRadius:'5px',cursor:'pointer'}}>✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── WEB FORM LINK MODAL ────────────────────────────── */}
          {activeModal === 'webformlink' && (
            <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.6)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:'20px',overflowY:'auto'}}
                 onClick={e=>{if(e.target===e.currentTarget)setActiveModal(null);}}>
              <div style={{background:'var(--bg-surface)',borderRadius:'16px',width:'100%',maxWidth:'680px',boxShadow:'0 24px 64px rgba(0,0,0,0.45)',display:'flex',flexDirection:'column',maxHeight:'90vh'}}>

                {/* Header */}
                <div style={{padding:'18px 22px 14px',display:'flex',alignItems:'center',gap:'12px',borderBottom:'1px solid var(--outline-variant)',flexShrink:0}}>
                  <div style={{width:'42px',height:'42px',background:'linear-gradient(135deg,rgba(90,223,129,0.15),rgba(139,92,246,0.15))',borderRadius:'11px',display:'flex',alignItems:'center',justifyContent:'center'}}><span className="material-symbols-outlined" style={{fontSize:'22px',color:'#8b5cf6'}}>link</span></div>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700,fontSize:'16px'}}>Tashqi Havola & Forma Sozlamalari</div>
                    <div style={{fontSize:'11px',color:'var(--text-muted)'}}>Mijoz ro'yxatdan o'tish formasi — dizayn, savollar va URL</div>
                  </div>
                  <button onClick={()=>setActiveModal(null)} style={{background:'none',border:'none',fontSize:'22px',cursor:'pointer',color:'var(--text-muted)',lineHeight:1,padding:'4px'}}>✕</button>
                </div>

                {/* Tab bar */}
                <div style={{display:'flex',gap:'4px',padding:'12px 22px 0',borderBottom:'1px solid var(--outline-variant)',flexShrink:0}}>
                  {[['design',<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>palette</span>Dizayn</>],['fields',<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>list_alt</span>Forma Savollari</>],['link',<><span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>link</span>Havola Yaratish</>]].map(([id,label])=>(
                    <button key={id} style={wfTabSt(id)} onClick={()=>setActiveWfTab(id)}>{label}</button>
                  ))}
                </div>

                {/* Body — scrollable */}
                <div style={{padding:'20px 22px',overflowY:'auto',flex:1}}>

                  {/* ── TAB 1: Dizayn ── */}
                  {activeWfTab === 'design' && (
                    <div>
                      <p style={{fontSize:'12px',color:'var(--text-muted)',marginBottom:'18px',lineHeight:'1.7'}}>
                        Mijoz formangizning sarlavhasi va tavsifini sozlang. Bu ma'lumotlar formaning yuqori qismida ko'rsatiladi.
                      </p>
                      <div style={{padding:'16px',background:'var(--bg-base)',border:'1px solid var(--border-light)',borderRadius:'10px',marginBottom:'16px'}}>
                        <div style={{fontWeight:600,fontSize:'13px',marginBottom:'12px',display:'flex',alignItems:'center',gap:'6px'}}>
                          <span className="material-symbols-outlined" style={{fontSize:'16px'}}>title</span> Forma Sarlavhasi
                        </div>
                        <span className="label-sm">Asosiy sarlavha (bo'sh bo'lsa kompaniya nomi ishlatiladi)</span>
                        <input className="input-base" placeholder="Masalan: Bepul konsultatsiya olish" value={localTitle} onChange={e=>setLocalTitle(e.target.value)} />
                        <span className="label-sm">Tavsif matni</span>
                        <input className="input-base" placeholder="Masalan: Ma'lumotlaringizni qoldiring, 1 soat ichida aloqaga chiqamiz." value={localSubtitle} onChange={e=>setLocalSubtitle(e.target.value)} />
                      </div>
                      {/* Preview */}
                      <div style={{padding:'20px',background:'linear-gradient(135deg,rgba(99,102,241,0.07),rgba(139,92,246,0.07))',border:'1px solid rgba(139,92,246,0.2)',borderRadius:'10px',textAlign:'center',marginBottom:'18px'}}>
                        <div style={{fontSize:'11px',color:'var(--text-muted)',marginBottom:'8px',textTransform:'uppercase',letterSpacing:'0.08em'}}>Ko'rinish oldindan namunasi</div>
                        <div style={{fontWeight:700,fontSize:'18px',marginBottom:'6px'}}>{localTitle || '(Kompaniya nomi)'}</div>
                        <div style={{fontSize:'13px',color:'var(--text-muted)'}}>{localSubtitle || "Ma'lumotlaringizni qoldiring, tez orada aloqaga chiqamiz."}</div>
                      </div>
                    </div>
                  )}

                  {/* ── TAB 2: Forma Savollari ── */}
                  {activeWfTab === 'fields' && (
                    <div>
                      <p style={{fontSize:'12px',color:'var(--text-muted)',marginBottom:'14px',lineHeight:'1.7'}}>
                        Formada foydalanuvchilarga ko'rsatiladigan savollarni sozlang. <b>Ism</b> va <b>Telefon</b> maydonlari doim mavjud bo'ladi.
                      </p>
                      {/* Tizimiy maydonlar */}
                      <div style={{marginBottom:'10px'}}>
                        {[{label:"Ism (majburiy)",ph:"Ismingizni kiriting"},{label:"Telefon (majburiy)",ph:"+998 90 000 00 00"}].map((f,i)=>(
                          <div key={i} style={{display:'flex',gap:'8px',alignItems:'center',padding:'10px',background:'rgba(99,102,241,0.05)',border:'1px solid rgba(99,102,241,0.15)',borderRadius:'8px',marginBottom:'6px',opacity:0.75}}>
                            <span style={{color:'var(--text-muted)',fontSize:'12px',width:'20px'}}>{i+1}</span>
                            <input className="input-base" style={{marginBottom:0,flex:2}} value={f.label} disabled />
                            <span style={{fontSize:'11px',color:'var(--text-muted)',background:'var(--surface-variant)',padding:'3px 8px',borderRadius:'4px',whiteSpace:'nowrap'}}>Tizimiy</span>
                          </div>
                        ))}
                      </div>
                      {/* Dinamik maydonlar */}
                      <div style={{display:'flex',flexDirection:'column',gap:'6px',marginBottom:'14px'}}>
                        {localFields.map((f,idx)=>(
                          <div key={f.id} style={{display:'flex',gap:'8px',alignItems:'center',padding:'10px',background:'var(--bg-base)',border:'1px solid var(--border-light)',borderRadius:'8px'}}>
                            <span style={{color:'var(--text-muted)',fontSize:'12px',width:'20px'}}>{idx+3}</span>
                            <input className="input-base" style={{marginBottom:0,flex:2}} placeholder="Savol nomi" value={f.label}
                              onChange={e=>setLocalFields(localFields.map(x=>x.id===f.id?{...x,label:e.target.value}:x))} />
                            <input className="input-base" style={{marginBottom:0,flex:1}} placeholder="key" value={f.key}
                              onChange={e=>setLocalFields(localFields.map(x=>x.id===f.id?{...x,key:e.target.value}:x))} />
                            <select className="input-base" style={{marginBottom:0,width:'90px'}} value={f.type}
                              onChange={e=>setLocalFields(localFields.map(x=>x.id===f.id?{...x,type:e.target.value}:x))}>
                              <option value="text">Matn</option>
                              <option value="tel">Telefon</option>
                              <option value="email">Email</option>
                              <option value="number">Raqam</option>
                            </select>
                            <label style={{fontSize:'11px',color:'var(--text-muted)',display:'flex',alignItems:'center',gap:'4px',cursor:'pointer',whiteSpace:'nowrap'}}>
                              <input type="checkbox" checked={f.required} onChange={e=>setLocalFields(localFields.map(x=>x.id===f.id?{...x,required:e.target.checked}:x))}/> Majburiy
                            </label>
                            <button className="btn-danger" style={{padding:'4px 8px'}} onClick={()=>setLocalFields(localFields.filter(x=>x.id!==f.id))}>✕</button>
                          </div>
                        ))}
                      </div>
                      <button className="btn-outline" style={{width:'100%'}}
                        onClick={()=>setLocalFields([...localFields,{id:'f_'+Date.now(),label:'',key:'field_'+Date.now(),type:'text',required:false,placeholder:''}])}>
                        + Yangi savol qo'shish
                      </button>
                      {localFields.length === 0 && (
                        <div style={{padding:'16px',textAlign:'center',color:'var(--text-muted)',fontSize:'12px',marginTop:'8px'}}>
                          Qo'shimcha savol yo'q. Yuqoridagi tugmani bosib savol qo'shing.
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── TAB 3: Havola Yaratish ── */}
                  {activeWfTab === 'link' && (
                    <div>
                      <p style={{fontSize:'12px',color:'var(--text-muted)',marginBottom:'16px',lineHeight:'1.7'}}>
                        Havolani ijtimoiy tarmoqlarda, saytda yoki WhatsApp da ulashing. Mijoz bosib kirsa, forma ochiladi va lead avtomatik CRM ga tushadi.
                      </p>
                      <span className="label-sm">Quvurni tanlang</span>
                      <select className="input-base" value={wfPipe} onChange={e=>setWfPipe(e.target.value)}>
                        <option value="" disabled>Quvurni tanlang...</option>
                        {intgPipelines.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                      {intgPipelines.length === 0 && (
                        <div style={{fontSize:'12px',color:'var(--warning)',marginBottom:'10px',padding:'10px',background:'rgba(245,158,11,0.08)',borderRadius:'6px'}}>
                          <span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>warning</span>Quvur topilmadi. Avval Sozlamalar → Varonkalar bo'limida quvur yarating.
                        </div>
                      )}
                      <button className="btn-primary" style={{width:'100%',marginBottom:'14px'}} onClick={generateLink} disabled={!wfPipe}>
                        <span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>link</span>Havola Yaratish va Nusxalash
                      </button>
                      {wfLink && (
                        <div style={{display:'flex',gap:'8px',alignItems:'center',padding:'12px 14px',background:'var(--bg-base)',border:`1px solid ${wfCopied?'rgba(1,167,80,0.4)':'var(--border-light)'}`,borderRadius:'8px',transition:'border-color 0.3s',marginBottom:'12px'}}>
                          <code style={{flex:1,fontSize:'11px',color:'var(--success)',wordBreak:'break-all'}}>{wfLink}</code>
                          <span style={{fontSize:'11px',color:'var(--success)',fontWeight:700,whiteSpace:'nowrap',minWidth:'80px',textAlign:'right'}}>{wfCopied?'✓ Nusxalandi!':''}</span>
                        </div>
                      )}
                      <div style={{padding:'12px',background:'rgba(99,102,241,0.07)',border:'1px solid rgba(99,102,241,0.15)',borderRadius:'8px',fontSize:'12px',color:'var(--text-muted)',lineHeight:'1.7'}}>
                        <span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle',marginRight:'4px'}}>lightbulb</span>Forma dizayni va sarlavhasini <b><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'3px'}}>palette</span>Dizayn</b> tabida, savollarni <b><span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle',marginRight:'3px'}}>list_alt</span>Forma Savollari</b> tabida o'zgartiring. O'zgarishlar "<b>Saqlash</b>" tugmasini bosganingizda kuchga kiradi.
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div style={{padding:'14px 22px',borderTop:'1px solid var(--outline-variant)',display:'flex',justifyContent:'space-between',alignItems:'center',flexShrink:0}}>
                  <button className="btn-outline" onClick={()=>setActiveModal(null)}>Yopish</button>
                  <button className="btn-primary" onClick={wfSaveAll} disabled={wfSaving}>
                    {wfSaving ? 'Saqlanmoqda...' : wfSaved ? '✓ Saqlandi!' : '💾 Saqlash'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    };

    // ===== CALL CENTER MODULE (fully functional) =====
    const CallCenterModule = ({ leads, setLeads, globalCallLimit, setSelectedLeadId, syncLeadToAPI, addNotif, voipConfigured }) => {
      const [filterOp,  setFilterOp]  = useState('all');
      const [filterSt,  setFilterSt]  = useState('all');
      const [filterDir, setFilterDir] = useState('all'); // 'all' | 'in' | 'out'
      const [showAdd,   setShowAdd]   = useState(false);
      const [selLead,   setSelLead]   = useState('');
      const [callNote,  setCallNote]  = useState('');
      const [drillDown, setDrillDown] = useState(null);

      // chatLogs ichidan barcha qo'ng'iroq yozuvlarini chiqarish
      const allCalls = [];
      leads.forEach(lead => {
        (lead.chatLogs || []).forEach(log => {
          if (!log.text) return;
          const isCallEntry = log.type === 'call'
            || log.text.includes('📞')
            || log.text.includes('⛔');
          if (!isCallEntry) return;
          const isIn      = log.direction === 'in' || log.text.includes('Kiruvchi');
          const isMissed  = log.text.includes('⛔')
            || /missed|no.?answer/i.test(log.text);
          allCalls.push({
            leadId:    String(lead.id),
            leadName:  lead.name,
            phone:     lead.phone,
            operator:  lead.owner,
            date:      log.date,
            note:      log.text,
            direction: isIn ? 'in' : 'out',
            status:    isMissed ? 'missed' : 'answered',
            recordUrl: log.record_url || null,
          });
        });
      });
      allCalls.sort((a, b) => new Date(b.date) - new Date(a.date));

      const filtered = allCalls.filter(c => {
        if (filterOp  !== 'all' && c.operator  !== filterOp)  return false;
        if (filterSt  !== 'all' && c.status    !== filterSt)  return false;
        if (filterDir !== 'all' && c.direction !== filterDir) return false;
        return true;
      });

      const totalAttempts = leads.reduce((s, l) => s + (l.actualCallAttempts || 0), 0);
      const answered = allCalls.filter(c => c.status === 'answered').length;
      const missed = allCalls.filter(c => c.status === 'missed').length;
      const activeLeadsCount = leads.filter(l => l.actualCallAttempts > 0).length;
      const operatorNames = [...new Set(leads.map(l => l.owner))];

      // Drill-down items for "Faol mijozlar" card
      const activeCallLeads = leads.filter(l => l.actualCallAttempts > 0).map(l => {
        const lastCallLog = [...l.chatLogs].reverse().find(lg => lg.text && (lg.text.includes('📞') || lg.text.includes('⛔')));
        return {
          leadId: String(l.id), leadName: l.name, phone: l.phone, operator: l.owner,
          date: lastCallLog?.date || l.chatLogs[0]?.date || '',
          note: `${l.actualCallAttempts} ta urinish · ${l.status}`,
          status: l.status === 'LOST' ? 'missed' : 'answered'
        };
      });

      const logCall = () => {
        if (!selLead) return alert("Mijozni tanlang!");
        const lead = leads.find(l => String(l.id) === selLead);
        if (!lead) return;
        const attempts = (lead.actualCallAttempts || 0) + 1;
        const isLost   = attempts >= globalCallLimit;
        const logText  = isLost
          ? `⛔ Qo'ng'iroq limiti tugadi (${globalCallLimit} urinish) — mijoz LOST ga o'tdi`
          : `📞 Chiquvchi qo'ng'iroq: ${lead.phone || '—'}${callNote ? ' — ' + callNote : ''}`;
        const updatedLead = {
          ...lead,
          actualCallAttempts: attempts,
          status:   isLost ? 'LOST' : lead.status,
          chatLogs: [...lead.chatLogs, {
            type: 'call', date: new Date().toISOString(),
            text: logText, direction: 'out',
          }],
        };
        setLeads(prev => prev.map(l => String(l.id) === selLead ? updatedLead : l));
        // API ga saqlash
        syncLeadToAPI(updatedLead);
        // Bildirishnoma
        if (isLost) {
          addNotif('call_limit', "📵 Qo'ng'iroq limiti tugadi",
            `${lead.name} — ${globalCallLimit} ta urinishdan keyin LOST`, lead.id);
        } else {
          addNotif('call_logged', "📞 Qo'ng'iroq qayd etildi",
            `${lead.name}${callNote ? ' — ' + callNote : ''}`, lead.id);
        }
        setSelLead(''); setCallNote(''); setShowAdd(false);
      };

      return (
        <div>
          <div className="mod-header">
            <div>
              <div className="mod-title">Call Center</div>
              <div className="mod-sub">Qo'ng'iroqlar jurnali va real-time statistika</div>
            </div>
            <button className="btn-primary" onClick={() => setShowAdd(!showAdd)}>
              <span className="material-symbols-outlined" style={{fontSize:'16px',lineHeight:1,flexShrink:0}}>add_call</span> Qo'ng'iroq qayd etish
            </button>
          </div>

          {showAdd && (
            <div className="card" style={{marginBottom:'16px', background:'rgba(1,167,80,0.04)', border:'1px solid rgba(1,167,80,0.25)'}}>
              <div style={{fontWeight:600, fontSize:'14px', marginBottom:'14px', display:'flex', alignItems:'center', gap:'8px'}}>
                <span className="material-symbols-outlined" style={{fontSize:'18px', color:'var(--primary)'}}>call</span>
                Yangi qo'ng'iroqni qayd etish
              </div>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr auto', gap:'10px', alignItems:'end'}}>
                <div>
                  <span className="label-sm">Mijoz</span>
                  <select className="input-base" style={{marginBottom:0}} value={selLead} onChange={e=>setSelLead(e.target.value)}>
                    <option value="">— Mijozni tanlang —</option>
                    {leads.filter(l=>!['LOST','WON'].includes(l.status)).map(l => (
                      <option key={l.id} value={String(l.id)}>{l.name} ({l.phone}) · {l.actualCallAttempts}/{globalCallLimit}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="label-sm">Izoh (ixtiyoriy)</span>
                  <input className="input-base" style={{marginBottom:0}} placeholder="Shartnoma haqida gaplashildi..." value={callNote} onChange={e=>setCallNote(e.target.value)} onKeyDown={e=>{ if(e.key==='Enter') logCall(); }} />
                </div>
                <div style={{display:'flex', gap:'8px', paddingBottom:'1px'}}>
                  <button className="btn-primary" onClick={logCall}>Qayd etish</button>
                  <button className="btn-outline" onClick={()=>setShowAdd(false)}>✕</button>
                </div>
              </div>
            </div>
          )}

          <div className="stat-mini-grid">
            {[
              {label:"Jami urinishlar", val:totalAttempts, color:'var(--text-main)',
                onClick: () => setDrillDown({ title:"Jami qo'ng'iroqlar ro'yxati", items: allCalls })},
              {label:"Javob berildi", val:answered, color:'#01a750',
                onClick: () => setDrillDown({ title:"Javob berilgan qo'ng'iroqlar", items: allCalls.filter(c => c.status === 'answered') })},
              {label:"O'tkazib yuborildi", val:missed, color:'#ef4444',
                onClick: () => setDrillDown({ title:"O'tkazib yuborilgan qo'ng'iroqlar", items: allCalls.filter(c => c.status === 'missed') })},
              {label:"Faol mijozlar", val:activeLeadsCount, color:'#3b82f6',
                onClick: () => setDrillDown({ title:"Qo'ng'iroq qilingan mijozlar", items: activeCallLeads })},
            ].map((m, i) => (
              <div key={i} className="stat-mini clickable" onClick={m.onClick} title="Ro'yxatni ko'rish uchun bosing">
                <div className="stat-mini-label">{m.label}</div>
                <div className="stat-mini-value" style={{color:m.color}}>{m.val}</div>
              </div>
            ))}
          </div>

          <div style={{display:'grid', gridTemplateColumns:'1fr 320px', gap:'14px', marginBottom:'14px'}}>
            <div className="card">
              <div style={{fontWeight:600, fontSize:'14px', marginBottom:'14px'}}>Operatorlar samaradorligi</div>
              {(() => {
                // V52: Navbatda (queue placeholder) — haqiqiy operator emas, alohida ko'rsatamiz
                const PLACEHOLDER_OWNERS = new Set(['Navbatda','navbatda','','—','-','unassigned','Unassigned']);
                const realOps        = operatorNames.filter(o => o && !PLACEHOLDER_OWNERS.has(o));
                const placeholderOps = operatorNames.filter(o => o && PLACEHOLDER_OWNERS.has(o));
                const sortedOps      = [...realOps, ...placeholderOps];
                return sortedOps.map(op => {
                  const isPlaceholder = PLACEHOLDER_OWNERS.has(op);
                  const opLeads = leads.filter(l => l.owner === op);
                  const opCalls = opLeads.reduce((s, l) => s + (l.actualCallAttempts||0), 0);
                  const opWon = opLeads.filter(l => l.status==='WON').length;
                  const opLost = opLeads.filter(l => l.status==='LOST').length;
                  const maxCalls = Math.max(1, ...operatorNames.map(o => leads.filter(l=>l.owner===o).reduce((s,l)=>s+(l.actualCallAttempts||0),0)));
                  const displayName = isPlaceholder ? '⏳ Tayinlanmagan (queue)' : op;
                  return (
                    <div key={op} style={{padding:'12px', background:isPlaceholder?'rgba(245,158,11,0.06)':'var(--bg-base)', borderRadius:'8px', border:`1px solid ${isPlaceholder?'rgba(245,158,11,0.25)':'var(--border-light)'}`, marginBottom:'8px'}}>
                      <div style={{display:'flex', alignItems:'center', gap:'10px', marginBottom:'8px'}}>
                        <div className="avatar" style={{width:'32px', height:'32px', fontSize:'12px', background:isPlaceholder?'rgba(245,158,11,0.18)':undefined}}>{isPlaceholder?'⏳':op[0].toUpperCase()}</div>
                        <div style={{flex:1}}>
                          <div style={{fontWeight:600, fontSize:'13px', color:isPlaceholder?'#f59e0b':undefined}}>{displayName}</div>
                          <div style={{fontSize:'11px', color:'var(--text-muted)'}}>{opLeads.length} ta mijoz</div>
                        </div>
                        <div style={{display:'flex', gap:'10px', fontSize:'12px'}}>
                          <span style={{color:'#01a750', fontWeight:700}}>{opWon} ✓</span>
                          <span style={{color:'#ef4444', fontWeight:700}}>{opLost} ✗</span>
                          <span style={{color:'var(--text-muted)'}}>{opCalls} 📞</span>
                        </div>
                      </div>
                      <div className="chart-bar-track" style={{height:'5px'}}>
                        <div className="chart-bar-fill" style={{width:(opCalls/maxCalls*100)+'%', background:isPlaceholder?'#f59e0b':'var(--primary-container)'}}></div>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            <div className="card" style={{display:'flex', flexDirection:'column', gap:'10px'}}>
              <div style={{fontWeight:600, fontSize:'14px'}}>VoIP Tizim</div>
              <div style={{flex:1, padding:'16px', background:'var(--bg-hover)', borderRadius:'10px',
                border:`1px solid ${voipConfigured ? 'rgba(1,167,80,0.35)' : 'rgba(239,68,68,0.25)'}`,
                display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:'10px', textAlign:'center'}}>
                <div style={{width:'56px', height:'56px', borderRadius:'50%',
                  background: voipConfigured ? 'rgba(1,167,80,0.1)' : 'rgba(239,68,68,0.08)',
                  border:`2px solid ${voipConfigured ? 'rgba(1,167,80,0.4)' : 'rgba(239,68,68,0.3)'}`,
                  display:'flex', alignItems:'center', justifyContent:'center'}}>
                  <span className="material-symbols-outlined" style={{fontSize:'26px', color: voipConfigured ? '#01a750' : '#ef4444'}}>
                    {voipConfigured ? 'call' : 'call_end'}
                  </span>
                </div>
                <div>
                  <div style={{fontSize:'13px', fontWeight:700, color: voipConfigured ? '#01a750' : '#ef4444'}}>
                    {voipConfigured ? 'Moizvonki Faol' : 'VoIP Ulangan emas'}
                  </div>
                  <div style={{fontSize:'11px', color:'var(--text-muted)', marginTop:'4px'}}>
                    {voipConfigured
                      ? "Kiruvchi / chiquvchi qo'ng'iroqlar faol"
                      : "Integratsiyalar bo'limidan sozlang"}
                  </div>
                </div>
                <code style={{fontSize:'10px', color:'var(--text-muted)', background:'var(--surface-variant)', padding:'4px 10px', borderRadius:'5px', display:'block', width:'100%'}}>POST /api/webhook/moizvonki</code>
              </div>
              <div style={{padding:'12px', background:'var(--bg-hover)', border:'1px solid var(--border-light)', borderRadius:'8px'}}>
                <div style={{fontSize:'10px', color:'var(--text-muted)', marginBottom:'8px', textTransform:'uppercase', fontWeight:700, letterSpacing:'0.06em'}}>Umumiy ko'rsatkichlar</div>
                {[
                  {label:"Jami qo'ng'iroqlar", val:allCalls.length},
                  {label:"Javob %", val: allCalls.length ? Math.round(answered/allCalls.length*100)+'%' : '0%'},
                  {label:"Konversiya", val: leads.length ? Math.round(leads.filter(l=>l.status==='WON').length/leads.length*100)+'%' : '0%'},
                ].map((s,i) => (
                  <div key={i} style={{display:'flex', justifyContent:'space-between', marginBottom:'5px'}}>
                    <span style={{fontSize:'12px', color:'var(--text-secondary)'}}>{s.label}</span>
                    <span style={{fontWeight:700, color:'var(--primary)'}}>{s.val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card" style={{padding:0, overflow:'hidden'}}>
            <div style={{padding:'14px 20px', borderBottom:'1px solid var(--outline-variant)', display:'flex', justifyContent:'space-between', alignItems:'center', gap:'12px', flexWrap:'wrap'}}>
              <span style={{fontWeight:600, fontSize:'14px'}}>Qo'ng'iroqlar jurnali ({filtered.length})</span>
              <div style={{display:'flex', gap:'8px', flexWrap:'wrap'}}>
                <GlassDropdown
                  value={filterOp}
                  onChange={setFilterOp}
                  minWidth={170}
                  options={[
                    { value:'all', icon:'headset_mic', label:'Barcha operator' },
                    ...operatorNames.map(o=>({ value:o, icon:'person', label:o }))
                  ]}
                />
                <GlassDropdown
                  value={filterDir}
                  onChange={setFilterDir}
                  minWidth={160}
                  options={[
                    { value:'all', icon:'sync_alt',    label:"Barcha yo'nalish" },
                    { value:'in',  icon:'call_received', label:'Kiruvchi',  color:'#3b82f6' },
                    { value:'out', icon:'call_made',     label:'Chiquvchi', color:'#22c55e' },
                  ]}
                />
                <GlassDropdown
                  value={filterSt}
                  onChange={setFilterSt}
                  minWidth={160}
                  options={[
                    { value:'all',       icon:'inbox',        label:'Barcha holat' },
                    { value:'answered',  icon:'call_end',     label:'Javob berildi', color:'#22c55e' },
                    { value:'missed',    icon:'call_missed',  label:"O'tkazildi",    color:'#ef4444' },
                  ]}
                />
              </div>
            </div>
            <div style={{maxHeight:'520px', overflowY:'auto'}}>
            <table>
              <thead style={{position:'sticky', top:0, zIndex:1}}><tr><th>Vaqt</th><th>Yo'nalish</th><th>Mijoz</th><th>Telefon</th><th>Operator</th><th>Holat</th><th>Izoh / Yozuv</th></tr></thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr><td colSpan="7" style={{textAlign:'center', padding:'40px', color:'var(--text-muted)'}}>
                    {allCalls.length === 0
                      ? "Hozircha qo'ng'iroqlar mavjud emas. Yuqoridagi tugma orqali qo'ng'iroq qayd eting."
                      : "Filtr bo'yicha natija topilmadi."}
                  </td></tr>
                )}
                {filtered.slice(0, 100).map((c, i) => (
                  <tr key={i}>
                    <td style={{fontSize:'11px', color:'var(--text-muted)', whiteSpace:'nowrap'}}>
                      {new Date(c.date).toLocaleString()}
                    </td>
                    <td>
                      <span style={{
                        display:'inline-flex', alignItems:'center', gap:'4px', whiteSpace:'nowrap',
                        padding:'2px 8px', borderRadius:'10px', fontSize:'10px', fontWeight:700,
                        background: c.direction==='in' ? 'rgba(59,130,246,0.12)' : 'rgba(90,223,129,0.1)',
                        color:      c.direction==='in' ? '#3b82f6' : 'var(--primary)',
                        border:`1px solid ${c.direction==='in' ? 'rgba(59,130,246,0.3)' : 'rgba(90,223,129,0.25)'}`,
                      }}>
                        <span className="material-symbols-outlined" style={{fontSize:'13px', lineHeight:1}}>
                          {c.direction==='in' ? 'call_received' : 'call_made'}
                        </span>
                        {c.direction==='in' ? 'Kiruvchi' : 'Chiquvchi'}
                      </span>
                    </td>
                    <td style={{fontWeight:600}}>{c.leadName}</td>
                    <td style={{color:'var(--text-muted)', fontSize:'12px'}}>{c.phone}</td>
                    <td>
                      <span style={{background:'var(--surface-variant)', padding:'2px 8px', borderRadius:'10px', fontSize:'11px'}}>
                        {c.operator}
                      </span>
                    </td>
                    <td>
                      <span style={{
                        padding:'3px 9px', borderRadius:'20px', fontSize:'10px', fontWeight:700, textTransform:'uppercase',
                        background: c.status==='answered' ? 'rgba(1,167,80,0.12)' : 'rgba(239,68,68,0.1)',
                        color:      c.status==='answered' ? '#01a750' : '#ef4444',
                        border:`1px solid ${c.status==='answered' ? 'rgba(1,167,80,0.3)' : 'rgba(239,68,68,0.3)'}`,
                      }}>
                        {c.status==='answered' ? 'Javob' : "O'tkazildi"}
                      </span>
                    </td>
                    <td style={{fontSize:'11px', color:'var(--text-muted)', maxWidth:'200px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>
                      {c.recordUrl
                        ? <a href={c.recordUrl} target="_blank" rel="noreferrer" style={{color:'var(--primary)', textDecoration:'none'}}>🎙 Yozuv tinglash</a>
                        : c.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            {filtered.length > 100 && (
              <div style={{padding:'10px 20px', borderTop:'1px solid var(--outline-variant)', fontSize:'11px', color:'var(--text-muted)', textAlign:'center'}}>
                {filtered.length} tadan oxirgi 100 ta ko'rsatilmoqda — kerakli qo'ng'iroqni topish uchun yuqoridagi filtrlardan foydalaning.
              </div>
            )}
          </div>

          {/* ===== DRILL-DOWN MODAL ===== */}
          {drillDown && (
            <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.72)',zIndex:200,display:'flex',alignItems:'center',justifyContent:'center',padding:'20px'}}
              onClick={() => setDrillDown(null)}>
              <div style={{background:'var(--bg-surface)',borderRadius:'14px',width:'740px',maxWidth:'95vw',maxHeight:'82vh',display:'flex',flexDirection:'column',boxShadow:'0 12px 48px rgba(0,0,0,0.55)'}}
                onClick={e => e.stopPropagation()}>

                {/* Header */}
                <div style={{padding:'18px 22px',borderBottom:'1px solid var(--outline-variant)',display:'flex',justifyContent:'space-between',alignItems:'center',flexShrink:0}}>
                  <div style={{fontWeight:700,fontSize:'15px'}}>{drillDown.title}</div>
                  <button onClick={() => setDrillDown(null)} style={{background:'none',border:'none',cursor:'pointer',color:'var(--text-muted)',fontSize:'22px',lineHeight:1,padding:'0 4px'}}>✕</button>
                </div>

                {/* Table */}
                <div style={{overflowY:'auto',flex:1}}>
                  <table style={{width:'100%',borderCollapse:'collapse'}}>
                    <thead>
                      <tr style={{background:'var(--bg-hover)',position:'sticky',top:0}}>
                        {['Vaqt','Mijoz','Telefon','Holat','Izoh'].map(h => (
                          <th key={h} style={{padding:'10px 16px',textAlign:'left',fontSize:'11px',color:'var(--text-muted)',fontWeight:700,textTransform:'uppercase',letterSpacing:'0.06em',whiteSpace:'nowrap'}}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {drillDown.items.length === 0 && (
                        <tr><td colSpan="5" style={{textAlign:'center',padding:'40px',color:'var(--text-muted)',fontSize:'13px'}}>Ma'lumot topilmadi</td></tr>
                      )}
                      {drillDown.items.map((c, i) => (
                        <tr key={i}
                          style={{borderBottom:'1px solid var(--outline-variant)',cursor:'pointer',transition:'background 0.1s'}}
                          onClick={() => { setSelectedLeadId(c.leadId); setDrillDown(null); }}
                          onMouseEnter={e => e.currentTarget.style.background='var(--bg-hover)'}
                          onMouseLeave={e => e.currentTarget.style.background=''}>
                          <td style={{padding:'10px 16px',fontSize:'11px',color:'var(--text-muted)',whiteSpace:'nowrap'}}>{c.date ? new Date(c.date).toLocaleString() : '—'}</td>
                          <td style={{padding:'10px 16px',fontWeight:600,fontSize:'13px',color:'var(--primary)'}}>{c.leadName}</td>
                          <td style={{padding:'10px 16px',fontSize:'12px',color:'var(--text-muted)'}}>{c.phone}</td>
                          <td style={{padding:'10px 16px'}}>
                            <span style={{padding:'2px 9px',borderRadius:'20px',fontSize:'10px',fontWeight:700,textTransform:'uppercase',
                              background:c.status==='answered'?'rgba(1,167,80,0.12)':'rgba(239,68,68,0.1)',
                              color:c.status==='answered'?'#01a750':'#ef4444',
                              border:`1px solid ${c.status==='answered'?'rgba(1,167,80,0.3)':'rgba(239,68,68,0.3)'}`}}>
                              {c.status==='answered' ? 'Javob' : "O'tkazildi"}
                            </span>
                          </td>
                          <td style={{padding:'10px 16px',fontSize:'11px',color:'var(--text-muted)',maxWidth:'180px',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{c.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Footer */}
                <div style={{padding:'11px 22px',borderTop:'1px solid var(--outline-variant)',fontSize:'12px',color:'var(--text-muted)',display:'flex',justifyContent:'space-between',alignItems:'center',flexShrink:0}}>
                  <span>Jami: <b style={{color:'var(--text-main)'}}>{drillDown.items.length}</b> ta yozuv</span>
                  <span style={{display:'flex',alignItems:'center',gap:'5px'}}>
                    <span className="material-symbols-outlined" style={{fontSize:'13px'}}>touch_app</span>
                    Mijoz ustiga bosing — kartasini ochadi
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      );
    };

    // ===== VAZIFALAR (kunlik topshiriqlar) MODULI =====
    // Lidlardan mustaqil, xodimlarning kunlik ish vazifalarini yaratish/kuzatish
    // uchun (hisobot topshirish, uchrashuv, qo'ng'iroq rejasi va h.k.). CEO/WATCHER
    // barcha xodimlarning vazifalarini ko'radi, MANAGER faqat o'zinikini.
    const TasksModule = ({ getAuthHeaders, authUser, leads, setSelectedLeadId }) => {
      const role = authUser?.role;
      const isBoss = role === 'CEO' || role === 'WATCHER';
      const [tasks,        setTasks]        = useState([]);
      const [companyUsers, setCompanyUsers] = useState([]);
      const [filterAssignee, setFilterAssignee] = useState('');
      const [filterStatus,   setFilterStatus]   = useState('open'); // open|done|''(hammasi)
      const [loading, setLoading] = useState(false);
      const [msg, setMsg] = useState('');
      const [modal, setModal] = useState(null); // null | {} (yangi) | {...task} (tahrirlash)
      const flash = (m) => { setMsg(m); setTimeout(()=>setMsg(''), 4000); };

      const H = () => getAuthHeaders();

      const loadTasks = () => {
        setLoading(true);
        const params = new URLSearchParams();
        if (isBoss && filterAssignee) params.set('assignee', filterAssignee);
        if (filterStatus) params.set('status', filterStatus);
        fetch('/api/tasks?' + params.toString(), { headers: H() })
          .then(r => r.json())
          .then(d => setTasks(Array.isArray(d.tasks) ? d.tasks : []))
          .catch(() => setTasks([]))
          .finally(() => setLoading(false));
      };

      useEffect(() => { loadTasks(); }, [filterAssignee, filterStatus]);

      useEffect(() => {
        if (!isBoss) return;
        fetch('/api/company/users', { headers: H() })
          .then(r => r.ok ? r.json() : null)
          .then(d => { if (Array.isArray(d)) setCompanyUsers(d); })
          .catch(() => {});
      }, []);

      const inputStyle ={ width:'100%', padding:'9px 12px', borderRadius:'8px', border:'1px solid var(--outline-variant)', background:'var(--bg-base)', color:'var(--text-main)', fontSize:'13px', boxSizing:'border-box' };

      const saveTask = async (e) => {
        e.preventDefault();
        const isEdit = !!modal.id;
        const body = {
          title: modal.title, description: modal.description || null,
          assignee: modal.assignee, dueDate: modal.due_date || modal.dueDate || null,
        };
        const url = isEdit ? `/api/tasks/${modal.id}` : '/api/tasks';
        const r = await fetch(url, { method: isEdit ? 'PUT' : 'POST', headers: H(), body: JSON.stringify(body) });
        const d = await r.json();
        if (d.success) { flash('✅ Saqlandi'); setModal(null); loadTasks(); }
        else flash('❌ ' + (d.error || 'Xato'));
      };

      const toggleDone = async (t) => {
        const newStatus = t.status === 'done' ? 'open' : 'done';
        const r = await fetch(`/api/tasks/${t.id}`, { method: 'PUT', headers: H(), body: JSON.stringify({ status: newStatus }) });
        const d = await r.json();
        if (d.success) loadTasks(); else flash('❌ ' + (d.error || 'Xato'));
      };

      const removeTask = async (t) => {
        if (!window.confirm(`"${t.title}" vazifasini o'chirasizmi?`)) return;
        const r = await fetch(`/api/tasks/${t.id}`, { method: 'DELETE', headers: H() });
        const d = await r.json();
        if (d.success) { flash('🗑️ O\'chirildi'); loadTasks(); }
        else flash('❌ ' + (d.error || 'Xato'));
      };

      const isOverdue = (t) => t.status === 'open' && t.due_date && new Date(t.due_date) < new Date();

      // V63: lidga bevosita biriktirilgan "eski" vazifalar (crm_lead.taskdescription/
      // deadline) — bu alohida, mustaqil crm_tasks jadvaliga tegishli emas, lekin
      // xodim uchun ular ham "mening vazifam" hisoblanadi. Shu jadvaldagi vazifalar
      // bilan bir qatorda ko'rsatmasak, xodim/CEO "mavjud vazifalar ko'rsatilmayapti"
      // deb o'ylashi tabiiy — chunki ular aynan shu turdagi vazifalarni ko'proq ishlatgan.
      // Bu yozuvlar faqat "ochiq" holatda bo'lishi mumkin (bajarilgach deadline
      // tozalanadi), shuning uchun faqat 'done' filtri tanlanmaganda ko'rsatamiz.
      const leadTasks = (filterStatus === 'done') ? [] : (leads || [])
        .filter(l => l.deadline)
        .filter(l => {
          const resp = l.taskAssignee || l.owner;
          if (isBoss) return !filterAssignee || resp === filterAssignee;
          return resp === authUser?.username;
        })
        .map(l => ({
          id: 'lead_' + l.id,
          title: l.taskDescription || 'Vazifa',
          description: null,
          assignee: l.taskAssignee || l.owner,
          due_date: l.deadline,
          status: 'open',
          lead_id: l.id,
          lead_name: l.name,
          isLeadTask: true,
        }));

      const combinedTasks = [...leadTasks, ...tasks].sort((a, b) => {
        const aOpen = a.status !== 'done', bOpen = b.status !== 'done';
        if (aOpen !== bOpen) return aOpen ? -1 : 1;
        const ad = a.due_date ? new Date(a.due_date).getTime() : Infinity;
        const bd = b.due_date ? new Date(b.due_date).getTime() : Infinity;
        return ad - bd;
      });

      // ── amoCRM uslubidagi ustunlar ─────────────────────────────────────────
      // Vazifa belgilanmagan → Belgilangan → Vaqti yaqinlashmoqda → Muddati o'tgan
      const NEAR_MS = 24 * 60 * 60 * 1000;
      const nowMs   = Date.now();
      const bucketOf = (t) => {
        if (!t.due_date) return 'planned';
        const d = new Date(t.due_date).getTime();
        if (d < nowMs) return 'overdue';
        return (d - nowMs <= NEAR_MS) ? 'soon' : 'planned';
      };

      const openTasks = combinedTasks.filter(t => t.status !== 'done');
      const doneTasks = combinedTasks.filter(t => t.status === 'done');
      const leadIdsWithTask = new Set(openTasks.filter(t => t.lead_id).map(t => String(t.lead_id)));

      // Yopilmagan, lekin hech qanday vazifa biriktirilmagan lidlar (amoCRM "Без задачи")
      const noTaskLeads = (leads || [])
        .filter(l => l.status !== 'WON' && l.status !== 'LOST')
        .filter(l => !l.deadline && !leadIdsWithTask.has(String(l.id)))
        .filter(l => isBoss ? (!filterAssignee || l.owner === filterAssignee) : l.owner === authUser?.username)
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

      // Ustun urg'u ranglari mavzu tokenlaridan olinadi (xom hex emas) — shunda
      // ikkala mavzuda ham brend yashiliga qarshi ishlamaydi. Har bir ustunda
      // bitta to'yingan rang: yupqa yuqori chiziq, ikonka va sanoq.
      const NEUTRAL_TINT = 'rgba(135,148,134,0.06)';
      const columns = [];
      if (filterStatus !== 'done') {
        columns.push({ key:'notask',  title:'Vazifa belgilanmagan', icon:'person_alert',        accent:'var(--text-muted)', tint:NEUTRAL_TINT,             items:noTaskLeads, isLeadCol:true });
        columns.push({ key:'planned', title:'Belgilangan',          icon:'event_upcoming',      accent:'var(--primary)',    tint:'rgba(90,223,129,0.055)', items:openTasks.filter(t => bucketOf(t) === 'planned') });
        columns.push({ key:'soon',    title:'Vaqti yaqinlashmoqda', icon:'hourglass_top',       accent:'var(--warning)',    tint:'rgba(245,158,11,0.06)',  items:openTasks.filter(t => bucketOf(t) === 'soon') });
        columns.push({ key:'overdue', title:"Muddati o'tgan",       icon:'running_with_errors', accent:'var(--danger)',     tint:'rgba(255,120,105,0.06)', items:openTasks.filter(t => bucketOf(t) === 'overdue') });
      }
      if (filterStatus !== 'open') {
        columns.push({ key:'done', title:'Bajarilgan', icon:'task_alt', accent:'var(--text-muted)', tint:NEUTRAL_TINT, items:doneTasks });
      }

      const colCardStyle = { background:'var(--bg-surface)', border:'1px solid var(--outline-variant)', borderRadius:'10px', padding:'11px 12px', marginBottom:'8px' };

      const renderLeadCard = (l) => (
        <div key={'nl_' + l.id} onClick={()=>setSelectedLeadId && setSelectedLeadId(l.id)}
          style={{...colCardStyle, cursor: setSelectedLeadId ? 'pointer' : 'default'}}>
          <div style={{fontWeight:600, fontSize:13}}>{l.name || 'Nomsiz lid'}</div>
          <div style={{display:'flex', gap:'10px', marginTop:'6px', fontSize:11, color:'var(--text-muted)', flexWrap:'wrap'}}>
            {l.phone && <span><span className="material-symbols-outlined" style={{fontSize:12,verticalAlign:'middle'}}>call</span> {l.phone}</span>}
            {isBoss && l.owner && <span><span className="material-symbols-outlined" style={{fontSize:12,verticalAlign:'middle'}}>person</span> {l.owner}</span>}
          </div>
          <div style={{marginTop:'8px', fontSize:11, fontWeight:600, color:'var(--primary)'}}>
            <span className="material-symbols-outlined" style={{fontSize:13,verticalAlign:'middle'}}>add_task</span> Vazifa belgilash
          </div>
        </div>
      );

      const renderTaskCard = (t) => (
        <div key={t.id} style={{...colCardStyle, display:'flex', alignItems:'flex-start', gap:'10px'}}>
          {t.isLeadTask ? (
            <span title="Lidga biriktirilgan vazifa — lid ichidan yakunlanadi"
              onClick={()=>setSelectedLeadId && setSelectedLeadId(t.lead_id)}
              style={{marginTop:'2px', cursor: setSelectedLeadId ? 'pointer':'default', color:'var(--text-muted)'}}>
              <span className="material-symbols-outlined" style={{fontSize:17}}>link</span>
            </span>
          ) : (
            <input type="checkbox" checked={t.status === 'done'} onChange={()=>toggleDone(t)} style={{marginTop:'3px', width:'15px', height:'15px', cursor:'pointer', flexShrink:0, accentColor:'var(--primary)'}} />
          )}
          <div style={{flex:1, minWidth:0}}>
            <div style={{fontWeight:600, fontSize:13, textDecoration: t.status==='done' ? 'line-through' : 'none', color: t.status==='done' ? 'var(--text-muted)' : 'var(--text-main)'}}>
              {t.title}
            </div>
            {t.description && <div style={{fontSize:11.5, color:'var(--text-muted)', marginTop:'4px'}}>{t.description}</div>}
            <div style={{display:'flex', gap:'10px', marginTop:'6px', fontSize:11, color:'var(--text-muted)', flexWrap:'wrap'}}>
              {t.isLeadTask && (
                <span style={{fontSize:9.5, fontWeight:700, letterSpacing:'0.05em', color:'var(--text-muted)',
                  background:'var(--surface-variant)', padding:'1px 6px', borderRadius:'4px'}}>LID VAZIFASI</span>
              )}
              {isBoss && <span><span className="material-symbols-outlined" style={{fontSize:12,verticalAlign:'middle'}}>person</span> {t.assignee}</span>}
              {t.due_date && (
                <span style={{color: isOverdue(t) ? 'var(--danger)' : 'var(--text-muted)'}}>
                  <span className="material-symbols-outlined" style={{fontSize:12,verticalAlign:'middle'}}>schedule</span> {new Date(t.due_date).toLocaleString('uz-UZ')}
                </span>
              )}
              {t.lead_name && (
                <span onClick={()=>setSelectedLeadId && setSelectedLeadId(t.lead_id)} style={{cursor: setSelectedLeadId ? 'pointer':'default', color:'var(--text-secondary)'}}>
                  <span className="material-symbols-outlined" style={{fontSize:12,verticalAlign:'middle'}}>person_search</span> {t.lead_name}
                </span>
              )}
            </div>
          </div>
          {!t.isLeadTask && (
            <div style={{display:'flex', flexDirection:'column', gap:'2px'}}>
              <button title="Tahrirlash" onClick={()=>setModal({ ...t, dueDate: t.due_date ? new Date(t.due_date).toISOString().slice(0,16) : '' })}
                style={{background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:0}}>
                <span className="material-symbols-outlined" style={{fontSize:15}}>edit</span>
              </button>
              <button title="O'chirish" onClick={()=>removeTask(t)}
                style={{background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', padding:0}}>
                <span className="material-symbols-outlined" style={{fontSize:15}}>delete</span>
              </button>
            </div>
          )}
        </div>
      );

      return (
        <div style={{padding:'24px'}}>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'6px'}}>
            <div>
              <h2 style={{fontSize:'20px', fontWeight:700, marginBottom:'4px'}}>Vazifalar</h2>
              <p style={{color:'var(--text-muted)', fontSize:'13px'}}>
                {isBoss ? 'Xodimlarning kunlik vazifalari va bajarilishi' : 'Mening kunlik vazifalarim'}
              </p>
            </div>
            <button className="btn-primary" onClick={() => setModal({ assignee: isBoss ? '' : (authUser?.username || '') })}>
              <span className="material-symbols-outlined" style={{fontSize:'16px', verticalAlign:'middle', marginRight:'4px'}}>add</span>
              Yangi vazifa
            </button>
          </div>

          {msg && (
            <div style={{padding:'10px 16px', borderRadius:'8px', margin:'14px 0', fontSize:'13px',
              background: msg.startsWith('✅') || msg.startsWith('🗑️') ? 'rgba(90,223,129,0.1)' : 'rgba(255,80,80,0.1)',
              color: msg.startsWith('✅') || msg.startsWith('🗑️') ? 'var(--success)' : 'var(--danger)',
            }}>{msg}</div>
          )}

          {/* Filtrlar */}
          <div style={{display:'flex', gap:'10px', margin:'16px 0'}}>
            {isBoss && (
              <select style={{...inputStyle, width:'auto'}} value={filterAssignee} onChange={e=>setFilterAssignee(e.target.value)}>
                <option value="">Barcha xodimlar</option>
                {companyUsers.map(u => <option key={u.id || u.username} value={u.username}>{u.full_name || u.username}</option>)}
              </select>
            )}
            <select style={{...inputStyle, width:'auto'}} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}>
              <option value="open">Faol</option>
              <option value="done">Bajarilgan</option>
              <option value="">Barchasi</option>
            </select>
          </div>

          {/* Ustunlar taxtasi */}
          {loading ? (
            <div style={{color:'var(--text-muted)', fontSize:'13px'}}>Yuklanmoqda...</div>
          ) : (
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(245px, 1fr))', gap:'14px', alignItems:'start'}}>
              {columns.map(col => (
                <div key={col.key}>
                  <div style={{display:'flex', alignItems:'center', gap:'8px', padding:'9px 12px',
                    background:col.tint, border:'1px solid var(--outline-variant)', borderBottom:'none',
                    borderTop:`2px solid ${col.accent}`, borderRadius:'10px 10px 0 0'}}>
                    <span className="material-symbols-outlined" style={{fontSize:16, color:col.accent}}>{col.icon}</span>
                    <span style={{fontWeight:600, fontSize:'12.5px', color:'var(--text-secondary)'}}>{col.title}</span>
                    <span style={{marginLeft:'auto', fontSize:11, fontWeight:700, color:col.accent,
                      background:'var(--bg-surface)', padding:'1px 8px', borderRadius:'20px'}}>{col.items.length}</span>
                  </div>
                  <div style={{maxHeight:'calc(100vh - 290px)', overflowY:'auto', padding:'10px',
                    background:'var(--bg-base)', border:'1px solid var(--outline-variant)', borderTop:'none', borderRadius:'0 0 10px 10px'}}>
                    {col.items.length === 0
                      ? <div style={{color:'var(--text-muted)', fontSize:12, textAlign:'center', padding:'18px 0'}}>Bo'sh</div>
                      : col.items.map(it => col.isLeadCol ? renderLeadCard(it) : renderTaskCard(it))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Yangi/Tahrirlash modal */}
          {modal && (
            <div className="login-overlay" onClick={e=>{if(e.target===e.currentTarget) setModal(null);}}>
              <div className="login-box" style={{width:'420px'}}>
                <h2 style={{marginBottom:'16px', fontSize:'18px', fontWeight:700}}>{modal.id ? 'Vazifani tahrirlash' : 'Yangi vazifa'}</h2>
                <form onSubmit={saveTask} style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                  <div>
                    <span className="label-sm">Sarlavha *</span>
                    <input className="input-base" required autoFocus value={modal.title || ''} onChange={e=>setModal({...modal, title: e.target.value})} placeholder="Masalan: Kunlik hisobotni topshirish" />
                  </div>
                  <div>
                    <span className="label-sm">Tavsif</span>
                    <textarea className="input-base" rows={3} value={modal.description || ''} onChange={e=>setModal({...modal, description: e.target.value})} placeholder="Qo'shimcha izoh (ixtiyoriy)" />
                  </div>
                  {isBoss && (
                    <div>
                      <span className="label-sm">Xodim *</span>
                      <select className="input-base" required value={modal.assignee || ''} onChange={e=>setModal({...modal, assignee: e.target.value})}>
                        <option value="" disabled>Tanlang...</option>
                        {companyUsers.map(u => <option key={u.id || u.username} value={u.username}>{u.full_name || u.username}</option>)}
                      </select>
                    </div>
                  )}
                  <div>
                    <span className="label-sm">Muddat</span>
                    <input className="input-base" type="datetime-local" value={modal.dueDate || ''} onChange={e=>setModal({...modal, dueDate: e.target.value})} />
                  </div>
                  <div style={{display:'flex', gap:'10px', marginTop:'8px'}}>
                    <button type="submit" className="btn-primary" style={{flex:1}}>Saqlash</button>
                    <button type="button" className="btn-outline" onClick={()=>setModal(null)}>Bekor</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      );
    };

    // ===== V66: XODIM KO'RSATKICHLARI — ODDIY CHIZIQLI DIAGRAMMA =====
    // Jadval pastida har bir xodim uchun 5 ta ko'rsatkich bo'yicha oddiy
    // gorizontal chiziqli (bar) diagramma — kuchli/zaif tomonlarni ko'rsatadi.
    const PERF_METRICS = [
      { key:'convRate',      label:'YAKUN' },
      { key:'ansRate',       label:'ALOQA' },
      { key:'activityScore', label:'FAOLLIK' },
      { key:'taskRate',      label:'INTIZOM', fallback:0 },
      { key:'reliability',   label:'BARQAROR' },
    ];

    const perfScoreColor = (s) => s>=70 ? '#01a750' : s>=40 ? '#f59e0b' : '#ef4444';

    const EmployeeBarChart = ({ r, isTop }) => {
      const color = perfScoreColor(r.score);
      return (
        <div style={{background:'var(--bg-surface)', border:'1px solid var(--outline-variant)', borderRadius:'12px', padding:'14px 16px'}}>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'10px'}}>
            <div style={{fontWeight:700, fontSize:13}}>
              {isTop && <span title="Yetakchi" style={{marginRight:'4px'}}>🏆</span>}
              {r.fullName}
            </div>
            <div style={{fontWeight:800, fontSize:15, color}}>{r.score}</div>
          </div>
          <div style={{display:'flex', flexDirection:'column', gap:'7px'}}>
            {PERF_METRICS.map(m => {
              const v = r[m.key] ?? m.fallback ?? 0;
              return (
                <div key={m.key} style={{display:'flex', alignItems:'center', gap:'8px'}}>
                  <div style={{width:'62px', fontSize:10.5, color:'var(--text-muted)', fontWeight:600}}>{m.label}</div>
                  <div style={{flex:1, background:'var(--outline-variant)', borderRadius:'5px', height:'8px', overflow:'hidden'}}>
                    <div style={{width:`${Math.max(2,v)}%`, height:'100%', background:perfScoreColor(v), borderRadius:'5px'}} />
                  </div>
                  <div style={{width:'26px', textAlign:'right', fontSize:10.5, fontWeight:700}}>{v}</div>
                </div>
              );
            })}
          </div>
        </div>
      );
    };

    // ===== V62: YAGONA SAMARADORLIK PANELI (Phase 4) =====
    // Lidlar KPI (1-bosqich) + qo'ng'iroq statistikasi (1-bosqich) + kunlik
    // vazifalar bajarilishi (2-bosqich) — barchasi bitta jadvalda, davr bo'yicha
    // filtrlanadigan va umumiy ball bo'yicha saralanadigan holda. CEO/WATCHER uchun.
    const PerformanceModule = ({ leads, getAuthHeaders, authUser, setSelectedLeadId }) => {
      const [companyUsers, setCompanyUsers] = useState([]);
      const [taskStats,    setTaskStats]    = useState([]);
      const [period,       setPeriod]       = useState('month'); // today|week|month|all
      const [sortKey,      setSortKey]      = useState('score');
      const [loading,      setLoading]      = useState(false);

      const H = () => getAuthHeaders();

      const periodStart = () => {
        const now = new Date();
        if (period === 'today') { const d = new Date(now); d.setHours(0,0,0,0); return d; }
        if (period === 'week')  { const d = new Date(now); d.setDate(d.getDate()-7); return d; }
        if (period === 'month') { const d = new Date(now); d.setDate(d.getDate()-30); return d; }
        return null; // all
      };

      useEffect(() => {
        fetch('/api/company/users', { headers: H() })
          .then(r => r.ok ? r.json() : null)
          .then(d => { if (Array.isArray(d)) setCompanyUsers(d); })
          .catch(() => {});
      }, []);

      useEffect(() => {
        setLoading(true);
        const params = new URLSearchParams();
        const from = periodStart();
        if (from) params.set('from', from.toISOString());
        fetch('/api/tasks/stats?' + params.toString(), { headers: H() })
          .then(r => r.json())
          .then(d => setTaskStats(Array.isArray(d.stats) ? d.stats : []))
          .catch(() => setTaskStats([]))
          .finally(() => setLoading(false));
      }, [period]);

      const from = periodStart();
      const inPeriod = (dateStr) => !from || !dateStr || new Date(dateStr) >= from;

      const employees = companyUsers.filter(u => u.role !== 'CEO' && u.role !== 'WATCHER' && u.role !== 'SUPERADMIN');

      const rows = employees.map(u => {
        const uLeads = leads.filter(l => l.owner === u.username && inPeriod(l.createdAt));
        const won  = uLeads.filter(l => l.status === 'WON').length;
        const lost = uLeads.filter(l => l.status === 'LOST').length;
        const convRate = uLeads.length ? Math.round(won / uLeads.length * 100) : 0;

        const calls = [];
        leads.filter(l => l.owner === u.username).forEach(lead => {
          (lead.chatLogs || []).forEach(log => {
            if (!log.text || !inPeriod(log.date)) return;
            const isCallEntry = log.type === 'call' || log.text.includes('📞') || log.text.includes('⛔');
            if (!isCallEntry) return;
            const isMissed = log.text.includes('⛔') || /missed|no.?answer/i.test(log.text);
            calls.push({ missed: isMissed, duration: Number(log.duration) || 0 });
          });
        });
        const callsTotal = calls.length;
        const answered   = calls.filter(c => !c.missed).length;
        const ansRate    = callsTotal ? Math.round(answered / callsTotal * 100) : 0;
        const withDur    = calls.filter(c => c.duration > 0);
        const avgDurSec  = withDur.length ? Math.round(withDur.reduce((s,c)=>s+c.duration,0) / withDur.length) : 0;
        const avgDurStr  = avgDurSec ? `${Math.floor(avgDurSec/60)}:${String(avgDurSec%60).padStart(2,'0')}` : '—';

        const ts = taskStats.find(s => s.assignee === u.username) || {};
        const tTotal   = parseInt(ts.total)   || 0;
        const tDone    = parseInt(ts.done)    || 0;
        const tOverdue = parseInt(ts.overdue) || 0;
        const taskRate = tTotal ? Math.round(tDone / tTotal * 100) : null;

        const overdueLeads = uLeads.filter(l => determineSLAType(l.deadline) === 'danger').length;

        // Umumiy ball: konversiya (30%) + javob % (30%) + vazifa bajarilishi (40%, ma'lumot bo'lmasa e'tiborga olinmaydi)
        const parts = [ [convRate,0.3], [ansRate,0.3] ];
        if (taskRate !== null) parts.push([taskRate, 0.4]);
        const wSum = parts.reduce((s,[,w])=>s+w, 0);
        const score = wSum ? Math.round(parts.reduce((s,[v,w])=>s+v*w,0) / wSum) : 0;

        return {
          username: u.username, fullName: u.full_name || u.username,
          leadsTotal: uLeads.length, won, lost, convRate,
          callsTotal, ansRate, avgDurStr, overdueLeads,
          tTotal, tDone, tOverdue, taskRate,
          score,
        };
      });

      // Radar diagramma uchun jamoaviy nisbiy ko'rsatkichlar (0-100 ga normallashtirilgan)
      const maxCalls = Math.max(1, ...rows.map(r => r.callsTotal));
      const enriched = rows.map(r => ({
        ...r,
        activityScore: Math.round((r.callsTotal / maxCalls) * 100),
        reliability:   Math.max(0, 100 - Math.min(100, (r.tOverdue + r.overdueLeads) * 15)),
      }));

      const sorted = [...enriched].sort((a,b) => (b[sortKey] ?? -1) - (a[sortKey] ?? -1));

      const scoreColor = (s) => s>=70 ? '#01a750' : s>=40 ? '#f59e0b' : '#ef4444';
      const th = { textAlign:'left', padding:'8px 10px', fontSize:11, color:'var(--text-muted)', fontWeight:600, cursor:'pointer', whiteSpace:'nowrap' };
      const td = { padding:'9px 10px', fontSize:12.5, borderTop:'1px solid var(--outline-variant)' };

      return (
        <div style={{padding:'24px'}}>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'12px', marginBottom:'6px'}}>
            <div>
              <h2 style={{fontSize:'20px', fontWeight:700, marginBottom:'4px'}}>Xodimlar samaradorligi</h2>
              <p style={{color:'var(--text-muted)', fontSize:'13px'}}>Lidlar, qo'ng'iroqlar va kunlik vazifalar — bitta panelda</p>
            </div>
            <div style={{display:'flex', gap:'10px', flexWrap:'wrap'}}>
              <div style={{display:'flex', gap:'6px', background:'var(--bg-surface)', padding:'5px', borderRadius:'10px', border:'1px solid var(--outline-variant)', height:'fit-content'}}>
                {[['today','Bugun'],['week','Hafta'],['month','Oy'],['all','Barchasi']].map(([v,label]) => (
                  <button key={v} onClick={()=>setPeriod(v)} style={{
                    padding:'6px 12px', borderRadius:'7px', border:'none', cursor:'pointer', fontSize:12, fontWeight:600,
                    background: period===v ? 'var(--primary)' : 'transparent',
                    color: period===v ? '#fff' : 'var(--text-muted)',
                  }}>{label}</button>
                ))}
              </div>
            </div>
          </div>

          {loading && <div style={{fontSize:12, color:'var(--text-muted)', margin:'10px 0'}}>Yuklanmoqda...</div>}

          <div style={{overflowX:'auto', marginTop:'16px', background:'var(--bg-surface)', border:'1px solid var(--outline-variant)', borderRadius:'12px'}}>
            <table style={{width:'100%', borderCollapse:'collapse'}}>
              <thead>
                <tr>
                  <th style={th}>Xodim</th>
                  <th style={th} onClick={()=>setSortKey('leadsTotal')}>Lidlar</th>
                  <th style={th} onClick={()=>setSortKey('convRate')}>Konversiya %</th>
                  <th style={th} onClick={()=>setSortKey('callsTotal')}>Qo'ng'iroq</th>
                  <th style={th} onClick={()=>setSortKey('ansRate')}>Javob %</th>
                  <th style={th}>O'rt. vaqt</th>
                  <th style={th} onClick={()=>setSortKey('taskRate')}>Vazifa bajarildi</th>
                  <th style={th} onClick={()=>setSortKey('tOverdue')}>Kechikkan vazifa</th>
                  <th style={th} onClick={()=>setSortKey('overdueLeads')}>Kechikkan lid</th>
                  <th style={th} onClick={()=>setSortKey('score')}>Umumiy ball</th>
                </tr>
              </thead>
              <tbody>
                {sorted.length === 0 && (
                  <tr><td colSpan={10} style={{...td, textAlign:'center', color:'var(--text-muted)'}}>Xodimlar topilmadi</td></tr>
                )}
                {sorted.map((r, i) => (
                  <tr key={r.username}>
                    <td style={{...td, fontWeight:600}}>
                      {i===0 && r.score>0 && <span title="Yetakchi" style={{marginRight:'4px'}}>🏆</span>}
                      {r.fullName}
                    </td>
                    <td style={td}>{r.leadsTotal} <span style={{color:'var(--text-muted)', fontSize:11}}>({r.won}W/{r.lost}L)</span></td>
                    <td style={td}>{r.convRate}%</td>
                    <td style={td}>{r.callsTotal}</td>
                    <td style={td}>{r.ansRate}%</td>
                    <td style={td}>{r.avgDurStr}</td>
                    <td style={td}>{r.taskRate === null ? '—' : `${r.taskRate}% (${r.tDone}/${r.tTotal})`}</td>
                    <td style={{...td, color: r.tOverdue>0 ? '#ef4444' : 'inherit'}}>{r.tOverdue}</td>
                    <td style={{...td, color: r.overdueLeads>0 ? '#ef4444' : 'inherit'}}>{r.overdueLeads}</td>
                    <td style={td}>
                      <span style={{fontWeight:700, color:scoreColor(r.score), background:`${scoreColor(r.score)}1a`, padding:'3px 9px', borderRadius:'999px'}}>{r.score}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {sorted.length > 0 && (
            <>
              <h3 style={{fontSize:'15px', fontWeight:700, marginTop:'26px', marginBottom:'12px'}}>📊 Ko'rsatkichlar diagrammasi</h3>
              <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(260px, 1fr))', gap:'14px'}}>
                {sorted.map((r, i) => (
                  <EmployeeBarChart key={r.username} r={r} isTop={i===0 && r.score>0} />
                ))}
              </div>
            </>
          )}

          <p style={{fontSize:11, color:'var(--text-muted)', marginTop:'14px'}}>
            Umumiy ball = konversiya (30%) + qo'ng'iroqqa javob % (30%) + vazifa bajarilishi (40%, agar davr uchun vazifa bo'lmasa e'tiborga olinmaydi). Diagrammadagi ko'rsatkichlar: YAKUN (konversiya), ALOQA (qo'ng'iroqqa javob %), FAOLLIK (qo'ng'iroqlar hajmi, jamoadagi eng faolga nisbatan), INTIZOM (vazifa bajarilishi), BARQAROR (kechikishlar qanchalik kam).
          </p>
        </div>
      );
    };

    // ===== V54: ACTIVITY LOG PANEL — Hisobotlar > Harakatlar Jurnali =====
    // Hodimlar bo'yicha filtr, bo'limlarga ajratish (bosqich/komment/vazifa/tahrir/qo'ng'iroq/boshqalar)
    // Bosqich tab'ida qo'shimcha "qaysi bosqichdan qaysi bosqichga" filtri + son
    // V60: Doimiy audit jurnal (crm_audit_log) dan ham o'qiymiz — o'chirilgan lidlar ham ko'rinadi
    const ActivityLogPanel = ({ leads, columnsMap, companyUsers, setSelectedLeadId }) => {
      const [tab,         setTab]         = useState('all');     // all|stage|comment|task|edit|call|delete|other
      const [empFilter,   setEmpFilter]   = useState('all');     // username yoki 'all'
      const [fromFilter,  setFromFilter]  = useState('all');     // stage id (faqat stage tab)
      const [toFilter,    setToFilter]    = useState('all');     // stage id (faqat stage tab)
      const [showAll,     setShowAll]     = useState(false);     // 200 vs hammasi

      // V60: Doimiy audit (lid o'chsa ham qoladigan) yozuvlarni yuklash
      const [auditEntries, setAuditEntries] = useState([]);
      useEffect(() => {
        let cancelled = false;
        (async () => {
          try {
            const r = await fetch('/api/audit-log/recent?limit=500', { headers: authH() });
            if (!r.ok) return;
            const d = await r.json();
            if (!cancelled) setAuditEntries(Array.isArray(d.items) ? d.items : []);
          } catch { /* ignore — chatlogs faqat ko'rinadi */ }
        })();
        return () => { cancelled = true; };
      }, []);

      // 1) Barcha logni yig'amiz va kategoriya belgilaymiz
      const allColsFlat = Object.values(columnsMap || {}).flat();
      const stageTitleById = (id) => allColsFlat.find(c => c.id === id)?.title || String(id || '—');

      // Bosqich nomi → ID reverse lookup (legacy yozuvlarni qayta tiklash uchun)
      const titleToColId = new Map();
      allColsFlat.forEach(c => {
        if (c && c.title != null) titleToColId.set(String(c.title).trim().toLowerCase(), c.id);
      });
      const findColIdByTitle = (title) => {
        if (!title) return undefined;
        return titleToColId.get(String(title).trim().toLowerCase());
      };

      const all = [];
      (leads || []).forEach(l => {
        const logs = Array.isArray(l.chatLogs) ? l.chatLogs : [];

        // 1-bosqich: Har bir lid uchun chronologik (eskidan yangiga) yurib,
        // legacy bosqich o'zgarish yozuvlarini matn parsing + running state orqali qayta tiklaymiz.
        const sortedAsc = logs
          .map((log, i) => ({ log, _origIdx: i }))
          .sort((a, b) => new Date(a.log.date || 0) - new Date(b.log.date || 0));

        const reconstructed = new Map();
        let curStatus = null;       // running state — oxirgi ma'lum bosqich ID
        let curStageTitle = null;   // running state — oxirgi ma'lum bosqich nomi

        sortedAsc.forEach(({ log, _origIdx }) => {
          const isStageRec = log.isStageChange || (log.type === 'sys' && /Bosqich o.zgardi/i.test(log.text || ''));
          if (!isStageRec) return;

          // V54+ yozuvi to'liq ma'lumotga ega — running state ni yangilaymiz va o'tamiz
          if (log.isStageChange && log.fromStatus !== undefined && log.toStatus !== undefined) {
            curStatus = log.toStatus;
            curStageTitle = log.toStageTitle || stageTitleById(log.toStatus);
            return;
          }

          // Legacy yoki yarim-to'liq yozuv — matndan parse qilamiz
          const text = log.text || '';
          let parsedFrom = null;
          let parsedTo   = null;

          // "Bosqich o'zgardi: FROM → TO." yoki "Bosqich o'zgardi → TO"
          const mFull = text.match(/Bosqich o.zgardi\s*:?\s*([^→\n]*?)\s*→\s*([^.\n]+?)(?:\.|$)/i);
          if (mFull) {
            const a = (mFull[1] || '').trim();
            const b = (mFull[2] || '').trim();
            if (a) parsedFrom = a;
            if (b) parsedTo   = b;
          } else {
            // "Bosqich o'zgardi: TO" — eski oddiy format
            const mSimple = text.match(/Bosqich o.zgardi\s*:\s*([^.\n]+?)(?:\.|$)/i);
            if (mSimple) parsedTo = (mSimple[1] || '').trim();
          }

          let reconToStatus   = log.toStatus;
          let reconFromStatus = log.fromStatus;

          if (reconToStatus === undefined && parsedTo) {
            reconToStatus = findColIdByTitle(parsedTo);
          }
          if (reconFromStatus === undefined && parsedFrom) {
            reconFromStatus = findColIdByTitle(parsedFrom);
          }
          // From hali ham noma'lum bo'lsa — running state'dan olamiz
          if (reconFromStatus === undefined && curStatus !== null && curStatus !== undefined) {
            reconFromStatus = curStatus;
            if (!parsedFrom) parsedFrom = curStageTitle;
          }

          reconstructed.set(_origIdx, {
            fromStatus:     reconFromStatus,
            toStatus:       reconToStatus,
            fromStageTitle: parsedFrom || (reconFromStatus !== undefined ? stageTitleById(reconFromStatus) : '—'),
            toStageTitle:   parsedTo   || (reconToStatus   !== undefined ? stageTitleById(reconToStatus)   : '—'),
          });

          // Running state'ni yangilaymiz
          if (reconToStatus !== undefined && reconToStatus !== null) {
            curStatus = reconToStatus;
            curStageTitle = parsedTo || stageTitleById(reconToStatus);
          } else if (parsedTo) {
            curStageTitle = parsedTo;
          }
        });

        // 2-bosqich: All-array qurish (reconstructed ma'lumotlarni qo'shamiz)
        logs.forEach((log, i) => {
          const isLegacyStage = !log.isStageChange && log.type === 'sys' && /Bosqich o.zgardi/i.test(log.text || '');
          let cat = 'other';
          if (log.isStageChange || isLegacyStage) cat = 'stage';
          else if (log.type === 'msg')             cat = 'comment';
          else if (log.isTask || log.isTaskComplete) cat = 'task';
          else if (log.type === 'audit')           cat = 'edit';
          else if (log.type === 'call')            cat = 'call';
          else if (log.type === 'telegram' || log.type === 'instagram') cat = 'chat_in';

          const recon = reconstructed.get(i);
          const merged = { ...log };
          if (recon) {
            if (merged.fromStatus     === undefined) merged.fromStatus     = recon.fromStatus;
            if (merged.toStatus       === undefined) merged.toStatus       = recon.toStatus;
            if (!merged.fromStageTitle)              merged.fromStageTitle = recon.fromStageTitle;
            if (!merged.toStageTitle)                merged.toStageTitle   = recon.toStageTitle;
          }

          all.push({
            ...merged,
            _cat: cat,
            _legacy: isLegacyStage,
            leadId: l.id, leadName: l.name, leadPhone: l.phone,
            _key: `${l.id}_${i}`,
          });
        });
      });
      // V60: Audit jurnal (lid o'chsa ham qoladigan) yozuvlarini qo'shamiz.
      // crm_audit_log dan kelgan har bir yozuv → activity stream ga "delete" kategoriyasi sifatida.
      // O'chirilgan lid uchun leadId = audit.lead_id (lid mavjud emas, lekin ID saqlangan),
      // leadName/leadPhone snapshotdan olinadi (lid o'chsa ham ko'rinadi).
      (auditEntries || []).forEach(a => {
        const det = a.details || {};
        const dur = det.lead_created_at ? Math.round((new Date(a.created_at) - new Date(det.lead_created_at)) / (1000*60*60*24)) : null;
        const ageStr = (dur != null && !Number.isNaN(dur))
          ? (dur === 0 ? '(o\'sha kuni)' : `(yaratilganidan ${dur} kun o'tib)`)
          : '';
        // Matn — bosqich nomini ham qo'shamiz
        const stageInfo = det.stage_name ? ` · ${det.stage_name} bosqichidan` : '';
        const txt = a.action === 'delete'
          ? `🗑️ Lid o'chirildi: "${a.lead_name || '(noma\'lum)'}" ${ageStr}${stageInfo}`
          : `${a.action}: ${a.lead_name || ''}`;
        all.push({
          _key:         `audit_${a.id}`,
          _cat:         a.action === 'delete' ? 'delete' : 'other',
          _audit:       true,                          // marker — ko'rinishda farqlash uchun
          _auditAction: a.action,
          _auditDetails:det,
          type:         'audit_persistent',
          date:         a.created_at,
          by:           a.actor_user || '',
          text:         txt,
          leadId:       a.lead_id,
          leadName:     a.lead_name,
          leadPhone:    a.lead_phone,
        });
      });

      all.sort((a,b) => new Date(b.date) - new Date(a.date));

      // 2) Bo'lim bo'yicha tekshirish (V60: + delete)
      const bySection = {
        all:     all,
        stage:   all.filter(x => x._cat === 'stage'),
        comment: all.filter(x => x._cat === 'comment'),
        task:    all.filter(x => x._cat === 'task'),
        edit:    all.filter(x => x._cat === 'edit'),
        call:    all.filter(x => x._cat === 'call'),
        delete:  all.filter(x => x._cat === 'delete'),
        other:   all.filter(x => x._cat === 'other' || x._cat === 'chat_in'),
      };

      const TAB_DEFS = [
        { id:'all',     label:'Hammasi',       icon:'list',           color:'var(--text-secondary)' },
        { id:'stage',   label:"Bosqich o'zgarishi", icon:'swap_horiz', color:'#6366f1' },
        { id:'comment', label:'Izoh/Komment',  icon:'chat',           color:'#01a750' },
        { id:'task',    label:'Vazifalar',     icon:'task_alt',       color:'#f59e0b' },
        { id:'edit',    label:'Tahrirlash',    icon:'edit_note',      color:'#3b82f6' },
        { id:'call',    label:"Qo'ng'iroqlar", icon:'call',           color:'#8b5cf6' },
        { id:'delete',  label:"O'chirilganlar", icon:'delete',  color:'#ef4444' },
        { id:'other',   label:'Boshqalar',     icon:'more_horiz',     color:'var(--text-muted)' },
      ];

      // 3) Tab tanlangan logni xodim filtri bilan filtrlash
      let filtered = bySection[tab] || [];
      if (empFilter !== 'all') filtered = filtered.filter(x => (x.by || '') === empFilter);

      // 4) Stage tab uchun qo'shimcha from→to filtr
      if (tab === 'stage') {
        if (fromFilter !== 'all') filtered = filtered.filter(x => String(x.fromStatus || '') === fromFilter);
        if (toFilter   !== 'all') filtered = filtered.filter(x => String(x.toStatus   || '') === toFilter);
      }

      // 5) Xodim ro'yxati — filtr dropdown uchun (companyUsers + barcha "by" qiymatlar)
      const allBys = [...new Set(all.map(x => x.by).filter(Boolean))];
      const knownUsernames = new Set((companyUsers||[]).map(u => u.username));

      // 6) Stage tab — from/to dropdown uchun barcha mavjud bosqichlar
      const stageOptions = [...new Map(allColsFlat.map(c => [c.id, c])).values()];

      // 7) Stage tab uchun transition statistikasi (eng top 5)
      const transitionStats = (() => {
        if (tab !== 'stage') return [];
        const counts = {};
        bySection.stage.forEach(x => {
          if (empFilter !== 'all' && (x.by || '') !== empFilter) return;
          if (fromFilter !== 'all' && String(x.fromStatus || '') !== fromFilter) return;
          if (toFilter   !== 'all' && String(x.toStatus   || '') !== toFilter)   return;
          const fromT = x.fromStageTitle || stageTitleById(x.fromStatus) || '—';
          const toT   = x.toStageTitle   || stageTitleById(x.toStatus)   || '—';
          const key = `${fromT} → ${toT}`;
          counts[key] = (counts[key] || 0) + 1;
        });
        return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0, 8);
      })();

      const shown = showAll ? filtered : filtered.slice(0, 200);
      const totalCount = filtered.length;

      const renderLogRow = (log) => {
        const dt = new Date(log.date);
        const dtStr = dt.toLocaleDateString('uz-UZ', {day:'2-digit',month:'2-digit',year:'2-digit'}) + ' ' + dt.toLocaleTimeString('uz-UZ', {hour:'2-digit',minute:'2-digit'});
        const tabDef = TAB_DEFS.find(t => t.id === log._cat) || TAB_DEFS[6];
        // Stage transition uchun maxsus ko'rinish
        const isStage  = log._cat === 'stage';
        const isDelete = log._cat === 'delete';        // V60: o'chirilgan lid — click qilinmaydi
        const fromT = log.fromStageTitle || stageTitleById(log.fromStatus);
        const toT   = log.toStageTitle   || stageTitleById(log.toStatus);
        const clickable = setSelectedLeadId && !isDelete;
        return (
          <div key={log._key} style={{display:'flex', gap:'10px', alignItems:'flex-start', padding:'10px 20px', borderBottom:'1px solid var(--outline-variant)', cursor:clickable?'pointer':'default', background:isDelete?'rgba(239,68,68,0.04)':undefined}}
            onClick={()=>clickable && setSelectedLeadId(log.leadId)}
            onMouseEnter={e=>{if(clickable)e.currentTarget.style.background='var(--bg-hover)';}}
            onMouseLeave={e=>e.currentTarget.style.background=isDelete?'rgba(239,68,68,0.04)':''}>
            <div style={{width:'26px', height:'26px', borderRadius:'6px', background:`${tabDef.color}18`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, marginTop:'2px'}}>
              <span className="material-symbols-outlined" style={{fontSize:'15px', color:tabDef.color}}>{tabDef.icon}</span>
            </div>
            <div style={{flex:1, minWidth:0}}>
              {isStage && log.fromStatus && log.toStatus ? (
                <div style={{fontSize:'12px', color:'var(--text-secondary)', display:'flex', alignItems:'center', gap:'6px', flexWrap:'wrap', lineHeight:1.4}}>
                  <span style={{background:'var(--surface-variant)', padding:'2px 8px', borderRadius:'10px', fontWeight:600}}>{fromT}</span>
                  <span className="material-symbols-outlined" style={{fontSize:'14px', color:'#6366f1'}}>arrow_forward</span>
                  <span style={{background:'rgba(99,102,241,0.15)', color:'#6366f1', padding:'2px 8px', borderRadius:'10px', fontWeight:600}}>{toT}</span>
                  {log._legacy && <span style={{fontSize:'9px', color:'var(--text-muted)', fontStyle:'italic'}}>(legacy)</span>}
                </div>
              ) : (
                <div style={{fontSize:'12px', color:isDelete?'#ef4444':'var(--text-secondary)', lineHeight:1.4, fontWeight:isDelete?600:400}}>{log.text}</div>
              )}
              <div style={{display:'flex', gap:'10px', marginTop:'4px', flexWrap:'wrap', alignItems:'center'}}>
                <span style={{fontSize:'10px', color:'var(--text-muted)'}}>{dtStr}</span>
                {log.leadName && (
                  <span style={{fontSize:'10px', color:isDelete?'#ef4444':'var(--primary)', fontWeight:600, textDecoration:isDelete?'line-through':'none'}}>
                    {log.leadName}{log.leadPhone ? ` · ${log.leadPhone}` : ''}
                  </span>
                )}
                {isDelete && log.leadId && (
                  <span style={{fontSize:'10px', color:'var(--text-muted)', fontFamily:'ui-monospace, Menlo, monospace'}}>#{log.leadId}</span>
                )}
                {log.by && (
                  <span style={{fontSize:'10px', color:isDelete?'#ef4444':(knownUsernames.has(log.by)?'var(--text-muted)':'#f59e0b'), fontWeight:isDelete?700:400}}>
                    {isDelete ? '🧑 o\'chirgan: ' : 'by '}{log.by}{!isDelete && !knownUsernames.has(log.by) && ' ⚠️'}
                  </span>
                )}
                {log.assignee && <span style={{fontSize:'10px', color:'#f59e0b'}}>→ {log.assignee}</span>}
                {isDelete && log._auditDetails && log._auditDetails.stage_name && (
                  <span style={{fontSize:'9px', padding:'1px 6px', background:'rgba(239,68,68,0.10)', color:'#ef4444', borderRadius:'4px', fontWeight:600}}>
                    {log._auditDetails.stage_name} bosqichidan
                  </span>
                )}
                {isDelete && log._auditDetails && log._auditDetails.chatlogs_count > 0 && (
                  <span style={{fontSize:'9px', color:'var(--text-muted)'}} title="O'chirilgan lid chatlogs soni (ma'lumot tiklab bo'lmaydi)">
                    📜 {log._auditDetails.chatlogs_count} ta yozuv yo'qoldi
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      };

      return (
        <div className="card" style={{padding:0, overflow:'hidden', marginTop:'16px'}}>
          <div style={{padding:'14px 20px', borderBottom:'1px solid var(--outline-variant)', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:'10px'}}>
            <div>
              <span style={{fontWeight:600, fontSize:'14px'}}>📋 Harakatlar Jurnali</span>
              <span style={{fontSize:'11px', color:'var(--text-muted)', marginLeft:'10px'}}>(jami {all.length} ta yozuv)</span>
            </div>
          </div>

          {/* Bo'lim tabblari */}
          <div style={{display:'flex', gap:'6px', padding:'10px 20px', borderBottom:'1px solid var(--outline-variant)', overflowX:'auto', flexWrap:'wrap'}}>
            {TAB_DEFS.map(t => {
              const cnt = bySection[t.id]?.length || 0;
              const isActive = tab === t.id;
              return (
                <button key={t.id}
                  onClick={()=>{ setTab(t.id); setEmpFilter('all'); setFromFilter('all'); setToFilter('all'); setShowAll(false); }}
                  style={{
                    padding:'6px 12px', borderRadius:'8px', border:`1px solid ${isActive?t.color:'var(--border-light)'}`,
                    background:isActive?`${t.color}18`:'var(--bg-base)', color:isActive?t.color:'var(--text-secondary)',
                    fontSize:'12px', fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', gap:'6px',
                    whiteSpace:'nowrap',
                  }}>
                  <span className="material-symbols-outlined" style={{fontSize:'15px'}}>{t.icon}</span>
                  {t.label}
                  <span style={{background:isActive?t.color:'var(--surface-variant)', color:isActive?'#fff':'var(--text-muted)', padding:'1px 7px', borderRadius:'10px', fontSize:'10px', fontWeight:700}}>{cnt}</span>
                </button>
              );
            })}
          </div>

          {/* Filtrlash paneli */}
          <div style={{padding:'10px 20px', borderBottom:'1px solid var(--outline-variant)', display:'flex', gap:'10px', alignItems:'center', flexWrap:'wrap', background:'var(--bg-base)'}}>
            <div style={{display:'flex', alignItems:'center', gap:'6px'}}>
              <span className="material-symbols-outlined" style={{fontSize:'15px', color:'var(--text-muted)'}}>person</span>
              <select className="input-base" style={{marginBottom:0, height:'36px', padding:'0 28px 0 12px', lineHeight:'34px', fontSize:'12px', minWidth:'160px'}}
                value={empFilter} onChange={e=>setEmpFilter(e.target.value)}>
                <option value="all">Barcha xodimlar</option>
                {allBys.map(b => (
                  <option key={b} value={b}>{b}{!knownUsernames.has(b) && ' ⚠️'}</option>
                ))}
              </select>
            </div>
            {tab === 'stage' && (
              <React.Fragment>
                <div style={{display:'flex', alignItems:'center', gap:'6px'}}>
                  <span style={{fontSize:'11px', color:'var(--text-muted)'}}>Bosqichdan:</span>
                  <select className="input-base" style={{marginBottom:0, height:'36px', padding:'0 28px 0 12px', lineHeight:'34px', fontSize:'12px', minWidth:'150px'}}
                    value={fromFilter} onChange={e=>setFromFilter(e.target.value)}>
                    <option value="all">— Barchasi —</option>
                    {stageOptions.map(s => <option key={s.id} value={String(s.id)}>{s.title}</option>)}
                  </select>
                </div>
                <span className="material-symbols-outlined" style={{fontSize:'16px', color:'#6366f1'}}>arrow_forward</span>
                <div style={{display:'flex', alignItems:'center', gap:'6px'}}>
                  <span style={{fontSize:'11px', color:'var(--text-muted)'}}>Bosqichga:</span>
                  <select className="input-base" style={{marginBottom:0, height:'36px', padding:'0 28px 0 12px', lineHeight:'34px', fontSize:'12px', minWidth:'150px'}}
                    value={toFilter} onChange={e=>setToFilter(e.target.value)}>
                    <option value="all">— Barchasi —</option>
                    {stageOptions.map(s => <option key={s.id} value={String(s.id)}>{s.title}</option>)}
                  </select>
                </div>
              </React.Fragment>
            )}
            <div style={{flex:1}}></div>
            <span style={{fontSize:'12px', fontWeight:700, color:'var(--primary)'}}>
              {totalCount} ta {tab === 'stage' ? "o'tish" : "yozuv"}
            </span>
          </div>

          {/* Bosqich o'tishlari xulosasi (faqat stage tab) */}
          {tab === 'stage' && transitionStats.length > 0 && (
            <div style={{padding:'12px 20px', borderBottom:'1px solid var(--outline-variant)', background:'rgba(99,102,241,0.04)'}}>
              <div style={{fontSize:'11px', fontWeight:600, color:'var(--text-secondary)', marginBottom:'8px', textTransform:'uppercase', letterSpacing:'0.5px'}}>
                📊 Eng ko'p uchragan o'tishlar {empFilter !== 'all' && `(${empFilter})`}
              </div>
              <div style={{display:'flex', flexWrap:'wrap', gap:'8px'}}>
                {transitionStats.map(([trans, cnt]) => (
                  <div key={trans} style={{display:'flex', alignItems:'center', gap:'6px', padding:'5px 10px', background:'var(--surface-variant)', borderRadius:'14px', fontSize:'11px', border:'1px solid var(--border-light)'}}>
                    <span style={{color:'var(--text-secondary)'}}>{trans}</span>
                    <span style={{background:'#6366f1', color:'#fff', padding:'1px 8px', borderRadius:'10px', fontWeight:700, fontSize:'10px'}}>{cnt}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Yozuvlar ro'yxati */}
          {shown.length === 0 ? (
            <div style={{padding:'30px', textAlign:'center', color:'var(--text-muted)', fontSize:'13px'}}>
              Tanlangan filtrga mos yozuv yo'q
            </div>
          ) : (
            <div style={{maxHeight:'500px', overflowY:'auto'}}>
              {shown.map(renderLogRow)}
              {!showAll && totalCount > 200 && (
                <div style={{padding:'12px', textAlign:'center', background:'var(--bg-base)'}}>
                  <button className="btn-outline" onClick={()=>setShowAll(true)} style={{fontSize:'12px', padding:'6px 14px'}}>
                    Yana {totalCount - 200} ta yozuvni ko'rsatish
                  </button>
                </div>
              )}
              {showAll && totalCount > 200 && (
                <div style={{padding:'12px', textAlign:'center', background:'var(--bg-base)'}}>
                  <button className="btn-outline" onClick={()=>setShowAll(false)} style={{fontSize:'12px', padding:'6px 14px'}}>
                    Faqat oxirgi 200 ta ko'rsatish
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      );
    };

    // ===== HISOBOTLAR (REPORTS) MODULE =====
    const HisobotlarModule = ({ leads, columnsMap, pipelines, setSelectedLeadId }) => {
      const [period, setPeriod]       = useState('all');
      const [pipeFilter, setPipeFilter] = useState('all');
      const [showFullReport, setShowFullReport] = useState(false); // To'liq lead hisoboti collapsible

      // V53: Kompaniyaning haqiqiy ro'yxatdan o'tgan xodimlari — Hisobotlarda faqat shularni ko'rsatamiz
      // (placeholder 'Navbatda', 'ceo' kabi default qiymatlar haqiqiy xodim emas)
      const [companyUsers, setCompanyUsers] = useState([]);
      useEffect(() => {
        const token = localStorage.getItem('mizon_token');
        if (!token) return;
        fetch('/api/company/users', { headers: { 'Authorization': 'Bearer ' + token } })
          .then(r => r.ok ? r.json() : null)
          .then(d => { if (Array.isArray(d)) setCompanyUsers(d); })
          .catch(() => {});
      }, []);

      // ---- helpers ----
      const SOURCE_LABELS = { meta_fb_ads:'Facebook Ads', telegram_bot:'Telegram Bot', phone_call:'Telefon', referral:'Tavsiya', website:'Veb-sayt', manual:"Qo'lda kiritilgan", moizvonki:'Moizvonki', voip_incoming:'Moizvonki', instagram:'Instagram DM', smsmaster:'SMS Master' };
      const SOURCE_COLORS = { meta_fb_ads:'#1877F2', telegram_bot:'#0088cc', phone_call:'#01a750', referral:'#9333EA', website:'#ea580c', manual:'#6b7280', moizvonki:'#01a750', voip_incoming:'#01a750', instagram:'#E1306C', smsmaster:'#f59e0b' };

      const filterByPeriod = (arr) => {
        if (period === 'all') return arr;
        const now = new Date();
        return arr.filter(l => {
          const d = new Date(l.chatLogs?.[0]?.date || l.created_at || 0);
          if (period === 'today') return d.toDateString() === now.toDateString();
          const days = period === 'week' ? 7 : 30;
          return (now - d) <= days * 86400000;
        });
      };

      const pipeLeads = pipeFilter === 'all' ? leads : leads.filter(l => String(l.pipelineId) === String(pipeFilter));
      const fl = filterByPeriod(pipeLeads);

      // Dynamic stages from actual columnsMap
      const allColsFlat = Object.values(columnsMap || {}).flat();
      const uniqueStages = [...new Map(allColsFlat.map(c => [c.id, c])).values()];

      // Dynamic sources from actual lead data
      const allSources = [...new Set(fl.map(l => l.source).filter(Boolean))].sort((a,b) =>
        fl.filter(l=>l.source===b).length - fl.filter(l=>l.source===a).length
      );

      const maxSource = Math.max(1, ...allSources.map(s => fl.filter(l=>l.source===s).length));
      const maxStage  = Math.max(1, ...uniqueStages.map(s => fl.filter(l=>l.status===s.id).length));

      const wonCol  = allColsFlat.find(c => /yutildi|won/i.test(c.title||'') || c.id==='WON');
      const lostCol = allColsFlat.find(c => /yo.qot|lost/i.test(c.title||'') || c.id==='LOST');
      const won  = fl.filter(l => wonCol  ? l.status===wonCol.id  : l.status==='WON').length;
      const lost = fl.filter(l => lostCol ? l.status===lostCol.id : l.status==='LOST').length;
      const conversion = fl.length ? Math.round(won/fl.length*100) : 0;
      const totalCalls = fl.reduce((s,l)=>s+(l.actualCallAttempts||0),0);
      const allOwners  = [...new Set(fl.map(l=>l.owner).filter(Boolean))];

      // Funnel — use pipeline's ordered stages
      const pipeStages = (pipeFilter!=='all' && columnsMap?.[pipeFilter])
        ? columnsMap[pipeFilter]
        : (columnsMap?.[Object.keys(columnsMap||{})[0]] || []);

      // Weekly trend — last 8 weeks
      const weekTrend = Array.from({length:8}, (_,i) => {
        const wEnd   = new Date(); wEnd.setDate(wEnd.getDate() - (7-i)*7); wEnd.setHours(23,59,59,999);
        const wStart = new Date(wEnd); wStart.setDate(wEnd.getDate()-6); wStart.setHours(0,0,0,0);
        const count  = leads.filter(l => { const d=new Date(l.chatLogs?.[0]?.date||0); return d>=wStart&&d<=wEnd; }).length;
        return { label:`${wStart.getDate()}/${wStart.getMonth()+1}`, count };
      });
      const maxWeek = Math.max(1, ...weekTrend.map(w=>w.count));

      // SLA
      const now       = new Date();
      const slaOver   = fl.filter(l=>l.deadline && new Date(l.deadline)<now).length;
      const slaWarn   = fl.filter(l=>l.deadline && new Date(l.deadline)>now && (new Date(l.deadline)-now)<7200000).length;
      const slaOk     = fl.filter(l=>l.deadline && new Date(l.deadline)>now && (new Date(l.deadline)-now)>=7200000).length;
      const slaNoTask = fl.filter(l=>!l.deadline && !( (wonCol?l.status===wonCol.id:l.status==='WON') || (lostCol?l.status===lostCol.id:l.status==='LOST') || l.status==='NEW' )).length;

      const exportCSV = () => {
        const headers = ['ID','Ism','Telefon','Manzil','Manba','Bosqich',"Mas'ul","Qo'ng'iroqlar",'Muddat'];
        const rows = fl.map(l=>[l.id,l.name,l.phone||'',l.region||'',l.source||'',l.status||'',l.owner||'',l.actualCallAttempts||0,l.deadline?new Date(l.deadline).toLocaleString():'']);
        const csv = [headers,...rows].map(r=>r.map(c=>`"${String(c||'').replace(/"/g,'""')}"`).join(',')).join('\n');
        const blob = new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8;'});
        const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`mizon_${period}_${new Date().toISOString().slice(0,10)}.csv`; a.click();
      };

      return (
        <div>
          {/* ── Header ── */}
          <div className="mod-header">
            <div>
              <div className="mod-title">Hisobotlar</div>
              <div className="mod-sub">Tahlil, grafik va ma'lumotlarni eksport qilish</div>
            </div>
            <div style={{display:'flex', gap:'8px', alignItems:'center', flexWrap:'wrap'}}>
              <GlassDropdown
                value={pipeFilter}
                onChange={setPipeFilter}
                minWidth={170}
                options={[
                  { value:'all', icon:'view_column', label:'Barcha quvur' },
                  ...(pipelines||[]).map(p=>({ value:p.id, icon:'filter_alt', label:p.name }))
                ]}
              />
              <GlassDropdown
                value={period}
                onChange={setPeriod}
                minWidth={160}
                options={[
                  { value:'all',   icon:'calendar_month', label:'Barcha vaqt' },
                  { value:'today', icon:'today',          label:'Bugun' },
                  { value:'week',  icon:'date_range',     label:"So'nggi 7 kun" },
                  { value:'month', icon:'calendar_view_month', label:"So'nggi 30 kun" },
                ]}
              />
              <button className="btn-primary" onClick={exportCSV}><Ico n="download" s={14}/> CSV Eksport</button>
            </div>
          </div>

          {/* ── KPI cards ── */}
          <div className="stat-mini-grid">
            {[
              {label:"Jami leadlar",      val:fl.length,       color:'var(--text-main)'},
              {label:"Konversiya",         val:conversion+'%',  color:'#01a750'},
              {label:"Yutilgan",           val:won,             color:'#01a750'},
              {label:"Yo'qotilgan",        val:lost,            color:'#ef4444'},
              {label:"Jami qo'ng'iroqlar", val:totalCalls,      color:'#3b82f6'},
              {label:"Kechikkan SLA",      val:slaOver,         color:'#ef4444'},
            ].map((m,i)=>(
              <div key={i} className="stat-mini">
                <div className="stat-mini-label">{m.label}</div>
                <div className="stat-mini-value" style={{color:m.color}}>{m.val}</div>
              </div>
            ))}
          </div>

          {/* ── Weekly trend ── */}
          <div className="card" style={{marginBottom:'14px'}}>
            <div className="card-title" style={{marginBottom:'12px'}}>Haftalik yangi leadlar trendi (so'nggi 8 hafta)</div>
            <div style={{display:'flex', alignItems:'flex-end', gap:'6px', height:'88px', padding:'0 2px'}}>
              {weekTrend.map((w,i)=>(
                <div key={i} style={{flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:'3px'}}>
                  <div style={{fontSize:'10px', fontWeight:700, color:w.count>0?'var(--primary)':'transparent', minHeight:'14px'}}>{w.count||''}</div>
                  <div style={{width:'100%', background:'var(--bg-hover)', borderRadius:'4px 4px 0 0', height:'58px', position:'relative', overflow:'hidden'}}>
                    <div style={{
                      position:'absolute', bottom:0, width:'100%',
                      height:`${Math.max(0,(w.count/maxWeek)*100)}%`,
                      background:'linear-gradient(to top, var(--primary-container), var(--primary))',
                      borderRadius:'3px 3px 0 0', minHeight:w.count>0?'4px':'0',
                      transition:'height 0.5s ease'
                    }}/>
                  </div>
                  <div style={{fontSize:'9px', color:'var(--text-muted)', whiteSpace:'nowrap'}}>{w.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Source + Stage bars ── */}
          <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'14px', marginBottom:'14px'}}>
            <div className="card">
              <div className="card-title" style={{marginBottom:'14px'}}>Manba bo'yicha</div>
              {allSources.length===0
                ? <div style={{color:'var(--text-muted)',fontSize:'13px',textAlign:'center',padding:'20px 0'}}>Ma'lumot yo'q</div>
                : allSources.map(s=>{
                    const cnt=fl.filter(l=>l.source===s).length;
                    return (
                      <div key={s} className="chart-bar-row">
                        <span className="chart-bar-label">{SOURCE_LABELS[s]||s}</span>
                        <div className="chart-bar-track"><div className="chart-bar-fill" style={{width:`${cnt/maxSource*100}%`, background:SOURCE_COLORS[s]||'#8b5cf6'}}></div></div>
                        <span className="chart-bar-val">{cnt}</span>
                      </div>
                    );
                  })
              }
            </div>
            <div className="card">
              <div className="card-title" style={{marginBottom:'14px'}}>Bosqich bo'yicha (hozirgi holat)</div>
              {uniqueStages.length===0
                ? <div style={{color:'var(--text-muted)',fontSize:'13px',textAlign:'center',padding:'20px 0'}}>Ma'lumot yo'q</div>
                : uniqueStages.map(s=>{
                    const cnt=fl.filter(l=>l.status===s.id).length;
                    return (
                      <div key={s.id} className="chart-bar-row">
                        <span className="chart-bar-label">{s.title||s.id}</span>
                        <div className="chart-bar-track"><div className="chart-bar-fill" style={{width:`${cnt/maxStage*100}%`, background:colColors[s.id]||'var(--primary-container)'}}></div></div>
                        <span className="chart-bar-val">{cnt}</span>
                      </div>
                    );
                  })
              }
            </div>
          </div>

          {/* ── Funnel + SLA ── */}
          <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'14px', marginBottom:'14px'}}>
            <div className="card">
              <div className="card-title" style={{marginBottom:'14px'}}>Varonka konversiyasi</div>
              {pipeStages.length===0
                ? <div style={{color:'var(--text-muted)',fontSize:'13px',textAlign:'center',padding:'20px 0'}}>Quvur tanlanmagan yoki bosqichlar yo'q</div>
                : pipeStages.map((s,i)=>{
                    const cnt = fl.filter(l=>l.status===s.id).length;
                    const pct = fl.length ? Math.round(cnt/fl.length*100) : 0;
                    return (
                      <div key={s.id} style={{marginBottom:'8px'}}>
                        <div style={{display:'flex', justifyContent:'space-between', marginBottom:'3px'}}>
                          <span style={{fontSize:'12px', color:'var(--text-secondary)', fontWeight:500}}>{s.title||s.id}</span>
                          <span style={{fontSize:'12px', fontWeight:700, color:colColors[s.id]||'var(--text-main)'}}>
                            {cnt} <span style={{color:'var(--text-muted)', fontWeight:400}}>({pct}%)</span>
                          </span>
                        </div>
                        <div style={{background:'var(--bg-hover)', borderRadius:'4px', height:'10px', overflow:'hidden'}}>
                          <div style={{
                            width:`${pct}%`, height:'100%',
                            background:`linear-gradient(90deg, ${colColors[s.id]||'#6366f1'}, ${colColors[s.id]||'#6366f1'}88)`,
                            borderRadius:'4px', transition:'width 0.5s ease', minWidth:pct>0?'6px':'0'
                          }}/>
                        </div>
                      </div>
                    );
                  })
              }
            </div>
            <div className="card">
              <div className="card-title" style={{marginBottom:'14px'}}>SLA holati</div>
              {[
                {label:"Kechikkan (o'tgan muddat)", val:slaOver, color:'#ef4444', bg:'rgba(239,68,68,0.1)', icon:'timer_off'},
                {label:"Yaqinlashgan (< 2 soat)",   val:slaWarn, color:'#f59e0b', bg:'rgba(245,158,11,0.1)', icon:'hourglass_top'},
                {label:"O'z vaqtida",                val:slaOk,   color:'#01a750', bg:'rgba(1,167,80,0.1)',   icon:'task_alt'},
                {label:"Vazifasiz faol leadlar",      val:slaNoTask, color:'#8b5cf6', bg:'rgba(139,92,246,0.1)', icon:'warning'},
              ].map((item,i)=>(
                <div key={i} style={{display:'flex', alignItems:'center', gap:'12px', padding:'10px', background:item.bg, borderRadius:'8px', border:`1px solid ${item.color}33`, marginBottom:'8px'}}>
                  <span className="material-symbols-outlined" style={{fontSize:'20px', color:item.color, flexShrink:0}}>{item.icon}</span>
                  <div style={{flex:1, fontSize:'12px', color:'var(--text-secondary)'}}>{item.label}</div>
                  <div style={{fontWeight:700, fontSize:'20px', color:item.color, minWidth:'28px', textAlign:'right'}}>{item.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Operators + Extra KPIs ── */}
          {/* V53: faqat companyUsers ro'yxatidagi haqiqiy xodimlarni ko'rsatamiz; 'Navbatda'/'ceo' va boshqa default qiymatlar — placeholder */}
          {(() => null)()}
          <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'14px', marginBottom:'14px'}}>
            <div className="card">
              <div className="card-title" style={{marginBottom:'14px'}}>Xodimlar samaradorligi</div>
              {(() => {
                // V53: real xodim = companyUsers (DB ro'yxatdan o'tgan) ichidagi username yoki full_name ga mos kelgan owner
                // Qolgan barcha owner qiymatlari (Navbatda queue, eski 'ceo' default, va h.k.) — placeholder
                const userKeys = new Set();
                (companyUsers || []).forEach(u => {
                  if (u.username)   userKeys.add(String(u.username).toLowerCase());
                  if (u.full_name)  userKeys.add(String(u.full_name).toLowerCase());
                });
                const isRealEmployee = (owner) => owner && userKeys.has(String(owner).toLowerCase());
                const realOwners        = allOwners.filter(o => isRealEmployee(o));
                const placeholderOwners = allOwners.filter(o => !isRealEmployee(o));
                const sortedOwners      = [...realOwners, ...placeholderOwners]; // haqiqiy xodimlar yuqorida
                if (allOwners.length===0)
                  return <div style={{color:'var(--text-muted)',fontSize:'13px',textAlign:'center',padding:'20px 0'}}>Ma'lumot yo'q</div>;
                if (sortedOwners.length === 0)
                  return <div style={{color:'var(--text-muted)',fontSize:'13px',textAlign:'center',padding:'20px 0'}}>Xodimlar yuklanmoqda...</div>;
                return sortedOwners.map(op=>{
                    const isPlaceholder = !isRealEmployee(op);
                    const opL    = fl.filter(l=>l.owner===op);
                    const opWon  = opL.filter(l=>wonCol?l.status===wonCol.id:l.status==='WON').length;
                    const opCalls= opL.reduce((s,l)=>s+(l.actualCallAttempts||0),0);
                    const maxOp  = Math.max(1,...allOwners.map(o=>fl.filter(l=>l.owner===o).length));
                    const cvr    = opL.length?Math.round(opWon/opL.length*100):0;
                    // Display: placeholder uchun qiymatga qarab label
                    let displayName = op;
                    if (isPlaceholder) {
                      const lower = String(op).toLowerCase();
                      if (lower === 'navbatda')  displayName = '⏳ Tayinlanmagan (queue)';
                      else if (lower === 'ceo')  displayName = `⚠️ Tizim default ('ceo')`;
                      else                       displayName = `⚠️ Noma'lum xodim: ${op}`;
                    }
                    return (
                      <div key={op} style={{display:'flex', alignItems:'center', gap:'10px', padding:'10px', background:isPlaceholder?'rgba(245,158,11,0.06)':'var(--bg-base)', borderRadius:'8px', border:`1px solid ${isPlaceholder?'rgba(245,158,11,0.25)':'var(--border-light)'}`, marginBottom:'8px'}}>
                        <div className="avatar" style={{width:'34px', height:'34px', fontSize:'13px', background:isPlaceholder?'rgba(245,158,11,0.18)':undefined}}>{isPlaceholder?'⚠️':op[0].toUpperCase()}</div>
                        <div style={{flex:1}}>
                          <div style={{display:'flex', justifyContent:'space-between', marginBottom:'5px'}}>
                            <span style={{fontWeight:600, fontSize:'13px', color:isPlaceholder?'#f59e0b':undefined}} title={isPlaceholder ? `Ushbu lead'lar mas'uli "${op}" — kompaniya xodimlar ro'yxatida yo'q. Lid kartasidan to'g'ri mas'ulni belgilang.` : ''}>{displayName}</span>
                            <span style={{fontSize:'11px', color:'var(--text-muted)'}}>{opL.length} lead · {opCalls} 📞 · {cvr}% CVR</span>
                          </div>
                          <div className="chart-bar-track" style={{height:'5px'}}>
                            <div className="chart-bar-fill" style={{width:`${opL.length/maxOp*100}%`, background:opWon>0?'#01a750':(isPlaceholder?'#f59e0b':'var(--primary-container)')}}></div>
                          </div>
                        </div>
                        <div style={{fontSize:'14px', fontWeight:700, color:'#01a750', minWidth:'24px', textAlign:'right'}}>{opWon}</div>
                      </div>
                    );
                  });
              })()}
            </div>
            <div className="card">
              <div className="card-title" style={{marginBottom:'14px'}}>Qo'shimcha ko'rsatkichlar</div>
              {(() => {
                const bestSrc = allSources[0];
                // V53: faqat companyUsers ichidagi real xodimlar orasidan tanlanadi (Navbatda, ceo va boshqa placeholderlar chiqarib tashlanadi)
                const userKeys = new Set();
                (companyUsers || []).forEach(u => {
                  if (u.username)  userKeys.add(String(u.username).toLowerCase());
                  if (u.full_name) userKeys.add(String(u.full_name).toLowerCase());
                });
                const realOwners = allOwners.filter(o => o && userKeys.has(String(o).toLowerCase()));
                const wonByOwner = (o) => fl.filter(l => l.owner===o && (wonCol?l.status===wonCol.id:l.status==='WON')).length;
                const topOp      = realOwners.length ? [...realOwners].sort((a,b)=>wonByOwner(b)-wonByOwner(a))[0] : null;
                const bestOp     = (topOp && wonByOwner(topOp) > 0) ? topOp : null;
                return [
                  {label:"O'rtacha qo'ng'iroq / lead", val:fl.length?(totalCalls/fl.length).toFixed(1):'0',        icon:'analytics',      color:'#8b5cf6'},
                  {label:"Eng faol manba",              val:bestSrc?(SOURCE_LABELS[bestSrc]||bestSrc):'—',           icon:'trending_up',    color:'#01a750'},
                  {label:"Eng samarali xodim",          val:bestOp||'—',                                             icon:'emoji_events',   color:'#f59e0b'},
                  {label:"Yopilmagan leadlar",          val:fl.filter(l=>!(wonCol?l.status===wonCol.id:l.status==='WON')&&!(lostCol?l.status===lostCol.id:l.status==='LOST')).length, icon:'pending_actions', color:'#3b82f6'},
                ].map((item,i)=>(
                  <div key={i} style={{display:'flex', alignItems:'center', gap:'12px', padding:'10px', background:'var(--bg-base)', borderRadius:'8px', border:'1px solid var(--border-light)', marginBottom:'8px'}}>
                    <div style={{width:'32px', height:'32px', borderRadius:'8px', background:`${item.color}18`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0}}>
                      <span className="material-symbols-outlined" style={{fontSize:'17px', color:item.color}}>{item.icon}</span>
                    </div>
                    <div style={{flex:1, fontSize:'12px', color:'var(--text-secondary)'}}>{item.label}</div>
                    <div style={{fontWeight:700, fontSize:'15px', color:item.color, textAlign:'right', maxWidth:'130px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{item.val}</div>
                  </div>
                ));
              })()}
            </div>
          </div>

          {/* ── Full leads table (collapsible) ── */}
          <div className="card" style={{padding:0, overflow:'hidden', marginBottom:'16px'}}>
            <div
              role="button"
              tabIndex={0}
              onClick={()=>setShowFullReport(v=>!v)}
              onKeyDown={e=>{ if(e.key==='Enter'||e.key===' '){e.preventDefault(); setShowFullReport(v=>!v);} }}
              style={{padding:'14px 20px', borderBottom: showFullReport ? '1px solid var(--outline-variant)' : 'none', display:'flex', justifyContent:'space-between', alignItems:'center', cursor:'pointer', userSelect:'none'}}
              onMouseEnter={e=>e.currentTarget.style.background='var(--bg-hover)'}
              onMouseLeave={e=>e.currentTarget.style.background=''}
            >
              <div style={{display:'flex', alignItems:'center', gap:'10px'}}>
                <span className="material-symbols-outlined" style={{fontSize:'20px', transition:'transform 0.2s', transform:showFullReport?'rotate(90deg)':'rotate(0deg)', color:'var(--text-secondary)'}}>chevron_right</span>
                <span style={{fontWeight:600, fontSize:'14px'}}>📊 To'liq lead hisoboti</span>
                <span style={{fontSize:'12px', color:'var(--text-muted)', background:'var(--bg-hover)', padding:'2px 10px', borderRadius:'12px', fontWeight:600}}>{fl.length}</span>
              </div>
              <div style={{display:'flex', gap:'8px', alignItems:'center'}} onClick={e=>e.stopPropagation()}>
                {showFullReport && setSelectedLeadId && <span style={{fontSize:'11px', color:'var(--text-muted)'}}>← Qatorni bosib lead'ni oching</span>}
                {showFullReport && <button className="btn-outline" style={{padding:'6px 12px'}} onClick={exportCSV}><Ico n="download" s={13}/> Yuklab olish</button>}
                {!showFullReport && <span style={{fontSize:'11px', color:'var(--text-muted)'}}>Ochish uchun bosing</span>}
              </div>
            </div>
            {showFullReport && (
              <table>
                <thead>
                  <tr>
                    <th>#</th><th>Ism</th><th>Telefon</th><th>Manba</th>
                    <th>Bosqich</th><th>Mas'ul</th><th>📞</th><th>Muddat</th>
                  </tr>
                </thead>
                <tbody>
                  {fl.length===0 && (
                    <tr><td colSpan="8" style={{textAlign:'center', padding:'30px', color:'var(--text-muted)'}}>
                      Tanlangan davr / filtr uchun ma'lumot topilmadi
                    </td></tr>
                  )}
                  {fl.map(l=>{
                    const slaTp = determineSLAType(l.deadline);
                    const stageTitle = uniqueStages.find(s=>s.id===l.status)?.title || l.status;
                    return (
                      <tr key={l.id}
                        style={{cursor:setSelectedLeadId?'pointer':'default', borderLeft:`3px solid ${slaTp==='danger'?'var(--danger)':slaTp==='warning'?'var(--warning)':'transparent'}`}}
                        onClick={()=>setSelectedLeadId&&setSelectedLeadId(l.id)}
                        onMouseEnter={e=>{if(setSelectedLeadId)e.currentTarget.style.background='var(--bg-hover)';}}
                        onMouseLeave={e=>e.currentTarget.style.background=''}>
                        <td style={{color:'var(--text-muted)', fontSize:'11px', paddingLeft:'14px'}}>#{l.id}</td>
                        <td style={{fontWeight:600}}>{l.name}</td>
                        <td style={{fontSize:'12px', color:'var(--text-muted)'}}>{l.phone||'—'}</td>
                        <td><span className={`source-badge badge-${l.source}`}>{(SOURCE_LABELS[l.source]||l.source||'').replace('meta_fb_ads','fb_ads').replace('telegram_bot','telegram')}</span></td>
                        <td><span style={{fontSize:'11px', fontWeight:600, padding:'2px 9px', borderRadius:'4px', background:(colColors[l.status]||'#888')+'22', color:colColors[l.status]||'var(--text-muted)'}}>{stageTitle}</span></td>
                        <td>{l.owner||'—'}</td>
                        <td style={{fontWeight:600, textAlign:'center'}}>{l.actualCallAttempts||0}</td>
                        <td style={{fontSize:'11px', color:slaTp==='danger'?'var(--danger)':slaTp==='warning'?'var(--warning)':'var(--text-muted)'}}>
                          {l.deadline ? new Date(l.deadline).toLocaleDateString('uz-Cyrl-UZ',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'}) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* ── V54: Harakatlar Jurnali — bo'limlarga ajratilgan, xodim va bosqich filtrli ── */}
          <ActivityLogPanel
            leads={leads}
            columnsMap={columnsMap}
            companyUsers={companyUsers}
            setSelectedLeadId={setSelectedLeadId}
          />
        </div>
      );
    };

    // ===== AUTOMATION MODULE =====
    const AutomationModule = ({ getAuthHeaders }) => {
      const TRIGGERS = [
        { value: 'lead_created',  label: 'Lead yaratilganda' },
        { value: 'stage_changed', label: 'Bosqich o\'zgarganda' },
        { value: 'ig_dm',         label: 'Instagram DM kelganda' },
      ];
      const ACTION_TYPES = [
        { value: 'sms',      label: 'SMS yuborish (Eskiz / SMS Master)' },
        { value: 'ig_reply', label: 'Instagram javob yuborish' },
      ];

      const [tab,          setTab]          = useState('settings'); // settings | templates | rules | logs
      const [smsSettings,  setSmsSettings]  = useState({ provider:'eskiz', eskiz_email: '', has_password: false, smsmaster_configured: false, smsmaster_devices:'', smsmaster_use_random: true });
      const [smsForm,      setSmsForm]      = useState({
        provider:'eskiz',
        eskiz_email: '', eskiz_password: '',
        smsmaster_api_key: '', smsmaster_devices: '', smsmaster_use_random: true
      });
      const [smBalance,    setSmBalance]    = useState(null);
      const [smDevices,    setSmDevices]    = useState([]);
      const [smsTesting,   setSmsTesting]   = useState(false);
      const [smsSaving,    setSmsSaving]    = useState(false);
      const [templates,    setTemplates]    = useState([]);
      const [rules,        setRules]        = useState([]);
      const [logs,         setLogs]         = useState([]);
      const [stages,       setStages]       = useState([]);
      const [msg,          setMsg]          = useState('');
      const [tplModal,     setTplModal]     = useState(null); // null | {} | {id,...}
      const [ruleModal,    setRuleModal]    = useState(null);
      const flash = (m) => { setMsg(m); setTimeout(()=>setMsg(''), 4000); };

      // companyId — sessiyadan (bu komponentda authUser prop yo'q)
      const _companyId = (() => {
        try { return JSON.parse(localStorage.getItem('mizon_session')||'null')?.companyId ?? ''; }
        catch { return ''; }
      })();

      const H = () => ({ ...getAuthHeaders(), 'Content-Type': 'application/json' });
      const api = async (method, path, body) => {
        const r = await fetch(path, { method, headers: H(), body: body ? JSON.stringify(body) : undefined });
        return r.json();
      };

      useEffect(() => {
        fetch('/api/automation/sms-settings', { headers: H() }).then(r=>r.json()).then(d => {
          setSmsSettings(d);
          setSmsForm({
            provider: d.provider || 'eskiz',
            eskiz_email: d.eskiz_email || '',
            eskiz_password: '',
            smsmaster_api_key: '',
            smsmaster_devices: d.smsmaster_devices || '',
            smsmaster_use_random: d.smsmaster_use_random !== false,
          });
        });
        fetch('/api/automation/templates', { headers: H() }).then(r=>r.json()).then(setTemplates);
        fetch('/api/automation/rules',     { headers: H() }).then(r=>r.json()).then(setRules);
        fetch('/api/stages',               { headers: H() }).then(r=>r.json()).then(d => setStages(d.stages||[]));
      }, []);

      // SMS Master balans va qurilmalar — provider tanlanganda va API kalit mavjud bo'lsa
      useEffect(() => {
        if (smsForm.provider !== 'smsmaster') { setSmBalance(null); setSmDevices([]); return; }
        if (!smsSettings.smsmaster_configured) return;
        fetch('/api/sms-master/balance', { headers: H() }).then(r=>r.json()).then(d => setSmBalance(d.balance ?? null)).catch(()=>{});
        fetch('/api/sms-master/devices', { headers: H() }).then(r=>r.json()).then(d => setSmDevices(Array.isArray(d.devices) ? d.devices : [])).catch(()=>{});
      }, [smsForm.provider, smsSettings.smsmaster_configured]);

      useEffect(() => {
        if (tab === 'logs') fetch('/api/automation/logs', { headers: H() }).then(r=>r.json()).then(setLogs);
      }, [tab]);

      const saveSms = async (e) => {
        e.preventDefault(); setSmsSaving(true);
        const d = await api('POST', '/api/automation/sms-settings', smsForm);
        setSmsSaving(false);
        if (d.success) flash('✅ SMS sozlamalari saqlandi');
        else flash('❌ ' + (d.error||'Xato'));
      };

      const testSms = async () => {
        setSmsTesting(true);
        const d = await api('POST', '/api/automation/sms-settings/test');
        setSmsTesting(false);
        flash(d.success ? '✅ ' + d.message : '❌ ' + (d.error||'Xato'));
      };

      const saveTpl = async (e) => {
        e.preventDefault();
        const { id, ...body } = tplModal;
        const d = id
          ? await api('PUT',  `/api/automation/templates/${id}`, body)
          : await api('POST', '/api/automation/templates', body);
        if (d.error) return flash('❌ ' + d.error);
        setTplModal(null);
        fetch('/api/automation/templates', { headers: H() }).then(r=>r.json()).then(setTemplates);
        flash('✅ Shablon saqlandi');
      };

      const deleteTpl = async (id) => {
        if (!window.confirm('Shablonni o\'chirish?')) return;
        await api('DELETE', `/api/automation/templates/${id}`);
        setTemplates(prev => prev.filter(t => t.id !== id));
      };

      const saveRule = async (e) => {
        e.preventDefault();
        const { id, ...body } = ruleModal;
        const d = id
          ? await api('PUT',  `/api/automation/rules/${id}`, body)
          : await api('POST', '/api/automation/rules', body);
        if (d.error) return flash('❌ ' + d.error);
        setRuleModal(null);
        fetch('/api/automation/rules', { headers: H() }).then(r=>r.json()).then(setRules);
        flash('✅ Qoida saqlandi');
      };

      const toggleRule = async (rule) => {
        await api('PUT', `/api/automation/rules/${rule.id}`, { is_active: !rule.is_active });
        setRules(prev => prev.map(r => r.id === rule.id ? {...r, is_active: !r.is_active} : r));
      };

      const deleteRule = async (id) => {
        if (!window.confirm('Qoidani o\'chirish?')) return;
        await api('DELETE', `/api/automation/rules/${id}`);
        setRules(prev => prev.filter(r => r.id !== id));
      };

      const VARS = ['{ism}','{telefon}','{menejer}','{bosqich}','{region}','{sana}'];

      const cardStyle = { background:'var(--bg-surface)', border:'1px solid var(--outline-variant)', borderRadius:'12px', padding:'20px', marginBottom:'14px' };
      const tabStyle  = (active) => ({
        padding:'8px 18px', borderRadius:'8px', cursor:'pointer', fontSize:'13px', fontWeight:600,
        background: active ? 'var(--primary-container)' : 'transparent',
        color: active ? '#fff' : 'var(--text-secondary)',
        border: 'none'
      });
      const inputStyle = { width:'100%', padding:'9px 12px', borderRadius:'8px', border:'1px solid var(--outline-variant)', background:'var(--bg-base)', color:'var(--text-main)', fontSize:'13px', boxSizing:'border-box' };
      // Flat select — brauzerning yaltiroq chrome'isiz (appearance:none + o'z chevron)
      const selectStyle = {
        ...inputStyle,
        appearance:'none', WebkitAppearance:'none', MozAppearance:'none',
        paddingRight:'34px', cursor:'pointer',
        backgroundImage:'url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'8\' viewBox=\'0 0 12 8\' fill=\'none\'%3E%3Cpath d=\'M1 1l5 5 5-5\' stroke=\'%238a8f98\' stroke-width=\'1.6\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E")',
        backgroundRepeat:'no-repeat', backgroundPosition:'right 12px center',
      };
      // Sarlavha ichida ishlatiladigan Material Symbols ikonka
      const HIcon = ({ name, size=18 }) => (
        <span className="material-symbols-outlined" style={{fontSize:size+'px', verticalAlign:'middle', marginRight:'6px'}}>{name}</span>
      );

      return (
        <div style={{padding:'24px', maxWidth:'900px'}}>
          <h2 style={{fontSize:'20px', fontWeight:700, marginBottom:'4px'}}>Avtomatizatsiya</h2>
          <p style={{color:'var(--text-muted)', fontSize:'13px', marginBottom:'20px'}}>SMS avtomatik yuborish qoidalari va shablonlari</p>

          {msg && (
            <div style={{padding:'10px 16px', borderRadius:'8px', marginBottom:'16px', fontSize:'13px',
              background: msg.startsWith('✅') ? 'rgba(90,223,129,0.1)' : 'rgba(255,80,80,0.1)',
              color: msg.startsWith('✅') ? 'var(--success)' : 'var(--danger)',
              border: `1px solid ${msg.startsWith('✅') ? 'rgba(90,223,129,0.3)' : 'rgba(255,80,80,0.3)'}`
            }}>{msg}</div>
          )}

          {/* Tabs */}
          <div style={{display:'flex', gap:'6px', marginBottom:'20px', background:'var(--bg-surface)', padding:'6px', borderRadius:'10px', width:'fit-content', border:'1px solid var(--outline-variant)'}}>
            {[['settings','settings','SMS Sozlamalar'],['templates','description','Shablonlar'],['rules','rule','Qoidalar'],['logs','history','Loglar']].map(([v,ic,label]) => (
              <button key={v} style={tabStyle(tab===v)} onClick={()=>setTab(v)}>
                <span className="material-symbols-outlined" style={{fontSize:'15px',verticalAlign:'middle',marginRight:'5px'}}>{ic}</span>{label}
              </button>
            ))}
          </div>

          {/* ── SMS Settings ── */}
          {tab === 'settings' && (
            <div>
              {/* Provider picker */}
              <div style={cardStyle}>
                <div style={{fontWeight:600, marginBottom:'12px', fontSize:'15px'}}>
                  <span className="material-symbols-outlined" style={{fontSize:'18px',verticalAlign:'middle',marginRight:'6px'}}>hub</span>
                  SMS Provider
                </div>
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px'}}>
                  {[
                    { id:'eskiz',     title:'Eskiz.uz',   sub:'Bulut xizmati, sender 4546', ic:'cloud' },
                    { id:'smsmaster', title:'SMS Master', sub:'O\'z Android SIM orqali',   ic:'smartphone' },
                  ].map(opt => {
                    const active = smsForm.provider === opt.id;
                    return (
                      <div key={opt.id}
                        onClick={()=>setSmsForm({...smsForm, provider: opt.id})}
                        style={{
                          padding:'14px', borderRadius:'10px', cursor:'pointer',
                          background: active ? 'rgba(90,223,129,0.08)' : 'var(--bg-base)',
                          border:`1px solid ${active ? 'var(--success)' : 'var(--outline-variant)'}`,
                          display:'flex', alignItems:'center', gap:'12px', transition:'0.15s',
                        }}>
                        <span className="material-symbols-outlined" style={{fontSize:'24px', color: active ? 'var(--success)' : 'var(--text-muted)'}}>{opt.ic}</span>
                        <div style={{flex:1}}>
                          <div style={{fontWeight:600, fontSize:'14px'}}>{opt.title}</div>
                          <div style={{fontSize:'11px', color:'var(--text-muted)', marginTop:'2px'}}>{opt.sub}</div>
                        </div>
                        {active && <span className="material-symbols-outlined" style={{fontSize:'20px', color:'var(--success)'}}>check_circle</span>}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Eskiz sozlamalari */}
              {smsForm.provider === 'eskiz' && (
                <div style={cardStyle}>
                  <div style={{fontWeight:600, marginBottom:'16px', fontSize:'15px'}}><HIcon name="cloud" />Eskiz.uz Hisob</div>
                  <form onSubmit={saveSms}>
                    <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px', marginBottom:'14px'}}>
                      <div>
                        <div style={{fontSize:'12px', color:'var(--text-muted)', marginBottom:'5px'}}>Email</div>
                        <input style={inputStyle} type="email" placeholder="eskiz@example.com"
                          value={smsForm.eskiz_email} onChange={e=>setSmsForm({...smsForm,eskiz_email:e.target.value})} required />
                      </div>
                      <div>
                        <div style={{fontSize:'12px', color:'var(--text-muted)', marginBottom:'5px'}}>Parol</div>
                        <input style={inputStyle} type="password" placeholder={smsSettings.has_password ? '••••• (o\'zgartirish uchun kiriting)' : 'Parol'}
                          value={smsForm.eskiz_password} onChange={e=>setSmsForm({...smsForm,eskiz_password:e.target.value})} />
                      </div>
                    </div>
                    <div style={{display:'flex', gap:'10px'}}>
                      <button type="submit" className="btn-primary" style={{padding:'9px 20px'}} disabled={smsSaving}>
                        {smsSaving ? 'Saqlanmoqda...' : (<><span className="material-symbols-outlined" style={{fontSize:'16px',verticalAlign:'middle',marginRight:'5px'}}>save</span>Saqlash</>)}
                      </button>
                      <button type="button" className="btn-outline" style={{padding:'9px 20px'}} onClick={testSms} disabled={smsTesting}>
                        {smsTesting ? 'Tekshirilmoqda...' : (<><span className="material-symbols-outlined" style={{fontSize:'16px',verticalAlign:'middle',marginRight:'5px'}}>power</span>Ulanishni tekshirish</>)}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* SMS Master sozlamalari */}
              {smsForm.provider === 'smsmaster' && (
                <>
                  <div style={cardStyle}>
                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'16px'}}>
                      <div style={{fontWeight:600, fontSize:'15px'}}><HIcon name="smartphone" />SMS Master (smsmaster.uz)</div>
                      {smBalance !== null && (
                        <div style={{fontSize:'12px', padding:'4px 10px', borderRadius:'12px', background:'rgba(90,223,129,0.15)', color:'var(--success)', fontWeight:600}}>
                          Balans: {smBalance}
                        </div>
                      )}
                    </div>
                    <form onSubmit={saveSms}>
                      <div style={{marginBottom:'12px'}}>
                        <div style={{fontSize:'12px', color:'var(--text-muted)', marginBottom:'5px'}}>API Kalit</div>
                        <input style={inputStyle} type="password"
                          placeholder={smsSettings.smsmaster_configured ? '••••• (o\'zgartirish uchun yangi kalit kiriting)' : 'smsmaster.uz → API sahifasidan oling'}
                          value={smsForm.smsmaster_api_key}
                          onChange={e=>setSmsForm({...smsForm, smsmaster_api_key: e.target.value})} />
                        <div style={{fontSize:'11px', color:'var(--text-muted)', marginTop:'4px'}}>
                          <a href="https://smsmaster.uz/api.php" target="_blank" rel="noreferrer" style={{color:'var(--primary)'}}>smsmaster.uz/api.php</a> — "API Key" bo'limidan nusxa oling
                        </div>
                      </div>

                      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px', marginBottom:'12px'}}>
                        <div>
                          <div style={{fontSize:'12px', color:'var(--text-muted)', marginBottom:'5px'}}>Qurilma (Device) — ixt.</div>
                          <select style={selectStyle}
                            value={smsForm.smsmaster_devices || ''}
                            onChange={e=>setSmsForm({...smsForm, smsmaster_devices: e.target.value})}>
                            <option value="">— Barchasidan avtomatik —</option>
                            {smDevices.map(d => (
                              <option key={d.ID || d.id} value={String(d.ID || d.id)}>
                                {(d.name || d.model || d.brand || 'Device') + (d.online === false ? ' (offline)' : '')}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div style={{display:'flex', alignItems:'flex-end'}}>
                          <label style={{display:'flex', alignItems:'center', gap:'8px', fontSize:'13px', cursor:'pointer'}}>
                            <input type="checkbox"
                              checked={smsForm.smsmaster_use_random !== false}
                              onChange={e=>setSmsForm({...smsForm, smsmaster_use_random: e.target.checked})} />
                            <span>Tasodifiy qurilma tanlash</span>
                          </label>
                        </div>
                      </div>

                      <div style={{display:'flex', gap:'10px'}}>
                        <button type="submit" className="btn-primary" style={{padding:'9px 20px'}} disabled={smsSaving}>
                          {smsSaving ? 'Saqlanmoqda...' : (<><span className="material-symbols-outlined" style={{fontSize:'16px',verticalAlign:'middle',marginRight:'5px'}}>save</span>Saqlash</>)}
                        </button>
                        <button type="button" className="btn-outline" style={{padding:'9px 20px'}} onClick={testSms} disabled={smsTesting}>
                          {smsTesting ? 'Tekshirilmoqda...' : (<><span className="material-symbols-outlined" style={{fontSize:'16px',verticalAlign:'middle',marginRight:'5px'}}>power</span>Ulanishni tekshirish</>)}
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Webhook URL — foydalanuvchi smsmaster.uz'ga yopishtirishi uchun */}
                  <div style={{...cardStyle, background:'rgba(59,130,246,0.06)', border:'1px solid rgba(59,130,246,0.25)'}}>
                    <div style={{fontWeight:600, marginBottom:'10px', fontSize:'13px', display:'flex', alignItems:'center', gap:'6px'}}>
                      <span className="material-symbols-outlined" style={{fontSize:'16px'}}>webhook</span>
                      Kiruvchi SMS webhook URL
                    </div>
                    <div style={{fontSize:'12px', color:'var(--text-muted)', marginBottom:'8px'}}>
                      Bu URL ni <a href="https://smsmaster.uz/api.php" target="_blank" rel="noreferrer" style={{color:'var(--primary)'}}>smsmaster.uz/api.php</a> → "Add WebHook for received messages" bo'limiga kiritib saqlang. Kirgan har SMS avtomatik mos lead chatga tushadi.
                    </div>
                    <div style={{display:'flex', gap:'8px', alignItems:'center'}}>
                      <code style={{flex:1, padding:'8px 12px', background:'var(--bg-base)', borderRadius:'8px', fontSize:'11px', color:'var(--text-main)', border:'1px solid var(--outline-variant)', wordBreak:'break-all'}}>
                        {(typeof window !== 'undefined' ? window.location.origin : 'https://mizon-crm.uz')}/api/webhook/smsmaster?company_id={_companyId || '<company_id>'}
                      </code>
                      <button type="button" className="btn-outline" style={{padding:'8px 12px', fontSize:'12px', flexShrink:0}}
                        onClick={()=>{
                          const url = `${window.location.origin}/api/webhook/smsmaster?company_id=${_companyId || ''}`;
                          navigator.clipboard?.writeText(url).then(()=>flash('✅ Nusxalandi'));
                        }}>
                        <span className="material-symbols-outlined" style={{fontSize:'14px',verticalAlign:'middle'}}>content_copy</span>
                      </button>
                    </div>
                    <div style={{fontSize:'11px', color:'var(--text-muted)', marginTop:'8px'}}>
                      HMAC-SHA256 imzo <code style={{color:'var(--primary)'}}>X-SG-Signature</code> header'i orqali tasdiqlanadi — noto'g'ri imzoli so'rovlar rad etiladi.
                    </div>
                  </div>
                </>
              )}

              <div style={{...cardStyle, background:'rgba(90,223,129,0.05)', border:'1px solid rgba(90,223,129,0.2)'}}>
                <div style={{fontWeight:600, marginBottom:'10px', fontSize:'13px'}}><HIcon name="data_object" size={15} />Shablon o'zgaruvchilari</div>
                <div style={{display:'flex', flexWrap:'wrap', gap:'8px'}}>
                  {VARS.map(v => (
                    <code key={v} style={{background:'var(--surface-variant)', padding:'4px 10px', borderRadius:'6px', fontSize:'12px', color:'var(--primary)'}}>{v}</code>
                  ))}
                </div>
                <div style={{fontSize:'12px', color:'var(--text-muted)', marginTop:'8px'}}>
                  Shablon xabarlarida ushbu o'zgaruvchilardan foydalaning — yuborishda avtomatik almashtiriladi.
                </div>
              </div>
            </div>
          )}

          {/* ── Templates ── */}
          {tab === 'templates' && (
            <div>
              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'16px'}}>
                <div style={{fontWeight:600}}>Shablonlar ({templates.length})</div>
                <button className="btn-primary" style={{padding:'8px 16px', fontSize:'13px'}}
                  onClick={()=>setTplModal({name:'', message:''})}>+ Yangi shablon</button>
              </div>
              {templates.length === 0 && <div style={{color:'var(--text-muted)', fontSize:'13px', textAlign:'center', padding:'40px'}}>Hali shablon yo'q</div>}
              {templates.map(t => (
                <div key={t.id} style={cardStyle}>
                  <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start'}}>
                    <div>
                      <div style={{fontWeight:600, marginBottom:'6px'}}>{t.name}</div>
                      <div style={{fontSize:'13px', color:'var(--text-secondary)', whiteSpace:'pre-wrap', lineHeight:1.5}}>{t.message}</div>
                    </div>
                    <div style={{display:'flex', gap:'8px', flexShrink:0, marginLeft:'12px'}}>
                      <button className="btn-outline" style={{padding:'5px 12px', fontSize:'12px'}}
                        onClick={()=>setTplModal({id:t.id, name:t.name, message:t.message})}>Tahrirlash</button>
                      <button className="btn-outline" style={{padding:'5px 12px', fontSize:'12px', color:'var(--danger)', borderColor:'var(--danger)'}}
                        onClick={()=>deleteTpl(t.id)}>O'chirish</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── Rules ── */}
          {tab === 'rules' && (
            <div>
              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'16px'}}>
                <div style={{fontWeight:600}}>Qoidalar ({rules.length})</div>
                <button className="btn-primary" style={{padding:'8px 16px', fontSize:'13px'}}
                  onClick={()=>setRuleModal({name:'', trigger_type:'lead_created', action_type:'sms', template_id:'', stage_filter:''})}>+ Yangi qoida</button>
              </div>
              {rules.length === 0 && <div style={{color:'var(--text-muted)', fontSize:'13px', textAlign:'center', padding:'40px'}}>Hali qoida yo'q</div>}
              {rules.map(r => (
                <div key={r.id} style={{...cardStyle, opacity: r.is_active ? 1 : 0.55}}>
                  <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                    <div style={{flex:1}}>
                      <div style={{display:'flex', alignItems:'center', gap:'10px', marginBottom:'6px'}}>
                        <span style={{fontWeight:600}}>{r.name}</span>
                        <span style={{fontSize:'11px', padding:'2px 8px', borderRadius:'20px',
                          background: r.is_active ? 'rgba(90,223,129,0.15)' : 'var(--surface-variant)',
                          color: r.is_active ? 'var(--success)' : 'var(--text-muted)'}}>
                          {r.is_active ? '● Faol' : '○ Nofaol'}
                        </span>
                      </div>
                      <div style={{fontSize:'12px', color:'var(--text-muted)', display:'flex', gap:'16px', flexWrap:'wrap'}}>
                        <span>⚡ {TRIGGERS.find(t=>t.value===r.trigger_type)?.label || r.trigger_type}</span>
                        <span>{ACTION_TYPES.find(a=>a.value===(r.action_type||'sms'))?.label || r.action_type}</span>
                        <span>📝 {r.template_name || '—'}</span>
                        {r.stage_filter && <span>🎯 Bosqich #{r.stage_filter}</span>}
                      </div>
                    </div>
                    <div style={{display:'flex', gap:'8px'}}>
                      <button className="btn-outline" style={{padding:'5px 12px', fontSize:'12px'}} onClick={()=>toggleRule(r)}>
                        {r.is_active ? 'O\'chirish' : 'Yoqish'}
                      </button>
                      <button className="btn-outline" style={{padding:'5px 12px', fontSize:'12px'}}
                        onClick={()=>setRuleModal({id:r.id, name:r.name, trigger_type:r.trigger_type, action_type:r.action_type||'sms', template_id:String(r.template_id||''), stage_filter:r.stage_filter||''})}>
                        Tahrirlash
                      </button>
                      <button className="btn-outline" style={{padding:'5px 12px', fontSize:'12px', color:'var(--danger)', borderColor:'var(--danger)'}}
                        onClick={()=>deleteRule(r.id)}>O'chirish</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── Logs ── */}
          {tab === 'logs' && (
            <div>
              <div style={{fontWeight:600, marginBottom:'16px'}}>SMS Tarixi ({logs.length})</div>
              {logs.length === 0 && <div style={{color:'var(--text-muted)', fontSize:'13px', textAlign:'center', padding:'40px'}}>Hali log yo'q</div>}
              <div style={{overflowX:'auto'}}>
                <table style={{width:'100%', borderCollapse:'collapse', fontSize:'13px'}}>
                  <thead>
                    <tr style={{borderBottom:'1px solid var(--outline-variant)', color:'var(--text-muted)'}}>
                      <th style={{padding:'8px 12px', textAlign:'left', fontWeight:600}}>Vaqt</th>
                      <th style={{padding:'8px 12px', textAlign:'left', fontWeight:600}}>Lead</th>
                      <th style={{padding:'8px 12px', textAlign:'left', fontWeight:600}}>Telefon</th>
                      <th style={{padding:'8px 12px', textAlign:'left', fontWeight:600}}>Qoida</th>
                      <th style={{padding:'8px 12px', textAlign:'left', fontWeight:600}}>Holat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map(l => (
                      <tr key={l.id} style={{borderBottom:'1px solid var(--outline-variant)'}}>
                        <td style={{padding:'8px 12px', color:'var(--text-muted)', whiteSpace:'nowrap'}}>
                          {new Date(l.created_at).toLocaleString('uz-UZ')}
                        </td>
                        <td style={{padding:'8px 12px'}}>{l.lead_name||'—'}</td>
                        <td style={{padding:'8px 12px'}}>{l.phone}</td>
                        <td style={{padding:'8px 12px', color:'var(--text-secondary)'}}>{l.rule_name||'—'}</td>
                        <td style={{padding:'8px 12px'}}>
                          <span style={{padding:'2px 8px', borderRadius:'20px', fontSize:'11px',
                            background: l.status==='sent' ? 'rgba(90,223,129,0.15)' : 'rgba(255,80,80,0.15)',
                            color: l.status==='sent' ? 'var(--success)' : 'var(--danger)'}}>
                            {l.status==='sent' ? '✓ Yuborildi' : '✗ Xato'}
                          </span>
                          {l.error_msg && <div style={{fontSize:'11px', color:'var(--danger)', marginTop:'2px'}}>{l.error_msg}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Template Modal ── */}
          {tplModal && (
            <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.6)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:'20px'}}
              onClick={e=>{if(e.target===e.currentTarget)setTplModal(null);}}>
              <div style={{background:'var(--bg-surface)',borderRadius:'14px',padding:'24px',width:'100%',maxWidth:'520px',border:'1px solid var(--outline-variant)'}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'18px'}}>
                  <div style={{fontWeight:700,fontSize:'16px'}}>{tplModal.id ? 'Shablonni tahrirlash' : 'Yangi shablon'}</div>
                  <button onClick={()=>setTplModal(null)} style={{background:'none',border:'none',fontSize:'20px',cursor:'pointer',color:'var(--text-muted)'}}>✕</button>
                </div>
                <form onSubmit={saveTpl}>
                  <div style={{marginBottom:'12px'}}>
                    <div style={{fontSize:'12px',color:'var(--text-muted)',marginBottom:'5px'}}>Shablon nomi</div>
                    <input style={inputStyle} placeholder="Masalan: Yangi lead SMS" value={tplModal.name}
                      onChange={e=>setTplModal({...tplModal,name:e.target.value})} required />
                  </div>
                  <div style={{marginBottom:'12px'}}>
                    <div style={{fontSize:'12px',color:'var(--text-muted)',marginBottom:'5px'}}>Xabar matni</div>
                    <textarea style={{...inputStyle,height:'120px',resize:'vertical'}} placeholder="Salom {ism}! Sizning arizangiz qabul qilindi."
                      value={tplModal.message} onChange={e=>setTplModal({...tplModal,message:e.target.value})} required />
                    <div style={{fontSize:'11px',color:'var(--text-muted)',marginTop:'4px'}}>
                      O'zgaruvchilar: {VARS.join(' ')}
                    </div>
                  </div>
                  <div style={{display:'flex',gap:'10px',justifyContent:'flex-end'}}>
                    <button type="button" className="btn-outline" style={{padding:'9px 20px'}} onClick={()=>setTplModal(null)}>Bekor</button>
                    <button type="submit" className="btn-primary" style={{padding:'9px 20px'}}>Saqlash</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ── Rule Modal ── */}
          {ruleModal && (
            <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.6)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:'20px'}}
              onClick={e=>{if(e.target===e.currentTarget)setRuleModal(null);}}>
              <div style={{background:'var(--bg-surface)',borderRadius:'14px',padding:'24px',width:'100%',maxWidth:'480px',border:'1px solid var(--outline-variant)'}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'18px'}}>
                  <div style={{fontWeight:700,fontSize:'16px'}}>{ruleModal.id ? 'Qoidani tahrirlash' : 'Yangi qoida'}</div>
                  <button onClick={()=>setRuleModal(null)} style={{background:'none',border:'none',fontSize:'20px',cursor:'pointer',color:'var(--text-muted)'}}>✕</button>
                </div>
                <form onSubmit={saveRule}>
                  <div style={{marginBottom:'12px'}}>
                    <div style={{fontSize:'12px',color:'var(--text-muted)',marginBottom:'5px'}}>Qoida nomi</div>
                    <input style={inputStyle} placeholder="Masalan: Yangi lead SMS yuborish" value={ruleModal.name}
                      onChange={e=>setRuleModal({...ruleModal,name:e.target.value})} required />
                  </div>
                  <div style={{marginBottom:'12px'}}>
                    <div style={{fontSize:'12px',color:'var(--text-muted)',marginBottom:'5px'}}>Trigger (qachon ishlaydi)</div>
                    <select style={selectStyle} value={ruleModal.trigger_type} onChange={e=>setRuleModal({...ruleModal,trigger_type:e.target.value})}>
                      {TRIGGERS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  <div style={{marginBottom:'12px'}}>
                    <div style={{fontSize:'12px',color:'var(--text-muted)',marginBottom:'5px'}}>Amal (nima qiladi)</div>
                    <select style={selectStyle} value={ruleModal.action_type||'sms'} onChange={e=>setRuleModal({...ruleModal,action_type:e.target.value})}>
                      {ACTION_TYPES.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                    </select>
                  </div>
                  {ruleModal.trigger_type === 'stage_changed' && (
                    <div style={{marginBottom:'12px'}}>
                      <div style={{fontSize:'12px',color:'var(--text-muted)',marginBottom:'5px'}}>Bosqich filtri (ixtiyoriy)</div>
                      <select style={selectStyle} value={ruleModal.stage_filter||''} onChange={e=>setRuleModal({...ruleModal,stage_filter:e.target.value})}>
                        <option value="">Barcha bosqichlar</option>
                        {stages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                  )}
                  <div style={{marginBottom:'16px'}}>
                    <div style={{fontSize:'12px',color:'var(--text-muted)',marginBottom:'5px'}}>SMS Shablon</div>
                    <select style={selectStyle} value={ruleModal.template_id} onChange={e=>setRuleModal({...ruleModal,template_id:e.target.value})} required>
                      <option value="">— Shablon tanlang —</option>
                      {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </div>
                  <div style={{display:'flex',gap:'10px',justifyContent:'flex-end'}}>
                    <button type="button" className="btn-outline" style={{padding:'9px 20px'}} onClick={()=>setRuleModal(null)}>Bekor</button>
                    <button type="submit" className="btn-primary" style={{padding:'9px 20px'}}>Saqlash</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      );
    };

    // ===== MARKETING ANALYTICS MODULE (fully functional, localStorage) =====
    const MarketingModule = () => {
      // Kompaniya ID ni sessiyadan olamiz — localStorage kalitini izolyatsiya qilish uchun
      const _mktSession = (() => { try { return JSON.parse(localStorage.getItem('mizon_session')||'{}'); } catch{return {};} })();
      const _cid = _mktSession.companyId || 'local';
      const CAMP_KEY = `mizon_campaigns_${_cid}`;
      const TG_KEY   = `mizon_tg_${_cid}`;
      const _mktToken = localStorage.getItem('mizon_token');
      const _mktAuth  = _mktToken ? {'Content-Type':'application/json','Authorization':'Bearer '+_mktToken} : {'Content-Type':'application/json'};
      // Server-da saqlash uchun avtomatik debouncer
      const _mktExtraRef = React.useRef({}); // backend'dan kelgan extra_settings nusxasi
      const _mktSaveTimer = React.useRef(null);
      const _mktLoaded   = React.useRef(false);
      const saveMktToServer = (next) => {
        if (!_mktToken || !_mktLoaded.current) return;
        clearTimeout(_mktSaveTimer.current);
        _mktSaveTimer.current = setTimeout(async () => {
          try {
            // Yozishdan oldin serverdagi eng so'nggi holatni olamiz — aks holda boshqa
            // modullar (masalan Karta Maydonlari) yozgan kalitlar o'chib ketadi.
            const g = await fetch('/api/company/settings', {headers:_mktAuth});
            let extra = g.ok ? ((await g.json())?.extra_settings ?? {}) : {};
            if (typeof extra === 'string') { try { extra = JSON.parse(extra); } catch { extra = {}; } }
            if (!extra || typeof extra !== 'object') extra = {};
            const merged = {...extra, marketing: next};
            _mktExtraRef.current = merged;
            await fetch('/api/company/settings', {method:'PUT', headers:_mktAuth, body:JSON.stringify({extra_settings: merged})});
          } catch {}
        }, 600);
      };

      // ── Facebook kampaniyalar ──────────────────────────────────────────────────
      const [campaigns, setCampaigns] = useState(() => {
        try { return JSON.parse(localStorage.getItem(CAMP_KEY)||'[]'); } catch{return [];}
      });
      useEffect(() => {
        localStorage.setItem(CAMP_KEY, JSON.stringify(campaigns));
        saveMktToServer({campaigns, tgChannels: JSON.parse(localStorage.getItem(TG_KEY)||'[]')});
      }, [campaigns]);
      // Birinchi mount'da serverdan yuklash
      useEffect(() => {
        if (!_mktToken) { _mktLoaded.current = true; return; }
        fetch('/api/company/settings', {headers:_mktAuth})
          .then(r => r.ok ? r.json() : null)
          .then(d => {
            let extra = d?.extra_settings ?? {};
            if (typeof extra === 'string') { try { extra = JSON.parse(extra); } catch { extra = {}; } }
            if (!extra || typeof extra !== 'object') extra = {};
            _mktExtraRef.current = extra;
            const mkt = extra.marketing || {};
            if (Array.isArray(mkt.campaigns) && mkt.campaigns.length) setCampaigns(mkt.campaigns);
            if (Array.isArray(mkt.tgChannels) && mkt.tgChannels.length) setTgChannels(mkt.tgChannels);
          })
          .catch(()=>{})
          .finally(() => { _mktLoaded.current = true; });
      }, []);

      const [showNew,    setShowNew]    = useState(false);
      const [editBudget, setEditBudget] = useState(null); // {id, val}
      const [editSpent,  setEditSpent]  = useState(null); // {id, val}
      const [editLeads,  setEditLeads]  = useState(null); // {id, val}
      const [newC, setNewC] = useState({name:'', budget:'', reach:''});

      const toggleStatus = (id) => setCampaigns(prev => prev.map(c => c.id===id?{...c,status:c.status==='active'?'paused':'active'}:c));
      const deleteCamp   = (id) => { if(window.confirm("Kampaniyani o'chirishni tasdiqlaysizmi?")) setCampaigns(prev=>prev.filter(c=>c.id!==id)); };
      const saveBudget   = () => { if(!editBudget) return; setCampaigns(prev=>prev.map(c=>c.id===editBudget.id?{...c,budget:Number(editBudget.val)||c.budget}:c)); setEditBudget(null); };
      const saveSpent    = () => { if(!editSpent)  return; setCampaigns(prev=>prev.map(c=>{ if(c.id!==editSpent.id) return c; const spent=Number(editSpent.val)||0; return {...c,spent,cpl:c.leads?Math.round(spent/c.leads):0}; })); setEditSpent(null); };
      const saveLeads    = () => { if(!editLeads)  return; setCampaigns(prev=>prev.map(c=>{ if(c.id!==editLeads.id) return c; const leads=Number(editLeads.val)||0; return {...c,leads,cpl:leads?Math.round(c.spent/leads):0}; })); setEditLeads(null); };
      const addCampaign  = () => {
        if(!newC.name||!newC.budget) return alert("Kampaniya nomi va byudjetni kiriting!");
        setCampaigns(prev=>[...prev,{id:'c_'+Date.now(),name:newC.name,status:'active',budget:Number(newC.budget),spent:0,leads:0,cpl:0,reach:Number(newC.reach)||0}]);
        setNewC({name:'',budget:'',reach:''}); setShowNew(false);
      };

      // ── Telegram kanallar ─────────────────────────────────────────────────────
      const [tgChannels, setTgChannels] = useState(() => {
        try { return JSON.parse(localStorage.getItem(TG_KEY)||'[]'); } catch{return [];}
      });
      useEffect(() => {
        localStorage.setItem(TG_KEY, JSON.stringify(tgChannels));
        saveMktToServer({campaigns, tgChannels});
      }, [tgChannels]);

      const [showNewTg, setShowNewTg] = useState(false);
      const [newTg, setNewTg] = useState({name:'', subscribers:'', posts:'', reach:'', clicks:'', joinRate:''});
      const [editTg, setEditTg] = useState(null); // full channel object being edited

      const addTgChannel = () => {
        if(!newTg.name) return alert("Kanal nomini kiriting!");
        setTgChannels(prev=>[...prev,{id:'t_'+Date.now(),name:newTg.name,subscribers:Number(newTg.subscribers)||0,posts:Number(newTg.posts)||0,reach:Number(newTg.reach)||0,clicks:Number(newTg.clicks)||0,joinRate:newTg.joinRate||''}]);
        setNewTg({name:'',subscribers:'',posts:'',reach:'',clicks:'',joinRate:''}); setShowNewTg(false);
      };
      const saveTgEdit = () => {
        if(!editTg) return;
        setTgChannels(prev=>prev.map(ch=>ch.id===editTg.id?{...editTg,subscribers:Number(editTg.subscribers)||0,posts:Number(editTg.posts)||0,reach:Number(editTg.reach)||0,clicks:Number(editTg.clicks)||0}:ch));
        setEditTg(null);
      };
      const deleteTg = (id) => { if(window.confirm("Kanalni o'chirishni tasdiqlaysizmi?")) setTgChannels(prev=>prev.filter(ch=>ch.id!==id)); };

      // ── Hisoblar ──────────────────────────────────────────────────────────────
      const fmt    = n => n>=1000000?(n/1000000).toFixed(1)+'M':n>=1000?(n/1000).toFixed(0)+'K':String(n);
      const fmtSum = n => new Intl.NumberFormat('ru-RU').format(n)+" so'm";

      const totLeads = campaigns.reduce((s,c)=>s+c.leads,0);
      const totSpent = campaigns.reduce((s,c)=>s+c.spent,0);
      const avgCPL   = totLeads ? Math.round(totSpent/totLeads) : 0;
      const actCount = campaigns.filter(c=>c.status==='active').length;

      // ── Inline editor helper ──────────────────────────────────────────────────
      const InlineEdit = ({editState, setEdit, onSave, label}) => editState ? (
        <span>
          <input type="number" autoFocus style={{background:'var(--surface-variant)',border:'1px solid var(--border-hover)',borderRadius:'4px',padding:'1px 6px',color:'var(--text-main)',fontSize:'11px',width:'100px'}}
            value={editState.val} onChange={e=>setEdit({...editState,val:e.target.value})}
            onKeyDown={e=>{if(e.key==='Enter')onSave();if(e.key==='Escape')setEdit(null);}} />
          <button onClick={onSave} style={{marginLeft:'4px',fontSize:'11px',background:'var(--primary-container)',color:'#fff',border:'none',borderRadius:'4px',padding:'2px 7px',cursor:'pointer'}}>✓</button>
          <button onClick={()=>setEdit(null)} style={{marginLeft:'3px',fontSize:'11px',background:'transparent',border:'none',color:'var(--text-muted)',cursor:'pointer'}}>✕</button>
        </span>
      ) : (
        <span>{label} <button onClick={()=>setEdit({id:editState?.id, val:''})} style={{fontSize:'10px',background:'transparent',border:'none',color:'var(--text-muted)',cursor:'pointer',padding:'0 3px',verticalAlign:'middle'}}>✎</button></span>
      );

      return (
        <div>
          <div className="mod-header">
            <div>
              <div className="mod-title">Marketing Analitika</div>
              <div className="mod-sub">Facebook Ads kampaniyalar va Telegram kanal boshqaruvi</div>
            </div>
            <button className="btn-primary" onClick={()=>setShowNew(!showNew)}><Ico n="plus" s={14}/> Yangi Kampaniya</button>
          </div>

          {/* Yangi kampaniya formasi */}
          {showNew && (
            <div className="card" style={{marginBottom:'16px', background:'rgba(24,119,242,0.04)', border:'1px solid rgba(24,119,242,0.25)'}}>
              <div style={{fontWeight:600, fontSize:'14px', marginBottom:'14px', color:'#1877F2'}}>Yangi Facebook Kampaniya</div>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr auto', gap:'10px', alignItems:'end'}}>
                <div>
                  <span className="label-sm">Kampaniya nomi</span>
                  <input className="input-base" style={{marginBottom:0}} placeholder="Yoz aksiyasi..." value={newC.name} onChange={e=>setNewC({...newC,name:e.target.value})} />
                </div>
                <div>
                  <span className="label-sm">Byudjet (so'm)</span>
                  <input type="number" className="input-base" style={{marginBottom:0}} placeholder="1000000" value={newC.budget} onChange={e=>setNewC({...newC,budget:e.target.value})} />
                </div>
                <div>
                  <span className="label-sm">Qamrov (taxmin)</span>
                  <input type="number" className="input-base" style={{marginBottom:0}} placeholder="10000" value={newC.reach} onChange={e=>setNewC({...newC,reach:e.target.value})} />
                </div>
                <div style={{display:'flex', gap:'8px', paddingBottom:'1px'}}>
                  <button className="btn-primary" onClick={addCampaign}>Qo'shish</button>
                  <button className="btn-outline" onClick={()=>setShowNew(false)}>✕</button>
                </div>
              </div>
            </div>
          )}

          {/* Umumiy statistika */}
          <div className="stat-mini-grid">
            {[
              {label:"Faol kampaniyalar", val:actCount,         color:'#01a750'},
              {label:"Jami leadlar",       val:totLeads,         color:'var(--text-main)'},
              {label:"Sarflandi",          val:fmtSum(totSpent), color:'#f59e0b'},
              {label:"O'rtacha CPL",       val:fmtSum(avgCPL),  color:'#3b82f6'},
            ].map((m,i) => (
              <div key={i} className="stat-mini">
                <div className="stat-mini-label">{m.label}</div>
                <div className="stat-mini-value" style={{color:m.color, fontSize:i>=2?'16px':'26px', lineHeight:i>=2?1.4:1, marginTop:i>=2?'4px':0}}>{m.val}</div>
              </div>
            ))}
          </div>

          {/* ── Facebook Ads ── */}
          <div style={{marginBottom:'24px'}}>
            <div style={{display:'flex', alignItems:'center', gap:'10px', marginBottom:'14px'}}>
              <div style={{width:'32px', height:'32px', background:'#1877F2', borderRadius:'8px', display:'flex', alignItems:'center', justifyContent:'center'}}>
                <span style={{color:'#fff', fontWeight:900, fontSize:'15px', fontFamily:'Georgia,serif'}}>f</span>
              </div>
              <h3 style={{fontSize:'15px', fontWeight:700}}>Facebook Ads Kampaniyalar</h3>
              <span style={{fontSize:'11px', color:'var(--text-muted)', marginLeft:'auto'}}>{campaigns.length} ta kampaniya</span>
            </div>

            {campaigns.length === 0 ? (
              <div className="card" style={{textAlign:'center', padding:'40px', color:'var(--text-muted)'}}>
                <span className="material-symbols-outlined" style={{fontSize:'40px', opacity:0.3, display:'block', marginBottom:'10px'}}>campaign</span>
                Kampaniya yo'q. "Yangi Kampaniya" tugmasini bosing.
              </div>
            ) : (
              <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                {campaigns.map(c => {
                  const pct = c.budget > 0 ? Math.min(100, Math.round(c.spent/c.budget*100)) : 0;
                  return (
                    <div key={c.id} className="card" style={{padding:'16px 20px'}}>
                      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'14px'}}>
                        <div style={{display:'flex', alignItems:'center', gap:'10px'}}>
                          <span style={{fontWeight:700, fontSize:'14px'}}>{c.name}</span>
                          <span style={{padding:'3px 9px', borderRadius:'20px', fontSize:'10px', fontWeight:700, textTransform:'uppercase',
                            background:c.status==='active'?'rgba(1,167,80,0.12)':'rgba(245,158,11,0.1)',
                            color:c.status==='active'?'#01a750':'#f59e0b',
                            border:`1px solid ${c.status==='active'?'rgba(1,167,80,0.3)':'rgba(245,158,11,0.3)'}`}}>
                            {c.status==='active'?'Faol':"To'xtatildi"}
                          </span>
                        </div>
                        <div style={{display:'flex', gap:'6px'}}>
                          <button className="btn-outline" style={{padding:'5px 12px', fontSize:'11px'}} onClick={()=>toggleStatus(c.id)}>
                            {c.status==='active'?"To'xtatish":'Ishga tushirish'}
                          </button>
                          <button className="btn-danger" style={{padding:'5px 9px', fontSize:'12px'}} onClick={()=>deleteCamp(c.id)}>✕</button>
                        </div>
                      </div>

                      {/* Metrikalar */}
                      <div style={{display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:'10px', marginBottom:'12px'}}>
                        {[
                          {label:'Leadlar',  val:c.leads,           color:'var(--accent)'},
                          {label:'CPL',      val:fmtSum(c.cpl),     color:'var(--text-main)'},
                          {label:'Qamrov',   val:fmt(c.reach),      color:'#3b82f6'},
                          {label:'Byudjet %',val:pct+'%',           color:pct>=90?'#ef4444':pct>=70?'#f59e0b':'#01a750'},
                        ].map((s,i) => (
                          <div key={i} style={{textAlign:'center', padding:'9px', background:'var(--bg-base)', borderRadius:'7px', border:'1px solid var(--border-light)'}}>
                            <div style={{fontSize:'16px', fontWeight:700, color:s.color}}>{s.val}</div>
                            <div style={{fontSize:'10px', color:'var(--text-muted)', marginTop:'2px', textTransform:'uppercase', letterSpacing:'0.05em'}}>{s.label}</div>
                          </div>
                        ))}
                      </div>

                      {/* Byudjet va sarfni inline tahrirlash */}
                      <div>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'5px', flexWrap:'wrap', gap:'4px'}}>
                          <span style={{fontSize:'11px', color:'var(--text-muted)'}}>
                            Sarflandi:{' '}
                            {editSpent?.id===c.id ? (
                              <span>
                                <input type="number" autoFocus style={{background:'var(--surface-variant)',border:'1px solid var(--border-hover)',borderRadius:'4px',padding:'1px 6px',color:'var(--text-main)',fontSize:'11px',width:'100px'}}
                                  value={editSpent.val} onChange={e=>setEditSpent({...editSpent,val:e.target.value})}
                                  onKeyDown={e=>{if(e.key==='Enter')saveSpent();if(e.key==='Escape')setEditSpent(null);}} />
                                <button onClick={saveSpent} style={{marginLeft:'4px',fontSize:'11px',background:'var(--primary-container)',color:'#fff',border:'none',borderRadius:'4px',padding:'2px 7px',cursor:'pointer'}}>✓</button>
                                <button onClick={()=>setEditSpent(null)} style={{marginLeft:'3px',fontSize:'11px',background:'transparent',border:'none',color:'var(--text-muted)',cursor:'pointer'}}>✕</button>
                              </span>
                            ) : (
                              <span>{fmtSum(c.spent)} <button onClick={()=>setEditSpent({id:c.id,val:c.spent})} style={{fontSize:'10px',background:'transparent',border:'none',color:'var(--text-muted)',cursor:'pointer',padding:'0 3px',verticalAlign:'middle'}}>✎</button></span>
                            )}
                            {' / '}
                            {editBudget?.id===c.id ? (
                              <span>
                                <input type="number" autoFocus style={{background:'var(--surface-variant)',border:'1px solid var(--border-hover)',borderRadius:'4px',padding:'1px 6px',color:'var(--text-main)',fontSize:'11px',width:'100px'}}
                                  value={editBudget.val} onChange={e=>setEditBudget({...editBudget,val:e.target.value})}
                                  onKeyDown={e=>{if(e.key==='Enter')saveBudget();if(e.key==='Escape')setEditBudget(null);}} />
                                <button onClick={saveBudget} style={{marginLeft:'4px',fontSize:'11px',background:'var(--primary-container)',color:'#fff',border:'none',borderRadius:'4px',padding:'2px 7px',cursor:'pointer'}}>✓</button>
                                <button onClick={()=>setEditBudget(null)} style={{marginLeft:'3px',fontSize:'11px',background:'transparent',border:'none',color:'var(--text-muted)',cursor:'pointer'}}>✕</button>
                              </span>
                            ) : (
                              <span>{fmtSum(c.budget)} <button onClick={()=>setEditBudget({id:c.id,val:c.budget})} style={{fontSize:'10px',background:'transparent',border:'none',color:'var(--text-muted)',cursor:'pointer',padding:'0 3px',verticalAlign:'middle'}}>✎</button></span>
                            )}
                            {' | Leadlar: '}
                            {editLeads?.id===c.id ? (
                              <span>
                                <input type="number" autoFocus style={{background:'var(--surface-variant)',border:'1px solid var(--border-hover)',borderRadius:'4px',padding:'1px 6px',color:'var(--text-main)',fontSize:'11px',width:'70px'}}
                                  value={editLeads.val} onChange={e=>setEditLeads({...editLeads,val:e.target.value})}
                                  onKeyDown={e=>{if(e.key==='Enter')saveLeads();if(e.key==='Escape')setEditLeads(null);}} />
                                <button onClick={saveLeads} style={{marginLeft:'4px',fontSize:'11px',background:'var(--primary-container)',color:'#fff',border:'none',borderRadius:'4px',padding:'2px 7px',cursor:'pointer'}}>✓</button>
                                <button onClick={()=>setEditLeads(null)} style={{marginLeft:'3px',fontSize:'11px',background:'transparent',border:'none',color:'var(--text-muted)',cursor:'pointer'}}>✕</button>
                              </span>
                            ) : (
                              <span>{c.leads} <button onClick={()=>setEditLeads({id:c.id,val:c.leads})} style={{fontSize:'10px',background:'transparent',border:'none',color:'var(--text-muted)',cursor:'pointer',padding:'0 3px',verticalAlign:'middle'}}>✎</button></span>
                            )}
                          </span>
                          <span style={{fontSize:'11px', fontWeight:700, color:pct>=90?'#ef4444':pct>=70?'#f59e0b':'var(--text-muted)'}}>{pct}%</span>
                        </div>
                        <div className="budget-bar" style={{height:'6px'}}>
                          <div className="budget-bar-fill" style={{width:pct+'%', background:pct>=90?'#ef4444':pct>=70?'#f59e0b':'#1877F2', transition:'width 0.4s ease'}}></div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Telegram Kanallar ── */}
          <div>
            <div style={{display:'flex', alignItems:'center', gap:'10px', marginBottom:'14px'}}>
              <div style={{width:'32px', height:'32px', background:'#0088cc', borderRadius:'8px', display:'flex', alignItems:'center', justifyContent:'center'}}>
                <span className="material-symbols-outlined" style={{fontSize:'16px', color:'#fff'}}>send</span>
              </div>
              <h3 style={{fontSize:'15px', fontWeight:700}}>Telegram Kanallar</h3>
              <button className="btn-outline" style={{marginLeft:'auto', padding:'5px 12px', fontSize:'12px'}} onClick={()=>setShowNewTg(!showNewTg)}>
                <Ico n="plus" s={13}/> Kanal qo'shish
              </button>
            </div>

            {/* Yangi kanal formasi */}
            {showNewTg && (
              <div className="card" style={{marginBottom:'14px', background:'rgba(0,136,204,0.04)', border:'1px solid rgba(0,136,204,0.25)'}}>
                <div style={{fontWeight:600, fontSize:'13px', marginBottom:'12px', color:'#0088cc'}}>Yangi Telegram Kanal</div>
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'10px', marginBottom:'10px'}}>
                  <div>
                    <span className="label-sm">Kanal nomi</span>
                    <input className="input-base" style={{marginBottom:0}} placeholder="@kompaniya_uz" value={newTg.name} onChange={e=>setNewTg({...newTg,name:e.target.value})} />
                  </div>
                  <div>
                    <span className="label-sm">Obunachi soni</span>
                    <input type="number" className="input-base" style={{marginBottom:0}} placeholder="5000" value={newTg.subscribers} onChange={e=>setNewTg({...newTg,subscribers:e.target.value})} />
                  </div>
                  <div>
                    <span className="label-sm">Bu oy qo'shildi</span>
                    <input className="input-base" style={{marginBottom:0}} placeholder="+120 bu oy" value={newTg.joinRate} onChange={e=>setNewTg({...newTg,joinRate:e.target.value})} />
                  </div>
                  <div>
                    <span className="label-sm">Postlar soni</span>
                    <input type="number" className="input-base" style={{marginBottom:0}} placeholder="20" value={newTg.posts} onChange={e=>setNewTg({...newTg,posts:e.target.value})} />
                  </div>
                  <div>
                    <span className="label-sm">Qamrov</span>
                    <input type="number" className="input-base" style={{marginBottom:0}} placeholder="15000" value={newTg.reach} onChange={e=>setNewTg({...newTg,reach:e.target.value})} />
                  </div>
                  <div>
                    <span className="label-sm">Kliklar</span>
                    <input type="number" className="input-base" style={{marginBottom:0}} placeholder="800" value={newTg.clicks} onChange={e=>setNewTg({...newTg,clicks:e.target.value})} />
                  </div>
                </div>
                <div style={{display:'flex', gap:'8px'}}>
                  <button className="btn-primary" onClick={addTgChannel}>Saqlash</button>
                  <button className="btn-outline" onClick={()=>setShowNewTg(false)}>Bekor</button>
                </div>
              </div>
            )}

            {/* Tahrirlash modali */}
            {editTg && (
              <div className="login-overlay">
                <div className="modal-box" style={{maxWidth:'480px'}}>
                  <div style={{fontWeight:700, fontSize:'15px', marginBottom:'16px'}}>Kanalni tahrirlash</div>
                  <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px', marginBottom:'14px'}}>
                    {[
                      {label:'Kanal nomi',    key:'name',        type:'text',   ph:'@kanal_uz'},
                      {label:'Obunachi',      key:'subscribers', type:'number', ph:'5000'},
                      {label:'Bu oy (+/-)',   key:'joinRate',    type:'text',   ph:'+120 bu oy'},
                      {label:'Postlar',       key:'posts',       type:'number', ph:'20'},
                      {label:'Qamrov',        key:'reach',       type:'number', ph:'15000'},
                      {label:'Kliklar',       key:'clicks',      type:'number', ph:'800'},
                    ].map(f=>(
                      <div key={f.key}>
                        <span className="label-sm">{f.label}</span>
                        <input type={f.type} className="input-base" style={{marginBottom:0}} placeholder={f.ph} value={editTg[f.key]||''} onChange={e=>setEditTg({...editTg,[f.key]:e.target.value})} />
                      </div>
                    ))}
                  </div>
                  <div style={{display:'flex', gap:'8px'}}>
                    <button className="btn-primary" onClick={saveTgEdit}>Saqlash</button>
                    <button className="btn-outline" onClick={()=>setEditTg(null)}>Bekor</button>
                  </div>
                </div>
              </div>
            )}

            {tgChannels.length === 0 ? (
              <div className="card" style={{textAlign:'center', padding:'40px', color:'var(--text-muted)'}}>
                <span className="material-symbols-outlined" style={{fontSize:'40px', opacity:0.3, display:'block', marginBottom:'10px'}}>send</span>
                Telegram kanal qo'shilmagan. "Kanal qo'shish" tugmasini bosing.
              </div>
            ) : (
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'14px'}}>
                {tgChannels.map(ch => (
                  <div key={ch.id} className="card">
                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'16px'}}>
                      <div>
                        <div style={{fontWeight:700, fontSize:'15px', color:'#0088cc'}}>{ch.name}</div>
                        {ch.joinRate && <div style={{fontSize:'11px', color:'#01a750', marginTop:'3px', fontWeight:600}}>{ch.joinRate}</div>}
                      </div>
                      <div style={{display:'flex', gap:'6px', alignItems:'center'}}>
                        <span style={{background:'rgba(0,136,204,0.12)', color:'#0088cc', padding:'3px 10px', borderRadius:'20px', fontSize:'10px', fontWeight:700, border:'1px solid rgba(0,136,204,0.3)'}}>FAOL</span>
                        <button className="btn-outline" style={{padding:'4px 8px', fontSize:'11px'}} onClick={()=>setEditTg({...ch})}>✎</button>
                        <button className="btn-danger" style={{padding:'4px 8px', fontSize:'11px'}} onClick={()=>deleteTg(ch.id)}>✕</button>
                      </div>
                    </div>
                    <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'8px'}}>
                      {[
                        {label:'Obunachi', val:fmt(ch.subscribers), color:'var(--text-main)', icon:'group'},
                        {label:'Postlar',  val:ch.posts,            color:'var(--text-main)', icon:'article'},
                        {label:'Qamrov',   val:fmt(ch.reach),       color:'#0088cc',          icon:'visibility'},
                        {label:'Kliklar',  val:fmt(ch.clicks),      color:'#01a750',          icon:'ads_click'},
                      ].map((s,i) => (
                        <div key={i} style={{padding:'12px', background:'var(--bg-base)', borderRadius:'8px', border:'1px solid var(--border-light)', display:'flex', alignItems:'center', gap:'10px'}}>
                          <span className="material-symbols-outlined" style={{fontSize:'18px', color:s.color, opacity:0.7}}>{s.icon}</span>
                          <div>
                            <div style={{fontSize:'18px', fontWeight:700, color:s.color, lineHeight:1}}>{s.val}</div>
                            <div style={{fontSize:'10px', color:'var(--text-muted)', marginTop:'2px', textTransform:'uppercase', letterSpacing:'0.05em'}}>{s.label}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    };

    // ===== SUPER ADMIN PANEL =====
    // ── Billing yordamchilari ───────────────────────────────────────────────
    const billMoney = (n) => { try { return Number(n||0).toLocaleString('ru-RU'); } catch { return String(n||0); } };
    const billDate  = (d) => d ? new Date(d).toLocaleDateString('ru-RU') : '—';
    const billPeriod = (p) => p === 'year' ? 'yillik' : 'oylik';
    const billStatusStyle = (s) => ({
      paid:      {bg:'rgba(1,167,80,0.12)',   c:'#01a750',          t:"To'langan"},
      active:    {bg:'rgba(1,167,80,0.12)',   c:'#01a750',          t:'Faol'},
      pending:   {bg:'rgba(245,158,11,0.14)', c:'#d97706',          t:'Kutilmoqda'},
      trial:     {bg:'rgba(59,130,246,0.12)', c:'#3b82f6',          t:'Sinov'},
      expired:   {bg:'rgba(239,68,68,0.1)',   c:'#ef4444',          t:'Muddati tugagan'},
      failed:    {bg:'rgba(239,68,68,0.1)',   c:'#ef4444',          t:'Xato'},
      cancelled: {bg:'var(--surface-variant)',c:'var(--text-muted)',t:'Bekor qilingan'},
    }[s] || {bg:'var(--surface-variant)', c:'var(--text-muted)', t:s||'—'});
    const BillBadge = ({s}) => { const st = billStatusStyle(s); return (
      <span style={{padding:'3px 10px', borderRadius:'20px', fontSize:'11px', fontWeight:700, background:st.bg, color:st.c}}>{st.t}</span>
    ); };

    // ── BillingAdmin — SUPERADMIN uchun obuna/to'lov boshqaruvi ───────────────
    const BillingAdmin = () => {
      const token = localStorage.getItem('mizon_token');
      const H = {'Content-Type':'application/json','Authorization':'Bearer '+token};
      const [tab,       setTab]       = useState('plans'); // plans | subs | invoices
      const [plans,     setPlans]     = useState([]);
      const [subs,      setSubs]      = useState([]);
      const [invoices,  setInvoices]  = useState([]);
      const [companies, setCompanies] = useState([]);
      const [msg,       setMsg]       = useState('');
      const [planForm,  setPlanForm]  = useState({name:'', price:'', period:'month', call_limit:'', user_limit:'', lead_limit:''});
      const [editPlanId,setEditPlanId]= useState(null);
      const [assignForm,setAssignForm]= useState({company_id:'', plan_id:'', duration_months:''});

      const flash = (m) => { setMsg(m); setTimeout(()=>setMsg(''), 3500); };
      const loadPlans     = () => fetch('/api/billing/plans',         {headers:H}).then(r=>r.json()).then(d=>setPlans(Array.isArray(d)?d:[]));
      const loadSubs      = () => fetch('/api/billing/subscriptions', {headers:H}).then(r=>r.json()).then(d=>setSubs(Array.isArray(d)?d:[]));
      const loadInvoices  = () => fetch('/api/billing/invoices',      {headers:H}).then(r=>r.json()).then(d=>setInvoices(Array.isArray(d)?d:[]));
      const loadCompanies = () => fetch('/api/superadmin/companies',  {headers:H}).then(r=>r.json()).then(d=>setCompanies(Array.isArray(d)?d:[]));

      useEffect(() => { loadPlans(); loadSubs(); loadInvoices(); loadCompanies(); }, []);

      const savePlan = async (e) => {
        e.preventDefault();
        if (!planForm.name || planForm.price === '') return flash('❌ Nom va narx majburiy');
        const body = {
          name: planForm.name, price: Number(planForm.price)||0, period: planForm.period,
          call_limit: planForm.call_limit==='' ? null : Number(planForm.call_limit),
          user_limit: planForm.user_limit==='' ? null : Number(planForm.user_limit),
          lead_limit: planForm.lead_limit==='' ? null : Number(planForm.lead_limit),
        };
        const r = await fetch(editPlanId ? `/api/billing/plans/${editPlanId}` : '/api/billing/plans',
          {method: editPlanId?'PUT':'POST', headers:H, body:JSON.stringify(body)});
        const d = await r.json();
        if (!r.ok) return flash('❌ '+(d.error||'Xato'));
        flash('✅ Tarif saqlandi');
        setPlanForm({name:'', price:'', period:'month', call_limit:'', user_limit:'', lead_limit:''});
        setEditPlanId(null); loadPlans();
      };
      const editPlan = (p) => { setEditPlanId(p.id); setPlanForm({name:p.name, price:p.price, period:p.period||'month', call_limit:p.call_limit??'', user_limit:p.user_limit??'', lead_limit:p.lead_limit??''}); };
      const cancelEdit = () => { setEditPlanId(null); setPlanForm({name:'', price:'', period:'month', call_limit:'', user_limit:'', lead_limit:''}); };
      const delPlan = async (p) => {
        if (!window.confirm(`"${p.name}" tarifini o'chirasizmi?`)) return;
        const r = await fetch(`/api/billing/plans/${p.id}`, {method:'DELETE', headers:H});
        const d = await r.json();
        flash(d.deactivated ? "⚠️ Tarif obunada ishlatilgani uchun deaktiv qilindi" : '✅ Tarif o\'chirildi');
        loadPlans();
      };
      const togglePlan = async (p) => { await fetch(`/api/billing/plans/${p.id}`, {method:'PUT', headers:H, body:JSON.stringify({is_active:!p.is_active})}); loadPlans(); };

      const assignPlan = async (e) => {
        e.preventDefault();
        if (!assignForm.company_id || !assignForm.plan_id) return flash('❌ Kompaniya va tarifni tanlang');
        const body = {
          company_id: Number(assignForm.company_id),
          plan_id: Number(assignForm.plan_id),
          duration_months: assignForm.duration_months ? Number(assignForm.duration_months) : null,
        };
        const r = await fetch('/api/billing/subscriptions', {method:'POST', headers:H, body:JSON.stringify(body)});
        const d = await r.json();
        if (!r.ok) return flash('❌ '+(d.error||'Xato'));
        flash(assignForm.duration_months ? '✅ Tarif biriktirildi va darhol faollashtirildi' : '✅ Tarif biriktirildi va pending hisob-faktura yaratildi');
        setAssignForm({company_id:'', plan_id:'', duration_months:''}); loadSubs(); loadInvoices(); setTab(assignForm.duration_months ? 'subs' : 'invoices');
      };
      const newInvoice = async (companyId) => {
        const r = await fetch('/api/billing/invoices', {method:'POST', headers:H, body:JSON.stringify({company_id:companyId})});
        const d = await r.json();
        if (!r.ok) return flash('❌ '+(d.error||'Xato'));
        flash('✅ Yangi hisob-faktura yaratildi'); loadInvoices(); setTab('invoices');
      };
      const payInvoice = async (inv) => {
        if (!window.confirm(`${billMoney(inv.amount)} UZS — to'landi deb belgilansinmi?\nObuna ${billDate(inv.period_end)} gacha uzaytiriladi.`)) return;
        const r = await fetch(`/api/billing/invoices/${inv.id}/pay`, {method:'PUT', headers:H, body:JSON.stringify({payment_method:'manual'})});
        const d = await r.json();
        if (!r.ok) return flash('❌ '+(d.error||'Xato'));
        flash('✅ To\'lov qabul qilindi, obuna uzaytirildi'); loadSubs(); loadInvoices();
      };

      return (
        <div>
          {msg && <div style={{background:msg.startsWith('✅')?'rgba(1,167,80,0.12)':(msg.startsWith('⚠️')?'rgba(245,158,11,0.12)':'rgba(239,68,68,0.1)'), border:'1px solid var(--outline-variant)', borderRadius:'8px', padding:'10px 16px', fontSize:'13px', marginBottom:'16px'}}>{msg}</div>}

          {/* Sub-tab nav */}
          <div style={{display:'flex', gap:'8px', marginBottom:'20px'}}>
            {[['plans','💳 Tariflar'],['subs','📅 Obunalar'],['invoices','🧾 Hisob-fakturalar']].map(([v,label]) => (
              <button key={v} className={tab===v?'btn-primary':'btn-outline'} style={{padding:'7px 16px', fontSize:'13px'}} onClick={()=>setTab(v)}>{label}</button>
            ))}
          </div>

          {/* ── TARIFLAR ── */}
          {tab === 'plans' && (
            <div style={{display:'grid', gridTemplateColumns:'340px 1fr', gap:'20px', alignItems:'start'}}>
              <form onSubmit={savePlan} className="card" style={{padding:'20px', display:'flex', flexDirection:'column', gap:'12px'}}>
                <div style={{fontWeight:700, fontSize:'15px'}}>{editPlanId ? '✏️ Tarifni tahrirlash' : '➕ Yangi tarif'}</div>
                <div><span className="label-sm">Tarif nomi *</span><input className="input-base" style={{marginBottom:0}} placeholder="Pro" value={planForm.name} onChange={e=>setPlanForm({...planForm,name:e.target.value})} required /></div>
                <div><span className="label-sm">Narx (UZS) *</span><input className="input-base" style={{marginBottom:0}} type="number" min="0" placeholder="500000" value={planForm.price} onChange={e=>setPlanForm({...planForm,price:e.target.value})} required /></div>
                <div><span className="label-sm">Davr</span>
                  <select className="input-base" style={{marginBottom:0}} value={planForm.period} onChange={e=>setPlanForm({...planForm,period:e.target.value})}>
                    <option value="month">Oylik</option><option value="year">Yillik</option>
                  </select>
                </div>
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'8px'}}>
                  <div><span className="label-sm">Qo'ng'iroq</span><input className="input-base" style={{marginBottom:0}} type="number" min="0" placeholder="∞" value={planForm.call_limit} onChange={e=>setPlanForm({...planForm,call_limit:e.target.value})} /></div>
                  <div><span className="label-sm">Xodim</span><input className="input-base" style={{marginBottom:0}} type="number" min="0" placeholder="∞" value={planForm.user_limit} onChange={e=>setPlanForm({...planForm,user_limit:e.target.value})} /></div>
                  <div><span className="label-sm">Lead</span><input className="input-base" style={{marginBottom:0}} type="number" min="0" placeholder="∞" value={planForm.lead_limit} onChange={e=>setPlanForm({...planForm,lead_limit:e.target.value})} /></div>
                </div>
                <div style={{fontSize:'11px', color:'var(--text-muted)'}}>Bo'sh limit = cheksiz</div>
                <div style={{display:'flex', gap:'8px'}}>
                  <button className="btn-primary" type="submit" style={{flex:1, padding:'10px'}}>{editPlanId?'💾 Saqlash':'➕ Qo\'shish'}</button>
                  {editPlanId && <button className="btn-outline" type="button" style={{padding:'10px 16px'}} onClick={cancelEdit}>Bekor</button>}
                </div>
              </form>

              <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                {plans.length === 0 && <div style={{textAlign:'center', padding:'40px', color:'var(--text-muted)'}}>Hali tarif yo'q. Chapdan birinchisini qo'shing.</div>}
                {plans.map(p => (
                  <div key={p.id} className="card" style={{padding:'16px 20px', display:'flex', justifyContent:'space-between', alignItems:'center', gap:'12px', opacity:p.is_active?1:0.55}}>
                    <div>
                      <div style={{fontWeight:700, fontSize:'15px'}}>{p.name} {!p.is_active && <span style={{fontSize:'11px', color:'var(--text-muted)'}}>(nofaol)</span>}</div>
                      <div style={{fontSize:'13px', color:'var(--primary)', fontWeight:700, marginTop:'2px'}}>{billMoney(p.price)} UZS <span style={{color:'var(--text-muted)', fontWeight:400}}>/ {billPeriod(p.period)}</span></div>
                      <div style={{fontSize:'12px', color:'var(--text-muted)', marginTop:'4px', display:'flex', gap:'12px'}}>
                        <span>📞 {p.call_limit ?? '∞'}</span><span>👥 {p.user_limit ?? '∞'}</span><span>📋 {p.lead_limit ?? '∞'}</span>
                      </div>
                    </div>
                    <div style={{display:'flex', gap:'6px'}}>
                      <button className="btn-outline" style={{padding:'5px 12px', fontSize:'11px'}} onClick={()=>togglePlan(p)}>{p.is_active?'⛔ Nofaol':'✅ Faol'}</button>
                      <button className="btn-outline" style={{padding:'5px 12px', fontSize:'11px'}} onClick={()=>editPlan(p)}>✏️</button>
                      <button className="btn-danger"  style={{padding:'5px 12px', fontSize:'11px'}} onClick={()=>delPlan(p)}>🗑️</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── OBUNALAR ── */}
          {tab === 'subs' && (
            <div>
              <form onSubmit={assignPlan} className="card" style={{padding:'16px 20px', display:'grid', gridTemplateColumns:'1fr 1fr 1fr auto', gap:'12px', alignItems:'end', marginBottom:'18px'}}>
                <div><span className="label-sm">Kompaniya</span>
                  <select className="input-base" style={{marginBottom:0}} value={assignForm.company_id} onChange={e=>setAssignForm({...assignForm,company_id:e.target.value})} required>
                    <option value="">— Kompaniyani tanlang —</option>
                    {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div><span className="label-sm">Tarif</span>
                  <select className="input-base" style={{marginBottom:0}} value={assignForm.plan_id} onChange={e=>setAssignForm({...assignForm,plan_id:e.target.value})} required>
                    <option value="">— Tarifni tanlang —</option>
                    {plans.filter(p=>p.is_active).map(p => <option key={p.id} value={p.id}>{p.name} — {billMoney(p.price)} UZS/{billPeriod(p.period)}</option>)}
                  </select>
                </div>
                <div><span className="label-sm">Muddat</span>
                  <select className="input-base" style={{marginBottom:0}} value={assignForm.duration_months} onChange={e=>setAssignForm({...assignForm,duration_months:e.target.value})}>
                    <option value="">Standart (to'lov kutiladi)</option>
                    <option value="1">1 oy (faollashtirish)</option>
                    <option value="3">3 oy</option>
                    <option value="6">6 oy</option>
                    <option value="12">1 yil</option>
                    <option value="24">2 yil</option>
                  </select>
                </div>
                <button className="btn-primary" type="submit" style={{padding:'10px 18px'}}>Biriktirish</button>
              </form>

              <div className="card" style={{padding:0, overflow:'hidden'}}>
                <table><thead><tr><th>Kompaniya</th><th>Tarif</th><th>Holat</th><th>Tugaydi</th><th>Bloklash sanasi</th><th>Kompaniya</th><th></th></tr></thead>
                  <tbody>
                    {subs.length===0 && <tr><td colSpan={7} style={{textAlign:'center', padding:'30px', color:'var(--text-muted)'}}>Obunalar yo'q</td></tr>}
                    {subs.map(s => (
                      <tr key={s.id} style={s.is_overdue?{background:'rgba(239,68,68,0.05)'}:undefined}>
                        <td style={{fontWeight:600}}>{s.company_name}</td>
                        <td>{s.plan_name ? <>{s.plan_name} <span style={{color:'var(--text-muted)', fontSize:'11px'}}>({billMoney(s.plan_price)} UZS)</span></> : <span style={{opacity:0.4}}>—</span>}</td>
                        <td><BillBadge s={s.status} /></td>
                        <td style={{fontSize:'12px', color:s.is_overdue?'#ef4444':'var(--text-secondary)', fontWeight:s.is_overdue?700:400}}>{billDate(s.expires_at)}</td>
                        <td style={{fontSize:'12px', color:'var(--text-muted)'}}>{billDate(s.grace_until)}</td>
                        <td>{s.company_active ? <span style={{color:'#01a750', fontSize:'12px', fontWeight:600}}>Faol</span> : <span style={{color:'#ef4444', fontSize:'12px', fontWeight:600}}>Bloklangan</span>}</td>
                        <td><button className="btn-outline" style={{padding:'4px 10px', fontSize:'11px'}} onClick={()=>newInvoice(s.company_id)} disabled={!s.plan_id}>🧾 Faktura</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── HISOB-FAKTURALAR ── */}
          {tab === 'invoices' && (
            <div className="card" style={{padding:0, overflow:'hidden'}}>
              <table><thead><tr><th>Kompaniya</th><th>Summa</th><th>Holat</th><th>Davr</th><th>To'langan</th><th></th></tr></thead>
                <tbody>
                  {invoices.length===0 && <tr><td colSpan={6} style={{textAlign:'center', padding:'30px', color:'var(--text-muted)'}}>Hisob-fakturalar yo'q</td></tr>}
                  {invoices.map(i => (
                    <tr key={i.id}>
                      <td style={{fontWeight:600}}>{i.company_name}</td>
                      <td style={{fontWeight:700}}>{billMoney(i.amount)} {i.currency}</td>
                      <td><BillBadge s={i.status} /></td>
                      <td style={{fontSize:'12px', color:'var(--text-muted)'}}>{billDate(i.period_start)} – {billDate(i.period_end)}</td>
                      <td style={{fontSize:'12px', color:'var(--text-muted)'}}>{i.paid_at ? billDate(i.paid_at) : <span style={{opacity:0.4}}>—</span>}</td>
                      <td>{i.status==='pending' && <button className="btn-primary" style={{padding:'4px 12px', fontSize:'11px'}} onClick={()=>payInvoice(i)}>✅ To'landi</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      );
    };

    // ── BillingCEO — CEO uchun o'z obunasi (faqat o'qish) ─────────────────────
    const BillingCEO = () => {
      const token = localStorage.getItem('mizon_token');
      const H = {'Authorization':'Bearer '+token};
      const [data, setData] = useState({subscription:null, invoices:[]});
      const [loading, setLoading] = useState(true);

      useEffect(() => {
        fetch('/api/billing/me', {headers:H}).then(r=>r.json())
          .then(d => { setData(d && typeof d==='object' ? d : {subscription:null, invoices:[]}); setLoading(false); })
          .catch(() => setLoading(false));
      }, []);

      if (loading) return <div style={{textAlign:'center', padding:'60px', color:'var(--text-muted)'}}>Yuklanmoqda...</div>;
      const sub = data.subscription;
      const overdue = sub && sub.expires_at && new Date(sub.expires_at) < new Date();

      return (
        <div style={{maxWidth:'820px'}}>
          {/* Obuna kartasi */}
          {!sub ? (
            <div className="card" style={{padding:'30px', textAlign:'center', color:'var(--text-muted)'}}>
              <div style={{fontSize:'34px', marginBottom:'10px'}}>💳</div>
              <div style={{fontWeight:600, fontSize:'15px', marginBottom:'6px'}}>Obuna biriktirilmagan</div>
              <div style={{fontSize:'13px'}}>Tarif tanlash uchun administrator bilan bog'laning.</div>
            </div>
          ) : (
            <div className="card" style={{padding:'24px', marginBottom:'20px', border:overdue?'1px solid rgba(239,68,68,0.4)':undefined}}>
              <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'12px'}}>
                <div>
                  <div style={{fontSize:'12px', color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.5px'}}>Joriy tarif</div>
                  <div style={{fontWeight:800, fontSize:'24px', marginTop:'4px'}}>{sub.plan_name || '—'}</div>
                  <div style={{fontSize:'15px', color:'var(--primary)', fontWeight:700, marginTop:'2px'}}>{billMoney(sub.plan_price)} UZS <span style={{color:'var(--text-muted)', fontWeight:400, fontSize:'13px'}}>/ {billPeriod(sub.plan_period)}</span></div>
                </div>
                <BillBadge s={sub.status} />
              </div>
              <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'12px', marginTop:'20px'}}>
                <div className="stat-mini"><div className="stat-mini-label">Qo'ng'iroq limiti</div><div className="stat-mini-value" style={{fontSize:'18px'}}>{sub.call_limit ?? '∞'}</div></div>
                <div className="stat-mini"><div className="stat-mini-label">Xodim limiti</div><div className="stat-mini-value" style={{fontSize:'18px'}}>{sub.user_limit ?? '∞'}</div></div>
                <div className="stat-mini"><div className="stat-mini-label">Lead limiti</div><div className="stat-mini-value" style={{fontSize:'18px'}}>{sub.lead_limit ?? '∞'}</div></div>
              </div>
              <div style={{marginTop:'18px', padding:'12px 16px', borderRadius:'8px', background:overdue?'rgba(239,68,68,0.08)':'var(--surface-variant)', fontSize:'13px'}}>
                {overdue
                  ? <span style={{color:'#ef4444', fontWeight:600}}>⚠️ Obuna muddati tugagan ({billDate(sub.expires_at)}). To'lov qilinmasa {billDate(sub.grace_until)} dan keyin akkaunt bloklanadi.</span>
                  : <span>✅ Obuna <b>{billDate(sub.expires_at)}</b> gacha amal qiladi.</span>}
              </div>
            </div>
          )}

          {/* Hisob-fakturalar */}
          <div className="card" style={{padding:0, overflow:'hidden'}}>
            <div style={{padding:'14px 20px', borderBottom:'1px solid var(--outline-variant)', fontWeight:600, fontSize:'14px'}}>🧾 To'lovlar tarixi</div>
            <table><thead><tr><th>Summa</th><th>Holat</th><th>Davr</th><th>To'langan sana</th></tr></thead>
              <tbody>
                {(data.invoices||[]).length===0 && <tr><td colSpan={4} style={{textAlign:'center', padding:'24px', color:'var(--text-muted)'}}>Hozircha to'lovlar yo'q</td></tr>}
                {(data.invoices||[]).map(i => (
                  <tr key={i.id}>
                    <td style={{fontWeight:700}}>{billMoney(i.amount)} {i.currency}</td>
                    <td><BillBadge s={i.status} /></td>
                    <td style={{fontSize:'12px', color:'var(--text-muted)'}}>{billDate(i.period_start)} – {billDate(i.period_end)}</td>
                    <td style={{fontSize:'12px', color:'var(--text-muted)'}}>{i.paid_at ? billDate(i.paid_at) : <span style={{opacity:0.4}}>—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    };

    const SuperAdminPanel = ({ authUser, onLogout }) => {
      const [companies,    setCompanies]    = useState([]);
      const [loading,      setLoading]      = useState(true);
      const [view,         setView]         = useState(() => localStorage.getItem('sa_view') || 'list');
      const [selCompany,   setSelCompany]   = useState(null);
      const [compUsers,    setCompUsers]    = useState([]);
      const [showAddUser,  setShowAddUser]  = useState(false);
      const [createForm,   setCreateForm]   = useState({name:'', slug:'', plan_id:'', duration_months:'', call_limit:5, admin_username:'', admin_password:'', admin_email:''});
      const [plans,        setPlans]        = useState([]);
      const [userForm,     setUserForm]     = useState({username:'', password:'', role:'MANAGER', full_name:'', email:''});
      const [msg,          setMsg]          = useState('');
      const [saving,       setSaving]       = useState(false);
      const [lastCreated,  setLastCreated]  = useState(null);
      const [copiedSlug,   setCopiedSlug]   = useState(null);
      const [editUserModal, setEditUserModal] = useState(null);
      const [editUserForm,  setEditUserForm]  = useState({username:'', password:'', role:'MANAGER', full_name:''});
      // Task 4: Settings tab — parol o'zgartirish
      const [saView,        setSaView]        = useState('companies'); // 'companies' | 'settings'
      const [passForm,      setPassForm]      = useState({currentPassword:'', newPassword:'', confirmPassword:'', keyword:''});
      const [passSaving,    setPassSaving]    = useState(false);
      // Task 5: Company edit modal
      const [editCompModal, setEditCompModal] = useState(null); // null | companyObj
      const [editCompForm,  setEditCompForm]  = useState({name:'', slug:'', plan_id:'', duration_months:'', call_limit:5, email:''});
      const [editCompSaving, setEditCompSaving] = useState(false);

      const token = localStorage.getItem('mizon_token');
      const H = {'Content-Type':'application/json','Authorization':'Bearer '+token};

      const flash = (m) => { setMsg(m); setTimeout(()=>setMsg(''), 4000); };

      const MAIN_DOMAIN = 'mizon-crm.uz';
      const companyUrl = (slug) => `https://${slug}.${MAIN_DOMAIN}`;

      const copyUrl = (slug) => {
        const url = companyUrl(slug);
        const done = () => { setCopiedSlug(slug); setTimeout(()=>setCopiedSlug(null), 2200); };
        if (navigator.clipboard) { navigator.clipboard.writeText(url).then(done).catch(done); }
        else { try { const el=document.createElement('textarea'); el.value=url; document.body.appendChild(el); el.select(); document.execCommand('copy'); document.body.removeChild(el); } catch{} done(); }
      };

      // view va selCompany ni localStorage ga saqlash
      useEffect(() => {
        localStorage.setItem('sa_view', view);
        if (view === 'list') localStorage.removeItem('sa_selCompanyId');
      }, [view]);
      useEffect(() => {
        if (selCompany?.id) localStorage.setItem('sa_selCompanyId', String(selCompany.id));
      }, [selCompany]);

      const loadCompanyUsers = async (comp) => {
        const r = await fetch(`/api/superadmin/companies/${comp.id}/users`, {headers:H});
        setCompUsers(await r.json());
      };

      const loadCompanies = async (restoreState = false) => {
        setLoading(true);
        try {
          const r = await fetch('/api/superadmin/companies', {headers:H});
          const d = await r.json();
          const list = Array.isArray(d) ? d : [];
          setCompanies(list);
          // Refresh dan keyin oldingi view ni tiklash
          if (restoreState) {
            const savedView = localStorage.getItem('sa_view') || 'list';
            const savedId   = localStorage.getItem('sa_selCompanyId');
            if (savedView === 'detail' && savedId) {
              const comp = list.find(c => String(c.id) === savedId);
              if (comp) {
                setSelCompany(comp); setView('detail');
                const ru = await fetch(`/api/superadmin/companies/${comp.id}/users`, {headers:H});
                setCompUsers(await ru.json());
              } else { setView('list'); }
            } else if (savedView === 'create') {
              setView('create');
            }
          }
        } catch(e) { flash('Xato: '+e.message); }
        setLoading(false);
      };

      useEffect(() => { loadCompanies(true); }, []);

      // Billing tariflarini yuklash — kompaniya yaratish/tahrirlash formasi uchun
      const loadPlans = async () => {
        try {
          const r = await fetch('/api/billing/plans', {headers:H});
          const d = await r.json();
          setPlans(Array.isArray(d) ? d : []);
        } catch(e) { /* ignore */ }
      };
      useEffect(() => { loadPlans(); }, []);

      // ── Refs: ESC / back-button uchun joriy state ────────────────
      const saRefs = useRef({ view: 'list', showAddUser: false, editUserModal: null });
      useEffect(() => { saRefs.current = { view, showAddUser, editUserModal }; }, [view, showAddUser, editUserModal]);

      // ── Orqaga tugmasi ───────────────────────────────────────────
      useEffect(() => {
        history.pushState({ mizonSA: true }, '', window.location.href);
        const onPop = () => {
          history.pushState({ mizonSA: true }, '', window.location.href);
          const s = saRefs.current;
          if (s.editUserModal)  { setEditUserModal(null); }
          else if (s.showAddUser) { setShowAddUser(false); }
          else if (s.view !== 'list') { setView('list'); }
        };
        window.addEventListener('popstate', onPop);
        return () => window.removeEventListener('popstate', onPop);
      }, []);

      // ── ESC tugmasi ──────────────────────────────────────────────
      useEffect(() => {
        const onKey = (e) => {
          if (e.key !== 'Escape') return;
          if (editUserModal)  { setEditUserModal(null); return; }
          if (showAddUser)    { setShowAddUser(false);  return; }
          if (view !== 'list') { setView('list');       return; }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [view, showAddUser, editUserModal]);

      const createCompany = async (e) => {
        e.preventDefault(); setSaving(true);
        const payload = {
          ...createForm,
          plan_id: createForm.plan_id ? Number(createForm.plan_id) : null,
          duration_months: createForm.duration_months ? Number(createForm.duration_months) : null,
        };
        const r = await fetch('/api/superadmin/companies', {method:'POST', headers:H, body:JSON.stringify(payload)});
        const d = await r.json(); setSaving(false);
        if (!r.ok) return flash('❌ '+d.error);
        setLastCreated({
          ...(d.company || {name:createForm.name, slug:createForm.slug}),
          admin_username: createForm.admin_username,
          admin_email: createForm.admin_email,
        });
        setView('list'); loadCompanies();
        setCreateForm({name:'', slug:'', plan_id:'', duration_months:'', call_limit:5, admin_username:'', admin_password:'', admin_email:''});
      };

      const toggleActive = async (comp) => {
        await fetch(`/api/superadmin/companies/${comp.id}`, {method:'PUT', headers:H, body:JSON.stringify({is_active:!comp.is_active})});
        loadCompanies();
        if (selCompany?.id === comp.id) setSelCompany({...selCompany, is_active:!comp.is_active});
      };

      const deleteCompany = async (comp) => {
        // Task 3: Kalit so'z tekshiruvi
        const keyword = window.prompt(
          `⚠️ "${comp.name}" kompaniyasini O'CHIRISH uchun kalit so'zni kiriting:\n\n` +
          `Bu amalni bekor qilib bo'lmaydi. Barcha leadlar, xodimlar va ma'lumotlar o'chib ketadi!\n\n` +
          `Kalit so'z:`
        );
        if (!keyword) return; // Bekor qilindi
        if (keyword.trim() !== 'tizim') {
          alert('❌ Noto\'g\'ri kalit so\'z. O\'chirish bekor qilindi.');
          return;
        }
        const r = await fetch(`/api/superadmin/companies/${comp.id}`, {
          method:'DELETE', headers:{...H, 'Content-Type':'application/json'},
          body: JSON.stringify({ keyword: 'tizim' }),
        });
        const d = await r.json();
        if (!r.ok) { flash('❌ ' + d.error); return; }
        flash('✅ Kompaniya o\'chirildi');
        loadCompanies(); setView('list');
      };

      const openDetail = async (comp) => {
        setSelCompany(comp); setView('detail');
        await loadCompanyUsers(comp);
      };

      const addUser = async (e) => {
        e.preventDefault(); setSaving(true);
        const r = await fetch(`/api/superadmin/companies/${selCompany.id}/users`, {method:'POST', headers:H, body:JSON.stringify(userForm)});
        const d = await r.json(); setSaving(false);
        if (!r.ok) return flash('❌ '+d.error);
        setShowAddUser(false); setUserForm({username:'', password:'', role:'MANAGER', full_name:''});
        loadCompanyUsers(selCompany);
      };

      const deleteUser = async (uid) => {
        if (!window.confirm("Foydalanuvchini o'chirish?")) return;
        await fetch(`/api/superadmin/users/${uid}`, {method:'DELETE', headers:H});
        loadCompanyUsers(selCompany);
      };

      const openEditUser = (u) => {
        setEditUserForm({ username: u.username, password: '', role: u.role, full_name: u.full_name || '' });
        setEditUserModal(u);
      };

      const submitEditUser = async (e) => {
        e.preventDefault(); setSaving(true);
        const body = { role: editUserForm.role, full_name: editUserForm.full_name };
        if (editUserForm.username && editUserForm.username !== editUserModal.username) body.username = editUserForm.username;
        if (editUserForm.password) body.password = editUserForm.password;
        const r = await fetch(`/api/superadmin/users/${editUserModal.id}`, {method:'PUT', headers:H, body:JSON.stringify(body)});
        const d = await r.json(); setSaving(false);
        if (!r.ok) return flash('❌ ' + d.error);
        flash('✅ Foydalanuvchi yangilandi');
        setEditUserModal(null);
        loadCompanyUsers(selCompany);
      };

      // Task 4: SA parol o'zgartirish
      const changePassword = async (e) => {
        e.preventDefault();
        if (passForm.newPassword !== passForm.confirmPassword)
          return flash('❌ Yangi parollar mos kelmadi');
        if (passForm.keyword !== 'tizim')
          return flash('❌ Noto\'g\'ri kalit so\'z');
        setPassSaving(true);
        const r = await fetch('/api/superadmin/password', {
          method:'PUT', headers:H,
          body: JSON.stringify({ currentPassword:passForm.currentPassword, newPassword:passForm.newPassword, keyword:passForm.keyword })
        });
        const d = await r.json(); setPassSaving(false);
        if (!r.ok) return flash('❌ ' + d.error);
        flash('✅ Parol muvaffaqiyatli o\'zgartirildi');
        setPassForm({currentPassword:'', newPassword:'', confirmPassword:'', keyword:''});
      };

      // Task 5: Company tahrirlash
      const openEditComp = (comp) => {
        setEditCompForm({
          name: comp.name || '',
          slug: comp.slug || '',
          plan_id: comp.plan_id ? String(comp.plan_id) : '',
          duration_months: '',
          call_limit: comp.call_limit || 5,
          email: comp.email || '',
        });
        setEditCompModal(comp);
      };
      const submitEditComp = async (e) => {
        e.preventDefault(); setEditCompSaving(true);
        const payload = {
          ...editCompForm,
          plan_id: editCompForm.plan_id ? Number(editCompForm.plan_id) : null,
          duration_months: editCompForm.duration_months ? Number(editCompForm.duration_months) : null,
        };
        const r = await fetch(`/api/superadmin/companies/${editCompModal.id}`, {
          method:'PUT', headers:{...H, 'Content-Type':'application/json'},
          body: JSON.stringify(payload),
        });
        const d = await r.json(); setEditCompSaving(false);
        if (!r.ok) return flash('❌ ' + d.error);
        flash('✅ Kompaniya ma\'lumotlari yangilandi');
        setEditCompModal(null);
        loadCompanies(true);
      };

      const planBadge = (plan) => ({basic:'#3b82f6', pro:'#8b5cf6', enterprise:'#f59e0b'}[plan]||'#6b7280');

      return (
        <div style={{minHeight:'100vh', background:'var(--bg-base)', fontFamily:'var(--font-body)'}}>
          {/* Header */}
          <div style={{background:'var(--bg-surface)', borderBottom:'1px solid var(--outline-variant)', padding:'0 28px', display:'flex', alignItems:'center', justifyContent:'space-between', height:'56px', flexShrink:0}}>
            <div style={{display:'flex', alignItems:'center', gap:'14px'}}>
              <div style={{width:'32px', height:'32px', background:'linear-gradient(135deg,#6366f1,#4f46e5)', borderRadius:'8px', display:'flex', alignItems:'center', justifyContent:'center'}}>
                <span style={{fontSize:'14px', fontWeight:800, color:'#fff'}}>S</span>
              </div>
              <div>
                <div style={{fontWeight:700, fontSize:'15px', letterSpacing:'-0.3px'}}>Mizon Super Admin</div>
                <div style={{fontSize:'11px', color:'var(--text-muted)'}}>Platforma boshqaruvi</div>
              </div>
            </div>
            <div style={{display:'flex', gap:'10px', alignItems:'center'}}>
              {saView === 'companies' && view !== 'list' && <button className="btn-outline" style={{padding:'6px 14px', fontSize:'12px'}} onClick={()=>setView('list')}>← Orqaga</button>}
              {saView === 'companies' && <button className="btn-primary" style={{padding:'6px 14px', fontSize:'12px'}} onClick={()=>setView('create')}>+ Kompaniya qo'shish</button>}
              <button className={saView==='companies'?'btn-primary':'btn-outline'} style={{padding:'6px 14px', fontSize:'12px'}} onClick={()=>setSaView('companies')}>🏢 Kompaniyalar</button>
              <button className={saView==='billing'?'btn-primary':'btn-outline'} style={{padding:'6px 14px', fontSize:'12px'}} onClick={()=>setSaView('billing')}>💳 Billing</button>
              <button className={saView==='settings'?'btn-primary':'btn-outline'} style={{padding:'6px 14px', fontSize:'12px'}} onClick={()=>setSaView('settings')}>⚙️ Sozlamalar</button>
              <button className="btn-outline" style={{padding:'6px 14px', fontSize:'12px'}} onClick={onLogout}>Chiqish</button>
            </div>
          </div>

          {/* Flash message */}
          {msg && <div style={{background:msg.startsWith('✅')?'rgba(1,167,80,0.12)':'rgba(239,68,68,0.1)', border:`1px solid ${msg.startsWith('✅')?'rgba(1,167,80,0.3)':'rgba(239,68,68,0.3)'}`, color:msg.startsWith('✅')?'#01a750':'#ef4444', padding:'12px 28px', fontSize:'13px'}}>{msg}</div>}

          <div style={{padding:'28px', maxWidth:'1100px', margin:'0 auto'}}>

            {/* ── SETTINGS VIEW (Task 4) ── */}
            {saView === 'settings' && (
              <div style={{maxWidth:'480px'}}>
                <div style={{fontWeight:700, fontSize:'18px', marginBottom:'20px'}}>⚙️ Super Admin Sozlamalari</div>
                <div className="card" style={{padding:'24px'}}>
                  <div style={{fontWeight:600, fontSize:'14px', marginBottom:'16px', borderBottom:'1px solid var(--outline-variant)', paddingBottom:'10px'}}>🔑 Parolni o'zgartirish</div>
                  <form onSubmit={changePassword} style={{display:'flex', flexDirection:'column', gap:'12px'}}>
                    <div>
                      <span className="label-sm">Joriy parol *</span>
                      <input className="input-base" type="password" placeholder="••••••••" value={passForm.currentPassword} onChange={e=>setPassForm({...passForm,currentPassword:e.target.value})} required />
                    </div>
                    <div>
                      <span className="label-sm">Yangi parol *</span>
                      <input className="input-base" type="password" placeholder="Kamida 6 ta belgi" value={passForm.newPassword} onChange={e=>setPassForm({...passForm,newPassword:e.target.value})} required minLength={6} />
                    </div>
                    <div>
                      <span className="label-sm">Yangi parolni tasdiqlang *</span>
                      <input className="input-base" type="password" placeholder="Yangi parolni qaytaring" value={passForm.confirmPassword} onChange={e=>setPassForm({...passForm,confirmPassword:e.target.value})} required />
                    </div>
                    <div>
                      <span className="label-sm">Kalit so'z * (tasdiqlash uchun)</span>
                      <input className="input-base" type="text" placeholder="Kalit so'zni kiriting" value={passForm.keyword} onChange={e=>setPassForm({...passForm,keyword:e.target.value})} required />
                      <div style={{fontSize:'11px', color:'var(--text-muted)', marginTop:'3px'}}>Amalning haqiqiyligini tasdiqlash uchun <b>"tizim"</b> deb kiriting</div>
                    </div>
                    <button className="btn-primary" type="submit" disabled={passSaving} style={{padding:'10px', marginTop:'4px'}}>
                      {passSaving ? 'Saqlanmoqda...' : '🔒 Parolni o\'zgartirish'}
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* ── COMPANIES VIEWS (only when saView === 'companies') ── */}
            {saView === 'companies' && <>

            {/* ── CREATE VIEW ── */}
            {view === 'create' && (
              <div>
                <div style={{fontWeight:700, fontSize:'18px', marginBottom:'20px'}}>Yangi kompaniya yaratish</div>
                <form onSubmit={createCompany} style={{background:'var(--bg-surface)', border:'1px solid var(--outline-variant)', borderRadius:'14px', padding:'24px', display:'grid', gridTemplateColumns:'1fr 1fr', gap:'14px'}}>
                  <div style={{gridColumn:'1/-1', fontWeight:600, fontSize:'13px', color:'var(--text-secondary)', borderBottom:'1px solid var(--outline-variant)', paddingBottom:'10px', marginBottom:'4px'}}>Kompaniya ma'lumotlari</div>
                  <div>
                    <span className="label-sm">Kompaniya nomi *</span>
                    <input className="input-base" placeholder="Avtosalon Tashkent" value={createForm.name} onChange={e=>setCreateForm({...createForm,name:e.target.value})} required />
                  </div>
                  <div>
                    <span className="label-sm">URL Slug * (lotin harflar, tire)</span>
                    <input className="input-base" placeholder="avtosalon-tashkent" value={createForm.slug}
                      onChange={e=>setCreateForm({...createForm,slug:e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,'-')})} required />
                    {createForm.slug && <div style={{fontSize:'11px', color:'var(--text-muted)', marginTop:'4px'}}>Mijoz URL: <b style={{color:'var(--primary)'}}>{createForm.slug}.{MAIN_DOMAIN}</b></div>}
                  </div>
                  <div>
                    <span className="label-sm">Tarif rejasi</span>
                    <select className="input-base" value={createForm.plan_id} onChange={e=>setCreateForm({...createForm,plan_id:e.target.value})}>
                      <option value="">— Tarifsiz —</option>
                      {plans.filter(p=>p.is_active).map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {Number(p.price).toLocaleString('ru-RU')} UZS/{p.period==='year'?'yil':'oy'}
                        </option>
                      ))}
                    </select>
                    {plans.length === 0 && <div style={{fontSize:'11px', color:'#f59e0b', marginTop:'4px'}}>⚠️ Hali tarif yo'q. Avval Billing tabidan tarif yarating.</div>}
                  </div>
                  <div>
                    <span className="label-sm">Muddat {createForm.plan_id ? '*' : '(tarif tanlangach)'}</span>
                    <select className="input-base" value={createForm.duration_months} onChange={e=>setCreateForm({...createForm,duration_months:e.target.value})} disabled={!createForm.plan_id}>
                      <option value="">— Standart davr (to'lov kutiladi) —</option>
                      <option value="1">1 oy (darhol faollashtirish)</option>
                      <option value="3">3 oy (darhol faollashtirish)</option>
                      <option value="6">6 oy (darhol faollashtirish)</option>
                      <option value="12">1 yil (darhol faollashtirish)</option>
                      <option value="24">2 yil (darhol faollashtirish)</option>
                    </select>
                    <div style={{fontSize:'11px', color:'var(--text-muted)', marginTop:'3px'}}>
                      {createForm.duration_months
                        ? `✅ Obuna darhol faol bo'ladi, ${createForm.duration_months} oydan keyin tugaydi`
                        : 'Bo\'sh qoldirilsa — pending hisob-faktura yaratiladi, to\'lovdan keyin faollashadi'}
                    </div>
                  </div>
                  <div>
                    <span className="label-sm">Qo'ng'iroq limiti</span>
                    <input className="input-base" type="number" min="1" max="50" value={createForm.call_limit} onChange={e=>setCreateForm({...createForm,call_limit:parseInt(e.target.value)||5})} />
                  </div>
                  <div style={{gridColumn:'1/-1', fontWeight:600, fontSize:'13px', color:'var(--text-secondary)', borderBottom:'1px solid var(--outline-variant)', paddingBottom:'10px', marginTop:'6px', marginBottom:'4px'}}>CEO (admin) akkaunti</div>
                  <div>
                    <span className="label-sm">CEO username *</span>
                    <input className="input-base" placeholder="ceo_avtosalon" value={createForm.admin_username} onChange={e=>setCreateForm({...createForm,admin_username:e.target.value})} required />
                  </div>
                  <div>
                    <span className="label-sm">CEO paroli *</span>
                    <input className="input-base" type="password" placeholder="Xavfsiz parol" value={createForm.admin_password} onChange={e=>setCreateForm({...createForm,admin_password:e.target.value})} required />
                  </div>
                  <div>
                    <span className="label-sm">CEO Email (ixtiyoriy — email orqali login)</span>
                    <input className="input-base" type="email" placeholder="ceo@kompaniya.uz" value={createForm.admin_email||''} onChange={e=>setCreateForm({...createForm,admin_email:e.target.value})} />
                  </div>
                  <div style={{gridColumn:'1/-1', display:'flex', gap:'10px', marginTop:'6px'}}>
                    <button className="btn-primary" type="submit" disabled={saving} style={{padding:'10px 24px'}}>{saving?'Yaratilmoqda...':'Kompaniya yaratish'}</button>
                    <button className="btn-outline" type="button" onClick={()=>setView('list')} style={{padding:'10px 24px'}}>Bekor qilish</button>
                  </div>
                </form>
              </div>
            )}

            {/* ── DETAIL VIEW ── */}
            {view === 'detail' && selCompany && (
              <div>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'20px', flexWrap:'wrap', gap:'12px'}}>
                  <div>
                    <div style={{fontWeight:700, fontSize:'20px'}}>{selCompany.name}</div>
                    <div style={{fontSize:'13px', color:'var(--text-muted)', marginTop:'6px', display:'flex', alignItems:'center', gap:'8px', flexWrap:'wrap'}}>
                      <code style={{background:'var(--surface-variant)', padding:'3px 10px', borderRadius:'5px', fontSize:'12px', color:'var(--text-main)'}}>{companyUrl(selCompany.slug)}</code>
                      <button onClick={()=>copyUrl(selCompany.slug)} style={{padding:'3px 12px', fontSize:'11px', fontWeight:700, background: copiedSlug===selCompany.slug?'#059669':'var(--primary)', color:'white', border:'none', borderRadius:'5px', cursor:'pointer', transition:'background 0.2s', whiteSpace:'nowrap'}}>
                        {copiedSlug===selCompany.slug ? '✓ Nusxalandi!' : '📋 Nusxalash'}
                      </button>
                      <span style={{padding:'2px 10px', borderRadius:'20px', fontSize:'11px', fontWeight:700, background:`${planBadge(selCompany.plan)}22`, color:planBadge(selCompany.plan)}}>{selCompany.plan?.toUpperCase()}</span>
                    </div>
                  </div>
                  <div style={{display:'flex', gap:'8px'}}>
                    <button className="btn-outline" style={{padding:'7px 14px', fontSize:'12px'}} onClick={()=>openEditComp(selCompany)}>✏️ Tahrirlash</button>
                    <button className={selCompany.is_active ? 'btn-outline' : 'btn-primary'} style={{padding:'7px 14px', fontSize:'12px'}} onClick={()=>toggleActive(selCompany)}>
                      {selCompany.is_active ? '⛔ Bloklash' : '✅ Faollashtirish'}
                    </button>
                    <button className="btn-danger" style={{padding:'7px 14px', fontSize:'12px'}} onClick={()=>deleteCompany(selCompany)}>O'chirish</button>
                  </div>
                </div>

                {/* Stats row */}
                <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'12px', marginBottom:'22px'}}>
                  {[
                    {label:'Xodimlar', val:compUsers.length, color:'var(--primary)'},
                    {label:'Qo\'ng\'iroq limiti', val:selCompany.call_limit, color:'#3b82f6'},
                    {label:'Holat', val:selCompany.is_active?'Faol':'Bloklangan', color:selCompany.is_active?'#01a750':'#ef4444'},
                  ].map((s,i) => (
                    <div key={i} className="stat-mini">
                      <div className="stat-mini-label">{s.label}</div>
                      <div className="stat-mini-value" style={{color:s.color, fontSize:'20px'}}>{s.val}</div>
                    </div>
                  ))}
                </div>

                {/* Users */}
                <div className="card" style={{padding:0, overflow:'hidden'}}>
                  <div style={{padding:'14px 20px', borderBottom:'1px solid var(--outline-variant)', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                    <span style={{fontWeight:600, fontSize:'14px'}}>Xodimlar ({compUsers.length})</span>
                    <button className="btn-primary" style={{padding:'6px 14px', fontSize:'12px'}} onClick={()=>setShowAddUser(!showAddUser)}>+ Xodim qo'shish</button>
                  </div>
                  {showAddUser && (
                    <form onSubmit={addUser} style={{padding:'16px 20px', background:'rgba(1,167,80,0.04)', borderBottom:'1px solid var(--outline-variant)', display:'grid', gridTemplateColumns:'1fr 1fr 1fr 1fr auto', gap:'10px', alignItems:'end'}}>
                      <div><span className="label-sm">Username *</span><input className="input-base" style={{marginBottom:0}} placeholder="menejer_2" value={userForm.username} onChange={e=>setUserForm({...userForm,username:e.target.value})} required /></div>
                      <div><span className="label-sm">Email (login uchun)</span><input className="input-base" style={{marginBottom:0}} type="email" placeholder="user@mail.uz" value={userForm.email||''} onChange={e=>setUserForm({...userForm,email:e.target.value})} /></div>
                      <div><span className="label-sm">Parol *</span><input className="input-base" style={{marginBottom:0}} type="password" placeholder="••••••" value={userForm.password} onChange={e=>setUserForm({...userForm,password:e.target.value})} required /></div>
                      <div><span className="label-sm">Rol</span>
                        <select className="input-base" style={{marginBottom:0}} value={userForm.role} onChange={e=>setUserForm({...userForm,role:e.target.value})}>
                          <option value="MANAGER">MANAGER</option>
                          <option value="CEO">CEO</option>
                          <option value="WATCHER">KUZATUVCHI</option>
                        </select>
                      </div>
                      <div style={{display:'flex', gap:'6px', paddingBottom:'1px'}}>
                        <button className="btn-primary" type="submit" disabled={saving}>{saving?'...':'Qo\'shish'}</button>
                        <button className="btn-outline" type="button" onClick={()=>setShowAddUser(false)}>✕</button>
                      </div>
                    </form>
                  )}
                  <table><thead><tr><th>Username</th><th>Email</th><th>Rol</th><th>Qo'shilgan</th><th></th></tr></thead>
                    <tbody>
                      {compUsers.map(u => (
                        <tr key={u.id}>
                          <td style={{fontWeight:600}}><span className="avatar" style={{width:'24px',height:'24px',fontSize:'10px',display:'inline-flex',marginRight:'8px'}}>{u.username[0].toUpperCase()}</span>{u.username}{u.full_name&&u.full_name!==u.username&&<span style={{fontSize:'11px',color:'var(--text-muted)',marginLeft:'6px'}}>({u.full_name})</span>}</td>
                          <td style={{fontSize:'12px',color:'var(--text-muted)'}}>{u.email||<span style={{opacity:0.4}}>—</span>}</td>
                          <td><span style={{padding:'2px 8px',borderRadius:'20px',fontSize:'10px',fontWeight:700,background:u.role==='CEO'?'rgba(1,167,80,0.12)':'var(--surface-variant)',color:u.role==='CEO'?'#01a750':'var(--text-secondary)'}}>{u.role}</span></td>
                          <td style={{fontSize:'11px',color:'var(--text-muted)'}}>{new Date(u.created_at).toLocaleDateString()}</td>
                          <td style={{display:'flex',gap:'6px'}}>
                            <button className="btn-outline" style={{padding:'4px 10px',fontSize:'11px'}} onClick={()=>openEditUser(u)}>✏️ Tahrirlash</button>
                            <button className="btn-danger" style={{padding:'4px 10px',fontSize:'11px'}} onClick={()=>deleteUser(u.id)}>O'chirish</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ── EDIT USER MODAL ── */}
            {editUserModal && (
              <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.6)',zIndex:2000,display:'flex',alignItems:'center',justifyContent:'center',padding:'20px'}} onClick={e=>{if(e.target===e.currentTarget)setEditUserModal(null);}}>
                <div style={{background:'var(--bg-surface)',borderRadius:'14px',width:'100%',maxWidth:'420px',boxShadow:'0 24px 64px rgba(0,0,0,0.5)'}}>
                  <div style={{padding:'18px 22px 14px',borderBottom:'1px solid var(--outline-variant)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                    <div>
                      <div style={{fontWeight:700,fontSize:'15px'}}>Foydalanuvchini tahrirlash</div>
                      <div style={{fontSize:'11px',color:'var(--text-muted)',marginTop:'2px'}}>@{editUserModal.username}</div>
                    </div>
                    <button onClick={()=>setEditUserModal(null)} style={{background:'none',border:'none',fontSize:'18px',cursor:'pointer',color:'var(--text-muted)'}}>✕</button>
                  </div>
                  <form onSubmit={submitEditUser} style={{padding:'18px 22px'}}>
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'12px'}}>
                      <div style={{gridColumn:'1/-1'}}>
                        <span className="label-sm">Username</span>
                        <input className="input-base" style={{marginBottom:0}} placeholder={editUserModal.username} value={editUserForm.username} onChange={e=>setEditUserForm({...editUserForm,username:e.target.value})} />
                        <div style={{fontSize:'10px',color:'var(--text-muted)',marginTop:'3px'}}>Bo'sh qoldirsangiz o'zgarmaydi</div>
                      </div>
                      <div style={{gridColumn:'1/-1'}}>
                        <span className="label-sm">To'liq ism</span>
                        <input className="input-base" style={{marginBottom:0}} placeholder="Ism Familiya" value={editUserForm.full_name} onChange={e=>setEditUserForm({...editUserForm,full_name:e.target.value})} />
                      </div>
                      <div>
                        <span className="label-sm">Yangi parol</span>
                        <input className="input-base" style={{marginBottom:0}} type="password" placeholder="Yangi parol (ixtiyoriy)" value={editUserForm.password} onChange={e=>setEditUserForm({...editUserForm,password:e.target.value})} />
                        <div style={{fontSize:'10px',color:'var(--text-muted)',marginTop:'3px'}}>Bo'sh = o'zgarmaydi</div>
                      </div>
                      <div>
                        <span className="label-sm">Rol</span>
                        <select className="input-base" style={{marginBottom:0}} value={editUserForm.role} onChange={e=>setEditUserForm({...editUserForm,role:e.target.value})}>
                          <option value="MANAGER">MANAGER</option>
                          <option value="CEO">CEO</option>
                          <option value="WATCHER">KUZATUVCHI</option>
                        </select>
                      </div>
                    </div>
                    <div style={{display:'flex',gap:'8px',marginTop:'16px'}}>
                      <button className="btn-primary" type="submit" disabled={saving} style={{flex:1,padding:'10px'}}>{saving?'Saqlanmoqda...':'💾 Saqlash'}</button>
                      <button className="btn-outline" type="button" style={{padding:'10px 16px'}} onClick={()=>setEditUserModal(null)}>Bekor</button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* ── LIST VIEW ── */}
            {view === 'list' && (
              <div>
                {/* ── Last created URL card ── */}
                {lastCreated && (
                  <div style={{background:'#ecfdf5', border:'1px solid #6ee7b7', borderRadius:'10px', padding:'14px 18px', marginBottom:'20px', display:'flex', alignItems:'center', justifyContent:'space-between', gap:'12px', flexWrap:'wrap'}}>
                    <div>
                      <div style={{fontWeight:700, color:'#065f46', fontSize:'13px', marginBottom:'8px'}}>✅ <b>{lastCreated.name}</b> muvaffaqiyatli yaratildi!</div>
                      <div style={{fontSize:'12px', color:'#065f46', marginBottom:'8px', display:'flex', flexDirection:'column', gap:'3px'}}>
                        <span>🌐 <b>Sayt:</b> <code style={{background:'white', border:'1px solid #a7f3d0', borderRadius:'4px', padding:'2px 8px'}}>mizon-crm.uz</code></span>
                        <span>👤 <b>Login:</b> <code style={{background:'white', border:'1px solid #a7f3d0', borderRadius:'4px', padding:'2px 8px'}}>{lastCreated.admin_username}</code></span>
                        {lastCreated.admin_email && <span>📧 <b>Email:</b> <code style={{background:'white', border:'1px solid #a7f3d0', borderRadius:'4px', padding:'2px 8px'}}>{lastCreated.admin_email}</code></span>}
                      </div>
                      <div style={{display:'flex', alignItems:'center', gap:'8px', flexWrap:'wrap'}}>
                        <code style={{background:'white', border:'1px solid #a7f3d0', borderRadius:'6px', padding:'5px 12px', fontSize:'13px', color:'#065f46', fontWeight:600, letterSpacing:'0.2px'}}>
                          {companyUrl(lastCreated.slug)}
                        </code>
                        <button onClick={()=>copyUrl(lastCreated.slug)} style={{padding:'5px 14px', fontSize:'12px', fontWeight:700, background: copiedSlug===lastCreated.slug?'#059669':'#10b981', color:'white', border:'none', borderRadius:'6px', cursor:'pointer', transition:'background 0.2s', whiteSpace:'nowrap'}}>
                          {copiedSlug===lastCreated.slug ? '✓ Nusxalandi!' : '📋 Nusxalash'}
                        </button>
                      </div>
                    </div>
                    <button onClick={()=>setLastCreated(null)} style={{background:'none', border:'none', fontSize:'18px', color:'#6ee7b7', cursor:'pointer', padding:'0 4px', lineHeight:1}}>✕</button>
                  </div>
                )}

                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px'}}>
                  <div style={{fontWeight:700, fontSize:'20px'}}>Kompaniyalar ({companies.length})</div>
                  <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'12px', width:'400px'}}>
                    {[
                      {label:'Jami', val:companies.length, color:'var(--text-main)'},
                      {label:'Faol', val:companies.filter(c=>c.is_active).length, color:'#01a750'},
                      {label:'Bloklangan', val:companies.filter(c=>!c.is_active).length, color:'#ef4444'},
                    ].map((s,i) => (
                      <div key={i} className="stat-mini" style={{padding:'10px 14px'}}>
                        <div className="stat-mini-label">{s.label}</div>
                        <div className="stat-mini-value" style={{color:s.color, fontSize:'20px'}}>{s.val}</div>
                      </div>
                    ))}
                  </div>
                </div>
                {loading && <div style={{textAlign:'center',padding:'60px',color:'var(--text-muted)'}}>Yuklanmoqda...</div>}
                {!loading && companies.length === 0 && (
                  <div style={{textAlign:'center', padding:'60px', color:'var(--text-muted)'}}>
                    <div style={{fontSize:'40px', marginBottom:'12px'}}>🏢</div>
                    <div style={{fontSize:'15px', fontWeight:600, marginBottom:'8px'}}>Hech qanday kompaniya yo'q</div>
                    <div style={{fontSize:'13px'}}>Birinchi mijozni qo'shing</div>
                    <button className="btn-primary" style={{marginTop:'16px', padding:'10px 24px'}} onClick={()=>setView('create')}>+ Kompaniya qo'shish</button>
                  </div>
                )}
                <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                  {companies.map(c => (
                    <div key={c.id} style={{background:'var(--bg-surface)', border:'1px solid var(--outline-variant)', borderRadius:'12px', padding:'16px 20px', display:'flex', justifyContent:'space-between', alignItems:'center', gap:'12px', flexWrap:'wrap'}}>
                      <div style={{display:'flex', alignItems:'center', gap:'14px', flex:1}}>
                        <div style={{width:'42px', height:'42px', background:c.is_active?'rgba(1,167,80,0.12)':'var(--surface-variant)', borderRadius:'10px', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0}}>
                          <span style={{fontSize:'18px', fontWeight:800, color:c.is_active?'#01a750':'var(--text-muted)'}}>{c.name[0]?.toUpperCase()}</span>
                        </div>
                        <div>
                          <div style={{fontWeight:700, fontSize:'15px'}}>{c.name}</div>
                          <div style={{fontSize:'12px', color:'var(--text-muted)', marginTop:'3px', display:'flex', gap:'12px', flexWrap:'wrap'}}>
                            <span style={{display:'inline-flex', alignItems:'center', gap:'5px'}}>
                              🔗 <code style={{background:'var(--surface-variant)', padding:'1px 6px', borderRadius:'4px', fontSize:'11px'}}>{c.slug}.{MAIN_DOMAIN}</code>
                              <button onClick={e=>{e.stopPropagation();copyUrl(c.slug);}} title="Linkni nusxalash" style={{background: copiedSlug===c.slug?'#059669':'var(--surface-variant)', border:'1px solid '+(copiedSlug===c.slug?'#059669':'var(--outline-variant)'), color: copiedSlug===c.slug?'white':'var(--text-muted)', borderRadius:'4px', padding:'1px 7px', fontSize:'10px', cursor:'pointer', fontWeight:700, transition:'all 0.2s', whiteSpace:'nowrap'}}>
                                {copiedSlug===c.slug ? '✓' : '📋'}
                              </button>
                            </span>
                            <span>👥 {c.user_count||0} xodim</span>
                            <span>📋 {c.lead_count||0} lead</span>
                            <span>📞 limit: {c.call_limit}</span>
                            <span style={{padding:'1px 8px', borderRadius:'10px', fontSize:'10px', fontWeight:700, background:`${planBadge(c.plan)}22`, color:planBadge(c.plan)}}>{c.plan?.toUpperCase()}</span>
                          </div>
                        </div>
                      </div>
                      <div style={{display:'flex', alignItems:'center', gap:'8px'}}>
                        <span style={{padding:'3px 10px', borderRadius:'20px', fontSize:'11px', fontWeight:700, background:c.is_active?'rgba(1,167,80,0.12)':'rgba(239,68,68,0.1)', color:c.is_active?'#01a750':'#ef4444', border:`1px solid ${c.is_active?'rgba(1,167,80,0.3)':'rgba(239,68,68,0.3)'}`}}>
                          {c.is_active?'Faol':'Bloklangan'}
                        </span>
                        <button className="btn-outline" style={{padding:'6px 14px', fontSize:'12px'}} onClick={()=>openDetail(c)}>Boshqarish</button>
                        <button className="btn-outline" style={{padding:'6px 12px', fontSize:'11px'}} onClick={e=>{e.stopPropagation();openEditComp(c);}}>✏️</button>
                        <button className={c.is_active?'btn-outline':'btn-primary'} style={{padding:'6px 12px', fontSize:'11px'}} onClick={()=>toggleActive(c)}>
                          {c.is_active?'Bloklash':'Faollashtirish'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            </>}

            {/* ── BILLING VIEW ── */}
            {saView === 'billing' && <BillingAdmin />}
          </div>

          {/* ── EDIT COMPANY MODAL (Task 5) ── */}
          {editCompModal && (
            <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.65)',zIndex:2000,display:'flex',alignItems:'center',justifyContent:'center',padding:'20px'}} onClick={e=>{if(e.target===e.currentTarget)setEditCompModal(null);}}>
              <div style={{background:'var(--bg-surface)',borderRadius:'14px',width:'100%',maxWidth:'520px',boxShadow:'0 24px 64px rgba(0,0,0,0.5)'}}>
                <div style={{padding:'18px 22px 14px',borderBottom:'1px solid var(--outline-variant)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <div>
                    <div style={{fontWeight:700,fontSize:'15px'}}>Kompaniyani tahrirlash</div>
                    <div style={{fontSize:'11px',color:'var(--text-muted)',marginTop:'2px'}}>{editCompModal.name}</div>
                  </div>
                  <button onClick={()=>setEditCompModal(null)} style={{background:'none',border:'none',fontSize:'18px',cursor:'pointer',color:'var(--text-muted)'}}>✕</button>
                </div>
                <form onSubmit={submitEditComp} style={{padding:'18px 22px',display:'grid',gridTemplateColumns:'1fr 1fr',gap:'12px'}}>
                  <div style={{gridColumn:'1/-1'}}>
                    <span className="label-sm">Kompaniya nomi *</span>
                    <input className="input-base" style={{marginBottom:0}} placeholder="Kompaniya nomi" value={editCompForm.name} onChange={e=>setEditCompForm({...editCompForm,name:e.target.value})} required />
                  </div>
                  <div>
                    <span className="label-sm">URL Slug</span>
                    <input className="input-base" style={{marginBottom:0}} placeholder="slug" value={editCompForm.slug} onChange={e=>setEditCompForm({...editCompForm,slug:e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,'-')})} />
                    {editCompForm.slug && <div style={{fontSize:'10px',color:'var(--text-muted)',marginTop:'3px'}}>{editCompForm.slug}.{MAIN_DOMAIN}</div>}
                  </div>
                  <div>
                    <span className="label-sm">Email</span>
                    <input className="input-base" style={{marginBottom:0}} type="email" placeholder="info@kompaniya.uz" value={editCompForm.email} onChange={e=>setEditCompForm({...editCompForm,email:e.target.value})} />
                  </div>
                  <div>
                    <span className="label-sm">Tarif rejasi</span>
                    <select className="input-base" style={{marginBottom:0}} value={editCompForm.plan_id} onChange={e=>setEditCompForm({...editCompForm,plan_id:e.target.value})}>
                      <option value="">— Tarifsiz —</option>
                      {plans.filter(p=>p.is_active || String(p.id)===String(editCompForm.plan_id)).map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {Number(p.price).toLocaleString('ru-RU')} UZS/{p.period==='year'?'yil':'oy'}{!p.is_active?' (nofaol)':''}
                        </option>
                      ))}
                    </select>
                    {plans.length === 0 && <div style={{fontSize:'10px', color:'#f59e0b', marginTop:'3px'}}>⚠️ Hali tarif yo'q. Billing tabidan yarating.</div>}
                  </div>
                  <div style={{gridColumn:'1/-1'}}>
                    <span className="label-sm">Yangi muddat berish (ixtiyoriy)</span>
                    <select className="input-base" style={{marginBottom:0}} value={editCompForm.duration_months} onChange={e=>setEditCompForm({...editCompForm,duration_months:e.target.value})} disabled={!editCompForm.plan_id}>
                      <option value="">— O'zgarishsiz —</option>
                      <option value="1">+1 oy (uzaytirib darhol faollashtirish)</option>
                      <option value="3">+3 oy</option>
                      <option value="6">+6 oy</option>
                      <option value="12">+1 yil</option>
                      <option value="24">+2 yil</option>
                    </select>
                    <div style={{fontSize:'10px', color:'var(--text-muted)', marginTop:'3px'}}>
                      {editCompForm.duration_months
                        ? `✅ Obuna ${editCompForm.duration_months} oyga uzaytiriladi/faollashtiriladi`
                        : `Tarif almashtirilsa, pending invoice yaratiladi. Muddat tanlansa — darhol faollashadi`}
                    </div>
                  </div>
                  <div>
                    <span className="label-sm">Qo'ng'iroq limiti</span>
                    <input className="input-base" style={{marginBottom:0}} type="number" min="1" max="50" value={editCompForm.call_limit} onChange={e=>setEditCompForm({...editCompForm,call_limit:parseInt(e.target.value)||5})} />
                  </div>
                  <div style={{gridColumn:'1/-1',display:'flex',gap:'8px',marginTop:'4px'}}>
                    <button className="btn-primary" type="submit" disabled={editCompSaving} style={{flex:1,padding:'10px'}}>{editCompSaving?'Saqlanmoqda...':'💾 Saqlash'}</button>
                    <button className="btn-outline" type="button" style={{padding:'10px 16px'}} onClick={()=>setEditCompModal(null)}>Bekor</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      );
    };

    // ===== PUBLIC LEAD FORM (alohida komponent — App ichidagi conditional hook'lardan qutilish uchun) =====
    const PublicLeadFormView = ({ companySlug, formPipeId }) => {
      const [extFormData, setExtFormData] = useState({});
      const [extSubmitted, setExtSubmitted] = useState(false);
      const [extCompanyInfo, setExtCompanyInfo] = useState(null);
      const [extError, setExtError] = useState('');
      const [extSending, setExtSending] = useState(false);
      const [formFields] = useState(() => {
        const s = localStorage.getItem('mizon_formFields');
        return s ? JSON.parse(s) : [
          {id:'f1', label:'Ism va Familiya', key:'name', type:'text', required:true, placeholder:'Abdulla Qodiriy...'},
          {id:'f2', label:'Telefon raqam', key:'phone', type:'tel', required:true, placeholder:'+998 90 123 45 67'},
          {id:'f3', label:'Manzil', key:'region', type:'text', required:false, placeholder:'Toshkent shahri...'},
        ];
      });

      useEffect(() => {
        const slug = companySlug || new URLSearchParams(window.location.search).get('company') || '';
        if (!slug) return;
        fetch(`/api/company/info?slug=${encodeURIComponent(slug)}`)
          .then(r=>r.json()).then(d=>{ if(d.found) setExtCompanyInfo(d); }).catch(()=>{});
      }, [companySlug]);

      const extTitle    = extCompanyInfo?.form_title    || extCompanyInfo?.name || "Ro'yxatdan o'tish";
      const extSubtitle = extCompanyInfo?.form_subtitle || "Ma'lumotlaringizni qoldiring, tez orada aloqaga chiqamiz.";
      const companyName = extCompanyInfo?.name || '';

      const handleExtSubmit = async (e) => {
        e.preventDefault();
        setExtError('');
        const nameField = formFields.find(f=>f.key==='name');
        const phoneField = formFields.find(f=>f.key==='phone');
        if(nameField && nameField.required && !extFormData.name) return alert("Ismingizni kiriting!");
        if(phoneField && phoneField.required && !extFormData.phone) return alert("Telefon raqamni kiriting!");
        const extraInfo = formFields
          .filter(f=>!['name','phone','region','email'].includes(f.key))
          .map(f=>`${f.label}: ${extFormData[f.key]||'-'}`).join(' | ');
        const slug = companySlug || new URLSearchParams(window.location.search).get('company') || '';
        if (!slug) { setExtError("Havola noto'g'ri: kompaniya aniqlanmadi."); return; }
        setExtSending(true);
        try {
          const r = await fetch('/api/public/leads', {
            method:'POST',
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify({
              company_slug: slug,
              name:  extFormData.name  || "Noma'lum",
              phone: extFormData.phone || '',
              email: extFormData.email || null,
              region: extFormData.region || 'Veb-Sayt',
              source: 'website',
              pipelineId: formPipeId || 'p1',
              extra: extraInfo,
            })
          });
          if (!r.ok) {
            const d = await r.json().catch(()=>({error:'Server xatosi'}));
            setExtError(d.error || `Xato: ${r.status}`);
            setExtSending(false);
            return;
          }
          setExtSubmitted(true);
        } catch(err) {
          setExtError('Tarmoq xatosi: ' + err.message);
        }
        setExtSending(false);
      };

      if (extSubmitted) return (
        <div className="login-overlay">
          <div className="login-box" style={{maxWidth:'440px', textAlign:'center'}}>
            <div style={{fontSize:'48px', marginBottom:'16px'}}>✅</div>
            <h2 style={{fontSize:'22px', marginBottom:'8px', fontWeight:800}}>Rahmat!</h2>
            <p style={{color:'var(--text-muted)', fontSize:'14px', lineHeight:'1.6'}}>Arizangiz qabul qilindi. {companyName?`${companyName} jamoasi `:''} tez orada siz bilan bog'lanadi.</p>
          </div>
        </div>
      );

      return (
        <div className="login-overlay" style={{alignItems:'flex-start', paddingTop:'60px'}}>
          <form className="login-box" style={{maxWidth:'480px', width:'100%'}} onSubmit={handleExtSubmit}>
            {companyName && <div style={{fontSize:'11px', color:'var(--text-muted)', marginBottom:'8px', textAlign:'center', letterSpacing:'0.05em', textTransform:'uppercase', fontWeight:600}}>{companyName}</div>}
            <h2 style={{fontSize:'24px', marginBottom:'8px', fontWeight:800, textAlign:'center'}}>{extTitle}</h2>
            <p style={{color:'var(--text-muted)', marginBottom:'24px', fontSize:'13px', textAlign:'center', lineHeight:'1.6'}}>{extSubtitle}</p>
            {formFields.map(f => (
              <div key={f.id}>
                <span className="label-sm">{f.label}{f.required?' *':''}</span>
                <input className="input-base" type={f.type||'text'} placeholder={f.placeholder||''} value={extFormData[f.key]||''} onChange={e=>setExtFormData({...extFormData,[f.key]:e.target.value})} />
              </div>
            ))}
            {extError && (
              <div style={{padding:'10px 14px',background:'rgba(239,68,68,0.08)',border:'1px solid rgba(239,68,68,0.3)',borderRadius:'8px',color:'#ef4444',fontSize:'13px',marginTop:'8px'}}>
                ❌ {extError}
              </div>
            )}
            <button className="btn-primary" style={{width:'100%', marginTop:'16px', padding:'14px', fontSize:'15px'}} type="submit" disabled={extSending}>
              {extSending ? 'Yuborilmoqda...' : "Arizani Jo'natish →"}
            </button>
          </form>
        </div>
      );
    };

    // ===== APP =====
    const App = () => {
      const urlParams = new URLSearchParams(window.location.search);
      const isFormMode = urlParams.get('leadForm') === 'true';
      const formPipeId = urlParams.get('pipe');

      // ── Company slug: subdomen → ?company= → bo'sh ──────────────
      // slug.mizon-crm.uz  →  slug
      // mizon-crm.uz?company=slug  →  slug  (eski havolalar / mahalliy dev)
      const companySlug = (() => {
        const host = window.location.hostname;
        const DOMAIN = 'mizon-crm.uz';
        if (host !== DOMAIN && host !== 'www.' + DOMAIN && host.endsWith('.' + DOMAIN)) {
          const sub = host.slice(0, host.length - DOMAIN.length - 1);
          if (sub && sub !== 'www') return sub;
        }
        return urlParams.get('company') || '';
      })();
      const isSuperAdminMode = urlParams.get('superadmin') === 'true';

      // ── Public form mode — App hook'larini chaqirmaymiz (Rules of Hooks: early return BEFORE all hooks) ──
      if (isFormMode) return <PublicLeadFormView companySlug={companySlug} formPipeId={formPipeId} />;

      // ── Auth state ───────────────────────────────────────────────
      const [users, setUsers] = useState([]); // API dan yuklanadi (login dan keyin)
      const [authUser, setAuthUser] = useState(() => {
        try { const s = localStorage.getItem('mizon_session'); return s ? JSON.parse(s) : null; } catch(e) { return null; }
      });
      const [companyInfo, setCompanyInfo] = useState(null); // { name, slug, logo_url, is_active }
      const [darkMode, setDarkMode] = useState(() => {
        const s = localStorage.getItem('mizon_theme');
        return s ? s === 'dark' : true;
      });
      useEffect(() => {
        document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
        localStorage.setItem('mizon_theme', darkMode ? 'dark' : 'light');
      }, [darkMode]);

      const [loginForm, setLoginForm]   = useState({username:'', password:''});
      const [loginLoading, setLoginLoading] = useState(false);
      const [loginError,   setLoginError]   = useState('');
      const [loginLock,    setLoginLock]    = useState(null); // {secsLeft, until}
      const [showLoginPass, setShowLoginPass] = useState(false);

      // Countdown timer for locked state
      useEffect(() => {
        if (!loginLock) return;
        if (loginLock.secsLeft <= 0) { setLoginLock(null); return; }
        const iv = setInterval(() => {
          const remaining = Math.ceil((loginLock.until - Date.now()) / 1000);
          if (remaining <= 0) { setLoginLock(null); clearInterval(iv); }
          else setLoginLock(prev => prev ? {...prev, secsLeft: remaining} : null);
        }, 1000);
        return () => clearInterval(iv);
      }, [loginLock?.until]);
      const [activeTab, setActiveTab] = useState(() => localStorage.getItem('mizon_activeTab') || 'dashboard');
      const [settingsActiveTab, setSettingsActiveTab] = useState(() => localStorage.getItem('mizon_settingsTab') || 'users');
      const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
      // Mobil: lid panelida "Ma'lumot" / "Yozishma" ko'rinishi (desktopda ikkala ustun yonma-yon)
      const [leadMobileTab, setLeadMobileTab] = useState('profile');
      const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
      const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
        try { return localStorage.getItem('mizon_sidebarCollapsed') === '1'; } catch { return false; }
      });
      useEffect(() => {
        try { localStorage.setItem('mizon_sidebarCollapsed', sidebarCollapsed ? '1' : '0'); } catch {}
      }, [sidebarCollapsed]);

      // ── Bildirishnomalar state ────────────────────────────────────────────────
      const [notifications,  setNotifications]  = useState([]);
      const [showNotifPanel, setShowNotifPanel] = useState(false);
      const [notifMuted,     setNotifMuted]     = useState(() => localStorage.getItem('mizon_notif_muted') === '1');
      useEffect(() => { localStorage.setItem('mizon_notif_muted', notifMuted ? '1' : '0'); }, [notifMuted]);
      // Kompaniyaga bog'liq kalitdan yuklash
      useEffect(() => {
        if (!authUser) return;
        const key = `mizon_notifs_${authUser.companyId || 'local'}`;
        try { setNotifications(JSON.parse(localStorage.getItem(key) || '[]')); } catch { setNotifications([]); }
      }, [authUser?.companyId]);
      // Har o'zgarishda saqlash
      useEffect(() => {
        if (!authUser) return;
        const key = `mizon_notifs_${authUser.companyId || 'local'}`;
        localStorage.setItem(key, JSON.stringify(notifications));
      }, [notifications]);
      // Panelni tashqarida bosganda yopish
      useEffect(() => {
        if (!showNotifPanel) return;
        const close = (e) => {
          if (!e.target.closest('.notif-panel') && !e.target.closest('.notif-wrap')) setShowNotifPanel(false);
        };
        document.addEventListener('mousedown', close);
        return () => document.removeEventListener('mousedown', close);
      }, [showNotifPanel]);

      useEffect(() => { localStorage.setItem('mizon_activeTab', activeTab); }, [activeTab]);
      useEffect(() => { localStorage.setItem('mizon_settingsTab', settingsActiveTab); }, [settingsActiveTab]);
      const [pipelines, setPipelines] = useState(() => { const s = localStorage.getItem('mizon_pipelines'); return s ? JSON.parse(s) : initialPipelines; });
      const [columnsMap, setColumnsMap] = useState(() => { const s = localStorage.getItem('mizon_columnsMap'); return s ? JSON.parse(s) : initialColumns; });
      const [leads, setLeads] = useState(() => {
        const s = localStorage.getItem('mizon_leads');
        if (s) { try { return JSON.parse(s); } catch(e) {} }
        return [];
      });

      // Stage mapping — API dan dinamik yangilanadi (hardcoded ID'lar yangi kompaniyalarda ishlamaydi)
      const _STAGE_KEYS = ['NEW','CONTACTED','QUALIFIED','PROPOSAL','NEGOTIATION','WON','LOST'];
      const stageMapRef = React.useRef({
        toFrontend: { 1:'NEW', 2:'CONTACTED', 3:'QUALIFIED', 4:'PROPOSAL', 5:'NEGOTIATION', 6:'WON', 7:'LOST' },
        toDbId:     { 'NEW':1, 'CONTACTED':2, 'QUALIFIED':3, 'PROPOSAL':4, 'NEGOTIATION':5, 'WON':6, 'LOST':7, 'MEETING':2, 'CONTRACT':3 }
      });

      // Fetch company info from slug (for branded login page)
      useEffect(() => {
        if (!companySlug) return;
        fetch(`/api/company/info?slug=${encodeURIComponent(companySlug)}`)
          .then(r => r.json()).then(d => { if (d.found) setCompanyInfo(d); })
          .catch(() => {});
      }, [companySlug]);

      // Helper: auth headers for all API calls
      const getAuthHeaders = () => {
        const t = localStorage.getItem('mizon_token');
        return { 'Content-Type':'application/json', ...(t ? { 'Authorization':'Bearer '+t } : {}) };
      };

      // Kompaniyaga tegishli BARCHA localStorage kalitlarini tozalash
      // (boshqa kompaniyaning ma'lumotlari aralashmasligi uchun)
      const clearCompanyCache = () => {
        const KEEP = new Set(['mizon_session','mizon_token','mizon_theme','mizon_callLimit','mizon_activeTab','mizon_settingsTab','mizon_selectedLeadId']);
        Object.keys(localStorage)
          .filter(k => k.startsWith('mizon_') && !KEEP.has(k))
          .forEach(k => localStorage.removeItem(k));
      };
      // Markaziy logout helper (token muddati tugaganda ishlatiladi)
      const forceLogout = () => {
        clearCompanyCache();
        setAuthUser(null);
        localStorage.removeItem('mizon_token');
        localStorage.removeItem('mizon_session');
      };

      // Leads + bosqichlarni API dan qayta yuklash (PipelineEditor saqlagandan keyin ham chaqiriladi)
      // Yangi lead bildirishnomasi uchun — oldingi ID'lar va addNotif ref
      const prevLeadIdsRef = React.useRef(null);
      const addNotifRef    = React.useRef(null);
      const reloadLeadsFromApi = React.useCallback(() => {
        const headers = {};
        const t = localStorage.getItem('mizon_token');
        if (t) headers['Authorization'] = 'Bearer ' + t;
        fetch('/api/leads', { headers }).then(res => {
          if (res.status === 401) { forceLogout(); return null; }
          if(!res.ok) throw new Error('API mavjud emas');
          return res.json();
        }).then(data => {
          if (!data) return;
          if(data.success) {
            // Dinamik stage mapping — API bosqichlariga asoslangan (yangi kompaniyalar uchun muhim)
            // ⚠️ FLAG-BASED MAPPING (V50): 'WON' va 'LOST' kalitlari faqat is_won/is_lost flag
            // qo'yilgan bosqichlarga beriladi (pozitsiyaga emas). Avval pozitsiya bo'yicha
            // _STAGE_KEYS[i] = 'WON' qilinardi — bu yandi-davr kabi 6-bosqich "Uchrashuvga keldi"
            // bo'lgan kompaniyalarda 'Uchrashuvga keldi' frontend id'si 'WON' bo'lib qolardi,
            // kanban filteri (c.id !== 'WON') uni yashirardi va statistika WON deb hisoblardi.
            const apiStages = [...(data.stages || [])].sort((a,b) => a.sequence - b.sequence);
            if (apiStages.length > 0) {
              const toFrontend = {}, toDbId = {};
              const stageKey = (s, i) => {
                if (s.is_won)  return 'WON';
                if (s.is_lost) return 'LOST';
                if (i === 0)   return 'NEW';   // birinchi bosqich = NEW (yangi leadlar)
                return 'STAGE_' + s.id;        // qolganlari DB id bilan
              };
              apiStages.forEach((s, i) => {
                const k = stageKey(s, i);
                toFrontend[s.id] = k;
                toDbId[k] = s.id;
              });
              stageMapRef.current = { toFrontend, toDbId };
              // Kanban ustunlarini DB bosqich nomlari bilan yangilash
              setColumnsMap(prev => ({
                ...prev,
                p1: apiStages.map((s, i) => ({
                  id: stageKey(s, i),
                  title: s.name,
                  is_won: s.is_won || false,
                  is_lost: s.is_lost || false,
                }))
              }));
            }
            // Yangi kelgan lead'lar uchun bildirishnoma (faqat avvalgi yuklashdan keyin)
            const incoming = (data.leads || []);
            const newIdSet = new Set(incoming.map(l => l.id));
            if (prevLeadIdsRef.current && addNotifRef.current) {
              const prev = prevLeadIdsRef.current;
              incoming.forEach(l => {
                if (!prev.has(l.id)) {
                  const src = (l.mizon_source || 'manual');
                  // Qo'lda kiritilgan leadlar uchun emas — ular allaqachon UI'da xabar oladi
                  if (src !== 'manual') {
                    const icon = src === 'website' ? '🌐' : (src === 'telegram_bot' ? '✈️' : (src.startsWith('meta') ? '📘' : '📥'));
                    addNotifRef.current('new_lead', `${icon} Yangi lid keldi`,
                      `${l.name || "Noma'lum"} — ${src.replace('meta_','').replace('_',' ')}${l.phone ? ' • ' + l.phone : ''}`,
                      l.id);
                    playSoundRef.current?.();
                  }
                }
              });
            }
            prevLeadIdsRef.current = newIdSet;
            // 0 lead bo'lsa ham DOIM yangilash (localStorage'dagi eski ma'lumotni tozalash uchun)
            const mappedIncoming = incoming.map(l => ({
              id: l.id,
              pipelineId: l.pipelineid || 'p1',
              name: l.name,
              owner: l.owner || 'ceo',
              phone: l.phone,
              region: l.region || '',
              source: l.mizon_source || 'manual',
              status: stageMapRef.current.toFrontend[l.stage_id] || 'NEW',
              actualCallAttempts: l.actualcallattempts || 0,
              createdAt: l.created_at || null,
              deadline: l.deadline || null,
              taskDescription: l.taskdescription || null,
              lostReason: l.lost_reason || null,
              customData: (typeof l.custom_data === 'string' ? JSON.parse(l.custom_data) : l.custom_data) || {},
              chatLogs: typeof l.chatlogs === 'string' ? JSON.parse(l.chatlogs) : (l.chatlogs || [{type:'sys', date:l.created_at, text:"Tizimga qo'shildi"}]),
              claimedAt: l.claimed_at || null,
              claimedBy: l.claimed_by || null,
              taskAssignee: (() => {
                if (l.taskassignee) return l.taskassignee;
                if (!l.deadline) return null;
                const logs = typeof l.chatlogs === 'string' ? JSON.parse(l.chatlogs) : (l.chatlogs || []);
                const last = logs.reduce((f, lg) => (lg.type === 'sys' && lg.isTask) ? lg : f, null);
                return last?.assignee || null;
              })()
            }));
            // ⚠️ BUGFIX: Foydalanuvchi lid kartasini tahrirlayotgan bo'lsa (yoki saqlanmagan
            // o'zgarishlar mavjud bo'lsa) — auto-refresh joriy lidning local nusxasini
            // yo'q qilib yubormasin. Shu lidni prevLeads dan olib qoldiramiz, qolganlarni
            // yangi server ma'lumotlari bilan almashtiramiz.
            setLeads(prevLeads => {
              const s = stateRefs.current || {};
              const editingActive = !!(s.editingLead || s.hasUnsavedChanges);
              const editingId = s.selectedLeadId;
              if (editingActive && editingId != null) {
                const localLead = (prevLeads || []).find(l => String(l.id) === String(editingId));
                if (localLead) {
                  return mappedIncoming.map(l =>
                    String(l.id) === String(editingId) ? localLead : l
                  );
                }
              }
              return mappedIncoming;
            });
          }
        }).catch(err => console.log('Offline/Demo rejim faol.', err.message));
      }, []);

      useEffect(() => { reloadLeadsFromApi(); }, []);

      // Task 7: globalCallLimit — localStorage dan o'qish (login paytida saqlanadi)
      const [globalCallLimit, setGlobalCallLimit] = useState(() => {
        const saved = localStorage.getItem('mizon_callLimit');
        return saved ? parseInt(saved) || 5 : 5;
      });
      // Startup: API dan call_limit yuklash (localStorage ga sync)
      useEffect(() => {
        const t = localStorage.getItem('mizon_token');
        if (!t) return;
        fetch('/api/company/settings', { headers: { 'Authorization': 'Bearer ' + t } })
          .then(r => r.ok ? r.json() : null)
          .then(d => {
            if (d?.call_limit) {
              setGlobalCallLimit(d.call_limit);
              localStorage.setItem('mizon_callLimit', String(d.call_limit));
            }
          }).catch(() => {});
      }, []);
      useEffect(() => { localStorage.setItem('mizon_pipelines', JSON.stringify(pipelines)); }, [pipelines]);
      useEffect(() => { localStorage.setItem('mizon_columnsMap', JSON.stringify(columnsMap)); }, [columnsMap]);
      useEffect(() => { localStorage.setItem('mizon_leads', JSON.stringify(leads)); }, [leads]);

      const [activePipe, setActivePipe] = useState(pipelines[0]?.id || null);
      // selectedLeadId — localStorage ga saqlanadi (refresh'dan keyin karta ochiq qoladi)
      const [selectedLeadId, setSelectedLeadId] = useState(() => {
        const tab   = localStorage.getItem('mizon_activeTab');
        const saved = localStorage.getItem('mizon_selectedLeadId');
        if (!saved || tab !== 'leads') return null;
        const n = parseInt(saved);
        return isNaN(n) ? saved : n; // string ID (L_xxx) yoki raqam
      });
      useEffect(() => {
        if (selectedLeadId != null) localStorage.setItem('mizon_selectedLeadId', String(selectedLeadId));
        else localStorage.removeItem('mizon_selectedLeadId');
      }, [selectedLeadId]);
      // Mobil: yangi lid ochilganda "Ma'lumot" tabidan boshlaymiz; "Yozishma"ga o'tganda oxirgi xabarga tushamiz
      useEffect(() => { setLeadMobileTab('profile'); }, [selectedLeadId]);
      useEffect(() => {
        if (leadMobileTab !== 'chat') return;
        const t = setTimeout(() => { const el = chatLogsRef.current; if (el) el.scrollTop = el.scrollHeight; }, 30);
        return () => clearTimeout(t);
      }, [leadMobileTab]);

      // ── Chat oynasi ochilganda eng oxirgi (yangi) xabarga aylantirish ──
      const chatLogsRef = useRef(null);
      const _selChatLen = leads.find(l => l.id == selectedLeadId)?.chatLogs?.length || 0;
      useEffect(() => {
        if (!selectedLeadId) return;
        const el = chatLogsRef.current;
        if (!el) return;
        requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; });
      }, [selectedLeadId, _selChatLen]);

      // ── Auto-claim: lead birinchi ochilganda — kim birinchi ochsa — o'sha mas'ul ──
      // Faqat ichki userlar (CEO/MANAGER) uchun. WATCHER va SUPERADMIN claim qilmaydi (kuzatuvchi).
      // Idempotent: backend claimed_at IS NULL shartiga ko'ra atomar.
      const claimAttemptedRef = useRef(new Set());
      useEffect(() => {
        if (!selectedLeadId || !authUser) return;
        if (['SUPERADMIN', 'WATCHER'].includes(authUser.role)) return;
        // Avval shu sessiyada urinilgan bo'lsa — qaytadan urinmaymiz
        const key = String(selectedLeadId);
        if (claimAttemptedRef.current.has(key)) return;
        const lead = leads.find(l => String(l.id) === key);
        if (!lead) return; // leadlar hali yuklanmadi — keyingi render'da qayta urinamiz
        if (lead.claimedAt) { claimAttemptedRef.current.add(key); return; } // allaqachon claim qilingan
        const token = localStorage.getItem('mizon_token');
        if (!token) return;
        claimAttemptedRef.current.add(key);
        fetch(`/api/leads/${selectedLeadId}/claim`, {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        })
          .then(r => r.ok ? r.json() : null)
          .then(d => {
            if (d && d.claimed && d.lead) {
              // Local state'da owner va claimedAt'ni darhol yangilaymiz
              setLeads(prev => prev.map(l =>
                String(l.id) === String(d.lead.id)
                  ? { ...l, owner: d.lead.owner, claimedAt: d.lead.claimed_at, claimedBy: d.lead.claimed_by,
                      chatLogs: typeof d.lead.chatlogs === 'string' ? JSON.parse(d.lead.chatlogs) : (d.lead.chatlogs || l.chatLogs) }
                  : l
              ));
            }
          })
          .catch(() => {}); // sukut — claim ixtiyoriy yaxshilanish
      }, [selectedLeadId, authUser, leads]);
      const [taskDescInput, setTaskDescInput] = useState('');
      const [taskDateInput, setTaskDateInput] = useState('');
      const [taskAssignee, setTaskAssignee] = useState('');
      const [showTaskInput, setShowTaskInput] = useState(false);
      const [showCompleteModal, setShowCompleteModal] = useState(false);
      const [taskCompleteNote, setTaskCompleteNote] = useState('');
      const [inlineCompleteId, setInlineCompleteId] = useState(null);
      const [inlineCompleteNote, setInlineCompleteNote] = useState('');
      const [chatMessageInput, setChatMessageInput] = useState('');
      const [showAddLead, setShowAddLead] = useState(false);
      const [newLeadForm, setNewLeadForm] = useState({name:'', phone:'', region:''});
      const [formFields, setFormFields] = useState(() => {
        const s = localStorage.getItem('mizon_formFields');
        return s ? JSON.parse(s) : [
          {id:'f1', label:'Ism va Familiya', key:'name', type:'text', required:true, placeholder:'Abdulla Qodiriy...'},
          {id:'f2', label:'Telefon raqam', key:'phone', type:'tel', required:true, placeholder:'+998 90 123 45 67'},
          {id:'f3', label:'Manzil', key:'region', type:'text', required:false, placeholder:'Toshkent shahri...'},
        ];
      });
      useEffect(() => { localStorage.setItem('mizon_formFields', JSON.stringify(formFields)); }, [formFields]);

      // Mijoz kartasidagi qo'shimcha (custom) maydonlar
      // Asosiy manba — server (companies.extra_settings.cardFields), shuning uchun ular
      // barcha xodimlar va qurilmalarda bir xil ko'rinadi. localStorage faqat kesh:
      // sahifa ochilishida darhol chizish va oflayn zaxira uchun.
      const [cardFields, setCardFields] = useState(() => {
        try { return JSON.parse(localStorage.getItem('mizon_cardFields') || '[]'); } catch { return []; }
      });
      const _cfServerJson = React.useRef(null); // serverdagi oxirgi ma'lum holat (JSON)
      const _cfLoaded     = React.useRef(false);
      const _cfSaveTimer  = React.useRef(null);

      // Birinchi mount'da serverdan yuklaymiz (GET barcha rollar uchun ochiq)
      useEffect(() => {
        const t = localStorage.getItem('mizon_token');
        if (!t) { _cfLoaded.current = true; return; }
        const hdrs = { 'Content-Type':'application/json', 'Authorization':'Bearer ' + t };
        fetch('/api/company/settings', { headers: hdrs })
          .then(r => r.ok ? r.json() : null)
          .then(async d => {
            let extra = d?.extra_settings ?? {};
            if (typeof extra === 'string') { try { extra = JSON.parse(extra); } catch { extra = {}; } }
            if (!extra || typeof extra !== 'object') extra = {};
            if (Array.isArray(extra.cardFields)) {
              _cfServerJson.current = JSON.stringify(extra.cardFields);
              setCardFields(extra.cardFields);
              return;
            }
            // Serverda hali yo'q — brauzerda qolgan eski sozlamalarni bir marta ko'chiramiz.
            // (PUT faqat CEO'da o'tadi; boshqa rollarda jimgina o'tkazib yuboriladi.)
            if (cardFields.length) {
              try {
                const r = await fetch('/api/company/settings', {
                  method: 'PUT', headers: hdrs,
                  body: JSON.stringify({ extra_settings: { ...extra, cardFields } }),
                });
                if (r.ok) _cfServerJson.current = JSON.stringify(cardFields);
              } catch {}
            }
          })
          .catch(()=>{})
          .finally(() => { _cfLoaded.current = true; });
      }, []);

      // O'zgarganda: localStorage'ga kesh + serverga debounce bilan saqlash.
      // PUT faqat CEO uchun ruxsat etilgan — boshqa rollarda jimgina e'tiborsiz qoldiriladi.
      useEffect(() => {
        localStorage.setItem('mizon_cardFields', JSON.stringify(cardFields));
        if (!_cfLoaded.current) return;                       // serverdan yuklanmaguncha yozmaymiz
        const cur = JSON.stringify(cardFields);
        if (cur === _cfServerJson.current) return;            // o'zgarish yo'q — PUT shart emas
        const t = localStorage.getItem('mizon_token');
        if (!t) return;
        clearTimeout(_cfSaveTimer.current);
        _cfSaveTimer.current = setTimeout(async () => {
          const hdrs = { 'Content-Type':'application/json', 'Authorization':'Bearer ' + t };
          try {
            // Yozishdan oldin serverdagi eng so'nggi extra_settings'ni olamiz, aks holda
            // boshqa modullar (masalan Marketing) yozgan kalitlarni o'chirib yuborishimiz mumkin.
            const g = await fetch('/api/company/settings', { headers: hdrs });
            let extra = g.ok ? ((await g.json())?.extra_settings ?? {}) : {};
            if (typeof extra === 'string') { try { extra = JSON.parse(extra); } catch { extra = {}; } }
            if (!extra || typeof extra !== 'object') extra = {};
            const r = await fetch('/api/company/settings', {
              method: 'PUT', headers: hdrs,
              body: JSON.stringify({ extra_settings: { ...extra, cardFields } }),
            });
            if (r.ok) _cfServerJson.current = cur;
          } catch {}
        }, 600);
      }, [cardFields]);

      // Forma sarlavhasi va qo'shimcha matn (Veb Shakl sozlamalari)
      const [formSettings, setFormSettings] = useState({ form_title:'', form_subtitle:'' });
      const [formSettingsSaving, setFormSettingsSaving] = useState(false);
      useEffect(() => {
        const t = localStorage.getItem('mizon_token');
        if (!t) return;
        fetch('/api/company/settings', {headers:{'Authorization':'Bearer '+t}})
          .then(r=>r.ok?r.json():null).then(d=>{if(d) setFormSettings({form_title:d.form_title||'',form_subtitle:d.form_subtitle||''}); }).catch(()=>{});
      }, []);
      const saveFormSettings = async () => {
        setFormSettingsSaving(true);
        const t = localStorage.getItem('mizon_token');
        try {
          const r = await fetch('/api/company/settings',{method:'PUT',headers:{'Content-Type':'application/json','Authorization':'Bearer '+t},body:JSON.stringify(formSettings)});
          const d = await r.json(); alert(d.success?'✅ Saqlandi!':'❌ '+(d.error||'Xato'));
        } catch(e){alert('❌ Server xatosi');}
        setFormSettingsSaving(false);
      };

      // VoIP holat — Integratsiyalar bo'limidan sozlanganmi?
      const [voipConfigured, setVoipConfigured] = useState(false);
      useEffect(() => {
        const t = localStorage.getItem('mizon_token');
        if (!t || !authUser) return;
        fetch('/api/voip/config', { headers: { 'Authorization': 'Bearer ' + t } })
          .then(r => r.ok ? r.json() : null)
          .then(d => { if (d) setVoipConfigured(d.configured === true); })
          .catch(() => {});
      }, [authUser?.companyId]);

      // Xodimlar ro'yxatini API dan yuklash (lead karta "Mas'ul xodim" dropdown + loglar)
      useEffect(() => {
        const t = localStorage.getItem('mizon_token');
        if (!t || !authUser) return;
        fetch('/api/company/users', { headers: { 'Authorization': 'Bearer ' + t } })
          .then(r => r.ok ? r.json() : null)
          .then(d => { if (Array.isArray(d) && d.length > 0) setUsers(d); })
          .catch(() => {});
      }, [authUser?.companyId]);

      const [editingLead, setEditingLead] = useState(false);
      // Tahrirlashga kirishda lead'ning asl nusxasini saqlaymiz (audit trail uchun)
      const [editLeadSnapshot, setEditLeadSnapshot] = useState(null);

      // syncLeadToAPI holati: null | 'saving' | 'saved' | 'error'
      const [syncStatus, setSyncStatus] = useState(null);
      useEffect(() => {
        if (!syncStatus || syncStatus === 'saving') return;
        const delay = syncStatus === 'error' ? 4000 : 2500;
        const t = setTimeout(() => setSyncStatus(null), delay);
        return () => clearTimeout(t);
      }, [syncStatus]);

      // O'zgargan maydonlarni aniqlash va audit matni yaratish
      const buildAuditChanges = (oldLead, newLead) => {
        if (!oldLead || !newLead) return [];
        const FIELDS = {
          name:   'Ism',
          phone:  'Telefon',
          region: 'Manzil',
          source: 'Manba',
          owner:  "Mas'ul xodim",
        };
        return Object.entries(FIELDS)
          .filter(([k]) => (oldLead[k] || '') !== (newLead[k] || ''))
          .map(([k, label]) => `${label}: "${oldLead[k] || '—'}" → "${newLead[k] || '—'}"`);
      };

      // Saqlash paytida audit log yarataib chatLogs ga qo'shish
      const applyAuditAndSave = (lead, snapshot) => {
        const changes = buildAuditChanges(snapshot, lead);
        let finalLead = lead;
        if (changes.length > 0) {
          const auditEntry = {
            type:  'audit',
            date:  new Date().toISOString(),
            by:    authUser?.username || '?',
            text:  `✏️ ${authUser?.username || 'Noma\'lum'} o\'zgartirdi: ${changes.join(' | ')}`,
          };
          finalLead = { ...lead, chatLogs: [...(lead.chatLogs || []), auditEntry] };
          setLeads(prev => prev.map(l => String(l.id) === String(lead.id) ? finalLead : l));
        }
        syncLeadToAPI(finalLead);
        setHasUnsavedChanges(false);
        setEditLeadSnapshot(null);
        return finalLead;
      };

      // ── Lidni o'chirish (faqat CEO/SUPERADMIN) ──
      const handleDeleteLead = (id) => {
        if (!window.confirm("Bu lidni butunlay o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi!")) return;
        const closeAndRemove = () => {
          setLeads(prev => prev.filter(l => String(l.id) !== String(id)));
          setSelectedLeadId(null); setHasUnsavedChanges(false); setEditLeadSnapshot(null);
        };
        // Hali API ga saqlanmagan lokal lid — to'g'ridan-to'g'ri olib tashlaymiz
        if (String(id).startsWith('L_') || String(id).startsWith('EXT_')) { closeAndRemove(); return; }
        fetch('/api/leads/' + id, { method:'DELETE', headers: getAuthHeaders() })
          .then(async res => {
            if (res.status === 401) { forceLogout(); return; }
            if (res.status === 403) { alert("Faqat CEO lidlarni o'chira oladi"); return; }
            if (!res.ok) { const b = await res.text().catch(()=> ''); alert("O'chirishda xato: " + res.status + ' ' + b); return; }
            closeAndRemove();
          })
          .catch(err => alert("Tarmoq xatosi — o'chirib bo'lmadi: " + err.message));
      };

      const [searchQuery, setSearchQuery] = useState('');
      const [filterSource, setFilterSource] = useState('all');
      const [filterOwner,  setFilterOwner]  = useState('all');
      const [filterSla,    setFilterSla]    = useState('all');
      const [callingLeadId, setCallingLeadId] = useState(null); // VoIP: active call lead ID
      const [phoneMenuOpen, setPhoneMenuOpen] = useState(false); // Lead paneli: telefon ustidagi manba tanlash menyusi
      const [smsPrompt, setSmsPrompt] = useState(null); // {leadId, phone} — SMS yozish oynasi
      const [smsText, setSmsText] = useState('');
      const [smsSending, setSmsSending] = useState(false);
      const phoneMenuRef = useRef(null);
      useEffect(() => {
        if (!phoneMenuOpen) return;
        const onDoc = (e) => { if (phoneMenuRef.current && !phoneMenuRef.current.contains(e.target)) setPhoneMenuOpen(false); };
        const onEsc = (e) => { if (e.key === 'Escape') setPhoneMenuOpen(false); };
        document.addEventListener('mousedown', onDoc);
        document.addEventListener('keydown',   onEsc);
        return () => {
          document.removeEventListener('mousedown', onDoc);
          document.removeEventListener('keydown',   onEsc);
        };
      }, [phoneMenuOpen]);

      // Note: isFormMode endi PublicLeadFormView komponentida — yuqorida early return qilingan.

      const [, setTick] = useState(0);
      useEffect(() => { const iv = setInterval(()=>setTick(t=>t+1), 60000); return ()=>clearInterval(iv); }, []);
      const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

      // ── Refs: event handler'lar uchun joriy state ni saqlash (stale closure oldini olish) ──
      const stateRefs = useRef({ selectedLeadId: null, showAddLead: false, showCompleteModal: false, activeTab: 'dashboard', editLeadSnapshot: null, editingLead: false, hasUnsavedChanges: false, leads: [], authUser: null });
      useEffect(() => {
        stateRefs.current = { selectedLeadId, showAddLead, showCompleteModal, activeTab, editLeadSnapshot, editingLead, hasUnsavedChanges, leads, authUser };
      }, [selectedLeadId, showAddLead, showCompleteModal, activeTab, editLeadSnapshot, editingLead, hasUnsavedChanges, leads, authUser]);

      // ── Orqaga tugmasi (touchpad swipe / browser back) ──────────
      useEffect(() => {
        if (!authUser) return;
        // Ilovadan chiqib ketmaslik uchun history ga bir qadam qo'shamiz
        history.pushState({ mizonCRM: true }, '', window.location.href);
        const handlePopState = () => {
          // Darhol yangi state push qilib, brauzer orqaga ketishini to'xamiz
          history.pushState({ mizonCRM: true }, '', window.location.href);
          const s = stateRefs.current;
          if (s.selectedLeadId) {
            setSelectedLeadId(null); setShowCompleteModal(false); setHasUnsavedChanges(false);
          } else if (s.showCompleteModal) {
            setShowCompleteModal(false);
          } else if (s.showAddLead) {
            setShowAddLead(false);
          } else if (s.activeTab !== 'dashboard') {
            setActiveTab('dashboard');
          }
        };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
      }, [authUser]);

      // ── Klaviatura: ESC va Enter ─────────────────────────────────
      // [] — bir marta ro'yxatdan o'tadi, stateRefs orqali har doim yangi qiymatlar o'qiladi
      useEffect(() => {
        const handleKeyDown = (e) => {
          const s = stateRefs.current;

          // ── ESC: bekor qilish va yopish ──────────────────────────
          if (e.key === 'Escape') {
            if (s.selectedLeadId) {
              // Tahrirlash rejimida bo'lsa — snapshot ga qaytarish (o'zgarishlar saqlanmaydi)
              if (s.editLeadSnapshot) {
                setLeads(prev => prev.map(l =>
                  String(l.id) === String(s.selectedLeadId) ? s.editLeadSnapshot : l
                ));
                setEditLeadSnapshot(null);
                setEditingLead(false);
              }
              setSelectedLeadId(null); setShowCompleteModal(false); setHasUnsavedChanges(false);
            } else if (s.showCompleteModal) {
              setShowCompleteModal(false);
            } else if (s.showAddLead) {
              setShowAddLead(false);
            }
            return;
          }

          // ── Enter: saqlash va yopish ──────────────────────────────
          if (e.key === 'Enter' && s.selectedLeadId) {
            // Matn kiritish maydonlarida Enter ni ushlamaymiz
            if (e.target.id === 'chatMessageInputBox') return;
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

            // Joriy leadni leads massividan topamiz
            const currentLead = (s.leads || []).find(l => String(l.id) === String(s.selectedLeadId));
            if (currentLead) {
              // applyAuditAndSave mantiqini inline bajarish (stale closure yo'q)
              const snapshot = s.editLeadSnapshot;
              const FIELDS = { name: 'Ism', phone: 'Telefon', region: 'Manzil', source: 'Manba', owner: "Mas'ul xodim" };
              const changes = snapshot
                ? Object.entries(FIELDS)
                    .filter(([k]) => (snapshot[k] || '') !== (currentLead[k] || ''))
                    .map(([k, label]) => `${label}: "${snapshot[k] || '—'}" → "${currentLead[k] || '—'}"`)
                : [];
              let finalLead = currentLead;
              if (changes.length > 0) {
                const by = s.authUser?.username || "Noma'lum";
                finalLead = {
                  ...currentLead,
                  chatLogs: [...(currentLead.chatLogs || []), {
                    type: 'audit', date: new Date().toISOString(), by,
                    text: `✏️ ${by} o'zgartirdi: ${changes.join(' | ')}`,
                  }],
                };
                setLeads(prev => prev.map(l => String(l.id) === String(currentLead.id) ? finalLead : l));
                // Faqat haqiqiy o'zgarishlar bo'lganda API ga saqlash
                if (!String(finalLead.id).startsWith('L_') && !String(finalLead.id).startsWith('EXT_')) {
                  setSyncStatus('saving');
                  const token = localStorage.getItem('mizon_token');
                  fetch('/api/leads/' + finalLead.id, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
                    body: JSON.stringify({
                      status:             stageMapRef.current.toDbId[finalLead.status] || finalLead.status,
                      name:               finalLead.name,
                      phone:              finalLead.phone,
                      region:             finalLead.region,
                      source:             finalLead.source,
                      actualCallAttempts: finalLead.actualCallAttempts,
                      deadline:           finalLead.deadline,
                      taskDescription:    finalLead.taskDescription,
                      chatLogs:           finalLead.chatLogs,
                      owner:              finalLead.owner,
                      customData:         finalLead.customData || {},
                    }),
                  })
                    .then(res => { if (!res.ok) setSyncStatus('error'); else setSyncStatus('saved'); })
                    .catch(() => setSyncStatus('error'));
                }
              }
            }

            setEditingLead(false);
            setEditLeadSnapshot(null);
            setSelectedLeadId(null); setShowCompleteModal(false); setHasUnsavedChanges(false);
          }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
      }, []);

      const handleLogin = async (e) => {
        e.preventDefault();
        if (loginLock && loginLock.secsLeft > 0) return; // bloklangan
        setLoginLoading(true); setLoginError('');
        try {
          const res = await fetch('/api/auth/login', {
            method:'POST', headers:{'Content-Type':'application/json'},
            body: JSON.stringify({ username:loginForm.username, password:loginForm.password, company_slug: companySlug })
          });
          const data = await res.json();
          if (!res.ok) {
            if (data.locked && data.secsLeft) {
              setLoginLock({ secsLeft: data.secsLeft, until: Date.now() + data.secsLeft * 1000 });
              setLoginError('');
            } else {
              setLoginError(data.error || "Login yoki parol noto'g'ri");
              if (data.attemptsLeft !== undefined) {
                setLoginError(data.error || `Login yoki parol noto'g'ri. ${data.attemptsLeft} ta urinish qoldi.`);
              }
            }
            setLoginLoading(false); return;
          }
          setLoginLock(null);
          // Yangi login — eski kompaniya ma'lumotlarini tozalash
          clearCompanyCache();
          localStorage.setItem('mizon_token', data.token);
          localStorage.setItem('mizon_session', JSON.stringify(data.user));
          if (data.user.callLimit) localStorage.setItem('mizon_callLimit', String(data.user.callLimit));
          setAuthUser(data.user);
          setActiveTab('dashboard');
        } catch {
          // Fallback: local demo auth
          const match = users.find(u => u.username===loginForm.username && u.password===loginForm.password);
          if (match) { setAuthUser(match); localStorage.setItem('mizon_session', JSON.stringify(match)); setActiveTab('dashboard'); }
          else setLoginError("Server bilan ulanishda xato. Login yoki parol noto'g'ri.");
        } finally { setLoginLoading(false); }
      };

      // ── Bildirishnoma yordamchi funksiyalari ─────────────────────────────────
      // MUHIM: barcha hook'lar (useCallback, useEffect) `if(!authUser)` va `if(role==='SUPERADMIN')`
      // early return'laridan OLDIN chaqirilishi shart — aks holda React #310 (hook count mismatch).
      const _notifTypes = { sla_danger:'🔴', sla_warning:'🟡', new_lead:'🆕', stage_changed:'🔄', call_limit:'📵', call_logged:'📞', voip_incoming:'📲', ext_lead:'🌐', task_assigned:'📌', billing:'💳' };
      const notifIcon = (type) => _notifTypes[type] || '🔔';
      const timeAgo   = (iso)  => {
        const d = Date.now() - new Date(iso).getTime();
        if (d < 60000)    return 'Az oldin';
        if (d < 3600000)  return Math.round(d/60000)    + ' daq. oldin';
        if (d < 86400000) return Math.round(d/3600000)  + ' soat oldin';
        return Math.round(d/86400000) + ' kun oldin';
      };
      const unreadCount = notifications.filter(n => !n.read).length;
      const markRead    = (id) => setNotifications(prev => prev.map(n => n.id===id ? {...n,read:true} : n));
      const markAllRead = ()   => setNotifications(prev => prev.map(n => ({...n, read:true})));
      const deleteNotif = (id) => setNotifications(prev => prev.filter(n => n.id!==id));
      const addNotif = React.useCallback((type, title, body, leadId = null) => {
        setNotifications(prev => {
          // SLA bildirishnomalar: bir xil leadId + type uchun 1 soat ichida qayta yaratmaslik
          if (type.startsWith('sla_') && leadId != null) {
            const dup = prev.some(n => n.type===type && String(n.leadId)===String(leadId) && !n.read &&
              (Date.now() - new Date(n.createdAt).getTime()) < 3600000);
            if (dup) return prev;
          }
          const newN = { id:'n_'+Date.now()+'_'+Math.random().toString(36).slice(2,6), type, title, body, leadId, createdAt:new Date().toISOString(), read:false };
          return [newN, ...prev].slice(0, 60);
        });
      }, []);
      // reloadLeadsFromApi addNotif'ni ref orqali chaqirsin (closure muammosini chetlab o'tish)
      React.useEffect(() => { addNotifRef.current = addNotif; }, [addNotif]);

      // Bildirishnoma ovozi — yumshoq ikki notali "ding-dong" qo'ng'iroq (throttled + mute)
      const audioCtxRef  = React.useRef(null);
      const lastSoundRef = React.useRef(0);
      const notifMutedRef = React.useRef(notifMuted);
      useEffect(() => { notifMutedRef.current = notifMuted; }, [notifMuted]);
      const playNotifSound = React.useCallback(() => {
        if (notifMutedRef.current) return;
        // Bir vaqtda ko'p bildirishnoma kelsa — ovozni takrorlamaslik (1.2s oralig'i)
        const now = Date.now();
        if (now - lastSoundRef.current < 1200) return;
        lastSoundRef.current = now;
        try {
          let ctx = audioCtxRef.current;
          if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); audioCtxRef.current = ctx; }
          if (ctx.state === 'suspended') ctx.resume();
          const t0 = ctx.currentTime;
          // Master gain — umumiy balandlik va yumshoq tugash
          const master = ctx.createGain();
          master.gain.setValueAtTime(0.0001, t0);
          master.connect(ctx.destination);
          // Ikki nota: E6 (1318.5Hz) → C6 (1046.5Hz) — tiniq, xush ohang
          const notes = [
            { f: 1318.51, at: 0.00 },
            { f: 1046.50, at: 0.13 },
          ];
          notes.forEach(({ f, at }) => {
            const start = t0 + at;
            const g = ctx.createGain();
            g.connect(master);
            g.gain.setValueAtTime(0.0001, start);
            g.gain.exponentialRampToValueAtTime(0.32, start + 0.012); // tez attack
            g.gain.exponentialRampToValueAtTime(0.0001, start + 0.42); // bell-simon decay
            // Asosiy sine + yumshoq harmonik (bell tembri uchun)
            const o1 = ctx.createOscillator();
            o1.type = 'sine'; o1.frequency.setValueAtTime(f, start);
            o1.connect(g);
            const o2 = ctx.createOscillator();
            o2.type = 'sine'; o2.frequency.setValueAtTime(f * 2.01, start);
            const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.18, start);
            o2.connect(g2); g2.connect(g);
            o1.start(start); o2.start(start);
            o1.stop(start + 0.45); o2.stop(start + 0.45);
          });
          master.gain.exponentialRampToValueAtTime(0.9, t0 + 0.02);
          master.gain.setValueAtTime(0.9, t0 + 0.5);
        } catch(e) {}
      }, []);
      // Polling callback'lar (yangi lid / VoIP) ichidan chaqirish uchun ref
      const playSoundRef = React.useRef(null);
      useEffect(() => { playSoundRef.current = playNotifSound; }, [playNotifSound]);

      // ── Obuna muddati tugashi haqida bildirishnoma (faqat CEO uchun) ─────────
      React.useEffect(() => {
        if (!authUser || authUser.role !== 'CEO') return;
        const token = localStorage.getItem('mizon_token');
        if (!token) return;
        const cid = authUser.companyId || 'local';
        const today = new Date().toISOString().slice(0,10);
        const seenKey = `mizon_billing_notif_${cid}_${today}`;
        if (localStorage.getItem(seenKey)) return; // bugun aytildi
        fetch('/api/billing/me', { headers:{'Authorization':'Bearer '+token} })
          .then(r => r.ok ? r.json() : null)
          .then(d => {
            const sub = d?.subscription;
            if (!sub || !sub.expires_at) return;
            const exp = new Date(sub.expires_at);
            const now = new Date();
            const daysLeft = Math.ceil((exp - now) / 86400000);
            let title = null, body = null;
            if (daysLeft < 0) {
              const overdueDays = Math.abs(daysLeft);
              const grace = sub.grace_until ? new Date(sub.grace_until) : null;
              const graceLeft = grace ? Math.ceil((grace - now) / 86400000) : null;
              title = '🔴 Obuna muddati tugagan!';
              body = `${overdueDays} kun avval tugagan${graceLeft != null && graceLeft > 0 ? `. ${graceLeft} kun ichida to'lov qilinmasa akkaunt bloklanadi.` : '. Akkaunt yaqinda bloklanadi!'}`;
            } else if (daysLeft === 0) {
              title = '⏰ Obuna bugun tugaydi!';
              body = "Bugun yangilash kerak — aks holda akkaunt bloklanadi.";
            } else if (daysLeft <= 7) {
              title = `📅 Obuna ${daysLeft} kun qoldi`;
              body = `Tarifingiz ${exp.toLocaleDateString('uz-UZ')} kuni tugaydi. To'lov qilishni unutmang!`;
            }
            if (title) {
              addNotif('billing', title, body, null);
              localStorage.setItem(seenKey, '1');
            }
          })
          .catch(() => {});
      }, [authUser, addNotif]);

      // Menga tayinlangan vazifalarni tekshirish
      useEffect(() => {
        if (!authUser) return;
        const notifiedKey = `mizon_task_ntf_${authUser.companyId||'local'}_${authUser.username}`;
        const notified = new Set(JSON.parse(localStorage.getItem(notifiedKey) || '[]'));
        let changed = false;
        leads.forEach(l => {
          if (!l.deadline || !l.taskAssignee) return;
          if (l.taskAssignee !== authUser.username) return;
          const taskKey = `${l.id}_${l.deadline}`;
          if (!notified.has(taskKey)) {
            notified.add(taskKey); changed = true;
            addNotif('task_assigned', '📌 Sizga vazifa belgilandi',
              `${l.name} — "${l.taskDescription||'Vazifa'}" → ${new Date(l.deadline).toLocaleString()}`, l.id);
            playNotifSound();
          }
        });
        if (changed) localStorage.setItem(notifiedKey, JSON.stringify([...notified].slice(-200)));
      }, [leads, authUser]);

      // SLA tekshiruvi — har 5 daqiqada + leads o'zgarganda
      useEffect(() => {
        if (!authUser) return;
        const check = () => {
          const now = Date.now();
          leads.forEach(l => {
            if (!l.deadline || ['WON','LOST'].includes(l.status)) return;
            const dl  = new Date(l.deadline).getTime();
            const dif = dl - now;
            const nm  = l.name || ('Lead #' + l.id);
            if (dif < 0) {
              const h = Math.abs(Math.round(dif / 3600000));
              addNotif('sla_danger', '⏰ Kechikkan vazifa', `${nm} — ${h > 0 ? h + ' soat' : 'bir necha daqiqa'} kechikdi`, l.id);
            } else if (dif < 3600000) {
              addNotif('sla_warning', '⚡ Muddat yaqinlashmoqda', `${nm} — ${Math.round(dif/60000)} daqiqada muddat tugaydi`, l.id);
            }
          });
        };
        check();
        const iv = setInterval(check, 300000); // har 5 daqiqa
        return () => clearInterval(iv);
      }, [leads, authUser]);

      // Kiruvchi qo'ng'iroqlar — har 30 sek polling (Moizvonki webhook orqali keladiganlar)
      useEffect(() => {
        if (!authUser) return;
        const poll = async () => {
          try {
            const r = await fetch('/api/calls/recent', { headers: getAuthHeaders() });
            if (!r.ok) return;
            const { events } = await r.json();
            if (!events?.length) return;
            events.forEach(ev => {
              const isNew  = ev.is_new_lead;
              const title  = ev.type === 'incoming' ? '📲 Kiruvchi qo\'ng\'iroq' : '📞 VoIP qo\'ng\'iroq';
              const body   = isNew
                ? `${ev.phone} — yangi mijoz avtomatik qo'shildi`
                : `${ev.phone}${ev.lead_name ? ' — ' + ev.lead_name : ''}`;
              addNotif('voip_incoming', title, body, ev.lead_id || null);
              playSoundRef.current?.();
            });
            reloadLeadsFromApi(); // yangi/yangilangan leadlarni ko'rsatish
          } catch { /* server yo'q — skip */ }
        };
        const iv = setInterval(poll, 30000);
        return () => clearInterval(iv);
      }, [authUser, addNotif]);

      // Veb-forma / tashqi lidlar — har 20 sek pipeline'ni avtomatik yangilash.
      // ⚠️ Bu interval avval webhook oynasidagi tanlovlarni reset qilardi (komponent
      //    har re-render'da qaytadan yaratilardi). Bu muammo V62'da __WebhookFlowImpl
      //    kesh patterni bilan to'g'irlandi — endi interval xavfsiz.
      // Visibilitychange ham qo'shildi: tab orqasidan qaytganda darhol yangilash.
      useEffect(() => {
        if (!authUser) return;
        const refresh = () => {
          if (document.visibilityState === 'visible') reloadLeadsFromApi();
        };
        const iv = setInterval(refresh, 20000);
        document.addEventListener('visibilitychange', refresh);
        return () => {
          clearInterval(iv);
          document.removeEventListener('visibilitychange', refresh);
        };
      }, [authUser]);

      // ── Kanban + tanlash + drag state hook'lari (early return'lardan oldin chaqirilishi shart) ──
      const kanbanBoardRef = React.useRef(null);
      const [kanbanCanScrollLeft,  setKanbanCanScrollLeft]  = React.useState(false);
      const [kanbanCanScrollRight, setKanbanCanScrollRight] = React.useState(false);
      React.useEffect(() => {
        const el = kanbanBoardRef.current;
        if (!el) return;
        el.addEventListener('scroll', updateKanbanScroll);
        updateKanbanScroll();
        return () => el.removeEventListener('scroll', updateKanbanScroll);
      }, [columnsMap, activePipe]);
      const kanbanDragScroll = React.useRef({ active:false, startX:0, scrollLeft:0 });
      const [kanbanGrabbing, setKanbanGrabbing] = React.useState(false);
      // Ko'p tanlash rejimi (faqat CEO uchun ommaviy o'chirish)
      const [selectMode,  setSelectMode]  = React.useState(false);
      const [selectedIds, setSelectedIds] = React.useState(() => new Set());
      const [draggingLeadId, setDraggingLeadId] = React.useState(null);
      // CSV Import — fayldan lidlarni yuklash
      const csvFileInputRef = React.useRef(null);

      // Muvaffaqiyatsizlik sabablari — CEO Sozlamalardan boshqaradi. Lid "Yo'qotildi"
      // bosqichiga o'tkazilganda shu ro'yxatdan sabab tanlash majburiy qilinadi.
      // (early return'dan oldin — Rules of Hooks talabi)
      const [lostReasons, setLostReasons] = useState([]);
      const [lostReasonPrompt, setLostReasonPrompt] = useState(null); // {leadId, newStatus}
      useEffect(() => {
        if (!authUser) return;
        fetch('/api/lost-reasons', { headers: getAuthHeaders() })
          .then(r => r.ok ? r.json() : null)
          .then(d => { if (Array.isArray(d?.reasons)) setLostReasons(d.reasons); })
          .catch(() => {});
      }, [authUser]);

      if(!authUser) {
        const loginTitle   = isSuperAdminMode ? 'MIZON SUPER ADMIN' : (companyInfo?.name || 'MIZON CRM');
        const loginSubtitle = isSuperAdminMode
          ? 'Platforma boshqaruvi. Faqat vakolatli foydalanuvchilar.'
          : companyInfo?.name
            ? `${companyInfo.name} — CRM tizimiga xush kelibsiz`
            : 'Tizimga kirish uchun xodim ruxsatnomasini kiriting.';
        const logoLetter = isSuperAdminMode ? 'S' : (companyInfo?.name?.[0]?.toUpperCase() || 'M');
        const logoBg     = isSuperAdminMode ? 'linear-gradient(135deg,#6366f1,#4f46e5)' : 'var(--primary-container)';
        return (
          <div className="login-overlay">
            <form onSubmit={handleLogin} className="login-box">
              <div style={{width:'52px', height:'52px', background:logoBg, borderRadius:'14px', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 18px', boxShadow:'0 0 28px rgba(1,167,80,0.25)'}}>
                <span style={{fontSize:'22px', fontWeight:800, color:'#fff', fontFamily:'var(--font-label)'}}>{logoLetter}</span>
              </div>
              <h1 style={{fontSize:'24px', marginBottom:'5px', fontWeight:800, letterSpacing:'-0.6px'}}>{loginTitle}</h1>
              <p style={{color:'var(--text-muted)', marginBottom:'24px', fontSize:'12px', lineHeight:1.5}}>{loginSubtitle}</p>
              {/* Lockout banner */}
              {loginLock && loginLock.secsLeft > 0 && (
                <div style={{background:'rgba(239,68,68,0.08)', border:'2px solid rgba(239,68,68,0.4)', color:'#ef4444', borderRadius:'10px', padding:'14px 16px', fontSize:'13px', marginBottom:'14px', textAlign:'center'}}>
                  <div style={{fontSize:'26px', marginBottom:'6px'}}>🔒</div>
                  <div style={{fontWeight:700, marginBottom:'4px'}}>Kirish vaqtincha bloklandi</div>
                  <div style={{fontSize:'20px', fontWeight:800, fontVariantNumeric:'tabular-nums', letterSpacing:'0.04em', margin:'6px 0'}}>
                    {String(Math.floor(loginLock.secsLeft/60)).padStart(2,'0')}:{String(loginLock.secsLeft%60).padStart(2,'0')}
                  </div>
                  <div style={{fontSize:'11px', opacity:0.8}}>Blok tugagach qayta urinib ko'ring</div>
                </div>
              )}
              {loginError && !loginLock && (
                <div style={{background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.3)', color:'#ef4444', borderRadius:'8px', padding:'10px 14px', fontSize:'12px', marginBottom:'14px'}}>
                  {loginError}
                </div>
              )}
              <input className="input-base" placeholder={isSuperAdminMode ? "Super admin login" : "Email yoki login"} value={loginForm.username} onChange={e=>setLoginForm({...loginForm,username:e.target.value})} autoFocus disabled={!!(loginLock && loginLock.secsLeft > 0)} />
              <div style={{position:'relative', marginBottom:'0'}}>
                <input className="input-base" type={showLoginPass ? 'text' : 'password'} placeholder="Parol" value={loginForm.password} onChange={e=>setLoginForm({...loginForm,password:e.target.value})} disabled={!!(loginLock && loginLock.secsLeft > 0)} style={{marginBottom:0, paddingRight:'40px'}} />
                <button type="button" onClick={()=>setShowLoginPass(p=>!p)} tabIndex={-1}
                  style={{position:'absolute', right:'10px', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', padding:'4px', color:'var(--text-muted)', display:'flex', alignItems:'center', lineHeight:1}}>
                  <span className="material-symbols-outlined" style={{fontSize:'18px', userSelect:'none'}}>
                    {showLoginPass ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
              <button className="btn-primary" style={{width:'100%', marginTop:'8px', padding:'12px', fontSize:'14px', opacity:(loginLoading||(loginLock&&loginLock.secsLeft>0))?0.5:1}} type="submit" disabled={loginLoading||(loginLock&&loginLock.secsLeft>0)}>
                {loginLoading ? 'Tekshirilmoqda...' : (loginLock&&loginLock.secsLeft>0 ? `🔒 Bloklangan (${Math.ceil(loginLock.secsLeft/60)} daq)` : 'Tizimga Kirish')}
              </button>
              {!isSuperAdminMode && (
                <div style={{marginTop:'16px', fontSize:'11px', color:'var(--text-muted)', textAlign:'center'}}>
                  {companySlug
                    ? <span>🌐 <b style={{color:'var(--primary)'}}>{companySlug}.mizon-crm.uz</b></span>
                    : <span>💡 Email yoki login va parolni kiriting</span>
                  }
                </div>
              )}
            </form>
          </div>
        );
      }

      const role = authUser.role;

      // ── Super Admin — full-screen panel ──────────────────────────
      if (role === 'SUPERADMIN') return <SuperAdminPanel authUser={authUser} onLogout={() => {
        clearCompanyCache();
        setAuthUser(null);
        localStorage.removeItem('mizon_session');
        localStorage.removeItem('mizon_token');
      }} />;

      const activeColumns = columnsMap[activePipe] || [];
      const activeLeads = leads.filter(l => l.pipelineId === activePipe);
      const selectedLeadData = leads.find(l => l.id == selectedLeadId);
      // Note: Bildirishnoma helperlari + hook'lar (addNotif, billing/task/SLA/VoIP/reload useEffect'lar)
      // endi `if(!authUser)` dan oldin chaqiriladi — React Rules of Hooks talabi.

      const syncLeadToAPI = (lead) => {
        if (String(lead.id).startsWith('L_') || String(lead.id).startsWith('EXT_')) return;
        setSyncStatus('saving');
        fetch('/api/leads/' + lead.id, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            status:             stageMapRef.current.toDbId[lead.status] || lead.status,
            name:               lead.name,
            phone:              lead.phone,
            region:             lead.region,
            source:             lead.source,
            actualCallAttempts: lead.actualCallAttempts,
            deadline:           lead.deadline,
            taskDescription:    lead.taskDescription,
            taskAssignee:       lead.taskAssignee || null,
            chatLogs:           lead.chatLogs,
            owner:              lead.owner,
            customData:         lead.customData || {},
            lostReason:         lead.lostReason || null,
          }),
        })
          .then(async res => {
            if (res.status === 401) { forceLogout(); return; }
            if (!res.ok) {
              const body = await res.text().catch(()=> '');
              console.error('SAQLASH XATOSI:', res.status, body);
              setSyncStatus('error');
              alert("Saqlashda xato (" + res.status + "):\n" + body + "\n\nO'zgarishlar serverga yozilmadi!");
              return;
            }
            setSyncStatus('saved');
          })
          .catch(err => {
            console.error('Sinxronlashda tarmoq xatosi:', err.message);
            setSyncStatus('error');
            alert("Tarmoq xatosi — o'zgarishlar saqlanmadi: " + err.message);
          });
      };

      const handleAddManualLead = (force) => {
        if(!newLeadForm.name||!newLeadForm.phone) return alert("Ism va Raqamni kiriting");
        const cols = columnsMap[activePipe];
        if(!cols||cols.length===0) return alert("Avval quvurga bosqich qo'shing");
        const initialStage = cols[0].id;
        const localLead = {
          id:'L_'+Date.now(), pipelineId:activePipe, name:newLeadForm.name, phone:newLeadForm.phone,
          region:newLeadForm.region||"Shahar noma'lum",
          source:'manual', owner:authUser.username, status:initialStage, actualCallAttempts:0, deadline:null, taskDescription:null,
          chatLogs:[{type:'sys', date:new Date().toISOString(), text:`Menejer (${authUser.username}) qo'lda kiritdi.`}]
        };
        fetch('/api/leads', {
          method:'POST', headers: getAuthHeaders(),
          body:JSON.stringify({name:newLeadForm.name, phone:newLeadForm.phone, region:newLeadForm.region, owner:authUser.username, pipelineId:activePipe, status:stageMapRef.current.toDbId[initialStage]||1, force: !!force})
        }).then(res=>res.json()).then(data => {
          // V63: telefon bo'yicha dublikat topildi — foydalanuvchidan tasdiq so'raymiz
          if (data.duplicate && !force) {
            const ex = data.existingLead || {};
            const proceed = window.confirm(
              `⚠️ Bu telefon raqam bilan lid allaqachon mavjud:\n"${ex.name || '?'}" (mas'ul: ${ex.owner || '—'})\n\nBaribir yangi lid sifatida qo'shilsinmi?`
            );
            if (proceed) handleAddManualLead(true);
            return;
          }
          if(data.success) localLead.id = data.lead.id;
          setLeads(prev=>[...prev,localLead]); setShowAddLead(false); setNewLeadForm({name:'',phone:'',region:''});
          addNotif('new_lead', '🆕 Yangi lead qo\'shildi', `${localLead.name} — qo'lda kiritildi (${authUser.username})`, localLead.id);
        }).catch(() => {
          setLeads(prev=>[...prev,localLead]); setShowAddLead(false); setNewLeadForm({name:'',phone:'',region:''});
          addNotif('new_lead', '🆕 Yangi lead qo\'shildi', `${localLead.name} — qo'lda kiritildi`, localLead.id);
        });
      };

      const handleTaskCreate = (id) => {
        if(!taskDateInput) return alert("Sana va vaqt kiritilishi shart!");
        if(new Date(taskDateInput) <= new Date()) return alert("O'tib ketgan vaqt uchun vazifa belgilab bo'lmaydi!");
        const assignee = taskAssignee || authUser.username;
        const base = leads.find(l => l.id == id);
        if(!base) return;
        const deadlineISO = new Date(taskDateInput).toISOString(); // local → UTC ISO (timezone xatosini tuzatadi)
        const targetLead = {...base, deadline:deadlineISO, taskDescription:taskDescInput||'Izohsiz vazifa', taskAssignee:assignee,
          chatLogs:[...base.chatLogs,{type:'sys', isTask:true, date:new Date().toISOString(), by:authUser.username, assignee,
            description: taskDescInput||'', deadline: deadlineISO, // har kartochka o'z muddatini saqlaydi

            text:`📌 Vazifa: "${taskDescInput||'Izohsiz vazifa'}" → ${new Date(taskDateInput).toLocaleString()}`}]};
        setLeads(prev=>prev.map(l => l.id==id ? targetLead : l));
        setTaskDateInput(''); setTaskDescInput(''); setTaskAssignee(''); setShowTaskInput(false); setHasUnsavedChanges(true);
        addNotif('task_assigned', '📌 Vazifa belgilandi', `${assignee} uchun: "${taskDescInput||'Izohsiz'}"`, id);
        playNotifSound();
        syncLeadToAPI(targetLead);
      };

      const handleTaskComplete = (id, noteOverride) => {
        const note = noteOverride !== undefined ? noteOverride : taskCompleteNote;
        const base = leads.find(l => l.id == id);
        if(!base) return;
        const targetLead = {...base, deadline:null, taskDescription:null, taskAssignee:null,
          chatLogs:[...base.chatLogs,{type:'sys', isTaskComplete:true, note:note||'', date:new Date().toISOString(), by:authUser.username,
            text:`✅ Vazifa yakunlandi! Natija: "${note||'Izohsiz bajardi'}"`}]};
        setLeads(prev=>prev.map(l => l.id==id ? targetLead : l));
        setShowCompleteModal(false); setTaskCompleteNote(''); setInlineCompleteId(null); setInlineCompleteNote('');
        setHasUnsavedChanges(true);
        syncLeadToAPI(targetLead);
      };

      // ---- VoIP: poll chatlogs until recording arrives (max ~2 min) ----
      const startCallPolling = (leadId) => {
        let attempts = 0;
        const interval = setInterval(async () => {
          attempts++;
          if (attempts >= 20) { clearInterval(interval); setCallingLeadId(null); return; }
          try {
            const r = await fetch(`/api/leads/${leadId}/chatlogs`, {headers: getAuthHeaders()});
            if (!r.ok) return;
            const data = await r.json();
            setLeads(prev => prev.map(l => {
              if (String(l.id) === String(leadId)) {
                const newLogs = Array.isArray(data.chatlogs) ? data.chatlogs : l.chatLogs;
                // Stop polling when a recording arrives
                if (newLogs.some(lg => lg.record_url)) { clearInterval(interval); setCallingLeadId(null); }
                return {...l, chatLogs: newLogs, actualCallAttempts: data.actualCallAttempts ?? l.actualCallAttempts};
              }
              return l;
            }));
          } catch(e) { /* ignore */ }
        }, 6000); // every 6 s
      };

      const handleSendSms = async () => {
        if (!smsPrompt) return;
        const { leadId, phone } = smsPrompt;
        const text = smsText.trim();
        if (!text) return;
        setSmsSending(true);
        try {
          const r = await fetch('/api/sms', {
            method:'POST', headers: getAuthHeaders(),
            body: JSON.stringify({ phone, lead_id: leadId, text })
          });
          const data = await r.json().catch(()=>({}));
          if (r.ok && data.success) {
            const smsLog = {type:'sms', date:new Date().toISOString(), text:`✉️ Chiquvchi SMS: ${phone} — "${text}"`, direction:'out', status:'sent'};
            setLeads(prev=>prev.map(l=>String(l.id)===String(leadId)?{...l, chatLogs:[...l.chatLogs, smsLog]}:l));
            addNotif('sms', '✉️ SMS yuborildi', `${phone} — "${text.slice(0,40)}"`, leadId);
            setSmsPrompt(null); setSmsText('');
          } else {
            addNotif('sms', '⚠️ SMS yuborilmadi', data.error || `Xato (HTTP ${r.status})`, leadId);
          }
        } catch(e) {
          addNotif('sms', '⚠️ SMS yuborilmadi', e.message, leadId);
        } finally {
          setSmsSending(false);
        }
      };

      const handleLogCall = async (id) => {
        const lead = leads.find(l => l.id == id);
        if (!lead) return;
        setHasUnsavedChanges(true);

        const a = (lead.actualCallAttempts || 0) + 1;

        // Hard limit: mark as LOST
        if (a > globalCallLimit) {
          const limitLead = {...lead, actualCallAttempts: a, status:'LOST',
            chatLogs:[...lead.chatLogs,{type:'sys',date:new Date().toISOString(),by:authUser.username,text:`⛔ Limit tugadi (${globalCallLimit} urinish). LOST.`}]};
          setLeads(prev=>prev.map(l=>l.id==id?limitLead:l));
          setTimeout(()=>syncLeadToAPI(limitLead), 100);
          addNotif('call_limit', '📵 Qo\'ng\'iroq limiti tugadi', `${lead.name} — ${globalCallLimit} ta urinishdan keyin LOST ga o'tdi`, id);
          return;
        }

        // Immediately show "calling" entry in chat
        setCallingLeadId(String(id));
        const callingLog = {type:'call', date:new Date().toISOString(), text:`📞 Chiquvchi qo'ng'iroq: ${lead.phone}`, direction:'out', status:'calling'};
        const updatedLead = {...lead, actualCallAttempts: a, chatLogs:[...lead.chatLogs, callingLog]};
        setLeads(prev=>prev.map(l=>l.id==id?updatedLead:l));

        // Try real VoIP API (only for DB-backed leads)
        if (!String(id).startsWith('L_') && !String(id).startsWith('EXT_')) {
          try {
            const r = await fetch('/api/call', {
              method:'POST', headers: getAuthHeaders(),
              body: JSON.stringify({phone: lead.phone, lead_id: id})
            });
            if (r.ok) {
              // Backend sent command to Moizvonki; poll for webhook callback + recording
              startCallPolling(id);
              return; // don't sync manually — polling will refresh
            }
          } catch(e) { /* VoIP not configured or network error — fall through */ }
        }

        // Fallback: VoIP yo'q — calling statusini 'logged' ga o'zgartir va saqlash
        const finalLead = {...updatedLead, chatLogs: updatedLead.chatLogs.map(
          lg => lg === callingLog ? {...lg, status:'logged', text:`📞 Chiquvchi qo'ng'iroq: ${lead.phone}`} : lg
        )};
        setLeads(prev=>prev.map(l=>l.id==id?finalLead:l));
        setTimeout(()=>syncLeadToAPI(finalLead), 100);
        setCallingLeadId(null);
      };

      const handleStatusChange = (leadId, newStatus, lostReason) => {
        const base = leads.find(l => l.id == leadId);
        if(!base) return;
        // "Yo'qotildi" bosqichiga o'tkazilayotganda sabab tanlanmagan bo'lsa —
        // o'tkazishni to'xtatib, sabab tanlash oynasini ochamiz.
        if (newStatus === 'LOST' && !lostReason) {
          setLostReasonPrompt({ leadId, newStatus });
          return;
        }
        // Bosqich nomini ID dan emas, columnsMap dan o'zbek tilida olamiz
        const pipeId = base.pipelineId || activePipe;
        const cols = (columnsMap[pipeId] || []);
        const stageTitle     = cols.find(c => c.id === newStatus)?.title || newStatus;
        // V54: from-stage ma'lumotini ham yozamiz (Harakatlar Jurnali "qaysi bosqichdan qaysi bosqichga" filtri uchun)
        const fromStatus     = base.status;
        const fromStageTitle = cols.find(c => c.id === fromStatus)?.title || fromStatus || '—';
        const targetLead = {...base, status:newStatus, actualCallAttempts:0,
          lostReason: newStatus === 'LOST' ? lostReason : base.lostReason,
          chatLogs:[...base.chatLogs,{
          type: 'sys',
          date: new Date().toISOString(),
          by:   authUser.username,
          isStageChange: true,        // V54: tab filteri uchun marker
          fromStatus,                  // V54
          toStatus: newStatus,         // V54
          fromStageTitle,              // V54
          toStageTitle: stageTitle,    // V54
          text: newStatus === 'LOST'
            ? `🔄 Bosqich o'zgardi: ${fromStageTitle} → ${stageTitle}. Sabab: ${lostReason}. Urinishlar nollashtirildi.`
            : `🔄 Bosqich o'zgardi: ${fromStageTitle} → ${stageTitle}. Urinishlar nollashtirildi.`,
        }]};
        setHasUnsavedChanges(true);
        setLeads(prev=>prev.map(l => l.id==leadId ? targetLead : l));
        syncLeadToAPI(targetLead);
        if (newStatus === 'WON')       addNotif('stage_changed', '🏆 Bitim yutildi!',      `${targetLead.name} → ${stageTitle} bosqichiga o'tdi`, leadId);
        else if (newStatus === 'LOST') addNotif('stage_changed', '❌ Bitim yo\'qotildi',   `${targetLead.name} → ${stageTitle} bosqichiga o'tdi. Sabab: ${lostReason}`, leadId);
        else                           addNotif('stage_changed', '🔄 Bosqich o\'zgardi',   `${targetLead.name} → ${stageTitle}`, leadId);
      };

      const handleSendChatMsg = (id) => {
        if(!chatMessageInput.trim()) return;
        const base = leads.find(l => String(l.id) === String(id));
        if(!base) return;
        const targetLead = {...base, chatLogs:[...base.chatLogs,{type:'msg',dir:'out',date:new Date().toISOString(),text:chatMessageInput}]};
        setHasUnsavedChanges(true);
        setLeads(prev=>prev.map(l => String(l.id)===String(id) ? targetLead : l));
        setChatMessageInput('');
        syncLeadToAPI(targetLead);
      };

      // Note: kanbanBoardRef, kanbanCanScrollLeft/Right state va scroll useEffect yuqoriga ko'chirildi
      // (`if(!authUser)` dan oldin) — Rules of Hooks talabi.
      const updateKanbanScroll = () => {
        const el = kanbanBoardRef.current;
        if (!el) return;
        setKanbanCanScrollLeft(el.scrollLeft > 8);
        setKanbanCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
      };
      const scrollKanban = (dir) => {
        const el = kanbanBoardRef.current;
        if (el) el.scrollBy({ left: dir * 310, behavior:'smooth' });
      };

      // Sichqoncha bosib-suring scroll (kanbanDragScroll, kanbanGrabbing ham yuqoriga ko'chirildi)
      const onKanbanMouseDown = (e) => {
        // Faqat karta emas, bo'sh joyni bossagina ishlaydi
        if (e.target.closest('.k-card') || e.target.closest('.kanban-col-header')) return;
        const el = kanbanBoardRef.current;
        if (!el) return;
        kanbanDragScroll.current = { active:true, startX: e.pageX - el.offsetLeft, scrollLeft: el.scrollLeft };
        setKanbanGrabbing(true);
      };
      const onKanbanMouseMove = (e) => {
        if (!kanbanDragScroll.current.active) return;
        e.preventDefault();
        const el = kanbanBoardRef.current;
        if (!el) return;
        const x = e.pageX - el.offsetLeft;
        const dist = x - kanbanDragScroll.current.startX;
        el.scrollLeft = kanbanDragScroll.current.scrollLeft - dist;
      };
      const onKanbanMouseUp = () => { kanbanDragScroll.current.active = false; setKanbanGrabbing(false); };

      // Ko'p tanlash rejimi (selectMode, selectedIds state yuqoriga ko'chirildi)
      const toggleSelect = (id) => {
        setSelectedIds(prev => {
          const next = new Set(prev);
          if (next.has(String(id))) next.delete(String(id)); else next.add(String(id));
          return next;
        });
      };
      const clearSelection = () => { setSelectedIds(new Set()); };
      const exitSelectMode = () => { setSelectMode(false); clearSelection(); };
      const bulkDeleteSelected = async () => {
        const ids = Array.from(selectedIds);
        if (!ids.length) return;
        if (!window.confirm(`${ids.length} ta lidni butunlay o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi!`)) return;
        let okCount = 0, failCount = 0;
        for (const id of ids) {
          if (String(id).startsWith('L_') || String(id).startsWith('EXT_')) {
            setLeads(prev => prev.filter(l => String(l.id) !== String(id)));
            okCount++;
            continue;
          }
          try {
            const res = await fetch('/api/leads/' + id, { method:'DELETE', headers: getAuthHeaders() });
            if (res.status === 401) { forceLogout(); return; }
            if (res.status === 403) { alert("Faqat CEO lidlarni o'chira oladi"); return; }
            if (!res.ok) { failCount++; continue; }
            setLeads(prev => prev.filter(l => String(l.id) !== String(id)));
            okCount++;
          } catch (err) { failCount++; }
        }
        clearSelection();
        setSelectMode(false);
        alert(`✅ ${okCount} ta lid o'chirildi${failCount ? `, ❌ ${failCount} ta xato` : ''}`);
      };

      // draggingLeadId va csvFileInputRef hook'lari yuqoriga ko'chirildi (Rules of Hooks).
      // CSV Import — fayldan lidlarni yuklash
      const parseCsvRow = (line) => {
        const out = []; let cur = ''; let inQ = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (inQ) {
            if (ch === '"' && line[i+1] === '"') { cur += '"'; i++; }
            else if (ch === '"') inQ = false;
            else cur += ch;
          } else {
            if (ch === '"') inQ = true;
            else if (ch === ',' || ch === ';') { out.push(cur); cur = ''; }
            else cur += ch;
          }
        }
        out.push(cur);
        return out;
      };
      const importLeadsFromCsv = async (file) => {
        if (!file) return;
        const text = await file.text();
        const cleaned = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
        const lines = cleaned.split('\n').filter(l => l.trim());
        if (lines.length < 2) { alert("Fayl bo'sh yoki sarlavhasi yetishmaydi."); return; }
        const headers = parseCsvRow(lines[0]).map(h => h.toLowerCase().trim());
        const findIdx = (...names) => {
          for (const n of names) {
            const i = headers.findIndex(h => h.includes(n));
            if (i !== -1) return i;
          }
          return -1;
        };
        const nameIdx   = findIdx('ism','name','full');
        const phoneIdx  = findIdx('telefon','tel','phone','raqam');
        const regionIdx = findIdx('hudud','manzil','region','shahar','city');
        const emailIdx  = findIdx('email','mail','pochta');
        const noteIdx   = findIdx('izoh','note','comment','sharh');
        if (phoneIdx === -1 && nameIdx === -1) {
          alert("Sarlavhada hech bo'lmasa 'ism' yoki 'telefon' ustuni topilmadi.");
          return;
        }
        if (!window.confirm(`${lines.length - 1} ta qator topildi. Davom etamizmi?`)) return;

        const token = localStorage.getItem('mizon_token');
        const auth = token ? {'Content-Type':'application/json','Authorization':'Bearer '+token} : {'Content-Type':'application/json'};
        let ok = 0, skipped = 0, failed = 0;
        for (let i = 1; i < lines.length; i++) {
          const row = parseCsvRow(lines[i]);
          const name  = (nameIdx   !== -1 ? row[nameIdx]   : '').trim();
          const phone = (phoneIdx  !== -1 ? row[phoneIdx]  : '').trim().replace(/^p\s*:/i,'').trim();
          if (!name && !phone) { skipped++; continue; }
          const payload = {
            name:  name || "Noma'lum",
            phone: phone || '',
            region:(regionIdx !== -1 ? row[regionIdx] : '').trim() || null,
            email: (emailIdx  !== -1 ? row[emailIdx]  : '').trim() || null,
            source: 'csv_import',
            note:  (noteIdx   !== -1 ? row[noteIdx]   : '').trim() || null,
          };
          try {
            const r = await fetch('/api/leads', { method:'POST', headers: auth, body: JSON.stringify(payload) });
            if (r.ok) ok++; else failed++;
          } catch { failed++; }
        }
        alert(`✅ ${ok} ta lid qo'shildi.${skipped ? ` ⏭ ${skipped} ta bo'sh qator.` : ''}${failed ? ` ❌ ${failed} ta xato.` : ''}`);
        reloadLeadsFromApi();
      };

      // CSV Export — filterlangan lidlarni yuklash (argument berilsa undan, aks holda filteredActiveLeads)
      const exportLeadsToCsv = (customRows) => {
        const rows = Array.isArray(customRows) && customRows.length ? customRows : filteredActiveLeads;
        if (!rows.length) { alert("Eksport qilish uchun lid yo'q."); return; }
        const stageTitle = (id) => (activeColumns.find(c => c.id === id)?.title || id);
        const esc = (v) => {
          const s = (v == null ? '' : String(v)).replace(/"/g,'""');
          return /[",\n;]/.test(s) ? `"${s}"` : s;
        };
        const headers = ['ID','Ism','Telefon','Hudud','Manba','Bosqich','Mas\'ul','Vazifa','Muddat','Yaratildi','Urinishlar'];
        const lines = [headers.join(',')];
        rows.forEach(l => {
          lines.push([
            l.id, l.name, l.phone, l.region, l.source,
            stageTitle(l.status), l.owner || '',
            l.taskDescription || '',
            l.deadline ? new Date(l.deadline).toLocaleString('uz-UZ') : '',
            l.createdAt ? new Date(l.createdAt).toLocaleString('uz-UZ') : '',
            l.actualCallAttempts || 0,
          ].map(esc).join(','));
        });
        const csv = '\uFEFF' + lines.join('\n'); // BOM — Excel cyrillic uchun
        const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `mizon-leads-${new Date().toISOString().slice(0,10)}.csv`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
      };

      const handleDragStart = (e, leadId) => {
        e.dataTransfer.setData('leadId', String(leadId));
        setDraggingLeadId(String(leadId));
      };
      const handleDragEnd = () => { setDraggingLeadId(null); };
      const handleDrop = (e, targetStatus) => {
        e.preventDefault();
        const leadId = e.dataTransfer.getData('leadId');
        setDraggingLeadId(null);
        if (leadId) handleStatusChange(leadId, targetStatus);
      };

      const tabTitles = { dashboard: 'Boshqaruv paneli', leads: 'Sotuv Varonkasi', callcenter: 'Call Center', tasks: 'Vazifalar', reports: 'Hisobotlar', performance: 'Xodimlar samaradorligi', marketing: 'Marketing Analitika', integrations: 'Integratsiyalar', automation: 'Avtomatizatsiya', settings: 'Sozlamalar', billing: 'Obuna va to\'lovlar' };

      // Filtered leads — qidiruv + manba + mas'ul + SLA
      const filteredActiveLeads = activeLeads.filter(l => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          if (!l.name.toLowerCase().includes(q) && !(l.phone||'').includes(searchQuery) && !(l.region||'').toLowerCase().includes(q)) return false;
        }
        if (filterSource !== 'all' && l.source !== filterSource) return false;
        if (filterOwner  !== 'all' && l.owner  !== filterOwner)  return false;
        if (filterSla !== 'all') {
          const sla = determineSLAType(l.deadline);
          if (filterSla === 'danger'  && sla !== 'danger')  return false;
          if (filterSla === 'warning' && sla !== 'warning') return false;
          if (filterSla === 'notask'  && (l.deadline || l.taskDescription || ['NEW','LOST','WON'].includes(l.status))) return false;
        }
        return true;
      });
      const uniqueSources = [...new Set(activeLeads.map(l => l.source).filter(Boolean))];
      const uniqueOwners  = [...new Set(activeLeads.map(l => l.owner).filter(Boolean))];
      const hasActiveFilter = filterSource !== 'all' || filterOwner !== 'all' || filterSla !== 'all' || searchQuery.trim();

      return (
        <div className="app-container">
          {/* MOBILE BACKDROP */}
          {mobileSidebarOpen && (
            <div className="mobile-backdrop" onClick={()=>setMobileSidebarOpen(false)} />
          )}
          {/* SIDEBAR */}
          <aside className={`sidebar ${mobileSidebarOpen ? 'mobile-open' : ''} ${sidebarCollapsed ? 'collapsed' : ''}`}>
            <div className="sidebar-brand">
              <div className="brand-icon">M</div>
              <span className="brand-name">MIZON</span>
              <span className="brand-role" style={role==='WATCHER'?{background:'rgba(139,92,246,0.15)',color:'#8b5cf6',borderColor:'rgba(139,92,246,0.3)'}:undefined}>{role==='WATCHER'?'KUZATUVCHI':role}</span>
              <button
                className="sidebar-toggle"
                onClick={()=>setSidebarCollapsed(v=>!v)}
                title={sidebarCollapsed ? 'Panelni ochish' : 'Panelni yig\'ish'}
                aria-label={sidebarCollapsed ? 'Panelni ochish' : 'Panelni yig\'ish'}
              >
                <span className="material-symbols-outlined" style={{fontSize:'18px', lineHeight:1}}>
                  {sidebarCollapsed ? 'chevron_right' : 'chevron_left'}
                </span>
              </button>
            </div>

            <nav className="sidebar-nav" onClick={(e)=>{ if (e.target.closest('.nav-item')) setMobileSidebarOpen(false); }}>
              <span className="nav-section-label">Asosiy</span>
              <div className={`nav-item ${activeTab==='dashboard'?'active':''}`} onClick={()=>{setActiveTab('dashboard');setSelectedLeadId(null);}} title="Boshqaruv paneli">
                <Ico n="chart" s={17}/> <span className="nav-item-label">Boshqaruv paneli</span>
              </div>
              <div className={`nav-item ${activeTab==='leads'?'active':''}`} onClick={()=>{setActiveTab('leads');setSelectedLeadId(null);}} title="Sotuv Varonkasi">
                <Ico n="funnel" s={17}/> <span className="nav-item-label">Sotuv Varonkasi</span>
              </div>
              <div className={`nav-item ${activeTab==='callcenter'?'active':''}`} onClick={()=>{setActiveTab('callcenter');setSelectedLeadId(null);}} title="Call Center">
                <span className="material-symbols-outlined" style={{fontSize:'18px', lineHeight:1, flexShrink:0}}>call</span> <span className="nav-item-label">Call Center</span>
              </div>
              <div className={`nav-item ${activeTab==='tasks'?'active':''}`} onClick={()=>{setActiveTab('tasks');setSelectedLeadId(null);}} title="Vazifalar">
                <span className="material-symbols-outlined" style={{fontSize:'18px', lineHeight:1, flexShrink:0}}>task_alt</span> <span className="nav-item-label">Vazifalar</span>
              </div>

              {/* CEO va WATCHER uchun Hisobotlar */}
              {(role === 'CEO' || role === 'WATCHER') && (
                <>
                  <span className="nav-section-label" style={{marginTop:'8px'}}>Analitika</span>
                  <div className={`nav-item ${activeTab==='reports'?'active':''}`} onClick={()=>{setActiveTab('reports');setSelectedLeadId(null);}} title="Hisobotlar">
                    <span className="material-symbols-outlined" style={{fontSize:'18px', lineHeight:1, flexShrink:0}}>bar_chart_4_bars</span> <span className="nav-item-label">Hisobotlar</span>
                  </div>
                  <div className={`nav-item ${activeTab==='performance'?'active':''}`} onClick={()=>{setActiveTab('performance');setSelectedLeadId(null);}} title="Xodimlar samaradorligi">
                    <span className="material-symbols-outlined" style={{fontSize:'18px', lineHeight:1, flexShrink:0}}>military_tech</span> <span className="nav-item-label">Samaradorlik</span>
                  </div>
                </>
              )}

              {role === 'CEO' && (
                <>
                  <div className={`nav-item ${activeTab==='marketing'?'active':''}`} onClick={()=>{setActiveTab('marketing');setSelectedLeadId(null);}} title="Marketing">
                    <span className="material-symbols-outlined" style={{fontSize:'18px', lineHeight:1, flexShrink:0}}>campaign</span> <span className="nav-item-label">Marketing</span>
                  </div>
                  <span className="nav-section-label" style={{marginTop:'8px'}}>Boshqaruv</span>
                  <div className={`nav-item ${activeTab==='automation'?'active':''}`} onClick={()=>{setActiveTab('automation');setSelectedLeadId(null);}} title="Avtomatizatsiya">
                    <span className="material-symbols-outlined" style={{fontSize:'18px',lineHeight:1,flexShrink:0}}>smart_toy</span> <span className="nav-item-label">Avtomatizatsiya</span>
                  </div>
                  <div className={`nav-item ${activeTab==='integrations'?'active':''}`} onClick={()=>{setActiveTab('integrations');setSelectedLeadId(null);}} title="Integratsiyalar">
                    <Ico n="plug" s={17}/> <span className="nav-item-label">Integratsiyalar</span>
                  </div>
                  <div className={`nav-item ${activeTab==='billing'?'active':''}`} onClick={()=>{setActiveTab('billing');setSelectedLeadId(null);}} title="Obuna va to'lov">
                    <span className="material-symbols-outlined" style={{fontSize:'18px',lineHeight:1,flexShrink:0}}>credit_card</span> <span className="nav-item-label">Obuna va to'lov</span>
                  </div>
                  <div className={`nav-item ${activeTab==='settings'?'active':''}`} onClick={()=>{setActiveTab('settings');setSelectedLeadId(null);}} title="Sozlamalar">
                    <Ico n="settings" s={17}/> <span className="nav-item-label">Sozlamalar</span>
                  </div>
                </>
              )}
            </nav>

            <div className="sidebar-footer">
              <div className="sidebar-user" title={`${authUser.username} (${authUser.role})`}>
                <div className="avatar" style={{width:'34px', height:'34px', fontSize:'13px'}}>{authUser.username[0].toUpperCase()}</div>
                <div className="sidebar-user-info">
                  <div className="sidebar-user-name">{authUser.username}</div>
                  <div className="sidebar-user-role">{authUser.role}</div>
                </div>
              </div>
              <div className="nav-item" title="Tizimdan chiqish" onClick={()=>{
                clearCompanyCache();
                setAuthUser(null);
                localStorage.removeItem('mizon_session');
                localStorage.removeItem('mizon_token');
                localStorage.removeItem('mizon_callLimit');
              }}>
                <Ico n="logout" s={16}/> <span className="nav-item-label">Tizimdan chiqish</span>
              </div>
            </div>
          </aside>

          {/* MAIN */}
          <main className="main-wrapper">
            <header className="topbar">
              <div style={{display:'flex',alignItems:'center',gap:'8px',minWidth:0}}>
                <button className="icon-btn mobile-hamburger" onClick={()=>setMobileSidebarOpen(true)} title="Menyu" aria-label="Menyu">
                  <span className="material-symbols-outlined" style={{fontSize:'22px'}}>menu</span>
                </button>
                <span className="topbar-title" style={{overflow:'hidden',textOverflow:'ellipsis'}}>{tabTitles[activeTab] || ''}</span>
              </div>
              <div className="topbar-right">
                {activeTab === 'leads' && (
                  <div className="topbar-search">
                    <span className="topbar-search-icon material-symbols-outlined" style={{fontSize:'17px'}}>search</span>
                    <input placeholder="Qidirish..." value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} />
                  </div>
                )}
                {/* ── Bildirishnomalar ────────────────────────── */}
                <div className="notif-wrap">
                  <button className="icon-btn" onClick={()=>setShowNotifPanel(p=>!p)} title="Bildirishnomalar">
                    <span className="material-symbols-outlined" style={{fontSize:'20px'}}>notifications</span>
                    {unreadCount > 0 && (
                      <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                    )}
                  </button>

                  {showNotifPanel && (
                    <div className="notif-panel">
                      {/* Header */}
                      <div className="notif-panel-head">
                        <span style={{fontWeight:700, fontSize:'14px'}}>Bildirishnomalar</span>
                        <div style={{display:'flex', gap:'10px', alignItems:'center'}}>
                          <button onClick={()=>setNotifMuted(m=>{ const next=!m; if(!next){ notifMutedRef.current=false; lastSoundRef.current=0; setTimeout(()=>playNotifSound(),0); } return next; })} title={notifMuted ? 'Ovozni yoqish' : 'Ovozni o\'chirish'}
                            style={{background:'none', border:'none', cursor:'pointer', color:notifMuted?'var(--text-muted)':'var(--accent)', display:'flex', alignItems:'center', padding:0}}>
                            <span className="material-symbols-outlined" style={{fontSize:'18px'}}>{notifMuted ? 'notifications_off' : 'notifications_active'}</span>
                          </button>
                          {unreadCount > 0 && (
                            <button onClick={markAllRead} style={{fontSize:'11px', background:'none', border:'none', color:'var(--accent)', cursor:'pointer', fontWeight:600, padding:0}}>
                              Barchasini o'qildi ✓
                            </button>
                          )}
                          <button onClick={()=>setShowNotifPanel(false)} style={{background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', fontSize:'18px', lineHeight:1, padding:'2px'}}>✕</button>
                        </div>
                      </div>

                      {/* List */}
                      <div className="notif-list">
                        {notifications.length === 0 ? (
                          <div className="notif-empty">
                            <span className="material-symbols-outlined" style={{fontSize:'38px', opacity:0.25, display:'block', marginBottom:'8px'}}>notifications_none</span>
                            Bildirishnoma yo'q
                          </div>
                        ) : (
                          notifications.map(n => (
                            <div key={n.id}
                              className={`notif-item${n.read ? '' : ' unread'}`}
                              onClick={()=>{
                                markRead(n.id);
                                if(n.leadId){ setSelectedLeadId(n.leadId); setActiveTab('leads'); setShowNotifPanel(false); }
                              }}>
                              <span style={{fontSize:'18px', flexShrink:0, lineHeight:1.3}}>{notifIcon(n.type)}</span>
                              <div style={{flex:1, minWidth:0}}>
                                <div style={{fontWeight: n.read ? 500 : 700, fontSize:'13px', marginBottom:'2px', lineHeight:1.3}}>{n.title}</div>
                                <div style={{fontSize:'11px', color:'var(--text-muted)', lineHeight:1.5, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}}>{n.body}</div>
                                <div style={{fontSize:'10px', color:'var(--text-muted)', marginTop:'4px', opacity:0.7}}>{timeAgo(n.createdAt)}</div>
                              </div>
                              {!n.read && <span style={{width:'7px', height:'7px', borderRadius:'50%', background:'var(--accent)', flexShrink:0, marginTop:'5px'}}></span>}
                              <button onClick={e=>{e.stopPropagation(); deleteNotif(n.id);}}
                                style={{background:'none', border:'none', cursor:'pointer', color:'var(--text-muted)', fontSize:'15px', padding:'0 2px', opacity:0, transition:'opacity 0.15s', flexShrink:0}}
                                onMouseEnter={e=>e.currentTarget.style.opacity='1'}
                                onMouseLeave={e=>e.currentTarget.style.opacity='0'}>✕</button>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Footer */}
                      {notifications.length > 0 && (
                        <div className="notif-panel-foot">
                          <button onClick={()=>{ if(window.confirm("Barcha bildirishnomalarni o'chirish?")) setNotifications([]); }}
                            style={{fontSize:'11px', background:'none', border:'none', color:'var(--danger)', cursor:'pointer', fontWeight:600}}>
                            🗑 Barchasini tozalash
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <button className="icon-btn theme-btn" onClick={()=>setDarkMode(!darkMode)} title={darkMode?'Kunduzgi rejim':'Tungi rejim'}>
                  <span className="material-symbols-outlined" style={{fontSize:'19px'}}>{darkMode?'light_mode':'dark_mode'}</span>
                </button>
                <div className="avatar" style={{width:'32px', height:'32px', fontSize:'12px', cursor:'default'}} title={authUser.username}>
                  {authUser.username[0].toUpperCase()}
                </div>
              </div>
            </header>

            <div className="content-area" style={{position:'relative'}}>

              {/* LEAD DETAIL PANEL */}
              {selectedLeadId && selectedLeadData ? (
                <div className="lead-panel-overlay">
                  <div className="lead-panel-header">
                    <div className="lead-hdr-main" style={{display:'flex', alignItems:'center', gap:'12px'}}>
                      <div className="avatar" style={{width:'42px', height:'42px', fontSize:'15px'}}>{getInitials(selectedLeadData.name)}</div>
                      <div className="lead-hdr-name" style={{minWidth:0}}>
                        <div style={{fontSize:'11px', color:'var(--text-muted)', fontFamily:'var(--font-label)'}}>ID: {selectedLeadData.id} · {selectedLeadData.owner}</div>
                        <div className="lead-hdr-title" style={{fontSize:'18px', fontWeight:700}}>{selectedLeadData.name}</div>
                      </div>
                      <span className="lead-hdr-status" style={{marginLeft:'8px', fontSize:'11px', fontWeight:700, padding:'3px 10px', borderRadius:'20px', background:(colColors[selectedLeadData.status]||'#888')+'22', color:colColors[selectedLeadData.status]||'var(--text-muted)'}}>{selectedLeadData.status}</span>
                    </div>

                    {/* ── Sinxronlash holati ── */}
                    {syncStatus && (
                      <div className="lead-sync-pill" style={{
                        display:'flex', alignItems:'center', gap:'6px',
                        padding:'5px 12px', borderRadius:'20px', fontSize:'12px', fontWeight:600,
                        animation: syncStatus !== 'saving' ? `fadeInOut ${syncStatus==='error'?'4':'2.5'}s ease forwards` : 'none',
                        transition: 'all 0.2s',
                        background:
                          syncStatus === 'saving' ? 'rgba(245,158,11,0.1)'  :
                          syncStatus === 'saved'  ? 'rgba(1,167,80,0.1)'    :
                                                    'rgba(239,68,68,0.1)',
                        border: `1px solid ${
                          syncStatus === 'saving' ? 'rgba(245,158,11,0.35)' :
                          syncStatus === 'saved'  ? 'rgba(1,167,80,0.3)'   :
                                                    'rgba(239,68,68,0.35)'}`,
                        color:
                          syncStatus === 'saving' ? '#f59e0b' :
                          syncStatus === 'saved'  ? '#01a750' :
                                                    '#ef4444',
                      }}>
                        {syncStatus === 'saving' && (
                          <>
                            <span className="material-symbols-outlined" style={{fontSize:'14px', animation:'spin 0.9s linear infinite'}}>sync</span>
                            Saqlanmoqda...
                          </>
                        )}
                        {syncStatus === 'saved' && (
                          <>
                            <span className="material-symbols-outlined" style={{fontSize:'14px'}}>check_circle</span>
                            Saqlandi
                          </>
                        )}
                        {syncStatus === 'error' && (
                          <>
                            <span className="material-symbols-outlined" style={{fontSize:'14px'}}>error</span>
                            Xato! Internet aloqasini tekshiring
                          </>
                        )}
                      </div>
                    )}

                    <div className="lead-hdr-actions" style={{display:'flex', alignItems:'center', gap:'8px', flexShrink:0}}>
                    {['CEO','SUPERADMIN'].includes(role) && (
                      <button className="btn-danger" title="Lidni o'chirish" aria-label="Lidni o'chirish" onClick={()=>handleDeleteLead(selectedLeadData.id)}>
                        <Ico n="delete" s={14}/> <span className="btn-label">Lidni o'chirish</span>
                      </button>
                    )}
                    {hasUnsavedChanges && role !== 'WATCHER' ? (
                      <button className="btn-success" title="Saqlash va yopish" aria-label="Saqlash va yopish" onClick={()=>{
                        if (selectedLeadData) applyAuditAndSave(selectedLeadData, editLeadSnapshot);
                        setEditingLead(false);
                        setSelectedLeadId(null);
                        setShowCompleteModal(false);
                      }}><Ico n="save" s={14}/> <span className="btn-label">Saqlash va Yopish</span></button>
                    ) : (
                      <button className="btn-outline" title="Yopish" aria-label="Yopish" onClick={()=>{setEditingLead(false);setSelectedLeadId(null);setShowCompleteModal(false);setEditLeadSnapshot(null);}}><Ico n="x" s={14}/> <span className="btn-label">Yopish</span></button>
                    )}
                    </div>
                  </div>

                  {/* Mobil: Ma'lumot / Yozishma tablari (desktopda yashirin) */}
                  <div className="lead-mobile-tabs" role="tablist">
                    <button type="button" role="tab" aria-selected={leadMobileTab==='profile'} className={leadMobileTab==='profile'?'active':''} onClick={()=>setLeadMobileTab('profile')}>
                      <span className="material-symbols-outlined">person</span> Ma'lumot
                    </button>
                    <button type="button" role="tab" aria-selected={leadMobileTab==='chat'} className={leadMobileTab==='chat'?'active':''} onClick={()=>setLeadMobileTab('chat')}>
                      <span className="material-symbols-outlined">forum</span> Yozishma
                    </button>
                  </div>

                  <div className="lead-panel-body" data-mtab={leadMobileTab}>
                    {/* PROFILE COLUMN */}
                    <div className="lead-profile-col">
                      {/* ── Varonka bosqichi (eng yuqorida, tezroq o'zgartirish uchun) ── */}
                      <span className="label-sm">Varonka bosqichi</span>
                      {role === 'WATCHER' ? (
                        <div style={{padding:'8px 12px', marginBottom:'18px', fontSize:'12px', color:'var(--text-secondary)', background:'var(--bg-hover)', borderRadius:'8px', border:'1px solid var(--border-light)'}}>
                          {columnsMap[selectedLeadData.pipelineId]?.find(c=>c.id===selectedLeadData.status)?.title || selectedLeadData.status}
                        </div>
                      ) : (
                        <select className="input-base" style={{marginBottom:'18px'}} value={selectedLeadData.status} onChange={e=>handleStatusChange(selectedLeadData.id, e.target.value)}>
                          {columnsMap[selectedLeadData.pipelineId]?.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}
                        </select>
                      )}

                      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'12px'}}>
                        <span className="label-sm" style={{marginBottom:0}}>Mijoz ma'lumotlari</span>
                        {role !== 'WATCHER' && (
                          <button className="btn-outline" style={{padding:'4px 10px', fontSize:'11px'}} onClick={()=>{
                            if (editingLead && selectedLeadData) {
                              applyAuditAndSave(selectedLeadData, editLeadSnapshot);
                            } else if (!editingLead && selectedLeadData) {
                              // Edit rejimiga kirish — asl nusxani saqlaymiz
                              setEditLeadSnapshot({ ...selectedLeadData });
                            }
                            setEditingLead(prev => !prev);
                          }}>
                            {editingLead ? <><Ico n="check" s={12}/> Saqlash</> : <><Ico n="pencil" s={12}/> Tahrirlash</>}
                          </button>
                        )}
                      </div>

                      {editingLead && role !== 'WATCHER' ? (
                        <div style={{display:'flex', flexDirection:'column', gap:'4px', marginBottom:'18px'}}>
                          <span className="label-sm">Ism:</span>
                          <input className="input-base" value={selectedLeadData.name} onChange={e=>{setHasUnsavedChanges(true);setLeads(prev=>prev.map(l=>l.id==selectedLeadId?{...l,name:e.target.value}:l));}} />
                          <span className="label-sm">Telefon:</span>
                          <input className="input-base" value={selectedLeadData.phone} onChange={e=>{setHasUnsavedChanges(true);setLeads(prev=>prev.map(l=>l.id==selectedLeadId?{...l,phone:e.target.value}:l));}} />
                          <span className="label-sm">Manzil:</span>
                          <input className="input-base" value={selectedLeadData.region} onChange={e=>{setHasUnsavedChanges(true);setLeads(prev=>prev.map(l=>l.id==selectedLeadId?{...l,region:e.target.value}:l));}} />
                          <span className="label-sm">Manba:</span>
                          <select className="input-base" value={selectedLeadData.source} onChange={e=>{setHasUnsavedChanges(true);setLeads(prev=>prev.map(l=>l.id==selectedLeadId?{...l,source:e.target.value}:l));}}>
                            <option value="meta_fb_ads">Facebook Lead Ads</option>
                            <option value="telegram_bot">Telegram Bot</option>
                            <option value="phone_call">Telefon</option>
                            <option value="referral">Tavsiya</option>
                            <option value="website">Veb-sayt</option>
                            <option value="manual">Qo'lda kiritilgan</option>
                          </select>
                          <span className="label-sm">Mas'ul xodim:</span>
                          <select className="input-base" value={selectedLeadData.owner} onChange={e=>{setHasUnsavedChanges(true);setLeads(prev=>prev.map(l=>l.id==selectedLeadId?{...l,owner:e.target.value}:l));}}>
                            {users.map(u=><option key={u.username} value={u.username}>{u.username} ({u.role})</option>)}
                          </select>
                          {/* Qo'shimcha (custom) maydonlar — tahrirlash rejimi */}
                          {cardFields.length > 0 && (
                            <div style={{borderTop:'1px solid var(--border-light)', paddingTop:'8px', marginTop:'4px'}}>
                              <span className="label-sm">Qo'shimcha ma'lumotlar</span>
                              {cardFields.map(cf => (
                                <div key={cf.id}>
                                  <span className="label-sm" style={{fontSize:'11px'}}>{cf.label}:</span>
                                  <input className="input-base" type={cf.type||'text'} placeholder={cf.placeholder||''} value={(selectedLeadData.customData||{})[cf.key]||''} onChange={e=>{setHasUnsavedChanges(true);setLeads(prev=>prev.map(l=>l.id==selectedLeadId?{...l,customData:{...(l.customData||{}),[cf.key]:e.target.value}}:l));}} />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div style={{marginBottom:'18px'}}>
                          {/* Telefon — bosilganda qaysi manbadan qo'ng'iroq qilishni tanlash menyusi ochiladi */}
                          <div className="info-row" style={{position:'relative'}} ref={phoneMenuRef}>
                            <div className="info-row-icon"><span className="material-symbols-outlined" style={{fontSize:'15px'}}>call</span></div>
                            <span className="info-label">Telefon</span>
                            {role === 'WATCHER' || !selectedLeadData.phone ? (
                              <span className="info-value">{selectedLeadData.phone || '—'}</span>
                            ) : (
                              <>
                                <button
                                  className="info-phone-btn"
                                  onClick={()=>setPhoneMenuOpen(o=>!o)}
                                  disabled={callingLeadId === String(selectedLeadData.id)}
                                  title="Qo'ng'iroq qilish uchun bosing"
                                >
                                  <span className="info-phone-num">{selectedLeadData.phone}</span>
                                  <span className="info-phone-count">{selectedLeadData.actualCallAttempts}/{globalCallLimit}</span>
                                  {callingLeadId === String(selectedLeadData.id)
                                    ? <span className="material-symbols-outlined info-phone-caret spin" style={{fontSize:'16px'}}>autorenew</span>
                                    : <span className="material-symbols-outlined info-phone-caret" style={{fontSize:'16px'}}>expand_more</span>}
                                </button>
                                {phoneMenuOpen && (
                                  <div className="phone-menu" role="menu">
                                    <div className="phone-menu-title">Qaysi manbadan qo'ng'iroq qilamiz?</div>
                                    <div
                                      className={`phone-menu-item ${!voipConfigured ? 'disabled' : ''}`}
                                      onClick={()=>{
                                        if (!voipConfigured) return;
                                        setPhoneMenuOpen(false);
                                        handleLogCall(selectedLeadData.id);
                                      }}
                                      role="menuitem"
                                    >
                                      <span className="material-symbols-outlined" style={{fontSize:'20px', color: voipConfigured ? '#01a750' : 'var(--text-muted)'}}>call</span>
                                      <div style={{flex:1, minWidth:0}}>
                                        <div style={{fontSize:'13px', fontWeight:600, color:'var(--text-main)'}}>Moizvonki</div>
                                        <div style={{fontSize:'11px', color:'var(--text-muted)'}}>
                                          {voipConfigured ? 'VoIP orqali avtomatik qo\'ng\'iroq' : 'Sozlanmagan — Integratsiyalar bo\'limi'}
                                        </div>
                                      </div>
                                      {voipConfigured && <span className="material-symbols-outlined" style={{fontSize:'14px', color:'#01a750'}}>bolt</span>}
                                    </div>
                                    <div
                                      className="phone-menu-item"
                                      onClick={()=>{
                                        setPhoneMenuOpen(false);
                                        handleLogCall(selectedLeadData.id);
                                      }}
                                      role="menuitem"
                                    >
                                      <span className="material-symbols-outlined" style={{fontSize:'20px', color:'var(--text-secondary)'}}>edit_note</span>
                                      <div style={{flex:1, minWidth:0}}>
                                        <div style={{fontSize:'13px', fontWeight:600, color:'var(--text-main)'}}>Qo'lda qayd etish</div>
                                        <div style={{fontSize:'11px', color:'var(--text-muted)'}}>Faqat urinishlar sonini oshirish</div>
                                      </div>
                                    </div>
                                    <div
                                      className={`phone-menu-item ${!voipConfigured ? 'disabled' : ''}`}
                                      onClick={()=>{
                                        if (!voipConfigured) return;
                                        setPhoneMenuOpen(false);
                                        setSmsText('');
                                        setSmsPrompt({ leadId: selectedLeadData.id, phone: selectedLeadData.phone });
                                      }}
                                      role="menuitem"
                                    >
                                      <span className="material-symbols-outlined" style={{fontSize:'20px', color: voipConfigured ? '#8b5cf6' : 'var(--text-muted)'}}>sms</span>
                                      <div style={{flex:1, minWidth:0}}>
                                        <div style={{fontSize:'13px', fontWeight:600, color:'var(--text-main)'}}>SMS yuborish</div>
                                        <div style={{fontSize:'11px', color:'var(--text-muted)'}}>
                                          {voipConfigured ? 'Moizvonki telefoni orqali' : 'Sozlanmagan — Integratsiyalar bo\'limi'}
                                        </div>
                                      </div>
                                    </div>
                                    <a
                                      className="phone-menu-item"
                                      href={`tel:${selectedLeadData.phone}`}
                                      onClick={()=>setPhoneMenuOpen(false)}
                                      role="menuitem"
                                    >
                                      <span className="material-symbols-outlined" style={{fontSize:'20px', color:'#3b82f6'}}>smartphone</span>
                                      <div style={{flex:1, minWidth:0}}>
                                        <div style={{fontSize:'13px', fontWeight:600, color:'var(--text-main)'}}>Telefon ilovasida ochish</div>
                                        <div style={{fontSize:'11px', color:'var(--text-muted)'}}>Qurilma teruvi orqali</div>
                                      </div>
                                    </a>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                          {[
                            {icon:'location_on', label:'Manzil', value:selectedLeadData.region},
                            {icon:'person', label:'Mas\'ul', value:selectedLeadData.owner},
                          ].map(row => (
                            <div key={row.label} className="info-row">
                              <div className="info-row-icon"><span className="material-symbols-outlined" style={{fontSize:'15px'}}>{row.icon}</span></div>
                              <span className="info-label">{row.label}</span>
                              <span className="info-value">{row.value}</span>
                            </div>
                          ))}
                          <div className="info-row">
                            <div className="info-row-icon"><span className="material-symbols-outlined" style={{fontSize:'15px'}}>label</span></div>
                            <span className="info-label">Manba</span>
                            <span className="info-value"><span className={`source-badge badge-${selectedLeadData.source}`}>{selectedLeadData.source.replace('meta_','')}</span></span>
                          </div>
                          {/* Qo'shimcha (custom) maydonlar — ko'rish rejimi (bo'sh bo'lsa ham ko'rsatamiz) */}
                          {cardFields.filter(cf=>cf.label).map(cf => (
                            <div key={cf.id} className="info-row">
                              <div className="info-row-icon"><span className="material-symbols-outlined" style={{fontSize:'15px'}}>more_horiz</span></div>
                              <span className="info-label">{cf.label}</span>
                              <span className="info-value">{(selectedLeadData.customData||{})[cf.key] || '—'}</span>
                            </div>
                          ))}
                          {/* V51: Vebhook orqali kelgan, lekin cardFields da sozlanmagan maydonlarni ham ko'rsatamiz */}
                          {(() => {
                            const cd = selectedLeadData.customData || {};
                            const known = new Set(cardFields.map(cf => cf.key));
                            return Object.keys(cd).filter(k => !known.has(k) && cd[k] != null && cd[k] !== '').map(k => (
                              <div key={'auto_'+k} className="info-row">
                                <div className="info-row-icon"><span className="material-symbols-outlined" style={{fontSize:'15px'}}>auto_awesome</span></div>
                                <span className="info-label">{k.replace(/_/g,' ').replace(/^./, c=>c.toUpperCase())}</span>
                                <span className="info-value">{String(cd[k])}</span>
                              </div>
                            ));
                          })()}
                        </div>
                      )}

                      {selectedLeadData.deadline && (
                        <React.Fragment>
                          <span className="label-sm">Faol Vazifa</span>
                          <div style={{padding:'12px', borderRadius:'8px', marginBottom:'16px',
                            background:determineSLAType(selectedLeadData.deadline)==='danger'?'var(--danger-bg)':determineSLAType(selectedLeadData.deadline)==='warning'?'var(--warning-bg)':'var(--bg-base)',
                            border:`1px solid ${determineSLAType(selectedLeadData.deadline)==='danger'?'rgba(255,180,171,0.5)':determineSLAType(selectedLeadData.deadline)==='warning'?'rgba(245,158,11,0.5)':'var(--border-light)'}`
                          }}>
                            <div style={{fontSize:'11px', color:'rgba(255,255,255,0.65)', textTransform:'uppercase', marginBottom:'2px'}}>Muddat:</div>
                            <div style={{fontSize:'13px', fontWeight:600, color:'#fff'}}>
                              <Ico n="clock" s={13}/> {new Date(selectedLeadData.deadline).toLocaleString()}
                            </div>
                            {selectedLeadData.taskAssignee && (
                              <div style={{fontSize:'11px', color:'rgba(255,255,255,0.55)', marginTop:'2px'}}>👤 {selectedLeadData.taskAssignee}</div>
                            )}
                          </div>
                        </React.Fragment>
                      )}

                      {/* Qo'ng'iroq: alohida sektsiya olib tashlandi — endi Telefon qatorini bosgan holda qo'ng'iroq qilinadi */}

                    </div>

                    {/* CHAT COLUMN */}
                    <div className="lead-chat-col">
                      <div className="operator-bar">
                        <span className="online-dot"></span>
                        <span style={{color:'var(--text-secondary)'}}>
                          <b style={{color:'var(--accent)'}}>{authUser.username}</b> hozir bu oynada ishlayapti
                        </span>
                        {selectedLeadData.owner !== authUser.username && (
                          <span style={{marginLeft:'auto', background:'rgba(245,158,11,0.12)', border:'1px solid rgba(245,158,11,0.3)', color:'#f59e0b', padding:'2px 8px', borderRadius:'10px', fontSize:'11px'}}>
                            <Ico n="alert" s={10}/> Mas'ul: {selectedLeadData.owner}
                          </span>
                        )}
                      </div>
                      <div className="chat-logs-area" ref={chatLogsRef}>
                        {(() => {
                          // Telegram uslubi: kun bir marta o'rtada ajratgich sifatida, har bir log faqat HH:MM
                          let lastDateKey = '';
                          const monthNames = ['Yanvar','Fevral','Mart','Aprel','May','Iyun','Iyul','Avgust','Sentabr','Oktabr','Noyabr','Dekabr'];
                          const todayKey     = new Date().toISOString().slice(0,10);
                          const yesterdayKey = new Date(Date.now()-86400000).toISOString().slice(0,10);
                          const formatDateSep = (d) => {
                            const k = d.toISOString().slice(0,10);
                            if (k === todayKey)     return 'Bugun';
                            if (k === yesterdayKey) return 'Kecha';
                            return `${d.getDate()} ${monthNames[d.getMonth()]} ${d.getFullYear()}`;
                          };
                          const items = [];
                          selectedLeadData.chatLogs.forEach((log, idx) => {
                            const logDate = log.date ? new Date(log.date) : null;
                            const dateKey = logDate ? logDate.toISOString().slice(0,10) : '';
                            if (logDate && dateKey !== lastDateKey) {
                              items.push({ isSep:true, key:'sep_'+idx, date:logDate });
                              lastDateKey = dateKey;
                            }
                            items.push({ isSep:false, log, idx });
                          });
                          return items.map(item => {
                            if (item.isSep) {
                              return (
                                <div key={item.key} style={{display:'flex', justifyContent:'center', margin:'14px 0 6px'}}>
                                  <div style={{background:'rgba(255,255,255,0.06)', border:'1px solid var(--outline-variant)', color:'var(--text-muted)', padding:'3px 14px', borderRadius:'12px', fontSize:'11px', fontWeight:600, letterSpacing:'0.02em'}}>
                                    {formatDateSep(item.date)}
                                  </div>
                                </div>
                              );
                            }
                            const { log, idx } = item;
                            // Vaqt — faqat HH:MM (kun yuqorida ajratgichda ko'rsatilgan)
                            const dt = log.date ? new Date(log.date).toLocaleTimeString('uz-UZ', {hour:'2-digit', minute:'2-digit'}) : '';
                          // ---- VoIP call log ----
                          if (log.type === 'call') {
                            // "calling" — vaqtinchalik holat: call.finish webhook'i kelgach yangilanadi.
                            // Webhook kelmasa yozuv abadiy "jonli" bo'lib qolmasligi uchun backend'dagi
                            // merge oynasi (10 daqiqa) o'tgach uni natijasi noma'lum deb ko'rsatamiz.
                            const CALL_LIVE_MS = 10 * 60 * 1000;
                            const logAgeMs   = log.date ? (Date.now() - Date.parse(log.date)) : Infinity;
                            const isCalling  = log.status === 'calling' && logAgeMs < CALL_LIVE_MS;
                            const isStaleCall = log.status === 'calling' && !isCalling;
                            const hasRecord  = !!log.record_url;
                            const dur        = log.duration > 0 ? ` · ${Math.floor(log.duration/60)}:${String(log.duration%60).padStart(2,'0')}` : '';
                            const bgColor    = hasRecord ? 'rgba(1,167,80,0.1)' : isCalling ? 'rgba(90,223,129,0.06)' : 'rgba(255,255,255,0.04)';
                            const bdColor    = hasRecord ? 'rgba(1,167,80,0.3)' : isCalling ? 'rgba(90,223,129,0.3)'  : 'var(--border-light)';
                            const iconEmoji  = hasRecord ? '🎙' : isCalling ? '📞' : log.text.includes('iruvchi') ? '📲' : '📞';
                            // Eski yozuvlarda buildCallLogText text qatoriga "🎙 Yozuv: https://..."
                            // havolasini va "👤 Operator" ismini qo'shardi. Hozir bu ma'lumotlar
                            // alohida UI elementlarda (audio-pleer + status badge) ko'rsatiladi —
                            // shuning uchun text qatoridan ularni regex bilan qirqib tashlaymiz.
                            const cleanText  = log.text
                              .replace(/^[📞📲🎙⛔]\s*/u, '')
                              .replace(/\s*🎙\s*Yozuv:\s*https?:\/\/\S+/giu, '')
                              .replace(/\s*👤\s*\S.*$/u, '')
                              // Xavfsizlik: yolg'iz qolgan surrogate yarmlarini olib tashlash
                              .replace(/[\uD800-\uDFFF]/g, '')
                              .trim();
                            return (
                              <div key={idx} style={{display:'flex', justifyContent:'center', margin:'2px 0'}}>
                                <div className="call-log-bubble" style={{background:bgColor, border:`1px solid ${bdColor}`, width:'100%'}}>
                                  <div style={{display:'flex', alignItems:'center', gap:'10px'}}>
                                    <div style={{
                                      width:'34px', height:'34px', borderRadius:'50%', flexShrink:0,
                                      background: hasRecord ? 'rgba(1,167,80,0.18)' : 'rgba(255,255,255,0.08)',
                                      display:'flex', alignItems:'center', justifyContent:'center', fontSize:'16px'
                                    }}>
                                      <span className={isCalling?'calling-ring':''}>{iconEmoji}</span>
                                    </div>
                                    <div style={{flex:1, minWidth:0}}>
                                      <div style={{fontSize:'12px', fontWeight:600, color:'var(--text-main)', lineHeight:1.35, wordBreak:'break-word'}}>{cleanText}</div>
                                      <div style={{fontSize:'11px', color:'var(--text-muted)', marginTop:'2px', display:'flex', alignItems:'center', gap:'6px'}}>
                                        <span>{dt}{dur}</span>
                                        {isCalling && <span style={{color:'var(--primary)', animation:'callPulse 1s infinite'}}>● Jonli qo'ng'iroq...</span>}
                                        {isStaleCall && <span style={{color:'var(--text-muted)'}}>● Natija noma'lum</span>}
                                        {hasRecord && <span style={{color:'var(--success)'}}>● Yozuv mavjud</span>}
                                      </div>
                                    </div>
                                  </div>
                                  {hasRecord && (
                                    <div style={{marginTop:'8px'}}>
                                      <div style={{fontSize:'11px', color:'var(--text-muted)', marginBottom:'4px', fontWeight:500}}>
                                        <span className="material-symbols-outlined" style={{fontSize:'13px',verticalAlign:'middle'}}>mic</span> Qo'ng'iroq yozuvi
                                      </div>
                                      <audio controls style={{width:'100%', height:'32px', borderRadius:'4px'}} src={log.record_url}>
                                        <a href={log.record_url} target="_blank" rel="noopener" style={{color:'var(--primary)', fontSize:'12px'}}>↗ Yozuvni yuklab olish</a>
                                      </audio>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          }
                          // ---- Audit log (o'zgarishlar — oddiy sys sifatida) ----
                          if (log.type === 'audit') {
                            const byMatch = log.text.match(/^✏️\s+(.+?)\s+o['']zgartirdi:\s*/);
                            const by      = byMatch ? byMatch[1] : (log.by || '?');
                            const details = byMatch ? log.text.slice(byMatch[0].length) : log.text;
                            return (
                              <div key={idx} className="sys-log" style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:'8px', flexWrap:'wrap'}}>
                                <span style={{color:'var(--text-muted)'}}>
                                  ✏️ <span style={{color:'var(--primary)', fontWeight:600}}>{by}</span>: {details.replace(/ \| /g, ' · ')}
                                </span>
                                <span style={{fontSize:'10px', color:'var(--text-muted)', whiteSpace:'nowrap', flexShrink:0}}>{dt}</span>
                              </div>
                            );
                          }
                          // ---- Vazifa karta (sys + isTask) ----
                          const isTaskLog = log.type === 'sys' && (log.isTask ||
                            (log.text && (log.text.startsWith('📌') || log.text.includes('Vazifa ochildi') || log.text.includes('Vazifa belgilandi'))));
                          if (isTaskLog) {
                            // Lidda bir vaqtda FAQAT BITTA faol vazifa bo'ladi (lid.deadline) — u eng OXIRGI vazifa kartochkasiga tegishli.
                            // Avval holat umumiy lid.deadline'ga qarab hisoblanardi: ✅ yozuvi bo'lmagan hamma eski
                            // kartochkalar bir vaqtda "faol" ko'rinib, joriy sanani ko'rsatardi va bittasi yakunlansa hammasi yopilardi.
                            const _logs = selectedLeadData.chatLogs;
                            const _isTaskEntry = (lg) => lg.type === 'sys' && (lg.isTask ||
                              (lg.text && (lg.text.startsWith('📌') || lg.text.includes('Vazifa ochildi') || lg.text.includes('Vazifa belgilandi'))));
                            const _isDoneEntry = (lg) => lg.type === 'sys' && (lg.isTaskComplete || (lg.text && lg.text.startsWith('✅')));
                            let _nextTaskIdx = -1;
                            for (let q = idx + 1; q < _logs.length; q++) { if (_isTaskEntry(_logs[q])) { _nextTaskIdx = q; break; } }
                            const isLatestTask = _nextTaskIdx === -1;
                            // Shu vazifadan keyin (keyingi vazifagacha) yakunlash yozuvi bormi?
                            const completedAfter = _logs.slice(idx + 1, isLatestTask ? undefined : _nextTaskIdx).some(_isDoneEntry);
                            const taskStillActive = !!selectedLeadData.deadline && isLatestTask && !completedAfter;
                            const taskStatus = taskStillActive ? 'active' : (completedAfter ? 'done' : 'replaced');
                            // Faol vazifa uchun — lidning joriy muddati; eskilari uchun — o'zi yaratilgandagi muddat
                            const taskDeadline = taskStillActive ? selectedLeadData.deadline : log.deadline;
                            const isCompleting = inlineCompleteId === idx;
                            return (
                              <div key={idx} style={{padding:'10px 14px', background:'rgba(245,158,11,0.08)', border:'1px solid rgba(245,158,11,0.3)', borderRadius:'10px', opacity: taskStillActive ? 1 : 0.6}}>
                                <div style={{display:'flex', alignItems:'flex-start', gap:'8px'}}>
                                  <span className="material-symbols-outlined" style={{fontSize:'16px', color:'#f59e0b', flexShrink:0, marginTop:'1px'}}>task_alt</span>
                                  <div style={{flex:1, minWidth:0}}>
                                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:'8px', flexWrap:'wrap'}}>
                                      <div style={{fontSize:'11px', fontWeight:700, color:'#f59e0b'}}>
                                        Vazifa belgilandi
                                        {taskStatus === 'done'     && <span style={{marginLeft:'8px', fontSize:'10px', color:'#01a750'}}>✓ Yakunlandi</span>}
                                        {taskStatus === 'replaced' && <span style={{marginLeft:'8px', fontSize:'10px', color:'var(--text-muted)'}}>Almashtirilgan</span>}
                                      </div>
                                      <span style={{fontSize:'10px', color:'var(--text-muted)', whiteSpace:'nowrap', flexShrink:0}}>
                                        {log.by && <span style={{color:'var(--primary)', fontWeight:600}}>{log.by} · </span>}
                                        {dt}
                                      </span>
                                    </div>
                                    {(() => {
                                      const desc = log.description !== undefined ? log.description
                                        : log.text.replace(/^📌 Vazifa:\s*"?/,'').replace(/"?\s*→.*$/,'').trim();
                                      return desc ? <div style={{fontSize:'12px',color:'var(--text-main)',lineHeight:1.4,marginTop:'3px'}}>📝 {desc}</div> : null;
                                    })()}
                                    {taskDeadline && (
                                      <div style={{fontSize:'10px', color:'var(--text-muted)', marginTop:'3px'}}>
                                        ⏰ {new Date(taskDeadline).toLocaleString('uz-UZ', {day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})}
                                      </div>
                                    )}
                                    {log.assignee && <div style={{fontSize:'10px', color:'var(--text-muted)', marginTop:'2px'}}>👤 {log.assignee}</div>}
                                    {taskStillActive && role !== 'WATCHER' && !isCompleting && (
                                      <button className="btn-success" style={{marginTop:'8px', fontSize:'11px', padding:'5px 12px'}}
                                        onClick={()=>{setInlineCompleteId(idx); setInlineCompleteNote('');}}>
                                        ✓ Vazifani yakunlash
                                      </button>
                                    )}
                                    {isCompleting && (
                                      <div style={{marginTop:'8px', display:'flex', flexDirection:'column', gap:'6px'}}>
                                        <input className="input-base" style={{marginBottom:0, fontSize:'12px'}}
                                          placeholder="Natija: Shartnoma imzolandi..."
                                          value={inlineCompleteNote}
                                          autoFocus
                                          onChange={e=>setInlineCompleteNote(e.target.value)} />
                                        <div style={{display:'flex', gap:'6px'}}>
                                          <button className="btn-success" style={{flex:1, fontSize:'11px'}}
                                            onClick={()=>handleTaskComplete(selectedLeadData.id, inlineCompleteNote)}>Tasdiqlash</button>
                                          <button className="btn-outline" style={{padding:'0 10px', fontSize:'11px'}}
                                            onClick={()=>setInlineCompleteId(null)}>Bekor</button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          }
                          // ---- Vazifa yakunlandi karta ----
                          const isTaskCompleteLog = log.type==='sys' && (log.isTaskComplete || (log.text && log.text.startsWith('✅ Vazifa yakunlandi')));
                          if (isTaskCompleteLog) {
                            const completionNote = log.note !== undefined ? log.note
                              : log.text.replace(/^✅ Vazifa yakunlandi!\s*Natija:\s*"?/,'').replace(/"?\s*$/,'').trim();
                            return (
                              <div key={idx} style={{padding:'10px 14px',background:'rgba(1,167,80,0.08)',border:'1px solid rgba(1,167,80,0.3)',borderRadius:'10px'}}>
                                <div style={{display:'flex',alignItems:'flex-start',gap:'8px'}}>
                                  <span className="material-symbols-outlined" style={{fontSize:'16px',color:'#01a750',flexShrink:0,marginTop:'1px'}}>check_circle</span>
                                  <div style={{flex:1,minWidth:0}}>
                                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'8px',flexWrap:'wrap'}}>
                                      <div style={{fontSize:'11px',fontWeight:700,color:'#01a750'}}>Vazifa yakunlandi</div>
                                      <span style={{fontSize:'10px',color:'var(--text-muted)',whiteSpace:'nowrap',flexShrink:0}}>
                                        {log.by && <span style={{color:'var(--primary)',fontWeight:600}}>{log.by} · </span>}
                                        {dt}
                                      </span>
                                    </div>
                                    {completionNote ? (
                                      <div style={{fontSize:'12px',color:'var(--text-main)',lineHeight:1.4,marginTop:'3px'}}>💬 {completionNote}</div>
                                    ) : (
                                      <div style={{fontSize:'12px',color:'var(--text-muted)',lineHeight:1.4,marginTop:'3px',fontStyle:'italic'}}>Izohsiz yakunlandi</div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          }
                          // ---- System log ----
                          if(log.type==='sys') return (
                            <div key={idx} className="sys-log" style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:'8px', flexWrap:'wrap'}}>
                              <span>{log.text}</span>
                              <span style={{fontSize:'10px', color:'var(--text-muted)', whiteSpace:'nowrap', flexShrink:0}}>
                                {log.by && <span style={{color:'var(--primary)', fontWeight:600}}>{log.by} · </span>}
                                {dt}
                              </span>
                            </div>
                          );
                          // ---- Telegram / Instagram message ----
                          if (log.type === 'telegram' || log.type === 'instagram') {
                            const icon = log.type === 'telegram' ? '✈️' : '📸';
                            return (
                              <div key={idx} className="sys-log" style={{background:'rgba(0,136,204,0.06)', border:'1px solid rgba(0,136,204,0.15)', borderRadius:'6px', padding:'5px 10px', textAlign:'left'}}>
                                {icon} {log.text} <span style={{float:'right', fontSize:'10px', color:'var(--text-muted)'}}>{dt}</span>
                              </div>
                            );
                          }
                          // ---- Chat message ----
                          return (
                            <div key={idx} className={`msg-bubble ${log.dir==='in'?'msg-in':'msg-out'}`}>
                              <div>{log.text}</div>
                              {dt && <div style={{fontSize:'10px', color:'var(--text-muted)', marginTop:'3px', textAlign:'right', opacity:0.7}}>{dt}</div>}
                            </div>
                          );
                        });
                        })()}
                      </div>
                      {role !== 'WATCHER' && (
                        <div style={{borderTop:'1px solid var(--outline-variant)', background:'var(--bg-surface)', flexShrink:0}}>
                          {showTaskInput && (
                            <div style={{padding:'12px 14px', borderBottom:'1px solid var(--outline-variant)'}}>
                              <div style={{fontSize:'11px', fontWeight:700, color:'#f59e0b', marginBottom:'8px', display:'flex', alignItems:'center', gap:'5px'}}>
                                <span className="material-symbols-outlined" style={{fontSize:'14px'}}>task_alt</span> Vazifa belgilash
                              </div>
                              <input className="input-base" style={{marginBottom:'6px', fontSize:'12px'}}
                                placeholder="Vazifa tavsifi..." value={taskDescInput} onChange={e=>setTaskDescInput(e.target.value)} />
                              <div style={{display:'flex', gap:'6px', marginBottom:'6px'}}>
                                <input type="date" className="input-base" style={{marginBottom:0, fontSize:'12px', flex:1}}
                                  min={new Date().toISOString().split('T')[0]}
                                  value={taskDateInput ? taskDateInput.split('T')[0] : ''}
                                  onChange={e=>{const t=taskDateInput?taskDateInput.split('T')[1]||'09:00':'09:00'; setTaskDateInput(e.target.value+'T'+t);}} />
                                <input type="time" className="input-base" style={{marginBottom:0, fontSize:'12px', flex:1}}
                                  value={taskDateInput ? taskDateInput.split('T')[1]||'' : ''}
                                  onChange={e=>{const d=taskDateInput?taskDateInput.split('T')[0]:new Date().toISOString().split('T')[0]; setTaskDateInput(d+'T'+e.target.value);}} />
                              </div>
                              <select className="input-base" style={{marginBottom:'8px', fontSize:'12px'}}
                                value={taskAssignee} onChange={e=>setTaskAssignee(e.target.value)}>
                                <option value="">👤 Kim uchun? ({authUser.username})</option>
                                {users.map(u=><option key={u.username} value={u.username}>{u.full_name||u.username}</option>)}
                              </select>
                              <div style={{display:'flex', gap:'6px'}}>
                                <button className="btn-primary" style={{flex:1, fontSize:'12px'}}
                                  onClick={()=>handleTaskCreate(selectedLeadData.id)}>📌 Belgilash</button>
                                <button className="btn-outline" style={{padding:'0 12px', fontSize:'12px'}}
                                  onClick={()=>setShowTaskInput(false)}>Bekor</button>
                              </div>
                            </div>
                          )}
                          <div className="chat-input-area">
                            <button title="Vazifa qo'shish"
                              style={{background:'none', border:'1px solid var(--outline-variant)', borderRadius:'8px', padding:'5px 9px', cursor:'pointer', color: showTaskInput ? 'var(--primary)' : 'var(--text-muted)', fontSize:'18px', lineHeight:1, flexShrink:0, transition:'color 0.15s'}}
                              onClick={()=>setShowTaskInput(p=>!p)}>
                              {showTaskInput ? '✕' : '+'}
                            </button>
                            <input id="chatMessageInputBox" className="input-base" style={{marginBottom:0}} placeholder="Izoh yoki qayd yozib qoldirish..." value={chatMessageInput} onChange={e=>setChatMessageInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter') handleSendChatMsg(selectedLeadData.id);}} />
                            <button className="btn-primary" onClick={()=>handleSendChatMsg(selectedLeadData.id)}>Yuborish</button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : null}

              {/* ADD LEAD MODAL */}
              {showAddLead && (
                <div className="login-overlay" onClick={e=>{if(e.target===e.currentTarget) setShowAddLead(false);}}>
                  <div className="login-box" style={{width:'420px'}} onKeyDown={e=>{if(e.key==='Enter'&&newLeadForm.name&&newLeadForm.phone){e.preventDefault();handleAddManualLead();}}}>
                    <h2 style={{marginBottom:'20px', letterSpacing:'-0.4px', fontSize:'18px', fontWeight:700}}>Yangi Lead Qo'shish</h2>
                    <div style={{display:'flex', flexDirection:'column', gap:'6px', textAlign:'left'}}>
                      <span className="label-sm">Ism-familiya *</span>
                      <input className="input-base" autoFocus placeholder="Sardor Odilov" value={newLeadForm.name} onChange={e=>setNewLeadForm({...newLeadForm,name:e.target.value})} />
                      <span className="label-sm">Telefon *</span>
                      <input className="input-base" placeholder="+998 XX XXX XX XX" value={newLeadForm.phone} onChange={e=>setNewLeadForm({...newLeadForm,phone:e.target.value})} />
                      <span className="label-sm">Manzil</span>
                      <input className="input-base" placeholder="Toshkent, Yunusobod..." value={newLeadForm.region} onChange={e=>setNewLeadForm({...newLeadForm,region:e.target.value})} />
                    </div>
                    <div style={{display:'flex', gap:'10px', marginTop:'16px'}}>
                      <button className="btn-primary" style={{flex:1}} onClick={()=>handleAddManualLead()}>Qo'shish</button>
                      <button className="btn-outline" onClick={()=>setShowAddLead(false)}>Bekor</button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB CONTENT */}
              {activeTab === 'dashboard' && <DashboardOverview leads={leads} role={role} setSelectedLeadId={setSelectedLeadId} importLeadsFromCsv={importLeadsFromCsv} exportLeadsToCsv={exportLeadsToCsv} columnsMap={columnsMap} activePipe={activePipe} pipelines={pipelines} />}

              {activeTab === 'callcenter' && <CallCenterModule leads={leads} setLeads={setLeads} globalCallLimit={globalCallLimit} setSelectedLeadId={setSelectedLeadId} syncLeadToAPI={syncLeadToAPI} addNotif={addNotif} voipConfigured={voipConfigured} />}

              {activeTab === 'tasks' && <TasksModule getAuthHeaders={getAuthHeaders} authUser={authUser} leads={leads} setSelectedLeadId={setSelectedLeadId} />}

              {activeTab === 'reports' && (role === 'CEO' || role === 'WATCHER') && <HisobotlarModule leads={leads} columnsMap={columnsMap} pipelines={pipelines} setSelectedLeadId={setSelectedLeadId} />}

              {activeTab === 'performance' && (role === 'CEO' || role === 'WATCHER') && <PerformanceModule leads={leads} getAuthHeaders={getAuthHeaders} authUser={authUser} setSelectedLeadId={setSelectedLeadId} />}

              {activeTab === 'automation' && role === 'CEO' && <AutomationModule getAuthHeaders={getAuthHeaders} />}
              {activeTab === 'marketing' && role === 'CEO' && <MarketingModule />}

              {activeTab === 'integrations' && <IntegrationsModule formSettings={formSettings} setFormSettings={setFormSettings} formFields={formFields} setFormFields={setFormFields} />}

              {activeTab === 'leads' && (
                <div style={{display:'flex', flexDirection:'column', height:'100%'}}>
                  <div className="pipeline-header">
                    <h2 className="pipeline-title" style={{fontSize:'18px', fontWeight:700, letterSpacing:'-0.4px'}}>Sotuv Varonkasi</h2>
                    <div className="pipeline-actions" style={{display:'flex', gap:'12px', alignItems:'center'}}>
                      <GlassDropdown
                        value={activePipe}
                        onChange={setActivePipe}
                        minWidth={200}
                        options={pipelines.map(p=>({ value:p.id, icon:'filter_alt', label:p.name }))}
                      />
                      {role === 'CEO' && (
                        <>
                          <input type="file" ref={csvFileInputRef} accept=".csv,text/csv" style={{display:'none'}}
                            onChange={e => { const f = e.target.files?.[0]; if (f) importLeadsFromCsv(f); e.target.value=''; }} />
                          <button className="btn-outline" onClick={()=>csvFileInputRef.current?.click()} title="CSV faylidan lidlarni yuklash (ustunlar: ism, telefon, hudud, ...)">
                            <Ico n="upload" s={13}/> Import (CSV)
                          </button>
                        </>
                      )}
                      <button className="btn-outline" onClick={exportLeadsToCsv} title="Filtrlangan lidlarni CSV/Excel sifatida yuklab olish">
                        <Ico n="download" s={13}/> Eksport (CSV)
                      </button>
                      {role !== 'WATCHER' && (
                        <button className="btn-primary" onClick={()=>setShowAddLead(true)}>
                          <Ico n="plus" s={14}/> Yangi Lead
                        </button>
                      )}
                    </div>
                  </div>

                  {/* ── Filter bar ── */}
                  <div className={`pipeline-filterbar${mobileFiltersOpen ? ' filters-open' : ''}`} style={{display:'flex', gap:'10px', alignItems:'center', padding:'10px 16px', background:'var(--bg-base)', borderBottom:'1px solid var(--border-light)', flexWrap:'wrap'}}>
                    <label className="filter-glass search-glass">
                      <span className="material-symbols-outlined glass-icon">search</span>
                      <input
                        placeholder="Ism yoki telefon raqam..."
                        value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} />
                      {searchQuery && <span className="glass-clear" onClick={()=>setSearchQuery('')}><span className="material-symbols-outlined" style={{fontSize:'14px',lineHeight:1}}>close</span></span>}
                    </label>
                    <button type="button" className={`btn-outline mobile-filter-toggle${hasActiveFilter ? ' has-active' : ''}`} onClick={()=>setMobileFiltersOpen(v=>!v)} aria-expanded={mobileFiltersOpen}>
                      <span className="material-symbols-outlined" style={{fontSize:'18px', lineHeight:1}}>tune</span>
                      Filtr{hasActiveFilter ? ' •' : ''}
                    </button>
                    <div className="pipeline-filter-extra">
                    <GlassDropdown
                      value={filterSource}
                      onChange={setFilterSource}
                      minWidth={160}
                      options={[
                        { value:'all', icon:'language', label:'Barcha manba' },
                        ...uniqueSources.map(s=>({ value:s, icon:'label', label:s.replace('meta_','').replace('_',' ') }))
                      ]}
                    />
                    <GlassDropdown
                      value={filterOwner}
                      onChange={setFilterOwner}
                      minWidth={160}
                      options={[
                        { value:'all', icon:'group', label:"Barcha mas'ul" },
                        ...uniqueOwners.map(o=>({ value:o, icon:'person', label:o }))
                      ]}
                    />
                    <GlassDropdown
                      value={filterSla}
                      onChange={setFilterSla}
                      minWidth={170}
                      options={[
                        { value:'all',     icon:'assignment',        label:'Barcha holat' },
                        { value:'danger',  icon:'error',             label:'Kechikkan',   color:'#ef4444' },
                        { value:'warning', icon:'schedule',          label:'Tez orada',   color:'#f59e0b' },
                        { value:'notask',  icon:'assignment_late',   label:"Vazifa yo'q", color:'#94a3b8' },
                      ]}
                    />
                    {hasActiveFilter && (
                      <button className="btn-outline" style={{fontSize:'12px', padding:'6px 12px', color:'var(--danger)', borderColor:'var(--danger)', display:'inline-flex', alignItems:'center', gap:'6px'}}
                        onClick={()=>{setFilterSource('all');setFilterOwner('all');setFilterSla('all');setSearchQuery('');}}>
                        <span className="material-symbols-outlined" style={{fontSize:'16px', lineHeight:1}}>filter_alt_off</span>
                        Tozalash
                      </button>
                    )}
                    {hasActiveFilter && (
                      <span style={{fontSize:'11px', color:'var(--text-muted)', marginLeft:'4px'}}>
                        {filteredActiveLeads.length} / {activeLeads.length} lid
                      </span>
                    )}
                    </div>
                    {role === 'CEO' && (
                      <button className="btn-outline" style={{fontSize:'12px', padding:'6px 12px', marginLeft:'auto', background: selectMode ? 'var(--primary-soft)' : undefined, display:'inline-flex', alignItems:'center', gap:'6px'}}
                        onClick={()=>{ if(selectMode) exitSelectMode(); else setSelectMode(true); }}>
                        <span className="material-symbols-outlined" style={{fontSize:'16px', lineHeight:1}}>
                          {selectMode ? 'close' : 'check_box'}
                        </span>
                        {selectMode ? 'Bekor qilish' : 'Tanlash rejimi'}
                      </button>
                    )}
                  </div>

                  <div style={{position:'relative', flex:1, minHeight:0, display:'flex', flexDirection:'column'}}>
                    {kanbanCanScrollLeft && (
                      <button onClick={()=>scrollKanban(-1)} style={{position:'absolute',left:0,top:'50%',transform:'translateY(-50%)',zIndex:10,width:'36px',height:'64px',background:'var(--bg-surface)',border:'1px solid var(--border-light)',borderRadius:'0 10px 10px 0',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'4px 0 12px rgba(0,0,0,0.18)',color:'var(--text-main)',fontSize:'20px'}}>‹</button>
                    )}
                    {kanbanCanScrollRight && (
                      <button onClick={()=>scrollKanban(1)} style={{position:'absolute',right:0,top:'50%',transform:'translateY(-50%)',zIndex:10,width:'36px',height:'64px',background:'var(--bg-surface)',border:'1px solid var(--border-light)',borderRadius:'10px 0 0 10px',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'-4px 0 12px rgba(0,0,0,0.18)',color:'var(--text-main)',fontSize:'20px'}}>›</button>
                    )}
                  <div className="kanban-board" ref={kanbanBoardRef}
                    onMouseDown={onKanbanMouseDown}
                    onMouseMove={onKanbanMouseMove}
                    onMouseUp={onKanbanMouseUp}
                    onMouseLeave={onKanbanMouseUp}
                    style={{cursor: kanbanGrabbing ? 'grabbing' : 'grab', userSelect: kanbanGrabbing ? 'none' : undefined}}>
                    {activeColumns.filter(c => !c.is_won && !c.is_lost && c.id !== 'WON' && c.id !== 'LOST').map(col => {
                      const colLeads = filteredActiveLeads.filter(l => l.status === col.id);
                      const dotColor = colColors[col.id] || '#888';
                      return (
                        <div key={col.id} className="kanban-col"
                          onDragOver={role!=='WATCHER'?e=>e.preventDefault():undefined}
                          onDrop={role!=='WATCHER'?e=>handleDrop(e, col.id):undefined}>
                          <div className="kanban-col-header">
                            <span className="kanban-col-title">
                              <span className="col-dot" style={{background:dotColor}}></span>
                              {col.title}
                            </span>
                            <span className="kanban-col-count">{colLeads.length}</span>
                          </div>
                          <div className="kanban-cards">
                            {colLeads.map(lead => {
                              const sla = determineSLAType(lead.deadline);
                              const hasTask = lead.deadline || lead.taskDescription;
                              let customClass = '';
                              if(sla==='danger') customClass = 'status-danger';
                              else if(sla==='warning') customClass = 'status-warning';
                              else if(!hasTask && !['NEW','LOST','WON'].includes(lead.status)) customClass = 'needs-attention';
                              const isSelected = selectedIds.has(String(lead.id));
                              return (
                                <div key={lead.id} className={`k-card ${customClass}`}
                                  style={{borderLeftColor: customClass ? undefined : dotColor, position:'relative', outline: isSelected ? '2px solid var(--primary)' : undefined, background: isSelected ? 'var(--primary-soft)' : undefined}}
                                  draggable={role !== 'WATCHER' && !selectMode}
                                  onDragStart={role !== 'WATCHER' && !selectMode ? e=>handleDragStart(e, lead.id) : undefined}
                                  onDragEnd={role !== 'WATCHER' && !selectMode ? handleDragEnd : undefined}
                                  onClick={()=> selectMode ? toggleSelect(lead.id) : setSelectedLeadId(lead.id)}>
                                  {selectMode && (
                                    <input type="checkbox" checked={isSelected} readOnly
                                      style={{position:'absolute', top:'8px', right:'8px', width:'16px', height:'16px', cursor:'pointer', zIndex:2}} />
                                  )}
                                  <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:'8px', marginBottom:'8px'}}>
                                    <span className={`source-badge badge-${lead.source}`}>{lead.source.replace('meta_','')}</span>
                                    <div style={{display:'flex', alignItems:'center', gap:'6px', flexShrink:0}}>
                                      {sla==='danger' && <span style={{fontSize:'10px', background:'rgba(255,180,171,0.15)', color:'var(--danger)', padding:'2px 6px', borderRadius:'4px', fontWeight:700, display:'inline-flex', alignItems:'center', gap:'3px'}}><Ico n="alarm" s={10}/> KECHIKDI</span>}
                                      {sla==='warning' && <span style={{fontSize:'10px', background:'rgba(245,158,11,0.15)', color:'var(--warning)', padding:'2px 6px', borderRadius:'4px', fontWeight:700, display:'inline-flex', alignItems:'center', gap:'3px'}}><Ico n="clock" s={10}/> TEZ ORADA</span>}
                                      {lead.createdAt && (
                                        <span style={{fontSize:'10px', color:'var(--text-muted)', display:'inline-flex', alignItems:'center', gap:'3px', opacity:0.75, whiteSpace:'nowrap'}}>
                                          <Ico n="clock" s={10}/>
                                          {(() => {
                                            const d = new Date(lead.createdAt);
                                            const now = new Date();
                                            const diff = Math.floor((now - d) / 60000);
                                            if (diff < 1)   return 'Hozir';
                                            if (diff < 60)  return `${diff}d oldin`;
                                            if (diff < 1440) return `${Math.floor(diff/60)}s oldin`;
                                            if (diff < 10080) return `${Math.floor(diff/1440)}k oldin`;
                                            return d.toLocaleDateString('uz-UZ', {day:'2-digit', month:'2-digit'});
                                          })()}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div style={{fontWeight:600, fontSize:'14px', color:'var(--text-main)', marginBottom:'4px', lineHeight:1.3}}>{lead.name}</div>
                                  <div style={{fontSize:'12px', color:'var(--text-muted)', marginBottom:'8px', display:'flex', alignItems:'center', gap:'6px'}}>
                                    <Ico n="phone" s={11}/> {lead.actualCallAttempts} urinish
                                    <span style={{width:'3px', height:'3px', borderRadius:'50%', background:'var(--text-muted)', display:'inline-block'}}></span>
                                    <Ico n="user" s={11}/> {lead.owner}
                                  </div>
                                  {(lead.taskDescription||lead.deadline) ? (
                                    <div style={{fontSize:'11px', background:'rgba(255,255,255,0.04)', padding:'5px 8px', borderRadius:'5px', border:'1px solid rgba(255,255,255,0.08)', color:'var(--text-secondary)'}}>
                                      {lead.taskDescription ? <span><Ico n="message" s={10}/> {lead.taskDescription.substring(0,32)}...</span> : <span style={{color:'var(--text-muted)'}}><Ico n="clock" s={10}/> Muddat belgilangan</span>}
                                    </div>
                                  ) : (
                                    !['NEW','LOST','WON'].includes(lead.status) && (
                                      <div style={{fontSize:'10px', background:'rgba(255,180,171,0.08)', color:'var(--danger)', padding:'4px 7px', borderRadius:'4px', border:'1px solid rgba(255,180,171,0.25)', fontWeight:700}}>
                                        <Ico n="alert" s={10}/> Vazifa belgilanmagan!
                                      </div>
                                    )
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  </div>
                  {selectMode && selectedIds.size > 0 && (
                    <div style={{position:'absolute', bottom:'16px', left:'50%', transform:'translateX(-50%)', background:'var(--bg-surface)', border:'1px solid var(--border-light)', borderRadius:'10px', padding:'10px 16px', display:'flex', alignItems:'center', gap:'12px', boxShadow:'0 8px 24px rgba(0,0,0,0.3)', zIndex:20}}>
                      <span style={{fontSize:'13px', fontWeight:600, color:'var(--text-main)'}}>
                        ☑ {selectedIds.size} ta lid tanlandi
                      </span>
                      <button className="btn-outline" style={{fontSize:'12px', padding:'6px 12px'}}
                        onClick={()=>{
                          const ids = filteredActiveLeads.map(l=>String(l.id));
                          if (ids.every(id=>selectedIds.has(id))) clearSelection();
                          else setSelectedIds(new Set(ids));
                        }}>
                        {filteredActiveLeads.every(l=>selectedIds.has(String(l.id))) ? 'Barchasini bekor qilish' : 'Hammasini tanlash'}
                      </button>
                      <button className="btn-danger" style={{fontSize:'12px', padding:'6px 12px'}}
                        onClick={bulkDeleteSelected}>
                        🗑 O'chirish ({selectedIds.size})
                      </button>
                    </div>
                  )}

                  {/* Drag paytida o'ng-pastki burchakda paydo bo'ladigan 2ta drop zone */}
                  {draggingLeadId && role !== 'WATCHER' && (() => {
                    const wonCol  = activeColumns.find(c => c.is_won)  || activeColumns.find(c => c.id === 'WON');
                    const lostCol = activeColumns.find(c => c.is_lost) || activeColumns.find(c => c.id === 'LOST');
                    if (!wonCol && !lostCol) return null;
                    const zoneStyle = (color, bg) => ({
                      width:'150px', height:'80px', borderRadius:'12px',
                      border:`2px dashed ${color}`, background: bg,
                      display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
                      fontSize:'13px', fontWeight:700, color, gap:'4px',
                      boxShadow:'0 8px 24px rgba(0,0,0,0.3)', cursor:'copy',
                      transition:'transform 0.15s',
                    });
                    return (
                      <div style={{position:'fixed', right:'24px', bottom:'24px', display:'flex', flexDirection:'column', gap:'10px', zIndex:9999, pointerEvents:'auto'}}>
                        {wonCol && (
                          <div
                            onDragOver={e=>{e.preventDefault(); e.currentTarget.style.transform='scale(1.08)';}}
                            onDragLeave={e=>{e.currentTarget.style.transform='scale(1)';}}
                            onDrop={e=>{ e.currentTarget.style.transform='scale(1)'; handleDrop(e, wonCol.id); }}
                            style={zoneStyle('#22c55e','rgba(34,197,94,0.12)')}>
                            <span style={{fontSize:'26px'}}>🏆</span>
                            <span>Yutildi</span>
                          </div>
                        )}
                        {lostCol && (
                          <div
                            onDragOver={e=>{e.preventDefault(); e.currentTarget.style.transform='scale(1.08)';}}
                            onDragLeave={e=>{e.currentTarget.style.transform='scale(1)';}}
                            onDrop={e=>{ e.currentTarget.style.transform='scale(1)'; handleDrop(e, lostCol.id); }}
                            style={zoneStyle('#ef4444','rgba(239,68,68,0.12)')}>
                            <span style={{fontSize:'26px'}}>❌</span>
                            <span>Muvoffaqiyatsiz</span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {activeTab === 'billing' && role === 'CEO' && <BillingCEO />}

              {activeTab === 'settings' && role === 'CEO' && (
                <div style={{maxWidth:'780px', margin:'0 auto'}}>
                  <div className="settings-tab-bar">
                    <div className={`settings-tab ${settingsActiveTab==='users'?'active':''}`} onClick={()=>setSettingsActiveTab('users')}><Ico n="users" s={14}/> Xodimlar</div>
                    <div className={`settings-tab ${settingsActiveTab==='limits'?'active':''}`} onClick={()=>setSettingsActiveTab('limits')}><Ico n="settings" s={14}/> Sozlamalar</div>
                    <div className={`settings-tab ${settingsActiveTab==='pipelines'?'active':''}`} onClick={()=>setSettingsActiveTab('pipelines')}><Ico n="layers" s={14}/> Varonkalar</div>
                    <div className={`settings-tab ${settingsActiveTab==='cardfields'?'active':''}`} onClick={()=>setSettingsActiveTab('cardfields')}><Ico n="list" s={14}/> Karta Maydonlari</div>
                    <div className={`settings-tab ${settingsActiveTab==='duplicates'?'active':''}`} onClick={()=>setSettingsActiveTab('duplicates')}><Ico n="content_copy" s={14}/> Dublikatlar</div>
                    <div className={`settings-tab ${settingsActiveTab==='lostreasons'?'active':''}`} onClick={()=>setSettingsActiveTab('lostreasons')}><Ico n="cancel" s={14}/> Sabablar</div>
                  </div>
                  <div className="card" style={{minHeight:'400px'}}>
                    {settingsActiveTab==='users' && (
                      <div>
                        <h3 style={{marginBottom:'14px', fontWeight:600}}>Tizim Xodimlari</h3>
                        <UserManagement users={users} setUsers={setUsers} />
                      </div>
                    )}
                    {settingsActiveTab==='limits' && (
                      <div>
                        <h3 style={{marginBottom:'14px', fontWeight:600}}>Global Ko'rsatkichlar</h3>
                        <GlobalLimitsConfig globalCallLimit={globalCallLimit} setGlobalCallLimit={setGlobalCallLimit} />
                      </div>
                    )}
                    {settingsActiveTab==='pipelines' && (
                      <div>
                        <h3 style={{marginBottom:'14px', fontWeight:600}}>Varonkalarni Sozlash</h3>
                        <PipelineEditor pipelines={pipelines} setPipelines={setPipelines} columnsMap={columnsMap} setColumnsMap={setColumnsMap} stageMapRef={stageMapRef} onStagesUpdated={reloadLeadsFromApi} leads={leads} />
                      </div>
                    )}
                    {settingsActiveTab==='cardfields' && (
                      <div>
                        <h3 style={{marginBottom:'6px', fontWeight:600}}>Mijoz Kartasi Maydonlari</h3>
                        <p style={{fontSize:'12px', color:'var(--text-muted)', marginBottom:'14px'}}>Har bir mijoz kartasida ko'rinadigan qo'shimcha ma'lumot maydonlarini sozlang. Misol: Byudjet, Kompaniya, Mahsulot va h.k.</p>
                        <div style={{display:'flex', flexDirection:'column', gap:'7px', marginBottom:'16px'}}>
                          {cardFields.map((cf, idx) => (
                            <div key={cf.id} className="cf-row" style={{display:'flex', gap:'8px', alignItems:'center', padding:'10px', background:'var(--bg-base)', border:'1px solid var(--border-light)', borderRadius:'8px'}}>
                              <span style={{color:'var(--text-muted)', fontSize:'12px', width:'20px'}}>{idx+1}</span>
                              <input className="input-base" style={{marginBottom:0, flex:2}} placeholder="Maydon nomi (masalan: Byudjet)" value={cf.label} onChange={e=>setCardFields(cardFields.map(x=>x.id===cf.id?{...x,label:e.target.value}:x))} />
                              <input className="input-base" style={{marginBottom:0, flex:1}} placeholder="kalit (key)" value={cf.key} onChange={e=>setCardFields(cardFields.map(x=>x.id===cf.id?{...x,key:e.target.value.replace(/\s/g,'_')}:x))} />
                              <select className="input-base" style={{marginBottom:0, width:'90px'}} value={cf.type||'text'} onChange={e=>setCardFields(cardFields.map(x=>x.id===cf.id?{...x,type:e.target.value}:x))}>
                                <option value="text">Matn</option>
                                <option value="number">Raqam</option>
                                <option value="tel">Telefon</option>
                                <option value="email">Email</option>
                                <option value="url">URL</option>
                              </select>
                              <button className="btn-danger" style={{padding:'4px 8px'}} onClick={()=>setCardFields(cardFields.filter(x=>x.id!==cf.id))}>&times;</button>
                            </div>
                          ))}
                          <button className="btn-outline" onClick={()=>setCardFields([...cardFields,{id:'cf_'+Date.now(), label:'', key:'field_'+Date.now(), type:'text', placeholder:''}])}>+ Yangi maydon qo'shish</button>
                        </div>
                        {cardFields.length === 0 && (
                          <div style={{padding:'20px', textAlign:'center', color:'var(--text-muted)', background:'var(--bg-base)', borderRadius:'8px', border:'1px dashed var(--border-light)'}}>
                            Hali hech qanday maxsus maydon qo'shilmagan. Yuqoridagi tugmani bosing.
                          </div>
                        )}
                      </div>
                    )}
                    {settingsActiveTab==='duplicates' && (
                      <DuplicateLeadsPanel />
                    )}
                    {settingsActiveTab==='lostreasons' && (
                      <LostReasonsConfig />
                    )}

                  </div>
                </div>
              )}

            </div>
          </main>

          {smsPrompt && (
            <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.6)',zIndex:3000,display:'flex',alignItems:'center',justifyContent:'center',padding:'20px'}}
              onClick={e=>{if(e.target===e.currentTarget && !smsSending) setSmsPrompt(null);}}>
              <div className="card" style={{width:'440px', maxWidth:'100%'}}>
                <h3 style={{marginBottom:'6px', fontWeight:600}}>SMS yuborish</h3>
                <p style={{fontSize:'12px', color:'var(--text-muted)', marginBottom:'14px'}}>
                  Qabul qiluvchi: <b style={{color:'var(--text-main)'}}>{smsPrompt.phone}</b> — Moizvonki ulangan telefon SIM-kartasi orqali yuboriladi.
                </p>
                <textarea
                  value={smsText}
                  onChange={e=>setSmsText(e.target.value)}
                  placeholder="SMS matni..."
                  maxLength={480}
                  autoFocus
                  disabled={smsSending}
                  style={{width:'100%', minHeight:'96px', resize:'vertical', padding:'10px 12px', borderRadius:'8px', border:'1px solid var(--border-light)', background:'var(--bg-base)', color:'var(--text-main)', fontSize:'13px', fontFamily:'inherit', marginBottom:'6px'}}
                />
                <div style={{fontSize:'11px', color:'var(--text-muted)', textAlign:'right', marginBottom:'14px'}}>{smsText.length}/480</div>
                <div style={{display:'flex', gap:'10px', justifyContent:'flex-end'}}>
                  <button className="btn-outline" disabled={smsSending} onClick={()=>{setSmsPrompt(null); setSmsText('');}}>Bekor qilish</button>
                  <button className="btn-primary" disabled={smsSending || !smsText.trim()} onClick={handleSendSms}>
                    {smsSending ? 'Yuborilmoqda…' : 'Yuborish'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {lostReasonPrompt && (
            <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.6)',zIndex:3000,display:'flex',alignItems:'center',justifyContent:'center',padding:'20px'}}
              onClick={e=>{if(e.target===e.currentTarget) setLostReasonPrompt(null);}}>
              <div className="card" style={{width:'420px', maxWidth:'100%', maxHeight:'80vh', overflowY:'auto'}}>
                <h3 style={{marginBottom:'6px', fontWeight:600}}>Muvaffaqiyatsizlik sababi</h3>
                <p style={{fontSize:'12px', color:'var(--text-muted)', marginBottom:'16px'}}>
                  Lidni "Yo'qotildi" bosqichiga o'tkazish uchun sababni tanlang.
                </p>
                {lostReasons.length === 0 ? (
                  <div style={{padding:'16px', textAlign:'center', color:'var(--text-muted)', background:'var(--bg-base)', borderRadius:'8px', border:'1px dashed var(--border-light)', marginBottom:'16px'}}>
                    Hali sabablar ro'yxati kiritilmagan. CEO Sozlamalar → Sabablar bo'limidan qo'shishi kerak.
                  </div>
                ) : (
                  <div style={{display:'flex', flexDirection:'column', gap:'8px', marginBottom:'16px'}}>
                    {lostReasons.map(r => (
                      <button key={r.id} className="btn-outline" style={{textAlign:'left', padding:'10px 14px'}}
                        onClick={() => {
                          const { leadId, newStatus } = lostReasonPrompt;
                          setLostReasonPrompt(null);
                          handleStatusChange(leadId, newStatus, r.label);
                        }}>
                        {r.label}
                      </button>
                    ))}
                  </div>
                )}
                <button className="btn-outline" style={{width:'100%'}} onClick={()=>setLostReasonPrompt(null)}>Bekor qilish</button>
              </div>
            </div>
          )}
        </div>
      );
    };

    const root = ReactDOM.createRoot(document.getElementById('root'));
    root.render(<App />);
