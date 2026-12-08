/* Pilot's Guide figures, keyed by printed figure number. Coordinates are relative to the deployed crop. */
globalThis.PanelScreens = (() => {
  'use strict';
  const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const figures=new Map(PanelFigures.map(f=>[f[0],f]));
  const providers=()=>[globalThis.FigureComms,globalThis.FigureSDU,globalThis.FigurePFD,globalThis.FigureExtra,globalThis.FigurePhysical].filter(Boolean);
  function descriptor(id){
    const definition=providers().find(p=>p.screens[id])?.screens[id];if(!definition)return;
    const face=globalThis.GuideDisplayBounds?.[id];
    return face&&!definition.face?{...definition,face}:definition;
  }
  const lookup=id=>figures.get(id);
  const inferred=new Map();
  const wordSearch=new Map();
  const num=(n,lo,hi)=>Number.isFinite(n)&&n>=lo&&n<=hi;
  function owner(id){
    if(['5-159','5-160','5-161','5-204','6-150'].includes(id))return 'MFD';
    if(['A-1','3-5','6-143','6-144'].includes(id))return 'PFD';
    if(globalThis.GuideFlightPlan?.has(id)||globalThis.GuideProcedures?.has(id)||globalThis.GuideDeparturePerf?.has(id))return 'SDU';
    if(globalThis.GuideLanding?.has(id)||globalThis.GuidePosition?.has(id))return 'SDU';
    const manual=descriptor(id)?.owner;if(manual)return manual;
    const name=lookup(id)?.[1]||'',m=name.toUpperCase();
    if(/\b(SDU|CNS BAR)\b/.test(m))return 'SDU';
    if(/\b(PFD|PFW|HSI|ADI)\b/.test(m))return 'PFD';
    if(/\b(MFD|MFW|EIS)\b/.test(m))return 'MFD';
    if(/GMC 730|AFCS CONTROLLER/.test(m))return 'GMC';
    if(['6-69','6-84','6-85','6-88','6-151','6-159','6-160','6-161','8-1','8-15','8-16','8-24','8-25'].includes(id))return 'MFD';
    if(id==='2-29')return 'PFD';
    if(id==='6-15'||[globalThis.GuideTimers,globalThis.GuideTrip,globalThis.GuideDatabases,globalThis.GuideInit,globalThis.GuideSettings,globalThis.GuideDatalink,globalThis.GuideFMS,globalThis.NativeSDU].some(module=>module?.has(id)))return 'SDU';
    return '';
  }
  const sections=ManualData.outline.filter(([level,title])=>level===1&&/^(Section [0-9]+|Appendix [A-Z])\b/i.test(title)).map(([,title,page])=>[page,title.split(' ')[1].toUpperCase()]);
  function chapter(id){
    if(!String(id).startsWith('U'))return String(id).split('-')[0];
    const page=lookup(id)?.[2];return sections.filter(([start])=>start<=page).at(-1)?.[1]||'';
  }
  const families={'1':'Sistema e displays','2':'Instrumentos de voo','3':'Motor e sistemas','4':'Áudio, comunicação e navegação','5':'Gerenciamento de voo','6':'Meteorologia, terreno e tráfego','7':'Controle automático','8':'Funções adicionais',A:'Anúncios e alertas',B:'Bases de dados'};
  function home(name){for(const p of providers())if(p.entries?.[name]&&lookup(p.entries[name]))return p.entries[name];return null;}
  function searchText(id){if(!wordSearch.has(id)){const f=lookup(id);wordSearch.set(id,normalize([id,f[1],owner(id),families[chapter(id)],...(descriptor(id)?.controls||[]).map(c=>c[0])].join(' ')));}return wordSearch.get(id);}
  function boxes(id){
    if(inferred.has(id))return inferred.get(id);
    const list=[];
    for(const [index,source] of providers().entries()){
      const previous=list.slice();
      for(const c of source.screens[id]?.controls||[]){
        const x=(c[1]+c[3])/2,y=(c[2]+c[4])/2;
        if(previous.some(a=>a.x<=x&&a.right>=x&&a.y<=y&&a.bottom>=y))continue;
        list.push({label:c[0],x:c[1],y:c[2],right:c[3],bottom:c[4],action:c[5],value:c[6],verified:true,source:index});
      }
    }
    // The same touch icon recurs in other original screenshots at different scales.
    for(const [label,x,y,right,bottom,action] of globalThis.FigureIcons?.[id]||[]){
      const cx=(x+right)/2,cy=(y+bottom)/2;
      if(list.some(c=>cx>=c.x-.003&&cx<=c.right+.003&&cy>=c.y-.003&&cy<=c.bottom+.003))continue;
      list.push({label,x,y,right,bottom,action,verified:true});
    }
    const valid=list.filter(c=>num(c.x,0,1)&&num(c.y,0,1)&&num(c.right,0,1)&&num(c.bottom,0,1)&&c.x<c.right&&c.y<c.bottom&&typeof c.action==='string'&&c.action!=='fig:'+id&&(!c.action.startsWith('fig:')||lookup(c.action.slice(4))));
    inferred.set(id,valid);return valid;
  }
  function coverage(id){
    const items=boxes(id);
    return !items.length?'reference':items.every(c=>['back','do:back'].includes(c.action))?'navigation':'controls';
  }
  function pane(id){
    if(['2-1','1-22','7-2'].includes(id))return 'PFD';
    if(id==='U54-1'||id==='5-204'||(owner(id)==='MFD'&&/^(6|8)-/.test(id)))return 'MFW';
    return null;
  }
  function surface(id,prefer){
    if(id==='6-15'&&['MFD','PPFD','CPFD'].includes(prefer))return prefer;
    const kind=owner(id);if(kind==='SDU')return ['CPFD','SDU2'].includes(prefer)?'SDU2':'SDU1';
    if(kind==='MFD')return pane(id)==='MFW'&&['PPFD','CPFD'].includes(prefer)&&globalThis.StudyApps?.windows[prefer]?.split?prefer:'MFD';if(kind==='PFD')return ['CPFD','SDU2'].includes(prefer)?'CPFD':'PPFD';
    return prefer||'SDU1';
  }
  function readings(id,hooks){
    const provider=providers().find(p=>p.screens[id]);
    const fields=[...(provider?.readouts?.(id,hooks)||[])];
    for(const c of boxes(id)){
      if(!c.value)continue;
      const value=providers()[c.source]?.read?.(c.value,hooks);
      if(value!=null&&value!=='')fields.push([String(value),c.x,c.y,c.right,c.bottom]);
    }
    return fields;
  }
  return {lookup,owner,surface,pane,home,boxes,coverage,readings,families,searchText,descriptor};
})();
