/* Flight plan waypoint and alternate controls, Pilot's Guide pp. 292–293, 302–305. */
globalThis.FlightPlanOptions=(()=>{
  'use strict';
  const F=()=>globalThis.FlightSuite;
  const title=id=>id==='5-79'?'Alternate Flight Plan':'Waypoint Options';
  const has=id=>['5-79','5-93'].includes(id);
  const primary=slot=>{
    if(Number.isInteger(slot))return NativeSDU.standbyPlan(slot)||{route:[]};
    const f=F().state();
    return f.mod || {...f,proc:f.procedures,holds:f.hold,leg:f.activeLeg};
  };
  const point=(p,id)=>p?.waypoints?.find(w=>w.id===id)||F().lookupWaypoint(id);
  const positioned=w=>!!w && !w.discontinuity && Number.isFinite(w.lat) && Number.isFinite(w.lon);
  const enroute=(p,id)=>p.route.slice(1,-1).includes(id);
  const local=(s)=>s.alternate || Number.isInteger(s.slot);
  const record=s=>s.alternate?primary(s.slot).alternate:primary(s.slot);
  function writeAlternate(slot,alt) {
    const p=primary(slot);
    if(alt && (p.route.length<2 || alt.route[0]!==p.route.at(-1) || alt.route[0]===alt.route.at(-1)))throw Error('Confira o aeroporto de destino.');
    F().checkPlanCapacity({...p,alternate:alt},p);
    if(Number.isInteger(slot)){
      if(!NativeSDU.writeStandby(slot,{...p,alternate:alt}))throw Error('Plano standby indisponível.');
    }else F().control('setAlternate',{record:alt});
  }
  function write(s,p) {
    if(s.alternate)writeAlternate(s.slot,p);
    else if(!NativeSDU.writeStandby(s.slot,p))throw Error('Plano standby indisponível.');
  }
  function jump(hooks,id,s){hooks.figure?.(id,{routeSeat:!/^SDU[12]$/.test(hooks.display||''),sub:{waypointOptions:s}});}
  const open=(hooks,s={})=>jump(hooks,'5-93',s);
  const alternate=(hooks,s={})=>jump(hooks,'5-79',s);
  const el=(tag,t,cl)=>{const e=document.createElement(tag);if(t!=null)e.textContent=t;if(cl)e.className=cl;return e;};
  function button(label,fn,enabled=true) {
    const b=el('button',label);b.type='button';b.disabled=!enabled;b.onclick=fn;return b;
  }
  function mount(host,id,hooks={}) {
    const args=hooks.sub?.waypointOptions||{},frame=hooks.pageState||{};
    const s=frame.fplOptions||={...args,slot:Number.isInteger(args.slot)?args.slot:null,ref:args.ref||F().state().selected,
      view:id==='5-79'?'Alternate Flight Plan':'Waypoint Options',message:''};
    const subscribers=frame.fplOptionPeers||=new Set();
    return NativeSDU.mountWindow(host,{...hooks,id,title:title(id),ownsTitle:true},inside=>{
      const root=el('section',null,'fpo');inside.append(root);
      let alive=true;
      const refresh=()=>subscribers.forEach(f=>f());
      function task(fn) {try{fn();}catch(err){s.message=err.message;refresh();}}
      function view(name){s.view=name;s.message='';refresh();}
      function back(){if(s.view===title(id)){hooks.back?.();return;}view(title(id));}
      const done=()=>{hooks.back?.();};
      function apply(name,value={}) {
        if(local(s))write(s,F().editWaypointRecord(record(s),name,{...value,id:s.ref}));
        else F().control(name,{...value,id:s.ref});
        done();
      }
      function picker(options) {
        globalThis.RouteKeypad.open(root,{...options,onClose:()=>{if(alive)render();}});
      }
      function chooseAlternate(){
        const before=primary(s.slot);
        if(before.route.length<2)throw Error('Selecione o destino antes do alternativo.');
        picker({mode:'airport',title:'Alternate Destination',onSelect:(id,airport)=>{
          const p=primary(s.slot),origin=p.route.at(-1),old=p.alternate;
          if(origin!==before.route.at(-1)||id===origin)throw Error('Escolha um aeroporto alternativo diferente do destino.');
          if(old?.route.at(-1)===id){done();return;}
          let newPlan=old?structuredClone(old):{route:[origin,id],waypoints:[],proc:{},holds:{},constraints:{}};
          if(old){
            for(const type of ['Approach','Arrival'])if(newPlan.proc?.[type])newPlan=F().editCodedStandby(newPlan,type,null);
            if(newPlan.route.slice(1,-1).includes(id))throw Error('O alternativo já integra a rota.');
            const previous=newPlan.route.at(-1);
            newPlan.route[newPlan.route.length-1]=id;
            for(const field of ['constraints','legRestrictions','holds','flyOver'])if(newPlan[field])delete newPlan[field][previous];
            if(newPlan.airportRunways)delete newPlan.airportRunways.destination;
            if(newPlan.leg===previous)newPlan.leg=id;
            if(newPlan.direct===previous)newPlan.direct=null;
            newPlan.airways=(newPlan.airways||[]).filter(a=>!a.legs.includes(previous));
          }
          newPlan.waypoints=[...new Set([...newPlan.route,...(newPlan.parallelOffset?.anchors||[])])].map(w=>w===id?airport:point(old,w)).filter(Boolean);
          writeAlternate(s.slot,newPlan);done();
        }});
      }
      function routeEntry(side) {
        const params={mode:'route',slot:s.slot,ref:s.ref,side,onDone:done};
        if(s.alternate || id==='5-79')Object.assign(params,{ref:id==='5-79'?primary(s.slot).alternate.route.at(-1):s.ref,
          readRecord:()=>primary(s.slot).alternate,onRoute:r=>writeAlternate(s.slot,r)});
        picker(params);
      }
      function remove(){
        const p=record(s);
        if(!local(s) && (p.direct||p.leg)===s.ref) {
          const choices=p.route.slice(1).filter(id=>id!==s.ref).map(id=>point(p,id)).filter(positioned);
          picker({mode:'waypoint',title:'Select New Active Leg',choices,onSelect:id=>apply('removeAndActivate',{next:id})});return;
        }
        apply('remove');
      }
      function altPage(body) {
        const p=primary(s.slot),alt=p.alternate,apt=alt?.route.at(-1);
        body.append(el('strong',apt?alt.route.join(' → '):p.route.at(-1)||'—'));
        body.append(button(apt?'Edit Alternate':'Add Alternate',()=>task(chooseAlternate),p.route.length>=2));
        if(!apt)return;
        body.append(button('Add Waypoint or Route',()=>task(()=>routeEntry('before'))));
        for(const [kind,label] of [['STAR','Arrival'],['IAC','Approach']])
          body.append(button(label,()=>BrSduProcedures.open(hooks,{airport:apt,kind,alternate:true,standbySlot:s.slot})));
        body.append(button('Activate Alternate',()=>view('Activate Alternate')),button('Delete Alternate',()=>view('Delete Alternate')));
      }
      function confirm(body) {
        const activate=s.view==='Activate Alternate',alt=primary(s.slot).alternate;
        body.append(el('p',activate?'Load alternate route '+alt?.route.join(' → ')+'?':'Delete alternate flight plan?'));
        body.append(button('Cancel',back),button(activate?'Activate':'Delete',()=>task(()=>{
          if(!alt)throw Error('Alternativo indisponível.');
          if(!activate)writeAlternate(s.slot,null);
          else if(s.slot==null)F().control('activateAlternate');
          else write(s,{...alt,alternate:null,pposLink:null});
          done();
        })));
      }
      function field(parent,label,kind,value,choices) {
        const row=el('label',label),input=el(choices?'select':'input');
        input.name=kind;input.setAttribute('aria-label',label);
        if(choices)for(const choice of choices)input.add(new Option(choice,choice));
        else {input.type=kind==='ident'?'text':'number';input.required=true;input.step='any';}
        input.value=value??'';row.append(input);parent.append(row);return input;
      }
      function editor(body,p,w) {
        if(s.view==='Info'){
          const source=F().state(),leg=F().courseDistance(source.position,w);
          body.append(el('strong',w.offsetLabel||w.id),el('p',w.name||w.type),el('p',w.lat.toFixed(5)+'°, '+w.lon.toFixed(5)+'°'),
            el('p',Math.round(leg.bearing)+'°T · '+leg.distance.toFixed(1)+' NM'));return;
        }
        const form=el('form'),inputs={};
        const add=(label,name,v,options)=>inputs[name]=field(form,label,name,v,options);
        addFields();
        const save=el('button',['Create Fix','Create User'].includes(s.view)?'Create':'Load');save.type='submit';form.append(save);body.append(form);
        form.onsubmit=e=>{e.preventDefault();task(()=>{
          const v=Object.fromEntries(Object.entries(inputs).map(([k,input])=>[k,input.value]));
          for(const k of ['course','distance','angle','heading','seconds','value'])if(k in v)v[k]=Number(v[k]);
          if(s.view==='Create User'||s.view==='Create Fix') {
            const ident=F().createReference(s.view==='Create User'?'user':'fix',w,v);
            s.view='Waypoint Options';s.message=ident+' criado.';refresh();return;
          }
          if(s.view==='Along Track')v.distance*=v.side==='Before'?-1:1;
          const command={'Along Track':'alongTrack',Hold:'loadHold','Parallel Offset':'parallelOffset','Heading Leg':'headingLeg','Load Airway':'loadAirway'}[s.view];
          apply(command,{...v,entry:s.ref});
        });};
        function addFields(){
          const i=p.route.indexOf(s.ref);
          if(s.view==='Along Track'){add('Direction','side','After',['Before','After']);add('Distance (NM)','distance',5);}
          if(s.view==='Heading Leg')add('Heading (°M)','heading',p.headings?.[s.ref]??0);
          if(s.view==='Hold'){
            const h=p.holds?.[s.ref];add('Inbound course (°M)','course',h?.course??0);
            add('Turn','turn',h?.turn||'Right',['Right','Left']);add('Leg type','legType',h?.legType||'Time',['Time','Distance']);
            add('Leg time (s)','seconds',h?.seconds||60);add('Leg distance (NM)','distance',h?.distance||4);
            if(h)body.append(button('Delete Hold',()=>task(()=>apply('removeHold'))));
          }
          if(s.view==='Parallel Offset'){
            add('Start At','start',s.ref,p.route.slice(0,-1));add('End Offset Before','end',p.route[i+1]||p.route.at(-1),p.route.slice(1));
            add('Side','side','Right',['Left','Right']);add('Distance (NM)','distance',2);add('Intercept angle (°)','angle',45);
            if(p.parallelOffset)body.append(button('Cancel Offset',()=>task(()=>apply('cancelParallel'))));
          }
          if(s.view==='Load Airway'){
            const names=airwayNames();const airway=add('Airway','airway',names[0],names);
            const exit=add('Exit','exit','',[]);const set=()=>{const tr=F().airwayCatalog()[airway.value];
              exit.replaceChildren();for(const wp of (tr||globalThis.BrAirways?.exits(airway.value,s.ref)||[]).filter(id=>id!==s.ref))exit.add(new Option(wp,wp));};
            airway.onchange=set;set();
          }
          if(s.view==='Create Fix'){add('Fix type','type','Abeam',['Abeam','Radial','Distance']);add('Radial (°T) or distance (NM)','value',0);}
          if(s.view==='Create User'){add('Identifier','ident','');inputs.ident.maxLength=5;add('Radial (°T)','course',0);add('Distance (NM)','distance',1);}
        }
      }
      function airwayNames(){return [...new Set([...Object.entries(F().airwayCatalog()).filter(([,path])=>path.includes(s.ref)).map(([a])=>a),...(globalThis.BrAirways?.names(s.ref)||[])])];}
      function waypointPage(body,p,w){
        const i=p.route.indexOf(s.ref),nav=positioned(w),mid=enroute(p,s.ref),editable=mid&&!w?.coded && !w?.discontinuity;
        const header=el('strong',w?.offsetLabel||s.ref);body.append(header);
        const grid=el('div',null,'fpo-grid');body.append(grid);
        const go=name=>()=>view(name),cmd=name=>()=>apply(name);
        const live=!local(s),link=Number.isInteger(s.slot)&&!s.alternate,linked=link&&p.pposLink?.target===s.ref;
        const actions=[
          [link?(linked?'Remove P. POS Link':'Insert P. POS Link'):'Direct To',()=>{if(link){NativeSDU.linkStandby(s.slot,linked?null:s.ref);done();}else apply('direct',{anchor:s.ref});},(live||link)&&nav],
          ['Delete',remove,mid&&!w?.coded],
          ['Activate Leg',cmd('activateLeg'),live&&nav&&i>0],
          ['Insert Before',()=>routeEntry('before'),i>0&&!blocked(i)],
          ['Along Track',go('Along Track'),nav&&!w?.headingLeg],
          ['Insert After',()=>routeEntry('after'),i>=0&&i<p.route.length-1&&!blocked(i+1)],
          ['Hold',go('Hold'),nav&&!w?.headingLeg],['Load Airway',go('Load Airway'),nav&&i<p.route.length-1&&airwayNames().length>0],
          ['Parallel Offset',go('Parallel Offset'),editable||!!p.parallelOffset],
          ['Heading Leg',go('Heading Leg'),(editable&&!p.parallelOffset&&!p.holds?.[s.ref]&&!point(p,p.route[i+1])?.coded)||p.headings?.[s.ref]!=null],
          ['Create Fix',go('Create Fix'),nav&&!w?.headingLeg],['Create User',go('Create User'),nav&&!w?.headingLeg],
          ['Fly Over',cmd('flyOver'),editable&&!w?.procedure&&!w?.parallelRef&&!w?.headingLeg],
          ['Info',go('Info'),nav&&!w?.headingLeg]
        ];
        for(const [label,fn,enabled] of actions){const b=button(label,()=>task(fn),!!enabled);if(label==='Fly Over')b.setAttribute('aria-pressed',String(!!p.flyOver?.[s.ref]));grid.append(b);}
        function blocked(idx){const a=p.route[idx-1],b=p.route[idx];return Object.values(p.proc||{}).some(pr=>pr.coded&&pr.fixes.includes(a)&&(pr.fixes.includes(b)||pr===p.proc.Approach&&b===pr.airport));}
      }
      function render(){
        if(!alive)return;
        const head=el('header'),k=button('‹',back);k.setAttribute('aria-label','Back');k.dataset.sduBack='';head.append(k,el('b',s.view));
        const body=el('div',null,'fpo-body'),p=record(s),w=point(p,s.ref);
        if(s.view==='Alternate Flight Plan')altPage(body);
        else if(['Delete Alternate','Activate Alternate'].includes(s.view))confirm(body);
        else if(!p?.route?.includes(s.ref))body.append(el('p','Waypoint indisponível neste plano.'));
        else if(s.view==='Waypoint Options')waypointPage(body,p,w);
        else editor(body,p,w);
        const status=el('output',s.message);status.setAttribute('role','status');status.hidden=!s.message;
        root.replaceChildren(head,body,status);
      }
      subscribers.add(render);render();
      if(id==='5-79' && args.action==='add')task(chooseAlternate);
      return ()=>{alive=false;subscribers.delete(render);};
    });
  }
  return {has,title,mount,open,alternate,writeAlternate,unmount:host=>NativeSDU.unmount(host)};
})();
