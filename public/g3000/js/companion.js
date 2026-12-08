(() => {
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const key=(name,k,on)=>'<button type="button" data-control="'+esc(k)+'"'+(typeof on==='boolean'?' aria-pressed="'+on+'"':'')+'>'+esc(name)+'</button>';
  const line=(name,value)=>'<div class="native-line"><span>'+esc(name)+'</span><b>'+esc(value)+'</b></div>';
  const field=(id,label,v,type='text',attrs='')=>'<label class="native-field">'+esc(label)+'<input name="'+id+'" type="'+type+'" value="'+esc(v)+'" '+attrs+'></label>';
  const select=(id,label,arr,v)=>'<label class="native-field">'+esc(label)+'<select name="'+id+'">'+arr.map(i=>'<option '+(i===v?'selected':'')+'>'+esc(i)+'</option>').join('')+'</select></label>';
  const keys=list=>'<div class="native-keys">'+list.join('')+'</div>';
  globalThis.DeckUI={esc,key,line,field,select,keys};
  const names=['Phone','Contacts','SXM Radio','Position Reports','Connection Settings','Intercom','Alert Settings','Inhibits'];
  const refs={'Phone':755,'Contacts':752,'SXM Radio':802,'Position Reports':785,'Connection Settings':795,Intercom:227,'Alert Settings':276,Inhibits:610};
  const spaces=['Class B/TMA/AWY','Class C/CTA','Class A/D','Restricted','MOA (Military)','Other','Arrival'];
  const inhib=['TAWS','GPWS','GS/GP','Flap Override','Stabilized Approach','SurfaceWatch','SURF IA'];
  const seat=()=>({isolate:false,volume:65,auto:true,squelch:40});
  const s={contacts:[],call:null,history:[],device:'SATCOM',wifi:false,sat:true,report:{auto:false,minutes:10,passengers:false,last:null,due:null,messages:[]},
    music:{channel:1,volume:50,mute:false,favorites:[]},ics:{pilot:seat(),copilot:seat(),passenger:seat()},
    alerts:{buffer:500,climb:18000,descent:180,spaces:Object.fromEntries(spaces.map(n=>[n,true]))},inhibits:{}};
  try{const list=JSON.parse(localStorage.getItem('pc12-sim-contacts')||'[]');if(Array.isArray(list))s.contacts=list.filter(v=>v&&typeof v.id==='string'&&typeof v.first==='string');}catch{}
  const channels=[[1,'Pilot Lounge','Music'],[8,'Cruise Jazz','Music'],[22,'Rock Flight','Music'],[50,'Sports Desk','Sports'],[82,'World News','Talk']];
  const time=t=>{const n=Math.floor(Math.max(0,t));return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':');};
  const nav=()=>window.FlightSuite?.state?.()||{};
  const now=()=>nav().simTime||0;
  const inflight=()=>globalThis.FlightDeck?.state?.onGround===false;
  function push(text,source){window.PrimePages?.pushMessage?.(text,source);}
  function saveContacts(){try{localStorage.setItem('pc12-sim-contacts',JSON.stringify(s.contacts))}catch{}}
  function report(automatic){
    const r=s.report,f=nav(),p=f.position||{},a=window.AvionicsApp.state;
    if(!inflight())return 'O envio de posição do exercício está disponível em voo.';
    if(!s.sat)return 'SATCOM indisponível no cenário.';
    const item={time:now(),lat:p.lat,lon:p.lon,alt:a.actualAltitude,hdg:a.actualHeading,pax:r.passengers,auto:automatic};
    r.last=item;r.messages.unshift(item);r.messages=r.messages.slice(0,40);r.due=now()+60*r.minutes;return 'Relatório registrado no cenário.';
  }
  let prev=0;
  window.addEventListener('flight-change',()=>{
    const n=now(),r=s.report;if(n<prev)r.due=null;prev=n;
    if(!r.auto||!inflight())return;
    if(r.due===null)r.due=n+r.minutes*60;
    if(n>=r.due&&s.sat)report(true);
  });
  function mount(host,page,display){
    let tab=({Intercom:display==='Passenger'?'Passenger':['SDU2','CPFD'].includes(display)?'Copilot':'Pilot',Phone:'Keypad',Contacts:'Stored Contacts','Connection Settings':'Connections','Alert Settings':'Alert Settings','SXM Radio':'Channels','Position Reports':'Status',Inhibits:'Inhibits'})[page];
    let msg='',draft=null,pending='',edit=false,number='',favoriteOnly=false;
    const val=id=>host.querySelector('[name="'+id+'"]')?.value;
    const tabs=items=>'<nav class="native-tabs">'+items.map(n=>key(n,'tab:'+n,tab===n)).join('')+'</nav>';
    function contactCard(c){return '<button type="button" class="native-contact" data-control="contact:'+esc(c.id)+'"><strong>'+esc([c.first,c.last].filter(Boolean).join(' '))+'</strong><small>'+esc(c.phone||c.email||'')+(c.star?' · ★':'')+'</small></button>';}
    function contacts(){
      if(edit&&draft)return field('first','First Name',draft.first,'text','maxlength="32" required')+field('last','Last Name',draft.last,'text','maxlength="40"')+select('type','Phone Type',['Mobile','Work','Home','Other'],draft.type||'Mobile')+field('phone','Phone',draft.phone,'tel','maxlength="28"')+field('email','Email',draft.email,'email','maxlength="72"')+'<label><input type="checkbox" name="star" '+(draft.star?'checked':'')+'> Favorite</label>'+keys([key('Save','save'),key('Cancel','cancel')]);
      if(draft)return line('Contact',[draft.first,draft.last].join(' '))+line(draft.type||'Phone',draft.phone||'—')+line('Email',draft.email||'—')+keys([key('Edit Contact','edit'),key('Call','use-phone'),key('Stored Contacts','cancel')]);
      return keys([key('Add Contact','add'),key('Favorites','favorites',favoriteOnly)])+s.contacts.filter(c=>!favoriteOnly||c.star).map(contactCard).join('')+(s.contacts.filter(c=>!favoriteOnly||c.star).length?'':'<p class="native-note">Nenhum contato nesta lista local.</p>');
    }
    function phone(){
      const b=tabs(['Keypad','Contacts','History']);
      if(s.call)return b+line('Call in progress',s.call.number)+line('Voice link',s.call.device)+keys([key('Mute','muteCall',s.call.mute),key('End Call','hang')]);
      if(tab==='History')return b+s.history.map(h=>line(h.number,h.device+' · '+h.duration+' s')).join('')+(s.history.length?'':'<p>Nenhuma chamada simulada.</p>');
      if(tab==='Contacts')return b+s.contacts.filter(c=>c.phone).map(contactCard).join('')+key('Manage Contacts','go:Contacts');
      return b+select('device','Voice link',['SATCOM','Bluetooth Voice'],s.device)+field('dial','Phone Number',number,'tel','maxlength="28" autocomplete="off"')+keys(['1','2','3','4','5','6','7','8','9','*','0','#','+','⌫'].map(n=>key(n,'digit:'+n)))+key('Place Call','dial')+'<p class="native-note">A chamada e o histórico ficam no simulador.</p>';
    }
    function pos(){
      const r=s.report,b=tabs(['Status','History']);
      if(tab==='History')return b+r.messages.map(m=>line((m.auto?'AUTO':'MAN')+' · '+time(m.time),[Number.isFinite(m.lat)?m.lat.toFixed(3)+' / '+m.lon.toFixed(3):'—',Math.round(m.alt)+' ft',m.pax?'PAX':'NO PAX'].join(' · '))).join('')+(r.messages.length?'':'<p>Nenhum relatório enviado no cenário.</p>');
      return b+keys([key('Automatic Reporting','autoReport',r.auto),key('Passengers Onboard','pax',r.passengers)])+field('interval','Reporting Interval · min',r.minutes,'number','min="2" max="60" step="1"')+keys([key('Enter','interval'),key('Send Position Report','send')])+line('Latest position report',r.last?time(r.last.time):'—')+line('Link',s.sat?'SATCOM · Simulated':'Offline');
    }
    function music(){const m=s.music,ch=channels.find(c=>c[0]===m.channel)||[m.channel,'– – –'];return tabs(['Channels','Favorites','Audio'])+line('Now Playing',ch[0]+' · '+ch[1])+(tab==='Audio'?field('svol','Volume · %',m.volume,'range','min="0" max="100"')+key('Mute','mute',m.mute):keys(channels.filter(c=>tab!=='Favorites'||m.favorites.includes(c[0])).map(c=>key(c[0]+' · '+c[1],'ch:'+c[0],c[0]===m.channel)))+key('Favorite','star',m.favorites.includes(m.channel)))+'<p class="native-note">Canais fictícios para praticar seleção e favoritos.</p>';}
    function connection(){return tabs(['Connections','Wi-Fi','SATCOM','Bluetooth'])+(tab==='Connections'?line('External Wi-Fi',s.wifi&&!inflight()?'Connected':'Disconnected')+line('Satellite Link',s.sat?'Available':'Off'):tab==='Wi-Fi'?line('Available Network','HANGAR-SIM')+key('Connect HANGAR-SIM','wifi',s.wifi&&!inflight()):tab==='Bluetooth'?key('Datalink Bluetooth · Pairing','go:Connectivity'):key('SATCOM','sat',s.sat));}
    function intercom(){const side=s.ics[tab.toLowerCase()];return tabs(['Pilot','Copilot','Passenger'])+keys([key('Isolate','isolate',side.isolate),key('MIC VOX Auto','vox',side.auto)])+field('icsVol','Intercom Volume · %',side.volume,'range','min="0" max="100"')+line('Volume',side.volume+'%')+(!side.auto?field('squelch','Manual Squelch · %',side.squelch,'range','min="0" max="100"')+line('Squelch',side.squelch+'%'):'');}
    function alerts(){
      const a=s.alerts;return tabs(['Alert Settings','Airspace Alerts'])+(tab==='Airspace Alerts'?keys(spaces.map(n=>key(n,'space:'+n,a.spaces[n]))):field('buffer','Alert Alt Buffer · ft',a.buffer,'number','min="0" max="10000" step="1"')+field('climb','BARO Transition ALT Climb · ft',a.climb,'number','min="0" max="45000"')+field('descent','BARO Transition LVL Descent · FL',a.descent,'number','min="0" max="450"')+key('Enter','saveAlerts'))+key('Gerar entrada de teste · Class C/CTA','alertTest');
    }
    function inhibits(){return keys(inhib.map(n=>key(n,'inh:'+n,Boolean(s.inhibits[n]))))+line('Inhibits selected',inhib.filter(n=>s.inhibits[n]).join(' · ')||'None')+(pending?line('Confirm inhibit',pending)+keys([key('OK','confirmInhibit'),key('Cancel','cancelInhibit')]):'');}
    const screens={Phone:phone,Contacts:contacts,'SXM Radio':music,'Position Reports':pos,'Connection Settings':connection,Intercom:intercom,'Alert Settings':alerts,Inhibits:inhibits};
    function render(){host.innerHTML='<section class="native-page"><h3>'+esc(page)+'</h3>'+screens[page]()+'<p class="native-status" role="status">'+esc(msg)+'</p><a class="native-ref" href="assets/pilots-guide.pdf#page='+refs[page]+'" target="_blank" rel="noopener">Pilot’s Guide · p. '+(refs[page]-20)+'</a></section>';}
    host.oninput=e=>{
      const k=e.target.name;if(k==='dial')number=e.target.value;
      if(k==='device')s.device=e.target.value;
      if(k==='svol'||k==='icsVol'||k==='squelch'){const v=Number(e.target.value);if(k==='svol')s.music.volume=v;else s.ics[tab.toLowerCase()][k==='icsVol'?'volume':'squelch']=v;const o=e.target.parentElement.nextElementSibling?.querySelector('b');if(o)o.textContent=v+'%';}
    };
    host.onclick=e=>{
      const k=e.target.closest('[data-control]')?.dataset.control;if(!k)return;msg='';
      try{
        const [cmd,x]=k.split(':');
        if(cmd==='go')return Studio.open(x);
        if(cmd==='tab'){tab=x;draft=null;edit=false;}
        else if(cmd==='contact'){
          const c=s.contacts.find(v=>v.id===x);if(!c)return;
          if(page==='Phone'){number=c.phone;tab='Keypad';}else{draft={...c};edit=false;}
        }else if(cmd==='digit'){number=x==='⌫'?number.slice(0,-1):(number+x).slice(0,28);}
        else if(cmd==='ch')s.music.channel=Number(x);
        else if(cmd==='space')s.alerts.spaces[x]=!s.alerts.spaces[x];
        else if(cmd==='inh'){if(!s.inhibits[x])pending=x;else {s.inhibits[x]=false;pending='';}}
        else switch(cmd){
          case 'add':draft={id:'C'+Date.now().toString(36),first:'',last:'',phone:'',email:''};edit=true;break;
          case 'edit':edit=true;break;
          case 'cancel':draft=null;edit=false;break;
          case 'favorites':favoriteOnly=!favoriteOnly;break;
          case 'save':{
            if(!val('first').trim()||!host.querySelector('[name=email]').checkValidity())throw Error('Confira o primeiro nome e o e-mail.');
            const next={...draft,first:val('first').trim(),last:val('last').trim(),phone:val('phone').trim(),type:val('type'),email:val('email').trim(),star:host.querySelector('[name=star]').checked};
            s.contacts=[...s.contacts.filter(c=>c.id!==next.id),next].sort((a,b)=>a.first.localeCompare(b.first));saveContacts();draft=null;edit=false;msg='Contato salvo.';break;
          }
          case 'use-phone':if(!draft.phone)throw Error('Contato sem telefone.');s.nextDial=draft.phone;return Studio.open('Phone');
          case 'dial':{
            if(!/^[+*#\d()\s-]{2,28}$/.test(number)||!/[0-9]/.test(number))throw Error('Confira o número.');
            if(s.device==='SATCOM'&&(!s.sat||window.AFCSLink?.state?.failed))throw Error('Ative o link SATCOM em Connection Settings.');
            if(s.device==='Bluetooth Voice'&&window.ExtraApps?.state?.bt!=='connected')throw Error('Pareie o tablet de estudo em Connection Settings.');
            s.call={number,device:s.device,time:Date.now(),mute:false};break;
          }
          case 'muteCall':s.call.mute=!s.call.mute;break;
          case 'hang':s.history.unshift({...s.call,duration:Math.round((Date.now()-s.call.time)/1000)});s.call=null;break;
          case 'pax':s.report.passengers=!s.report.passengers;break;
          case 'autoReport':s.report.auto=!s.report.auto;s.report.due=null;break;
          case 'interval':{const v=Number(val('interval'));if(!Number.isInteger(v)||v<2||v>60)throw Error('Informe de 2 a 60 minutos.');s.report.minutes=v;s.report.due=now()+v*60;break;}
          case 'send':msg=report(false);break;
          case 'wifi':if(inflight())throw Error('A rede Wi-Fi externa está disponível em solo.');s.wifi=!s.wifi;break;
          case 'sat':s.sat=!s.sat;break;
          case 'mute':s.music.mute=!s.music.mute;break;
          case 'star':{const m=s.music;m.favorites=m.favorites.includes(m.channel)?m.favorites.filter(v=>v!==m.channel):[...m.favorites,m.channel];break;}
          case 'vox':case 'isolate':{const q=s.ics[tab.toLowerCase()],prop=cmd==='vox'?'auto':'isolate';q[prop]=!q[prop];break;}
          case 'saveAlerts':{const inputs=[...host.querySelectorAll('input')];if(inputs.some(n=>!n.value||!n.checkValidity()))throw Error('Confira os valores de altitude.');Object.assign(s.alerts,{buffer:Number(val('buffer')),climb:Number(val('climb')),descent:Number(val('descent'))});msg='Alert Settings atualizados.';break;}
          case 'alertTest':msg=s.alerts.spaces['Class C/CTA']?'Alerta Class C/CTA enviado a Messages.':'Alerta Class C/CTA desabilitado.';if(s.alerts.spaces['Class C/CTA'])push('Class C/CTA · entrada no espaço aéreo de treino','Airspace');break;
          case 'confirmInhibit':if(pending){s.inhibits[pending]=true;push(pending+' INH','Inhibits');pending='';}break;
          case 'cancelInhibit':pending='';break;
        }
      }catch(err){msg=err.message;}
      render();window.Studio?.refresh?.();
    };
    if(page==='Phone'&&s.nextDial){number=s.nextDial;delete s.nextDial;}
    render();
  }
  globalThis.DeckComms={mount,handles:name=>names.includes(name),state:s,refs};
})();
