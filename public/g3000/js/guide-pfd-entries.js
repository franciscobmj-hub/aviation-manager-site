/* PFW entries, Pilot's Guide Rev A, figures 2-5, 2-28/29, 2-39 and 2-52. */
globalThis.GuidePfdEntries=(()=>{
  'use strict';
  const pages={'2-5':'Speed Bugs','2-29':'Bearing Pointers','2-39':'Wind','2-52':'Minimums'};
  const lookup=Object.fromEntries(Object.entries(pages).map(([id,label])=>[label,id]));
  lookup.Navigation='2-29';
  const bugGroups={Takeoff:['Vr','Vx','Vy'],Landing:['Vref','Vapp','Vga']};
  const initialBugs=structuredClone(globalThis.AvionicsApp.state.bugs);
  const legend=name=>globalThis.ManualSymbols?.controlLegend(name);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const key=(id,label,body,cls='',active,disabled=false)=>'<button type="button" class="ns-key ge-key '+cls+'" data-native-page="'+esc(id)+'" aria-label="'+esc(label)+'"'+(active==null?'':' aria-pressed="'+Boolean(active)+'"')+(disabled?' disabled':'')+'>'+(body??esc(label))+'</button>';
  const field=(name,v)=>'<small>'+esc(name)+'</small><strong>'+esc(v)+'</strong>';
  const lamp=(label,on)=>'<span>'+esc(label)+'</span><i class="ge-lamp'+(on?' ge-lit':'')+'"></i>';
  const display=m=>m.hooks.pfdTarget||(['CPFD','SDU2'].includes(m.display)?'CPFD':'PPFD');
  const seat=m=>display(m)==='CPFD'?'copilot':'pilot';
  const cfg=m=>globalThis.DeckPFD.config(display(m));
  const shared=()=>globalThis.AvionicsApp.state;
  const act=(m,name,args)=>globalThis.AvionicsApp.act(name,{seat:seat(m),...args});
  const comp=()=>shared().approachTempComp||={enabled:false,temperature:null};
  const moduleViews=new Map();
  function publish(){window.dispatchEvent(new CustomEvent('avionics-change',{detail:shared()}));globalThis.Studio?.refresh?.();}
  function session(m){
    const ui=m.session.pfdEntry||={};
    if(ui.id!==m.id){
      ui.id=m.id;ui.field='';ui.error='';ui.bugTab='Takeoff';ui.bank=null;
      if(m.id==='2-52'){
        const min=shared().minimums,temperature=comp();
        ui.mode=min.mode==='RA'?'RA':'BARO';ui.min=min.mode==='OFF'?'':String(min.value);
        ui.compensate=temperature.enabled;ui.temp=temperature.temperature;ui.fresh=true;
      }
      if(m.id==='2-39')ui.picker=true;
    }
    return ui;
  }
  function numPad(ui,action,unit='',max=3,extras=''){
    const val=ui.edit??'',length=unit==='FT'?max:unit==='°C'?2:0;
    let output=val===''?'–'.repeat(length||3):length&&val!=='-'?val.padStart(val.startsWith('-')?0:length,'0'):val;
    return '<div class="ge-pad"><div class="ge-num-value"><output>'+esc(output)+'</output><small>'+esc(unit)+'</small></div>'+key('erase','Backspace',legend('Backspace'),'ge-erase')+
      '<div class="ge-numpad">'+[...'123456789',...(unit==='°C'?['±']:['']), '0',''].map(c=>c?key(c==='±'?'sign':'digit:'+c,c,esc(c),'ge-digit'):'<i></i>').join('')+'</div><div class="ge-pad-side">'+extras+key(action,'Enter',legend('Enter'),'ns-enter',null,!val||val==='-')+'</div></div>';
  }
  function speed(m,ui){
    if(ui.field==='speed')return numPad(ui,'accept-bug','KT');
    const list=bugGroups[ui.bugTab];
    const rows=list.map(id=>{
      const b=shared().bugs[id];
      const edited=b.speed!=null&&b.speed!==initialBugs[id].speed;
      return key('bug:'+id,id,lamp(id,b.enabled),'ge-indicator',b.enabled)+
        key('speed:'+id,id+' value','<strong>'+esc(b.speed??'–––')+'<small>KT</small></strong>'+(edited?'<span aria-label="Pilot-entered">✎</span>':''),'ge-speed');
    }).join('');
    return '<div class="ge-bugs"><aside>'+Object.keys(bugGroups).map(t=>key('tab:'+t,t,null,'',t===ui.bugTab)).join('')+key('defaults','Restore Defaults')+'</aside><section>'+
      key('all:on','All On')+key('all:off','All Off')+rows+'</section></div>';
  }
  function minPage(m,ui){
    if(ui.field==='temp')return numPad(ui,'accept-temp','°C',2);
    const canTemp=ui.mode==='BARO'&&ui.compensate;
    return numPad({...ui,edit:ui.min},'accept-min','FT',5,key('mode','Mode',field('Mode',ui.mode))+
      '<div class="ge-half">'+key('comp','COMP',lamp('COMP',canTemp),'ge-indicator',canTemp,ui.mode!=='BARO')+
      key('temp','TEMP',field('TEMP',ui.temp==null?'– – °C':ui.temp+'°C'),'',null,!canTemp)+'</div>'+
      key('remove-min','Delete MINS'));
  }
  function bearing(m,ui){
    const p=shared().pfds[seat(m)];
    if(!ui.bank)return '<div class="ge-bearing">'+['brg1','brg2'].map((b,i)=>key('bank:'+b,'Nav Info '+(i+1),field('Nav Info '+(i+1),p[b]))).join('')+'</div>';
    return '<div class="ns-stack ge-bearing-list">'+['OFF','NAV1','NAV2','FMS','ADF'].map(src=>key('source:'+src,src,esc(src),'',p[ui.bank]===src)).join('')+'</div>';
  }
  const turn=(d)=>(d%360+360)%360;
  function windFace(index,m){
    const sim=globalThis.FlightDeck?.state||{},f=globalThis.FlightSuite?.state?.()||{};
    const available=Number.isFinite(sim.windDirection)&&Number.isFinite(sim.windSpeed)&&Number.isFinite(sim.heading);
    const a=(sim.windDirection-sim.heading)*Math.PI/180;
    const head=Math.round(sim.windSpeed*Math.cos(a)),cross=Math.round(sim.windSpeed*Math.sin(a));
    const mag=Math.round(turn(sim.windDirection-(f.magneticVariation||0)))%360;
    const vector=available?'<span class="ge-arrow" style="transform:rotate('+Math.round(sim.windDirection-sim.heading)+'deg)" aria-hidden="true">↓</span>':'';
    if(index===1)return '<span class="ge-wind-lines"><span>'+(available?(cross>=0?'←':'→')+' '+Math.abs(cross):'– – –')+'</span><span>'+(available?(head>=0?'↓':'↑')+' '+Math.abs(head):'– – –')+'</span></span>';
    if(index===2)return vector+'<span class="ge-wind-lines"><span>'+(available?mag.toString().padStart(3,'0')+'°M':'– – –')+'</span><span>'+(available?Math.round(sim.windSpeed)+' KT':'– – –')+'</span></span>';
    return vector+'<span class="ge-wind-lines"><span>'+(available?(head>=0?'H ':'T ')+Math.abs(head):'– – –')+'</span><span>'+(available?'X '+Math.abs(cross):'– – –')+'</span></span>';
  }
  function wind(m,ui){
    const config=cfg(m),enabled=config.wind!=='Off',selected=enabled?Number(config.wind.at(-1)):config.lastWindOption||1;
    const choices=ui.picker?'<div class="ge-wind-pick">'+[1,2,3].map(i=>key('wind-mode:'+i,'Wind option '+i,windFace(i,m),'ge-wind-option',selected===i)).join('')+'</div>':'';
    return '<div class="ge-wind"><h3>Other Settings</h3><div class="ge-wind-line">'+key('wind-enable','Wind',lamp('Wind',enabled),'ge-indicator',enabled)+
      key('wind-picker','Wind datafield',windFace(selected,m),'ge-wind-option',!!ui.picker)+'</div>'+choices+'</div>';
  }
  function content(m){
    const ui=session(m);
    const html=m.id==='2-5'?speed(m,ui):m.id==='2-39'?wind(m,ui):m.id==='2-29'?bearing(m,ui):minPage(m,ui);
    return '<div class="ge-page">'+html+(ui.error?'<div role="status" class="ge-status">'+esc(ui.error)+'</div>':'')+'</div>';
  }
  function title(m){
    const ui=session(m);
    if(m.id==='2-52'&&ui.field==='temp')return 'Destination Temp';
    if(m.id==='2-5'&&ui.field==='speed')return ui.bug;
    if(m.id==='2-29'&&ui.bank)return ui.bank==='brg1'?'Nav Info 1':'Nav Info 2';
    return m.id==='2-39'?'PFD Settings':pages[m.id];
  }
  function handle(cmd,m,refresh){
    const ui=session(m),[action,value]=cmd.split(':'),a=shared();ui.error='';
    try{
      switch(action){
        case 'tab':ui.bugTab=value;break;
        case 'bug':if(a.bugs[value].speed==null){ui.bug=value;ui.field='speed';ui.fresh=true;ui.edit='';}else act(m,'toggle-bug',{key:value});break;
        case 'speed':ui.bug=value;ui.field='speed';ui.edit=a.bugs[value].speed==null?'':String(a.bugs[value].speed);ui.fresh=true;break;
        case 'all':for(const id of bugGroups[ui.bugTab]){const b=a.bugs[id];if(b.speed!==null&&b.enabled!==(value==='on'))act(m,'toggle-bug',{key:id});}break;
        case 'defaults':for(const [name,initial] of Object.entries(initialBugs))Object.assign(a.bugs[name],initial);publish();break;
        case 'digit':case 'erase':{
          const temp=ui.field==='temp',min=m.id==='2-52'&&!temp,prop=min?'min':'edit';
          if(action==='erase')ui[prop]=(ui[prop]||'').slice(0,-1);
          else ui[prop]=((ui.fresh?'':ui[prop]||'')+value).slice(0,min?5:temp&&ui[prop]?.startsWith('-')?3:temp?2:3);
          ui.fresh=false;break;
        }
        case 'sign':ui.edit=ui.edit.startsWith('-')?ui.edit.slice(1):'-'+ui.edit;ui.fresh=false;break;
        case 'accept-bug':act(m,'bug',{key:ui.bug,value:Number(ui.edit),enabled:a.bugs[ui.bug].enabled});ui.field='';break;
        case 'mode':ui.mode=ui.mode==='BARO'?'RA':'BARO';if(ui.mode==='RA')ui.compensate=false;break;
        case 'comp':if(ui.mode==='BARO')ui.compensate=!ui.compensate;break;
        case 'temp':if(ui.mode==='BARO'&&ui.compensate){ui.field='temp';ui.edit=ui.temp==null?'':String(ui.temp);ui.fresh=true;}break;
        case 'accept-temp':ui.temp=Number(ui.edit);ui.field='';ui.fresh=true;break;
        case 'accept-min':{
          if(ui.compensate&&ui.temp==null)throw Error('Informe a temperatura do destino.');
          act(m,'minimum',{mode:ui.mode,value:Number(ui.min)});
          Object.assign(comp(),{enabled:ui.mode==='BARO'&&ui.compensate,temperature:ui.temp});
          ui.fresh=true;ui.id=null;m.hooks.back?.();break;
        }
        case 'remove-min':act(m,'minimum',{mode:'OFF'});comp().enabled=false;ui.min='';ui.fresh=true;ui.id=null;m.hooks.back?.();break;
        case 'bank':ui.bank=value;break;
        case 'source':act(m,'bearing',{key:ui.bank,value});ui.bank=null;break;
        case 'wind-enable':{const c=cfg(m);c.wind=c.wind==='Off'?'Option '+(c.lastWindOption||1):'Off';ui.picker=false;publish();break;}
        case 'wind-picker':ui.picker=!ui.picker;break;
        case 'wind-mode':{const c=cfg(m);c.lastWindOption=Number(value);c.wind='Option '+value;ui.picker=false;publish();break;}
      }
    }catch(e){ui.error=e.message;}
    refresh();
  }
  function back(m){
    const ui=session(m);ui.error='';
    if(ui.field){ui.field='';ui.fresh=true;return true;}
    if(ui.bank){ui.bank=null;return true;}
    if(m.id==='2-39'&&ui.picker){ui.picker=false;return true;}
    ui.id=null;return false;
  }
  const page={title,renderContent:content,onAction:handle,onBack:back,onLeave:m=>{if(m.session.pfdEntry)m.session.pfdEntry.id=null;}};
  function unmount(host){
    const dispose=moduleViews.get(host);if(dispose){dispose();moduleViews.delete(host);}
    globalThis.NativeSDU.unmount(host);
  }
  function mount(host,id,hooks={}){
    if(!pages[id])return false;unmount(host);
    if(!['PPFD','MFD','CPFD'].includes(hooks.display))return globalThis.NativeSDU.mountPage(host,id,hooks,page);
    const root=document.createElement('section');root.className='nsdu ge-pfw'+(hooks.compact?' ns-compact':'');
    const m=globalThis.NativeSDU.read(id,hooks),events=new AbortController();root.dataset.geFigure=id;
    const draw=()=>{root.innerHTML='<header class="ns-title">'+key('back','Back',legend('Back'))+'<span>'+esc(title(m))+'</span><i></i></header><div class="ns-body">'+content(m)+'</div>';};
    root.addEventListener('click',event=>{const btn=event.target.closest('[data-native-page]');if(!btn)return;event.stopPropagation();if(btn.dataset.nativePage==='back'){if(!back(m))hooks.back?.();draw();}else handle(btn.dataset.nativePage,m,draw);},{signal:events.signal});
    host.replaceChildren(root);moduleViews.set(host,()=>{events.abort();if(m.session.pfdEntry)m.session.pfdEntry.id=null;});draw();return true;
  }
  for(const id of Object.keys(pages))globalThis.NativeSDU?.registerPage(id,page);
  return {has:id=>Object.hasOwn(pages,id),entry:name=>lookup[name]||null,title:id=>pages[id],mount,unmount};
})();
