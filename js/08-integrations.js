/* ============================================================================
 * Capital & Ledger — Smart Inbox, Enable Banking, Cycle Carousel & Ready Queue Flush
 * Module: js/08-integrations.js
 * ============================================================================ */
/* --- [v25-smart-movements-logic] --- */
(()=>{
 const grid=document.getElementById('bank-cards-grid'); if(!grid||!window.supabase)return;
 const api=supabaseClient;
 const syncDialogBody=()=>document.body.classList.toggle('dialog-modal-open',Boolean(document.querySelector('dialog[open]')));
 window.__syncLedgerDialogState=syncDialogBody;
 const paintIcons=root=>{if(typeof refreshIcons==='function')refreshIcons(root);else if(window.lucide&&typeof window.lucide.createIcons==='function')window.lucide.createIcons();};

 const panel=document.createElement('dialog');
 panel.id='smart-movements';
 panel.className='v252-dialog';
 panel.setAttribute('aria-label','Movimientos inteligentes');
 document.body.append(panel);

 const trigger=document.createElement('div');
 trigger.id='v252-smart-trigger';
 trigger.className='apple-card v252-trigger v252-split-block';
 grid.parentElement.before(trigger);

 function el(tag,txt,parent,cls){const x=document.createElement(tag);if(txt)x.textContent=txt;if(cls)x.className=cls;if(parent)parent.append(x);return x;}
 function icon(name,parent,cls='w-4 h-4'){const i=document.createElement('i');i.setAttribute('data-lucide',name);i.className=cls;if(parent)parent.append(i);return i;}

 const head=el('div','',panel,'v252-dialog-head');
 const headBrand=el('div','',head,'v252-dialog-brand');
 const headBadge=el('span','',headBrand,'v252-head-icon');
 icon('sparkles',headBadge,'w-4 h-4');
 const headTitles=el('div','',headBrand,'v252-head-titles');
 el('span','AIRTM SMART INBOX',headTitles,'v252-head-kicker');
 const summary=el('h2','Movimientos inteligentes',headTitles);

 const close=el('button','',head,'v252-close ios-tap');
 close.type='button';
 close.setAttribute('aria-label','Cerrar');
 icon('x',close,'w-4 h-4');
 close.onclick=()=>{panel.close();syncDialogBody();};
 panel.addEventListener('close',syncDialogBody);

 const leftHalf=el('button','',trigger,'v252-half is-inbox ios-tap');
 leftHalf.type='button';
 leftHalf.setAttribute('aria-haspopup','dialog');
 const triggerIcon=el('span','',leftHalf,'v252-symbol');
 icon('bell',triggerIcon,'w-4 h-4');
 const triggerCopy=el('span','',leftHalf,'v252-trigger-copy');
 const leftTitleRow=el('span','',triggerCopy,'v252-half-title-row');
 el('strong','Notificaciones',leftTitleRow);
 const count=el('span','',leftTitleRow,'v252-count');
 const triggerStatus=el('small','Conectar Smart Inbox',triggerCopy);
 const chevronWrap=el('span','',leftHalf,'v252-chevron');
 icon('chevron-right',chevronWrap,'w-4 h-4');

 const rightHalf=el('button','',trigger,'v252-half is-held ios-tap');
 rightHalf.type='button';
 const heldIcon=el('span','',rightHalf,'v252-symbol v252-held-symbol');
 icon('layers',heldIcon,'w-4 h-4');
 const heldCopy=el('span','',rightHalf,'v252-trigger-copy');
 const heldHead=el('span','',heldCopy,'v252-held-head');
 const heldLabel=el('span','Retenido',heldHead,'v252-held-label');
 const heldAmount=el('strong','0,00 €',heldCopy,'v252-held-amount');
 const heldSub=el('small','Sin retenciones',heldCopy,'v252-held-sub');

 let latestTransitCount=0;
 let latestTransitEur=0;
 const openSmartDialog=()=>{if(!panel.open){panel.showModal();syncDialogBody();if(typeof window.__syncModalViewport==='function')requestAnimationFrame(window.__syncModalViewport);}};
 leftHalf.onclick=openSmartDialog;
 rightHalf.onclick=()=>{
  if(typeof openSharedHoldBreakdownModal==='function'){
   openSharedHoldBreakdownModal('all');
   return;
  }
  openSmartDialog();
 };
 panel.addEventListener('click',e=>{if(e.target===panel){panel.close();syncDialogBody();}});

 const updateHeldSummary=()=>{
  const bd=typeof getSharedFixedBreakdown==='function'?getSharedFixedBreakdown():{heldTotal:0,owedTotal:0,net:0};
  const sEur=Number(bd.net||0);
  const cyc=typeof calculatePersonalCycle==='function'?calculatePersonalCycle():null;
  const pendingFijos=(cyc && typeof calculatePendingFixedExpensesSum==='function')?Number(calculatePendingFixedExpensesSum(cyc.activeKey)||0):0;
  const hasS=Math.abs(sEur)>=0.01;
  const sign=sEur>0?'+':'';
  heldAmount.textContent=hasS?`${sign}${fmt(sEur,'EUR')}`:'0,00 €';
  rightHalf.classList.toggle('is-negative',sEur<-0.005);
  rightHalf.classList.toggle('is-positive',sEur>0.005);
  if(hasS){
   heldLabel.textContent=sEur<0?'Retenido':'Por cobrar';
   heldSub.textContent=pendingFijos>0?`Fijos · ${fmt(pendingFijos,'EUR')} · Ver desglose`:'Toca para ver desglose';
  }else if(pendingFijos>0){
   heldLabel.textContent='Retenido · Fijos';
   heldSub.textContent=`Fijos pendientes · ${fmt(pendingFijos,'EUR')}`;
  }else{
   heldLabel.textContent='Retenido';
   heldSub.textContent='Sin retenciones';
  }
 };
 window.__refreshSmartHeldSummary=updateHeldSummary;
 updateHeldSummary();

 const msg=el('div','Conecta tu cuenta privada para consultar movimientos pendientes.',panel,'sm-muted v252-lead-msg');
 const controls=el('div','',panel,'sm-row v252-toolbar');
 const body=el('div','',panel,'v252-entries-list');
 paintIcons(trigger);
 paintIcons(head);

 let busy=false,session=null;
 const fmt=(n,c)=>new Intl.NumberFormat('es-ES',{style:'currency',currency:c}).format(n);
 const us=n=>Number(n).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})+' USDC';
 function error(e){msg.textContent=e?.message||String(e);msg.className='sm-error v252-lead-msg';}
 function button(txt,parent,fn,primary=false,iconName=null){
  const b=el('button','',parent,primary?'sm-primary ios-tap':'ios-tap');
  b.type='button';
  if(iconName)icon(iconName,b,'w-3.5 h-3.5 shrink-0');
  el('span',txt,b);
  b.onclick=async()=>{if(busy)return;busy=true;b.disabled=true;try{await fn();}catch(e){error(e);}finally{busy=false;b.disabled=false;}};
  return b;
 }
 async function rpc(id,action,bank=null,expected=null){
  const {data,error}=await api.rpc('ledger_airtm_resolve',{p_id:id,p_action:action,p_bank:bank,p_expected:expected});
  if(error)throw error;
  return data;
 }

 /* Non-destructive Recommendation Engine (mirrors V17 inflow history + live balances) */
 const BIZUM_EUR_POOL=['Santander','BBVA','Imagin','Sabadell','ING','Openbank','N26'];
 const IBAN_ES_POOL=['Santander','BBVA','Imagin','Sabadell','ING','Openbank','N26'];
 function computeInflowIdleMap(){
  let stored={};
  try{const raw=localStorage.getItem('CAPITAL_LEDGER_BANK_LAST_INFLOW_V1');if(raw)stored=JSON.parse(raw)||{};}catch(_){}
  const latest={...stored};
  const reg=(b,d)=>{if(!b||!d)return;const c=String(d).slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(c))return;if(!latest[b]||c>latest[b])latest[b]=c;};
  const hist=Array.isArray(state?.arqueoHistory)?[...state.arqueoHistory].sort((a,b)=>String(a.timestamp||'').localeCompare(String(b.timestamp||''))):[];
  for(let i=0;i<hist.length;i++){
   const curr=hist[i],prev=i>0?hist[i-1]:null,d=String(curr.timestamp||'').slice(0,10),bo=curr.bancos||{};
   Object.keys(bo).forEach(k=>{
    const cv=Number(bo[k]||0),pv=prev&&prev.bancos?Number(prev.bancos[k]||0):null;
    if(pv!==null&&(cv-pv)>=0.01)reg(k,d);
    else if(pv===null&&cv>0&&!latest[k])reg(k,d);
   });
  }
  if(hist.length>0&&state?.bancos){
   const last=hist[hist.length-1];
   const now=new Date();
   const todayIso=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
   Object.keys(state.bancos).forEach(k=>{
    const lv=Number(state.bancos[k]||0),sv=last.bancos?Number(last.bancos[k]||0):0;
    if((lv-sv)>=0.01)reg(k,todayIso);
   });
  }
  const now=new Date(),todayNoon=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12,0,0);
  const idleDays={};
  Object.keys(latest).forEach(k=>{
   const p=String(latest[k]).slice(0,10).split('-').map(Number);
   if(p.length===3){
    const dt=new Date(p[0],p[1]-1,p[2],12,0,0);
    idleDays[k]=Math.max(0,Math.round((todayNoon-dt)/86400000));
   }
  });
  return idleDays;
 }

 function recommendBankForOp(op,banks,idleMap){
  if(!Array.isArray(banks)||!banks.length)return {bank:'',reason:''};
  const m=String(op.method||'').toLowerCase();
  const getBal=b=>Number((typeof state==='object'&&state?.bancos?.[b])||0);
  const getIdle=b=>typeof idleMap[b]==='number'?idleMap[b]:null;
  const effIdle=b=>{const d=getIdle(b);return d===null?9999:d;};
  const rotIdx=b=>{const r=typeof DAILY_FUNDING_ROTATION!=='undefined'&&Array.isArray(DAILY_FUNDING_ROTATION)?DAILY_FUNDING_ROTATION:[];const idx=r.indexOf(b);return idx===-1?99:idx;};

  let pool=[...banks];
  let methodLabel='';

  if(op.currency==='PEN'){
   if(m.includes('yape')||m.includes('bcp')||m.includes('credito')||m.includes('crédito')){
    pool=banks.filter(b=>b==='BCP'); methodLabel='Yape / BCP';
   }else if(m.includes('interbank')||m.includes('plin')){
    pool=banks.filter(b=>b==='Interbank'); methodLabel='Interbank';
   }else{
    methodLabel='Grupo PEN';
   }
  }else{
   const directRules=[
    ['Sabadell',/sabadell/],['Santander',/santander/],['BBVA',/bbva/],
    ['Imagin',/imagin|caixabank|caixa/],['Openbank',/openbank/],['ING',/\bing\b/],
    ['N26',/n26/],['Monzo',/monzo/],['Wise',/wise/],['Bunq',/bunq/],
    ['Vivid',/vivid/],['Trade',/trade/]
   ];
   let matchedDirect=null;
   for(const [bKey,rx] of directRules){if(banks.includes(bKey)&&rx.test(m)){matchedDirect=bKey;break;}}
   if(matchedDirect){
    pool=[matchedDirect]; methodLabel=matchedDirect;
   }else if(m.includes('bizum')){
    pool=BIZUM_EUR_POOL.filter(b=>banks.includes(b)); methodLabel='Bizum';
   }else if(m.includes('banco de espa')||m.includes('españa')||m.includes('espana')||m.includes('iban')||m.includes('sepa')){
    pool=IBAN_ES_POOL.filter(b=>banks.includes(b)); methodLabel='IBAN ES';
   }else{
    methodLabel='Cuenta EUR';
   }
  }
  if(!pool.length)pool=[...banks];

  const delta=Number(op.bank_delta||0);
  const needed=Math.abs(delta);
  let ranked=[...pool];

  if(delta<0){
   const enough=ranked.filter(b=>getBal(b)+0.005>=needed);
   if(enough.length){
    ranked=enough.sort((a,b)=>(effIdle(b)-effIdle(a))||(getBal(b)-getBal(a))||(rotIdx(a)-rotIdx(b)));
   }else{
    ranked.sort((a,b)=>(getBal(b)-getBal(a))||(effIdle(b)-effIdle(a)));
   }
  }else{
   ranked.sort((a,b)=>(effIdle(b)-effIdle(a))||(getBal(a)-getBal(b))||(rotIdx(a)-rotIdx(b)));
  }

  const chosen=ranked[0]||banks[0];
  const d=getIdle(chosen);
  const idleTxt=d===null?'sin ingresos previos':(d===0?'activo hoy':`${d}d inactivo`);
  const balTxt=fmt(getBal(chosen),op.currency);
  const reason=delta<0?`${methodLabel} · ${idleTxt} · disp. ${balTxt}`:`${methodLabel} · ${idleTxt}`;
  return {bank:chosen,reason};
 }

 function normalizeAirtmOp(op){
  const incoming=Number(op.bank_delta)>0;
  const inTransit=Boolean(op.audit && (op.audit.in_transit===true || op.audit.parked_in_vivid===true));
  return {
   id:String(op.transaction_id||''),
   source:'AirTM',
   account:'AirTM · '+(op.method||'Bóveda'),
   type:incoming?'in':'out',
   amount:Math.abs(Number(op.bank_delta||0)),
   currency:op.currency,
   date:op.received_at,
   description:(op.method||'AirTM')+' · '+(op.usdc_delta>0?'+':'')+us(op.usdc_delta),
   status:'pending',
   _inTransit:inTransit,
   _airtm:op
  };
 }

 function normalizeBankOp(raw){
  if(!raw||typeof raw!=='object')return null;
  const id=String(raw.id||'').trim();
  const amount=Math.abs(Number(raw.amount||0));
  const currency=String(raw.currency||'').toUpperCase();
  if(!id||!(amount>0)||!['EUR','PEN'].includes(currency))return null;
  if(raw.status&&raw.status!=='pending')return null;
  const src=String(raw.source||'Banco').trim();
  const acc=String(raw.account||src||'Cuenta').trim();
  const desc=String(raw.description||'Movimiento bancario').trim();
  if(src==='BCP'&&/tarjeta\s+de\s+cr[eé]dito|tarjeta\s+cr[eé]dito|consumo\s+con\s+tarjeta|compra\s+con\s+tarjeta|gasto\s+de\s+tarjeta/i.test(`${acc} ${desc}`))return null;
  return {
   id:id,
   source:src,
   account:acc,
   type:raw.type==='in'?'in':'out',
   amount:Number(amount.toFixed(2)),
   currency:currency,
   date:raw.date||new Date().toISOString(),
   description:desc,
   status:'pending'
  };
 }

 /* --- Cruce banco + AirTM (solo soles): mismo importe, mismo sentido, máx. 30 min y una única pareja posible --- */
 const splitPairs=new Set();
 function pairInboxItems(list){
  const fits=(a,b)=>a.currency==='PEN'&&b.currency==='PEN'&&a.type===b.type&&Math.round(a.amount*100)===Math.round(b.amount*100)&&Math.abs(new Date(a.date)-new Date(b.date))<=30*60000&&!splitPairs.has(a.id+'|'+b.id);
  const airtm=list.filter(x=>x._airtm),banks=list.filter(x=>!x._airtm&&['BCP','Interbank'].includes(x.source));
  const used=new Set();
  for(const a of airtm){
   const c=banks.filter(b=>fits(a,b));
   if(c.length!==1||airtm.filter(x=>fits(x,c[0])).length!==1)continue;
   a._pair=c[0];used.add(c[0]);
  }
  return list.filter(x=>!used.has(x));
 }

 async function fetchBankSmartInbox(){
  const client=api||window.supabaseClient;
  const {data,error:err}=await client.from('app_config').select('value').eq('key','smart_bank_inbox').maybeSingle();
  if(err)throw err;
  const val=(data&&data.value&&typeof data.value==='object')?data.value:{};
  const items=Array.isArray(val.items)?val.items:[];
  const resolvedIds=Array.isArray(val.resolvedIds)?val.resolvedIds:[];
  return {items,resolvedIds};
 }

 async function resolveBankSmartItem(item,action,chosenBank){
  const client=api||window.supabaseClient;
  const {items,resolvedIds}=await fetchBankSmartInbox();
  const stillPending=items.some(x=>String(x?.id)===String(item.id)&&(!x.status||x.status==='pending'));
  if(!stillPending)return;
  if(action==='apply'){
   if(!chosenBank||!state?.bancos||state.bancos[chosenBank]===undefined)throw Error('Cuenta bancaria inválida');
   if(typeof window.__lockTodayOpeningBaseline==='function')window.__lockTodayOpeningBaseline();
   const delta=item.type==='in'?Number(item.amount):-Number(item.amount);
   const currentBal=Number(state.bancos[chosenBank]||0);
   state.bancos[chosenBank]=Number((currentBal+delta).toFixed(2));
   if(delta>0){
    try{
     const now=new Date();
     const todayIso=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
     const raw=localStorage.getItem('CAPITAL_LEDGER_BANK_LAST_INFLOW_V1');
     const map=raw?(JSON.parse(raw)||{}):{};
     if(!map[chosenBank]||todayIso>map[chosenBank])map[chosenBank]=todayIso;
     localStorage.setItem('CAPITAL_LEDGER_BANK_LAST_INFLOW_V1',JSON.stringify(map));
    }catch(_){}
   }
   await window.saveGlobalConfigToCloud();
   if(typeof window.renderAirtmModule==='function')window.renderAirtmModule();
   if(typeof window.renderLiquidityAdvisor==='function')window.renderLiquidityAdvisor();
  }
  const nextItems=items.filter(x=>String(x?.id)!==String(item.id));
  const nextResolved=Array.from(new Set([...resolvedIds.map(String),String(item.id)])).slice(-1000);
  const {error:upErr}=await client.from('app_config').upsert({
   key:'smart_bank_inbox',
   value:{items:nextItems,resolvedIds:nextResolved}
  });
  if(upErr)throw upErr;
 }

 function login(){
  triggerStatus.textContent='Conectar cuenta privada';
  count.textContent='';
  trigger.classList.remove('has-pending');
  controls.replaceChildren();
  body.replaceChildren();
  summary.textContent='Movimientos inteligentes';
  msg.textContent='Inicia sesión con tu cuenta privada de Supabase para sincronizar correos de AirTM, ING, Interbank y BCP.';
  msg.className='sm-muted v252-lead-msg';
  const loginBox=el('div','',body,'v252-login-card');
  const email=el('input','',loginBox);
  email.type='email';email.placeholder='Correo de acceso';email.autocomplete='username';
  const pw=el('input','',loginBox);
  pw.type='password';pw.placeholder='Contraseña';pw.autocomplete='current-password';
  button('Conectar Smart Inbox',loginBox,async()=>{
   const {data,error}=await api.auth.signInWithPassword({email:email.value,password:pw.value});
   pw.value='';if(error)throw error;session=data.session;await refresh();
  },true,'lock');
  paintIcons(panel);
 }

 async function refresh(){
  if(!session){login();return;}
  let [airtmRes,bankInbox]=await Promise.all([
   api.from('ledger_airtm_inbox').select('transaction_id,received_at,method,currency,bank_delta,usdc_delta,audit').eq('status','pending').order('received_at',{ascending:true}).limit(100),
   fetchBankSmartInbox().catch(e=>{console.warn('smart_bank_inbox:',e);return {items:[],resolvedIds:[]};})
  ]);
  if(airtmRes.error)throw airtmRes.error;

  // Auto-account 100% certain matches (EUR Enable Banking or PEN email pairs) BEFORE showing pending cards
  if((airtmRes.data||[]).length>0 && typeof window.reconcileAirtmWithBanks==='function' && !refresh._reconciling){
   refresh._reconciling=true;
   try{
    const recon=await window.reconcileAirtmWithBanks(true);
    if(Array.isArray(recon?.reconciled?.applied) && recon.reconciled.applied.length>0){
     [airtmRes,bankInbox]=await Promise.all([
      api.from('ledger_airtm_inbox').select('transaction_id,received_at,method,currency,bank_delta,usdc_delta,audit').eq('status','pending').order('received_at',{ascending:true}).limit(100),
      fetchBankSmartInbox().catch(e=>{console.warn('smart_bank_inbox:',e);return {items:[],resolvedIds:[]};})
     ]);
     if(airtmRes.error)throw airtmRes.error;
    }
   }finally{
    refresh._reconciling=false;
   }
  }

  const unified=[
   ...(airtmRes.data||[]).map(normalizeAirtmOp),
   ...(bankInbox.items||[]).map(normalizeBankOp).filter(Boolean)
  ].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
  const GRACE_MS=5*60*1000;
  const nowMs=Date.now();
  const visibleEntries=pairInboxItems(unified).filter(item=>{
   // Give standalone BCP/Interbank emails at least 5 minutes for the matching AirTM email to arrive & auto-reconcile
   if(!item._airtm && !item._pair && ['BCP','Interbank'].includes(item.source)){
    const t=new Date(item.date).getTime();
    if(Number.isFinite(t) && (nowMs-t)>=0 && (nowMs-t)<GRACE_MS) return false;
   }
   return true;
  });

  const newEntries=visibleEntries.filter(x=>!x._inTransit);
  const transitEntries=visibleEntries.filter(x=>Boolean(x._inTransit));
  const transitTotalEur=Number(transitEntries.reduce((s,x)=>s+Number(x._airtm?.audit?.transit_delta ?? x._airtm?.audit?.parked_delta ?? x._airtm?.bank_delta ?? 0),0).toFixed(2));
  if(typeof state==='object' && state){
   state.inTransitEur=transitTotalEur;
   if(typeof updateLiveCapitalBanner==='function')try{updateLiveCapitalBanner();}catch(_){}
  }

  const newCount=newEntries.length;
  const transitCount=transitEntries.length;
  latestTransitCount=transitCount;
  latestTransitEur=transitTotalEur;
  const totalPending=newCount+transitCount;
  const prev=count.textContent;
  count.textContent=totalPending?String(totalPending)+(totalPending>=100?'+':''):'';
  if(newCount && transitCount){
   triggerStatus.textContent=`${newCount} nueva(s) · ${transitTotalEur>=0?'+':''}${fmt(transitTotalEur,'EUR')} por ubicar`;
  }else if(newCount){
   triggerStatus.textContent=`${newCount} ${newCount===1?'nueva por revisar':'nuevas por revisar'}`;
  }else if(transitCount){
   triggerStatus.textContent=`${transitTotalEur>=0?'+':''}${fmt(transitTotalEur,'EUR')} pendiente de ubicar`;
  }else{
   triggerStatus.textContent='Al día · sin pendientes';
  }
  updateHeldSummary();
  trigger.classList.toggle('has-pending',!!totalPending);
  if(count.textContent&&prev!==count.textContent){trigger.classList.remove('v252-arrival');void trigger.offsetWidth;trigger.classList.add('v252-arrival');}
  summary.textContent=totalPending?`Movimientos · ${newCount} nueva(s) / ${transitCount} tránsito`:'Movimientos inteligentes';
  msg.textContent=totalPending
   ?'Notificaciones nuevas por revisar y movimientos en tránsito (ya aplicados en Airtm, esperando reflejo en banco).'
   :'Bandeja al día. Sin notificaciones nuevas ni movimientos en tránsito.';
  msg.className='sm-muted v252-lead-msg';
  body.replaceChildren();
  controls.replaceChildren();

  button('Actualizar',controls,refresh,false,'refresh-cw');
  const settings=el('details','',controls,'v252-settings');
  const sumEl=el('summary','',settings);
  icon('user-check',sumEl,'w-3.5 h-3.5');
  el('span','Cuenta',sumEl);
  button('Cerrar sesión',settings,async()=>{if(typeof window.clearLocalLedgerCaches==='function')window.clearLocalLedgerCaches();await api.auth.signOut();location.reload();},false,'log-out');

  const idleMap=computeInflowIdleMap();

  const renderSectionHead=(titleText,pillText,accentCls='')=>{
   const sec=el('div','',body,'flex items-center justify-between gap-2 pt-3 pb-1 border-t border-black/5 dark:border-white/10 first:border-t-0 first:pt-1');
   el('span',titleText,sec,'text-[11px] font-bold uppercase tracking-wider text-apple-gray-500 dark:text-apple-gray-400');
   el('span',pillText,sec,`text-[10px] font-bold font-mono px-2 py-0.5 rounded-full ${accentCls}`);
  };

  renderSectionHead('Notificaciones nuevas',String(newCount),newCount?'bg-apple-blue/15 text-apple-blue':'bg-black/5 dark:bg-white/10 text-apple-gray-400');
  if(!newCount){
   el('div','No hay notificaciones nuevas por revisar.',body,'text-xs text-apple-gray-400 py-2.5 px-1');
  }

  const orderedEntries=[...newEntries,'__TRANSIT_DIVIDER__',...transitEntries];
  for(const item of orderedEntries){
   if(item==='__TRANSIT_DIVIDER__'){
    const tLabel=transitCount?`${transitCount} · ${transitTotalEur>=0?'+':''}${fmt(transitTotalEur,'EUR')}`:'0';
    renderSectionHead('Pendientes de efectuar (En tránsito)',tLabel,transitCount?'bg-apple-orange/15 text-apple-orange':'bg-black/5 dark:bg-white/10 text-apple-gray-400');
    if(!transitCount){
     el('div','Ningún movimiento en tránsito. Todo reflejado en bancos.',body,'text-xs text-apple-gray-400 py-2.5 px-1');
    }
    continue;
   }
   if(item._pair){
    const op=item._airtm,mate=item._pair,bank=mate.source;
    const incoming=Number(op.bank_delta)>0;
    const card=el('div','',body,'sm-entry');
    card.classList.toggle('sm-incoming',incoming);
    const topBar=el('div','',card,'v252-entry-top');
    const badge=el('span','',topBar,'v252-op-pill '+(incoming?'is-in':'is-out'));
    icon('link',badge,'w-3.5 h-3.5');
    el('span',`${bank} + AirTM · Coinciden`,badge);
    el('strong',(incoming?'+':'')+fmt(op.bank_delta,op.currency),card,'v252-op-amount');
    el('div',`${mate.description} · ${new Date(mate.date).toLocaleString('es-ES',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}`,card,'sm-muted v252-op-meta');
    const preview=el('div','Consultando previsualización de saldos…',card,'sm-preview');
    let expected=null;
    const actions=el('div','',card,'v252-entry-actions');
    const apply=button('Confirmar las dos',actions,async()=>{
     if(!expected)return;
     if(!window.confirm('¿Confirmas que los saldos aún no incluyen este movimiento?'))return;
     if(typeof window.__lockTodayOpeningBaseline==='function')window.__lockTodayOpeningBaseline();
     await rpc(op.transaction_id,'apply',bank,expected);
     await resolveBankSmartItem(mate,'ignore',null);
     try{await window.syncAllFromCloud(true);}catch(e){console.warn(e);}
     await refresh();
    },true,'check');
    apply.disabled=true;
    button('No son el mismo',actions,async()=>{splitPairs.add(item.id+'|'+mate.id);await refresh();},false,'x-circle').classList.add('v252-discard');
    rpc(op.transaction_id,'preview',bank).then(p=>{
     expected=p.before;
     preview.textContent=bank+': '+fmt(p.before.bank,op.currency)+' → '+fmt(p.after.bank,op.currency)+'\nAirtm: '+us(p.before.airtm_usdc)+' → '+us(p.after.airtm_usdc);
     apply.disabled=false;
    }).catch(e=>{preview.textContent='No se pudo consultar el saldo. '+(e.message||'');});
    continue;
   }
   if(item._airtm && item._inTransit){
    const op=item._airtm;
    const incoming=Number(op.bank_delta)>0;
    const card=el('div','',body,'sm-entry');
    card.classList.toggle('sm-incoming',incoming);

    const topBar=el('div','',card,'v252-entry-top');
    const badge=el('span','',topBar,'v252-op-pill '+(incoming?'is-in':'is-out'));
    icon('clock',badge,'w-3.5 h-3.5');
    el('span','En tránsito · Esperando banco',badge);
    el('span','ID '+String(op.transaction_id||'').slice(-8),topBar,'v252-tx-id');

    el('strong',(incoming?'+':'')+fmt(op.bank_delta,op.currency),card,'v252-op-amount');
    el('div',op.method+' · '+new Date(op.received_at).toLocaleString('es-ES',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})+' · Airtm ya actualizado ('+(op.usdc_delta>0?'+':'')+us(op.usdc_delta)+')',card,'sm-muted v252-op-meta');

    const flow=el('div','',card,'v252-flow');
    el('span','Airtm aplicado',flow,'v252-flow-side');
    const arrowWrap=el('span','',flow,'v252-flow-arrow');
    icon('arrow-right',arrowWrap,'w-3.5 h-3.5');
    el('span','Esperando Enable Banking',flow,'v252-flow-side');

    const footerActions=el('div','',card,'v252-entry-actions');
    const checkNow=button('Comprobar banco ahora',footerActions,async()=>{
     if(typeof window.reconcileAirtmWithBanks==='function')await window.reconcileAirtmWithBanks(false);
     await refresh();
    },true,'refresh-cw');
    const markDone=button('Ya reflejado / cerrar',footerActions,async()=>{
     if(!window.confirm('¿Marcar como ya reflejado en tu banco? No volverá a tocar Airtm ni saldos.'))return;
     await rpc(op.transaction_id,'ignore');
     try{await window.syncAllFromCloud(false);}catch(_){}
     await refresh();
    },false,'check-circle-2');
    markDone.classList.add('v252-discard');
    void checkNow;
    continue;
   }
   if(item._airtm){
    const op=item._airtm;
    const incoming=Number(op.bank_delta)>0;
    const card=el('div','',body,'sm-entry');
    card.classList.toggle('sm-incoming',incoming);

    const topBar=el('div','',card,'v252-entry-top');
    const badge=el('span','',topBar,'v252-op-pill '+(incoming?'is-in':'is-out'));
    icon(incoming?'arrow-down-left':'arrow-up-right',badge,'w-3.5 h-3.5');
    el('span',incoming?'AirTM · Retiro completado':'AirTM · Fondos agregados',badge);
    el('span','ID '+String(op.transaction_id||'').slice(-8),topBar,'v252-tx-id');

    el('strong',(incoming?'+':'')+fmt(op.bank_delta,op.currency),card,'v252-op-amount');
    el('div',op.method+' · '+new Date(op.received_at).toLocaleString('es-ES',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})+' · '+(op.usdc_delta>0?'+':'')+us(op.usdc_delta),card,'sm-muted v252-op-meta');

    const flow=el('div','',card,'v252-flow');
    el('span','Airtm '+(op.usdc_delta>0?'+':'')+us(op.usdc_delta),flow,'v252-flow-side');
    const arrowWrap=el('span','',flow,'v252-flow-arrow');
    icon(incoming?'arrow-right':'arrow-left',arrowWrap,'w-3.5 h-3.5');
    const flowBankSpan=el('span',(incoming?'+':'')+fmt(op.bank_delta,op.currency)+' · Banco',flow,'v252-flow-side');

    const banks=op.currency==='EUR'?EURO_BANK_KEYS:PEN_BANK_KEYS;
    const rec=recommendBankForOp(op,banks,idleMap);

    const assignHead=el('div','',card,'v252-assign-head');
    el('span','Bóveda bancaria',assignHead,'v252-assign-title');
    const recBadge=el('span','',assignHead,'v252-rec-badge');
    icon('sparkles',recBadge,'w-3 h-3');
    const recText=el('span',rec.bank?`Recomendado · ${rec.reason}`:'Selecciona banco',recBadge);

    const row=el('div','',card,'sm-row v252-select-row');
    const select=el('select','',row);
    select.setAttribute('aria-label','Cuenta bancaria');
    const emptyOpt=el('option','Seleccionar banco…',select);
    emptyOpt.value='';
    for(const bank of banks){
     const opt=el('option',bank===rec.bank?`${bank} · Recomendado`:bank,select);
     opt.value=bank;
    }
    if(rec.bank)select.value=rec.bank;

    const preview=el('div','',card,'sm-preview');
    let expected=null,chosen=null,seq=0;

    const apply=button('Confirmar movimiento',card,async()=>{
     if(!expected||chosen!==select.value)return;
     if(!window.confirm('¿Confirmas que ninguno de los dos saldos incluye ya este movimiento?'))return;
     if(typeof window.__lockTodayOpeningBaseline==='function')window.__lockTodayOpeningBaseline();
     await rpc(op.transaction_id,'apply',chosen,expected);
     try{await window.syncAllFromCloud(true);}catch(e){console.warn(e);}
     await refresh();
    },true,'check');
    apply.disabled=true;

    async function showPreview(){
     const token=++seq;
     expected=null;chosen=null;apply.disabled=true;preview.textContent='';
     const bank=select.value;
     flowBankSpan.textContent=(incoming?'+':'')+fmt(op.bank_delta,op.currency)+' · '+(bank||'Banco');
     if(rec.bank&&bank===rec.bank){
      recBadge.classList.remove('is-manual');
      recText.textContent=`Recomendado · ${rec.reason}`;
     }else if(bank){
      recBadge.classList.add('is-manual');
      recText.textContent=`Selección manual · ${bank}`;
     }else{
      recBadge.classList.add('is-manual');
      recText.textContent='Selecciona una cuenta';
     }
     if(!bank)return;
     preview.textContent='Consultando previsualización de saldos…';
     try{
      const p=await rpc(op.transaction_id,'preview',bank);
      if(select.value!==bank||token!==seq)return;
      expected=p.before;chosen=bank;
      const bankLine=p.bank_synced_by_enable_banking
        ? (bank+': '+fmt(p.before.bank,op.currency)+' (sincronizado vía banco · sin duplicar)')
        : (bank+': '+fmt(p.before.bank,op.currency)+' → '+fmt(p.after.bank,op.currency));
      preview.textContent=bankLine+'\nAirtm: '+us(p.before.airtm_usdc)+' → '+us(p.after.airtm_usdc)+'\nEquivalente: '+fmt(p.before.airtm_eur,'EUR')+' → '+fmt(p.after.airtm_eur,'EUR')+' (tipo guardado)';
      apply.disabled=false;
     }catch(e){
      if(token===seq){preview.textContent='No se pudo consultar el saldo. '+(e.message||'');}
     }
    }

    select.onchange=showPreview;
    const retry=button('Refrescar cálculo',row,showPreview,false,'rotate-cw');
    retry.classList.add('v252-retry');

    const footerActions=el('div','',card,'v252-entry-actions');
    footerActions.append(apply);
    const discard=button('Ya contabilizado / descartar',footerActions,async()=>{
     if(!window.confirm('¿Descartar sin modificar saldos?'))return;
     await rpc(op.transaction_id,'ignore');
     await refresh();
    },false,'x-circle');
    discard.classList.add('v252-discard');

    if(select.value)showPreview();
    continue;
   }

   /* --- Direct Bank Smart Movement Card (ING / Interbank / BCP) --- */
   const incoming=item.type==='in';
   const signedDelta=incoming?Number(item.amount):-Number(item.amount);
   const card=el('div','',body,'sm-entry');
   card.classList.toggle('sm-incoming',incoming);

   const topBar=el('div','',card,'v252-entry-top');
   const badge=el('span','',topBar,'v252-op-pill '+(incoming?'is-in':'is-out'));
   icon(incoming?'arrow-down-left':'arrow-up-right',badge,'w-3.5 h-3.5');
   el('span',`${item.source} · ${incoming?'Ingreso':'Salida'}`,badge);
   el('span','OP '+String(item.id).slice(-10),topBar,'v252-tx-id');

   el('strong',(incoming?'+':'')+fmt(signedDelta,item.currency),card,'v252-op-amount');
   const dtObj=new Date(item.date);
   const dtTxt=isNaN(dtObj.getTime())?String(item.date):dtObj.toLocaleString('es-ES',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
   el('div',`${item.account} · ${dtTxt}`,card,'sm-muted v252-op-meta');

   const flow=el('div','',card,'v252-flow');
   el('span',item.description,flow,'v252-flow-side');

   const banks=item.currency==='EUR'?EURO_BANK_KEYS:PEN_BANK_KEYS;
   const directBank=banks.includes(item.source)?item.source:recommendBankForOp({method:item.source+' '+item.account,currency:item.currency,bank_delta:signedDelta},banks,idleMap).bank;

   const assignHead=el('div','',card,'v252-assign-head');
   el('span','Bóveda bancaria',assignHead,'v252-assign-title');
   const recBadge=el('span','',assignHead,'v252-rec-badge');
   icon('building-2',recBadge,'w-3 h-3');
   const recText=el('span',directBank?`Detectado · ${item.account}`:'Selecciona banco',recBadge);

   const row=el('div','',card,'sm-row v252-select-row');
   const select=el('select','',row);
   select.setAttribute('aria-label','Cuenta bancaria');
   const emptyOpt=el('option','Seleccionar banco…',select);
   emptyOpt.value='';
   for(const bank of banks){
    const opt=el('option',bank===directBank?`${bank} · Detectado`:bank,select);
    opt.value=bank;
   }
   if(directBank)select.value=directBank;

   const preview=el('div','',card,'sm-preview');
   let chosenBank=null;

   const apply=button('Confirmar movimiento',card,async()=>{
    if(!chosenBank||chosenBank!==select.value)return;
    if(!window.confirm(`¿Confirmas aplicar ${(incoming?'+':'')+fmt(signedDelta,item.currency)} al saldo de ${chosenBank}?`))return;
    await resolveBankSmartItem(item,'apply',chosenBank);
    await refresh();
   },true,'check');
   apply.disabled=true;

   function updateBankPreview(){
    chosenBank=null;apply.disabled=true;preview.textContent='';
    const bank=select.value;
    if(directBank&&bank===directBank){
     recBadge.classList.remove('is-manual');
     recText.textContent=`Detectado · ${item.account}`;
    }else if(bank){
     recBadge.classList.add('is-manual');
     recText.textContent=`Selección manual · ${bank}`;
    }else{
     recBadge.classList.add('is-manual');
     recText.textContent='Selecciona una cuenta';
    }
    if(!bank)return;
    const beforeBal=Number(state?.bancos?.[bank]||0);
    const afterBal=Number((beforeBal+signedDelta).toFixed(2));
    chosenBank=bank;
    preview.textContent=`${bank}: ${fmt(beforeBal,item.currency)} → ${fmt(afterBal,item.currency)}`;
    apply.disabled=false;
   }

   select.onchange=updateBankPreview;
   const retry=button('Refrescar cálculo',row,updateBankPreview,false,'rotate-cw');
   retry.classList.add('v252-retry');

   const footerActions=el('div','',card,'v252-entry-actions');
   footerActions.append(apply);
   const discard=button('Ya contabilizado / descartar',footerActions,async()=>{
    if(!window.confirm('¿Descartar sin modificar saldos?'))return;
    await resolveBankSmartItem(item,'ignore',null);
    await refresh();
   },false,'x-circle');
   discard.classList.add('v252-discard');

   if(select.value)updateBankPreview();
  }
  paintIcons(panel);
  paintIcons(trigger);
 }

 const bootSmartInbox = () => {
  if (!window.__ledgerAuthUnlocked) return;
  api.auth.getSession().then(async r=>{session=r.data.session;await refresh();}).catch(error);
 };
 if (window.__ledgerAuthUnlocked) bootSmartInbox();
 else window.addEventListener('ledger-auth-unlocked', bootSmartInbox, { once: true });
 trigger.addEventListener('click',()=>{if(!busy&&session&&window.__ledgerAuthUnlocked)refresh().catch(error);});
 setInterval(()=>{if(window.__ledgerAuthUnlocked&&session&&!busy&&!panel.open&&!document.hidden)refresh().catch(error);},60000);
})();


/* --- [v252-cycle-dialog-setup] --- */
(()=>{const card=document.getElementById('liquidity-compact-card'),host=document.getElementById('liquidity-advisor-content');if(!card||!host)return;const sync=()=>window.__syncLedgerDialogState&&window.__syncLedgerDialogState();const d=document.createElement('dialog');d.id='v252-cycle-dialog';d.className='v252-dialog';d.setAttribute('aria-label','Liquidez y recomendaciones');const h=document.createElement('div');h.className='v252-dialog-head';const title=document.createElement('h2');title.textContent='Liquidez y recomendaciones';const close=document.createElement('button');close.type='button';close.className='v252-close ios-tap';close.innerHTML='<i data-lucide="x" class="w-4 h-4"></i>';close.setAttribute('aria-label','Cerrar');close.onclick=()=>{d.close();sync();};d.addEventListener('close',sync);h.append(title,close);d.append(h,host);document.body.append(d);if(typeof refreshIcons==='function')refreshIcons(h);const b=document.createElement('button');b.type='button';b.id='v252-cycle-summary';b.setAttribute('aria-haspopup','dialog');b.textContent='Ver ciclo bancario';card.append(b);b.onclick=()=>{renderLiquidityAdvisor();d.showModal();sync();if(typeof refreshIcons==='function')refreshIcons(d);if(typeof window.__syncModalViewport==='function')requestAnimationFrame(window.__syncModalViewport);};d.addEventListener('click',e=>{if(e.target===d){d.close();sync();}});renderLiquidityAdvisor();})();


/* --- [enable-banking-integration-v2-inline] --- */
(function initEnableBankingInline() {
  const BANK_API_URL = `${SUPABASE_URL}/functions/v1/bank-api`;
  const EB_BANK_MAP = {
    N26: { label: 'N26', aspsp: 'N26', country: 'ES' },
    Openbank: { label: 'Openbank', aspsp: 'Openbank', country: 'ES' },
    BBVA: { label: 'BBVA', aspsp: 'BBVA', country: 'ES' },
    Imagin: { label: 'imagin', aspsp: 'imagin', country: 'ES' },
    Santander: { label: 'Banco Santander', aspsp: 'Banco Santander', country: 'ES' },
    Bunq: { label: 'bunq', aspsp: 'bunq', country: 'ES' },
    Trade: { label: 'Trade Republic', aspsp: 'Trade Republic', country: 'ES' },
    Wise: { label: 'Wise', aspsp: 'Wise', country: 'ES' },
    ING: { label: 'ING', aspsp: 'ING', country: 'ES' },
    Sabadell: { label: 'Banco de Sabadell', aspsp: 'Banco de Sabadell', country: 'ES' },
    Monzo: { label: 'Monzo', aspsp: 'Monzo', country: 'ES' }
  };

  const ebState = { sessions: [], accounts: [], loaded: false, syncing: false };

  function isSupportedBank(key) {
    return Object.prototype.hasOwnProperty.call(EB_BANK_MAP, key);
  }

  function getBankSession(key) {
    return (ebState.sessions || []).find((s) => s.ledger_bank_key === key && s.status !== 'REPLACED') || null;
  }

  function isBankConnected(key) {
    const sess = getBankSession(key);
    return !!(sess && sess.status === 'AUTHORIZED');
  }

  function formatShortDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
  }

  function formatSyncTimestamp(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const hhmm = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const now = new Date();
    const sameDay = (a, b) =>
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();
    if (sameDay(d, now)) return `hoy ${hhmm}`;
    const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    if (sameDay(d, yest)) return `ayer ${hhmm}`;
    const dayStr = d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
    return `${dayStr} ${hhmm}`;
  }

  function updateBanksLastSyncBadge() {
    const badge = document.getElementById('banks-last-sync-badge');
    const dot = document.getElementById('banks-last-sync-dot');
    const mob = document.getElementById('banks-last-sync-mobile');
    const desk = document.getElementById('banks-last-sync-desktop');
    if (!badge || !mob || !desk) return;

    const sessions = Array.isArray(ebState.sessions) ? ebState.sessions : [];
    const active = sessions.filter((s) => s.status === 'AUTHORIZED');
    const expired = sessions.filter((s) => s.status === 'EXPIRED');
    const syncedDates = active
      .map((s) => ({ key: s.ledger_bank_key, iso: s.last_synced_at, ms: s.last_synced_at ? new Date(s.last_synced_at).getTime() : NaN }))
      .filter((x) => Number.isFinite(x.ms))
      .sort((a, b) => b.ms - a.ms);

    if (active.length === 0) {
      if (dot) dot.className = 'w-1.5 h-1.5 rounded-full bg-apple-gray-400/60 shrink-0';
      mob.textContent = 'Toca para editar';
      desk.textContent = 'Toca cualquier cuenta para editar su saldo';
      badge.title = 'Sin bancos conectados con sincronización automática';
      return;
    }

    if (syncedDates.length === 0) {
      if (dot) dot.className = 'w-1.5 h-1.5 rounded-full bg-apple-orange shrink-0';
      mob.textContent = `${active.length} bancos · sin sync`;
      desk.textContent = `${active.length} bancos conectados · pendiente de sync`;
      badge.title = 'Aún no se ha registrado sincronización de saldos';
      return;
    }

    const latest = syncedDates[0];
    const oldest = syncedDates[syncedDates.length - 1];
    const latestLabel = formatSyncTimestamp(latest.iso);
    const oldestLabel = formatSyncTimestamp(oldest.iso);
    const hasWarn = expired.length > 0 || active.some((s) => !!s.last_error);

    if (dot) {
      dot.className = `w-1.5 h-1.5 rounded-full shrink-0 ${hasWarn ? 'bg-apple-orange' : 'bg-apple-green'}`;
    }

    mob.textContent = `Sync ${latestLabel}`;
    desk.textContent = `Bancos actualizados · ${latestLabel} (${syncedDates.length}/${active.length})`;

    const parts = [`Última sincronización: ${latestLabel} (${syncedDates.length}/${active.length} bancos)`];
    if (Math.abs(latest.ms - oldest.ms) > 15 * 60 * 1000) {
      parts.push(`Lote completo anterior: ${oldestLabel}`);
    }
    if (expired.length > 0) {
      parts.push(`Caducados: ${expired.map((s) => s.ledger_bank_key).filter(Boolean).join(', ')}`);
    }
    badge.title = parts.join(' · ');
  }

  async function callBankApi(payload) {
    if (!supabaseClient) throw new Error('Supabase no está disponible.');
    const { data: sessData } = await supabaseClient.auth.getSession();
    const token = sessData?.session?.access_token;
    if (!token) throw new Error('Inicia sesión primero.');

    const res = await fetch(BANK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'apikey': SUPABASE_KEY
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || `Error HTTP ${res.status}`);
    return data;
  }

  // Paint green/red ring on supported bank icons in #bank-cards-grid & #bank-editor-logo
  function applyEnableBankingRings() {
    document.querySelectorAll('#bank-cards-grid .vault-bank-card').forEach((card) => {
      const bankKey = card.dataset.bank;
      const logo = card.querySelector('.bank-mini-logo');
      if (!logo) return;
      logo.classList.remove('eb-ring-connected', 'eb-ring-disconnected');
      if (!isSupportedBank(bankKey)) return;
      logo.classList.add(isBankConnected(bankKey) ? 'eb-ring-connected' : 'eb-ring-disconnected');
    });

    const editorModal = document.getElementById('modal-quick-balance');
    if (editorModal && !editorModal.classList.contains('hidden')) {
      const selected = state?.quickBalanceBank;
      const editorLogo = document.querySelector('#bank-editor-logo .bank-mini-logo');
      if (editorLogo) {
        editorLogo.classList.remove('eb-ring-connected', 'eb-ring-disconnected');
        if (isSupportedBank(selected)) {
          editorLogo.classList.add(isBankConnected(selected) ? 'eb-ring-connected' : 'eb-ring-disconnected');
        }
      }
    }
  }

  function renderBankEditorEbBar(bankKey) {
    const bar = document.getElementById('bank-editor-eb-bar');
    if (!bar) return;

    if (!isSupportedBank(bankKey)) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }

    bar.classList.remove('hidden');
    const sess = getBankSession(bankKey);
    const connected = !!(sess && sess.status === 'AUTHORIZED');
    const expired = !!(sess && sess.status === 'EXPIRED');
    const bankAccounts = sess
      ? (ebState.accounts || []).filter((a) => a.session_id === sess.session_id)
      : [];

    if (!connected) {
      bar.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2 h-2 rounded-full bg-apple-red shrink-0"></span>
            <span class="text-[11px] font-medium text-apple-gray-500 dark:text-apple-gray-400 truncate">
              ${expired ? 'Conexión caducada' : 'Sin sincronización automática'}
            </span>
          </div>
          <button type="button" data-eb-auth class="ios-tap shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-apple-gray-700 dark:text-apple-gray-200 bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 transition">
            <i data-lucide="link-2" class="w-3 h-3"></i>
            <span>${expired ? 'Reconectar' : 'Conectar'}</span>
          </button>
        </div>
      `;
      bar.querySelector('[data-eb-auth]')?.addEventListener('click', () => window.startEnableBankingAuth(bankKey));
    } else {
      const subAccountsHtml = bankAccounts.length > 1
        ? `
          <details class="mt-2 pt-2 border-t border-black/5 dark:border-white/10">
            <summary class="text-[10px] font-semibold text-apple-gray-400 cursor-pointer select-none">
              ${bankAccounts.length} sub-cuentas vinculadas
            </summary>
            <div class="mt-1.5 space-y-1.5">
              ${bankAccounts.map((a, idx) => `
                <label class="flex items-center justify-between gap-2 text-[11px] text-apple-gray-600 dark:text-apple-gray-300 cursor-pointer">
                  <span class="flex items-center gap-1.5 min-w-0">
                    <input type="checkbox" data-eb-sub-idx="${idx}" ${a.include_in_balance ? 'checked' : ''} class="rounded border-apple-gray-300 text-apple-blue focus:ring-apple-blue">
                    <span class="truncate">${escapeHTML(a.account_name || a.iban || a.account_uid.slice(0, 8))}</span>
                  </span>
                  <span class="font-mono text-[10px] font-bold shrink-0">${a.last_balance !== null && a.last_balance !== undefined ? formatEUR(a.last_balance) : '—'}</span>
                </label>
              `).join('')}
            </div>
          </details>
        `
        : '';

      const syncSuffix = sess.last_synced_at ? ` · Sync ${formatSyncTimestamp(sess.last_synced_at)}` : '';
      bar.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2 h-2 rounded-full bg-apple-green shrink-0"></span>
            <span class="text-[11px] font-medium text-apple-gray-600 dark:text-apple-gray-300 truncate">
              Conectado${syncSuffix}${sess.valid_until ? ' · vto ' + formatShortDate(sess.valid_until) : ''}
            </span>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" data-eb-sync class="ios-tap inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-apple-green bg-apple-green/12 hover:bg-apple-green/20 transition" title="Actualizar saldo desde el banco">
              <i data-lucide="refresh-cw" id="eb-inline-sync-icon" class="w-3 h-3"></i>
              <span>Sync</span>
            </button>
            <button type="button" data-eb-renew class="ios-tap p-1.5 rounded-lg text-apple-gray-400 hover:text-apple-blue hover:bg-apple-blue/10 transition" title="Renovar permiso" aria-label="Renovar permiso">
              <i data-lucide="key-round" class="w-3.5 h-3.5"></i>
            </button>
            <button type="button" data-eb-disconnect class="ios-tap p-1.5 rounded-lg text-apple-gray-400 hover:text-apple-red hover:bg-apple-red/10 transition" title="Desconectar" aria-label="Desconectar">
              <i data-lucide="unlink" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>
        ${subAccountsHtml}
      `;
      bar.querySelector('[data-eb-sync]')?.addEventListener('click', () => window.syncEnableBankingBalances(bankKey));
      bar.querySelector('[data-eb-renew]')?.addEventListener('click', () => window.startEnableBankingAuth(bankKey));
      bar.querySelector('[data-eb-disconnect]')?.addEventListener('click', () => window.disconnectEnableBankingSession(sess.session_id, bankKey));
      bar.querySelectorAll('[data-eb-sub-idx]').forEach((cb) => {
        const acc = bankAccounts[Number(cb.dataset.ebSubIdx)];
        if (acc) cb.addEventListener('change', () => window.toggleEnableBankingAccount(acc.account_uid, cb.checked));
      });
    }

    refreshIcons(bar);
    applyEnableBankingRings();
  }

  window.refreshEnableBankingStatus = async function refreshEnableBankingStatus() {
    try {
      const data = await callBankApi({ action: 'status' });
      ebState.sessions = data.sessions || [];
      ebState.accounts = data.accounts || [];
      ebState.loaded = true;
      applyEnableBankingRings();
      updateBanksLastSyncBadge();
      const editorModal = document.getElementById('modal-quick-balance');
      if (editorModal && !editorModal.classList.contains('hidden') && state?.quickBalanceBank) {
        renderBankEditorEbBar(state.quickBalanceBank);
      }
    } catch (_) {
      applyEnableBankingRings();
      updateBanksLastSyncBadge();
    }
  };

  window.startEnableBankingAuth = async function startEnableBankingAuth(ledgerBankKey) {
    const bank = EB_BANK_MAP[ledgerBankKey];
    if (!bank) return;
    try {
      showToast(bank.label, 'Abriendo autorización bancaria...', true);
      const returnUrl = `${window.location.origin}${window.location.pathname}`;
      const data = await callBankApi({
        action: 'start_auth',
        aspsp_name: bank.aspsp,
        aspsp_country: bank.country,
        ledger_bank_key: ledgerBankKey,
        return_url: returnUrl
      });
      if (!data?.url) throw new Error('No se recibió URL de autorización.');
      let authUrl;
      try {
        authUrl = new URL(data.url);
      } catch (_) {
        throw new Error('URL de autorización bancaria inválida.');
      }
      if (authUrl.protocol !== 'https:') {
        throw new Error('La URL de autorización debe usar HTTPS.');
      }
      window.location.href = authUrl.toString();
    } catch (err) {
      showToast('Error al conectar', err.message || 'No se pudo iniciar la autorización.', false);
    }
  };

  window.syncEnableBankingBalances = async function syncEnableBankingBalances(ledgerBankKey = null) {
    if (ebState.syncing) return;
    ebState.syncing = true;
    const icon = document.getElementById('eb-inline-sync-icon');
    const topIcon = document.getElementById('sync-icon');
    if (icon) icon.classList.add('animate-spin');
    if (topIcon) topIcon.classList.add('animate-spin');
    try {
      const data = await callBankApi({
        action: 'sync_balances',
        ledger_bank_key: ledgerBankKey || undefined
      });
      await origSyncAllForEB.call(window, false);
      await window.refreshEnableBankingStatus();

      // If the user has that bank's quick-balance modal open, update its input field immediately
      if (ledgerBankKey && state?.quickBalanceBank === ledgerBankKey) {
        const input = document.getElementById('bank-interactive-input');
        if (input && state.bancos[ledgerBankKey] !== undefined) {
          input.value = Number(state.bancos[ledgerBankKey]).toFixed(2);
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }

      const updatedKeys = Object.keys(data.updated_bancos || {});
      const errList = Array.isArray(data.errors) ? data.errors : [];
      const autoApplied = Array.isArray(data.reconciled?.applied) ? data.reconciled.applied : [];
      const importedCards = Array.isArray(data.card_expenses?.imported) ? data.card_expenses.imported : [];
      if (errList.length > 0) {
        const failedNames = Array.from(new Set(errList.map((e) => e.ledger_bank_key || e.aspsp_name).filter(Boolean))).join(', ');
        showToast(
          ledgerBankKey || `${updatedKeys.length} bancos al día`,
          `Con aviso: ${failedNames || errList[0]?.error}`,
          false
        );
      } else if (importedCards.length > 0) {
        showToast(
          'Saldos y tarjetas al día',
          `${importedCards.length} compra(s) con tarjeta añadidas a Personal${autoApplied.length > 0 ? ` · ${autoApplied.length} Airtm` : ''}.`,
          true
        );
      } else if (autoApplied.length > 0) {
        const banksTxt = autoApplied.map((a) => a.bank).join(', ');
        showToast('Bancos + Airtm al día', `Conciliado automáticamente: ${autoApplied.length} op (${banksTxt}).`, true);
      } else if (updatedKeys.length > 0) {
        const msg = ledgerBankKey
          ? `${ledgerBankKey} actualizado.`
          : `${updatedKeys.length} bancos actualizados en vivo.`;
        showToast('Saldos actualizados', msg, true);
      }
    } catch (err) {
      showToast('Error al sincronizar', err.message || 'Error desconocido', false);
    } finally {
      ebState.syncing = false;
      if (icon) icon.classList.remove('animate-spin');
      if (topIcon) topIcon.classList.remove('animate-spin');
    }
  };

  window.syncCardExpensesNow = async function syncCardExpensesNow() {
    if (ebState.syncingCards) return;
    ebState.syncingCards = true;
    const icon = document.getElementById('sync-card-expenses-icon');
    const btn = document.getElementById('btn-sync-card-expenses');
    if (icon) icon.classList.add('animate-spin');
    if (btn) btn.disabled = true;
    try {
      const data = await callBankApi({ action: 'sync_card_expenses', sync_transactions: true, days_back: 14 });
      const imported = Array.isArray(data?.card_expenses?.imported) ? data.card_expenses.imported : [];
      const txErrors = Array.isArray(data?.tx_errors) ? data.tx_errors : [];
      const errBanks = Array.from(new Set(txErrors.map((e) => e?.ledger_bank_key || e?.aspsp_name).filter(Boolean)));
      if (imported.length > 0) {
        await (origSyncAllForEB ? origSyncAllForEB.call(window, false) : syncAllFromCloud(false));
        const warnSuffix = errBanks.length ? ` (aviso en ${errBanks.join(', ')})` : '';
        showToast('Compras con tarjeta importadas', `${imported.length} gasto(s) nuevo(s) añadidos a Personal${warnSuffix}.`, true);
      } else if (errBanks.length > 0) {
        showToast('Aviso al leer tarjetas', `No se pudieron leer movimientos de: ${errBanks.join(', ')}.`, false);
      } else {
        showToast('Tarjetas al día', 'No había compras nuevas con tarjeta por importar.', true);
      }
    } catch (err) {
      showToast('Error importando tarjetas', err.message || 'No se pudo sincronizar.', false);
    } finally {
      ebState.syncingCards = false;
      if (icon) icon.classList.remove('animate-spin');
      if (btn) btn.disabled = false;
    }
  };

  window.reconcileAirtmWithBanks = async function reconcileAirtmWithBanks(silent = true) {
    if (ebState.reconcilingPromise) return ebState.reconcilingPromise;
    ebState.reconcilingPromise = (async () => {
      try {
        const data = await callBankApi({ action: 'reconcile_airtm' });
        const applied = Array.isArray(data?.reconciled?.applied) ? data.reconciled.applied : [];
        if (applied.length > 0) {
          await (origSyncAllForEB ? origSyncAllForEB.call(window, false) : syncAllFromCloud(false));
          const banksTxt = applied.map((a) => a.bank).join(', ');
          showToast('Airtm conciliado', `${applied.length} operación(es) aplicadas automáticamente (${banksTxt}).`, true);
        } else if (!silent) {
          showToast('Airtm', 'No había operaciones pendientes para conciliar automáticamente.', true);
        }
        return data;
      } catch (err) {
        if (!silent) showToast('Error al conciliar', err.message || 'Error desconocido', false);
        return null;
      } finally {
        ebState.reconcilingPromise = null;
      }
    })();
    return ebState.reconcilingPromise;
  };

  window.toggleEnableBankingAccount = async function toggleEnableBankingAccount(accountUid, includeInBalance) {
    try {
      await callBankApi({
        action: 'toggle_account',
        account_uid: accountUid,
        include_in_balance: !!includeInBalance
      });
      await syncAllFromCloud(false);
      await window.refreshEnableBankingStatus();
      if (state?.quickBalanceBank) {
        const input = document.getElementById('bank-interactive-input');
        if (input && state.bancos[state.quickBalanceBank] !== undefined) {
          input.value = Number(state.bancos[state.quickBalanceBank]).toFixed(2);
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
    } catch (err) {
      showToast('Error', err.message, false);
    }
  };

  window.disconnectEnableBankingSession = async function disconnectEnableBankingSession(sessionId, bankKey) {
    if (!window.confirm(`¿Desconectar ${bankKey}?`)) return;
    try {
      await callBankApi({ action: 'disconnect_session', session_id: sessionId });
      await window.refreshEnableBankingStatus();
      showToast(bankKey, 'Conexión eliminada.', true);
    } catch (err) {
      showToast('Error', err.message, false);
    }
  };

  // Hook openModal so #bank-editor-eb-bar updates whenever a bank card is tapped
  const origOpenModal = window.openModal;
  if (typeof origOpenModal === 'function') {
    window.openModal = function wrappedOpenModalForEB(id) {
      const res = origOpenModal.apply(this, arguments);
      if (id === 'modal-quick-balance') {
        renderBankEditorEbBar(state?.quickBalanceBank);
      }
      return res;
    };
  }

  // Keep Supabase cloud refresh separate from Enable Banking sync (never waste bank API calls on cloud pull-to-refresh)
  const origSyncAllForEB = window.syncAllFromCloud;
  if (typeof origSyncAllForEB === 'function') {
    window.syncAllFromCloud = async function wrappedSyncAllForEB(manualTrigger = false) {
      const res = await origSyncAllForEB.apply(this, arguments);
      applyEnableBankingRings();
      // Read-only DB status check (0 Enable Banking API calls) so last_synced_at badge stays fresh after cron runs
      if (ebState.loaded && window.__ledgerAuthUnlocked) {
        window.refreshEnableBankingStatus().catch(() => {});
      }
      return res;
    };
  }

  /* --- Brand Popover Menu + Minimal iOS Pull-to-Refresh (Supabase only) --- */
  window.closeBrandMenu = function closeBrandMenu() {
    const menu = document.getElementById('brand-dropdown-menu');
    if (menu) menu.classList.add('hidden');
    document.querySelectorAll('#brand-menu-trigger, #brand-menu-trigger-desktop').forEach((b) => {
      b.setAttribute('aria-expanded', 'false');
    });
    document.querySelectorAll('.brand-menu-chevron').forEach((c) => {
      c.style.transform = '';
    });
  };

  window.toggleBrandMenu = function toggleBrandMenu(ev) {
    if (ev) ev.stopPropagation();
    const menu = document.getElementById('brand-dropdown-menu');
    if (!menu) return;
    const isHidden = menu.classList.contains('hidden');
    if (isHidden) {
      menu.classList.remove('hidden');
      document.querySelectorAll('#brand-menu-trigger, #brand-menu-trigger-desktop').forEach((b) => {
        b.setAttribute('aria-expanded', 'true');
      });
      document.querySelectorAll('.brand-menu-chevron').forEach((c) => {
        c.style.transform = 'rotate(180deg)';
      });
      refreshIcons(menu);
    } else {
      window.closeBrandMenu();
    }
  };

  document.addEventListener('click', (e) => {
    const menu = document.getElementById('brand-dropdown-menu');
    if (!menu || menu.classList.contains('hidden')) return;
    const clickedTrigger = e.target && e.target.closest && e.target.closest('#brand-menu-trigger, #brand-menu-trigger-desktop');
    if (!menu.contains(e.target) && !clickedTrigger) {
      window.closeBrandMenu();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') window.closeBrandMenu();
  });

  // Keep brand live dots in sync with cloud status
  const origSetCloudStatus = window.setCloudStatus;
  if (typeof origSetCloudStatus === 'function') {
    window.setCloudStatus = function wrappedSetCloudStatus(isOnline, text) {
      const r = origSetCloudStatus.apply(this, arguments);
      document.querySelectorAll('.brand-live-dot').forEach((dot) => {
        dot.classList.toggle('bg-apple-green', !!isOnline);
        dot.classList.toggle('bg-apple-orange', !isOnline);
      });
      return r;
    };
  }

  // Locked-page iOS Pull-to-Refresh (page stays fixed, only circular SVG spinner drops & animates; Supabase cloud only)
  __onLedgerDOMReady(() => {
    const spinner = document.getElementById('ios-ptr-pill');
    const arc = document.getElementById('ios-ptr-arc');
    const svg = spinner ? spinner.querySelector('.ios-ptr-svg') : null;
    if (!spinner || !arc || !svg) return;

    const CIRC = 53.4;
    const THRESHOLD = 54;
    let startY = 0;
    let startX = 0;
    let pulling = false;
    let lockedDrag = false;
    let pullDist = 0;
    let refreshing = false;

    const canPull = (target) => {
      if (refreshing) return false;
      if ((window.scrollY || document.documentElement.scrollTop || 0) > 0) return false;
      if (document.body.classList.contains('any-modal-open') || document.body.classList.contains('dialog-modal-open')) return false;
      if (document.documentElement.classList.contains('auth-gate-pending')) return false;
      if (target && target.closest && target.closest('.table-scroll, #cycle-carousel-track, #capital-hero-carousel-track, #wallet-v6-legend, [role="dialog"], dialog, input, textarea, select')) return false;
      return true;
    };

    const resetVisuals = () => {
      spinner.classList.remove('is-dragging', 'is-ready', 'is-refreshing', 'is-done');
      spinner.style.opacity = '';
      spinner.style.transform = '';
      svg.style.transform = '';
      arc.style.strokeDashoffset = String(CIRC);
    };

    document.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      if (!canPull(e.target)) { pulling = false; lockedDrag = false; return; }
      startY = e.touches[0].clientY;
      startX = e.touches[0].clientX;
      pulling = true;
      lockedDrag = false;
      pullDist = 0;
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (!pulling || refreshing || e.touches.length !== 1) return;
      if ((window.scrollY || document.documentElement.scrollTop || 0) > 0) {
        pulling = false;
        lockedDrag = false;
        resetVisuals();
        return;
      }

      const dy = e.touches[0].clientY - startY;
      const dx = Math.abs(e.touches[0].clientX - startX);

      // On iOS Safari we MUST call preventDefault() on the very first downward touchmove
      // before Safari commits the gesture to native rubber-band overscroll.
      if (!lockedDrag) {
        if (dy <= 0) {
          pulling = false;
          return;
        }
        if (dx > dy + 2) {
          pulling = false;
          return;
        }
        if (dy < 4) return;
        lockedDrag = true;
      }

      if (dy <= 0) {
        pullDist = 0;
        resetVisuals();
        return;
      }

      if (e.cancelable) e.preventDefault();

      // Smooth resistance curve; only show spinner once pulled past 6px
      const effectiveDy = Math.max(0, dy - 4);
      pullDist = Math.min(72, effectiveDy * 0.44);
      const progress = Math.min(1, pullDist / THRESHOLD);
      const isReady = pullDist >= THRESHOLD;
      const dropY = Math.round(-22 + pullDist * 0.56);
      const scale = isReady ? 1.06 : (0.78 + progress * 0.22);

      spinner.classList.add('is-dragging');
      spinner.classList.toggle('is-ready', isReady);
      spinner.style.opacity = String(Math.min(1, progress * 1.25));
      spinner.style.transform = `translate3d(-50%, ${dropY}px, 0) scale(${scale.toFixed(3)})`;
      svg.style.transform = `rotate(${Math.round(-90 + progress * 220)}deg)`;
      arc.style.strokeDashoffset = String((CIRC * (1 - progress * 0.82)).toFixed(2));
    }, { passive: false });

    const endTouch = async () => {
      if (!pulling) return;
      pulling = false;
      lockedDrag = false;
      spinner.classList.remove('is-dragging');

      if (pullDist >= THRESHOLD && !refreshing) {
        refreshing = true;
        pullDist = 0;
        spinner.style.opacity = '';
        spinner.style.transform = '';
        svg.style.transform = '';
        arc.style.strokeDashoffset = '';
        spinner.classList.remove('is-ready');
        spinner.classList.add('is-refreshing');
        try {
          await window.syncAllFromCloud(false);
        } catch (_) {}
        spinner.classList.remove('is-refreshing');
        spinner.classList.add('is-done');
        setTimeout(() => {
          resetVisuals();
          refreshing = false;
        }, 380);
      } else {
        pullDist = 0;
        resetVisuals();
      }
    };

    document.addEventListener('touchend', endTouch, { passive: true });
    document.addEventListener('touchcancel', endTouch, { passive: true });
  });

  __onLedgerDOMReady(() => {
    // Keep rings painted whenever #bank-cards-grid re-renders
    const grid = document.getElementById('bank-cards-grid');
    if (grid) {
      const observer = new MutationObserver(() => applyEnableBankingRings());
      observer.observe(grid, { childList: true });
    }
    applyEnableBankingRings();

    // Load bank connection status only once auth gate is unlocked
    const initEnableBankingStatus = () => {
      if (!window.__ledgerAuthUnlocked || !supabaseClient?.auth) return;
      supabaseClient.auth.getSession().then(async ({ data }) => {
        if (!data?.session) return;
        await window.refreshEnableBankingStatus();
      }).catch(() => {});
    };
    if (window.__ledgerAuthUnlocked) initEnableBankingStatus();
    else window.addEventListener('ledger-auth-unlocked', initEnableBankingStatus, { once: true });

    // Handle Enable Banking callback & widget deep-link query params (?tab=...&quick=...)
    try {
      const params = new URLSearchParams(window.location.search);
      const targetTab = params.get('tab');
      const quickAction = params.get('quick');
      const connected = params.get('bank_connected');
      const bankAccounts = params.get('bank_accounts');
      const bankError = params.get('bank_error');
      const bankErrorDesc = params.get('bank_error_description');
      if (!connected && !bankError && !targetTab && !quickAction) return;

      const cleanUrl = `${window.location.origin}${window.location.pathname}${window.location.hash || ''}`;
      window.history.replaceState({}, document.title, cleanUrl);

      if (targetTab && ['airtm', 'personal', 'prestamos'].includes(targetTab)) {
        setTimeout(() => {
          try { window.switchTab(targetTab); } catch (_) {}
          if (quickAction === 'expense') {
            setTimeout(() => {
              try {
                if (typeof window.openAddExpenseModal === 'function') window.openAddExpenseModal();
                else openModal('modal-add-expense');
              } catch (_) {}
            }, 180);
          }
        }, 250);
      }

      if (connected) {
        setTimeout(() => {
          syncAllFromCloud(false).catch(() => {});
          window.refreshEnableBankingStatus().catch(() => {});
          showToast(
            `${connected} conectado`,
            `Se sincronizaron ${bankAccounts || 1} cuenta(s).`,
            true
          );
        }, 700);
      } else if (bankError) {
        setTimeout(() => {
          showToast('Conexión cancelada', bankErrorDesc || bankError, false);
        }, 700);
      }
    } catch (_) {}
  });
})();


/* --- [cycle-carousel-revolut-ios] --- */
(function () {
  const SLIDE_META = [
    { eyebrow: 'MI CARTERA · PRESUPUESTO', title: 'Distribución del ciclo' },
    { eyebrow: 'MI CARTERA · RITMO', title: 'Ritmo y proyección' },
    { eyebrow: 'MI CARTERA · PULSO', title: 'Comparativa y fijos' }
  ];
  const CAT_COLORS = {
    'Hogar': '#5856D6',
    'Supermercado': '#34C759',
    'Comida y Ocio': '#FF9500',
    'Transporte': '#007AFF',
    'Salud y Deporte': '#FF2D55',
    'Compras y Otros': '#AF52DE',
    'Sin categoría': '#8E8E93'
  };
  let activeIndex = 0;
  let scrollRaf = null;

  const fmt = (v) =>
    typeof formatEUR === 'function'
      ? formatEUR(v)
      : new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Number(v) || 0);

  const esc = (s) =>
    typeof escapeHTML === 'function'
      ? escapeHTML(s)
      : String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function parseExpenseTs(rawD) {
    if (!rawD) return NaN;
    if (typeof parseLedgerTimestamp === 'function') return parseLedgerTimestamp(rawD);
    if (typeof rawD === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawD)) {
      return Date.parse(`${rawD}T12:00:00`);
    }
    return Date.parse(String(rawD).replace(' ', 'T'));
  }

  function getPrevCycleKey(activeKey) {
    const [yr, mo] = String(activeKey || '').split('-').map(Number);
    if (!yr || !mo) return null;
    const pMo = mo === 1 ? 12 : mo - 1;
    const pYr = mo === 1 ? yr - 1 : yr;
    return `${pYr}-${String(pMo).padStart(2, '0')}`;
  }

  function computePrevCycleComparison(cyc, elapsedDays, totalDays) {
    const prevKey = getPrevCycleKey(cyc.activeKey);
    if (!prevKey) return { prevKey: null, prevTotal: 0, prevVariable: 0, prevFixed: 0 };

    const startDay = (typeof state !== 'undefined' && state.cycleStartDay) || 15;
    const [pYr, pMo] = prevKey.split('-').map(Number);
    const prevStart = new Date(pYr, pMo - 1, startDay);
    const nMo = pMo === 12 ? 1 : pMo + 1;
    const nYr = pMo === 12 ? pYr + 1 : pYr;
    const prevEnd = new Date(nYr, nMo - 1, startDay - 1, 23, 59, 59);
    const startMs = prevStart.getTime();
    const fullEndMs = prevEnd.getTime();
    const cutoffMs = cyc.isCurrent
      ? Math.min(fullEndMs, startMs + elapsedDays * 86400000)
      : fullEndMs;

    const cycState = (state.fixedExpensesCycleState && state.fixedExpensesCycleState[prevKey]) || {};
    const fixedExpenseIds = new Set();
    Object.values(cycState).forEach((info) => {
      if (info && info.paid && info.expenseId) fixedExpenseIds.add(String(info.expenseId));
    });

    let prevVariable = 0;
    (state.personalExpenses || []).forEach((exp) => {
      if (fixedExpenseIds.has(String(exp.id))) return;
      const ts = parseExpenseTs(exp.date);
      if (ts >= startMs && ts <= cutoffMs) {
        prevVariable += Math.max(0, Number(exp.amount || 0));
      }
    });

    let prevFixed = 0;
    (state.personalFixedExpenses || []).forEach((f) => {
      const info = cycState[f.id] || cycState[String(f.id)] || null;
      const isPaid = !!(info && info.paid);
      const isDue = typeof isFixedExpenseDueInCycle === 'function' ? isFixedExpenseDueInCycle(f, prevKey) : true;
      if (!isDue && !isPaid) return;
      const amt = isPaid ? Math.max(0, Number(info.paidAmount ?? f.amount) || 0) : Math.max(0, Number(f.amount || 0));
      if (isPaid || !cyc.isCurrent || elapsedDays >= totalDays * 0.5) {
        prevFixed += amt;
      }
    });

    return {
      prevKey,
      prevVariable,
      prevFixed,
      prevTotal: prevVariable + prevFixed
    };
  }

  function buildPaceChartSVG(cyc, totalDays, elapsedDays) {
    const startMs = cyc.cycleStart.getTime();
    const endMs = cyc.cycleEnd.getTime();
    const cycState = (state.fixedExpensesCycleState && state.fixedExpensesCycleState[cyc.activeKey]) || {};
    const fixedIds = new Set();
    Object.values(cycState).forEach((info) => {
      if (info && info.paid && info.expenseId) fixedIds.add(String(info.expenseId));
    });

    // Daily variable spend buckets (0..totalDays)
    const buckets = new Array(totalDays + 1).fill(0);
    (state.personalExpenses || []).forEach((exp) => {
      if (fixedIds.has(String(exp.id))) return;
      const ts = parseExpenseTs(exp.date);
      if (ts >= startMs && ts <= endMs) {
        const dayIdx = Math.min(totalDays, Math.max(0, Math.floor((ts - startMs) / 86400000)));
        buckets[dayIdx] += Math.max(0, Number(exp.amount || 0));
      }
    });

    const baseFixed = Math.max(0, Number(cyc.totalFixed || 0));
    const budget = Math.max(1, Number(cyc.budget || 1));
    const actualPoints = [];
    let running = baseFixed;
    const stopDay = cyc.isCurrent ? Math.min(totalDays, elapsedDays) : totalDays;
    for (let d = 0; d <= stopDay; d++) {
      running += buckets[d] || 0;
      actualPoints.push({ d, v: running });
    }

    const projectedEnd = Math.max(
      running,
      baseFixed + Number(cyc.totalSpent || 0) + (cyc.isCurrent ? Number(cyc.burnRatePerDay || 0) * Number(cyc.daysRemaining || 0) : 0)
    );
    const maxVal = Math.max(budget * 1.08, projectedEnd * 1.06, running * 1.08, 10);

    const W = 320;
    const H = 132;
    const padX = 4;
    const padTop = 14;
    const padBottom = 10;
    const plotW = W - padX * 2;
    const plotH = H - padTop - padBottom;

    const xOf = (d) => padX + (Math.min(totalDays, Math.max(0, d)) / Math.max(1, totalDays)) * plotW;
    const yOf = (v) => padTop + plotH - (Math.min(maxVal, Math.max(0, v)) / maxVal) * plotH;

    // Monotone cubic Hermite / smooth Bezier path so the spend curve is fluid without overshoot
    const pts = actualPoints.map((p) => ({ x: xOf(p.d), y: yOf(p.v) }));
    const buildSmoothPath = (arr) => {
      if (!arr.length) return '';
      if (arr.length === 1) return `M ${arr[0].x.toFixed(1)},${arr[0].y.toFixed(1)}`;
      let d = `M ${arr[0].x.toFixed(1)},${arr[0].y.toFixed(1)}`;
      for (let i = 0; i < arr.length - 1; i++) {
        const p0 = arr[Math.max(0, i - 1)];
        const p1 = arr[i];
        const p2 = arr[i + 1];
        const p3 = arr[Math.min(arr.length - 1, i + 2)];
        const dx1 = (p2.x - p0.x) / 6;
        const dy1 = (p2.y - p0.y) / 6;
        const dx2 = (p3.x - p1.x) / 6;
        const dy2 = (p3.y - p1.y) / 6;
        const cp1x = p1.x + dx1;
        const cp1y = Math.min(padTop + plotH, Math.max(padTop, p1.y + dy1));
        const cp2x = p2.x - dx2;
        const cp2y = Math.min(padTop + plotH, Math.max(padTop, p2.y - dy2));
        d += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
      }
      return d;
    };

    const linePath = buildSmoothPath(pts);
    const lastPt = pts[pts.length - 1] || { x: xOf(0), y: yOf(baseFixed) };
    const lastX = lastPt.x;
    const lastY = lastPt.y;

    const areaPath =
      pts.length > 1
        ? `${linePath} L ${lastX.toFixed(1)},${(padTop + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`
        : '';

    const idealStartY = yOf(baseFixed);
    const idealEndY = yOf(budget);
    const budgetLineY = yOf(budget);
    const midLineY = padTop + plotH * 0.55;
    const projEndX = xOf(totalDays);
    const projEndY = yOf(projectedEnd);

    const isOver = projectedEnd > budget;
    const strokeColor = isOver ? '#FF453A' : '#0A84FF';
    const gradId = 'rev-pace-grad';
    const dotLeftPct = ((lastX / W) * 100).toFixed(2);
    const dotTopPct = ((lastY / H) * 100).toFixed(2);

    return `
      <div class="rev-chart-canvas">
        <svg class="rev-chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Curva de ritmo de gasto del ciclo">
          <defs>
            <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.24"></stop>
              <stop offset="75%" stop-color="${strokeColor}" stop-opacity="0.05"></stop>
              <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0"></stop>
            </linearGradient>
          </defs>
          <line x1="${padX}" y1="${budgetLineY.toFixed(1)}" x2="${W - padX}" y2="${budgetLineY.toFixed(1)}" stroke="rgba(148,163,184,0.22)" stroke-width="1" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"></line>
          <line x1="${padX}" y1="${midLineY.toFixed(1)}" x2="${W - padX}" y2="${midLineY.toFixed(1)}" stroke="rgba(148,163,184,0.09)" stroke-width="1" vector-effect="non-scaling-stroke"></line>
          <line x1="${xOf(0).toFixed(1)}" y1="${idealStartY.toFixed(1)}" x2="${projEndX.toFixed(1)}" y2="${idealEndY.toFixed(1)}" stroke="rgba(148,163,184,0.45)" stroke-width="1.3" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"></line>
          ${areaPath ? `<path d="${areaPath}" fill="url(#${gradId})"></path>` : ''}
          ${linePath ? `<path d="${linePath}" fill="none" stroke="${strokeColor}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"></path>` : ''}
          ${cyc.isCurrent && stopDay < totalDays ? `<line x1="${lastX.toFixed(1)}" y1="${lastY.toFixed(1)}" x2="${projEndX.toFixed(1)}" y2="${projEndY.toFixed(1)}" stroke="${strokeColor}" stroke-width="1.6" stroke-dasharray="3 4" opacity="0.65" vector-effect="non-scaling-stroke"></line>` : ''}
        </svg>
        <span class="rev-chart-dot" style="left:${dotLeftPct}%;top:${dotTopPct}%;--dot-color:${strokeColor}" aria-hidden="true"></span>
      </div>
    `;
  }

  function renderSlidePace(cyc) {
    const host = document.getElementById('cycle-slide-pace');
    if (!host || !cyc) return;

    const totalDays = Math.max(1, Math.round((cyc.cycleEnd - cyc.cycleStart) / 86400000));
    const now = new Date();
    const elapsedDays = cyc.isCurrent
      ? Math.min(totalDays, Math.max(1, Math.floor((now - cyc.cycleStart) / 86400000) + 1))
      : totalDays;
    const progressPct = Math.min(100, Math.round((elapsedDays / totalDays) * 100));

    const diff = cyc.isCurrent
      ? Number(cyc.projectedDifference || 0)
      : Number((Number(cyc.budget || 0) - (Number(cyc.totalFixed || 0) + Number(cyc.totalSpent || 0))).toFixed(2));
    const budget = Math.max(1, Number(cyc.budget || 1));
    const burn = Math.max(0, Number(cyc.burnRatePerDay || 0));
    const daily = Number(cyc.dailyAllowance || 0);

    let pillText = 'En buen ritmo';
    let pillTone = 'tone-good';
    if (!cyc.isCurrent) {
      pillText = diff >= 0 ? 'Ciclo bajo tope' : 'Ciclo excedido';
      pillTone = diff >= 0 ? 'tone-good' : 'tone-bad';
    } else if (diff < 0) {
      pillText = 'Ritmo alto';
      pillTone = 'tone-bad';
    } else if (diff < budget * 0.12) {
      pillText = 'Ritmo ajustado';
      pillTone = 'tone-warn';
    }

    const diffPrefix = diff > 0 ? '+' : '';
    const diffClass = diff >= 0 ? 'is-positive' : 'is-negative';
    const subcopy = cyc.isCurrent
      ? (diff >= 0
          ? `Cerrarías con ${fmt(diff)} libres.`
          : `Superarías el tope en ${fmt(Math.abs(diff))}.`)
      : (diff >= 0
          ? `Cerraste con ${fmt(diff)} bajo presupuesto.`
          : `Superaste el presupuesto en ${fmt(Math.abs(diff))}.`);

    const startLabel = cyc.cycleStart.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
    const endLabel = cyc.cycleEnd.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
    const midLabel = cyc.isCurrent ? `Hoy · Día ${elapsedDays}/${totalDays}` : `${totalDays} días`;

    host.innerHTML = `
      <div class="rev-slide-grid">
        <div class="rev-hero-panel">
          <div class="rev-hero-top">
            <div class="min-w-0">
              <div class="rev-eyebrow">${cyc.isCurrent ? 'Proyección de cierre' : 'Balance final del ciclo'}</div>
              <div class="rev-big-value ${diffClass}">${diffPrefix}${fmt(diff)}</div>
              <p class="rev-subcopy">${esc(subcopy)}</p>
            </div>
            <span class="rev-status-pill ${pillTone}"><i></i>${esc(pillText)}</span>
          </div>
          <div class="rev-metrics-strip">
            <div class="rev-metric-pill">
              <small>Ritmo diario</small>
              <strong>${fmt(burn)}</strong>
            </div>
            <div class="rev-metric-pill">
              <small>Límite seguro</small>
              <strong class="${daily <= 0 ? 'tone-bad' : 'tone-good'}">${fmt(daily)}</strong>
            </div>
            <div class="rev-metric-pill">
              <small>Progreso</small>
              <strong>${progressPct}% · D${elapsedDays}</strong>
            </div>
          </div>
        </div>
        <div class="rev-chart-box">
          <div class="rev-chart-head">
            <span>Curva de gasto acumulado</span>
            <div class="rev-chart-legend">
              <span><i style="background:${diff < 0 ? '#FF453A' : '#007AFF'}"></i>Real</span>
              <span><i class="is-dashed"></i>Ideal</span>
            </div>
          </div>
          ${buildPaceChartSVG(cyc, totalDays, elapsedDays)}
          <div class="rev-chart-axis">
            <span>${esc(startLabel)}</span>
            <span>${esc(midLabel)}</span>
            <span>${esc(endLabel)}</span>
          </div>
        </div>
      </div>
    `;
  }

  function renderSlidePulse(cyc) {
    const host = document.getElementById('cycle-slide-pulse');
    if (!host || !cyc) return;

    const totalDays = Math.max(1, Math.round((cyc.cycleEnd - cyc.cycleStart) / 86400000));
    const now = new Date();
    const elapsedDays = cyc.isCurrent
      ? Math.min(totalDays, Math.max(1, Math.floor((now - cyc.cycleStart) / 86400000) + 1))
      : totalDays;

    const currTotal = Math.max(0, Number(cyc.totalFixed || 0) + Number(cyc.totalSpent || 0));
    const prev = computePrevCycleComparison(cyc, elapsedDays, totalDays);
    const prevTotal = prev.prevTotal;

    let deltaLabel = 'Sin ciclo previo';
    let deltaTone = 'tone-neutral';
    if (prevTotal > 0) {
      const pctDiff = ((currTotal - prevTotal) / prevTotal) * 100;
      const sign = pctDiff > 0 ? '+' : '';
      deltaLabel = `${sign}${pctDiff.toFixed(1)}% vs. anterior`;
      deltaTone = pctDiff <= 0 ? 'tone-good' : pctDiff <= 10 ? 'tone-warn' : 'tone-bad';
    }

    const maxBar = Math.max(currTotal, prevTotal, 1);
    const currW = Math.min(100, Math.round((currTotal / maxBar) * 100));
    const prevW = Math.min(100, Math.round((prevTotal / maxBar) * 100));

    // Segmented capsule (Fijos vs Variables vs Disponible)
    const budget = Math.max(1, Number(cyc.budget || 1));
    const fixedAmt = Math.max(0, Number(cyc.totalFixed || 0));
    const varAmt = Math.max(0, Number(cyc.totalSpent || 0));
    const freeAmt = Math.max(0, Number(cyc.availableTotal || 0));
    const capBase = Math.max(budget, fixedAmt + varAmt, 1);
    const fixedPct = Math.max(0, (fixedAmt / capBase) * 100);
    const varPct = Math.max(0, (varAmt / capBase) * 100);
    const freePct = Math.max(0, (freeAmt / capBase) * 100);

    // Quick list: upcoming pending fixed expenses first, else top 3 expenses in cycle
    const cycState = (state.fixedExpensesCycleState && state.fixedExpensesCycleState[cyc.activeKey]) || {};
    const pendingFixed = (state.personalFixedExpenses || [])
      .filter((f) => {
        const info = cycState[f.id] || cycState[String(f.id)] || null;
        const isPaid = !!(info && info.paid);
        const isDue = typeof isFixedExpenseDueInCycle === 'function' ? isFixedExpenseDueInCycle(f, cyc.activeKey) : true;
        return !isPaid && isDue && Number(f.amount || 0) > 0;
      })
      .sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))
      .slice(0, 3);

    const exps = typeof getPersonalExpensesForCycle === 'function' ? getPersonalExpensesForCycle(cyc) : [];
    const topExpenses = [...exps]
      .sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))
      .slice(0, 3)
      .map((e) => {
        const cat = (typeof getExpenseCategoryInfo === 'function' ? getExpenseCategoryInfo(e.concept, e) : {}).category || 'Sin categoría';
        const parsed = typeof parseExpenseConcept === 'function' ? parseExpenseConcept(e.concept) : { description: '' };
        const rawTitle = parsed.description || e.merchantName || e.concept || 'Gasto';
        const cleanTitle = String(rawTitle)
          .replace(/^Compra\s+Tarj\.\s*\d+[xX*]+\d+\s*/i, '')
          .replace(/^Pago\s+m[oó]vil\s+en\s+/i, '')
          .replace(/^Compra\s+en\s+/i, '')
          .trim() || rawTitle;
        return {
          title: cleanTitle,
          meta: `${cat}${e.date ? ' · ' + e.date : ''}`,
          amount: Number(e.amount || 0),
          color: CAT_COLORS[cat] || '#007AFF'
        };
      });

    const renderQuickRows = (items) =>
      items
        .map(
          (item) => `
          <div class="rev-quick-row">
            <div class="rev-quick-left">
              <span class="rev-quick-dot" style="background:${item.color}"></span>
              <div class="min-w-0">
                <div class="rev-quick-title">${esc(item.title)}</div>
                <div class="rev-quick-meta">${esc(item.meta)}</div>
              </div>
            </div>
            <span class="rev-quick-amount">${fmt(item.amount)}</span>
          </div>`
        )
        .join('');

    let listTitle = 'Próximos fijos pendientes';
    let listItems = pendingFixed.map((f) => {
      const chargeDay = f.chargeDay ?? f.day;
      return {
        title: f.concept || f.name || 'Gasto fijo',
        meta: chargeDay ? `Cargo estimado día ${chargeDay}` : 'Pendiente este ciclo',
        amount: Number(f.amount || 0),
        color: '#FF9500'
      };
    });

    let secondarySection = '';
    if (!listItems.length) {
      listTitle = 'Mayores gastos del ciclo';
      listItems = topExpenses;
    } else if (listItems.length < 3 && topExpenses.length) {
      const extraSlots = Math.max(2, 3 - listItems.length);
      secondarySection = `
        <div class="rev-quick-divider"></div>
        <div class="rev-eyebrow" style="margin-bottom:2px">Mayores gastos del ciclo</div>
        ${renderQuickRows(topExpenses.slice(0, extraSlots))}
      `;
    }

    const listMarkup = listItems.length
      ? `${renderQuickRows(listItems)}${secondarySection}`
      : `<p class="rev-subcopy" style="margin:6px 0 2px">Todo al día: no hay cargos pendientes ni gastos registrados aún.</p>`;

    host.innerHTML = `
      <div class="rev-slide-grid">
        <div class="rev-hero-panel">
          <div class="rev-compare-bars">
            <div class="rev-hero-top" style="align-items:center">
              <span class="rev-eyebrow">${cyc.isCurrent ? `Comparativa día ${elapsedDays}` : 'Comparativa del ciclo'}</span>
              <span class="rev-status-pill ${deltaTone}"><i></i>${esc(deltaLabel)}</span>
            </div>
            <div class="rev-bar-row">
              <div class="rev-bar-meta"><span>Este ciclo</span><strong>${fmt(currTotal)}</strong></div>
              <div class="rev-bar-track"><div class="rev-bar-fill" style="width:${currW}%;background:#007AFF"></div></div>
            </div>
            <div class="rev-bar-row">
              <div class="rev-bar-meta"><span>Ciclo anterior</span><strong>${fmt(prevTotal)}</strong></div>
              <div class="rev-bar-track"><div class="rev-bar-fill" style="width:${prevW}%;background:rgba(148,163,184,0.65)"></div></div>
            </div>
          </div>
          <div class="rev-capsule-box">
            <div class="rev-eyebrow">Estructura del presupuesto</div>
            <div class="rev-capsule-track" aria-hidden="true">
              ${fixedPct > 0 ? `<div class="rev-capsule-seg" style="width:${fixedPct.toFixed(1)}%;background:#5856D6"></div>` : ''}
              ${varPct > 0 ? `<div class="rev-capsule-seg" style="width:${varPct.toFixed(1)}%;background:#007AFF"></div>` : ''}
              ${freePct > 0 ? `<div class="rev-capsule-seg" style="width:${freePct.toFixed(1)}%;background:#34C759"></div>` : ''}
            </div>
            <div class="rev-capsule-legend">
              <div class="rev-capsule-item"><span><i style="background:#5856D6"></i>Fijos</span><strong>${fmt(fixedAmt)}</strong></div>
              <div class="rev-capsule-item"><span><i style="background:#007AFF"></i>Variables</span><strong>${fmt(varAmt)}</strong></div>
              <div class="rev-capsule-item"><span><i style="background:#34C759"></i>Libre</span><strong>${fmt(freeAmt)}</strong></div>
            </div>
          </div>
        </div>
        <div class="rev-quick-list">
          <div class="rev-eyebrow" style="margin-bottom:2px">${esc(listTitle)}</div>
          ${listMarkup}
        </div>
      </div>
    `;
  }

  function updateHeaderAndDots(index) {
    activeIndex = Math.max(0, Math.min(SLIDE_META.length - 1, index));
    const head = document.getElementById('wallet-v6-title');
    if (head) {
      const isCockpit = window.matchMedia('(min-width: 1180px)').matches;
      const eyebrow = head.querySelector(':scope > div > span');
      const title = head.querySelector(':scope > div > strong');
      if (eyebrow) eyebrow.textContent = isCockpit ? 'RESUMEN PERSONAL' : SLIDE_META[activeIndex].eyebrow;
      if (title) title.textContent = isCockpit ? 'Control del ciclo' : SLIDE_META[activeIndex].title;
      const prevBtn = head.querySelector('.cycle-nav-prev');
      const nextBtn = head.querySelector('.cycle-nav-next');
      if (prevBtn) prevBtn.disabled = activeIndex === 0;
      if (nextBtn) nextBtn.disabled = activeIndex === SLIDE_META.length - 1;
    }
    const dots = document.querySelectorAll('#cycle-carousel-dots .cycle-dot-btn');
    dots.forEach((dot, i) => {
      dot.setAttribute('aria-selected', i === activeIndex ? 'true' : 'false');
    });
  }

  function goToSlide(index) {
    const track = document.getElementById('cycle-carousel-track');
    if (!track) return;
    const clamped = Math.max(0, Math.min(SLIDE_META.length - 1, index));
    track.scrollTo({ left: clamped * track.clientWidth, behavior: 'smooth' });
    updateHeaderAndDots(clamped);
  }

  function ensureCarousel() {
    const hero = document.getElementById('personal-hero-card');
    if (!hero || document.getElementById('cycle-carousel-track')) return;

    const head = document.getElementById('wallet-v6-title');
    const flexBody = hero.querySelector(':scope > .flex');
    const mapBody = document.getElementById('wallet-v6-map');
    if (!flexBody) return;

    // Upgrade header with desktop chevron pills alongside Edit button
    if (head && !head.querySelector('.cycle-title-actions')) {
      const editBtn = head.querySelector('button');
      const actions = document.createElement('div');
      actions.className = 'cycle-title-actions';

      const navGroup = document.createElement('div');
      navGroup.className = 'cycle-nav-group';
      navGroup.innerHTML = `
        <button type="button" class="cycle-nav-btn cycle-nav-prev" aria-label="Vista anterior" disabled>
          <svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>
        </button>
        <button type="button" class="cycle-nav-btn cycle-nav-next" aria-label="Siguiente vista">
          <svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>
      `;
      actions.appendChild(navGroup);
      if (editBtn) actions.appendChild(editBtn);
      head.appendChild(actions);

      navGroup.querySelector('.cycle-nav-prev').addEventListener('click', () => goToSlide(activeIndex - 1));
      navGroup.querySelector('.cycle-nav-next').addEventListener('click', () => goToSlide(activeIndex + 1));
    }

    // Build horizontal scroll-snap track
    const track = document.createElement('div');
    track.id = 'cycle-carousel-track';
    track.setAttribute('aria-label', 'Vistas analíticas del ciclo');

    const slide0 = document.createElement('div');
    slide0.id = 'cycle-slide-distribution';
    slide0.className = 'cycle-carousel-slide';
    slide0.appendChild(flexBody);
    if (mapBody) slide0.appendChild(mapBody);

    const slide1 = document.createElement('div');
    slide1.id = 'cycle-slide-pace';
    slide1.className = 'cycle-carousel-slide';

    const slide2 = document.createElement('div');
    slide2.id = 'cycle-slide-pulse';
    slide2.className = 'cycle-carousel-slide';

    track.append(slide0, slide1, slide2);
    if (head) head.insertAdjacentElement('afterend', track);
    else hero.appendChild(track);

    // Build iOS / Revolut page control dots
    const dots = document.createElement('div');
    dots.id = 'cycle-carousel-dots';
    dots.setAttribute('role', 'tablist');
    dots.setAttribute('aria-label', 'Seleccionar vista del ciclo');
    SLIDE_META.forEach((meta, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cycle-dot-btn';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-label', meta.title);
      btn.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
      btn.addEventListener('click', () => goToSlide(idx));
      dots.appendChild(btn);
    });
    track.insertAdjacentElement('afterend', dots);

    track.addEventListener(
      'scroll',
      () => {
        if (scrollRaf) cancelAnimationFrame(scrollRaf);
        scrollRaf = requestAnimationFrame(() => {
          const w = track.clientWidth || 1;
          const idx = Math.max(0, Math.min(SLIDE_META.length - 1, Math.round(track.scrollLeft / w)));
          if (idx !== activeIndex) updateHeaderAndDots(idx);
        });
      },
      { passive: true }
    );
    let resizeRaf = 0;
    window.addEventListener(
      'resize',
      () => {
        if (resizeRaf) cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => {
          resizeRaf = 0;
          updateHeaderAndDots(activeIndex);
        });
      },
      { passive: true }
    );
  }

  function renderAll(cycleHint) {
    ensureCarousel();
    let cyc = cycleHint;
    if (!cyc && typeof calculatePersonalCycle === 'function') {
      try {
        cyc = calculatePersonalCycle();
      } catch (_) {}
    }
    if (!cyc) return;
    renderSlidePace(cyc);
    renderSlidePulse(cyc);
    updateHeaderAndDots(activeIndex);
  }

  const prevRender = window.renderPersonalCategoryInsights;
  if (typeof prevRender === 'function') {
    window.renderPersonalCategoryInsights = function (cycle) {
      prevRender(cycle);
      try {
        renderAll(cycle);
      } catch (err) {
        console.warn('Cycle carousel', err);
      }
    };
  }

  __onLedgerDOMReady(() => {
    try {
      renderAll();
    } catch (err) {
      console.warn('Cycle carousel boot', err);
    }
  });
})();


/* --- Flush DOM-ready initialization queue in deterministic order --- */
(function __flushLedgerDOMReady() {
  const runAll = () => {
    while (__ledgerReadyQueue.length) {
      const fn = __ledgerReadyQueue.shift();
      try {
        fn();
      } catch (err) {
        console.error('[Capital Ledger Boot]', err);
      }
    }
  };
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', runAll, { once: true });
  } else {
    runAll();
  }
})();

