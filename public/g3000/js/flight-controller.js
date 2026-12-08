/* Optional local hardware input. The flight model still owns the aircraft and all controls. */
(() => {
  'use strict';
  const roles=[
    {key:'rollInput',label:'Rolagem',defaultAxis:0},
    {key:'pitchInput',label:'Arfagem',defaultAxis:1},
    {key:'throttle',label:'Potência',defaultAxis:-1}
  ];
  const key='pc12.joystick.mapping.v1', scope='[data-fd-controller]';
  let mapping={};
  try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&typeof saved==='object')mapping=saved;}catch{}
  let ui=null, timer=0, enabled=false, selected=null, currentlyFocused=true;
  let signature='',lastState={},applied={},runningBefore=false;
  const node=(p,tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;p.append(e);return e;};
  const deck=()=>globalThis.FlightDeck;
  const savedConfig=()=>selected?mapping[selected.id]||{}:{};
  function channel(role){const config=savedConfig();const index=config[role.key];return Number.isInteger(index)?index:role.defaultAxis;}
  function labels(p,tag,text){return node(p,tag,'',text);}
  function reschedule(ms){clearTimeout(timer);if(ui&&(enabled||ui.details.open))timer=setTimeout(scan,ms);}
  function status(message){if(ui.status.textContent!==message)ui.status.textContent=message;}
  function release(){
    const model=deck();
    // Release only an axis we actually wrote. Keep the last power setting on disconnect.
    if(model)for(const k of ['rollInput','pitchInput'])if(applied[k]!==undefined&&model.state[k]===applied[k]&&applied[k]!==0)model.setControl(k,0);
    applied={};lastState={};runningBefore=false;
  }
  function deactivate(){release();enabled=false;if(ui)ui.toggle.checked=false;}
  function updateSettings(){
    const cfg={};
    for(const role of roles){const c=ui.fields[role.key];cfg[role.key]=Number(c.select.value);cfg[role.key+'Reverse']=c.reverse.checked;}
    if(selected){
      mapping={...mapping,[selected.id]:cfg};
      try{localStorage.setItem(key,JSON.stringify(mapping));}catch{}
    }
    release();scan();
  }
  function axes(pad){
    const config=savedConfig();
    for(const role of roles){
      const c=ui.fields[role.key];c.select.replaceChildren(new Option('Nenhum','-1'));
      for(let i=0;i<pad.axes.length;i++)c.select.add(new Option('Eixo '+(i+1),String(i)));
      const a=channel(role);c.select.value=String(a>=0&&a<pad.axes.length?a:-1);c.reverse.checked=Boolean(config[role.key+'Reverse']);
    }
  }
  function getPads(){
    if(typeof navigator.getGamepads!=='function')throw Error('Acesso a gamepad indisponível. Abra o simulador diretamente em uma janela HTTPS do navegador.');
    try{return Array.from(navigator.getGamepads()||[]).filter(p=>p&&p.connected!==false&&p.axes.length);}
    catch{throw Error('O navegador bloqueou o acesso ao controle nesta janela. Abra o simulador diretamente em uma aba do navegador e tente novamente.');}
  }
  function raw(pad,axis){return Number.isFinite(pad.axes[axis])?Math.max(-1,Math.min(1,pad.axes[axis])):null;}
  function normalized(role,val,invert){const v=invert?-val:val;
    if(role.key==='throttle')return Math.round((1+v)*50);
    // Re-scale outside the neutral zone so a deflected axis can still reach full travel.
    const amplitude=Math.abs(v);return amplitude<.065?0:Math.round(Math.sign(v)*(amplitude-.065)/.935*100)/100;
  }
  function scan(){
    clearTimeout(timer);
    if(!ui?.details.isConnected){deactivate();ui=null;install();return;}
    if(!enabled&&!ui.details.open)return;
    let pads=[];
    try{pads=getPads();}catch(e){deactivate();ui.setup.hidden=true;ui.detected.hidden=true;ui.toggle.disabled=true;status(e.message);return;}
    const listKey=JSON.stringify(pads.map(p=>[p.index,p.id,p.axes.length]));
    if(listKey!==signature){
      const previous=selected;signature=listKey;
      ui.device.replaceChildren(...pads.map(p=>new Option(p.id,String(p.index))));
      const found=pads.find(p=>previous&&p.index===previous.index&&p.id===previous.id);
      if(previous&&!found)deactivate();
      selected=found||pads[0]||null;
      if(selected){ui.device.value=String(selected.index);axes(selected);}
    }
    const pad=pads.find(p=>p.index===selected?.index&&p.id===selected?.id);
    ui.setup.hidden=!pad;ui.detected.hidden=!pad;ui.toggle.disabled=!pad;
    if(!pad){deactivate();status('Conecte um joystick ou gamepad e pressione um botão físico para identificá-lo.');reschedule(650);return;}
    const used=new Set(),config=savedConfig(),sample={};let repeated=false, assigned=0;
    for(const role of roles){const c=ui.fields[role.key],axis=Number(c.select.value),v=raw(pad,axis);
      if(v===null){c.read.textContent='—';continue;}if(used.has(axis))repeated=true;used.add(axis);assigned++;
      const value=normalized(role,v,Boolean(config[role.key+'Reverse']));sample[role.key]=value;
      const valueText=(role.key==='throttle'?value:Math.round(value*100))+'%';if(c.read.textContent!==valueText)c.read.textContent=valueText;
    }
    if(!assigned||repeated){deactivate();ui.toggle.disabled=true;status(!assigned?'Escolha um eixo para habilitar o controle.':'Selecione eixos diferentes para cada comando.');reschedule(120);return;}
    const s=deck()?.state,running=Boolean(enabled&&s?.running&&currentlyFocused&&!document.hidden&&!ui.details.closest('[hidden]'));
    if(!running&&runningBefore)release();
    if(running){
      for(const role of roles){const k=role.key,value=sample[k];if(value===undefined||value===lastState[k])continue;
        lastState[k]=value;if(deck().setControl(k,value))applied[k]=value;
      }
    }
    runningBefore=running;
    status(enabled?(running?'Controle ativo no voo.':'Controle habilitado. Os eixos serão aplicados ao retomar o voo.'):'Mova os eixos e confira as leituras antes de habilitar.');
    reschedule(enabled?50:140);
  }
  function attach(section){
    if(section.querySelector(scope))return;
    const details=node(section,'details','fd-keys fd-hardware');details.setAttribute('data-fd-controller','');
    const style=node(details,'style','');
    style.textContent='.fd-hardware .fc-body{display:grid;gap:8px;padding:8px 0 2px}.fd-hardware .fc-body [hidden]{display:none!important}.fd-hardware .fc-status{font-size:.82rem;color:#bfd0ce}.fd-hardware .fc-detected,.fd-hardware .fc-fields,.fd-hardware .fc-axis{display:flex;align-items:center;flex-wrap:wrap;gap:6px 13px}.fd-hardware .fc-fields{align-items:stretch}.fd-hardware .fc-axis{border:1px solid #385052;border-radius:5px;padding:5px 8px;flex:1 1 140px}.fd-hardware label{display:inline-flex;align-items:center;gap:6px;font:inherit}.fd-hardware .fc-axis label:first-child{font-weight:650}.fd-hardware select{max-width:100%;min-height:30px;color:inherit;background:#16262a;border:1px solid #466163;border-radius:4px;padding:3px}.fd-hardware input[type=checkbox]{width:1em;height:1em;margin:0;accent-color:#cee997}.fd-hardware output{color:#ccebaa;font-variant-numeric:tabular-nums}.fd-hardware summary{cursor:pointer}';
    node(details,'summary','','Joystick e gamepad');const body=node(details,'div','fc-body');
    const msg=node(body,'div','fc-status','Conecte um controle para configurar os eixos.');msg.setAttribute('role','status');
    const detected=node(body,'div','fc-detected');detected.hidden=true;
    const deviceLabel=labels(detected,'label','Dispositivo');const device=node(deviceLabel,'select','');
    const enableLabel=labels(detected,'label','Habilitar no voo');const toggle=node(enableLabel,'input','');toggle.type='checkbox';toggle.disabled=true;
    const setup=node(body,'div','fc-fields');setup.hidden=true;const fields={};
    for(const role of roles){const cell=node(setup,'div','fc-axis');const lbl=labels(cell,'label',role.label);const select=node(lbl,'select','');select.setAttribute('aria-label','Eixo de '+role.label.toLowerCase());
      const inv=labels(cell,'label','Inverter');const reverse=node(inv,'input','');reverse.type='checkbox';reverse.setAttribute('aria-label','Inverter '+role.label.toLowerCase());
      const read=node(cell,'output','','—');read.setAttribute('aria-label','Leitura de '+role.label.toLowerCase());read.setAttribute('aria-live','off');fields[role.key]={select,reverse,read};
      select.onchange=reverse.onchange=updateSettings;
    }
    ui={section,details,detected,device,toggle,setup,fields,status:msg};
    details.ontoggle=()=>{if(details.open||enabled)scan();else clearTimeout(timer);};
    device.onchange=()=>{deactivate();const all=getPads();selected=all.find(p=>String(p.index)===device.value)||null;if(selected)axes(selected);scan();};
    toggle.onchange=()=>{if(toggle.checked){enabled=true;lastState={};}else deactivate();scan();};
    signature='';selected=null;
  }
  function install(){
    const section=document.querySelector('.fd-deck');
    if(section)attach(section);
    else if(document.documentElement){const observer=new MutationObserver(()=>{const el=document.querySelector('.fd-deck');if(el){observer.disconnect();attach(el);}});observer.observe(document.documentElement,{childList:true,subtree:true});}
  }
  function wake(){if(ui&&(enabled||ui.details.open))scan();}
  window.addEventListener('gamepadconnected',wake);window.addEventListener('gamepaddisconnected',wake);
  window.addEventListener('blur',()=>{currentlyFocused=false;release();});window.addEventListener('focus',()=>{currentlyFocused=true;wake();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release();else wake();});
  window.addEventListener('flight-change',e=>{if(['reset','initialize','scenario'].includes(e.detail?.reason))release();});
  window.addEventListener('pagehide',()=>{clearTimeout(timer);release();});
  window.addEventListener('pageshow',wake);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();
