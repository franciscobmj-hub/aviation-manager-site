/* Touch-entry companion for the shared, local G3000 familiarization radio state. */
(() => {
  'use strict';
  const radios=['COM1','COM2','NAV1','NAV2'],key='pc12.radio.find.v1';
  const models=new Set();
  let store={recent:{COM:[],NAV:[]},presets:{COM:[],NAV:[]},vfr:'1200'};
  try{const saved=JSON.parse(localStorage.getItem(key));if(saved?.recent&&saved?.presets&&/^[0-7]{4}$/.test(saved.vfr))store=saved;}catch{}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(store));}catch{}};
  const band=name=>name.startsWith('NAV')?'NAV':'COM';
  const node=(p,tag,cls,txt)=>{const e=document.createElement(tag);e.className=cls;if(txt!==undefined)e.textContent=txt;p.append(e);return e;};
  const group=(p,cls)=>node(p,'div',cls);
  function button(p,label,fn,cls=''){const b=node(p,'button','rp-button '+cls,label);b.type='button';b.onclick=fn;return b;}
  const app=()=>globalThis.AvionicsApp;
  const spaced=(digits,len)=>digits.padEnd(len,'_').replace(/^(...)(.+)$/,'$1.$2');
  function storeRecent(radio,val){const b=band(radio);store.recent[b]=[val,...store.recent[b].filter(v=>v!==val)].slice(0,20);save();}
  function live(v){
    if(!v.section.isConnected)return;
    const s=app().state,isCode=v.radio==='Transponder';
    const selected=isCode?s.xpdrCode:s[v.radio.toLowerCase()].standby;
    v.display.textContent=v.digits===null?selected:isCode?v.digits.padEnd(4,'_'):spaced(v.digits,v.radio.startsWith('NAV')?5:6);
    v.active.textContent=isCode?s.xpdrMode+(s.ident?' · IDENT':''):s[v.radio.toLowerCase()].active+' MHz';
    v.control.textContent=isCode?'Code':v.radio+' STBY';v.meta.textContent=isCode?'XPDR / TCAS':'ACTV';
    if(v.ident)v.ident.disabled=s.xpdrMode==='STBY';v.status.textContent=v.msg||'';
  }
  function activate(v,radio){
    v.radio=radio;v.digits=null;v.tab='';v.form=null;v.msg='';draw(v);
  }
  function enterDigit(v,d){const max=v.radio==='Transponder'?4:v.radio.startsWith('NAV')?5:6;const next=v.digits??'';if(next.length>=max)return;v.digits=next+d;v.msg='';live(v);}
  function erase(v){if(v.digits===null){const s=app().state;v.digits=(v.radio==='Transponder'?s.xpdrCode:s[v.radio.toLowerCase()].standby).replace('.','');}v.digits=v.digits.slice(0,-1);v.msg='';live(v);}
  function value(v){
    if(v.radio==='Transponder'){const c=v.digits??app().state.xpdrCode;if(!/^[0-7]{4}$/.test(c))throw Error('Insira quatro dígitos de 0 a 7.');return c;}
    if(v.digits===null)return app().state[v.radio.toLowerCase()].standby;
    if(v.digits.length<3)throw Error('Complete a frequência em MHz.');
    const b=band(v.radio);const num=v.digits.padEnd(b==='COM'?6:5,'0');return app().frequency(v.radio,num.slice(0,3)+'.'+num.slice(3));
  }
  function apply(v,action){
    try{const s=app().state;
      if(action==='ident'&&s.xpdrMode==='STBY')throw Error('IDENT indisponível neste modo.');
      if(v.radio==='Transponder'){const code=value(v);app().act('code',{value:code,seat:v.seat});if(action==='ident')app().act('ident',{seat:v.seat});v.msg=action==='ident'?'IDENT ativo.':'Código '+code+' aplicado.';}
      else {const mhz=value(v);app().act('frequency',{radio:v.radio,value:mhz,transfer:action==='transfer',seat:v.seat});v.msg=v.radio+' '+(action==='transfer'?'ACTV':'STBY')+' · '+mhz+' MHz';}
      v.digits=null;v.tab='';
    }catch(e){v.msg=e.message;}draw(v);
  }
  const findTabs=['Recent','Nearest','Destination','Flight Plan','Presets'];
  function list(v){
    const s=app().state,b=band(v.radio),view=group(v.section,'rp-find');
    const bar=group(view,'rp-row');for(const tab of findTabs){const bt=button(bar,tab,()=>{v.tab=tab;v.form=null;draw(v);},v.tab===tab?'rp-on':'');bt.setAttribute('aria-pressed',String(v.tab===tab));}
    const select=(p,label,f)=>button(p,label,()=>{try{const normalized=app().frequency(v.radio,f);v.digits=normalized.replace('.','');v.msg='Confirme com Enter ou Transfer.';v.tab='';draw(v);}catch(e){v.msg=e.message;live(v);}},'rp-pick');
    if(v.tab==='Presets'){
      if(v.form){presetEditor(v,view);return;}
      const presets=store.presets[b];button(view,'Create Preset',()=>{v.form={index:-1,name:'',frequency:s[v.radio.toLowerCase()].standby};draw(v);});
      presets.forEach((e,i)=>{const l=group(view,'rp-row');select(l,e.name+' · '+e.frequency,e.frequency);button(l,'Edit',()=>{v.form={index:i,...e};draw(v);});if(i>0)button(l,'↑',()=>{[presets[i-1],presets[i]]=[e,presets[i-1]];save();draw(v);}).setAttribute('aria-label','Subir '+e.name);});
      if(!presets.length)node(view,'small','rp-note','Nenhum preset salvo neste grupo.');return;
    }
    if(v.tab==='Recent'){
      const recent=store.recent[b];if(!recent.length)node(view,'small','rp-note','As frequências usadas no exercício aparecerão aqui.');
      for(const frequency of recent)select(view,frequency+' MHz',frequency);return;
    }
    const f=globalThis.FlightSuite?.state?.()||{},points=f.points||[],route=f.route||[];
    const ids=v.tab==='Destination'?route.slice(-1):v.tab==='Flight Plan'?route:points.filter(x=>x.type==='Airport'&&!x.legacy).sort((x,y)=>Math.hypot(x.x-f.position.x,x.y-f.position.y)-Math.hypot(y.x-f.position.x,y.y-f.position.y)).map(x=>x.id);
    let n=0;
    if(b==='COM')for(const id of ids){const rows=globalThis.FlightSuite?.frequencies?.(id)||[];for(const entry of rows){const [name,freq]=Array.isArray(entry)?entry:[entry.name,entry.frequency];if(!freq)continue;select(view,id+' · '+name+' · '+freq,freq);n++;}}
    if(!n)node(view,'small','rp-note','Nenhuma frequência '+b+' cadastrada para esta seleção na base do cenário.');
  }
  function presetEditor(v,parent){
    const b=band(v.radio),entry=v.form;const f=group(parent,'rp-editor');const field=(label,val)=>{const row=node(f,'label','rp-field',label);const inp=node(row,'input','');inp.type='text';inp.maxLength=30;inp.value=val;inp.setAttribute('aria-label',label);return inp;};
    const name=field('Preset Name',entry.name),freq=field('Preset Frequency · MHz',entry.frequency);
    const bar=group(f,'rp-row');button(bar,'Save Preset',()=>{try{const text=name.value.trim(),normalized=app().frequency(v.radio,freq.value);if(!text)throw Error('Insira um nome para o preset.');const a=store.presets[b];if(a.some((e,i)=>i!==entry.index&&e.name.toLowerCase()===text.toLowerCase()))throw Error('O nome já está em uso.');
      const e={name:text,frequency:normalized};if(entry.index===-1)a.push(e);else a[entry.index]=e;save();v.form=null;v.msg='Preset salvo.';draw(v);
    }catch(e){v.msg=e.message;live(v);}});
    button(bar,'Cancel',()=>{v.form=null;draw(v);});if(entry.index>=0)button(bar,'Delete Preset',()=>{store.presets[b].splice(entry.index,1);save();v.form=null;v.msg='Preset excluído.';draw(v);});
  }
  function draw(v){
    v.section.replaceChildren();const xp=v.radio==='Transponder';v.ident=null;
    const head=group(v.section,'rp-head');node(head,'strong','',xp?'Transponder':'Frequency Tuning');
    const page=xp?199:v.radio.startsWith('NAV')?180:161;button(head,'Guia · p. '+(page-20),()=>globalThis.Studio?.tab?.('guide',page),'rp-small');
    if(!xp){const tabs=group(v.section,'rp-banks');for(const r of radios){const bt=button(tabs,r,()=>{activate(v,r);const source=v.host.querySelector('.avn button[aria-label^="'+r+' STBY"]');if(source)source.click();else{const bandButton=Array.from(v.host.querySelectorAll('.avn button')).find(b=>b.textContent===band(r));bandButton?.click();v.host.querySelector('.avn button[aria-label^="'+r+' STBY"]')?.click();}},r===v.radio?'rp-on':'');bt.setAttribute('aria-pressed',String(r===v.radio));}}
    const fields=group(v.section,'rp-fields'),entry=group(fields,'rp-readout'),active=group(fields,'rp-readout');v.control=node(entry,'small','','');v.display=node(entry,'strong','rp-freq','');v.display.dataset.radioEntry='';v.meta=node(active,'small','','');v.active=node(active,'strong','','');
    const body=group(v.section,'rp-body'),pad=group(body,'rp-grid'),actions=group(body,'rp-actions');
    const digits=xp?['0','1','2','3','4','5','6','7']:['1','2','3','4','5','6','7','8','9','0'];
    for(const digit of digits)button(pad,digit,()=>enterDigit(v,digit),'rp-num').setAttribute('aria-label','Dígito '+digit);
    button(pad,'⌫',()=>erase(v),'rp-num').setAttribute('aria-label','Backspace');
    button(pad,'CLR',()=>{v.digits='';v.msg='';live(v);});
    if(xp){
      button(actions,'VFR',()=>{v.digits=store.vfr;v.msg='Confirme o código VFR com Enter.';live(v);});
      v.ident=button(actions,'IDENT',()=>apply(v,'ident'));button(actions,'VFR Code…',()=>{v.vfrEditing=!v.vfrEditing;draw(v);});
    }else{button(actions,'Find',()=>{v.tab=v.tab?'':'Recent';v.form=null;draw(v);},v.tab?'rp-on':'');button(actions,'Transfer ↔',()=>apply(v,'transfer'));}
    button(actions,'Enter',()=>apply(v,'enter'),'rp-commit');
    if(xp&&v.vfrEditing){const f=group(v.section,'rp-row');const label=node(f,'label','rp-field','Código VFR de treino'),input=node(label,'input','');input.value=store.vfr;input.maxLength=4;input.inputMode='numeric';button(f,'Save VFR Code',()=>{if(!/^[0-7]{4}$/.test(input.value)){v.msg='Use quatro dígitos entre 0 e 7.';live(v);return;}store.vfr=input.value;save();v.vfrEditing=false;v.msg='Código VFR de treino salvo.';draw(v);});}
    if(v.tab&&!xp)list(v);v.status=node(v.section,'small','rp-status');v.status.setAttribute('role','status');live(v);
  }
  function mount(host,radio,seat='pilot'){
    if(!host||!app()||!radios.includes(radio)&&radio!=='Transponder')return false;
    for(const old of models){if(old.host===host||!old.section.isConnected){old.host.removeEventListener('click',old.native,true);old.section.remove();models.delete(old);}}
    const section=document.createElement('section');section.className='radio-pad';section.setAttribute('aria-label',radio==='Transponder'?'Teclado do transponder':'Teclado de frequências');host.prepend(section);
    const v={host,section,radio,seat:seat==='copilot'||seat==='SDU2'||seat==='CPFD'?'copilot':'pilot',digits:null,tab:'',msg:'',form:null};
    v.native=e=>{if(v.section.contains(e.target)||v.radio==='Transponder')return;const b=e.target.closest('.avn button');if(!b)return;
      const r=b.getAttribute('aria-label')?.match(/^(COM[12]|NAV[12]) STBY/);if(r&&v.radio!==r[1])activate(v,r[1]);
      else if(['COM','NAV'].includes(b.textContent)&&band(v.radio)!==b.textContent)activate(v,b.textContent+'1');};
    host.addEventListener('click',v.native,true);models.add(v);draw(v);return true;
  }
  window.addEventListener('avionics-change',e=>{const args=e.avionicsArgs||{};if(radios.includes(args.radio)&&['swap','frequency'].includes(e.avionicsAction)){
    const r=app().state[args.radio.toLowerCase()];storeRecent(args.radio,e.avionicsAction==='swap'||args.transfer?r.active:r.standby);
  }
    for(const v of models){if(!v.section.isConnected){v.host.removeEventListener('click',v.native,true);models.delete(v);}else live(v);}
  });
  function editPreset(radio,index,entry){
    const list=store.presets[band(radio)];
    if(!Number.isInteger(index)||index< -1||index>=list.length)throw Error('Preset indisponível.');
    if(entry){
      const name=entry.name.trim(),frequency=app().frequency(radio,entry.frequency);
      if(!name||list.some((x,i)=>i!==index&&x.name.toLowerCase()===name.toLowerCase()))throw Error('Confira o nome do preset.');
      if(index===-1)list.push({name,frequency});else list[index]={name,frequency};
    }else if(index>=0)list.splice(index,1);
    save();
  }
  function movePreset(radio,from,to){
    const list=store.presets[band(radio)];
    if([from,to].every(i=>Number.isInteger(i)&&i>=0&&i<list.length)){list.splice(to,0,list.splice(from,1)[0]);save();}
  }
  function setVfr(code){if(/^[0-7]{4}$/.test(code)){store.vfr=code;save();}}
  globalThis.RadioPad=Object.freeze({mount,get settings(){return store;},editPreset,movePreset,setVfr});
})();
