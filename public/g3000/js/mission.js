(() => {
  'use strict';
  const refs={'Datalink Weather':482,'ACARS Weather':516,Lightning:524,'Vertical Situation Display':620,SurfaceWatch:735,'Data Logging':806,Video:814,Maintenance:61};
  const s={source:'Connext',layers:{Precipitation:true,METAR:true,Lightning:false},wxRange:80,ltRange:100,lightMode:'Strike',strikes:true,
    requests:[],products:{METAR:true,TAF:false,PIREP:false,NOTAM:false,'Metro Weather':false},airport:'SBBR',profileRange:40,view:'PFD1 Aux Video',
    videoMode:'Full',surfaceRunway:'11L',surfaceAlerts:true,logging:false,log:[],lastSample:null};
  const n=()=>window.FlightSuite?.state?.()||{};
  const fd=()=>window.FlightDeck?.state||{};
  function sample(){
    const f=n(),a=window.AvionicsApp.state,p=f.position||{};
    return [Number((f.simTime||0).toFixed(1)),p.lat?.toFixed(5)??'',p.lon?.toFixed(5)??'',Math.round(a.actualAltitude),Math.round(a.actualIAS),Math.round(a.actualHeading),Math.round(a.actualVS),a.lateral||'',a.vertical||''];
  }
  window.addEventListener('flight-change',()=>{if(!s.logging)return;const p=sample();if(s.lastSample!==null&&p[0]>=s.lastSample&&p[0]-s.lastSample<2)return;s.lastSample=p[0];s.log.push(p);if(s.log.length>18000)s.log.shift();});
  function cells(c,x,y,z){
    c.save();c.translate(x,y);c.scale(z,z);
    for(const [color,rx,ry] of [['#307f45',26,13],['#69ac52',17,9],['#d5b950',10,5]]){c.fillStyle=color;c.beginPath();c.ellipse(0,0,rx,ry,-.5,0,Math.PI*2);c.fill();}c.restore();
  }
  const radarItems=[[22,-22],[-35,18],[12,-31],[50,35],[-22,31],[26,-18],[20,-19],[11,-24]];
  function drawDisplay(c,w,h,page){
    c.save();c.scale(w/520,h/230);c.font='12px monospace';c.textBaseline='middle';c.textAlign='left';c.fillStyle='#262a29';c.fillRect(0,0,520,230);
    const f=n(),pos=f.position||{x:0,y:0},scale=page==='Lightning'?100/s.ltRange:100/s.wxRange;
    const px=x=>250+(x-pos.x)*scale*2.1,py=y=>123+(y-pos.y)*scale*2.1;
    if(page==='Vertical Situation Display'){
      const a=window.AvionicsApp.state,hazard=globalThis.HazardApp;
      const track=(f.trackTrue??(a.actualHeading+(f.magneticVariation||0)))*Math.PI/180;
      const right=512,left=42,bottom=206,top=44,origin=left+14,span=right-origin;
      const ground=t=>hazard?.terrainAt(pos.x+t*Math.sin(track),pos.y-t*Math.cos(track))??0;
      const surface=Array.from({length:111},(_,i)=>ground(i/110*s.profileRange));
      const step=Math.max(a.actualAltitude,a.altitude,...surface)>16000?5000:2000;
      const ceiling=Math.ceil((Math.max(a.actualAltitude,a.altitude,...surface)+step*.75)/step)*step;
      const floor=Math.max(0,Math.floor(Math.min(a.actualAltitude-step*1.5,...surface)/step)*step);
      const yy=v=>bottom-(v-floor)/(ceiling-floor)*(bottom-top);
      c.fillStyle='#262a2d';c.fillRect(0,0,520,230);c.font='bold 10px Arial,sans-serif';c.fillStyle='#9ad8d7';c.fillText('TRK',7,12);
      c.fillStyle='#f0f0ef';c.fillText(Math.round(a.altitude)+' FT',8,32);
      c.textAlign='right';c.font='10px Arial,sans-serif';
      for(let level=floor;level<=ceiling;level+=step){
        const y=yy(level);c.fillStyle='#ededed';c.fillText(String(level),left-4,y);
        c.strokeStyle='#4b5052';c.lineWidth=.7;c.beginPath();c.moveTo(left,y);c.lineTo(right,y);c.stroke();
      }
      c.save();c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
      c.save();c.beginPath();c.moveTo(origin,bottom);
      surface.forEach((elevation,i)=>c.lineTo(origin+i/(surface.length-1)*span,yy(elevation)));
      c.lineTo(right,bottom);c.closePath();c.clip();
      let lower=floor;
      for(const upper of [-500,500,2000,3000,6000,8000,10500,27000,ceiling]){
        if(upper<=lower)continue;
        const next=Math.min(ceiling,upper);c.fillStyle=hazard?.terrainColor(next,0,'Topo')||'#817546';
        c.fillRect(origin,yy(next),span,yy(lower)-yy(next)+.5);lower=next;
        if(next===ceiling)break;
      }
      c.restore();
      c.strokeStyle='#f0f0ef';c.setLineDash([4,4]);c.beginPath();c.moveTo(left,yy(a.altitude));c.lineTo(right,yy(a.altitude));c.stroke();c.setLineDash([]);
      const minutes=1,dist=(f.groundspeed||0)*minutes/60;
      if(dist>0){c.strokeStyle='#8cdcdf';c.lineWidth=1.5;c.beginPath();c.moveTo(origin,yy(a.actualAltitude));c.lineTo(origin+span*dist/s.profileRange,yy(a.actualAltitude+a.actualVS*minutes));c.stroke();}
      const y=yy(a.actualAltitude);c.fillStyle='#f3f3f3';c.beginPath();[[origin-9,y-4],[origin-5,y-2],[origin+4,y-2],[origin+8,y],[origin+4,y+1],[origin-6,y+1],[origin-9,y-1]].forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.restore();
      c.fillStyle='#f5f5f5';c.textAlign='left';c.fillText('FT',left-13,218);c.fillText('0NM',origin,218);c.textAlign='right';c.fillText(s.profileRange+'NM',right,218);
    }else if(page==='Video'){
      const external=globalThis.FlightDeck?.state;const ground=external?.onGround,cam=s.view==='PFD1 Aux Video'?'FWD':'AFT';
      c.fillStyle=ground?'#607780':'#4789ac';c.fillRect(0,0,520,123);c.fillStyle='#67664d';c.fillRect(0,123,520,110);
      c.fillStyle='#424948';c.beginPath();c.moveTo(242,128);c.lineTo(266,128);c.lineTo(cam==='FWD'?410:465,230);c.lineTo(cam==='FWD'?92:154,230);c.fill();
      c.fillStyle='white';c.fillText('CAM '+cam+' · CENA SINTÉTICA',14,18);
    }else if(page==='Lightning'){
      const hdg=(window.AvionicsApp.state.actualHeading??0)+(f.magneticVariation||0),up=hdg*Math.PI/180;
      const cx=260,cy=159,r=100,project=(pt)=>{const dx=pt.x-pos.x,dy=pt.y-pos.y,scale=r/s.ltRange;
        return [cx+(dx*Math.cos(up)+dy*Math.sin(up))*scale,cy+(-dx*Math.sin(up)+dy*Math.cos(up))*scale];};
      c.strokeStyle='#b6bbba';c.lineWidth=.75;c.beginPath();c.arc(cx,cy,r,-Math.PI*5/6,-Math.PI/6);c.stroke();
      c.font='9px Arial,sans-serif';c.fillStyle='#e6efed';c.fillText(s.ltRange+'NM',cx-r*.89,cy-r*.54);
      const route=(f.route||[]).map(id=>f.points.find(p=>p.id===id)).filter(Boolean);
      for(let i=1;i<route.length;i++){const a=project(route[i-1]),b=project(route[i]);c.strokeStyle=route[i].id===f.activeLeg?(window.AvionicsApp.state.lateral==='FMS'?'#d091cf':'#77c987'):'#e6e6e6';c.lineWidth=1.7;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();}
      if(s.strikes)radarItems.forEach(([x,y],i)=>{
        if(s.lightMode==='Cell'&&i%2)return;
        const [sx,sy]=project({x,y});c.save();c.translate(sx,sy);c.fillStyle='#ffdb48';c.strokeStyle='#111';c.lineWidth=.75;
        c.beginPath();[[0,-5],[-3,1],[0,1],[-1,5],[4,-2],[1,-1]].forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.stroke();c.fill();c.restore();
      });
      globalThis.HazardApp?.plane(c,cx,cy,0,.86);
      c.fillStyle='#f2f2f0';c.fillText('HDG Up',10,22);
    }else{
      c.strokeStyle='#768080';c.setLineDash([4,4]);for(const r of [50,100]){c.beginPath();c.arc(250,123,r,0,Math.PI*2);c.stroke();}c.setLineDash([]);
      if(page==='Datalink Weather'){
        if(s.layers.Precipitation)for(const [i,[x,y]] of radarItems.slice(0,5).entries())cells(c,px(x+i),py(y),scale*(s.source==='Connext'?1:.84));
        if(s.layers.METAR){for(const pt of (f.points||[]).filter(t=>['SBBR','SBGO'].includes(t.id))){const x=px(pt.x),y=py(pt.y);c.fillStyle='#6cd992';c.fillRect(x-3,y-3,6,6);c.fillStyle='#eaf2ed';c.fillText(pt.id,x+6,y);}}
      }
      if(page==='Datalink Weather'&&s.layers.Lightning)radarItems.forEach(([x,y],i)=>{c.fillStyle='#efdd67';c.fillText('+',px(x),py(y));});
      c.fillStyle='#e9faff';c.fillText('N ↑',15,18);c.fillText((page==='Lightning'?s.ltRange:s.wxRange)+' NM',455,213);
      c.save();c.translate(250,123);c.rotate((fd().heading||0)*Math.PI/180);c.beginPath();c.moveTo(0,-9);c.lineTo(5,7);c.lineTo(0,4);c.lineTo(-5,7);c.closePath();c.fill();c.restore();
    }
    c.restore();
  }
  const forecast=type=>({METAR:'Wind 100° / 08 kt · Visibility 10 km · SCT 3,000 ft · 24 °C',TAF:'12–18Z · Wind 110° / 08 kt · Visibility 10 km · SCT 3,000 ft',PIREP:'Pilot report · Light turbulence at 8,000 ft',NOTAM:'Training notice · Simulated taxiway work','Metro Weather':'Regional scenario · Scattered cloud, visibility 10 km'})[type];
  function mount(host,page){
    const {esc,key,line,keys,select}=DeckUI;let msg='',menu=false,history=false;
    const draw=()=>{
      const canvas=host.querySelector('canvas');if(!canvas)return;
      const width=canvas.getBoundingClientRect().width;if(width<1)return;
      const pixels=Math.max(1,Math.min(4096,Math.round(width*(window.devicePixelRatio||1))));
      if(canvas.width!==pixels){canvas.width=pixels;canvas.height=Math.round(pixels*230/520);}
      const ctx=canvas.getContext('2d');if(ctx)drawDisplay(ctx,canvas.width,canvas.height,page);
    };
    function canvas(){return '<canvas class="mission-screen" width="780" height="345" aria-label="'+esc(page)+' · cenário de estudo"></canvas>';}
    const ranges=(arr,v)=>keys(arr.map(r=>key(r+' NM','range:'+r,v===r)));
    function body(){
      switch(page){
        case 'Datalink Weather':return canvas()+key('Menu','menu',menu)+(menu?'<h4>Source</h4>'+keys(['SiriusXM','Connext'].map(x=>key(x,'source:'+x,s.source===x)))+'<h4>Weather Products</h4>'+keys(Object.keys(s.layers).map(x=>key(x,'layer:'+x,s.layers[x]))):'')+ranges([20,40,80,160],s.wxRange)+line('Source',s.source)+'<p class="native-note">Retornos e produtos meteorológicos do cenário.</p>';
        case 'Lightning':return canvas()+key('Menu','menu',menu)+(menu?keys(['Strike','Cell'].map(x=>key(x,'mode:'+x,x===s.lightMode)).concat([key('Clear Lightning','clearStrikes')])):'')+ranges([25,50,100,200],s.ltRange)+key('Gerar descargas de treino','newStrikes');
        case 'Vertical Situation Display':return canvas()+ranges([10,20,40,80],s.profileRange)+'<p class="native-note">Perfil de terreno sintético e projeção da trajetória atual.</p>';
        case 'ACARS Weather':return keys([key('Request','requestTab',!history),key('Reports','reportsTab',history)])+(history?s.requests.map(r=>line(r.airport+' · '+r.type,forecast(r.type))).join('')||'<p>Nenhum produto solicitado.</p>':select('airport','Airport',['SBBR','SBGO'],s.airport)+keys(Object.keys(s.products).map(x=>key(x,'product:'+x,s.products[x])))+key('Send Request','send'));
        case 'Video':return canvas()+keys(['PFD1 Aux Video','PFD2 Aux Video'].map(x=>key(x,'cam:'+x,s.view===x)))+'<p class="native-note">Duas vistas sintéticas para praticar a seleção da entrada de vídeo.</p>';
        case 'SurfaceWatch':return select('rwy','Runway · cenário',['11L','29R'],s.surfaceRunway)+key('Enable Alerts','surface',s.surfaceAlerts)+key('Testar entrada na pista 11L','testSurface')+line('SurfaceWatch',s.surfaceAlerts?'Enabled':'Inhibited');
        case 'Data Logging':return keys([key(s.logging?'Stop Recording':'Start Recording','log',s.logging),key('Exportar voo · CSV','export')])+line('Recording',s.logging?'ON':'OFF')+'<span data-samples>'+s.log.length+'</span> amostras · tempo, posição, altitude, IAS, proa, razão vertical e modos AFCS.';
        case 'Maintenance':return line('Maintenance','Access restricted')+'<p class="native-note">A página Maintenance do equipamento requer credenciais de manutenção. Consulte a descrição no guia.</p>';
      }
    }
    function render(){host.innerHTML='<section class="native-page"><h3>'+esc(page)+'</h3>'+body()+'<p role="status" class="native-status">'+esc(msg)+'</p><a class="native-ref" href="assets/pilots-guide.pdf#page='+refs[page]+'" target="_blank" rel="noopener">Pilot’s Guide · p. '+(refs[page]-20)+'</a></section>';draw();}
    host.onchange=e=>{if(e.target.name==='airport')s.airport=e.target.value;if(e.target.name==='rwy')s.surfaceRunway=e.target.value;};
    host.onclick=e=>{const k=e.target.closest('[data-control]')?.dataset.control;if(!k)return;const [cmd,x]=k.split(':');msg='';
      switch(cmd){
        case 'menu':menu=!menu;break;
        case 'source':s.source=x;break;
        case 'layer':s.layers[x]=!s.layers[x];break;
        case 'range':s[page==='Lightning'?'ltRange':page==='Datalink Weather'?'wxRange':'profileRange']=Number(x);break;
        case 'mode':s.lightMode=x;break;
        case 'clearStrikes':s.strikes=false;break;
        case 'newStrikes':s.strikes=true;break;
        case 'product':s.products[x]=!s.products[x];break;
        case 'requestTab':history=false;break;
        case 'reportsTab':history=true;break;
        case 'send':{const list=Object.keys(s.products).filter(x=>s.products[x]);if(!list.length){msg='Selecione um produto.';break;}s.requests.unshift(...list.map(type=>({type,airport:s.airport})));s.requests=s.requests.slice(0,50);history=true;msg='Relatórios fictícios recebidos.';break;}
        case 'cam':s.view=x;break;
        case 'surface':s.surfaceAlerts=!s.surfaceAlerts;break;
        case 'testSurface':msg=!s.surfaceAlerts||window.DeckComms.state.inhibits.SurfaceWatch?'SurfaceWatch inhibited':(s.surfaceRunway==='11L'?'ON RUNWAY 11L':'CHECK RUNWAY');if(msg==='CHECK RUNWAY')window.PrimePages?.pushMessage?.(msg,'SurfaceWatch');break;
        case 'log':s.logging=!s.logging;if(s.logging){s.log.push(sample());s.lastSample=s.log.at(-1)[0];}break;
        case 'export':{if(!s.log.length){msg='Grave ao menos uma amostra do voo.';break;}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['time_s,latitude,longitude,alt_ft,ias_kt,hdg_deg,vs_fpm,lateral,vertical\n'+s.log.map(row=>row.join(',')).join('\n')],{type:'text/csv'}));a.download='pc12-voo-de-estudo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);break;}
      }render();window.Studio?.refresh?.();
    };
    render();const timer=setInterval(()=>{if(!host.isConnected){clearInterval(timer);return;}draw();const o=host.querySelector('[data-samples]');if(o)o.textContent=s.log.length;},750);
  }
  globalThis.MissionApps={state:s,mount,handles:k=>Object.hasOwn(refs,k),drawDisplay,refs};
})();
