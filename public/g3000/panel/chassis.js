/* Physical layout in the coordinate system of the PC-12 PRO cockpit poster. All
   visible geometry is drawn at the current viewport resolution. */
globalThis.PanelChassis = (() => {
  'use strict';
  const metal='#656e71', panel='#353b3e', edge='#171b1e', ink='#e3e7e8';
  const tau=2*Math.PI;
  const screens=[
    ['PPFD',969.815,885.826,869.987,515.912],['MFD',1990.312,892.561,871.782,518.209],
    ['CPFD',2993.994,885.826,869.987,515.912],['SDU1',2076,1538,265,359],['SDU2',2488,1539,264,357]
  ];
  const afcs=[
    ['AT',2097,657],['APR',2184,657],['NAV',2257,657],['BANK',2257,555],['YD',2767,555],
    ['HDG/T',2329,657],['VS',2461,657],['FLC',2534,657],['ALT',2605,657],['AP',2694,555],
    ['FD',2731,608],['L/R',2729,657]
  ];
  const selectors=[['FMS / MAN',2096,576],['HDG / TRK',2329,576],['ALT',2605,576]];
  function gradient(p,x,y,x2,y2,stops){
    const g=p.createLinearGradient(x,y,x2,y2);for(const [s,c] of stops)g.addColorStop(s,c);return g;
  }
  function rounded(p,x,y,w,h,r,fill,stroke,lw=2){
    p.beginPath();p.roundRect(x,y,w,h,r);
    if(fill){p.fillStyle=fill;p.fill();}if(stroke){p.strokeStyle=stroke;p.lineWidth=lw;p.stroke();}
  }
  function circle(p,x,y,r,fill,stroke,lw=2){
    p.beginPath();p.arc(x,y,r,0,tau);if(fill){p.fillStyle=fill;p.fill();}if(stroke){p.strokeStyle=stroke;p.lineWidth=lw;p.stroke();}
  }
  function line(p,pts,color,width){
    p.beginPath();for(const [i,[x,y]] of pts.entries()){if(i)p.lineTo(x,y);else p.moveTo(x,y);}
    p.strokeStyle=color;p.lineWidth=width;p.stroke();
  }
  function title(p,s,x,y,size=16,color=ink,weight=500,align='center'){
    p.fillStyle=color;p.font=weight+' '+size+'px Arial, sans-serif';p.textAlign=align;p.textBaseline='middle';p.fillText(s,x,y);
  }
  function screw(p,x,y,r=5){
    circle(p,x,y,r+1,'#14181a');circle(p,x,y-1,r,'#596064','#21262a',1);
    line(p,[[x-r*.6,y+r*.32],[x+r*.6,y-r*.32]],'#252b2e',Math.max(1,r*.32));
  }
  function screws(p,x,y,w,h,r=5,pad=14){
    for(const a of [x+pad,x+w-pad])for(const b of [y+pad,y+h-pad])screw(p,a,b,r);
  }
  function plate(p,x,y,w,h,r=10){
    rounded(p,x,y,w,h,r,gradient(p,x,y,x+w*.4,y+h,[[0,'#495155'],[.3,'#3c4448'],[1,'#292e31']]),'#111719',3);
    rounded(p,x+3,y+3,w-6,h-6,r-2,null,'#737c7e',1.5);screws(p,x,y,w,h);
  }
  function knob(p,x,y,r,angle=0){
    circle(p,x+2,y+4,r+4,'#1a1d20');
    const outer=gradient(p,x-r,y-r,x+r,y+r,[[0,'#a3a6a4'],[.22,'#61666a'],[.65,'#282f32'],[1,'#14191c']]);
    circle(p,x,y,r,outer,'#151b1d',2);
    p.save();p.translate(x,y);p.rotate(angle);
    for(let i=0;i<28;i++){
      p.rotate(tau/28);line(p,[[r*.78,0],[r*.95,0]],i%2?'#353a3d':'#7b8183',Math.max(1,r*.036));
    }
    circle(p,0,0,r*.72,gradient(p,-r,-r,r,r,[[0,'#82898a'],[.36,'#51595d'],[1,'#2c3135']]),'#292e30',2);
    p.restore();
  }
  function key(p,x,y,w,h,text,active=false){
    rounded(p,x,y+2,w,h,5,'#161b1c','#1c2023',1.4);
    rounded(p,x+1,y,w-2,h-3,4,gradient(p,x,y,x,y+h,[[0,'#62676a'],[.32,'#4d5558'],[1,'#303638']]),'#797e7d',1.4);
    title(p,text,x+w/2,y+h*.5,Math.min(17,(w-7)/Math.max(text.length*.55,1)),active?'#bbffbd':'#edf0eb',600);
    if(active)rounded(p,x+w*.29,y+h-7,w*.42,3,1,'#9aff92');
  }
  function rocker(p,x,y,w,h,text,on){
    rounded(p,x,y,w,h,4,'#1b2022','#9ba1a1',1.7);
    rounded(p,x+3,y+3,w-6,h-6,3,gradient(p,x,y,x,y+h,on?[[0,'#262b2d'],[.47,'#424a4e'],[1,'#596064']]:[[0,'#676e6e'],[.47,'#454c4e'],[1,'#252b2d']]));
    title(p,text,x+w/2,y+h*.5,Math.min(w/(Math.max(text.length,3)*.62),15),ink);
    if(on)rounded(p,x+w*.31,y+h*.17,w*.38,4,1,'#92e6a9');
  }
  function shell(p){
    // Glare shield and the aluminum fascia follow the arched support above the three PDUs.
    const arch=()=>{p.beginPath();p.moveTo(280,1035);p.bezierCurveTo(655,985,540,426,1940,391);
      p.bezierCurveTo(2190,374,2640,374,2880,391);p.bezierCurveTo(4284,432,4169,985,4545,1035);
      p.lineTo(4498,1986);p.lineTo(325,1986);p.closePath();};
    arch();p.fillStyle=gradient(p,0,380,0,1990,[[0,'#171c1f'],[.11,'#626b6e'],[.32,'#3e474a'],[.58,'#3f484c'],[.61,'#959d9d'],[.73,'#727c7d'],[.96,'#5c6669'],[1,'#343d40']]);p.fill();
    p.lineWidth=13;p.strokeStyle='#161b1e';p.stroke();
    p.beginPath();p.moveTo(295,1033);p.bezierCurveTo(637,1012,674,496,1945,435);
    p.bezierCurveTo(2215,417,2620,417,2880,436);p.bezierCurveTo(4165,494,4188,1006,4533,1034);
    p.strokeStyle='#777f80';p.lineWidth=7;p.stroke();
    p.beginPath();p.moveTo(572,1380);p.bezierCurveTo(552,1130,666,810,872,783);p.lineTo(3958,783);
    p.bezierCurveTo(4161,821,4270,1117,4250,1476);p.lineTo(571,1476);p.closePath();
    p.fillStyle=gradient(p,0,785,0,1480,[[0,'#333a3d'],[.7,'#2b3235'],[1,'#22292c']]);p.fill();p.strokeStyle='#9a9e9c';p.lineWidth=4;p.stroke();
    line(p,[[336,1481],[4485,1481]],'#242c2f',8);line(p,[[342,1492],[4480,1492]],'#adb3af',3);
    for(const x of [614,1489,1995,2828,3333,4197])line(p,[[x,1500],[x,1955]],'#525b5c',2);
    for(const x of [744,1578,3250,4080])screw(p,x,1515,7);
  }
  function bezel(p,id,x,y,w,h){
    const tall=id.startsWith('SDU'),sx=tall?31:31,sy=tall?39:57,bt=tall?29:45;
    const gx=x-sx,gy=y-sy,gw=w+2*sx,gh=h+sy+bt;
    rounded(p,gx-3,gy-2,gw+6,gh+6,10,'#121719');
    rounded(p,gx,gy,gw,gh,9,gradient(p,gx,gy,gx+gw*.38,gy+gh,[[0,'#626869'],[.08,'#505658'],[.47,'#393e41'],[1,'#272d30']]),'#7f8787',2);
    rounded(p,x-9,y-10,w+18,h+21,4,'#191f22','#5c6465',2);
    rounded(p,x-3,y-3,w+6,h+6,2,'#06090b');
    screws(p,gx,gy,gw,gh,tall?4:6.5,tall?12:15);
    title(p,'GARMIN',x+w/2,y+h+(tall?14:23),tall?9:13,'#b0b8b7',700);
  }
  function yoke(p,x,y){
    p.save();p.translate(x,y);
    // Position the wheel below the displays, with the central grip and the two pilot switches.
    const silhouette=new Path2D('M -172 -54 Q -199 -57 -210 -24 L -252 138 Q -255 156 -219 161 L -164 49 Q -153 33 -133 47 L -75 114 L -60 154 Q -54 179 -24 180 L 25 180 Q 58 179 65 152 L 76 116 L 134 47 Q 155 33 166 50 L 219 161 Q 253 156 253 142 L 213 -23 Q 205 -49 182 -52 Q 161 -55 147 -42 L 91 3 L -93 3 Z');
    p.save();p.translate(8,14);p.fillStyle='#343c3e9c';p.fill(silhouette);p.restore();
    p.fillStyle=gradient(p,-158,-75,120,166,[[0,'#83898a'],[.18,'#53595b'],[.33,'#272c2f'],[.56,'#4f5556'],[.8,'#343a3d'],[1,'#181d20']]);
    p.fill(silhouette);p.lineWidth=4;p.strokeStyle='#1b2024';p.stroke(silhouette);
    const hub=new Path2D('M -112 0 L -65 -11 L 58 -11 L 109 2 Q 99 19 60 43 L 43 133 Q 40 148 23 150 L -24 150 Q -41 147 -44 137 L -62 44 Q -98 18 -112 0 Z');
    p.fillStyle=gradient(p,-100,0,96,153,[[0,'#dae0de'],[.39,'#b8c1be'],[.63,'#9ea7a6'],[1,'#697374']]);p.fill(hub);p.lineWidth=3;p.strokeStyle='#5e6767';p.stroke(hub);
    title(p,'PILATUS',0,14,11,'#465051',700);
    circle(p,-171,-25,13,'#272c2e','#878f8e',2);circle(p,174,-26,13,'#303639','#838a88',2);
    circle(p,-159,13,10,'#a03022','#241b1b',2.5);p.restore();
  }
  function annunciator(p,x,y,text,color,on){
    rounded(p,x,y,79,48,5,'#171e20','#7a8384',2);rounded(p,x+6,y+7,67,32,3,on?color:'#303537');
    title(p,text,x+39.5,y+24,10.7,on?'#252a29':color,700);
  }
  const masterKeys=[{display:'PPFD',level:'caution',x:1546,y:580},{display:'PPFD',level:'warning',x:1631,y:580},
    {display:'CPFD',level:'warning',x:3125,y:580},{display:'CPFD',level:'caution',x:3210,y:580}];
  function guidance(p,a,s){
    plate(p,1987,493,849,202,11);
    line(p,[[2154,519],[2154,674]],'#98a0a0',2);
    line(p,[[2404,520],[2404,674]],'#98a0a0',2);
    for(const [t,x,y] of selectors){title(p,t,x,525,15);knob(p,x,y,29);title(p,t==='HDG / TRK'?'PUSH SYNC':t==='FMS / MAN'?'PUSH IAS / MACH':'',x,618,9.5);}
    rounded(p,2446,541,31,64,8,'#151a1b','#6b7475',2);
    for(let y=550;y<604;y+=7)line(p,[[2451,y],[2473,y]],'#727b7f',2.5);
    title(p,'DN',2488,535,12);title(p,'UP',2488,606,12);
    for(const [k,x,y] of afcs){
      const active=({AT:a.at,AP:a.ap,FD:a.fd,YD:a.yd,'HDG/T':a.lateral==='HDG',NAV:['NAV','FMS','VOR'].includes(a.lateral)&&!a.approach,APR:a.approach,
        VS:a.vertical==='VS',FLC:a.vertical==='FLC',ALT:a.vertical==='ALT',BANK:a.halfBank})[k];
      key(p,x-24,y-16,48,32,k==='L/R'?(a.fdSource==='copilot'?'L/ R':'L /R'):k,!!active);
    }
    for(const x of [1807,3016]){
      rounded(p,x-46,565,92,113,7,'#292f32','#778080',2);
      title(p,'BARO',x,579,16);knob(p,x,617,27);title(p,'PUSH STD',x,662,10);
    }
    for(const x of [1546,3125]){
      rounded(p,x-10,566,186,73,9,metal,'#202729',2);
    }
    const master=globalThis.PFWCas?.view('PPFD').master||{};
    for(const {x,y,level} of masterKeys)annunciator(p,x,y,level.toUpperCase(),level==='caution'?'#f0b83a':'#ec554c',
      s.lampTest||master[level]||(level==='warning'&&s.fireTest));
  }
  function utilityPanel(p,s,a){
    // Standby attitude instrument, independent of the pilot and copilot PDUs.
    rounded(p,654,1190,267,276,18,'#343b3d','#899294',3);
    const x=786,y=1322,r=96;circle(p,x,y,r+18,'#1c2123','#81898a',3);circle(p,x,y,r+6,'#11161a');
    p.save();p.beginPath();p.arc(x,y,r,0,tau);p.clip();p.translate(x,y);p.rotate(-(a.actualBank||0)*Math.PI/180);
    const hy=(a.actualPitch||0)*2;p.fillStyle='#1964a1';p.fillRect(-170,-180,340,180+hy);
    p.fillStyle='#78583a';p.fillRect(-170,hy,340,200);line(p,[[-150,hy],[150,hy]],'#d9e1df',2);
    for(let i=-3;i<=3;i++)if(i)line(p,[[-(i%2?14:26),hy+i*17],[i%2?14:26,hy+i*17]],ink,2);
    p.restore();
    line(p,[[x-44,y],[x-12,y],[x-5,y+7],[x,y],[x+5,y+7],[x+12,y],[x+44,y]],'#f6db70',4);
    rounded(p,x-91,y-15,46,28,2,'#151e23');title(p,String(Math.round(a.actualIAS||0)),x-68,y,16);
    rounded(p,x+44,y-15,51,28,2,'#151e23');title(p,String(Math.round(a.actualAltitude||0)),x+70,y,14);
    screws(p,654,1190,267,276,5,13);
    plate(p,1530,1584,220,309);
    title(p,'ICE PROTECTION',1640,1605,16);
    const ice=['PROBES','LH WSHLD','RH WSHLD','INERT SEP','PROPELLER','BOOTS'];
    ice.forEach((k,i)=>rocker(p,1542+(i%3)*66,1630+Math.floor(i/3)*122,61,83,k,s.ice?.[k]));
    plate(p,1792,1566,177,317);title(p,'LANDING GEAR',1880,1591,13);
    rounded(p,1872,1630,22,196,8,'#141a1c','#626b6c',2);
    title(p,'UP',1838,1648,14);title(p,'DN',1838,1819,14);
    rounded(p,1840,s.gear==='UP'?1643:1789,87,32,7,'#373c3f','#929998',3);
    for(let i=0;i<3;i++){circle(p,1850+i*24,1850,7,s.gear==='DOWN'?'#79d78b':'#364037','#222a26',2);}
    plate(p,2862,1575,417,315);
    title(p,'CABIN ENVIRONMENT',3068,1599,14);
    title(p,'OXYGEN',2901,1632,12);rounded(p,2888,1654,24,141,7,'#20272a','#808c8f',2);
    rounded(p,2876,1767,47,27,5,'#9ca4a3','#292f32',3);
    ['COOLING','FAN','COCKPIT / CABIN'].forEach((n,i)=>{
      const xx=2987+i*116;title(p,n,xx,1644,12);knob(p,xx,1683,22);
    });
    ['SYSTEM MODE','CPCS MANUAL','CABIN PRESS'].forEach((n,i)=>rocker(p,2942+107*i,1761,94,81,n,false));
    plate(p,421,1605,164,239);
    title(p,'PARKING BRK',503,1644,15);rounded(p,480,1686,28,95,6,'#182023');
    rounded(p,462,s.park?1695:1750,68,27,7,'#3f4749','#adb4b1',2.5);
    circle(p,741,1808,77,'#262d31','#899393',5);title(p,'CHRONOMETER',741,1766,10);rounded(p,686,1788,110,36,3,'#101719');title(p,'M 877',741,1847,10,'#b7bfbd');
    title(p,globalThis.PrimePages?.timer?.('PPFD')||'00:00',741,1806,24,'#c4d4c3');
    plate(p,984,1755,139,154);title(p,'FEATHER',1054,1785,15);key(p,1017,1807,74,44,'INHIBIT',s.featherInhibit);
    yoke(p,1340,1479);yoke(p,3482,1479);
  }
  function pedestal(p,s){
    rounded(p,2008,1927,814,1490,52,gradient(p,2010,1927,2800,1930,[[0,'#353e43'],[.11,'#708082'],[.2,'#515c60'],[.76,'#606b6e'],[1,'#313b40']]),'#232a2c',6);
    rounded(p,2138,1990,551,244,24,'#40494d','#798486',4);
    plate(p,2165,2252,500,202);title(p,'TRIM',2355,2280,15);
    rocker(p,2190,2320,90,73,'INTERRUPT',s.trimInterrupt);rocker(p,2294,2320,106,73,'STAB TRIM',false);
    rocker(p,2410,2320,95,73,'AILERON',false);rocker(p,2520,2302,111,98,'FLAP INT',s.flapInterrupt);
    plate(p,2165,2456,500,480);title(p,'POWER',2311,2497,18);title(p,'FLAP',2582,2497,18);
    rounded(p,2286,2536,58,328,17,'#171d20','#6d7679',3);
    for(const [i,t] of ['T/O','MCP','IDLE','GND','REV'].entries())title(p,t,2245,2551+i*74,13);
    const pos=2800-Number(s.throttle||0)*235;
    rounded(p,2226,pos,190,67,22,gradient(p,2226,pos,2226,pos+67,[[0,'#9aa4a5'],[.25,'#747e7f'],[.74,'#474e51'],[1,'#252c31']]),'#1c2225',4);
    rounded(p,2553,2536,37,315,8,'#182024','#788184',2);
    [0,15,30,40].forEach((n,i)=>title(p,String(n)+'°',2616,2552+i*90,15));
    rounded(p,2538,2539+[0,15,30,40].indexOf(s.flaps)*90,69,34,5,'#c4c9c7','#6e7574',3);
    plate(p,2165,2944,500,113);
    ['PFD 1','SDU 1','MFD','SDU 2','PFD 2'].forEach((v,i)=>{const xx=2219+i*96;title(p,v,xx,2966,12);knob(p,xx,3014,22);});
    plate(p,2240,3080,344,268);circle(p,2412,3170,48,'#778182','#21282a',4);key(p,2270,3174,44,77,'ENT');key(p,2520,3174,45,77,'FOC');
  }
  const switches={
    'BAT 1':'bat1','BAT 2':'bat2','GEN 1':'gen1','GEN 2':'gen2','EXT PWR':'groundPower','BUS TIE':'busTie','CABIN BUS':'cabinBus','STBY BUS':'standbyBus','MASTER POWER':'master','IGNITION':'ignition','LH FUEL PUMP':'pumpL','RH FUEL PUMP':'pumpR','LAMP':'lampTest','FIRE WARN':'fireTest'
  };
  const lights=['NAV','BEACON','STROBE','WING','LOGO','PULSE','RECOG','TAXI LANDING'];
  function switchState(s,name){
    if(switches[name])return !!s[switches[name]];if(lights.includes(name))return !!s.lights?.[name==='TAXI LANDING'?'TAXI':name];
    if(name==='STARTER')return !!s.starter;
    if(name==='RUN')return !!s.runSelected;return !!s.cabin?.[name==='SEAT BELTS'?'SEATBELTS':'SMOKING'];
  }
  function getSwitches(){
    const items=[];
    for(const [name,group,r] of globalThis.PosterLabels||[]){
      if(group!=='Painel elétrico e iluminação'||(!switches[name]&&!lights.includes(name)&&!['RUN','SEAT BELTS','NO SMOKING'].includes(name)))continue;
      items.push({name,x:(r[0]+r[2])/2,y:r[3]+27});
    }
    items.push({name:'LH FUEL PUMP',x:680,y:3382},{name:'RH FUEL PUMP',x:811,y:3382},{name:'FIRE WARN',x:674,y:3200},{name:'STARTER',x:751,y:3586});
    return items;
  }
  function getBreakers(){
    return (globalThis.PosterLabels||[]).filter(row=>row[1].startsWith('Disjuntores')).map(([name,group,r])=>{
      const bank=group.includes('esquerda · externo')?0:group.includes('esquerda · interno')?1:group.includes('direita · interno')?2:3;
      return {name,key:name+'@'+r[0]+','+r[1],x:(r[0]+r[2])/2,y:r[1]-22,bank};
    });
  }
  function switchgear(p,s){
    plate(p,586,3040,1324,627,30);
    line(p,[[907,3051],[907,3656]],'#737e80',2);line(p,[[594,3260],[906,3260]],'#80898a',2);
    line(p,[[598,3447],[1897,3447]],'#888f8f',2);
    title(p,'SYSTEM TEST',748,3087,16);title(p,'FUEL PUMPS',748,3300,16);
    title(p,'ELECTRICAL POWER MANAGEMENT',1276,3084,20);title(p,'EXTERNAL LIGHTS',1234,3463,16);
    for(const q of getSwitches()){
      const on=switchState(s,q.name);title(p,q.name,q.x,q.y-28,Math.min(13.5,67/(q.name.length*.54)),ink);
      if(q.name==='LAMP'||q.name==='FIRE WARN')key(p,q.x-24,q.y-12,48,28,q.name==='LAMP'?'TEST':'FIRE',on);
      else{
        circle(p,q.x,q.y,15,'#242a2d','#9ca3a2',2);const y=q.y+(on?-12:12);
        line(p,[[q.x,q.y],[q.x+4,y]],'#babfbc',8);circle(p,q.x+4,y,4,'#e0e2dc');
      }
    }
  }
  function breakerPanels(p,s){
    const bs=getBreakers(), banks=[[602,1270,'AVIONIC 1 / STANDBY'],[1287,1982,'ESSENTIAL'],[2807,3500,'AVIONIC 2 / MAIN'],[3520,4220,'CABIN / NON ESSENTIAL']];
    banks.forEach(([x,r,label])=>{plate(p,x,2056,r-x,707);title(p,label,(x+r)/2,2097,20);});
    for(const b of bs){
      const out=!!s.circuits?.[b.key];circle(p,b.x,b.y,20,'#161d20','#697578',3);
      circle(p,b.x,b.y-1,out?12:14,out?'#d4c4ae':'#444e52',out?'#e5d6bf':'#10171b',2);
      const parts=b.name.split(' '),mid=parts.length>1?Math.ceil(parts.length/2):1;
      title(p,parts.slice(0,mid).join(' '),b.x,b.y+32,12.1);title(p,parts.slice(mid).join(' '),b.x,b.y+47,12.1);
    }
  }
  function draw(p,bounds,data){
    const s=globalThis.AirframeSim?.state||{},a=data?.avionics||{};
    const [l,t,r,b]=bounds;
    p.lineCap='round';p.lineJoin='round';
    if(t<1990){shell(p);guidance(p,a,s);for(const screen of screens)bezel(p,...screen);
      utilityPanel(p,s,a);}
    if(b>=1915&&r>2000&&l<2830)pedestal(p,s);
    if(b>2055&&t<2773)breakerPanels(p,s);
    if(b>3035&&l<1916&&r>580)switchgear(p,s);
  }
  function interactSwitch(name){
    const api=globalThis.AirframeSim,s=api.state;
    if(name==='STARTER'){api.toggleStarter();return;}
    if(name==='RUN'){api.setRun(!s.runSelected);return;}
    if(switches[name])s[switches[name]]=!s[switches[name]];
    else if(lights.includes(name)){const k=name==='TAXI LANDING'?'TAXI':name;s.lights[k]=!s.lights[k];}
    else{const k=name==='SEAT BELTS'?'SEATBELTS':'SMOKING';s.cabin[k]=!s.cabin[k];}
    api.notify();
  }
  function interactBreaker(key){
    const api=globalThis.AirframeSim;api.state.circuits[key]=!api.state.circuits[key];api.notify();
  }
  return {masterKeys,draw,screens,afcs,getSwitches,getBreakers,switchState,interactSwitch,interactBreaker};
})();
