globalThis.PanelPractice=(()=>{
  'use strict';
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const byPage=new Map();
  for(const f of PanelFigures){if(!byPage.has(f[2]))byPage.set(f[2],[]);byPage.get(f[2]).push(f);}
  const key='pc12.prime.manual-steps.2';let memory={};try{memory=JSON.parse(localStorage.getItem(key))||{};}catch{}
  const store=()=>{try{localStorage.setItem(key,JSON.stringify(memory));}catch{}};
  const alias={'d':'direct to','directto':'direct to','timer msg':'timers messages','flightplan':'flight plan','standby':'stby','active':'actv','xpdr mode':'xpdr mode','ok':'ok'};
  const normal=s=>{const n=norm(s).replace(/\s+(button|key|tab)$/,'');return alias[n]||n;};
  function target(step,work){
    const label=normal(step[3]?.[0]);if(!label)return null;
    const exact=byPage.get(step[2])||[],others=PanelFigures.filter(f=>f[2]>=work.p&&f[2]<=work.e&&f[2]!==step[2]);
    for(const list of [exact,others]){
      for(const f of list){
        if(!NativeInstrument.reviewed(f[0]))continue;
        const areas=PanelScreens.boxes(f[0]).filter(c=>normal(c.label)===label);
        if(areas.length)return {f,areas};
      }
    }
    return null;
  }
  function related(page,module){
    const nearby=[],other=[];
    ManualData.workflows.forEach((w,id)=>{if(w.p<=page&&page<=w.e||w.s.some(s=>s[2]===page))nearby.push(id);else if(module&&globalThis.Coverage?.related(w.p,w.t)===module)other.push(id);});
    return {nearby,other};
  }
  const el=(p,tag,c,t)=>{const n=document.createElement(tag);if(c)n.className=c;if(t!=null)n.textContent=t;p.append(n);return n;};
  const btn=(p,t,fn)=>{const b=el(p,'button','smallbtn',t);b.type='button';b.onclick=fn;return b;};
  function list(parent,page,module){
    const groups=related(page,module);if(!groups.nearby.length&&!groups.other.length)return;
    const det=el(parent,'details','ps-list');el(det,'summary','',groups.nearby.length?'Procedimentos desta página ('+groups.nearby.length+')':'Procedimentos do módulo ('+groups.other.length+')');
    const area=el(det,'div','pp-procedures');det.addEventListener('toggle',()=>{
      if(!det.open||area.childElementCount)return;
      for(const id of groups.nearby.length?groups.nearby:groups.other)btn(area,ManualData.workflows[id].t,()=>Studio.openPractice(id));
    });
  }
  function mount(host,id,hooks){
    const work=ManualData.workflows[id];if(!work)return;
    let n=Number(memory[id])||0;
    if(n<0||n>work.s.length)n=0;
    function advance(next){n=Math.min(work.s.length,Math.max(0,next));memory[id]=n;store();render();}
    function render(){
      host.replaceChildren();const root=el(host,'section','ps-practice');
      el(root,'h3','',work.t);
      if(n>=work.s.length){el(root,'p','ps-feedback','Revisão das etapas concluída.');btn(root,'Repetir procedimento',()=>advance(0));return;}
      const step=work.s[n],t=target(step,work);
      const row=el(root,'div','ps-head');el(row,'span','ps-fig','Etapa '+(n+1)+' de '+work.s.length+' · Guia p. '+(step[2]-20));btn(row,'Página do guia',()=>hooks.reference(step[2]));
      el(root,'p','pp-step',step[1]);
      const nav=el(root,'div','ps-tools');
      if(t)btn(nav,'Operar '+t.areas[0].label,()=>hooks.step(id,t.f[0],t.areas[0].label));
      btn(nav,'Etapa anterior',()=>advance(n-1)).disabled=n===0;
      btn(nav,n+1===work.s.length?'Concluir revisão':'Continuar',()=>advance(n+1));
    }
    render();
  }
  return {mount,list,related,target};
})();
