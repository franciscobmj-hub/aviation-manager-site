/* Timer and reminder pages, Pilot's Guide Rev A, pp. 44–51 (figures 1-40 through 1-45). */
globalThis.GuideTimers=(()=>{
  'use strict';
  const names={'1-40':'Messages','1-41':'Timers & Messages','1-42':'Edit PFD 1 Timer','1-43':'Create User Timer','1-44':'Messages','1-45':'Create Message'};
  const entries={'Timers':'1-41','Timers & MSG':'1-41','Timers & Messages':'1-41','Timers & Events':'1-41','Messages':'1-40'};
  const model=()=>globalThis.PrimePages.state,api=()=>globalThis.PrimePages.timing;
  const legend=name=>globalThis.ManualSymbols?.controlLegend(name);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fixed=id=>id==='pfd1'||id==='pfd2';
  const isInbox=id=>id==='1-40'||id==='1-44';
  const notify=reason=>api().commit(reason);
  const fmt=(seconds,clock=false)=>{
    const n=Math.max(0,Math.floor(seconds||0)),hours=String(Math.floor(n/3600)),min=String(Math.floor(n/60)%60).padStart(2,'0');
    return clock?hours.padStart(2,'0')+':'+min+' UTC':hours+':'+min+':'+String(n%60).padStart(2,'0');
  };
  const key=(action,label,html,cls='',disabled=false)=>'<button type="button" class="ns-key gt-key '+cls+'" data-native-page="'+esc(action)+'" aria-label="'+esc(label)+'"'+(disabled?' disabled':'')+'>'+(html??esc(label))+'</button>';
  const field=(cmd,label,value,cls='')=>key(cmd,label,'<small>'+esc(label)+'</small><strong>'+esc(value)+'</strong>',cls);
  const timerLabel=t=>fixed(t.id)?'PFD '+(t.id==='pfd2'?2:1)+' Timer':t.message||t.name||'User Timer';
  const getTimer=id=>model().timers.find(t=>t.id===id);
  const getMessage=id=>model().schedules.find(e=>e.id===id);
  const currentSeat=m=>m.hooks.pfdTarget==='CPFD'||m.seat==='copilot'?'pfd2':'pfd1';
  const timerAlert=m=>['Timer','Scheduled Message'].includes(m.source);
  function context(m){
    const ui=m.session.guideTimers||={};
    if(ui.page!==m.id){
      ui.page=m.id;ui.field='';ui.menu=false;ui.confirm=null;ui.error='';
      if(isInbox(m.id)){ui.inboxTab='System';ui.highlight=model().messages.filter(msg=>!msg.ack).map(msg=>msg.id);acknowledge();}
      if(m.id==='1-41'){ui.timer=null;ui.schedule=null;}
      if(['1-42','1-43'].includes(m.id))ui.schedule=null;
      if(m.id==='1-45')ui.timer=null;
      if(m.id==='1-42'&&(!ui.timer||!fixed(ui.timer.id)))ui.timer={...getTimer(currentSeat(m))};
      if(m.id==='1-43'&&(!ui.timer||fixed(ui.timer.id)))ui.timer={id:api().unique(),mode:'Elapsed Time',seconds:0,message:'User Timer',elapsed:0,started:0};
      if(m.id==='1-45'&&!ui.schedule)ui.schedule={id:api().unique(),type:'Periodic',profile:'All',interval:0,text:'MESSAGE',date:new Date().toISOString().slice(0,10),utc:0};
    }
    return ui;
  }
  function acknowledge(){
    let changed=false;
    for(const msg of model().messages)if(!msg.ack){msg.ack=true;changed=true;}
    if(changed)notify('acknowledge');
  }
  function close(m){
    const current=model();
    current.messages=current.messages.filter(msg=>!(msg.ack&&timerAlert(msg)));
    notify('acknowledge');m.hooks.back?.();
  }
  function go(m,id){m.hooks.figure?.(id);}
  function timerList(){
    const state=model();
    const cells=state.timers.map(t=>{
      const name=timerLabel(t);
      return '<section class="gt-list-item"><div class="gt-rule">'+esc(fixed(t.id)?name:'User Timer')+'</div><div>'+esc(name)+'</div><small>'+esc(t.mode)+'</small><output data-gt-time="'+esc(t.id)+'">'+fmt(api().value(t))+'</output><div class="gt-row">'+
        key('reset:'+t.id,'Reset')+key('toggle:'+t.id,t.started?'Stop':'Start')+key('edit:'+t.id,'Edit')+'</div></section>';
    });
    for(const item of state.schedules){
      const left=Math.max(0,(item.due-Date.now())/1000);
      cells.push('<section class="gt-list-item"><div class="gt-rule">Scheduled Message</div><div>'+esc(item.text)+'</div><small>'+esc(item.type)+'</small><output data-gt-reminder="'+esc(item.id)+'">'+fmt(item.active?left:0)+'</output><div class="gt-row">'+key('restart:'+item.id,'Reset')+key('edit-message:'+item.id,'Edit')+'</div></section>');
    }
    return '<div class="gt-scroll"><div class="gt-row gt-create">'+key('create','Create Timer')+key('create-message','Create Message')+'</div>'+cells.join('')+'</div>';
  }
  const tabNames=['System','SELCAL','Phone','Connext','SMS Text'];
  function inbox(m,ui){
    const seat=ui.inboxTab||'System';
    const entries=seat==='System'?model().messages.filter(msg=>!['Connext','SELCAL'].includes(msg.source)):model().messages.filter(msg=>msg.source===seat);
    return '<div class="gt-inbox"><nav>'+tabNames.map(label=>key('tab:'+label,label,null,label===seat?'gt-on':'')).join('')+'</nav><section class="gt-message-list">'+entries.map(msg=>{
      const title=msg.source==='Timer'?'TIMER EXPIRED':msg.source==='Scheduled Message'?'SCHEDULED MESSAGE':msg.source;
      return key('alert:'+msg.id,title+' '+msg.text,'<small>'+esc(title)+'</small><span>'+esc(msg.text)+'</span>','gt-msg-row'+(ui.highlight?.includes(msg.id)?' gt-highlight':''));
    }).join('')+'</section></div>';
  }
  function formTitle(m){
    const ui=context(m);
    if(ui.field)return {time:'Time',interval:'Time Interval',utc:'Time',text:'Message',date:'Date',month:'Date',day:'Date',type:'Type',profile:'Profile'}[ui.field]||names[m.id];
    if(ui.menu)return 'Timers & Messages Menu';
    if(m.id==='1-42')return 'Edit '+timerLabel(ui.timer);
    if(m.id==='1-43')return getTimer(ui.timer.id)?'Edit User Timer':'Create User Timer';
    if(m.id==='1-45')return getMessage(ui.schedule.id)?'Edit Message':'Create Message';
    return names[m.id];
  }
  function editor(m,ui){
    const f=ui.field,all=model();
    if(f==='type'||f==='profile'){
      const choices=f==='type'?['One-Time','Periodic','Scheduled Event']:['All Profiles',all.profile,...all.profiles.map(p=>p.name)];
      return '<div class="ns-stack gt-choices">'+[...new Set(choices)].map(x=>key('pick:'+x,x)).join('')+'</div>';
    }
    if(['date','month','day'].includes(f)){
      const year=Number(ui.dateParts[0]),month=Number(ui.dateParts[1]),now=new Date().getUTCFullYear();
      const vals=f==='date'?Array.from({length:Math.max(30,year-now+15)},(_,i)=>now-1+i):f==='month'?Array.from({length:12},(_,i)=>i+1):Array.from({length:new Date(Date.UTC(year,month,0)).getUTCDate()},(_,i)=>i+1);
      return '<div class="gt-calendar gt-scroll">'+vals.map(v=>key('date-part:'+v,String(v),esc(f==='month'?new Date(Date.UTC(year,v-1,1)).toLocaleString('en',{month:'short',timeZone:'UTC'}):v))).join('')+'</div>';
    }
    const text=f==='text';
    const rows=text?['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM']:['123','456','789','0'];
    const output=text?ui.input:(f==='utc'?ui.input.padEnd(4,'_').replace(/^(..)(..)$/,'$1:$2'):ui.input.padEnd(6,'_').replace(/^(..)(..)(..)$/,'$1:$2:$3'));
    return '<div class="gt-edit"><div class="gt-row gt-readout"><output>'+esc(output)+'</output>'+key('erase','Backspace',legend('Backspace'))+'</div><div class="'+(text?'gt-letters':'gt-digits')+'">'+rows.map(row=>'<div>'+[...row].map(c=>key('digit:'+c,c)).join('')+'</div>').join('')+'</div><div class="gt-row gt-submit">'+(text?key('space','Space'):'')+key('accept','Enter',legend('Enter'),'ns-enter')+'</div></div>';
  }
  function confirm(ui){
    const q=ui.confirm,all=q.kind==='allTimers'||q.kind==='allMessages';
    const text={allTimers:'Delete all user timers?',allMessages:'Delete all scheduled messages?',timer:'Delete user timer?',message:'Delete scheduled message?'}[q.kind];
    return '<div class="gt-confirm" role="dialog"><p>'+esc(text)+'</p><div class="gt-row">'+key('cancel',all?'No':'Cancel')+key('delete',all?'Yes':'OK')+'</div></div>';
  }
  function content(m){
    const ui=context(m);let html;
    if(ui.field)html=editor(m,ui);
    else if(ui.menu)html='<div class="ns-stack gt-choices">'+key('confirm:allTimers','Delete User Timers')+key('confirm:allMessages','Delete Scheduled Messages')+'</div>';
    else if(isInbox(m.id))html=inbox(m,ui);
    else if(m.id==='1-41')html=timerList();
    else if(m.id==='1-45'){
      const d=ui.schedule,event=d.type==='Scheduled Event';
      html='<div class="gt-form"><div class="gt-row">'+field('field:type','Type',d.type)+field('field:profile','Profile',d.profile==='All'?'All Profiles':d.profile)+'</div><div class="gt-row gt-time-field">'+(event?field('field:date','Date',d.date?.slice(0,10))+field('field:utc','Time',fmt(d.utc,true)):field('field:interval','Time Interval',fmt(d.interval)))+'</div>'+
        field('field:text','Message',d.text)+'<div class="gt-row">'+key('confirm:message','Delete',undefined,'',!getMessage(d.id))+key('save','Save & Start',undefined,'ns-enter')+'</div></div>';
    }else{
      const d=ui.timer;
      html='<div class="gt-form"><div class="gt-row">'+field('function','Function',d.mode)+field('field:time','Time',fmt(d.seconds))+'</div>'+(!fixed(d.id)?field('field:text','Message',d.message||d.name||'User Timer'):'')+'<div class="gt-row">'+(!fixed(d.id)?key('confirm:timer','Delete',undefined,'',!getTimer(d.id)):'')+key('save','Save & Start',undefined,'ns-enter')+'</div></div>';
    }
    return '<div class="gt-page">'+html+(ui.confirm?confirm(ui):'')+(ui.error?'<div class="gt-error" role="status">'+esc(ui.error)+'</div>':'')+'</div>';
  }
  function editField(ui,f){
    ui.field=f;const d=ui.schedule||ui.timer;
    if(f==='date'){ui.dateParts=(d.date||new Date().toISOString()).slice(0,10).split('-');return;}
    if(['type','profile'].includes(f))return;
    ui.input=f==='text'?(ui.schedule?d.text:d.message||''):f==='utc'?fmt(d.utc,true).slice(0,5).replace(':',''):fmt(f==='time'?d.seconds:d.interval).replaceAll(':','').padStart(6,'0');
    ui.fresh=true;
  }
  function accept(ui){
    const d=ui.schedule||ui.timer,field=ui.field;
    if(field==='text'){
      const value=ui.input.trim();if(!value)throw Error('Preencha Message.');
      if(ui.schedule)d.text=value;else d.message=value;
    }else{
      const size=field==='utc'?4:6,digits=ui.input.padStart(size,'0');
      if(!/^\d+$/.test(digits)||digits.length!==size)throw Error('Confira o horário.');
      const h=+digits.slice(0,2),min=+digits.slice(2,4),sec=+digits.slice(4);
      if(min>59||sec>59||field==='utc'&&h>23)throw Error('Confira o horário.');
      const seconds=h*3600+min*60+sec;
      if(field==='utc')d.utc=seconds;else if(field==='time')d.seconds=seconds;else d.interval=seconds;
    }
    ui.field='';
  }
  function save(m,ui){
    const s=model(),now=Date.now();
    if(m.id==='1-45'){
      const d={...ui.schedule},utcDate=d.date.slice(0,10);
      d.due=d.type==='Scheduled Event'?Date.parse(utcDate+'T00:00Z')+d.utc*1000:now+d.interval*1000;
      if(!d.text.trim()||!Number.isFinite(d.due)||d.due<=now)throw Error('Confira a mensagem e o horário.');
      if(d.type==='Scheduled Event')d.date=new Date(d.due).toISOString().slice(0,16);
      d.active=true;const i=s.schedules.findIndex(x=>x.id===d.id);
      if(i<0)s.schedules.push(d);else s.schedules[i]=d;
    }else{
      const d={...ui.timer};if(d.mode==='Count Down'&&d.seconds<=0)throw Error('Informe o tempo de contagem.');
      if(!fixed(d.id)){d.name=d.message||'User Timer';d.display=currentSeat(m);}
      Object.assign(d,{started:now,elapsed:0,fired:false,resetToZero:false});
      const i=s.timers.findIndex(t=>t.id===d.id);if(i<0)s.timers.push(d);else s.timers[i]=d;
    }
    notify(m.id==='1-45'?'schedule':'timer');go(m,'1-41');
  }
  function remove(m,ui){
    const s=model(),q=ui.confirm;if(!q)return;
    if(q.kind==='allTimers')s.timers=s.timers.filter(t=>fixed(t.id));
    if(q.kind==='allMessages')s.schedules=[];
    if(q.kind==='timer'&&!fixed(ui.timer?.id))s.timers=s.timers.filter(t=>t.id!==ui.timer.id);
    if(q.kind==='message')s.schedules=s.schedules.filter(t=>t.id!==ui.schedule.id);
    ui.confirm=null;ui.menu=false;notify('timer');go(m,'1-41');
  }
  function handle(code,m,refresh){
    const ui=context(m),[cmd,...rest]=code.split(':'),value=rest.join(':'),s=model();ui.error='';
    try{
      switch(cmd){
        case 'menu':ui.menu=!ui.menu;break;
        case 'create':ui.schedule=null;ui.timer=null;go(m,'1-43');break;
        case 'create-message':ui.timer=null;ui.schedule=null;go(m,'1-45');break;
        case 'edit':ui.timer={...getTimer(value)};ui.schedule=null;go(m,fixed(value)?'1-42':'1-43');break;
        case 'edit-message':{const d=getMessage(value);if(!d)break;ui.timer=null;ui.schedule={...d,utc:d.type==='Scheduled Event'?new Date(d.due).getUTCHours()*3600+new Date(d.due).getUTCMinutes()*60:0,date:(d.date||new Date().toISOString()).slice(0,10)};go(m,'1-45');break;}
        case 'toggle':if(getTimer(value))api().toggle(getTimer(value));break;
        case 'reset':if(getTimer(value))api().reset(getTimer(value));break;
        case 'restart':{const d=getMessage(value);if(d){d.due=d.type==='Scheduled Event'?Date.parse(d.date+'Z'):Date.now()+d.interval*1000;d.active=true;notify('schedule');}break;}
        case 'function':ui.timer.mode=ui.timer.mode==='Count Down'?'Elapsed Time':'Count Down';break;
        case 'field':editField(ui,value);break;
        case 'pick':if(ui.field==='type')ui.schedule.type=value;else ui.schedule.profile=value==='All Profiles'?'All':value;ui.field='';break;
        case 'date-part':{
          const i={date:0,month:1,day:2}[ui.field];ui.dateParts[i]=String(value).padStart(i?2:4,'0');
          if(i===2){ui.schedule.date=ui.dateParts.join('-');ui.field='';}else ui.field=i===0?'month':'day';break;
        }
        case 'digit':case 'space':{const ch=cmd==='space'?' ':value;ui.input=((ui.fresh?'':ui.input)+ch).slice(0,ui.field==='text'?100:ui.field==='utc'?4:6);ui.fresh=false;break;}
        case 'erase':ui.input=ui.input.slice(0,-1);ui.fresh=false;break;
        case 'accept':accept(ui);break;
        case 'save':save(m,ui);break;
        case 'confirm':ui.confirm={kind:value};break;
        case 'cancel':ui.confirm=null;break;
        case 'delete':remove(m,ui);break;
        case 'tab':if(value==='Phone')go(m,'8-40');else if(value==='SMS Text')go(m,'8-54');else ui.inboxTab=value;break;
        case 'alert':{const msg=s.messages.find(e=>e.id===value);if(!msg)break;if(timerAlert(msg)){s.messages=s.messages.filter(e=>e.id!==value);notify('acknowledge');go(m,'1-41');}else globalThis.PrimePages.acknowledge(msg.id);break;}
      }
    }catch(error){ui.error=error.message;}
    refresh();
  }
  function back(m){
    const ui=context(m);
    if(ui.confirm){ui.confirm=null;return true;}
    if(ui.field==='day'){ui.field='month';return true;}
    if(ui.field==='month'){ui.field='date';return true;}
    if(ui.field){ui.field='';return true;}if(ui.menu){ui.menu=false;return true;}
    if(isInbox(m.id))return false;
    return false;
  }
  const page={title:formTitle,renderContent:content,titleKeys:m=>m.id==='1-41'?key('menu','Timers & Messages Menu',legend('Menu')):'',onAction:handle,onBack:back};
  function mount(host,id,hooks){return globalThis.NativeSDU.mountPage(host,id,hooks,page);}
  function updateTimes(){
    for(const el of document.querySelectorAll('[data-gt-time]')){const t=getTimer(el.dataset.gtTime);if(t)el.textContent=fmt(api().value(t));}
    for(const el of document.querySelectorAll('[data-gt-reminder]')){const msg=getMessage(el.dataset.gtReminder);if(msg)el.textContent=fmt(msg.active?Math.max(0,(msg.due-Date.now())/1000):0);}
  }
  for(const id of Object.keys(names))globalThis.NativeSDU?.registerPage(id,page);
  window.addEventListener('prime-timer-tick',updateTimes);
  return {has:id=>Object.hasOwn(names,id),title:id=>names[id],entry:name=>entries[name]||null,mount,unmount:host=>globalThis.NativeSDU.unmount(host),isInbox,close};
})();
