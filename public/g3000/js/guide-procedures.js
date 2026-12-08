/* Interactive procedure windows. Garmin 190-03021-01 Rev. A, printed pp. 371–389. */
globalThis.GuideProcedures=(()=>{
  'use strict';
  const titles={'5-149':'Departure Runway','5-152':'Approach','5-154':'Procedure','5-155':'Approach Options','5-156':'Vectors to Final','5-157':'Missed Approach','5-158':'Course to Altitude','5-162':'Approach Temperature Compensation'};
  const sessions=new Map(),mounts=new WeakMap(),dash='– – –';
  let mirrored=null;
  const has=id=>Object.hasOwn(titles,id);
  const planFigure=id=>has(id)&&id!=='5-152';
  const fixtureRunways=[['01',6827,150,746],['04',5050,100,743],['19',6827,150,null],['22',5050,100,null]];
  const runwayFacts=rw=>fixtureRunways.find(r=>r[0]===rw);
  const state=()=>globalThis.FlightSuite.state();
  const legData=()=>{const s=state();return s.mod||{...s,proc:s.procedures,leg:s.activeLeg};};
  const sharedComp=()=>globalThis.AvionicsApp.state.approachTempComp||={enabled:false,temperature:null};
  const notify=()=>window.dispatchEvent(new CustomEvent('procedure-study-change'));
  function setMirror(value){
    if(mirrored===value)return;mirrored=value;
    window.dispatchEvent(new CustomEvent('procedure-pane-change'));
  }
  function session(id,hooks){
    const seat=hooks.display||'SDU1',key=seat+'|'+id+'|'+Number(!!hooks.example);
    let s=hooks.pageState?hooks.pageState.procedure:sessions.get(key);
    if(!s)s={id,seat,example:!!hooks.example,rw:'01',airport:id==='5-158'?'KMCI':'KCOS',proc:'RNAV GPS Y 35R LPV',
      mode:id==='5-157'?'vectors':'',armed:false,allow:false,loaded:false,manual:false,level:'LPV',vertical:'GPS',temp:null,comp:false,deleted:false};
    if(hooks.pageState)hooks.pageState.procedure=s;else sessions.set(key,s);
    return s;
  }
  function element(parent,tag,cls,text){
    const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=String(text);parent.append(e);return e;
  }
  function key(parent,label,run,options={}){
    const b=element(parent,'button','pr-key '+(options.cls||''));b.type='button';b.disabled=options.disabled||!run;
    b.setAttribute('aria-label',label);if(options.pressed!=null)b.setAttribute('aria-pressed',String(options.pressed));
    if(options.caption)element(b,'small','',options.caption);
    const legend=['Back','Menu','Enter'].includes(label)&&globalThis.ManualSymbols?.controlLegend(label);
    if(legend)b.innerHTML=legend;else element(b,'span','',options.value??label);if(options.detail)element(b,'small','pr-detail',options.detail);
    if(options.lamp!=null)element(b,'i','pr-lamp'+(options.lamp?' on':''));if(run)b.onclick=run;return b;
  }
  function row(parent,values,active=false){
    const r=element(parent,'div','pr-leg'+(active?' pr-current':''));r.setAttribute('role','row');
    for(const val of values){const cell=element(r,'div','',val);cell.setAttribute('role','cell');}
    return r;
  }
  function bodyAt(host,s,hooks={},mirror=false){
    host.replaceChildren();let page=mirror?'plan':s.id==='5-152'?'approach':s.id==='5-154'?'hub':!s.example&&['5-155','5-156','5-157','5-162'].includes(s.id)?'options':'plan';
    let draftRun='',draftTemp='',draftComp=false,level='',vertical='',manual=false,notice='',drawing=false;
    const root=element(host,'section','pr-screen'+(mirror?' pr-mirror':''));root.setAttribute('aria-label',mirror?'Flight Plan - MFW':titles[s.id]);
    const saved=!mirror&&hooks.pageState&&(hooks.pageState.procedureNav??={peers:new Set()});
    const restore=()=>{if(saved?.page)({page,draftRun,draftTemp,draftComp,level,vertical,manual}=saved);};
    const receive=()=>{restore();render();};
    function updated(){
      if(saved)Object.assign(saved,{page,draftRun,draftTemp,draftComp,level,vertical,manual});
      render();
      for(const peer of saved?.peers||[])if(peer!==receive)peer();
    }
    const go=p=>{notice='';page=p;updated();};
    function other(id){if(!hooks.figure)return;hooks.figure(id,{example:s.example,routeSeat:true});}
    function perform(fn){try{fn();}catch(e){notice=String(e.message);render();}}
    function send(name,args={}){
      if(s.example)throw Error('Ação disponível no plano da bancada.');
      globalThis.FlightSuite.control(name,args);
    }
    function realDep(){return legData().proc?.Departure;}
    function realApp(){return legData().proc?.Approach;}
    function approach(){return s.example?(s.deleted?null:{airport:s.airport,fixes:['HABUK','FALUR','CEGIX'],name:s.proc,runway:'35R'}):realApp();}
    function setMode(mode){
      if(s.example){s.mode=mode;s.armed=mode==='missed';}
      else send(mode==='direct'?'activateApproach':'vectors');
      go('plan');notify();
    }
    function bar(label,back,menu){
      const hdr=element(root,'header','pr-bar');
      if(back)key(hdr,'Back',back,{cls:'pr-back',value:'↶'});
      element(hdr,'span','pr-heading',label);
      if(menu)key(hdr,'Menu',menu,{cls:'pr-menu',value:'☰'});
      return hdr;
    }
    function openOptions(){go('options');}
    function pickTemp(){
      const c=s.example?{enabled:s.comp,temperature:s.temp}:sharedComp();
      draftTemp=c.temperature==null?'':String(c.temperature);draftComp=c.enabled;go('temp');
    }
    function showHub(){
      bar('Procedure',()=>hooks.back?.());const list=element(root,'div','pr-hub');
      const p=s.example?{Departure:{airport:'KMKC',description:'RW04.TIFTO8.TIFTO'},Arrival:{airport:'KCOS',description:'FSHER.DBRY5'},Approach:approach()}:legData().proc;
      for(const [type,fig] of [['Departure','5-149'],['Arrival','5-160'],['Approach','5-155']]){
        const proc=p?.[type];key(list,type,()=>other(fig),{caption:type,value:proc?proc.airport+' - '+(proc.description||proc.name):dash});
      }
      element(list,'div','pr-rule','Activate');const acts=element(list,'div','pr-three'),ap=approach();
      key(acts,'Direct to '+(ap?.fixes?.[0]||'IAF'),()=>perform(()=>setMode('direct')),{disabled:!ap});
      key(acts,'Vectors to Final',()=>perform(()=>setMode('vectors')),{disabled:!ap});
      key(acts,'Missed Approach',()=>perform(()=>setMode('missed')),{disabled:!s.example||!ap||!['vectors','missed'].includes(s.mode)});
    }
    const activeTitle=()=>s.example||!state().mod?'Active Flight Plan':'Modified Flight Plan';
    const planTitle=()=>s.standby!=null?'Standby Flight Plan '+(s.standby+1):activeTitle();
    function planHeader(){
      const hdr=element(root,'header','pr-bar pr-planbar');
      const select=key(hdr,planTitle(),()=>go(page==='plans'?'plan':'plans'),{cls:'pr-plan-select',pressed:page==='plans'});
      element(select,'i','','▾');if(page==='plans')select.dataset.sduBack='';
      key(hdr,'Map',()=>hooks.figure?.('5-98',{routeSeat:false,example:false,sub:'map'}),{disabled:s.example||page==='plans'});
      key(hdr,'Menu',()=>go('planMenu'),{cls:'pr-menu',disabled:page==='plans'});
    }
    function planSelector(){
      planHeader();const list=element(root,'div','pr-list');
      for(const slot of [null,0,1,2]){
        const title=slot===null?activeTitle():'Standby Flight Plan '+(slot+1);
        const route=slot===null?(s.example?['KMKC',s.id==='5-149'?'TIFTO':s.airport]:legData().route):s.example?[]:globalThis.NativeSDU.standbyPlan(slot)?.route||[];
        key(list,title,()=>{
          if(!s.example&&slot!==null){hooks.figure?.('5-98',{routeSeat:false,example:false,sub:'standby:'+slot});return;}
          s.standby=slot;go('plan');notify();
        },{detail:[route[0]||dash,route.at(-1)||dash].join(' / '),pressed:(s.standby??null)===slot});
      }
    }
    function planMenu(){
      bar(planTitle()+' Menu',()=>go('plan'));
      const options=element(root,'div','pr-options');
      for(const [label,fold] of [['Expand All Headers',false],['Collapse All Headers',true]])
        key(options,label,()=>{s.folded=fold;go('plan');notify();});
    }
    function plan(){
      const p=legData(),ap=approach(),isDep=s.id==='5-149',course=s.id==='5-158';
      if(!mirror)planHeader();else bar(planTitle(),null);
      const area=element(root,'div','pr-list'+(s.folded?' pr-folded':''));
      if(s.standby!=null){element(area,'div','pr-legend',dash+' / '+dash);return;}
      const label=(s.example?(isDep?'KMKC / TIFTO':course?'KMKC / KMCI':'KMKC / KCOS'):[p.route[0],p.route.at(-1)].join(' / '));
      const caption=element(area,'div','pr-legend');element(caption,'span','',label);element(caption,'span','','ALT · FPA/Speed');
      if(isDep){
        const dep=realDep(),rw=s.example?s.rw:dep?.runway||'',apt=s.example?'KMKC':dep?.airport||p.route[0];
        const cols=element(area,'div','pr-proc-row pr-dep-row');
        key(cols,'Departure',()=>!s.example?other('5-145'):go('runways'),{value:'DEP '+apt+'\n'+(s.example?'TIFTO8':dep?.name||dash)});
        element(cols,'span','pr-chip','Transition\n'+(s.example?'TIFTO':dep?.transition||dash));
        key(cols,'Runway',()=>go('runways'),{caption:'Runway',value:rw?'RW'+rw:dash,disabled:!s.example&&!dep});
        const facts=runwayFacts(rw);row(area,['From\nRW'+(rw||'—'),s.example?(facts?.[3]!=null?facts[3]+' FT':dash):dash,dash]);
        if(s.example&&rw==='01')for(const data of [['HDG 012°\n2000 FT','1700 FT',dash],['HDG 012°\nMANSEQ',dash,dash],['Direct To\nMCI',dash,dash],['289°\nDIGGY',dash,dash]])row(area,data);
        if(!s.example)for(const fix of dep?.fixes||[])row(area,[fix,p.constraints?.[fix]??dash,dash]);
      }else if(course&&s.example){
        for(const data of [['095°   3.1 NM\nWOOKE','4000 FT','−3.00°'],['095°   3.5 NM\nJOOEE · faf','2900 FT','−3.00°'],['095°   5.7 NM\nRW09 · map','1015 FT','−3.00°']])row(area,data);
        element(area,'div','pr-rule','Missed Approach');row(area,['CRS 094°\n1316 FT','1316 FT',dash]);
        row(area,['Direct To\nDUSTN',dash,dash]);
      }else if(ap){
        const head=element(area,'div','pr-proc-row');
        key(head,'APPR '+ap.airport,openOptions,{value:'APPR '+ap.airport+((s.example&&s.mode==='vectors'||!s.example&&p.vectors)?'\nVECTORS':'')});
        key(head,ap.name,openOptions);
        if(s.example){
          const corrected=s.comp&&s.temp===-25,alt=corrected?'8315 FT ❄':s.comp?dash:'8100 FT';
          if(s.mode!=='vectors'&&s.mode!=='missed')row(area,[(s.mode==='direct'?'D→ ':'From\n')+'HABUK · iaf',s.mode==='direct'?'8100 FT':dash,dash],s.mode==='direct');
          row(area,['291°   7.0 NM\nFALUR',alt,'−3.00°']);
          row(area,['353°   6.5 NM\nCEGIX · faf',alt,s.mode==='vectors'?'−3.00°':'0.00°'],s.mode==='vectors');
          row(area,['353°   6.1 NM\nRW35R · map','6103 FT'+(corrected?' ❄':''),'−3.00°']);
          element(area,'div','pr-rule','Missed Approach');
          if(s.mode==='missed')row(area,['CRS 352°\n6680 FT','6680 FT',dash]);
        }else{
          for(const [i,fix] of ap.fixes.entries())row(area,[fix+(i===0?' · iaf':i===ap.fixes.length-1?' · faf':''),p.constraints?.[fix]!=null?p.constraints[fix]+' FT':dash,dash],(p.direct||p.leg)===fix);
          row(area,['RW'+ap.runway,dash,dash]);
        }
      }else {element(area,'div','pr-rule',s.example?'Destination':'Approach');key(area,'Select Approach',()=>other('5-150'));}
      if(!s.example&&state().mod)key(area,'Execute MOD',()=>perform(()=>{send('execute');go('plan');}));
    }
    function showRunways(){
      bar('Runways',()=>go('plan'));const list=element(root,'div','pr-list');element(list,'div','pr-legend','Runway                   Winds                 Length × Width');
      const dep=realDep(),rws=s.example?fixtureRunways:(globalThis.FlightSuite.trainingRunways(dep?.airport)||[]).map(r=>[r.id,Math.round(r.lengthM/.3048),Math.round(r.widthM/.3048)]);
      for(const [id,length,width] of rws)key(list,'RW'+id,()=>{draftRun=id;go('confirmRun');},{value:id+'      No Wind Data      '+length+' × '+width+' FT',pressed:id===(s.example?s.rw:dep?.runway)});
    }
    function confirmRun(){
      bar('Runways',()=>go('runways'));const panel=element(root,'div','pr-confirm');element(panel,'p','','Update runway and reload procedure?');
      const actions=element(panel,'div','pr-two');key(actions,'Cancel',()=>go('runways'));key(actions,'OK',()=>perform(()=>{
        if(s.example)s.rw=draftRun;else{const dep=realDep();const r=globalThis.FlightSuite.trainingRunways(dep.airport).findIndex(r=>r.id===draftRun);
          send('loadProcedure',{type:'Departure',airport:dep.airport,variant:dep.variant,run:r,transition:dep.transitionIndex});}
        go('plan');notify();
      }));
    }
    function options(){
      bar('Approach Options',()=>go('plan'));const box=element(root,'div','pr-options'),ap=approach();
      key(box,'Activate Vectors to Final',()=>perform(()=>setMode('vectors')),{disabled:!ap});
      key(box,'Activate Missed Approach',()=>setMode('missed'),{disabled:!s.example||!ap||!['vectors','missed'].includes(s.mode)});
      const grid=element(box,'div','pr-two');
      key(grid,'Edit Approach',()=>s.example?go('editApproach'):other('5-152'),{disabled:!ap});
      key(grid,'Delete Approach',()=>go('delete'),{disabled:!ap});
      key(grid,'Direct to '+(ap?.fixes?.[0]||'IAF'),()=>perform(()=>setMode('direct')),{disabled:!ap});
      key(grid,'Approach TEMP COMP',pickTemp,{disabled:!ap});
      key(grid,'Select Arrival',()=>s.example?go('arrival'):other('5-144'));
      key(grid,'Info',()=>go('info'),{disabled:!ap});
    }
    function temperature(){
      bar('Approach Temperature Compensation',()=>go('options'));const box=element(root,'div','pr-options'),ap=approach();
      const faf=ap?.fixes?.at(-1)||'FAF',alt=s.example?8100:legData().constraints?.[faf],known=s.example&&draftTemp!==''&&Number(draftTemp)===-25;
      key(box,'Temp at Destination',()=>go('keypad'),{caption:'Temp at Destination',value:draftTemp===''?dash:draftTemp+' °C'});
      const fields=element(box,'div','pr-two');
      for(const [name,value] of [[faf+' faf',alt==null?dash:alt+' FT'],['Minimums',!s.example&&ap?.minimum!=null?ap.minimum+' FT':dash],['Compensated faf Altitude ❄',known?'8315 FT':dash],['Compensated Minimums ❄',dash]]){
        const f=element(fields,'div','pr-readout');element(f,'small','',name);element(f,'strong','',value);
      }
      key(box,'Temperature Compensation',()=>{draftComp=!draftComp;updated();},{lamp:draftComp});
      key(box,'Apply',()=>perform(()=>{
        const temp=draftTemp===''?null:Number(draftTemp);
        if(s.example){s.temp=temp;s.comp=draftComp;}
        else {Object.assign(sharedComp(),{temperature:temp,enabled:draftComp});window.dispatchEvent(new CustomEvent('avionics-change'));}
        go('plan');notify();
      }),{disabled:draftComp&&draftTemp===''});
    }
    function keypad(){
      bar('Temp at Destination',()=>go('temp'));const box=element(root,'div','pr-options');const input=element(box,'input','pr-input');
      input.type='number';input.step='1';input.value=draftTemp;input.setAttribute('aria-label','Temp at Destination °C');
      let fresh=true;const pad=element(box,'div','pr-pad');
      for(const digit of ['1','2','3','4','5','6','7','8','9','±','0','⌫'])key(pad,digit,()=>{
        const v=fresh?'':String(input.value);fresh=false;input.value=digit==='±'?String(-(Number(input.value)||0)):digit==='⌫'?v.slice(0,-1):v+digit;
      });
      key(box,'Enter',()=>{if(input.value!==''&&Number.isInteger(input.valueAsNumber)){draftTemp=input.value;go('temp');}});
    }
    function form(){
      const hdr=bar('Approach',()=>hooks.back?.(),()=>go('serviceMenu'));
      const form=element(root,'div','pr-serviceform');
      const inf=(name,v)=>{const d=element(form,'div','pr-chip');element(d,'small','',name);element(d,'span','',v);};
      inf('KICT','Wichita Eis…');const at=element(form,'div','pr-chip pr-span2');element(at,'small','','Approach');element(at,'span','','RNAV GPS Y 19L LPV');
      inf('Transition','AKAYA iaf');inf('LDG RWY','RW19L');inf('Minimums','Baro 225 FT');
      element(form,'div','');
      if(s.allow)key(form,'Service Level',()=>{level=s.level;vertical=s.vertical;manual=s.manual;go('service');},{caption:'Service Level',value:s.manual?s.level:'Auto'});else element(form,'div','');
      inf('SBAS   CH       ID','49119   W19B');
      key(form,'Clear Selections',()=>{s.loaded=false;go('empty');});key(form,'Load Approach',()=>{s.loaded=true;go('loaded');},{cls:'pr-span2'});
    }
    function service(){
      bar('Service Level Selection',()=>go('approach'));const box=element(root,'div','pr-options');
      element(box,'small','','Selected Service');element(box,'strong','',manual?level+' using '+vertical:'Auto');
      element(box,'div','pr-rule','Service Level');const gl=element(box,'div','pr-three');
      const sources=l=>l==='LPV'?['GPS']:l==='L/VNAV'?['GPS','Baro']:['None'];
      for(const lev of ['LPV','L/VNAV','LNAV'])key(gl,lev,()=>{level=lev;manual=true;if(!sources(level).includes(vertical))vertical=sources(level)[0];updated();},{pressed:level===lev});
      element(box,'div','pr-rule','Vertical Guidance Source');const gs=element(box,'div','pr-three');
      for(const src of ['GPS','Baro','None'])key(gs,src,()=>{vertical=src;manual=true;updated();},{pressed:vertical===src,disabled:!sources(level).includes(src)});
      const bottom=element(box,'div','pr-two');key(bottom,'Service',()=>{manual=!manual;updated();},{caption:'Service',value:manual?'Manual':'Auto'});
      key(bottom,'Apply',()=>{Object.assign(s,{manual,level,vertical});go('approach');notify();});
    }
    function render(){
      if(drawing)return;drawing=true;
      try{root.replaceChildren();
        switch(page){
          case 'hub':showHub();break;case 'plan':plan();break;case 'plans':planSelector();break;case 'planMenu':planMenu();break;case 'runways':showRunways();break;case 'confirmRun':confirmRun();break;
          case 'options':options();break;case 'temp':temperature();break;case 'keypad':keypad();break;case 'approach':form();break;case 'service':service();break;
          case 'editApproach':case 'info':{
            const ap=approach();bar(page==='info'?'Approach Info':'Approach',()=>go('options'));
            const box=element(root,'div','pr-options');
            for(const [label,value] of [['Airport',ap?.airport],['Approach',ap?.name],['Transition',ap?.fixes?.[0]],['LDG RWY',ap?.runway?'RW'+ap.runway:null]]){
              const cell=element(box,'div','pr-readout');element(cell,'small','',label);element(cell,'strong','',value||dash);
            }
            if(page==='editApproach')key(box,'Load Approach',()=>{s.deleted=false;go('plan');notify();});break;
          }
          case 'arrival':bar('Arrival',()=>go('options'));{const box=element(root,'div','pr-options');key(box,'FSHER.DBRY5',()=>go('plan'),{caption:'KCOS',value:'FSHER.DBRY5'});}break;
          case 'serviceMenu':bar('Approach Menu',()=>go('approach'));{const box=element(root,'div','pr-options');key(box,'Delete Procedure',()=>{s.loaded=false;go('empty');},{disabled:!s.loaded});key(box,'Allow Service Level Selection',()=>{s.allow=!s.allow;render();notify();},{lamp:s.allow});}break;
          case 'delete':bar('Delete Approach',()=>go('options'));{const box=element(root,'div','pr-confirm');element(box,'p','','Delete approach?');key(box,'Cancel',()=>go('options'));key(box,'OK',()=>perform(()=>{if(s.example)s.deleted=true;else send('removeProcedure',{type:'Approach'});go('plan');notify();}));}break;
          case 'empty':case 'loaded':bar('Approach',()=>go('approach'));{const box=element(root,'div','pr-options');element(box,'p','',page==='loaded'?'KICT · RNAV GPS Y 19L LPV':'KICT');key(box,'Approach',()=>go('approach'));}break;
        }
        if(notice){const n=element(root,'output','pr-notice',notice);n.setAttribute('role','status');}
      }finally{drawing=false;}
    }
    root.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||mirror)return;
      const left=root.querySelector('.pr-back,[data-sdu-back]');
      if(left){e.stopPropagation();e.preventDefault();left.click();}
    });
    const update=()=>{if(page!=='keypad')render();};
    const events=['procedure-study-change'];if(!s.example)events.push('flight-change');
    for(const ev of events)window.addEventListener(ev,update);
    restore();saved?.peers.add(receive);render();return ()=>{saved?.peers.delete(receive);events.forEach(ev=>window.removeEventListener(ev,update));};
  }
  function unmount(host){const dispose=mounts.get(host);if(dispose){mounts.delete(host);dispose();}}
  function mount(host,id,hooks={}){
    if(!has(id))return false;unmount(host);
    if(!hooks.example&&['5-152','5-154'].includes(id))return globalThis.GuideFMS.mount(host,id,hooks);
    const s=session(id,hooks);
    if(s.example&&planFigure(id))setMirror(s);
    if(/^SDU/.test(hooks.display||'')){
      const ok=NativeSDU.mountWindow(host,{...hooks,id,title:titles[id],ownsTitle:true},inner=>bodyAt(inner,s,hooks));if(ok)mounts.set(host,()=>NativeSDU.unmount(host));return ok;
    }
    mounts.set(host,bodyAt(host,s,hooks));return true;
  }
  return {has,title:id=>titles[id],mount,unmount,planFigure,mirrorId:()=>mirrored?mirrored.seat+mirrored.id:'',clearMirror:()=>setMirror(null),
    mirrorEmergency:seat=>{if(mirrored?.id!=='5-183'||mirrored.seat!==seat)setMirror({id:'5-183',seat,example:true});},
    mountMirror:(host,hooks)=>{
      if(mirrored?.id==='5-183'){const dispose=globalThis.GuideDeparturePerf?.mirror183(host,{...hooks,seat:mirrored.seat,example:true});if(dispose)mounts.set(host,dispose);}
      else if(mirrored)mounts.set(host,bodyAt(host,mirrored,hooks,true));
    }};
})();
