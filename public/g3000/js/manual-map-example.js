/* Olathe MFD example from the Pilot's Guide, figs. 3-1 / 4-2.
   Map art coordinates are relative to the illustrated aircraft. The study
   controls use their own range and presentation, independent of the active FMS. */
globalThis.ManualMapExample=(()=>{
  'use strict';
  const ranges=[.1,.2,.3,.5,.75,1,1.5],sourceHeight=518;
  const footer=['Map','Traffic','Weather Radar','Charts','MFW Apps'];
  function element(tag,parent,content){
    const node=document.createElement(tag);if(content!==undefined)node.textContent=content;
    parent.append(node);return node;
  }
  function key(parent,label,action){
    const b=element('button',parent,label);b.type='button';b.onclick=action;return b;
  }
  function label(ctx,value,x,y,size,color='#f6f6f3',align='center',stroke=false){
    ctx.font='500 '+size+'px "Arial Narrow",Arial,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';
    if(stroke){ctx.strokeStyle='#303330';ctx.lineWidth=2.7;ctx.lineJoin='round';ctx.strokeText(value,x,y);}
    ctx.fillStyle=color;ctx.fillText(value,x,y);
  }
  function plate(ctx,x,y,w,h,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
  }
  function line(ctx,ax,ay,bx,by){
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
  }
  function rangeRing(ctx,state,cx,cy,radius){
    const north=state.orientation==='North Up',range=ranges[state.index];
    ctx.strokeStyle='#ededdf';ctx.lineWidth=1.45;
    if(north||state.ring){ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.stroke();}
    if(!north){
      ctx.beginPath();ctx.arc(cx,cy,radius,-5*Math.PI/6,-Math.PI/6);ctx.stroke();
      for(let bearing=-60;bearing<=60;bearing+=10){
        const angle=(bearing-90)*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle);
        const major=bearing%30===0,outside=bearing%60===0?7:0;
        ctx.strokeStyle='#f1f2e7';ctx.lineWidth=major?1.6:1;
        line(ctx,cx+(radius+outside)*co,cy+(radius+outside)*si,cx+(radius-5)*co,cy+(radius-5)*si);
        if(major&&bearing!==60&&bearing!==0){
          const n=String((bearing+360)%360||360).padStart(3,'0');
          label(ctx,n,cx+(radius-13)*co,cy+(radius-13)*si+2,11,'#fff','center',true);
        }
      }
      const top=cy-radius;
      const bracket=[[cx-6,top+2],[cx,top+2],[cx+4,top+6],[cx+7,top+2],[cx+15,top+2],[cx+15,top+12],[cx+11,top+12],[cx+11,top+7],[cx-2,top+7],[cx-2,top+12],[cx-6,top+12]];
      ctx.fillStyle='#f5f5f1';ctx.beginPath();bracket.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
      label(ctx,'360',cx+4,top+13,11,'#fff','center',true);
      ctx.beginPath();ctx.moveTo(cx-5.7,top-9);ctx.lineTo(cx+5.7,top-9);ctx.lineTo(cx,top+1);ctx.closePath();
      ctx.fillStyle='#fafaf6';ctx.fill();ctx.strokeStyle='#30322d';ctx.lineWidth=1;ctx.stroke();
    }
    const a=(north?137:225)*Math.PI/180,rx=cx+radius*Math.cos(a),ry=cy+radius*Math.sin(a);
    const value=range+'NM';ctx.font='600 11px Arial,sans-serif';
    const tw=ctx.measureText(value).width+5;plate(ctx,rx-tw/2,ry-7,tw,14,2,'#393b32df');
    label(ctx,value,rx,ry+.5,11);
  }
  function orientationTile(ctx,north){
    plate(ctx,11,7,56,56,5,'#34382de0');
    ctx.beginPath();ctx.moveTo(39,16);ctx.lineTo(52,40);ctx.lineTo(39,36);ctx.lineTo(26,40);ctx.closePath();
    ctx.fillStyle='#f5f5f3';ctx.fill();label(ctx,'N',39,30,11,'#262b29');
    label(ctx,north?'North Up':'HDG Up',39,52,10.8);
  }
  function drawScope(ctx,state,body){
    const [x,y,width,height]=body,unit=height/sourceHeight;
    const wide=width/unit,art=globalThis.OlatheMapArt,mag=1.5/ranges[state.index];
    const ox=wide/2,oy=state.orientation==='North Up'?sourceHeight/2:-art.bounds.top;
    ctx.save();ctx.translate(x,y);ctx.scale(unit,unit);ctx.beginPath();ctx.rect(0,0,wide,sourceHeight);ctx.clip();
    ctx.fillStyle='#272a29';ctx.fillRect(0,0,wide,sourceHeight);
    if(state.basemap==='Topo'){
      ctx.save();ctx.translate(ox,oy);ctx.scale(mag,mag);art.paint(ctx,mag);ctx.restore();
    }
    const radius=1.5*art.pxPerNm;
    if(state.orientation==='Heading Up'){
      ctx.strokeStyle='rgba(242,243,220,.62)';ctx.lineWidth=.9;ctx.setLineDash([1.5,2.5]);
      line(ctx,ox,0,ox,oy);ctx.setLineDash([]);
    }
    rangeRing(ctx,state,ox,oy-(state.orientation==='North Up'?0:14),radius);
    ctx.save();ctx.translate(ox,oy);ctx.lineJoin='round';
    const aircraft=[[0,-14],[1.5,-11],[2,-3],[15,-2],[18,0],[16,1.5],[2,1.5],[1.4,12],[6,13],[6,14],[-6,14],[-6,13],[-1.4,12],[-2,1.5],[-16,1.5],[-18,0],[-15,-2],[-2,-3],[-1.5,-11]];
    ctx.beginPath();aircraft.forEach(([ax,ay],i)=>i?ctx.lineTo(ax,ay):ctx.moveTo(ax,ay));ctx.closePath();
    ctx.fillStyle='#f7f8f5';ctx.fill();ctx.strokeStyle='#2c302c';ctx.lineWidth=1.1;ctx.stroke();
    line(ctx,-1.6,-8,1.6,-8);ctx.restore();
    orientationTile(ctx,state.orientation==='North Up');
    const sy=sourceHeight-53;
    plate(ctx,11,sy,104,42,6,'#2a2d30e8');
    label(ctx,'Status',20,sy+10,12,'#c2c5c4','left');
    label(ctx,'Failed',34,sy+30,12,'#dbb576','left');
    ctx.restore();
    return {unit,ox,oy,mag};
  }
  function dataBar(ctx,width,height,full){
    const fields=[['DEST','– – – –'],['DTG','– – – – NM'],['ENR','– –:– –:– –'],['FOD','– – – – LB']];
    if(full)fields.push(['ENDR','– – – –'],['MSA','3700 FT'],['FLT','0:09:56'],['TOD','– –:– –:– –']);
    const cell=width/fields.length;
    ctx.fillStyle='#202426';ctx.fillRect(0,0,width,height);
    ctx.fillStyle='#828486';ctx.fillRect(0,height-.9,width,.9);
    fields.forEach(([k,v],i)=>{
      ctx.save();const fs=height*.58;
      ctx.font='500 '+(fs*.77)+'px Arial,sans-serif';const a=ctx.measureText(k).width;
      ctx.font='500 '+fs+'px Arial,sans-serif';const b=ctx.measureText(v).width;
      const gap=fs*.4,total=a+b+gap,available=cell-3;
      ctx.translate(i*cell+1.5+Math.max(0,(available-total)/2),height*.52);ctx.scale(Math.min(1,available/total),1);
      label(ctx,k,0,0,fs*.77,'#bfc3c2','left');label(ctx,v,a+gap,0,fs,'#fafaf9','left');ctx.restore();
    });
  }
  function mount(host,hooks={}){
    const state={index:ranges.length-1,orientation:'Heading Up',basemap:'Topo',ring:false,full:false};
    host.replaceChildren();const root=element('section',host);root.className='manual-map-example';
    const stage=element('div',root);stage.className='mme-stage';
    const canvas=element('canvas',stage);canvas.setAttribute('aria-hidden','true');
    const hitLayer=element('div',stage);hitLayer.className='mme-hits';
    const controls=element('div',root);controls.className='mme-controls';
    const out=key(controls,'−',()=>zoom(1)),range=element('output',controls),inside=key(controls,'+',()=>zoom(-1));
    out.setAttribute('aria-label','Aumentar alcance');inside.setAttribute('aria-label','Diminuir alcance');
    key(controls,'Restaurar figura',()=>{
      Object.assign(state,{index:ranges.length-1,orientation:'Heading Up',basemap:'Topo',ring:false,full:false});
      close();message.textContent='';layout();hits.menu.focus({preventScroll:true});
    });
    const caption=element('p',root,'Olathe · Fig. 4-2 do Pilot’s Guide. A cartografia cobre a área visível na figura. Use a pinça ou a roda do mouse para alterar o alcance.');
    caption.className='mme-caption';
    const message=element('output',root);message.className='mme-message';message.setAttribute('aria-live','polite');
    const art=globalThis.OlatheMapArt;
    let frame,windowWidth,projection,layer,origin,hits={};
    const height=400,stripHeight=height*.038;
    function close(){if(layer){layer.remove();layer=null;if(origin?.isConnected)origin.focus({preventScroll:true});}origin=null;}
    function draw(){
      const ctx=canvas.getContext('2d');ctx.setTransform(canvas.width/windowWidth,0,0,canvas.height/height,0,0);
      dataBar(ctx,windowWidth,stripHeight,state.full);
      projection=drawScope(ctx,state,frame.body);
      CockpitPanel.mapPane.paintChrome(ctx,frame,!state.full,true);
      range.value=ranges[state.index]+' NM';range.textContent=range.value;
      out.disabled=state.index===ranges.length-1;inside.disabled=state.index===0;
      hits.orientation?.setAttribute('aria-label','Orientação do mapa · '+state.orientation);
    }
    function zoom(step){
      const next=Math.max(0,Math.min(ranges.length-1,state.index+step));
      if(next!==state.index){state.index=next;draw();}
    }
    function addHit(box,name,fn){
      const b=key(hitLayer,'',fn);b.setAttribute('aria-label',name);b.title=name;b.className='mme-hit';
      const [x,y,w,h]=box;Object.assign(b.style,{left:x/windowWidth*100+'%',top:y/height*100+'%',width:w/windowWidth*100+'%',height:h/height*100+'%'});
      return b;
    }
    function showMenu(page,opener){
      if(layer)layer.remove();else origin=opener;
      layer=element('div',stage);layer.className='map-pane-menu-layer mme-menu-layer';
      const panel=element('section',layer);panel.className='map-pane-menu';panel.setAttribute('role','dialog');panel.setAttribute('aria-label',page);
      const header=element('div',panel);header.className='mpm-heading';
      const back=key(header,'↶',()=>page==='Map Menu'||page==='Status'?close():showMenu('Map Menu'));
      back.setAttribute('aria-label','Back');element('span',header,page);
      const body=element('div',panel);body.className='mpm-body';
      const row=(name,fn,value,selected)=>{
        const b=key(body,'',fn);element('span',b,name);if(value)element('strong',b,value);
        if(selected!==undefined){b.setAttribute('aria-pressed',String(selected));b.classList.toggle('mpm-selected',selected);}
        return b;
      };
      if(page==='Status'){
        element('p',body,'A figura mostra “Failed” em âmbar. A legenda não identifica a origem dessa indicação.');
      }else if(page==='Map Orientation'){
        for(const [v,n] of [['Heading Up','HDG UP'],['North Up','NORTH UP']])row(n,()=>{state.orientation=v;draw();close();},null,state.orientation===v);
      }else if(page==='Basemap'){
        for(const v of ['Off','Topo'])row(v,()=>{state.basemap=v;draw();close();},null,state.basemap===v);
      }else if(page==='Advanced Settings'){
        element('div',body,'General').className='mpm-general';
        row('TRK/HDG Range Ring',()=>{state.ring=!state.ring;draw();showMenu(page);},null,state.ring);
      }else{
        row('Map Orientation',()=>showMenu('Map Orientation'),state.orientation==='Heading Up'?'HDG UP':'NORTH UP');
        row('Basemap',()=>showMenu('Basemap'),state.basemap);
        row('Advanced Settings',()=>showMenu('Advanced Settings'));
      }
      layer.onpointerdown=e=>{if(e.target===layer)close();};
      layer.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();back.click();}};
      back.focus({preventScroll:true});
    }
    function inspect(e){
      if(!e.detail||!art.landmarks)return;
      const rect=hits.body.getBoundingClientRect(),{unit,ox,oy,mag}=projection;
      const x=(e.clientX-rect.left)/rect.width*frame.body[2]/unit,y=(e.clientY-rect.top)/rect.height*sourceHeight;
      const near=art.landmarks.map(p=>({name:p.name,dist:Math.hypot(x-ox-p.x*mag,y-oy-p.y*mag)})).sort((a,b)=>a.dist-b.dist)[0];
      message.textContent=near?.dist<23?near.name:'';
    }
    function layout(){
      windowWidth=state.full?512:256;
      stage.classList.toggle('mme-wide',state.full);
      canvas.width=windowWidth*5;canvas.height=height*5;
      frame=CockpitPanel.mapPane.frame(0,stripHeight,windowWidth,height-stripHeight,false);
      hitLayer.replaceChildren();hits={};
      hits.body=addHit(frame.body,'Mapa da figura de Olathe · use + ou − para mudar o alcance',inspect);
      FlightSuite.bindMapRange(hits.body,zoom);
      const [x,y,,h]=frame.body,unit=h/sourceHeight;
      hits.orientation=addHit([x+8*unit,y+4*unit,63*unit,62*unit],'Orientação do mapa',()=>{
        state.orientation=state.orientation==='Heading Up'?'North Up':'Heading Up';draw();
      });
      hits.status=addHit([x+11*unit,y+h-53*unit,104*unit,42*unit],'Status · Failed · exemplo do manual',()=>showMenu('Status',hits.status));
      hits.menu=addHit(frame.menu,'Map Menu',()=>showMenu('Map Menu',hits.menu));
      hits.size=addHit(frame.size,state.full?'Split Screen':'Full Screen',()=>{state.full=!state.full;layout();hits.size.focus({preventScroll:true});});
      frame.buttons.forEach((box,i)=>addHit(box,footer[i],()=>{if(i===0){close();return;}hooks.open(footer[i]);}));
      draw();
    }
    layout();return true;
  }
  return {mount};
})();
