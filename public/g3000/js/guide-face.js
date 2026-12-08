/* Control positions come from the figure descriptors. In a two-display illustration
   only controls that belong to the selected display face are mounted. */
globalThis.GuideFace=(()=>{
  'use strict';
  const instances=new Set();
  const exceptions=new Set(['8-63','4-63']); // The POA table and Flight ID editor have their own controls.
  const pfdMenu=new Set(['U56-1','U54-1']);
  const localAliases={'EIS Display Mode':'EIS','CDI · NAV Source':'NAV Source','Sensor Status':'Sensors','Timers & Messages':'Timers','ATC Datalink Menu':'☰','ACARS Menu':'☰','Back':'↶','Backspace':'⌫'};
  function has(id){
    return pfdMenu.has(id)||(!exceptions.has(id)&&Boolean(globalThis.GuideFaceRatios?.[id]&&globalThis.FigureComms?.screens[id]));
  }
  function mount(host,id,hooks,{execute,readValue,title}){
    const def=PanelScreens.descriptor(id),face=def.face||[0,0,1,1],w=face[2]-face[0],h=face[3]-face[1];
    const underId={'4-87':'4-86','4-106':'4-105'}[id];
    const underFace=underId&&PanelScreens.descriptor(underId).face;
    const convert=(x,y)=>[face[0]+w*(x-underFace[0])/(underFace[2]-underFace[0]),face[1]+h*(y-underFace[1])/(underFace[3]-underFace[1])];
    const underKeys=underId?PanelScreens.boxes(underId).map(c=>{
      const [x,y]=convert(c.x,c.y),[right,bottom]=convert(c.right,c.bottom);
      return {...c,x,y,right,bottom,underlay:true};
    }):[];
    const positions=[...underKeys,...PanelScreens.boxes(id)];
    const frame=document.createElement('section');frame.className='guide-face-frame';frame.setAttribute('aria-label',title);frame.dataset.figure=id;frame.dataset.nativeId=id;frame.dataset.display=hooks.display||'SDU';
    frame.addEventListener('native-page-request',e=>{if(id==='4-76'&&e.detail==='4-77')hooks.figure?.(e.detail);});
    const surface=document.createElement('div');surface.className='guide-face';frame.append(surface);
    surface.style.setProperty('--face-ratio',String(globalThis.GuideFaceRatios?.[id]||1));
    const notice=document.createElement('output');notice.className='guide-face-notice';notice.setAttribute('aria-live','polite');frame.append(notice);
    host.replaceChildren(frame);
    function bounds(box){
      const [x,y,r,b]=box,mid=(x+r)/2;
      if(mid<face[0]||mid>face[2]||(y+b)/2<face[1]||(y+b)/2>face[3])return null;
      return [Math.max(0,(x-face[0])/w),Math.max(0,(y-face[1])/h),Math.min(1,(r-face[0])/w),Math.min(1,(b-face[1])/h)];
    }
    function place(el,box){
      const [x,y,r,b]=box;
      Object.assign(el.style,{left:x*100+'%',top:y*100+'%',width:(r-x)*100+'%',height:(b-y)*100+'%'});
      surface.append(el);
    }
    const top=positions.some(c=>c.y<face[1]+h*.11&&c.right>face[0]+w*.48&&c.x<face[0]+w*.52);
    if(!top){const node=document.createElement('div');node.className='guide-face-title';node.textContent=underId?(id==='4-87'?'Create Vertical Request':'ATC Datalink Menu'):title;place(node,[.19,.012,.79,.099]);}
    const readouts=()=>globalThis.FigureComms?.readouts?.(id,hooks)||[];
    const refreshers=[];
    const placed=[];
    for(const [index,c] of positions.entries()){
      if(underId&&index===underKeys.length){
        surface.setAttribute('role',id==='4-106'?'alertdialog':'dialog');
        surface.setAttribute('aria-label',id==='4-106'?'Delete Closed Messages':'Reason');
        const panel=document.createElement('div');panel.className='guide-face-popup-panel';
        place(panel,id==='4-87'?[.65,.065,.98,.7]:[.055,.23,.95,.77]);
      }
      const box=bounds([c.x,c.y,c.right,c.bottom]);if(!box)continue;
      const b=document.createElement('button');b.type='button';b.className='guide-face-key';b.dataset.hit=index;b.dataset.controlLabel=c.label;
      b.setAttribute('aria-label',c.label);b.title=c.label;
      if(c.label==='Back')b.classList.add('is-back');
      if(c.underlay){
        b.classList.add('is-underlay');
        if(id!=='4-87'||c.label!=='Back'){b.disabled=true;b.inert=true;b.setAttribute('aria-hidden','true');}
      }
      const collapsed=/^(Message|ACARS Message) \d$/.test(c.label)||['Numeric entry','Free text entry'].includes(c.label);
      const displayLabel=id==='U54-1'&&c.label.startsWith('Display Mode')?(hooks.display==='MFD'?'PFW':'EIS'):
        c.label==='Delete'&&c.action.includes('type|')?'⌫':collapsed?'':localAliases[c.label]||c.label;
      if(id==='U54-1'&&box[0]>.84)b.classList.add('is-rail');
      const controlName={'↶':'Back','⌫':'Backspace','☰':'Menu'}[displayLabel];
      const sym=(controlName||pfdMenu.has(id))&&ManualSymbols.markup(controlName||displayLabel);
      if(sym)b.innerHTML=sym;
      const lbl=document.createElement('span');lbl.textContent=controlName&&sym?'':displayLabel;b.append(lbl);
      const value=document.createElement('strong');if(c.value)b.append(value);
      if(c.action.startsWith('do:acCompose'))refreshers.push(()=>{b.disabled=FigureComms.read('acEnabled',hooks)!=='Enabled';});
      if(c.action==='do:sendReq')refreshers.push(()=>{b.disabled=!['ready'].includes(globalThis.ExtraApps?.state?.cp)||FigureComms.read('alt',hooks)==='—';});
      if(c.action==='do:sendText')refreshers.push(()=>{b.disabled=globalThis.ExtraApps?.state?.cp!=='ready'||FigureComms.read('cpText',hooks)==='—';});
      if(c.action==='do:acSend|Free Text')refreshers.push(()=>{b.disabled=FigureComms.read('recipient',hooks)==='—'||FigureComms.read('acText',hooks)==='—';});
      if(c.value)refreshers.push(()=>{
        const val=String(readValue(c,hooks)??'');
        if(c.value.startsWith('acRow|')){b.hidden=val==='—';value.textContent=b.hidden?'':val;}
        else if(c.value.startsWith('altMode|')){b.setAttribute('aria-pressed',String(Boolean(val)));value.textContent='';}
        else if(['susp','eis','appDisplayMode'].includes(c.value)){b.classList.toggle('is-lit',val==='ON'||val.endsWith(' ON'));value.textContent='';}
        else value.textContent=val.toLowerCase()===displayLabel.toLowerCase()?'':val;
      });
      b.onclick=()=>{if(id==='U56-1'&&c.label==='Bearing Pointers'){hooks.figure?.('2-29',{routeSeat:false});return;}if(id==='U54-1'&&c.label==='Map'){hooks.open?.('Map',{live:true});return;}execute(c,{...hooks,host,message:t=>{notice.textContent=t||'';}},host);};
      place(b,box);placed.push(box);
    }
    function annotation(label,rect,key){
      const note=document.createElement('span');note.className='guide-face-label';place(note,rect);
      if(typeof key==='function')refreshers.push(()=>{note.textContent=key();});else note.textContent=label;
    }
    const acInbox=['8-58','8-66','8-69','8-74','8-79'].includes(id);
    if(acInbox){
      annotation('VHF Status',[.035,.106,.50,.16]);annotation('SATCOM Status',[.53,.106,.96,.16]);
      annotation('',[.035,.16,.5,.218],()=>FigureComms.read('acEnabled',hooks)==='Enabled'?'Ready · Digital':'Disabled');
      annotation('Unavailable',[.53,.16,.96,.218]);annotation('Messages',[.035,.23,.37,.285]);
    }
    if(id==='4-106')annotation('Permanently delete all closed message threads?',[.17,.31,.84,.54]);
    if(id==='4-87'){
      annotation('',[.04,.14,.64,.30],()=>FigureComms.read('reqSummary',hooks));
      for(const b of surface.querySelectorAll('button'))if(b.dataset.controlLabel&&!b.classList.contains('is-underlay')){
        refreshers.push(()=>b.setAttribute('aria-pressed',String(b.dataset.controlLabel===FigureComms.read('reason',hooks))));
      }
    }
    if(id==='8-77'||id==='8-84')annotation('Delete all ACARS messages?',[.08,.31,.92,.49]);
    if(id==='4-95')annotation('Arm Leaving Level message?',[.1,.36,.9,.5]);
    if(id==='8-83')annotation('Size of selected queued message',[.08,.12,.92,.23]);
    const digits=positions.filter(c=>/^\d$/.test(c.label)).length;
    if(digits>=8){
      frame.tabIndex=-1;frame.onkeydown=e=>{
        if(e.altKey||e.ctrlKey||e.metaKey)return;
        const key=e.key==='Backspace'?'Delete':e.key===' '?'Space':e.key.length===1?e.key.toUpperCase():e.key;
        const target=Array.from(surface.querySelectorAll('button')).find(n=>n.dataset.controlLabel===key||key==='Delete'&&n.dataset.controlLabel==='Backspace');
        if(target){e.preventDefault();e.stopPropagation();target.click();}
      };
    }
    for(const [i,[,x,y,r,b]] of readouts().entries()){
      const box=bounds([x,y,r,b]);if(!box)continue;
      const cx=(box[0]+box[2])/2,cy=(box[1]+box[3])/2;
      const parent=placed.findIndex(p=>cx>=p[0]&&cx<=p[2]&&cy>=p[1]&&cy<=p[3]);
      if(parent>=0&&surface.querySelectorAll('button')[parent]?.querySelector('strong'))continue;
      const val=document.createElement('span');val.className='guide-face-reading';place(val,box);
      refreshers.push(()=>{val.textContent=String(readouts()[i]?.[0]??'');});
    }
    const refresh=()=>{for(const f of refreshers)f();};
    refresh();instances.add({host,frame,refresh});return true;
  }
  function unmount(host){for(const item of instances)if(item.host===host||!item.frame.isConnected)instances.delete(item);}
  function refresh(){for(const item of instances){if(item.frame.isConnected)item.refresh();else instances.delete(item);}}
  for(const e of ['native-input','avionics-change','prime-pages-change','guidance-change','flight-change','panel-static-change'])addEventListener(e,refresh);
  return {has,mount,unmount};
})();
