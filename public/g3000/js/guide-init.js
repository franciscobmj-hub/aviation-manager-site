/* Initialization, 190-03021-01 Rev. A §§1.6, 5.11. Shared PERF plan and SDU shell. */
globalThis.GuideInit=(()=>{
  'use strict';
  const figures={'1-58':'Setup','1-59':'Takeoff','1-60':'bypass','1-61':'reset'};
  const views=new Map();
  const groups=['Setup','Weight & Fuel','Takeoff','Emergency Return'];
  const dash='– – – –';
  const defined=x=>x!==''&&x!=null&&Number.isFinite(Number(x));
  const units=(value,unit)=>defined(value)?value+(unit?' '+unit:''):dash+(unit?' '+unit:'');
  const add=(to,tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label!=null)n.textContent=label;to.append(n);return n;};
  function button(to,label,fn,value,opts={}){
    const b=add(to,'button',opts.className||'gi-key');b.type='button';b.setAttribute('aria-label',label);
    const name={'↶':'Back','⌫':'Backspace','☰':'Menu','Enter':'Enter'}[label];
    const legend=typeof name==='string'&&globalThis.ManualSymbols?.controlLegend(name);
    if(legend)b.innerHTML=legend;
    else add(b,'span','',label);
    if(typeof name==='string')b.setAttribute('aria-label',name);
    if(value!==undefined)add(b,'b','',value);
    b.disabled=opts.disabled===true;
    if(opts.pressed!==undefined)b.setAttribute('aria-pressed',String(opts.pressed));
    if(opts.star)add(b,'i','gi-star','✶').setAttribute('aria-hidden','true');
    if(fn)b.addEventListener('click',fn);return b;
  }
  function renderAt(host,id,hooks){
    const model=globalThis.PrimePages.initModel,shared=globalThis.PrimePages.state;
    const root=add(host,'section','gi-screen');root.lang='en';root.dataset.nativeId=id;
    let tab=groups.includes(figures[id])?figures[id]:'Setup',dialog=['bypass','reset'].includes(figures[id])?figures[id]:'',editor=null;
    let notice='',localMap=false,frame=0,closed=false,source='',didScroll=false,editorParent='';
    const saved=hooks.pageState&&(hooks.pageState.initialization??={peers:new Set()});
    function restore(){
      if(saved?.tab)({tab,dialog,source,localMap,editorParent,editor}=saved);
    }
    function receive(){restore();draw();}
    function updated(){
      if(saved)Object.assign(saved,{tab,dialog,source,localMap,editorParent,editor});
      draw();
      for(const peer of saved?.peers||[])if(peer!==receive)peer();
    }
    let airportQuery='';
    const go=name=>{dialog=name;editor=null;notice='';airportQuery='';updated();};
    function previous(){
      if(dialog==='input'){go(editorParent);return;}
      const parent={cloud:'import',usb:'import',reset:figures[id]==='reset'?'':'menu'};
      if(dialog){go(parent[dialog]||'');return;}
      hooks.back?.();
    }
    const taskStatus=()=>{
      const p=model.plan(),weight=p.weight,to=p.takeoff,ret=p.ret;
      const rw=ret.sync?to:ret;
      return {Setup:!!p.setup.origin&&!!p.setup.destination&&defined(p.vnav.cruiseAlt),
        'Weight & Fuel':defined(weight.fuel)&&(defined(weight.operatingOverride)||defined(weight.empty))&&defined(weight.crew),
        Takeoff:!!to.id&&Number(to.length)>0&&Number(to.required)>0,
        'Emergency Return':!!rw.id&&!!rw.airport&&Number(ret.required)>0};
    };
    const finished=()=>Object.values(taskStatus()).every(Boolean);
    const stateChange=()=>{if(!frame&&!closed)frame=requestAnimationFrame(()=>{frame=0;if(!root.isConnected){dispose();return;}if(!editor&&!(dialog==='airport'&&root.contains(document.activeElement)&&document.activeElement?.type==='search'))draw();});};
    function error(fn){try{fn();notice='';}catch(e){notice=e.message;}updated();}
    function change(fn){const next=dialog==='input'?editorParent:'';fn(model.edit());model.save();go(next);}
    function editNumber(label,group,key,unit,max=45000,min=0){
      editorParent=dialog;
      editor={label,group,key,min,max,unit,value:String(model.plan()[group][key]??''),fresh:true};
      dialog='input';notice='';updated();
    }
    const airportList=()=>globalThis.FlightSuite?.state?.().points?.filter(pt=>pt.type==='Airport'&&!pt.legacy)||[];
    function section(to,title){add(to,'h4','gi-rule',title);}
    function switchTab(name){localMap=false;tab=name;dialog='';editor=null;didScroll=false;updated();}
    function setup(pane,p){
      button(pane,'Crew Profile',()=>hooks.figure?.('1-54'),shared.profile);
      const anchor=button(pane,'Flight ID',()=>hooks.figure?.('4-63'),(globalThis.ExtraApps?.state?.flight==='STUDY01'?'':globalThis.ExtraApps?.state?.flight)||dash);
      section(pane,'Flight Plan');const grid=add(pane,'div','gi-grid');
      button(grid,'Import FPL',()=>go('import'));
      for(const [k,name] of [['origin','Origin'],['destination','Destination'],['alternate','Alternate']]){
        button(grid,name,()=>{source=k;go('airport');},p.setup[k]||dash);
      }
      button(pane,'Cruise Altitude',()=>editNumber('Cruise Altitude','vnav','cruiseAlt','FT'),units(p.vnav.cruiseAlt,'FT'));
      if(!didScroll){didScroll=true;requestAnimationFrame(()=>{if(pane.isConnected)pane.scrollTop=anchor.offsetTop-pane.offsetTop;});}
    }
    function weight(pane,p){
      const grid=add(pane,'div','gi-grid'),w=p.weight;
      button(grid,'Crew and Stores',()=>go('crew'),units(defined(w.crew)&&defined(w.stores)?Number(w.crew)+Number(w.stores):null,'LB'));
      button(grid,'Basic Operating Weight',()=>editNumber('Basic Operating Weight','weight','operatingOverride','LB',20000),units(w.operatingOverride!==''?w.operatingOverride:defined(w.empty)?Number(w.empty)+Number(w.crew)+Number(w.stores):null,'LB'));
      for(const [k,name,unit,max] of [['passengers','Passengers','',12],['perPerson','Weight Each','LB',1000],['cargo','Cargo','LB',15000],['fuel','Fuel on Board','LB',10000],['taxi','Taxi Fuel','LB',3000]]){
        button(grid,name,()=>editNumber(name,'weight',k,unit,max),units(w[k],unit));
      }
    }
    function runway(pane,p,returning){
      const key=returning?'ret':'takeoff',rw=p[key],source=returning&&rw.sync?p.takeoff:rw;
      const apt=source.airport||p.setup.origin;const name=airportList().find(q=>q.id===apt)?.name;
      add(pane,'div','gi-airport',apt?(apt+(name?'  '+name:'')):dash);
      if(returning)button(pane,'Sync from Takeoff',()=>change(p=>{p.ret.sync=!p.ret.sync;}),undefined,{pressed:rw.sync});
      const r=add(pane,'div','gi-grid');
      button(r,'Runway',()=>go('runways'),source.id||dash,{star:!source.id,disabled:returning&&rw.sync});
      if(!returning)button(r,'INT Takeoff',null,source.intersection||'NONE',{disabled:true});
      const avail=!source.physicalOnly&&defined(source.length)&&source.length>0?source.length-Number(rw.far||0)-Number(rw.near||0):null;
      button(pane,returning?'Landing Distance Available':'Declared Distance',()=>go('declared'),units(avail,'FT'),{star:avail===null});
      button(pane,'Required Distance',()=>editNumber('Required Distance',key,'required','FT',25000),units(rw.required,'FT'),{star:!Number(rw.required)});
      const metrics=add(pane,'div','gi-grid');
      const first=add(metrics,'div');section(first,'Distance');add(first,'small','','Margin');add(first,'b','',units(avail!==null&&Number(rw.required)>0?avail-rw.required:null,'FT'));
      const second=add(metrics,'div');section(second,'Winds');add(second,'small','','Headwind');add(second,'b','',units(null,'KT'));
      section(pane,'V-Speeds');const speeds=add(pane,'div','gi-grid');
      for(const v of returning?['Vref','Vapp','Vga']:['Vr','Vx','Vy'])button(speeds,v,()=>editNumber(v,key,v,'KT',240,40),units(rw[v],'KT'));
    }
    function prompt(parent,kind){
      const shade=add(parent,'div','gi-shade'),box=add(shade,'section','gi-dialog gi-confirm');
      box.setAttribute('role','alertdialog');
      if(kind==='bypass'){
        add(box,'h4','','Bypass Initialization?');add(box,'p','gi-unavailable','The following will be unavailable');
        for(const name of ['Runway Too Short','Check Runway','PERF/TOLD Calculations','Emergency Return'])add(box,'div','',name);
      }else add(box,'p','','Reset Initialization and clear weight, fuel, takeoff and landing data, performance, checklists, flight plan, speed bugs, and set NAV source to FMS?');
      const row=add(box,'div','gi-actions');button(row,'Cancel',previous);button(row,'OK',()=>error(()=>{
        if(kind==='reset'){model.reset();tab='Setup';didScroll=false;}else model.accept(true);
        dialog='';
      }));
    }
    function draw(){
      if(closed)return;
      const scroll=root.querySelector('.gi-content')?.scrollTop||0,keepTab=root.dataset.tab===tab;
      root.replaceChildren();root.dataset.tab=tab;
      const p=model.plan(),flags=taskStatus(),accepted=shared.init.status!=='Pendente';
      const hdr=add(root,'header','gi-header');add(hdr,'span','','Initialization');
      button(hdr,tab==='Takeoff'||tab==='Emergency Return'?'Diagram':'Map',()=>{
        if(tab==='Takeoff'||tab==='Emergency Return')hooks.figure?.('5-181');else {localMap=!localMap;updated();}
      });
      button(hdr,'☰',()=>go('menu'),undefined,{className:'gi-menu-button'}).setAttribute('aria-label','Initialization Menu');
      const layout=add(root,'div','gi-layout'),nav=add(layout,'nav','gi-tabs'),content=add(layout,'div','gi-content');
      for(const name of groups)button(nav,name,()=>{
        if(hooks.figure&&globalThis.GuideDeparturePerf&&['Takeoff','Emergency Return'].includes(name))hooks.figure(name==='Takeoff'?'5-173':'5-182');
        else switchTab(name);
      },undefined,{pressed:name===tab,star:name!=='Setup'&&!flags[name]});
      if(model.modified()&&accepted){button(nav,'Delete MOD',()=>{model.discard();draw();});button(nav,'Execute MOD',()=>error(()=>model.execute()));}
      else if(!accepted)button(nav,finished()?'Accept INIT':'Bypass INIT',()=>finished()?error(()=>model.accept(false)):go('bypass'),undefined,{className:'gi-init-action'});
      if(localMap){
        const canvas=add(content,'canvas','gi-map');
        requestAnimationFrame(()=>{if(!canvas.isConnected)return;const rect=canvas.getBoundingClientRect(),scale=globalThis.devicePixelRatio||1;canvas.width=Math.max(1,Math.round(rect.width*scale));canvas.height=Math.max(1,Math.round(rect.height*scale));globalThis.CockpitPanel?.paintInstrument?.(canvas.getContext('2d'),canvas.width,canvas.height,'Map',hooks.display);});
      }else if(tab==='Setup')setup(content,p);else if(tab==='Weight & Fuel')weight(content,p);else runway(content,p,tab==='Emergency Return');
      if(keepTab)content.scrollTop=scroll;
      if(dialog==='bypass'||dialog==='reset')prompt(root,dialog);
      else if(dialog){
        const layer=add(root,'div','gi-shade'),panel=add(layer,'section','gi-dialog');panel.setAttribute('role','dialog');
        const labels={menu:'Initialization Menu',airport:{origin:'Origin',destination:'Destination',alternate:'Alternate'}[source],runways:'Runways',crew:'Crew and Stores',declared:tab==='Takeoff'?'Declared Distance':'Landing Distance Available',import:'Import Flight Plan',cloud:'Import from Cloud',usb:'Import from USB',input:editor?.label};
        const bar=add(panel,'header','gi-header');button(bar,'↶',previous).setAttribute('aria-label','Back');add(bar,'span','',labels[dialog]);
        if(dialog==='menu')button(panel,'Reset Initialization',()=>go('reset'));
        else if(dialog==='airport'){
          const field=add(panel,'input','gi-number');field.type='search';field.autocomplete='off';field.value=airportQuery;
          field.placeholder='ICAO, nome ou cidade';field.setAttribute('aria-label','Buscar aeródromo no Brasil');
          const results=add(panel,'div','');
          const list=()=>{
            results.replaceChildren();
            const matches=globalThis.FlightSuite.searchWaypoints(airportQuery).filter(apt=>apt.type==='Airport'&&!apt.legacy);
            for(const apt of matches)button(results,apt.id,()=>{
              globalThis.FlightSuite.lookupAirport(apt.id);
              change(p=>model.assignAirport(p,source,apt.id));
            },apt.name);
            if(!matches.length)add(results,'p','','Nenhum aeródromo encontrado.');
          };
          field.oninput=()=>{airportQuery=field.value;list();};list();
          globalThis.BrNav?.ready?.then(()=>{if(results.isConnected)list();}).catch(()=>{});
        }else if(dialog==='import'){
          button(panel,'Import from Cloud',()=>go('cloud'));button(panel,'Import from USB',()=>go('usb'));
        }else if(dialog==='cloud'){
          button(panel,'Refresh List',null,undefined,{disabled:true});
        }else if(dialog==='runways'){
          const key=tab==='Takeoff'?'takeoff':'ret',rw=p[key],apt=rw.airport||p.setup.origin;
          button(panel,'NONE',()=>change(p=>{Object.assign(p[key],{id:'',length:'',near:0,far:0});}));
          for(const r of globalThis.FlightSuite?.trainingRunways?.(apt)||[]){
            button(panel,r.id,()=>change(p=>{Object.assign(p[key],{airport:apt,id:r.id,physicalOnly:r.physicalOnly,length:Number.isFinite(r.lengthM)?Math.round(r.lengthM/0.3048):'',elevation:r.elevationFt??'',near:0,far:0});}),units(Number.isFinite(r.lengthM)?Math.round(r.lengthM/0.3048):null,'FT'));
          }
        }else if(dialog==='declared'){
          const k=tab==='Takeoff'?'takeoff':'ret';
          for(const [field,label] of [['far',tab==='Takeoff'?'Shorten Liftoff End':'Shorten Rollout End'],['near',tab==='Takeoff'?'Shorten Brake Release End':'Shorten Touchdown End']])
            button(panel,label,()=>editNumber(label,k,field,'FT',p[k].length||25000),units(p[k][field],'FT'));
        }else if(dialog==='crew'){
          for(const [field,label] of [['crew','Crew'],['stores','Stores']])button(panel,label,()=>editNumber(label,'weight',field,'LB',10000),units(p.weight[field],'LB'));
        }else if(dialog==='input'){
          const e=editor,field=add(panel,'input','gi-number');field.type='number';field.min=String(e.min);field.max=String(e.max);field.step='1';field.required=true;field.value=e.value;field.setAttribute('aria-label',e.label);
          field.oninput=()=>{e.value=field.value;e.fresh=false;};const apply=()=>{if(field.reportValidity())change(p=>{p[e.group][e.key]=Number(field.value);});};
          const keys=add(panel,'div','gi-digits');
          for(const ch of ['1','2','3','4','5','6','7','8','9','⌫','0','Enter'])button(keys,ch,()=>{if(ch==='Enter')return apply();field.value=ch==='⌫'?field.value.slice(0,-1):(e.fresh?'':field.value)+ch;e.fresh=false;e.value=field.value;});
        }
      }
      if(notice){const output=add(root,'output','gi-error',notice);output.setAttribute('role','status');}
    }
    root.addEventListener('keydown',ev=>{
      if(ev.key==='Escape'&&dialog){ev.stopPropagation();ev.preventDefault();previous();}
    });
    function dispose(){closed=true;saved?.peers.delete(receive);if(frame)cancelAnimationFrame(frame);for(const e of ['prime-pages-change','flight-change','native-input'])globalThis.removeEventListener(e,stateChange);}
    for(const e of ['prime-pages-change','flight-change','native-input'])globalThis.addEventListener(e,stateChange);
    restore();saved?.peers.add(receive);draw();return dispose;
  }
  function mount(host,id,hooks={}){
    if(!Object.hasOwn(figures,id))return false;
    unmount(host);
    if(globalThis.NativeSDU?.mountWindow){
      const ok=NativeSDU.mountWindow(host,{...hooks,id,title:'Initialization',ownsTitle:true},inside=>renderAt(inside,id,hooks));
      if(ok)views.set(host,()=>NativeSDU.unmount(host));return ok;
    }
    host.replaceChildren();views.set(host,renderAt(host,id,hooks));return true;
  }
  function unmount(host){const end=views.get(host);if(end){views.delete(host);end();}}
  return {has:id=>Object.hasOwn(figures,id),entry:name=>name==='Initialization'?'1-58':null,title:()=> 'Initialization',mount,unmount};
})();
