/* Constructed scenarios for studying display controls. Coordinates are in a local grid, in NM. */
globalThis.HazardApp = (() => {
  "use strict";
  const pages = ["Weather Radar","Terrain","Traffic"];
  const names = ["Hazard",...pages];
  const modes = ["Standby","Weather","Ground Map"];
  const radarPrefs={GWX75:{auto:false,controls:true},GWX8000:{auto:false,controls:true}};
  const wxRanges = [10,20,40,80,160,320];
  const mapRanges = [5,10,20,40,80];
  const trafficRanges = [750/6076.12,2,5,6,10,20,40];
  const sectors = [20,40,60,90];
  const altRanges = {Normal:[-2700,2700],Above:[-2700,9900],Below:[-9900,2700],Unrestricted:[-9900,9900]};
  const contacts = [
    {id:"SIM01",east:-3,north:5,offset:1100,change:"↑"},
    {id:"SIM02",east:4,north:1,offset:-800,change:""},
    {id:"SIM03",east:6,north:7,offset:6100,change:"↓"},
    {id:"SIM04",east:-6,north:-4,offset:-4300,change:"↑"},
    {id:"SIM05",east:12,north:-8,offset:1900,change:""},
  ];
  const open = new Set();
  const shared = createState();
  const finite = (v,a,b) => Number.isFinite(v) && v>=a && v<=b;
  function createState() {
    return {page:"Weather Radar",radarMode:"Standby",radarRange:40,tilt:0,gain:0,cal:true,sector:90,azimuth:0,terrainMode:"Relative",terrainRange:20,geoAlt:8000,route:true,trafficRange:10,filter:"Normal",selected:"",adsb:true,vector:"Off",duration:60};
  }
  function update(s,key,value) {
    const options = {page:pages,radarMode:modes,radarRange:wxRanges,sector:sectors,terrainMode:["Relative","Topo"],terrainRange:mapRanges,filter:Object.keys(altRanges),trafficRange:trafficRanges,vector:["Off","Absolute","Relative"],duration:[30,60,120,300]};
    if (options[key]) {
      if (!options[key].includes(value)) return false;
      s[key] = value;
      if (key === "sector") s.azimuth = Math.max(-45+value/2,Math.min(45-value/2,s.azimuth));
    } else {
      switch (key) {
        case "tilt": if (!finite(value,-15,15) || !Number.isInteger(value*4)) return false; s.tilt = value; break;
        case "gain": if (!finite(value,-3,3) || !Number.isInteger(value)) return false; s.gain = value; s.cal = false; break;
        case "cal": s.cal = true; s.gain = 0; break;
        case "azimuth": if (!finite(value,-45+s.sector/2,45-s.sector/2)) return false;s.azimuth=value;break;
        case "geoAlt": if (!finite(value,4000,14000) || !Number.isInteger(value)) return false;s.geoAlt=value;break;
        case "selected": if (value && !contacts.some(t=>t.id===value)) return false;s.selected=value;break;
        case "adsb": s.adsb=Boolean(value);break;
        case "route": s.route=Boolean(value);break;
        default: return false;
      }
    }
    return true;
  }
  function visibleTraffic(s,xpdr="Auto") {
    if (!["Auto","TA Only"].includes(xpdr)||!s.adsb) return [];
    const [low,high] = altRanges[s.filter];
    const f=globalThis.FlightSuite?.state?.();
    if(!f)return contacts.filter(t=>t.offset>=low&&t.offset<=high&&Math.hypot(t.east,t.north)<=s.trafficRange);
    const t=(f.simTime||0)/3600, own=f.position||{x:17,y:73};
    return contacts.map((c,i)=>{
      const track=[90,150,190,315,52][i], speed=[95,120,215,150,180][i],r=track*Math.PI/180;
      return {...c,track,speed,east:17+c.east+speed*t*Math.sin(r)-own.x,north:own.y-73+c.north+speed*t*Math.cos(r)};
    }).filter(c=>c.offset>=low&&c.offset<=high&&Math.hypot(c.east,c.north)<=s.trafficRange);
  }
  function terrainAt(x,y) {
    return 3950 + 760*Math.sin(x*.11+y*.07) + 520*Math.cos(y*.21-x*.08) +
      4600*Math.exp(-(((x-28)/10)**2+((y-65)/21)**2)) + 3500*Math.exp(-(((x-55)/16)**2+((y-33)/17)**2));
  }
  const backdrop="#262a29";
  const terrainInk={red:"#df3128",yellow:"#978634",green:"#4f8c3f",clear:backdrop};
  const topoStops=[[-500,"#9ba679"],[500,"#768248"],[2000,"#737243"],[3000,"#817546"],[6000,"#956738"],[8000,"#80513a"],[10500,"#746258"],[27000,"#cacbc8"]];
  const weatherInk=["","#477b39","#559b43","#e9d948","#e99a38","#d53b35","#aa53a4"];
  const groundInk=["","#9ad7d8","#efcf4c","#e75ab4","#345cb5"];
  function terrainColor(elev,alt,mode,onGround=false) {
    if(mode==="Topo")return (topoStops.find(([ceiling])=>elev<=ceiling)||topoStops.at(-1))[1];
    if(onGround)return elev-alt>=400?terrainInk.red:terrainInk.clear;
    const clearance=alt-elev;
    return clearance<=100?terrainInk.red:clearance<1000?terrainInk.yellow:clearance<2000?terrainInk.green:terrainInk.clear;
  }
  function precipitation(east,south){
    const a=Math.exp(-(((east-28)/6)**2+((south-58)/8)**2));
    const b=Math.exp(-(((east-48)/9)**2+((south-64)/6)**2));
    return a*.9+b*.83+.035*(Math.sin(east*2.1)+Math.cos(south*1.7));
  }
  function nav() {
    const s = globalThis.FlightSuite?.state?.();
    return s?.position && Array.isArray(s.points) ? s : {position:{x:17,y:73},points:[],route:[]};
  }
  const availability = () => globalThis.AvionicsApp?.state?.xpdrMode || "Auto";
  const heading = () => globalThis.AvionicsApp?.state?.actualHeading ?? 45;
  const rad = d => d*Math.PI/180;
  const el = (tag,cls,text) => {
    const n=document.createElement(tag); if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;
  };
  function line(c,x,y,xx,yy,color,lw=1) {
    c.strokeStyle=color;c.lineWidth=lw;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();
  }
  function label(c,t,x,y,align="left",color="#e1eff2",size=12) {
    c.font="600 "+size+"px Arial,sans-serif";c.textAlign=align;c.fillStyle=color;c.fillText(t,x,y);
  }
  function plane(c,x,y,angle=0,size=1) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
    c.fillStyle="#fafafa";c.strokeStyle="#181b1d";c.lineWidth=1;c.lineJoin="round";
    c.beginPath();
    [[0,-10],[1.3,-8],[1.5,-1],[10,1],[10,2.4],[1.5,1.9],[1.1,7],[4.4,8],[4.4,9],[0,8.6],[-4.4,9],[-4.4,8],[-1.1,7],[-1.5,1.9],[-10,2.4],[-10,1],[-1.5,-1],[-1.3,-8]].forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));
    c.closePath();c.stroke();c.fill();c.restore();
  }
  function rangeTag(c,x,y,value){
    const t=String(value);c.save();c.font="600 10px Arial,sans-serif";
    const width=t.length*6+17;c.fillStyle=backdrop;c.fillRect(x-width/2,y-8,width,12);
    label(c,t,x-width/2+2,y+1,"left","#d3f4f2",10);
    label(c,"NM",x+width/2-2,y+1,"right","#d3f4f2",7);c.restore();
  }
  function drawWx(c,s,w,h,face) {
    const cx=w/2,cy=h*.77,r=Math.min(cy-8,w*.95);
    const left=rad(s.azimuth-s.sector/2)-Math.PI/2,right=rad(s.azimuth+s.sector/2)-Math.PI/2;
    if(s.radarMode!=="Standby"){
      const f=nav(),angle=rad(heading()),sin=Math.sin(angle),cos=Math.cos(angle);
      c.save();c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,r,left,right);c.closePath();c.clip();
      const wx=s.radarMode==="Weather",palette=wx?weatherInk:groundInk;
      const step=Math.max(1.3,r/220);
      for(let x=Math.max(0,cx-r);x<Math.min(w,cx+r);x+=step)for(let y=cy-r;y<cy;y+=step){
        const lateral=(x-cx)*s.radarRange/r,forward=(cy-y)*s.radarRange/r;
        const east=f.position.x+lateral*cos+forward*sin,south=f.position.y+lateral*sin-forward*cos;
        const level=wx?precipitation(east,south)*Math.max(.02,1-Math.abs(s.tilt-1)*.105):(terrainAt(east,south)-2800)/6000*Math.max(.04,1-Math.max(s.tilt,0)*.12);
        const index=Math.max(0,Math.min(palette.length-1,Math.floor((level+(s.cal?0:s.gain*.055))*palette.length)));
        if(index){c.fillStyle=palette[index];c.fillRect(x,y,step+.1,step+.1);}
      }
      c.restore();
      for(let i=1;i<=4;i++){
        c.strokeStyle=i===4?"#b8babb":"#898e91";c.lineWidth=.7;c.setLineDash(i===4?[]:[1.5,2.7]);c.beginPath();c.arc(cx,cy,r*i/4,left,right);c.stroke();
      }
      c.setLineDash([]);
      for(const side of [left,right])line(c,cx,cy,cx+r*Math.cos(side),cy+r*Math.sin(side),"#afb4b5",.8);
      const mark=left+(right-left)*.14;
      rangeTag(c,cx+Math.cos(mark)*r,cy+Math.sin(mark)*r,s.radarRange);
    }else label(c,"STANDBY",cx,cy*.55,"center","#e3e5e4",13);
    plane(c,cx,cy);
    if(!face||face.pane){
      label(c,"HDG Up",8,15,"left","#eeeeed",9);
      const mode=s.radarMode==="Ground Map"?"Manual-GND Map":s.radarMode==="Weather"?(face?.auto?"Auto":"Manual-WX"):"STBY";
      label(c,mode,7,h-7,"left","#e9e9e7",10);
    }
    else if(face.auto)label(c,"Auto",8,h-20);
  }
  function drawTerrain(c,s,w,h) {
    const map=nav(), p=map.position, cx=w/2,cy=h/2;
    const scale=(h/2-18)/s.terrainRange,onGround=globalThis.FlightDeck?.state?.onGround===true;
    const step=Math.max(1.5,Math.max(w,h)/325);
    for(let x=0;x<w;x+=step)for(let y=0;y<h;y+=step){
      const e=terrainAt(p.x+(x-cx)/scale,p.y+(y-cy)/scale);
      c.fillStyle=terrainColor(e,s.geoAlt,s.terrainMode,onGround);c.fillRect(x,y,step+.1,step+.1);
    }
    if(s.route){
      const pts=map.route.map(id=>map.points.find(n=>n.id===id)).filter(Boolean);
      c.beginPath();pts.forEach((pt,i)=>{const x=cx+(pt.x-p.x)*scale,y=cy+(pt.y-p.y)*scale;if(i)c.lineTo(x,y);else c.moveTo(x,y);});
      c.strokeStyle="#eeeef0";c.lineWidth=1.5;c.stroke();
      for(const pt of pts){const x=cx+(pt.x-p.x)*scale,y=cy+(pt.y-p.y)*scale;
        if(x>12&&x<w-25&&y>15&&y<h-14){c.fillStyle="#a6cecf";c.beginPath();c.arc(x,y,2,0,Math.PI*2);c.fill();label(c,pt.id,x+5,y-5,"left","#fff",10);}}
    }
    const r=scale*s.terrainRange;c.strokeStyle="#b3b6b7";c.lineWidth=.7;c.beginPath();c.arc(cx,cy,r,0,2*Math.PI);c.stroke();
    rangeTag(c,cx-r*.707,cy+r*.707,s.terrainRange);
    plane(c,cx,cy,rad(heading()));label(c,"North Up",8,16,"left","#fff",10);
  }
  function trafficSymbol(c,x,y,t,up,selected=false,flightIDs=false){
    const directional=Number.isFinite(t.track),near=Math.abs(t.offset)<=1200&&Math.hypot(t.east,t.north)<=6;
    c.save();c.translate(x,y);c.strokeStyle="#fafafa";c.fillStyle="#fafafa";c.lineWidth=1.3;c.lineJoin="round";
    c.save();if(directional)c.rotate(rad(t.track)-up);
    const pts=directional?[[0,-5],[4,4],[0,2],[-4,4]]:[[0,-5],[5,0],[0,5],[-5,0]];
    c.beginPath();pts.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));c.closePath();if(near)c.fill();c.stroke();c.restore();
    if(selected){c.strokeStyle="#a2dcdf";c.strokeRect(-7,-7,14,14);}
    const altitude=(t.offset>=0?"+":"-")+String(Math.round(Math.abs(t.offset)/100)).padStart(2,"0");
    label(c,altitude,0,t.offset>=0?-7:15,"center","#f9fafa",10);
    if(t.change)label(c,t.change,8,3,"left","#fff",10);
    if(flightIDs)label(c,t.id,14,-8,"left","#fff",9);c.restore();
  }
  function drawTraffic(c,s,w,h,face) {
    const cx=w/2,cy=h*.52,r=Math.max(1,Math.min(h*.41,w*.43)),mode=availability(),up=rad(heading());
    for(const f of [.5,1]){c.beginPath();c.arc(cx,cy,r*f,0,Math.PI*2);c.strokeStyle="#929696";c.lineWidth=.8;c.stroke();}
    const xy=(east,north)=>[cx+(east*Math.cos(up)-north*Math.sin(up))*r/s.trafficRange,cy-(east*Math.sin(up)+north*Math.cos(up))*r/s.trafficRange];
    if(face?.plan){
      const f=nav(),points=f.route.map(id=>f.points.find(p=>p.id===id)).filter(Boolean);
      c.save();c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.clip();c.beginPath();
      points.forEach((p,i)=>{const pos=xy(p.x-f.position.x,f.position.y-p.y);if(i)c.lineTo(...pos);else c.moveTo(...pos);});c.strokeStyle="#d2b2d5";c.lineWidth=1.4;c.stroke();c.restore();
    }
    if(!face){label(c,"HDG Up",8,17,"left","#eceeec",10);label(c,"Altitude Range",w*.18,11,"left","#b6bab9",8);label(c,s.filter,w*.18,23,"left","#fff",11);label(c,"TCAS",w*.69,11,"left","#b6bab9",8);label(c,["Auto","TA Only"].includes(mode)?"Operate":"Standby",w*.69,23,"left","#fff",11);label(c,"ADS: "+(s.adsb?"On":"Off"),w-8,14,"right","#fff",10);}
    const flight=globalThis.FlightSuite?.state?.();
    for(const t of visibleTraffic(s,mode)){
      const [x,y]=xy(t.east,t.north);
      if(s.vector!=="Off"&&Number.isFinite(t.track)){
        const ownV=s.vector==="Relative"?(flight?.groundspeed||0):0,ownTrack=rad(flight?.trackTrue||0);
        const dx=(t.speed*Math.sin(rad(t.track))-ownV*Math.sin(ownTrack))*s.duration/3600,dy=(t.speed*Math.cos(rad(t.track))-ownV*Math.cos(ownTrack))*s.duration/3600;
        line(c,x,y,...xy(t.east+dx,t.north+dy),"#e7e9e9",.8);
      }
      trafficSymbol(c,x,y,t,up,t.id===s.selected,face?.flightIDs);
    }
    for(const f of [.5,1])rangeTag(c,cx-r*f*.707,cy+r*f*.707,s.trafficRange*f);
    plane(c,cx,cy);
  }
  function chart(v,holder) {
    const canvas=el("canvas","haz-canvas");canvas.setAttribute("role","img");
    canvas.setAttribute("aria-label","Cenário fictício · "+v.s.page);
    canvas.style.cssText="display:block;width:100%;height:auto;aspect-ratio:600/265";holder.append(canvas);
    function redraw(){
      const rect=canvas.getBoundingClientRect();if(rect.width<2)return;
      const ratio=Math.min(4,window.devicePixelRatio||1);
      const width=Math.round(rect.width*ratio),height=Math.round(width*265/600);
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      drawDisplay(canvas.getContext("2d"),width,height,v.s.page);
    }
    v.observer?.disconnect();v.observer=new ResizeObserver(redraw);v.observer.observe(canvas);
    canvas.redraw=redraw;requestAnimationFrame(redraw);
  }
  function set(v,key,value){if(update(v.s,key,value)){revision++;paint(v);window.Studio?.refresh();}}
  function key(group,caption,click,on=false,disabled=false) {
    const b=el("button","avn-key"+(on?" is-on":""),caption);b.type="button";b.disabled=disabled;
    b.setAttribute("aria-pressed",String(on));b.addEventListener("click",click);group.append(b);return b;
  }
  function choices(v,root,title,k,values,format=x=>x){
    const g=el("section","avn-group");g.append(el("h4","",title));const r=el("div","avn-row");
    for(const value of values)key(r,String(format(value)),()=>set(v,k,value),v.s[k]===value);
    g.append(r);root.append(g);return r;
  }
  function stepper(v,g,caption,k,inc,min,max,unit="") {
    const r=el("div","haz-stepper"),s=v.s,num=s[k];
    r.append(el("span","",caption));const down=key(r,"−",()=>set(v,k,num-inc),false,num-inc<min);down.setAttribute("aria-label","Reduzir "+caption);
    r.append(el("output","",num+unit));const up=key(r,"+",()=>set(v,k,num+inc),false,num+inc>max);up.setAttribute("aria-label","Aumentar "+caption);
    g.append(r);
  }
  function source(v,parent,page,title,id) {
    const a=el("a","","Página impressa "+page+" · "+title);a.href="assets/pilots-guide.pdf#page="+(page+20);
    a.target="_blank";a.rel="noopener";a.addEventListener("click",e=>{
      if(!window.dispatchEvent(new CustomEvent("avionics-reference",{detail:{page},cancelable:true})))e.preventDefault();
    });parent.append(a);
  }
  function wxControls(v,root){
    const s=v.s;
    choices(v,root,"GWX 75 · radar opcional", "radarMode",modes);
    choices(v,root,"Range","radarRange",wxRanges,n=>n+" NM");
    if(s.radarMode!=="Standby"){
      choices(v,root,"Horizontal sector","sector",sectors,n=>n===90?"Full 90°":n+"°");
      const g=el("section","avn-group");g.append(el("h4","","MAN controls"));root.append(g);
      stepper(v,g,"Tilt","tilt",.25,-15,15,"°");
      const extent=45-s.sector/2;
      stepper(v,g,"Sector bearing","azimuth",5,-extent,extent,"°");
      stepper(v,g,"Gain didático","gain",1,-3,3,"");
      key(g,"Calibrated gain",()=>set(v,"cal",true),s.cal);
    }
    root.append(el("p","avn-note","Ecos sintéticos de um cenário local. Tilt, ganho e setor alteram a figura. A intensidade ilustrada não estima precipitação, atenuação ou turbulência. Os serviços de datalink meteorológico exigem equipamento e disponibilidade próprios."));
    source(v,root,520,"Onboard Radar Map · GWX 75","6-66");
  }
  function terrainControls(v,root){
    const s=v.s;
    choices(v,root,"Terrain display","terrainMode",["Relative","Topo"],x=>x==="Relative"?"REL terrain":"TOPO basemap");
    choices(v,root,"Range","terrainRange",mapRanges,n=>n+" NM");
    const g=el("section","avn-group");g.append(el("h4","","Cenário de terreno"));root.append(g);
    if(s.terrainMode==="Relative"){
      stepper(v,g,"Altitude geométrica","geoAlt",500,4000,14000," FT");
      const lg=el("div","haz-legend");
      const onGround=globalThis.FlightDeck?.state?.onGround===true;
      for(const [color,label] of onGround?[[terrainInk.red,"≥ 400 ft acima"],[terrainInk.clear,"< 400 ft acima"]]:[[terrainInk.red,"≤ 100 ft"],[terrainInk.yellow,"100–1.000 ft"],[terrainInk.green,"1.000–2.000 ft"],[terrainInk.clear,"≥ 2.000 ft"]]){
        const chip=el("span","",label);chip.style.setProperty("--swatch",color);lg.append(chip);
      }
      g.append(lg,el("p","avn-note",onGround?"Legenda no solo da configuração TAWS-B.":"Legenda em voo da configuração TAWS-B."));
    }else g.append(el("p","avn-note","As cores representam a elevação absoluta da superfície fictícia. Tons claros indicam elevações maiores."));
    key(g,s.route?"Rota visível":"Mostrar rota",()=>set(v,"route",!s.route),s.route);
    root.append(el("p","avn-note","A rota ativa vem do Flight Plan. A superfície é sintética e o exercício não calcula alertas de colisão do TAWS."));
    source(v,root,s.terrainMode==="Relative"?568:234,s.terrainMode==="Relative"?"Relative Terrain Legends":"Topo Scale",s.terrainMode==="Relative"?"6-103":"5-17");
  }
  function trafficControls(v,root){
    const s=v.s;
    choices(v,root,"Altitude Range","filter",Object.keys(altRanges));
    choices(v,root,"Range","trafficRange",trafficRanges,n=>n<1?"750 FT":n+" NM");
    const ads=el("section","avn-group");ads.append(el("h4","","Traffic Menu · ADS-B"));
    key(ads,"ADS-B",()=>set(v,"adsb",!s.adsb),s.adsb);root.append(ads);
    choices(v,root,"Traffic Motion Vector","vector",["Off","Absolute","Relative"]);
    choices(v,root,"Vector Duration","duration",[30,60,120,300],n=>n<120?n+"SEC":n/60+"MIN");
    const g=el("section","avn-group");g.append(el("h4","","Traffic targets · TCAS II opcional"));
    const list=visibleTraffic(s,availability()),match=list.find(x=>x.id===s.selected);
    const keys=el("div","avn-row");
    for(const t of list) key(keys,t.id,()=>set(v,"selected",t.id),t.id===s.selected);
    g.append(keys);
    const [below,above]=altRanges[s.filter];
    g.append(el("p","avn-note","Faixa relativa "+below.toLocaleString("pt-BR")+" a +"+above.toLocaleString("pt-BR")+" ft. "+list.length+" alvo(s) visível(is)."));
    if(match)g.append(el("p","avn-note",match.id+" · "+(match.track!=null?match.track+"°T / "+match.speed+" kt · ":"")+" "+Math.hypot(match.east,match.north).toFixed(1)+" NM · "+(match.offset>0?"+":"")+match.offset+" ft · "+(match.change==="↑"?"subindo":match.change==="↓"?"descendo":"nivelado")));
    root.append(g,el("p","avn-note","Alvos fictícios sem conflito. O modo TCAS responde ao modo XPDR selecionado em Transponder. O exercício não recebe ADS-B nem calcula avisos TA/RA."));
    source(v,root,622,"Traffic map","6-150");
  }
  function paint(v) {
    const root=el("div","avn-body");
    if(v.name==="Hazard")choices(v,root,"Hazard avoidance","page",pages);
    const holder=el("div","haz-scope");root.append(holder);chart(v,holder);
    if(v.s.page===pages[0])wxControls(v,root);
    else if(v.s.page===pages[1])terrainControls(v,root);
    else trafficControls(v,root);
    v.el.replaceChildren(root);
  }
  function liveCharts(){
    for(const v of open){if(!v.el.isConnected){v.observer?.disconnect();open.delete(v);continue;}
      const canvas=v.el.querySelector(".haz-canvas");canvas?.redraw?.();
    }
  }
  if(typeof window!=="undefined")window.addEventListener("flight-change",liveCharts);
  function mount(host,name) {
    if(!host||!names.includes(name))return false;
    const s=shared;
    if(name!=="Hazard")s.page=name;
    for(const v of open)if(v.host===host||!v.el.isConnected)open.delete(v);
    const section=el("div","avn haz");
    const v={host,el:section,s,name};host.replaceChildren(section);open.add(v);paint(v);return true;
  }
  function refresh() {
    for(const v of open) {
      if(!v.el.isConnected||v.el.parentNode!==v.host){v.observer?.disconnect();open.delete(v);continue;}
      paint(v);
    }
  }
  if(typeof window!=="undefined")window.addEventListener("avionics-change",refresh);
  const displayBuffer=new Map();let revision=0;
  function drawDisplay(c,w,h,page){
    if(!c||w<=0||h<=0)return;
    const m=c.getTransform(),bw=Math.min(4096,Math.max(1,Math.ceil(w*Math.hypot(m.a,m.b)))),bh=Math.min(4096,Math.max(1,Math.ceil(h*Math.hypot(m.c,m.d))));
    const isRadar=page==="Weather Radar",prefs=radarPrefs.GWX8000;
    const key=page+'|'+bw+'x'+bh+(isRadar&&prefs.auto?'|auto':'');let entry=displayBuffer.get(key);
    if(!entry){
      if(displayBuffer.size>=16)displayBuffer.delete(displayBuffer.keys().next().value);
      const canvas=document.createElement("canvas");canvas.width=bw;canvas.height=bh;
      entry={canvas,stamp:-1000,rev:-1};displayBuffer.set(key,entry);
    }
    const now=performance.now();
    if(now-entry.stamp>=450||entry.rev!==revision){
      const ctx=entry.canvas.getContext("2d");const vh=isRadar?Math.max(320,245*h/w):265,vw=w/h*vh;ctx.setTransform(bw/vw,0,0,bh/vh,0,0);
      ctx.fillStyle=isRadar?"#242829":backdrop;ctx.fillRect(0,0,vw,vh);
      if(isRadar)drawWx(ctx,shared,vw,vh,{pane:true,auto:prefs.auto});
      else if(page==="Terrain")drawTerrain(ctx,shared,vw,vh);
      else drawTraffic(ctx,shared,vw,vh);
      entry.stamp=now;entry.rev=revision;
    }
    c.drawImage(entry.canvas,0,0,w,h);
  }
  function paintInstrument(ctx,width,height,page,options){
    const scale=height/320,w=width/scale;
    ctx.save();ctx.scale(scale,scale);ctx.fillStyle=backdrop;ctx.fillRect(0,0,w,320);
    if(page==="Traffic")drawTraffic(ctx,shared,w,320,options);
    else drawWx(ctx,shared,w,320,options);
    ctx.restore();
  }
  function setControl(key,value){
    if(!update(shared,key,value))return false;
    revision++;refresh();globalThis.Studio?.refresh();
    if(typeof window!=="undefined")window.dispatchEvent(new CustomEvent("panel-static-change"));
    return true;
  }
  const openRadarMenu=(...args)=>globalThis.MfwWeatherCharts.openRadarMenu(...args);
  const bindPaneRadar=(...args)=>globalThis.MfwWeatherCharts.bindPaneRadar(...args);
  return Object.freeze({mount,drawDisplay,paintInstrument,radarPrefs,wxRanges,openRadarMenu,bindPaneRadar,createState,update,visibleTraffic,trafficSymbol,terrainColor,terrainAt,precipitation,weatherInk,plane,refresh,state:shared,setControl});
})();
