/* Navigation Map, Pilot's Guide Rev A, pp. 463, 568–571 and 612.
   The enroute map models relative terrain, traffic and a local precipitation
   layer. None of those models supplies a receiver failure or product timestamp. */
globalThis.MapOverlayStatus = (() => {
  'use strict';
  const panes=new WeakMap();
  const source=layers=>typeof layers==='function'?layers():layers;
  function rows(layers){
    const enabled=source(layers);
    return ['terrain','traffic','weather'].filter(key=>enabled?.[key]);
  }
  const traffic=()=>globalThis.HazardApp?.state||{};
  const onGround=()=>globalThis.FlightDeck?.state?.onGround===true;

  function layout(width,height,layers){
    const count=rows(layers).length;
    if(!count||width<=0||height<=0)return null;
    const unit=Math.min(height/518,width/245);
    const h=(22+20*count)*unit;
    return {x:10*unit,y:height-h-10*unit,w:104*unit,h,unit};
  }
  function polygon(ctx,color,points){
    ctx.fillStyle=color;ctx.beginPath();
    points.forEach(([x,y],i)=>i===0?ctx.moveTo(x,y):ctx.lineTo(x,y));
    ctx.closePath();ctx.fill();
  }
  function symbol(ctx,x,y,sz,key){
    ctx.save();ctx.translate(x,y);ctx.scale(sz/20,sz/20);
    if(key==='terrain'){
      polygon(ctx,'#e8eded',[[0,14],[7,4],[14,14]]);
      polygon(ctx,'#bcc7c5',[[12,10],[15,6],[19,13],[15,13]]);
      ctx.fillStyle='#aab6b5';ctx.fillRect(1,15,16,1);
    }else if(key==='traffic'){
      ctx.strokeStyle='#e0e5e6';ctx.lineWidth=1.4;ctx.lineJoin='round';ctx.beginPath();
      ctx.moveTo(1,5);ctx.lineTo(18,2);ctx.lineTo(10,14);ctx.lineTo(9,9);ctx.closePath();ctx.stroke();
      polygon(ctx,'#46c6e3',[[13,13],[17,8],[20,13],[18,13],[18,19],[15,19],[15,13]]);
    }else{
      for(const [rx,ry,c] of [[9,6,'#68a534'],[6.4,4,'#e6ce3d'],[3.7,2,'#e66c3a']]){
        ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(10,10,rx,ry,-.55,0,2*Math.PI);ctx.fill();
      }
    }
    ctx.restore();
  }
  function paint(ctx,width,height,layers){
    const enabled=source(layers),box=layout(width,height,enabled);
    if(!box)return;
    const keys=rows(enabled),u=box.unit;
    ctx.save();ctx.translate(box.x,box.y);ctx.scale(u,u);
    ctx.fillStyle='rgba(43,47,50,.90)';ctx.beginPath();
    ctx.roundRect(0,0,104,22+keys.length*20,6);ctx.fill();
    ctx.fillStyle='#c3c7c7';ctx.font='11px "Arial Narrow",Arial,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
    ctx.fillText('Status',9,10);
    ctx.fillStyle='#4b5051';ctx.fillRect(5,19,93,.6);
    keys.forEach((key,i)=>{
      const cy=29+i*20;symbol(ctx,6,cy-7,14,key);
      const name=key==='traffic'?(traffic().filter||''):key==='terrain'?'Terrain':'Precipitation';
      ctx.fillStyle='#e3e6e6';ctx.font='11px "Arial Narrow",Arial,sans-serif';ctx.fillText(name,24,cy+.8,77);
    });
    ctx.restore();
  }
  const css=`
.map-overlay-shell { position:absolute; display:flex; justify-content:flex-start; align-items:flex-end; z-index:18; overflow:hidden; container-type:inline-size; }
.map-overlay-shell .map-overlay-window { min-width:0; width:min(89%,310px); max-height:98%; overflow:auto; box-sizing:border-box; background:#262a2b; border:1px solid #6b7273; border-radius:3px; color:#f4f6f5; font:500 clamp(7px,3.15cqw,16px)/1.12 "Arial Narrow",Arial,sans-serif; scrollbar-width:thin; }
.map-overlay-shell .map-overlay-head { padding:.5em .4em; display:grid; grid-template-columns:18% 1fr 18%; align-items:center; text-align:center; font-size:.85em; }
.map-overlay-shell .map-overlay-head button { appearance:none; background:transparent; border:0; box-shadow:none; min-width:0; min-height:1.8em; padding:.2em; margin:0; color:white; cursor:pointer; }
.map-overlay-shell .map-overlay-head .manual-symbol { width:1.65em; height:1em; display:block; margin:auto; }
.map-overlay-shell .map-overlay-item { border-top:1px solid #a3a9a8; margin:.5em .55em; padding:.48em .2em .1em; }
.map-overlay-shell .map-overlay-item h3 { color:#e9ecec; text-align:center; font:inherit; font-weight:500; margin:0 0 .55em; }
.map-overlay-shell .map-overlay-item dl { display:grid; grid-template-columns:1fr 1fr; gap:.4em .25em; margin:0; padding:0; }
.map-overlay-shell dt { color:#c9cdcd; font-size:.81em; }
.map-overlay-shell dd { margin:.1em 0 0; font-size:1.14em; color:#f2f4f4; }
.map-overlay-shell .map-rel-legend { margin:.3em 0 .65em; width:5.2em; text-align:center; font-size:1.03em; }
.map-overlay-shell .map-rel-legend span { display:block; line-height:1.16; }
.map-overlay-shell .map-rel-legend small { display:block; font-size:.75em; }
.map-overlay-shell .map-weather-scale { display:flex; gap:.12em; margin:.35em 0; }
.map-overlay-shell .map-weather-scale i { display:block; height:.8em; width:1.6em; }
`;
  function element(parent,tag,cls,text){
    const node=document.createElement(tag);
    if(cls)node.className=cls;if(text!==undefined)node.textContent=text;parent.append(node);return node;
  }
  function section(body,title){
    const item=element(body,'section','map-overlay-item');element(item,'h3','',title);return item;
  }
  function field(list,label,value){
    const cell=element(list,'div');element(cell,'dt','',label);element(cell,'dd','',value);
  }
  function close(host,restore=false){
    const pane=panes.get(host);if(!pane)return;
    panes.delete(host);pane.events.abort();pane.shell.remove();
    if(restore&&pane.origin?.isConnected)pane.origin.focus?.({preventScroll:true});
  }
  function open(host,layers,options={}){
    if(!host||!rows(layers).length)return false;
    close(host);
    const shell=element(host,'div','map-overlay-shell');
    if(options.bounds){
      const [x,y,w,h]=options.bounds;
      Object.assign(shell.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    }else shell.style.inset='0';
    element(shell,'style','',css);
    const box=element(shell,'section','map-overlay-window');
    box.setAttribute('role','dialog');box.setAttribute('aria-label','Overlay Status Detail');
    const head=element(box,'header','map-overlay-head'),back=element(head,'button');
    back.type='button';back.setAttribute('aria-label','Back · Overlay Status Detail');
    if(globalThis.ManualSymbols)back.innerHTML=globalThis.ManualSymbols.markup('Back');else back.textContent='Back';
    element(head,'span','','Overlay Status Detail');
    const body=element(box,'div');
    const events=new AbortController(),opt={signal:events.signal};
    function update(){
      if(!shell.isConnected){close(host);return;}
      const keys=rows(layers),model=traffic();
      if(!keys.length){close(host);return;}
      const mode=['Auto','TA Only'].includes(globalThis.AvionicsApp?.state?.xpdrMode)?'Operate':'Standby';
      const stamp=[...keys,model.filter,model.adsb,mode,onGround()].join('|');
      if(stamp===body.dataset.model)return;
      body.dataset.model=stamp;body.replaceChildren();
      if(keys.includes('terrain')){
        const item=section(body,'Relative Terrain'),legend=element(item,'div','map-rel-legend');
        element(legend,'span','','Legend');element(legend,'small','','FT');
        const stops=onGround()?[[400,'#cf3a28'],[-100,'#262a2b']]:[[-100,'#cf3a28'],[-1000,'#9c8834'],[-2000,'#548640']];
        for(const [limit,color] of stops)element(legend,'span','',String(limit)).style.background=color;
      }
      if(keys.includes('traffic')){
        const list=element(section(body,'Traffic'),'dl');
        field(list,'Altitude Range',model.filter||'–');field(list,'ADS-B Mode',model.adsb?'On':'Off');field(list,'TCAS',mode);
      }
      if(keys.includes('weather')){
        const item=section(body,'Precipitation'),list=element(item,'dl');
        field(list,'Age','N/A');
        const scale=element(item,'div','map-weather-scale');
        for(const color of globalThis.HazardApp?.weatherInk?.slice(1)||[])element(scale,'i').style.background=color;
      }
    }
    const dismiss=()=>close(host,true);
    back.addEventListener('click',dismiss,opt);
    shell.addEventListener('click',e=>{e.stopPropagation();if(e.target===shell)dismiss();},opt);
    shell.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss();}},opt);
    for(const type of ['flight-change','panel-static-change','avionics-change','airframe-change']){
      globalThis.addEventListener(type,update,opt);
    }
    panes.set(host,{shell,origin:options.origin,events});update();
    if(shell.isConnected)back.focus({preventScroll:true});
    return true;
  }
  return {layout,paint,open,close};
})();
