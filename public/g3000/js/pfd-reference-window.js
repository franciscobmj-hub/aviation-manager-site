// PFW numeric entry windows, Pilot’s Guide figures 7-26, 7-30, 7-33 and 7-36.
globalThis.PfdReferenceWindow=(()=>{
  'use strict';
  const fields={
    '7-16':['heading','Selected Heading','DEG',360],
    '7-26':['course','Course','DEG',296],
    '7-53':['course','Course','DEG',296],
    '7-30':['altitude','Selected Altitude','MSL',17000],
    '7-33':['vs','Vertical Speed Select','FPM',500],
    '7-36':['ias','Selected Speed','IAS',170]
  };
  const mounts=new WeakMap();
  const has=id=>Object.hasOwn(fields,id);
  const seatOf=hooks=>['CPFD','SDU2'].includes(hooks.pfdTarget||hooks.display)?'copilot':'pilot';

  function node(parent,tag,style,text){
    const el=document.createElement(tag);el.className=style;
    if(text!==undefined)el.textContent=text;
    parent.append(el);return el;
  }
  function key(parent,label,style,perform,symbol){
    const el=node(parent,'button',style,label);el.type='button';el.setAttribute('aria-label',label);
    if(symbol){const legend=globalThis.ManualSymbols?.controlLegend(symbol);if(legend)el.innerHTML=legend;}
    el.addEventListener('click',perform);return el;
  }
  function inUnit(kind,value,from,to){
    if(value==null||from===to)return value;
    if(kind==='altitude')return to==='FL'?Math.round(value/100):value*100;
    if(kind==='ias')return AvionicsApp.speedInUnit(value,from,to);
    return value;
  }
  const suffix={MSL:'FT',FL:'',IAS:'KT',Mach:'',DEG:'°',FPM:'FPM'};
  function valueText(kind,unit,value){
    if(value==null||value==='')return '– – –';
    if(unit==='Mach')return 'M .'+String(Math.round(value*1000)).padStart(3,'0');
    const magnitude=String(Math.abs(Math.round(value))).padStart(kind==='vs'?4:kind==='course'||kind==='heading'||unit==='FL'?3:1,'0');
    return (unit==='FL'?'FL':'')+(value<0?'−':'')+magnitude;
  }
  function checkExample(kind,unit,value){
    if(!Number.isFinite(value))throw Error('Enter a value.');
    const range=kind==='altitude'?(unit==='FL'?[-9,450]:[-999,45000]):
      kind==='vs'?[-5000,5000]:kind==='ias'?(unit==='Mach'?[.001,.490]:[1,240]):[0,360];
    if(value<range[0]||value>range[1])throw Error('Value outside range.');
    if(kind==='vs'&&value%100)throw Error('Use 100 FPM increments.');
  }

  // Examples show only the instrument areas printed next to the keypad.
  function exampleInstrument(canvas,kind,getReference){
    const data=getReference(),W=kind==='course'?300:kind==='ias'?72:148,H=kind==='course'?300:kind==='ias'?247:271;
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    const dpr=Math.min(4,globalThis.devicePixelRatio||1);
    const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
    if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
    const c=canvas.getContext('2d');if(!c)return;
    c.setTransform(w/W,0,0,h/H,0,0);
    const box=(x,y,bw,bh,color)=>{c.fillStyle=color;c.fillRect(x,y,bw,bh);};
    const line=(x1,y1,x2,y2,color='#fff',weight=1)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=weight;c.stroke();};
    const poly=(pts,fill,stroke)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();}};
    const text=(str,x,y,size,color='#fff',align='center',bold=false)=>{c.fillStyle=color;c.font=(bold?'bold ':'')+size+'px Arial, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);};
    if(kind==='course'){
      box(0,0,W,H,'#835936');box(0,258,W,42,'#343331');
      const cx=169,cy=149,r=113,hdg=234;
      c.beginPath();c.arc(cx,cy,r,0,2*Math.PI);c.fillStyle='#352c25';c.fill();
      for(let deg=0;deg<360;deg+=5){
        const angle=(deg-hdg)*Math.PI/180,s=Math.sin(angle),co=Math.cos(angle),n=deg%10===0?10:5;
        line(cx+r*s,cy-r*co,cx+(r-n)*s,cy-(r-n)*co);
        if(deg%30===0){const caption=({0:'N',90:'E',180:'S',270:'W'})[deg]||String(deg/10);c.save();c.translate(cx+(r-21)*s,cy-(r-21)*co);c.rotate(angle);text(caption,0,0,15);c.restore();}
      }
      for(const [x,y] of [[66,27],[270,27]])box(x-24,y-13,48,34,'#4e4237');
      text('HDG',66,26,9);text('296°',66,38,14);text('CRS',270,26,9);
      box(253,32,34,14,'#f2f4ed');text(valueText(kind,'DEG',data.value)+'°',270,39,15,'#24282a','center',true);
      box(145,25,51,22,'#24282a');text('234°',169,36,20);poly([[166,49],[175,49],[170,56]],'#fff');
      c.save();c.translate(cx,cy);c.rotate((data.value-hdg)*Math.PI/180);
      for(let n=-2;n<=2;n++){if(n===0)continue;c.beginPath();c.arc(n*20,0,3,0,2*Math.PI);c.strokeStyle='#eee';c.lineWidth=1.3;c.stroke();}
      line(0,-90,0,-40,'#eee',3);poly([[-6,-76],[0,-94],[6,-76]],'#fff');line(0,42,0,93,'#eee',3);line(-18,-31,-18,32,'#eee',3);poly([[-5,35],[0,28],[5,35]],'#fff');c.restore();
      line(cx,cy-10,cx,cy+13,'#ddd',2);line(cx-10,cy+2,cx+10,cy+2,'#ddd',2);line(cx-4,cy+11,cx+4,cy+11,'#ddd',1.5);
      box(47,227,49,24,'#443a31');text('VOR1',71,239,15);text('STJ',157,274,15);text('115.50',234,274,15);text('DME 25.7NM  TTC 00:56',191,291,12);return;
    }
    const asSpeed=kind==='ias',isVs=kind==='vs',horizon=asSpeed?141:isVs?213:360;
    box(0,0,W,H,'#065a9f');if(horizon<H){box(0,horizon,W,H-horizon,'#89603d');box(0,horizon,W,2,'#b9c7c5');}
    const tapeW=asSpeed?55:86;box(0,0,tapeW,H,'rgba(47,53,91,.50)');
    if(asSpeed){
      for(let a=110;a<=190;a+=5){const y=137-(a-151)*2.73;line(54,y,a%10?62:72,y,'#f5f6f7',1.4);if(a%10===0)text(String(a),51,y,17,'white','right');}
      const val=data.unit==='Mach'?valueText(kind,'Mach',data.value):String(data.value);
      box(1,1,W-2,22,'#183847');text('▸',6,12,15);box(22,4,39,16,'#edf2ed');text(val,42,13,17,'#111','center',true);
      poly([[4,118],[48,118],[61,130],[48,150],[4,150]],'#181a1f','#eee');text('151',29,134,26,'#fff','center',true);return;
    }
    const selectedAlt=kind==='altitude'?(data.unit==='FL'?data.value*100:data.value):17000;
    box(0,0,86,25,'#16394d');text('▸',6,13,16,'#96dfe9');text(String(selectedAlt),49,14,22,'#8ee9ed','center',true);
    const current=isVs?13380:13180,center=136;
    for(let alt=Math.floor((current-650)/100)*100;alt<=current+650;alt+=100){
      const y=center-(alt-current)*.201;if(y<26||y>H-19)continue;line(2,y,alt%500===0?23:12,y,'#fff',1.5);if(alt%500===0)text(String(alt),84,y,17,'#fff','right');
    }
    const vTop=isVs?66:69;
    for(let i=-3;i<=3;i++){const y=vTop+65+i*21;line(89,y,98,y);if(i)text(String(Math.abs(i)*2),109,y,15);}
    const vx=90,vy=isVs?129:116;
    poly([[vx,vy],[vx+14,vy-9],[148,vy-9],[148,vy+9],[vx+14,vy+9]],'#14222c','#eee');text(isVs?'450':'2000',128,vy+1,15);
    poly([[2,center],[15,center-14],[59,center-14],[59,center-26],[86,center-26],[86,center+22],[59,center+22],[59,center+14],[15,center+14]],'#181a1e','#eee');text(String(current),50,center+1,22);
    box(0,249,86,21,'#163048');text('29.92IN',44,260,16);
    if(isVs){box(92,41,40,20,'#8b417c');text(String(data.value),111,52,17,'#191d23');}
  }

  function mount(host,id,hooks={},standalone=false){
    if(!has(id))return false;
    unmount(host);
    const [kind,title,defaultUnit,sample]=fields[id],seat=seatOf(hooks),example=Boolean(hooks.example);
    const sampleRef=example?(hooks.pageState?(hooks.pageState.pfwReference??={value:sample,unit:defaultUnit}):{value:sample,unit:defaultUnit}):null;
    function current(){
      if(example)return sampleRef;
      if(kind==='heading')return {value:AvionicsApp.state.heading,unit:'DEG',editable:true};
      return AvionicsApp.reference(kind,seat);
    }
    const start=current();
    let unit=start.unit||defaultUnit,digits=null,negative=start.value<0,replaceMagnitude=false,unitOverride=false,closed=false;
    const root=document.createElement('section');
    root.className=standalone?'pfw-ref-host pfw-ref-only':'pfw-ref-host pfw-ref-figure';
    host.replaceChildren(root);root.dataset.nativeId=id;root.lang='en';
    let canvas=null;
    if(!standalone){
      if(example&&['7-26','7-30','7-33','7-36'].includes(id)){
        root.classList.add('pfw-ref-example','pfw-ref-'+kind);
        canvas=node(root,'canvas','pfw-ref-inset');canvas.setAttribute('aria-label',kind==='course'?'HSI example':kind==='ias'?'Airspeed indicator example':'Altitude and vertical speed example');
      }else{
        canvas=node(root,'canvas','pfw-ref-underlay');canvas.setAttribute('aria-hidden','true');
      }
    }
    const panel=node(root,'section','pfw-ref-pad');panel.setAttribute('role','dialog');panel.setAttribute('aria-label',title);panel.tabIndex=-1;
    const head=node(panel,'header','pfw-ref-head');key(head,'Back','pfw-ref-back',exit,'Back');node(head,'span','pfw-ref-title',title);
    const readout=node(panel,'output','pfw-ref-readout'),highlight=node(readout,'span','pfw-ref-highlight'),number=node(highlight,'span','', ''),suffixEl=node(highlight,'small','', '');
    key(panel,'Backspace','pfw-ref-delete',eraseDigit,'Backspace');
    const keys=node(panel,'div','pfw-ref-digits');
    const maxDigits=()=>kind==='altitude'&&unit==='MSL'?5:kind==='vs'?4:3;
    for(const digit of '123456789')key(keys,digit,'pfw-ref-digit',()=>appendDigit(digit));
    if(kind==='altitude')key(keys,'+/−','pfw-ref-digit',()=>sign(!negative));else node(keys,'i','');
    key(keys,'0','pfw-ref-digit',()=>appendDigit('0'));
    node(panel,'i','pfw-ref-rule');
    const units=kind==='altitude'?[['MSL','MSL'],['FL','Flight Level']]:kind==='ias'?[['IAS','IAS'],['Mach','Mach']]:[];
    const unitButtons=[];
    if(units.length){const group=node(panel,'div','pfw-ref-units');for(const [u,label] of units)unitButtons.push([u,key(group,label,'pfw-ref-unit',()=>switchUnit(u))]);}
    let syncKey=null;
    if(kind==='course'||kind==='heading')syncKey=key(panel,kind==='course'?'Direct':'Sync','pfw-ref-sync',sync);
    const enter=key(panel,'Enter','pfw-ref-enter',accept,'Enter');
    const message=node(root,'output','pfw-ref-error');message.setAttribute('aria-live','polite');message.hidden=true;

    function exit(){if(!closed)hooks.back?.();}
    function raw(){return digits===null?inUnit(kind,current().value,current().unit,unit):digits===''?null:(negative?-1:1)*(unit==='Mach'?Number('0.'+digits):Number(digits));}
    function notice(text=''){message.textContent=text;message.hidden=!text;}
    function appendDigit(d){
      if(digits===null&&kind==='altitude')negative=false;
      if(digits===null||replaceMagnitude){digits='';replaceMagnitude=false;}
      if(digits.length>=maxDigits())return;
      digits+=d;notice();refresh();
    }
    function eraseDigit(){
      if(digits===null){const r=raw();digits=r==null?'':String(Math.abs(Math.round(r*(unit==='Mach'?1000:1))));}
      digits=digits.slice(0,-1);replaceMagnitude=false;notice();refresh();
    }
    function sign(value){
      if(!['altitude','vs'].includes(kind))return;
      if(digits===null){const r=raw();digits=r==null?'':String(Math.abs(Math.round(r)));replaceMagnitude=true;}
      negative=value;notice();refresh();
    }
    function switchUnit(next){
      if(unit===next)return;
      const previous=unit,prior=raw();unit=next;unitOverride=true;
      if(digits!==null&&prior!=null){const value=inUnit(kind,prior,previous,unit);digits=String(Math.round(Math.abs(value)*(unit==='Mach'?1000:1)));negative=value<0;}
      notice();refresh();
    }
    function commit(value){
      if(example){checkExample(kind,unit,value);Object.assign(sampleRef,{value,unit});}
      else AvionicsApp.act('target',{seat,key:kind,value,unit});
    }
    function accept(){
      const value=raw();if(value===null)return;
      try{commit(value);hooks.refresh?.();exit();}catch(error){notice(error.message);}
    }
    function sync(){
      try{
        if(kind==='heading')commit(example?234:AvionicsApp.state.actualHeading);
        else if(example){const ref=AvionicsApp.reference('course',seat);const signal=globalThis.RadioNav?.signal?.(ref.source);if(signal?.ident!=='STJ'||!Number.isFinite(ref.direct))throw Error('The figure gives no direct bearing to STJ.');commit(ref.direct);}
        else AvionicsApp.act('course-direct',{seat});
        hooks.refresh?.();exit();
      }catch(error){notice(error.message);}
    }
    function drawContext(){
      if(!canvas)return;
      if(root.classList.contains('pfw-ref-example'))return exampleInstrument(canvas,kind,current);
      const rect=canvas.getBoundingClientRect();if(!rect.height||!rect.width)return;
      const dpr=Math.min(4,globalThis.devicePixelRatio||1);
      const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
      if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
      const ctx=canvas.getContext('2d');if(!ctx)return;
      ctx.setTransform(w/rect.width,0,0,h/rect.height,0,0);
      globalThis.CockpitPanel?.paintInstrument?.(ctx,rect.width,rect.height,'PFD',hooks.pfdTarget||hooks.display||'PPFD');
    }
    function refresh(){
      if(digits===null){if(!unitOverride)unit=current().unit;negative=current().value<0;}
      const value=raw(),pending=digits!==null;
      const typed=unit==='Mach'?'M .'+(digits||''):unit==='FL'?'FL'+(digits||''):(negative?'−':'')+(digits||'');
      number.textContent=pending?(typed||'– – –'):valueText(kind,unit,value);
      suffixEl.textContent=suffix[unit]??'';
      highlight.classList.toggle('pfw-typing',pending);
      enter.disabled=value==null||current().editable===false;
      for(const [u,b] of unitButtons)b.setAttribute('aria-pressed',String(unit===u));
      if(syncKey&&kind==='course'&&!example)syncKey.disabled=!Number.isFinite(current().direct);
      drawContext();
    }
    function keyboard(e){
      const k=e.key;if(e.altKey||e.ctrlKey||e.metaKey)return;
      let action=null;
      if(/^\d$/.test(k))action=()=>appendDigit(k);
      else if(k==='Backspace'||k==='Delete')action=eraseDigit;
      else if((k==='-'||k==='+')&&['vs','altitude'].includes(kind))action=()=>sign(k==='-');
      else if(k==='Escape')action=exit;
      else if(k==='Enter'&&!enter.disabled&&(e.target===panel||e.target===enter||e.target.classList?.contains('pfw-ref-digit')))action=accept;
      if(action){e.preventDefault();e.stopPropagation();action();}
    }
    panel.addEventListener('keydown',keyboard);
    const observer=typeof ResizeObserver==='function'&&canvas?new ResizeObserver(drawContext):null;
    observer?.observe(root);
    for(const e of ['avionics-change','radio-nav-change','flight-change'])globalThis.addEventListener(e,refresh);
    mounts.set(host,()=>{closed=true;observer?.disconnect();panel.removeEventListener('keydown',keyboard);
      for(const e of ['avionics-change','radio-nav-change','flight-change'])globalThis.removeEventListener(e,refresh);});
    refresh();requestAnimationFrame(()=>{if(!closed&&panel.isConnected)panel.focus({preventScroll:true});});return true;
  }
  function unmount(host){const dispose=mounts.get(host);if(dispose){dispose();mounts.delete(host);}}
  return {has,mount,unmount};
})();
