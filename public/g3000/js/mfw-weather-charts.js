/* MFW touch controls, Pilot's Guide Rev. A, figures 6-84 to 6-88 and 8-5 to 8-11. */
globalThis.MfwWeatherCharts=(()=>{
  'use strict';
  function element(parent,tag,className,label){
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(label!==undefined)node.textContent=label;
    parent.append(node);
    return node;
  }
  function place(node,box){
    Object.assign(node.style,{left:box.x+'px',top:box.y+'px',width:box.w+'px',height:box.h+'px'});
  }
  function button(parent,label,run,options={}){
    const b=element(parent,'button',options.className);
    b.type='button';
    b.setAttribute('aria-label',options.name||label);
    element(b,'span','',label);
    if(options.value!==undefined)element(b,'strong','',options.value);
    if(options.selected!==undefined){
      b.setAttribute('aria-pressed',String(options.selected));
      b.classList.toggle('mpm-selected',options.selected);
    }
    if(options.lamp!==undefined){
      b.setAttribute('aria-pressed',String(options.lamp));element(b,'i',options.lamp?'lit':'');
    }
    b.disabled=Boolean(options.disabled);
    b.onclick=run;
    return b;
  }
  function paneMenu(host,box,display,opener,title,render){
    host.querySelector('.map-pane-menu-layer')?.remove();
    const layer=element(host,'div','map-pane-menu-layer mfw-pane-layer');
    place(layer,box);layer.dataset.display=display;
    const panel=element(layer,'section','map-pane-menu');
    panel.setAttribute('role','dialog');
    let page=title;
    function close(){layer.remove();if(opener?.isConnected)opener.focus({preventScroll:true});}
    function back(){if(page===title)close();else show(title);}
    layer.onpointerdown=event=>{event.stopPropagation();if(event.target===layer)close();};
    layer.onkeydown=event=>{if(event.key==='Escape'){event.stopPropagation();event.preventDefault();back();}};
    function show(next){
      const same=page===next,scroll=same?panel.querySelector('.mpm-body')?.scrollTop||0:0;
      const focus=same&&panel.contains(document.activeElement)?document.activeElement.getAttribute('aria-label'):null;
      page=next;panel.replaceChildren();panel.setAttribute('aria-label',page);
      const heading=element(panel,'div','mpm-heading');
      const backButton=button(heading,'↶',back,{name:'Back'});element(heading,'span','',page);
      const body=element(panel,'div','mpm-body');
      render(page,body,show,close);
      body.scrollTop=scroll;
      const nextFocus=focus&&Array.from(panel.querySelectorAll('button:not(:disabled)')).find(b=>b.getAttribute('aria-label')===focus);
      (nextFocus||backButton).focus({preventScroll:true});
    }
    show(title);
    return layer;
  }
  function openChartMenu(host,box,display,opener,hooks,state,notify){
    const menu='Charts Menu';
    return paneMenu(host,box,display,opener,menu,(page,body,show,close)=>{
      const set=(values)=>{Object.assign(state,values);notify();show(menu);};
      if(page==='Preferred Source'||page==='View'){
        const source=page==='Preferred Source',field=source?'source':'view';
        for(const value of source?['ChartView','FliteCharts']:['All','Plan','Header'])
          button(body,value,()=>set({[field]:value}),{selected:state[field]===value});
        return;
      }
      button(body,'Select Chart',()=>{close();hooks.open('Charts',{live:true});});
      button(body,'Load Procedure',null,{disabled:true});
      const pair=element(body,'div','mfw-menu-segment');
      button(pair,'↶',()=>set({bearing:(state.bearing+270)%360}),{name:'Rotate Left',disabled:!state.study});
      element(pair,'span','','Rotate');
      button(pair,'↷',()=>set({bearing:(state.bearing+90)%360}),{name:'Rotate Right',disabled:!state.study});
      for(const fit of ['Width','Height'])button(body,'Fit '+fit,()=>set({fit,zoom:1,x:0,y:0}),{disabled:!state.study});
      button(body,'View',()=>show('View'),{value:state.view,disabled:!state.study});
      button(body,'Preferred Source',()=>show('Preferred Source'),{value:state.source});
      button(body,'Show Airport Diagram On Landing',()=>set({diagramOnLanding:!state.diagramOnLanding}),{lamp:state.diagramOnLanding});
    });
  }
  function openRadarMenu(host,box,display,opener){
    const hz=globalThis.HazardApp,s=hz.state,prefs=hz.radarPrefs.GWX8000,menu='Onboard Radar Menu';
    let pendingMode='MAN';
    return paneMenu(host,box,display,opener,menu,(page,body,show)=>{
      function activate(mode){
        prefs.auto=mode==='Auto';
        hz.setControl('radarMode',mode==='STBY'?'Standby':s.radarMode==='Standby'||prefs.auto?'Weather':s.radarMode);
        show(menu);
      }
      if(page==='Radar Activation'){
        element(body,'p','mfw-radar-caution','CAUTION: Activating radar on ground. Read and follow all safety precautions. Continue activating radar?');
        const actions=element(body,'div','mfw-menu-segment');
        button(actions,'Cancel',()=>show(menu));button(actions,'OK',()=>activate(pendingMode));
        return;
      }
      const standby=s.radarMode==='Standby',automatic=!standby&&prefs.auto;
      element(body,'div','mfw-mode-label','Mode');const modes=element(body,'div','mfw-menu-segment');
      const active=standby?'STBY':automatic?'Auto':'MAN';
      for(const mode of ['STBY','Auto','MAN'])button(modes,mode,()=>{
        if(mode!=='STBY'&&standby&&globalThis.FlightDeck?.state?.onGround!==false){pendingMode=mode;show('Radar Activation');}
        else activate(mode);
      },{selected:mode===active});
      const controls=element(body,'div','mfw-menu-segment');
      button(controls,'Controls',()=>{
        prefs.controls=!prefs.controls;window.dispatchEvent(new CustomEvent('panel-static-change'));show(menu);
      },{lamp:!standby&&!automatic&&prefs.controls,disabled:standby||automatic});
      button(controls,'Vertical WX',null,{disabled:true});
      button(body,'Display Mode',()=>{
        hz.setControl('radarMode',s.radarMode==='Ground Map'?'Weather':'Ground Map');show(menu);
      },{value:s.radarMode==='Ground Map'?'GND Map':'Weather',disabled:standby||automatic});
      for(const label of ['Turbulence','WX WATCH','Map Settings'])button(body,label,null,{disabled:true});
    });
  }
  function bindPaneRadar(surface,host,box){
    if(!surface||box.w<=0||box.h<=0)return;
    const hz=globalThis.HazardApp,prefs=hz.radarPrefs.GWX8000,s=hz.state;
    globalThis.FlightSuite?.bindMapRange(surface,step=>{
      const n=hz.wxRanges.indexOf(s.radarRange)+step;
      if(n>=0&&n<hz.wxRanges.length)hz.setControl('radarRange',hz.wxRanges[n]);
    });
    const root=element(host,'div','mfw-radar-controls');place(root,box);
    const adjust=(key,direction)=>hz.setControl(key,s[key]+direction);
    function adjuster(key,label,step,min,max){
      const group=element(root,'div','mfw-radar-adjust mfw-'+key);
      const up=button(group,'▲',()=>adjust(key,step),{name:label+' up'});
      element(group,'span','',label);const value=element(group,'output');
      const cal=key==='gain'?button(group,'CAL',()=>hz.setControl('cal',true),{name:'Calibrated gain'}):null;
      const down=button(group,'▼',()=>adjust(key,-step),{name:label+' down'});
      return ()=>{
        up.disabled=s[key]>=max;down.disabled=s[key]<=min;
        value.textContent=key==='gain'?s.gain.toFixed(1):Math.abs(s.tilt).toFixed(2)+'°'+(s.tilt<0?' DN':s.tilt>0?' UP':'');
        if(cal)cal.hidden=s.cal;
      };
    }
    const tilt=adjuster('tilt','Tilt',.25,-15,15),gain=adjuster('gain','Gain',1,-3,3);
    const sector=element(root,'div','mfw-radar-sector');
    const toggle=button(sector,'Sector',()=>hz.setControl('sector',s.sector===40?90:40));
    const left=button(sector,'◀',()=>adjust('azimuth',-2),{name:'Bearing left'});
    const bearing=element(sector,'span');
    const right=button(sector,'▶',()=>adjust('azimuth',2),{name:'Bearing right'});
    function refresh(){
      root.hidden=s.radarMode==='Standby'||prefs.auto||!prefs.controls;
      tilt();gain();toggle.setAttribute('aria-pressed',String(s.sector<90));
      left.disabled=s.azimuth<=-45+s.sector/2;right.disabled=s.azimuth>=45-s.sector/2;
      bearing.textContent='L Bearing R\n'+Math.abs(s.azimuth)+'°'+(s.azimuth<0?' L':s.azimuth>0?' R':'');
    }
    for(const existing of roots.keys())if(!existing.isConnected)roots.delete(existing);
    roots.set(root,refresh);refresh();
  }
  const roots=new Map();
  globalThis.addEventListener('panel-static-change',()=>{
    for(const [root,refresh] of roots)if(root.isConnected)refresh();else roots.delete(root);
  });
  return {openChartMenu,openRadarMenu,bindPaneRadar};
})();
