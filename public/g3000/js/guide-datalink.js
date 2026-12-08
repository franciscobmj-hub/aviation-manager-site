/* Message selection and host-provided flight plans. Sources: Figs. 4-82,
   8-64, 8-72/73, and the route-clearance procedure on printed p. 341. */
globalThis.GuideDatalink=(()=>{
  'use strict';
  const names={'4-82':'Create Message','8-64':'Create New','8-72':'All Available Flight Plans','8-73':'All Available Flight Plans'};
  const mount=(host,id,hooks)=>NativeSDU.mountWindow(host,{...hooks,id,ownsTitle:true,title:names[id]},inner=>{
    const root=document.createElement('section');root.className='guide-setup-native guide-request';inner.append(root);
    let screen=names[id],dialog='',route=null,reason='',queried=false,selected=null;
    const state=globalThis.ExtraApps.state;
    const node=(p,tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;p.append(n);return n;};
    const key=(p,label,fn,v)=>{const k=node(p,'button',label);k.type='button';if(label==='↶'){const legend=globalThis.ManualSymbols?.controlLegend('Back');if(legend)k.innerHTML=legend;}if(v!=null)node(k,'strong',v);k.onclick=fn;return k;};
    const body=(p,label)=>node(p,'div',null,label||'gd-body');
    function reference(page){hooks.reference?.(page);}
    function back(){if(dialog)dialog='';else if(screen!==names[id])screen=names[id];else {hooks.back?.();return;}draw();}
    function cp(cmd){const result=FigureComms.dispatch(cmd,hooks,host);if(typeof result==='string')hooks.message?.(result);}
    function pop(name){dialog=name;draw();}
    function draw(){
      root.replaceChildren();const bar=node(root,'header',null,'gst-head');key(bar,'↶',back).setAttribute('aria-label','Back');node(bar,'span',screen);node(bar,'i');
      if(screen==='Create Message'){
        const grid=body(root,'gd-tiles');
        for(const label of ['Route','Lateral Offset','Vertical','Negotiation','Speed','Voice Contact','Free Text','Message Catalog','Emergency']){
          const b=key(grid,label,()=>{
            if(label==='Vertical'){cp('vertical');return;}if(label==='Free Text'){cp('cpText');return;}
            if(label==='Route'){screen='Create Request Route';draw();return;}
            // For message groups whose inner screens are not depicted in this guide, open the reference.
            reference(PanelScreens.lookup('4-82')[2]);
          });if(label==='Emergency')b.classList.add('gd-double');
        }
      }else if(screen==='Create Request Route'){
        const group=body(root,'gd-request');const r=body(group,'gst-line');key(r,'Route',()=>pop('Route'),route||'– – – –');key(r,'Reason',()=>pop('Reason'),reason||'None');
        key(group,'Send',()=>{
          const d=state.panelComms;if(!d||!route||state.cp!=='ready')return;
          const legs=route==='Active'?FlightSuite.state().route:NativeSDU.standbyRoute?.();if(!legs?.length)return;
          const message={id:++d.sequence,body:'Request route clearance '+legs.join(' ')+(reason?' · '+reason:''),status:'Sent',kind:'route'};
          d.threads.unshift(message);d.active=message.id;dispatchEvent(new CustomEvent('panel-static-change'));hooks.figure('4-89');
        }).disabled=!route||state.cp!=='ready';
      }else if(screen==='Create New'){
        const tiles=body(root,'gd-tiles');
        for(const [label,fn] of [['D-ATIS',()=>cp('acCompose|D-ATIS')],['Weather & NOTAMs',()=>hooks.figure('6-44')],['PDC / DCL',()=>cp('acCompose|PDC / DCL')],['Free Text',()=>cp('acCompose|Free Text')],['NAT Message',()=>cp('acCompose|NAT')],['Oceanic',()=>reference(776)],['Flight Plan Request',()=>pop('Flight Plan Request')],['AOC Reports',()=>reference(PanelScreens.lookup('8-64')[2])]]){
          key(tiles,label,fn).disabled=FigureComms.read('acEnabled',hooks)!=='Enabled';
        }
      }else{
        const group=body(root,'gd-planlist');
        // Available flight plans are supplied by an operator via ACARS. Only the
        // manual's demonstration figure has a preselected, documented example.
        if(id==='8-73'&&hooks.example){
          selected={id:'FP0002',from:'KIXD',to:'KORD'};
          key(group,selected.id,()=>pop('Flight Plan Request'),selected.from+' TO '+selected.to+' · Ready for Request');
        }
        if(queried)node(group,'output','Requesting flight plans');
        const footer=body(root,'gd-planfoot');node(footer,'small','Last Refresh '+(state.guideFlightPlanRefresh?new Date(state.guideFlightPlanRefresh).toISOString().slice(11,16)+'UTC':'––:––'));
        key(footer,'Refresh',()=>{state.guideFlightPlanRefresh=Date.now();queried=true;draw();});
      }
      if(!dialog)return;
      for(const child of root.children)child.inert=true;
      const shade=body(root,'gst-shade'),p=body(shade,'gst-popup');p.setAttribute('role','dialog');p.setAttribute('aria-label',dialog);
      const head=node(p,'header',null,'gst-head');key(head,'↶',back).setAttribute('aria-label','Back');node(head,'span',dialog);
      if(dialog==='Route'){for(const name of ['Active','Standby'])key(p,name,()=>{route=name;dialog='';draw();}).disabled=name==='Standby'&&!NativeSDU.standbyRoute?.()?.length;}
      else if(dialog==='Reason'){for(const val of ['None','Weather','Aircraft Performance','Pilot’s Discretion'])key(p,val,()=>{reason=val==='None'?'':val;dialog='';draw();});}
      else if(selected){key(p,'Request Flight Plan',()=>{state.acars.unshift('Flight Plan Request · '+selected.id);queried=true;dialog='';draw();});}
      else key(p,'View All Available Flight Plans',()=>hooks.figure('8-72'));
    }
    if(id==='8-73'&&hooks.example)dialog='Flight Plan Request';draw();
  });
  return {has:id=>Object.hasOwn(names,id),title:id=>names[id],mount};
})();
