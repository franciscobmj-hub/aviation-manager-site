/* G3000 PRIME, PC-12 PRO Pilot's Guide 190-03021-01 Rev. A, printed pp. 168–173. */
(() => {
  'use strict';
  const key = 'pc12.nav-aux.v1';
  const refs = {'ADF/DME':188, 'ADF/DME Tuning':188, ADF:189, DME:193};
  const modes = ['ANT','ADF','ADF/BFO','ANT/BFO'];
  const pairs = {DME1A:'NAV1', DME1B:'NAV2'};
  const tabs = ['Recent','Nearest','Destination','Flight Plan','Presets'];
  const fixedStations = [
    {id:'TBR',airport:'SBBR',adf:'335.0',nav:'113.00',dx:6,dy:3,elevation:3400},
    {id:'TGO',airport:'SBGO',adf:'410.5',nav:'115.50',dx:-4,dy:2,elevation:2400}
  ];
  const state = {
    adf:{active:'335.0',standby:'410.5',mode:'ADF',volume:50,monitor:false},
    DME1A:{mode:'NAV1',frequency:'113.00',volume:50,monitor:false},
    DME1B:{mode:'NAV2',frequency:'115.50',volume:50,monitor:false},recent:[],presets:[]
  };
  const wrap = n => (n % 360 + 360) % 360;
  const frequency = raw => {
    const s = String(raw).trim().replace(',','.');
    if (!/^\d{3,4}(\.\d)?$/.test(s)) return null;
    const n = Number(s);
    return n>=190 && n<=1799.5 && Number.isInteger(n*2) ? n.toFixed(1) : null;
  };
  function load(record){
    try {
      const saved=record||JSON.parse(localStorage.getItem(key)||'null');if(!saved)return;
      for(const field of ['active','standby'])state.adf[field]=frequency(saved.adf?.[field])||state.adf[field];
      if(modes.includes(saved.adf?.mode))state.adf.mode=saved.adf.mode;
      for(const id of Object.keys(pairs)){
        const item=saved[id];if(!item)continue;
        if([pairs[id],'HOLD'].includes(item.mode))state[id].mode=item.mode;
        if(/^1(?:0[8-9]|1[0-7])\.\d{2}$/.test(item.frequency))state[id].frequency=item.frequency;
      }
      for(const id of ['adf',...Object.keys(pairs)])if(Number.isFinite(saved[id]?.volume))state[id].volume=Math.max(0,Math.min(100,saved[id].volume));
      for(const id of ['recent','presets'])if(Array.isArray(saved[id]))state[id]=[...new Set(saved[id].map(frequency).filter(Boolean))].slice(0,30);
    }catch{}
  }
  function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{}}
  load();
  function syncNav(){
    let changed=false;
    for(const [id,nav] of Object.entries(pairs)){
      const f=globalThis.AvionicsApp?.state?.[nav.toLowerCase()]?.active;
      if(state[id].mode!== 'HOLD' && Number.isFinite(Number(f)) && f && Number(f)>=108 && Number(f)<=117.95){
        const next=Number(f).toFixed(2);if(next!==state[id].frequency){state[id].frequency=next;changed=true;}
      }
    }
    if(changed)save();
  }
  function stationGeometry(){
    const fly=globalThis.FlightSuite?.state?.(), own=fly?.position, av=globalThis.AvionicsApp?.state||{};
    return fixedStations.map(s=>{
      const anchor=fly?.points?.find(p=>p.id===s.airport);
      if(!anchor||!own||!Number.isFinite(own.x+own.y))return {...s};
      const dx=anchor.x+s.dx-own.x,dy=anchor.y+s.dy-own.y,distance=Math.hypot(dx,dy);
      const bearing=wrap(Math.atan2(dx,-dy)*180/Math.PI),mag=wrap(bearing-(fly.magneticVariation??0));
      const rel=Number.isFinite(av.actualHeading)?wrap(mag-av.actualHeading):null;
      const slant=Number.isFinite(av.actualAltitude)?Math.hypot(distance,(av.actualAltitude-s.elevation)/6076.12):null;
      return {...s,distance,slant,bearingTrue:bearing,bearingMag:mag,relativeBearing:rel};
    });
  }
  function indications(){
    syncNav();const stations=stationGeometry();
    const tuned=stations.find(s=>s.adf===state.adf.active && Number.isFinite(s.distance)&&s.distance<=120);
    const pointer=Boolean(tuned&&tuned.distance>.01&&state.adf.mode.startsWith('ADF'));
    const result={adf:{frequency:state.adf.active,ident:tuned?.id||null,bearingTrue:pointer?tuned.bearingTrue:null,bearingMag:pointer?tuned.bearingMag:null,relativeBearing:pointer?tuned.relativeBearing:null,mode:state.adf.mode}};
    for(const id of Object.keys(pairs)){
      const receiver=state[id],station=stations.find(s=>s.nav===receiver.frequency&&Number.isFinite(s.distance)&&s.distance<=120);
      result[id]={source:pairs[id],mode:receiver.mode,frequency:receiver.frequency,ident:station?.id||null,distanceNm:station?.slant??null};
    }
    return result;
  }
  let view=null,timer=null,audioContext=null;
  const playing=new Set();
  const code={T:'-',B:'-...',R:'.-.',G:'--.',O:'---'};
  function stopAudio(){for(const osc of playing){try{osc.stop();}catch{}}playing.clear();}
  function enableAudio(){try{const Audio=window.AudioContext||window.webkitAudioContext;if(Audio){audioContext ||= new Audio();audioContext.resume().catch(()=>{});}}catch{}}
  function signal(receiver,id){
    if(!id||!receiver.monitor||receiver.volume<=0||audioContext?.state!=='running')return;
    const ctx=audioContext,unit=.075;
    let when=ctx.currentTime+.02;
    function tone(start,length,hz,strength){
      const osc=ctx.createOscillator(),gain=ctx.createGain();osc.frequency.value=hz;gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(receiver.volume/100*strength,start+.006);gain.gain.setValueAtTime(receiver.volume/100*strength,start+length-.006);gain.gain.linearRampToValueAtTime(0,start+length);
      osc.connect(gain);gain.connect(ctx.destination);playing.add(osc);osc.onended=()=>{playing.delete(osc);osc.disconnect();gain.disconnect();};osc.start(start);osc.stop(start+length);
    }
    for(const letter of id){for(const mark of code[letter]||''){const len=mark==='-'?unit*3:unit;tone(when,len,receiver===state.adf?660:980,.15);when+=len+unit;}when+=2*unit;}
    if(receiver===state.adf&&receiver.mode.endsWith('/BFO'))tone(when,unit*4,460,.07);
  }
  const dormant = v => !v?.root.isConnected || Boolean(v.root.closest('dialog')&&!v.root.closest('dialog').open);
  function sound(v){if(dormant(v))return;const info=indications();for(const id of ['adf',...Object.keys(pairs)])signal(state[id],info[id].ident);v.nextId=Date.now()+9000;}
  function clearView(){if(timer!==null)clearInterval(timer);timer=null;stopAudio();view=null;}
  function node(p,tag,css,txt){const e=document.createElement(tag);if(css)e.className=css;if(txt!==undefined)e.textContent=txt;p.append(e);return e;}
  function button(p,label,fn,pressed){const b=node(p,'button','rp-button'+(pressed?' rp-on':''),label);b.type='button';if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));b.onclick=fn;return b;}
  const row=p=>node(p,'div','rp-row');
  const degree = v => Number.isFinite(v)?String(Math.round(v)%360).padStart(3,'0')+'°':'—';
  function emit(){save();window.dispatchEvent(new CustomEvent('navaux-change',{detail:indications()}));}
  function remember(f){state.recent=[f,...state.recent.filter(n=>n!==f)].slice(0,30);}
  function apply(v,transfer){
    const f=frequency(v.draft);if(!f){v.message='Informe de 190,0 a 1799,5 kHz, em passos de 0,5 kHz.';update(v);return;}
    if(transfer){state.adf.standby=state.adf.active;state.adf.active=f;}else state.adf.standby=f;
    remember(f);v.page='main';v.message=transfer?'Frequência transferida para ACTV.':'Frequência inserida em STBY.';emit();draw(v);stopAudio();sound(v);
  }
  function entry(v){v.page='keypad';v.draft=state.adf.standby;v.fresh=true;v.message='';draw(v);}
  function choose(v,f){v.draft=f;v.fresh=true;v.page='keypad';v.message='Confirme com Enter ou Transfer.';draw(v);}
  function volume(p,v,id){
    const receiver=state[id],box=row(p);
    const toggle=button(box,'Áudio '+id.toUpperCase(),()=>{receiver.monitor=!receiver.monitor;enableAudio();stopAudio();emit();draw(v);sound(v);},receiver.monitor);
    toggle.setAttribute('aria-label','Monitorar áudio '+id.toUpperCase());
    const label=node(box,'label','rp-field','Volume '+id.toUpperCase());
    const range=node(label,'input');range.type='range';range.min='0';range.max='100';range.value=receiver.volume;
    const read=node(box,'output','',receiver.volume+'%');
    range.oninput=()=>{receiver.volume=Number(range.value);read.textContent=receiver.volume+'%';stopAudio();emit();};range.onchange=()=>{enableAudio();sound(v);};
  }
  function update(v){
    if(!v||dormant(v))return;
    const live=indications();if(v.messageNode)v.messageNode.textContent=v.message;
    if(v.adfLive){const a=live.adf;v.adfLive.textContent=(a.ident?'ID '+a.ident:'Sem sinal de estação do exercício')+(a.mode.startsWith('ADF')?' · Marcação relativa '+degree(a.relativeBearing):' · Ponteiro oculto em ANT');}
    for(const [id,line] of Object.entries(v.dmeLive)){const d=live[id];line.textContent=d.frequency+' MHz · '+(d.ident||'—')+' · DME '+(d.distanceNm===null?'—':d.distanceNm.toFixed(1))+' NM';}
  }
  function main(v){
    const p=v.root;
    const controls=row(p);
    for(const id of ['ADF',...Object.keys(pairs)])button(controls,id,()=>{v.selected=id;v.page='main';v.message='';draw(v);},v.selected===id);
    if(v.selected==='ADF'){
      const buttons=row(p);
      button(buttons,'ADF ACTV '+state.adf.active+' kHz',()=>{const prev=state.adf.active;state.adf.active=state.adf.standby;state.adf.standby=prev;remember(state.adf.active);emit();draw(v);stopAudio();sound(v);});
      button(buttons,'ADF STBY '+state.adf.standby+' kHz',()=>entry(v));
      button(buttons,'ADF Mode '+state.adf.mode,()=>{v.page='modes';draw(v);});volume(p,v,'adf');v.adfLive=node(p,'output','rp-note');
    }else{
      const id=v.selected;
      button(row(p),id+' Mode '+state[id].mode,()=>{syncNav();state[id].mode=state[id].mode==='HOLD'?pairs[id]:'HOLD';syncNav();emit();draw(v);});
      volume(p,v,id);v.dmeLive[id]=node(p,'output','rp-note');
      node(p,'small','rp-note','A indicação usa a frequência VHF NAV pareada. HOLD conserva a última frequência desse canal.');
    }
  }
  function keypad(v){
    node(v.root,'strong','','ADF Standby');const wrap=row(v.root),label=node(wrap,'label','rp-field','Frequência · kHz');
    const input=node(label,'input');input.type='text';input.inputMode='decimal';input.maxLength=6;input.value=v.draft;input.autocomplete='off';
    input.oninput=()=>{v.draft=input.value;v.fresh=false;};input.onfocus=()=>input.select();input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();apply(v,false);}};
    const edit=d=>{let s=v.fresh?'':v.draft;if(d==='⌫'){s=v.fresh?v.draft:s;s=s.slice(0,-1);}else if(d==='.'&&s.includes('.'))return;else if(s.length<6)s+=d;v.fresh=false;v.draft=s;input.value=s;};
    const quick=row(v.root);for(const station of stationGeometry().filter(s=>Number.isFinite(s.distance)).sort((a,b)=>a.distance-b.distance).slice(0,3))button(quick,station.id+' '+station.adf,()=>choose(v,station.adf));
    const body=node(v.root,'div','rp-body'),digits=node(body,'div','rp-grid'),actions=node(body,'div','rp-actions');
    for(const d of ['1','2','3','4','5','6','7','8','9','.','0','⌫'])button(digits,d,()=>edit(d));
    button(actions,'Find',()=>{v.page='find';v.find='Recent';draw(v);});button(actions,'Transfer',()=>apply(v,true));button(actions,'Enter',()=>apply(v,false));
  }
  function find(v){
    const bar=row(v.root);for(const name of tabs)button(bar,name,()=>{v.find=name;draw(v);},v.find===name);
    const results=node(v.root,'div','rp-find');
    if(v.find==='Recent'||v.find==='Presets'){
      const values=v.find==='Recent'?state.recent:state.presets;
      if(v.find==='Presets')button(results,'Salvar STBY nos presets',()=>{const f=state.adf.standby;state.presets=[f,...state.presets.filter(x=>x!==f)].slice(0,30);emit();draw(v);});
      for(const f of values)button(results,f+' kHz',()=>choose(v,f));if(!values.length)node(results,'small','rp-note','Nenhuma frequência nesta lista.');
    }else{
      const route=globalThis.FlightSuite?.state?.().route||[];let list=stationGeometry();
      if(v.find==='Nearest')list=list.filter(s=>Number.isFinite(s.distance)).sort((a,b)=>a.distance-b.distance);
      if(v.find==='Destination')list=list.filter(s=>s.airport===route.at(-1));
      if(v.find==='Flight Plan')list=list.filter(s=>route.includes(s.airport)).sort((a,b)=>route.indexOf(a.airport)-route.indexOf(b.airport));
      for(const s of list)button(results,s.id+' · '+s.airport+' · '+s.adf+' kHz'+(s.distance===undefined?'':' · '+s.distance.toFixed(1)+' NM'),()=>choose(v,s.adf));
      if(!list.length)node(results,'small','rp-note','Nenhuma estação de treino nesta seleção.');
    }
  }
  function draw(v){
    v.root.replaceChildren();v.adfLive=null;v.dmeLive={};
    const head=row(v.root);node(head,'strong','','Audio & Radios / NAV');
    if(v.page!=='main')button(head,'Voltar',()=>{v.page=v.page==='find'?'keypad':'main';v.message='';draw(v);});
    if(v.page==='main')main(v);
    if(v.page==='keypad')keypad(v);
    if(v.page==='find')find(v);
    if(v.page==='modes'){node(v.root,'strong','','ADF Mode');const bar=row(v.root);for(const mode of modes)button(bar,mode,()=>{state.adf.mode=mode;v.page='main';emit();draw(v);stopAudio();sound(v);},state.adf.mode===mode);}
    v.messageNode=node(v.root,'output','rp-status');v.messageNode.setAttribute('role','status');
    node(v.root,'small','rp-note','ADF opcional. TBR e TGO são estações fictícias com alcance de treino de 120 NM. O DME usa distância inclinada.');
    const link=node(v.root,'a','native-ref','Pilot’s Guide · pp. 168–173 ↗');link.href='assets/pilots-guide.pdf#page='+refs[v.selected==='ADF'?'ADF':'DME'];link.target='_blank';link.rel='noopener';update(v);
  }
  function mount(host,initial='ADF'){
    clearView();host.replaceChildren();const root=node(host,'section','radio-pad');
    view={root,selected:initial==='DME'||initial==='DME1A'?'DME1A':initial==='DME1B'?'DME1B':'ADF',page:'main',message:'',nextId:Date.now()+9000};
    draw(view);timer=setInterval(()=>{if(dormant(view)){clearView();return;}update(view);if(Date.now()>=view.nextId)sound(view);},500);
    return view;
  }
  window.addEventListener('avionics-change',()=>{syncNav();if(view)update(view);});
  function restore(record){
    if(!record?.adf||!frequency(record.adf.active)||!frequency(record.adf.standby))return false;
    load(record);for(const id of ['adf',...Object.keys(pairs)])state[id].monitor=Boolean(record[id]?.monitor);
    syncNav();emit();if(view)draw(view);return true;
  }
  globalThis.NavAux=Object.freeze({mount,state,refs,indications,restore,stations:stationGeometry});
})();
