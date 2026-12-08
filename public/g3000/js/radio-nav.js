/* Synthetic radio field for the familiarization simulator. No operational navaid data. */
(() => {
  'use strict';
  const rad=Math.PI/180,feetPerNm=6076.12,receivers=['NAV1','NAV2'];
  const wrap=n=>(n%360+360)%360, clamp=n=>Math.max(-2,Math.min(2,n));
  const state={courses:{NAV1:90,NAV2:270},courseFrequencies:{NAV1:null,NAV2:null}};
  const refs={'NAV Receivers':178,'NAV Radio':178,'HSI':112};
  // TBR and TGO are co-located with the existing synthetic DME/ADF stations.
  const stations=[
    {kind:'VOR',ident:'TBR',frequency:'113.00',airport:'SBBR',east:6,south:3},
    {kind:'VOR',ident:'TGO',frequency:'115.50',airport:'SBGO',east:-4,south:2},
    {kind:'LOC',ident:'IBRL',frequency:'108.10',airport:'SBBR',runway:'11L'},
    {kind:'LOC',ident:'IBRR',frequency:'108.30',airport:'SBBR',runway:'29R'},
    {kind:'LOC',ident:'IGOA',frequency:'109.10',airport:'SBGO',runway:'14'},
    {kind:'LOC',ident:'IGOB',frequency:'109.30',airport:'SBGO',runway:'32'}
  ];
  let library=null,activeView=null,viewTimer=null;
  function buildCatalog(){
    if(library)return library;
    const airports=globalThis.FlightSuite?.scenery?.().airports;if(!airports)return [];
    library=stations.map(row=>{
      const a=airports.find(item=>item.id===row.airport);
      if(!a)return null;
      if(row.kind==='VOR')return {...row,x:a.x+row.east,y:a.y+row.south};
      const r=a.runways.find(item=>item.id===row.runway);
      return r?{...row,x:r.x,y:r.y,courseTrue:r.trueHeading,elevationFt:r.elevationFt}:null;
    }).filter(Boolean);
    return library;
  }
  const catalog=()=>buildCatalog().map(s=>({...s}));
  const changed=()=>window.dispatchEvent(new CustomEvent('radio-nav-change',{detail:{courses:{...state.courses}}}));
  function setCourse(receiver,course){
    if(!receivers.includes(receiver)||!Number.isFinite(course))return false;
    state.courses[receiver]=wrap(Math.round(course));
    state.courseFrequencies[receiver]=globalThis.AvionicsApp?.state?.[receiver.toLowerCase()]?.active??null;
    changed();return true;
  }
  function restore(saved){
    const courses=saved?.courses;if(!courses||!receivers.every(id=>Number.isInteger(courses[id])&&courses[id]>=0&&courses[id]<360))return false;
    Object.assign(state.courses,{NAV1:courses.NAV1,NAV2:courses.NAV2});
    for(const id of receivers)state.courseFrequencies[id]=typeof saved.courseFrequencies?.[id]==='string'?saved.courseFrequencies[id]:null;
    changed();return true;
  }
  function tuneApproach(airport,runway,receiver='NAV1'){
    const s=buildCatalog().find(s=>s.kind==='LOC'&&s.airport===airport&&s.runway===runway);
    if(!s||!receivers.includes(receiver)||!globalThis.AvionicsApp?.act)return false;
    AvionicsApp.act('frequency',{radio:receiver,value:s.frequency,transfer:true});return true;
  }
  function signal(receiver,opts={}){
    if(!receivers.includes(receiver))return null;
    const av=globalThis.AvionicsApp?.state,frequency=av?.[receiver.toLowerCase()]?.active??null,selected=state.courses[receiver];
    const station=buildCatalog().find(s=>s.frequency===frequency);
    const flight=opts.flight??(opts.position?null:globalThis.FlightSuite?.state?.());
    const pos=opts.position??flight?.position,variation=opts.variation??flight?.magneticVariation??-21;
    const altitude=Number.isFinite(opts.altitudeFt)?opts.altitudeFt:av?.actualAltitude;
    const isLoc=station?.kind==='LOC',courseTrue=isLoc?station.courseTrue:wrap(selected+variation),beamMag=isLoc?wrap(courseTrue-variation):selected;
    const courseMag=isLoc&&state.courseFrequencies[receiver]!==frequency?beamMag:selected;
    const result={receiver,frequency,kind:station?.kind||null,ident:null,valid:false,toFrom:null,courseMag,courseTrue,bearingMag:null,bearingTrue:null,radialMag:null,crossTrackNm:null,deviationDots:null,alongTrackNm:null,distanceNm:null,glideslope:null,airport:station?.airport??null,runway:station?.runway??null,reason:'Frequência sem estação de treino'};
    if(!station||!pos||!Number.isFinite(pos.x+pos.y))return result;
    const bus=globalThis.AirframeSim?.buses?.();
    if(bus&&!(receiver==='NAV1'?bus.essential:bus.main)){result.reason='Receptor sem alimentação';return result;}
    const dx=pos.x-station.x,dy=pos.y-station.y,along=-dx*Math.sin(courseTrue*rad)+dy*Math.cos(courseTrue*rad),cross=dx*Math.cos(courseTrue*rad)+dy*Math.sin(courseTrue*rad),distance=Math.hypot(dx,dy);
    const locAngle=Math.atan2(cross,along)/rad;
    // The training front course has no back-course, DME-derived localizer, or remote signal outside the modeled sector.
    const valid=isLoc?along>.04&&along<=18&&Math.abs(locAngle)<=15:distance>.10&&distance<=120;
    if(!valid){result.reason=isLoc?'Fora do setor frontal de treino':'Fora da cobertura ou sobre a estação';return result;}
    Object.assign(result,{valid:true,ident:station.ident,crossTrackNm:cross,alongTrackNm:along,distanceNm:distance,reason:'Sinal recebido'});
    if(!isLoc){
      result.bearingTrue=wrap(Math.atan2(-dx,dy)/rad);result.bearingMag=wrap(result.bearingTrue-variation);result.radialMag=wrap(result.bearingMag+180);
      result.toFrom=along>=0?'TO':'FROM';const angular=Math.asin(Math.max(-1,Math.min(1,cross/distance)))/rad;
      result.deviationDots=clamp(-2*angular/10);return result;
    }
    result.deviationDots=clamp(-2*locAngle/2.5);
    const targetAltitudeFt=station.elevationFt+50+Math.tan(3*rad)*along*feetPerNm;
    const gsValid=along<=12&&along>.1&&Math.abs(locAngle)<5&&Number.isFinite(altitude)&&altitude>=station.elevationFt-100;
    const verticalAngle=Number.isFinite(altitude)?Math.atan2(altitude-station.elevationFt-50,along*feetPerNm)/rad:null;
    result.glideslope={valid:gsValid,targetAltitudeFt,deviationDots:gsValid?clamp(2*(3-verticalAngle)/.7):null};return result;
  }
  function signals(opts={}){
    const flight=opts.flight??(opts.position?null:globalThis.FlightSuite?.state?.());
    const options={...opts,flight};return {NAV1:signal('NAV1',options),NAV2:signal('NAV2',options)};
  }
  const node=(parent,tag,cls='',label)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(label!==undefined)e.textContent=label;parent.append(e);return e;};
  const button=(p,label,fn,chosen)=>{const b=node(p,'button','rp-button'+(chosen?' rp-on':''),label);b.type='button';if(chosen!==undefined)b.setAttribute('aria-pressed',String(chosen));b.onclick=fn;return b;};
  const row=p=>node(p,'div','rp-row');
  const formatCourse=n=>String(Math.round(n)%360||360).padStart(3,'0')+'°';
  function update(v,force=false){
    if(!v.root.isConnected)return;
    const s=signal(v.id),av=globalThis.AvionicsApp?.state?.[v.id.toLowerCase()];if(!s||!av)return;
    v.readout.textContent='ACTV '+av.active+' MHz / STBY '+av.standby+' MHz';
    const status=s.valid?s.kind+' · '+s.ident+' · '+s.airport+(s.runway?' RWY '+s.runway:''):s.reason;
    v.signal.textContent=status;
    v.cdi.textContent=s.valid?'CRS '+formatCourse(s.courseMag)+'M · '+(s.toFrom||'LOC')+' · CDI '+direction(s.deviationDots,'esquerda','direita'): 'CDI —';
    v.detail.textContent=s.valid&&s.kind==='VOR'?'Marcação '+formatCourse(s.bearingMag)+'M · Radial '+formatCourse(s.radialMag)+'M':s.glideslope?.valid?'GS '+direction(s.glideslope.deviationDots,'abaixo','acima')+' · Perfil '+Math.round(s.glideslope.targetAltitudeFt)+' ft MSL':s.kind==='LOC'?'GS —':'';
    v.direct.disabled=!s.valid||s.kind!=='VOR';
    if(force||document.activeElement!==v.course)v.course.value=Math.round(s.courseMag)%360;
    v.message.textContent=v.status||'';
  }
  function direction(d,neg,pos){return Math.abs(d)<.05?'centrado':Math.abs(d).toFixed(1)+' dots '+(d<0?neg:pos);}
  function render(v){
    const root=v.root;root.replaceChildren();node(root,'strong','','NAV Receivers');const tabs=row(root);
    for(const id of receivers)button(tabs,id,()=>{v.id=id;v.status='';render(v);},v.id===id);
    v.readout=node(root,'output','rp-readout');
    const select=row(root),lab=node(select,'label','rp-field','Lista de estações de treino'),list=node(lab,'select');
    for(const s of buildCatalog()){const suffix=s.kind==='LOC'?' RWY '+s.runway:'';list.add(new Option(s.ident+' · '+s.kind+' '+s.airport+suffix+' · '+s.frequency,s.frequency));}
    const tuning=row(root),inputLabel=node(tuning,'label','rp-field','Frequência · MHz'),input=node(inputLabel,'input');
    input.type='text';input.inputMode='decimal';input.maxLength=7;
    input.value=AvionicsApp.state[v.id.toLowerCase()].standby;
    list.onchange=()=>{input.value=list.value;};button(select,'Usar frequência',()=>{input.value=list.value;});
    function tune(transfer){try{AvionicsApp.act('frequency',{radio:v.id,value:input.value,transfer});v.status=transfer?'Frequência transferida para ACTV.':'Frequência em STBY.';}catch(e){v.status=e.message;}update(v);}
    button(tuning,'Enter STBY',()=>tune(false));button(tuning,'Transfer',()=>tune(true));
    button(tuning,'ACTV ↔ STBY',()=>{AvionicsApp.act('swap',{radio:v.id});input.value=AvionicsApp.state[v.id.toLowerCase()].standby;v.status='Frequências trocadas.';update(v);});
    const adjust=row(root),label=node(adjust,'label','rp-field','CRS · °M');v.course=node(label,'input');v.course.type='number';v.course.min='0';v.course.max='360';
    function enterCourse(){const n=Number(v.course.value);if(!v.course.value||!Number.isInteger(n)||n<0||n>360){v.status='Informe um curso entre 000 e 360°M.';update(v);return;}setCourse(v.id,n);v.status='Curso selecionado.';update(v,true);}
    v.course.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();enterCourse();}};
    v.down=button(adjust,'CRS −',()=>{setCourse(v.id,state.courses[v.id]-1);update(v,true);});v.up=button(adjust,'CRS +',()=>{setCourse(v.id,state.courses[v.id]+1);update(v,true);});v.apply=button(adjust,'Set Course',enterCourse);
    v.direct=button(adjust,'Curso direto ao VOR',()=>{const s=signal(v.id);if(Number.isFinite(s.bearingMag)){setCourse(v.id,s.bearingMag);update(v,true);}});
    v.signal=node(root,'strong');v.cdi=node(root,'output','rp-note');v.detail=node(root,'output','rp-note');v.message=node(root,'output','rp-status');v.message.setAttribute('role','status');
    node(root,'small','rp-note','TBR e TGO representam estações VOR/DME fictícias. As quatro frequências de localizador, os setores de recepção e a rampa de 3° pertencem ao exercício.');
    const a=node(root,'a','native-ref','Pilot’s Guide · NAV, pp. 158–167 ↗');a.href='assets/pilots-guide.pdf#page=178';a.target='_blank';a.rel='noopener';update(v,true);
  }
  function mount(host,requested='NAV1'){
    clearInterval(viewTimer);host.replaceChildren();const v={root:node(host,'section','radio-pad'),id:requested==='NAV2'?'NAV2':'NAV1',status:''};activeView=v;render(v);
    viewTimer=setInterval(()=>{if(!v.root.isConnected||v.root.closest('dialog')&&!v.root.closest('dialog').open){clearInterval(viewTimer);activeView=null;}else update(v);},300);return v;
  }
  window.addEventListener('avionics-change',()=>{if(activeView)update(activeView);});
  globalThis.RadioNav=Object.freeze({state,refs,setCourse,restore,tuneApproach,catalog,signal,signals,mount});
})();
