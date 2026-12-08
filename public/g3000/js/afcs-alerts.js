/* Local recognition exercise, Garmin G3000 PRIME Pilot’s Guide §7.8. */
globalThis.AfcsAlerts=(()=>{
  'use strict';
  const title='AFCS Alerts';
  const statuses={
    EDM:{label:'EDM',color:'amber',text:'Emergency Descent Mode ativo.'},
    AFCS:{label:'AFCS',color:'red',text:'Falha do sistema. AP e compensador elétrico manual (MEPT) indisponíveis. O diretor de voo pode continuar disponível.'},
    PFT:{label:'PFT',color:'white',text:'Teste pré-voo do AFCS em andamento.'},
    FAILED:{label:'PFT',color:'red',text:'O teste pré-voo do AFCS falhou.'}
  };
  const messages=[
    ['AP MAN','AP · desconexão manual','Autopilot disconnect tone','Desconexão manual do piloto automático.'],
    ['AP AUTO','AP · desconexão automática','Autopilot disconnect tone','Desconexão automática do piloto automático.','AP'],
    ['AT MAN','AT · desconexão manual','Autothrottle','Desconexão manual da potência automática.'],
    ['AT AUTO','AT · desconexão automática','Autothrottle','Desconexão automática da potência automática.','AT'],
    ['AT PROT','Proteção de baixa velocidade','Engaging Autothrottle','A proteção de baixa velocidade aciona a potência automática.'],
    ['SPEED','Excesso de velocidade','Speed','Aviso de excesso de velocidade.'],
    ['STALL','Alerta de estol','Stall','Aviso de estol.'],
    ['TRIM','Disparo do compensador','Trim Runaway','Disparo do compensador de arfagem ou guinada.'],
    ['TRACK','Ponto vertical próximo','Vertical Track tone','Menos de um minuto até BOC, TOC, BOD ou TOD.']
  ];
  const supported=['PIT','VS','FLC','PATH','ALTS','ALTV'];
  let active=null;
  const fresh=()=>({flags:{},pft:'',mode:'VS',fd:true,at:false,excess:false,prot:false,repeat:{},last:'',log:[]});
  const node=(p,tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;p.append(n);return n;};
  const row=p=>node(p,'div','native-controls');
  function btn(parent,text,fn,pressed,disabled=false){const b=node(parent,'button','',text);b.type='button';b.onclick=fn;b.disabled=disabled;if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));return b;}
  function attached(v){return Boolean(v&&v.host.contains(v.box)&&v.box.isConnected&&(!v.dialog||v.dialog.open)&&!document.hidden);}
  function current(){return attached(active)?active:null;}
  function selected(s){return s.pft==='failed'?statuses.FAILED:s.pft==='run'?statuses.PFT:s.flags.AFCS?statuses.AFCS:s.flags.EDM?statuses.EDM:null;}
  function indications(){
    const v=current(),s=v?.s,flag=s?selected(s):null,on=Boolean(s&&s.excess&&s.fd&&!s.at&&!s.prot&&supported.includes(s.mode));
    return {status:flag?.label||'',tone:flag?.color||'',vertical:on?'OVSP':'',speed:on?'MAXSPD':'',at:s?.prot?'PROT':''};
  }
  function change(){window.dispatchEvent(new CustomEvent('afcs-alerts-change',{detail:indications()}));}
  function log(v,text){v.s.last=text;v.s.log.unshift(text);v.s.log.length=Math.min(8,v.s.log.length);}
  function tone(v,high=false){
    if(!v.sound||!attached(v)||!v.audio)return;
    try{const ctx=v.audio,osc=ctx.createOscillator(),amp=ctx.createGain(),now=ctx.currentTime;
      osc.type='sine';osc.frequency.value=high?860:640;amp.gain.setValueAtTime(.0001,now);amp.gain.exponentialRampToValueAtTime(.052,now+.02);amp.gain.exponentialRampToValueAtTime(.0001,now+.21);
      osc.connect(amp);amp.connect(ctx.destination);osc.start(now);osc.stop(now+.22);
    }catch{}
  }
  function stopSound(v){if(v.audio){v.audio.close().catch(()=>{});v.audio=null;}v.sound=false;}
  function stop(){
    const v=active;if(!v)return;active=null;
    clearInterval(v.timer);v.watch.disconnect();v.dialog?.removeEventListener('close',v.onClose);
    document.removeEventListener('visibilitychange',v.onHidden);window.removeEventListener('pagehide',v.onClose);
    stopSound(v);change();
  }
  function acknowledge(id){
    const v=current();if(!v||!v.s.repeat[id])return false;
    delete v.s.repeat[id];log(v,id==='AP'?'AP DISC · aviso contínuo reconhecido.':'AT DISC / AT Key · aviso contínuo reconhecido.');
    render(v);change();return true;
  }
  function inject(v,m){
    const [id,,label,explanation,repeats]=m;
    if(repeats)v.s.repeat[repeats]=true;
    else if(id==='AP MAN')delete v.s.repeat.AP;
    else if(id==='AT MAN')delete v.s.repeat.AT;
    log(v,label+' · '+explanation+(repeats?' Repetição até reconhecimento.':''));
    tone(v,id==='TRACK');render(v);change();
  }
  function statusTab(v,body){
    const s=v.s,flag=selected(s),r=row(body);node(body,'p','',flag?flag.text:'Nenhuma mensagem na caixa de status.');
    for(const [key,label] of [['EDM','Injetar EDM'],['AFCS','Injetar falha AFCS']])btn(r,label,()=>{s.flags[key]=!s.flags[key];log(v,s.flags[key]?label:'Retirado · '+key);render(v);change();},Boolean(s.flags[key]));
    const checks=row(body);
    btn(checks,'Iniciar PFT',()=>{s.pft='run';log(v,'Teste pré-voo em execução.');render(v);change();},s.pft==='run');
    btn(checks,'PFT concluído',()=>{s.pft='';log(v,'Teste pré-voo concluído · sinal sonoro.');tone(v,true);render(v);change();},undefined,s.pft!=='run');
    btn(checks,'PFT falhou',()=>{s.pft='failed';log(v,'Falha no teste pré-voo · sinal sonoro.');tone(v,true);render(v);change();},s.pft==='failed',s.pft!=='run');
    if(s.pft==='failed')btn(checks,'Retirar falha de teste',()=>{s.pft='';log(v,'Falha PFT retirada do exercício.');render(v);change();});
    node(body,'p','native-note','Combine as condições para verificar a prioridade. Apenas a de maior prioridade aparece sob a caixa do AFCS.');
  }
  function auralTab(v,body){
    node(body,'p','native-note','Escolha um evento para reproduzir sua indicação. O texto mostra a chamada ou o nome do tom. O áudio opcional usa sinais didáticos.');
    const r=row(body);for(const item of messages)btn(r,item[1],()=>inject(v,item));
    const a=row(body);btn(a,'AP DISC',()=>acknowledge('AP'),undefined,!v.s.repeat.AP);btn(a,'AT DISC / AT Key',()=>acknowledge('AT'),undefined,!v.s.repeat.AT);
    const rr=Object.keys(v.s.repeat);node(body,'p','',rr.length?'Aviso contínuo · '+rr.join(' + '):'Sem aviso contínuo.');
  }
  function speedTab(v,body){
    const s=v.s,r=row(body),lbl=node(r,'label','','Modo vertical do cenário '),sel=node(lbl,'select','');
    for(const mode of [...supported,'ALT','GS','GP'])sel.add(new Option(mode,mode,false,mode===s.mode));
    sel.onchange=()=>{s.mode=sel.value;s.prot=false;render(v);change();};
    btn(r,'FD '+(s.fd?'ON':'OFF'),()=>{s.fd=!s.fd;s.prot=false;render(v);change();},s.fd);
    btn(r,'AT '+(s.at?'ON':'OFF'),()=>{s.at=!s.at;s.prot=false;render(v);change();},s.at);
    const keys=row(body);btn(keys,s.excess?'Resolver excesso':'Injetar excesso',()=>{s.excess=!s.excess;if(!s.excess)s.prot=false;log(v,s.excess?'Excesso de velocidade injetado.':'Condição resolvida.');render(v);change();},s.excess);
    const on=indications().vertical==='OVSP';
    btn(keys,'Injetar persistência → AT PROT',()=>{s.prot=true;log(v,'Excesso persistente · potência automática em PROT.');render(v);change();},s.prot,!on);
    const text=!s.excess?'Injete a condição e observe as indicações.':s.prot?'Condição persistente. O cenário mostra AT PROT até a resolução.':s.at?'Com a potência automática engatada, o modo AT ativo fornece proteção continuamente.':!s.fd?'O diretor de voo está desligado.':on?'O diretor de voo limita o comando de arfagem. MAXSPD ocupa a referência de velocidade e OVSP ocupa o modo vertical.':'O modo '+s.mode+' fica fora da proteção de excesso de velocidade do AP/FD.';
    node(body,'p','',text);node(body,'p','native-note','O excesso é um evento injetado. As velocidades e os limites do avião não são calculados neste exercício.');
  }
  function render(v){
    const s=v.s;v.box.replaceChildren();const heading=node(v.box,'h3','','AFCS · Anunciações e alertas');heading.tabIndex=-1;
    const tabLabels=['Status AFCS','Avisos sonoros','Proteção de velocidade'];const tabs=node(v.box,'nav','native-tabs');tabs.setAttribute('aria-label','Exercício AFCS');
    for(const tab of tabLabels)btn(tabs,tab,()=>{v.tab=tab;render(v);},v.tab===tab);
    const read=node(v.box,'div','');read.style.cssText='display:flex;flex-wrap:wrap;align-items:center;padding:8px 12px;gap:12px;border:1px solid #45616c;border-radius:5px;background:#081116';
    const state=indications(),flag=selected(s);const badge=(label,value,color)=>{const el=node(read,'span','','');node(el,'small','',label+' ');const mark=node(el,'b','',value||'—');mark.style.cssText='display:inline-block;min-width:3ch;padding:2px 5px;text-align:center;background:'+(color==='red'?'#b32c35':color==='amber'?'#f9bb37':color==='white'?'#e2ecee':'#101d24')+';color:'+(color==='white'||color==='amber'?'#10191d':'#f6ffff');return mark;};
    badge('AFCS STATUS',flag?.label,flag?.color);if(v.tab==='Proteção de velocidade'){const speed=badge('SPD REF',state.speed,state.speed?'amber':'');if(state.speed&&!matchMedia('(prefers-reduced-motion: reduce)').matches)speed.animate?.([{opacity:1},{opacity:.4},{opacity:1}],{duration:1100,iterations:Infinity});badge('VERT',state.vertical||s.mode);badge('AT',state.at||(s.at?'ON':'OFF'));}
    const body=node(v.box,'div','');if(v.tab===tabLabels[0])statusTab(v,body);else if(v.tab===tabLabels[1])auralTab(v,body);else speedTab(v,body);
    const announcement=node(body,'p','native-status',s.last);announcement.setAttribute('role','status');
    const foot=row(v.box);
    btn(foot,v.sound?'Silenciar sinais':'Ouvir sinais didáticos',async()=>{
      if(v.sound)stopSound(v);
      else{try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error();v.audio=new Audio();await v.audio.resume();if(v!==active)return;v.sound=true;tone(v,true);}catch{log(v,'O áudio está indisponível neste navegador.');}}
      render(v);
    },v.sound);
    btn(foot,'Encerrar exercício',()=>{stop();v.box.replaceChildren();node(v.box,'p','native-status','Exercício encerrado.');btn(v.box,'Reiniciar exercício',()=>mount(v.host));});
    btn(foot,'Guia · pp. 702–703',()=>globalThis.Studio?.tab?.('guide',v.tab===tabLabels[2]?723:722));
    if(s.log.length){const logList=node(v.box,'details','');node(logList,'summary','','Histórico do exercício');const ol=node(logList,'ol','');for(const line of s.log)node(ol,'li','',line);}
  }
  function mount(host){
    if(!host)return false;stop();const box=document.createElement('section');box.className='native-page';host.replaceChildren(box);
    const v={s:fresh(),tab:'Status AFCS',host,box,dialog:host.closest('dialog'),audio:null,sound:false};
    active=v;v.onClose=()=>{if(v===active)stop();};v.onHidden=()=>{if(document.hidden&&v===active){stop();v.box.replaceChildren();btn(v.box,'Reiniciar exercício',()=>mount(host));}};
    v.watch=new MutationObserver(()=>{if(v===active&&!attached(v))stop();});
    // Watch the containing app frame, since the shell replaces that frame on navigation.
    v.watch.observe(v.dialog||document.body,v.dialog?{subtree:true,childList:true,attributes:true,attributeFilter:['open']}:{subtree:true,childList:true});
    v.dialog?.addEventListener('close',v.onClose);document.addEventListener('visibilitychange',v.onHidden);window.addEventListener('pagehide',v.onClose);
    v.timer=setInterval(()=>{if(!attached(v)){stop();return;}if(v.s.repeat.AP||v.s.repeat.AT)tone(v);},1250);
    render(v);change();return true;
  }
  return Object.freeze({mount,stop,acknowledge,cue:()=>indications().status,indications,handles:name=>name===title||name==='AFCS Annunciations and Alerts',refs:{[title]:722}});
})();
