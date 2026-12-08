/* Pilot’s Guide Rev. A, printed pp. 51–56, 81–82, 90 and 351–352. */
globalThis.GuideSettings=(()=>{
  'use strict';
  const names={'1-46':'System Setup','1-48':'System Setup','1-49':'Brightness','2-24':'System Setup'};
  const defaults=['Destination','Distance to Destination','ETE','Fuel Remaining','Endurance','MSA','Flight Timer','Time to TOD'];
  const descriptions=['Destination','Distance To Destination','ETE To Destination','Fuel Quantity Over Destination','Endurance To Reserves','Minimum Safe Altitude','Flight Timer','Time To Top Of Descent'];
  const fieldName=key=>descriptions[defaults.indexOf(key)]||({'None':'OFF','UTC':'UTC'}[key]||key);
  const runs=new Map();
  function mount(host,id,hooks){
    unmount(host);
    return NativeSDU.mountWindow(host,{...hooks,id,title:names[id],ownsTitle:true},inner=>{
      const root=document.createElement('section');root.className='guide-setup-native';root.setAttribute('aria-label',names[id]);inner.append(root);
      const key=(parent,txt,fn,value,active)=>{
        const button=add(parent,'button',txt);button.type='button';
        const name={'↶':'Back','⌫':'Backspace','☰':'Menu','Enter':'Enter'}[txt];
        if(typeof name==='string'){
          const legend=globalThis.ManualSymbols?.controlLegend(name);
          if(legend)button.innerHTML=legend;
          button.setAttribute('aria-label',name);
        }
        if(value!==undefined)add(button,'strong',value);
        if(active!==undefined)button.setAttribute('aria-pressed',String(active));
        button.onclick=fn;return button;
      };
      function add(p,t,txt,cls){const node=document.createElement(t);if(cls)node.className=cls;if(txt!=null)node.textContent=txt;p.append(node);return node;}
      const setup=()=>PrimePages.state.setup;
      const save=(k,v)=>PrimePages.setSetting(k,v);
      let tab=hooks.pageState?.settingsTab||(id==='1-48'||id==='2-24'?'Units':hooks.sub||'System'),popup='',edit=null,offsetDraft,choices=null;
      const state=()=>PrimePages.state.setup;
      let y=0,active=true;
      let content,body;
      function pop(name){if(!popup)y=body?.scrollTop||0;popup=name;draw();}
      function close(){edit=null;choices=null;popup='';draw();}
      function back(){if(edit){const parent=edit.parent;edit=null;pop(parent);}else if(popup==='Restore Defaults?')pop('System Setup Menu');else if(popup)close();else hooks.back?.();}
      function choose(title,options,current,accept){choices={options,current,accept};pop(title);}
      function hdr(parent,label,menu=false){const row=add(parent,'header',null,'gst-head');if(popup||id!=='1-49'||hooks.canGoBack?.())key(row,'↶',back).setAttribute('aria-label','Back');else add(row,'i');add(row,'span',label);if(menu){const b=key(row,'☰',()=>pop('System Setup Menu'));b.setAttribute('aria-label','Menu');}else add(row,'i');}
      function group(parent,label){const g=add(parent,'div',null,'gst-group');if(label)add(g,'div',label,'gst-caption');return g;}
      function line(p){return add(p,'div',null,'gst-line');}
      function segmented(p,label,options,current,act){const row=line(group(p,label));for(const [val,text] of options)key(row,text,()=>act(val),undefined,val===current);}
      function metric(p,label,value){const el=add(p,'div',null,'gst-metric');add(el,'small',label);add(el,'span',String(value));return el;}
      function clock(p,offset,format){
        const dt=new Date(Date.now()+Number(offset)*3600000);
        const row=line(p);metric(row,'Displayed Time',dt.toLocaleTimeString('en-GB',{timeZone:'UTC',hour:'2-digit',minute:'2-digit',hour12:format==='12 HR'})+(format==='UTC'?'UTC':'LCL'));
        metric(row,'Displayed Date',dt.toLocaleDateString('en-GB',{timeZone:'UTC',day:'2-digit',month:'short',year:'numeric'}).replaceAll(' ','-'));
      }
      const offsetText=n=>{const m=Math.abs(Math.round(n*60));return 'UTC'+(n<0?'−':'+')+Math.floor(m/60)+(m%60?':'+String(m%60).padStart(2,'0'):'');};
      function fieldEditor(name,initial,keys,parse,apply,parent='',side){
        edit={name,value:String(initial??''),fresh:true,keys,parse,apply,parent,side};pop(name);
      }
      function editor(p){
        const e=edit,output=add(p,'output',e.value||'—','gst-entry');output.setAttribute('aria-label',e.name);
        const grid=add(p,'div',null,e.keys==='alpha'?'gst-alpha':'gst-pad');
        const keys=e.keys==='alpha'?['1','2','3','4','5','6','7','8','9','0',...(setup().keyboard==='ABC'?'ABCDEFGHIJKLMNOPQRSTUVWXYZ':'QWERTYUIOPASDFGHJKLZXCVBNM')]:['1','2','3','4','5','6','7','8','9',e.keys==='offset'?'±':'','0','⌫'];
        const update=()=>{output.textContent=e.value||'—';enter.disabled=e.parse(e.value)===null;};
        function type(ch){if(ch==='⌫'){e.value=e.fresh?'':e.value.slice(0,-1);}else if(ch==='±'){e.value=e.value.startsWith('-')?e.value.slice(1):'-'+e.value;}else{const neg=e.value.startsWith('-')?'-':'';e.value=e.fresh?neg+ch:(e.value+ch).slice(0,e.keys==='alpha'?4:7);}e.fresh=false;update();}
        for(const ch of keys){if(!ch)add(grid,'i');else key(grid,ch,()=>type(ch));}
        if(e.keys==='alpha')key(grid,'⌫',()=>type('⌫'));
        if(e.side){const g=line(p);for(const side of ['West','East'])key(g,side,()=>{e.side.value=side;draw();},undefined,e.side.value===side);}
        const enter=key(p,'Enter',()=>{const value=e.parse(e.value);if(value!==null){edit=null;e.apply(value,e.side);pop(e.parent);}});enter.classList.add('gst-accept');update();
        root.onkeydown=ev=>{if(ev.altKey||ev.ctrlKey||ev.metaKey)return;let ch=ev.key;if(ch==='Enter'){ev.preventDefault();ev.stopPropagation();enter.click();return;}if(ch==='Backspace')ch='⌫';if(ch==='-')ch='±';ch=ch.toUpperCase();if(keys.includes(ch)||ch==='⌫'){ev.preventDefault();ev.stopPropagation();type(ch);}};
      }
      function timeOffset(p){
        const d=offsetDraft;segmented(p,'Time Format',[['Manual','Manual'],['Airport','Airport']],d.source,val=>{d.source=val;draw();});
        const row=line(p);key(row,'Offset',()=>{
          const m=Math.round(Math.abs(d.hours)*60);
          fieldEditor('Offset',(d.hours<0?'-':'')+String(Math.floor(m/60)).padStart(2,'0')+String(m%60).padStart(2,'0'),'offset',v=>{
            if(!/^-?\d{1,4}$/.test(v))return null;
            const n=v.replace('-',''),h=Number(n.length<=2?n:n.slice(0,-2)),min=n.length<=2?0:Number(n.slice(-2));
            return min>59||h>23?null:(v.startsWith('-')?-1:1)*(h+min/60);
          },v=>d.hours=v,'Time Offset');
        },offsetText(d.hours)).disabled=d.source!=='Manual';
        key(row,'Airport',()=>fieldEditor('Airport ID',d.airport,'alpha',v=>['SBBR','SBGO'].includes(v)?v:null,v=>{d.airport=v;d.airportHours=Number(new Intl.DateTimeFormat('en',{timeZone:'America/Sao_Paulo',timeZoneName:'shortOffset'}).formatToParts(new Date()).find(part=>part.type==='timeZoneName').value.replace('GMT',''))||0;},'Time Offset'),d.airport||'– – – –').disabled=d.source!=='Airport';
        const hours=d.source==='Manual'?d.hours:d.airportHours;clock(p,hours??0,setup().format);
        const confirm=key(p,'Accept Time Offset',()=>{save('offsetSource',d.source);save('offsetAirport',d.airport);save('offsetAirportHours',d.airportHours);save('offset',hours);close();});confirm.classList.add('gst-accept');confirm.disabled=hours==null;
      }
      function system(p){
        const s=setup(),utc=s.format==='UTC';
        segmented(p,'Time Format',[['UTC','UTC'],['Offset','UTC Offset']],utc?'UTC':'Offset',val=>{save('format',val==='UTC'?val:(s.localFormat||'24 HR'));});
        clock(p,utc?0:s.offset,s.format);
        const row=line(p);key(row,'Time Offset',()=>{offsetDraft={source:s.offsetSource||'Manual',hours:s.offset,airport:s.offsetAirport||'',airportHours:s.offsetAirportHours};pop('Time Offset');},offsetText(s.offset)).disabled=utc;
        key(row,'Mode',()=>choose('Mode',['12 HR','24 HR'],s.format,v=>{save('localFormat',v);save('format',v);close();}),s.format.replace(' ','')).disabled=utc;
        const opts=line(group(p,'System Control'));
        key(opts,'Keyboard Layout',()=>choose('Keyboard Layout',['ABC','QWERTY'],s.keyboard,v=>{save('keyboard',v);close();}),s.keyboard);
        key(opts,'CCD Remote Keyboard',()=>save('remote',s.remote==='On'?'Off':'On'),undefined,s.remote==='On').classList.add('gst-indicator');
      }
      function units(p){
        const s=setup();
        segmented(p,'Navigation Angle',[['Magnetic','Magnetic (°)'],['True','True (°T)'],['User','User (°U)']],s.angle,v=>save('angle',v));
        const variation=globalThis.FlightSuite?.trainingRunways?.(globalThis.FlightSuite.state().route?.[0])?.[0]?.magneticVariation;
        const val=s.angle==='User'?(s.magVar||0):variation;
        const txt=Number.isFinite(val)?Math.abs(val)+'°'+(val<0?'W':'E'):'—';
        if(s.angle==='User')key(p,'Magnetic Variation',()=>fieldEditor('Magnetic Variation',Math.abs(val||0),'number',v=>/^\d{1,3}$/.test(v)&&Number(v)<=180?Number(v):null,(n,side)=>save('magVar',n*(side.value==='West'?-1:1)),'',{value:val<0?'West':'East'}),txt);else metric(p,'Magnetic Variation',txt);
        key(p,'Position Format',()=>choose('Position Format',['HDDD°MM.MM′','HDDD°MM′SS.S″'],s.position,v=>{save('position',v);close();}),s.position);
        metric(p,'Distance/Speed','Nautical (NM, KT)');
        const set=(label,k,opts)=>segmented(p,label,opts.map(v=>[v,v]),s[k],v=>save(k,v));
        set('Altitude/Vertical Speed','altitude',['FT / FPM','M / M/MIN']);set('External Temperature','temp',['°C','°F']);set('Cockpit/Cabin Temperature','cabin',['°C','°F']);
        set('Fuel/Fuel Burn Rate','fuel',['LB','KG','US GAL']);set('Weight','weight',['LB','KG']);
        set('Altimeter','baro',['IN','HPA']);metric(p,'Pressure',s.pressure);
        const qfe=()=>fieldEditor('QFE Reference Elevation',s.qfeElevation,'number',v=>/^\d{1,5}$/.test(v)?Number(v):null,v=>{save('qfeElevation',v);save('qfe','On');});
        key(p,'BARO QFE',()=>s.qfe==='On'?save('qfe','Off'):qfe(),undefined,s.qfe==='On').classList.add('gst-indicator');
        if(s.qfe==='On')key(p,'QFE Reference Elevation',qfe,(s.qfeElevation??'—')+' FT');
      }
      function mfd(p){const s=setup(),fieldGrid=add(p,'div',null,'gst-fields');for(let i=1;i<=8;i++){const prop='data'+i;key(fieldGrid,'MFD Field '+i,()=>choose('MFD Field '+i,[...defaults,'Ground Speed','None'],s[prop],v=>{save(prop,v);close();}),fieldName(s[prop]));}}
      function brightness(p){
        const s=state();segmented(group(p,'Display Light Mode'),'Mode',[['Auto','Auto'],['Day','Day'],['Night','Night']],s.lightMode,v=>save('lightMode',v));
        const threshold=group(p,'Day/Night Threshold '+s.threshold+'%'),r=line(threshold),auto=s.lightMode==='Auto';
        const adjust=step=>save('threshold',Math.max(0,Math.min(100,Number(s.threshold)+step)));
        key(r,'◀',()=>adjust(-1)).disabled=!auto;const slider=add(r,'input');slider.type='range';slider.min=0;slider.max=100;slider.value=s.threshold;slider.disabled=!auto;slider.setAttribute('aria-label','Day/Night Threshold');slider.oninput=()=>{threshold.firstChild.textContent='Day/Night Threshold '+slider.value+'%';};slider.onchange=()=>save('threshold',Number(slider.value));key(r,'▶',()=>adjust(1)).disabled=!auto;
        metric(p,'Current Lighting',Math.round(s.brightness)+'%');
        segmented(p,'Button Outline',[['Auto','Auto'],['On','On']],s.outline,v=>save('outline',v));
      }
      function draw(){
        if(!active)return;
        const focus=root.contains(document.activeElement)?document.activeElement:null,focusLabel=focus?.getAttribute('aria-label')||focus?.textContent;
        const oldScroll=body?.scrollTop||0,oldTab=content?.dataset.tab;root.replaceChildren();root.onkeydown=null;
        hdr(root,names[id],id!=='1-49'&&tab==='MFD Data Fields');
        if(id!=='1-49'){const tabs=add(root,'nav',null,'gst-tabs');for(const name of ['System','Units','MFD Data Fields'])key(tabs,name,()=>{tab=name;if(hooks.pageState)hooks.pageState.settingsTab=name;popup='';y=0;draw();},undefined,tab===name);}
        content=body=add(root,'div',null,'gst-body');body.dataset.tab=tab;
        if(id==='1-49')brightness(body);else if(tab==='Units')units(body);else if(tab==='MFD Data Fields')mfd(body);else system(body);
        body.scrollTop=tab===oldTab?oldScroll:y;
        if(popup){
          for(const child of root.children)child.inert=true;
          const shade=add(root,'div',null,'gst-shade'),p=add(shade,'div',null,'gst-popup');p.setAttribute('role','dialog');p.setAttribute('aria-label',popup);hdr(p,popup);
          if(edit)editor(p);
          else if(choices){for(const v of choices.options)key(p,popup.startsWith('MFD Field')?fieldName(v):v,()=>choices.accept(v),undefined,v===choices.current);}
          else if(popup==='Time Offset')timeOffset(p);
          else if(popup==='System Setup Menu')key(p,'Restore Defaults',()=>pop('Restore Defaults?'));
          else if(popup==='Restore Defaults?'){const row=line(p);key(row,'Cancel',back);key(row,'OK',()=>{defaults.forEach((v,i)=>save('data'+(i+1),v));close();});}
        }
        if(focusLabel)Array.from((root.querySelector('[role=dialog]')||root).querySelectorAll('button,input')).find(n=>(n.getAttribute('aria-label')||n.textContent)===focusLabel)?.focus({preventScroll:true});
      }
      const redraw=()=>draw();addEventListener('prime-pages-change',redraw);
      const timer=setInterval(()=>{if(!popup&&tab==='System'&&id==='1-46')draw();},30000);
      function dispose(){if(!active)return;active=false;clearInterval(timer);removeEventListener('prime-pages-change',redraw);runs.delete(host);}
      runs.set(host,dispose);draw();return dispose;
    });
  }
  function unmount(host){runs.get(host)?.();}
  return {has:id=>Object.hasOwn(names,id),entry:n=>n==='Brightness'?'1-49':n==='System Setup'?'1-46':null,title:id=>names[id],mount,unmount};
})();
