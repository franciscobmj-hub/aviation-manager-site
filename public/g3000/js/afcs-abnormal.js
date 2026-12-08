/* Training bench for Garmin G3000 PRIME Pilot's Guide 190-03021-01 Rev A, §7.9. */
globalThis.AfcsAbnormal = (() => {
  'use strict';
  const title='AFCS Abnormal', pages={servo:724,fault:724,edm:725};
  const labels={servo:'Esforço contra os servos',fault:'Suspeita de falha',edm:'Emergency Descent Mode'};
  const hosts=new Set();
  const deg=n=>String((Math.round(n)%360+360)%360||360).padStart(3,'0')+'°';
  const bounded=(value,lo,hi)=>Number.isFinite(value)&&value>=lo&&value<=hi;
  let session=null,ticker=null,last=0,sound=false,audio=null;
  function fresh(type){
    return {type,ap:true,alt:23000,cabin:8200,hdg:32,controller:'HDG',casSeconds:0,cabinWarning:false,
      edm:'standby',inhibited:false,selected:null,cas:[],log:[],grip:false,disc:false,isolated:false,
      effort:false,trim:0,trimmed:false,complete:false,disconnected:false,signal:''};
  }
  function clock(){return typeof performance==='undefined'?Date.now():performance.now();}
  function tone(count){
    if(!sound||typeof window==='undefined')return;
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      audio ||= new Audio();audio.resume().catch(()=>{});
      for(let i=0;i<count;i++){
        const osc=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime+i*.23;
        osc.frequency.value=750;gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.055,at+.02);
        gain.gain.exponentialRampToValueAtTime(.0001,at+.14);osc.connect(gain);gain.connect(audio.destination);osc.start(at);osc.stop(at+.16);
      }
    }catch{}
  }
  function event(s,message,chimes=0){s.log.unshift(message);s.log=s.log.slice(0,7);if(chimes)tone(chimes);}
  function evaluate(s){
    if(s.type!=='edm')return;
    const warning=s.cabin>10600;
    if(warning&&!s.cabinWarning){s.casSeconds=0;event(s,'Cabin Altitude · alerta de cabine, três toques.',3);}
    if(!warning)s.casSeconds=0;
    s.cabinWarning=warning;
    if(s.edm==='standby'&&!s.inhibited&&s.ap&&s.alt>20000&&warning&&s.casSeconds>5){
      s.edm='descent';
      s.selected={lateral:s.controller,course:(s.hdg+270)%360,vertical:'FLC',altitude:15000,at:true,speed:'VMO/MMO − 10 kt'};
      event(s,'EDM · Emergency Descent · um toque. Referências de descida selecionadas.',1);
    }
    if(s.edm==='descent'&&s.alt<=15000){
      s.edm='level';s.selected.vertical='ALT';s.selected.speed='160 kt';
      event(s,'ALT · captura de 15.000 ft. AT SPD passa a 160 kt.');
    }
    s.cas=[...(warning?['Cabin Altitude']:[]),...(['descent','level'].includes(s.edm)?['Emergency Descent']:[])];
  }
  function advance(s,seconds){
    if(!s||!Number.isFinite(seconds)||seconds<0)return;
    if(s.type==='edm'){if(s.cabinWarning)s.casSeconds+=seconds;evaluate(s);}
    if(s.type==='servo'&&s.ap&&s.effort&&seconds>0){
      // The index represents only successive visual stages, not trim travel or a calibrated rate.
      const before=Math.min(3,Math.floor(s.trim));s.trim=Math.min(3,s.trim+seconds/2);
      if(before<3&&s.trim===3)event(s,'Esforço sustentado · o compensador atingiu o batente da demonstração.');
    }
  }
  function action(s,key,value){
    if(!s)return false;
    if(key==='alt'||key==='cabin'||key==='hdg'){
      const n=Number(value);if(value===''||!bounded(n,0,key==='hdg'?360:45000))return false;s[key]=n;evaluate(s);return true;
    }
    if(key==='controller'){if(!['HDG','TRK'].includes(value))return false;s.controller=value;return true;}
    if(key==='advance'){advance(s,Number(value));return true;}
    if(key==='cabinfail'){s.cabin=11000;evaluate(s);return true;}
    if(key==='restorecabin'){s.cabin=8200;evaluate(s);return true;}
    if(key==='arrival'&&s.edm==='descent'){s.alt=15000;evaluate(s);return true;}
    if(key==='effort'&&s.ap&&s.type==='servo'){s.effort=!s.effort;if(s.effort){s.trim=Math.max(s.trim,.12);s.trimmed=false;}event(s,s.effort?'Força aplicada ao manche de profundidade com AP engajado.':'Pressão no manche liberada.');return true;}
    if(key==='grip'&&s.type==='fault'){s.grip=true;event(s,'Manche assumido na bancada.');return true;}
    if(key==='trim'&&s.disconnected){s.trim=0;s.trimmed=true;event(s,'Ajuste de compensação concluído no exercício.');return true;}
    if(key==='isolate'&&s.type==='fault'&&s.disc&&s.trimmed){s.isolated=true;event(s,'Circuito de servos e solenoides isolado na bancada.');return true;}
    if(key==='release'&&s.disc){
      s.disc=false;s.complete=s.type==='fault'&&s.isolated;
      event(s,s.isolated?'AP DISC liberado. O circuito permanece isolado.':'AP DISC liberado. A alimentação de corte pelo interruptor foi restabelecida.');
      return true;
    }
    if(key==='ap'&&s.type==='edm'&&!s.ap){s.ap=true;s.disc=false;s.disconnected=false;event(s,'AP engajado na bancada.');evaluate(s);return true;}
    if(['disc','ap','mept'].includes(key)){
      const wasEDM=['descent','level'].includes(s.edm);
      if((key==='mept'&&!wasEDM)||(key==='disc'&&s.disc))return false;
      s.ap=false;s.disconnected=true;s.effort=false;
      if(key==='disc')s.disc=true;
      if(wasEDM){s.edm='standby';s.selected=null;if(key==='disc')s.inhibited=true;}
      s.signal='AP desconectado · indicação visual e sonora';
      event(s,(wasEDM?'EDM desativado. ':'')+(key==='disc'?'AP DISC':key==='ap'?'Tecla AP':'MEPT')+' · AP desconectado.'+(wasEDM&&s.inhibited?' EDM inibido até o fim deste voo.':''),1);
      evaluate(s);return true;
    }
    return false;
  }
  function armTimer(){
    if(ticker!==null||typeof window==='undefined')return;
    last=clock();
    ticker=setInterval(()=>{const now=clock(),dt=(now-last)/1000;last=now;
      if(!session)return;
      advance(session,Math.max(0,dt));refresh();
    },300);
  }
  function start(type){
    if(!Object.hasOwn(labels,type))return false;session=fresh(type);last=clock();
    event(session,'Bancada iniciada.');armTimer();refresh();return true;
  }
  function stop(){session=null;if(ticker!==null){clearInterval(ticker);ticker=null;}refresh();}
  function refresh(){
    for(const v of hosts){if(!v.host.isConnected){hosts.delete(v);continue;}v.update();}
  }
  function useCockpit(s){
    const a=globalThis.AvionicsApp?.state,d=globalThis.FlightDeck?.state;if(!s||!a)return false;
    // Pressure altitude for this exercise uses the uncorrected MSL model value, independent of the BARO selector.
    s.alt=Math.round(d?.altitude??a.actualAltitude);s.hdg=Math.round(a.actualHeading)||360;s.ap=Boolean(a.ap);
    s.disc=false;s.disconnected=!s.ap;evaluate(s);event(s,'Altitude, proa e condição do AP copiadas do voo do simulador.');return true;
  }
  function transferDisconnect(s){
    const api=globalThis.AvionicsApp;if(!s?.disconnected||!api?.state?.ap)return false;
    api.act('mode',{value:'AP'});globalThis.CockpitPanel?.tick?.();
    globalThis.PrimePages?.pushMessage?.('AP desconectado pelo exercício da seção 7.9.','AFCS · SIM');
    event(s,'Desconexão aplicada ao AP do voo do simulador.');return true;
  }
  function mount(host,name=title){
    if(!host||!handles(name))return false;
    for(const old of hosts)if(old.host===host||!old.host.isConnected)hosts.delete(old);
    const {esc,key,keys,line,field,select}=globalThis.DeckUI;
    const v={host,tab:session?.type||'servo',update:null};
    host.innerHTML='<section class="native-page"><h3>AFCS · Operação anormal</h3><nav class="native-tabs" data-abs-tabs></nav><div data-abs-body></div><div data-abs-state aria-live="off"></div><p data-abs-message class="native-status" role="status"></p><div data-abs-links></div></section>';
    const tabs=host.querySelector('[data-abs-tabs]'),body=host.querySelector('[data-abs-body]'),live=host.querySelector('[data-abs-state]'),status=host.querySelector('[data-abs-message]'),links=host.querySelector('[data-abs-links]');
    let layout='',lastLive='',lastMessage='',prompt='';
    const notes={
      servo:'Observe a compensação automática quando há pressão no manche com o piloto automático engajado. A posição do compensador é qualitativa.',
      fault:'Acompanhe a desconexão, a alimentação dos motores e o isolamento elétrico de um circuito de demonstração. O circuito é esquemático.',
      edm:'Varie a altitude de pressão, a altitude de cabine, o AP e a duração do aviso. O evento de chegada permite observar a captura e a mudança da referência de velocidade.'
    };
    function renderControls(s){
      if(!s)return '<p class="native-note">'+notes[v.tab]+'</p>'+keys([key('Iniciar exercício','start')]);
      let controls='<p class="native-note">'+notes[v.tab]+'</p>';
      if(v.tab==='servo')controls+=keys([key(s.effort?'Liberar esforço':'Aplicar esforço ao manche','effort',s.effort),key('Avançar esforço sustentado','hold'),key('AP DISC','disc'),key('Recompensar','trim')]);
      if(v.tab==='fault')controls+=keys([key('Assumir manche','grip',s.grip),key('Pressionar e manter AP DISC','disc',s.disc),key('Recompensar','trim',s.trimmed),key('Isolar circuito da bancada','isolate',s.isolated),key('Soltar AP DISC','release')]);
      if(v.tab==='edm')controls+=field('pressure','Altitude de pressão da aeronave · ft',s.alt,'number','min="0" max="45000" step="1"')+
        field('cabin','Altitude de cabine · ft',s.cabin,'number','min="0" max="45000" step="1"')+field('heading','Proa de referência · °',s.hdg,'number','min="0" max="360" step="1"')+
        select('controller','Seletor lateral',['HDG','TRK'],s.controller)+keys([key('Aplicar condições','conditions'),key(s.ap?'Desconectar AP':'Engajar AP','ap',s.ap),key('Despressurizar cabine','cabinfail'),key('Restabelecer cabine','restorecabin'),key('Avançar 1 s','second'),key('Chegada a 15.000 ft','arrival'),key('AP DISC','disc'),key('Trim elétrico manual · MEPT','mept')]);
      return controls+keys([key('Copiar indicações do cockpit','import'),...(s.disconnected&&globalThis.AvionicsApp?.state?.ap?[key('Aplicar desconexão ao AP do cockpit','applyDisconnect')]:[]),key(sound?'Silenciar sons didáticos':'Ativar sons didáticos','sound',sound),key('Encerrar exercício','end')]);
    }
    function renderState(s){
      if(!s)return '';
      let output=line('AP',s.ap?'Engajado':'Desengajado');
      if(v.tab==='edm'){
        const sel=s.selected,active=s.edm!=='standby';
        output+=line('Altitude / cabine',s.alt.toLocaleString('pt-BR')+' / '+s.cabin.toLocaleString('pt-BR')+' ft')+
          line('Tempo do aviso de cabine',s.casSeconds.toFixed(1)+' s')+
          line('CAS',s.cas.length?s.cas.join(' · '):'—')+line('EDM',s.inhibited?'Inibido neste voo':active?'EDM · '+(s.edm==='descent'?'Descida':'Nivelado'):'Aguardando condições');
        if(sel)output+='<div class="sbox" aria-label="AFCS Status Box"><strong style="color:#ff7373">EDM</strong>'+
          line('FMA · modos ativos',[sel.lateral,'AP',sel.vertical,'AT'].join(' '))+line('Referência lateral',deg(sel.course))+
          line('Altitude selecionada','15.000 ft')+line(s.edm==='level'?'AT SPD':'Referência de velocidade',sel.speed)+'</div>';
      }else{
        output+=line('Manche',s.type==='servo'?(s.effort?'Sob pressão':'Sem pressão aplicada'):(s.grip?'Assumido':'Disponível'))+
          line('Compensador',s.trim===0?'Equilibrado':s.trim>=3?'Batente do exercício':s.trim>=1?'Fora de compensação':'Em movimento')+
          line('AP DISC',s.disc?'Mantido':'Liberado');
        if(v.tab==='fault')output+=line('Alimentação · trim / servos / solenoides',s.isolated?'Circuito isolado':s.disc?'Interrompida pelo AP DISC':'Disponível')+
          line('Etapa',s.complete?'Isolamento concluído':s.isolated?'Liberar AP DISC':s.trimmed?'Isolar circuito':s.disc?'Conferir compensação':s.grip?'Manche assumido':'Sinal de falha simulado');
        if(s.disconnected&&s.trim>0)output+=line('Força após desconexão','Maior esforço esperado até recompensar');
        if(s.signal)output+=line('Alerta',s.signal);
      }
      if(s.log.length)output+='<details><summary>Eventos recentes</summary><ul>'+s.log.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></details>';
      return output;
    }
    function update(){
      const s=session?.type===v.tab?session:null;
      const structure=JSON.stringify([v.tab,Boolean(s),s?.ap,s?.effort,s?.disc,s?.isolated,s?.trimmed,s?.grip,s?.disconnected,sound,
        Boolean(s?.disconnected&&globalThis.AvionicsApp?.state?.ap)]);
      if(structure!==layout){
        tabs.innerHTML=Object.entries(labels).map(([id,n])=>key(n,'tab:'+id,v.tab===id)).join('');
        body.innerHTML=renderControls(s);
        const p=pages[v.tab];links.innerHTML='<a class="native-ref" target="_blank" rel="noopener" href="assets/pilots-guide.pdf#page='+p+'">Pilot’s Guide · seção 7.9 · p. '+(p-20)+' ↗</a>';
        layout=structure;
      }
      const next=renderState(s);if(next!==lastLive){
        const expanded=live.querySelector('details')?.open;live.innerHTML=next;if(expanded&&live.querySelector('details'))live.querySelector('details').open=true;lastLive=next;
      }
      const msg=prompt||(s?.log[0]||'');if(msg!==lastMessage){status.textContent=msg;lastMessage=msg;}
    }
    v.update=update;hosts.add(v);update();
    host.onclick=e=>{
      const k=e.target.closest('[data-control]')?.dataset.control;if(!k)return;
      prompt='';
      if(k.startsWith('tab:')){v.tab=k.slice(4);update();return;}
      if(k==='start'){start(v.tab);return;}
      if(k==='end'){stop();return;}
      const s=session?.type===v.tab?session:null;if(!s)return;
      if(k==='sound'){sound=!sound;if(sound)tone(1);}
      else if(k==='conditions'){
        const values=['pressure','cabin','heading'].map(id=>body.querySelector('[name="'+id+'"]'));
        if(values.some(n=>!n.value||!n.checkValidity()))prompt='Confira as três leituras da bancada.';
        else{[s.alt,s.cabin,s.hdg]=values.map(el=>Number(el.value));s.controller=body.querySelector('[name="controller"]').value;evaluate(s);event(s,'Condições aplicadas.');}
      }else if(k==='import'){useCockpit(s);layout='';}
      else if(k==='applyDisconnect'){if(!transferDisconnect(s))prompt='O AP do cockpit já está desengajado.';}
      else{
        const ok=k==='hold'?action(s,'advance',6.1):k==='second'?action(s,'advance',1):action(s,k);
        if(!ok)prompt='Comando indisponível nesta condição. Confira as indicações do exercício.';
        if(['cabinfail','restorecabin','arrival'].includes(k))layout='';
      }
      refresh();
    };
    return {destroy(){hosts.delete(v);host.onclick=null;}};
  }
  function handles(name){return name===title||name==='AFCS Abnormal Operation';}
  return {mount,handles,start,stop,get state(){return session;},refs:{[title]:724}};
})();
