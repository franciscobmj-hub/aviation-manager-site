// Local reader for the two-page DECEA RNAV SID table with a WGS84 fix appendix.
(() => {
  'use strict';
  const moduleBase=new URL('.',document.currentScript.src);
  const clean=s=>s.replace(/\s+/g,' ').trim();
  const incompatible=()=>Error('Esta TAB COD requer o modelo SID RNAV de designador e cabeceira únicos, com tabela de pernas e anexo WGS84.');
  const ident='[A-Z][A-Z0-9]{1,5}';
  const na='N/A',number='\\d+(?:\\.\\d+)?',alt='(?:N/A|[+@=RB-](?:FL)?\\d{1,5})';
  const course='(?:N/A|'+number+'\\s*[°º]\\s*Mag\\s+'+number+'\\s*[°º]\\s*True)';
  const columns=[
    '(\\d{1,3})','('+ident+')','(N/A|Y|N)','(N/A|'+ident+')','(N/A|'+ident+')','([A-Z]{2})',
    '('+course+')','(N/A|L|R)','('+alt+')','('+alt+')','(N/A|[0-9]{1,3})','(N/A|[+@=-])',
    '(N/A|'+number+')','(N/A|-?'+number+')','([A-Z]+)','(RNAV 1 or RNP 1|RNAV 1|RNP 1)'
  ];
  const rowPattern=new RegExp('^'+columns.join('\\s+')+'(?=\\s|$)','i');
  const blank=v=>v===na?'':v;
  function readRows(text){
    const rows=[];
    let rest=text;
    while(rest){
      const match=rowPattern.exec(rest);
      if(!match)throw incompatible();
      rows.push(match.slice(1));rest=rest.slice(match[0].length).trim();
    }
    if(!rows.length||rows[0][1]!=='RWY')throw incompatible();
    return rows;
  }
  function extractRows(parts){
    const header=parts.find(p=>/^Seq(?: Num)?$/i.test(p.str));
    if(!header)throw incompatible();
    const anchors=parts.filter(p=>p.y<header.y-2&&Math.abs(p.x+p.width/2-header.x-header.width/2)<11&&/^\d{1,3}$/.test(p.str)).sort((a,b)=>b.y-a.y);
    const stream=clean(parts.map(p=>p.str).join(' '));
    const first=stream.search(/\b\d{1,3}\s+RWY\s+(?:N\/A|Y|N)\s/);
    if(first>=0){
      try{
        const rows=readRows(stream.slice(first));
        if(!anchors.length||anchors.length===rows.length)return rows;
      }catch{ /* Some PDF writers interleave neighboring columns. */ }
    }
    if(!anchors.length)throw incompatible();
    const rows=[];
    for(const [i,a] of anchors.entries()){
      const top=i?(a.y+anchors[i-1].y)/2:a.y+(a.y-(anchors[i+1]?.y??a.y-20))/2;
      const bottom=i+1<anchors.length?(a.y+anchors[i+1].y)/2:a.y-(anchors[i-1]?.y-a.y||20)/2;
      const cells=parts.filter(p=>p.y<=top&&p.y>bottom);
      // PDF content order preserves the two course values in their printed order.
      const row=readRowsForOne(cells,a);
      rows.push(row);
    }
    return rows;
  }
  function readRowsForOne(cells,anchor){
    const ordered=[...cells].sort((a,b)=>a.x-b.x||b.y-a.y);
    for(const items of [cells,ordered]){
      const text=clean(items.map(p=>p.str).join(' ')),match=rowPattern.exec(text);
      if(match&&match[0].length===text.length&&match[1]===anchor.str)return match.slice(1);
    }
    throw incompatible();
  }
  const months=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  function publicationDate(header){
    const [,day,month,year]=/\b(\d{2}) ([A-Z]{3}) (\d{2})\b/.exec(header)||[];
    const m=months.indexOf(month),d=Number(day),y=2000+Number(year);
    if(m<0||d<1||d>new Date(Date.UTC(y,m+1,0)).getUTCDate())throw incompatible();
    return new Date(Date.UTC(y,m,d)).toISOString().slice(0,10);
  }
  function dms(raw,hemi){
    const [d,m,s]=raw.split(':').map(Number),limit='NS'.includes(hemi)?90:180;
    const n=d+m/60+s/3600;
    if(!Number.isFinite(n)||m>=60||s>=60||n>limit)throw incompatible();
    return 'SW'.includes(hemi)?-n:n;
  }
  function coordinateIndex(text){
    const start=/\bIdent\s+Latitude\s*\/\s*Longitude\s*\(WGS\s*84\)/i.exec(text);
    if(!start)throw incompatible();
    const appendix=text.slice(start.index),index=new Map();
    const d='(\\d{1,3}:\\d{2}:\\d{2}(?:\\.\\d+)?)';
    const pattern=new RegExp('\\b('+ident+')\\s+([NS])\\s*'+d+'\\s*([EW])\\s*'+d+'(?=\\s|$)','g');
    for(const m of appendix.matchAll(pattern)){
      if(index.has(m[1]))throw incompatible();
      index.set(m[1],{lat:dms(m[3],m[2]),lon:dms(m[5],m[4])});
    }
    if(!index.size)throw incompatible();
    return index;
  }
  function table(parts,appendix){
    const head=clean(parts.map(p=>p.str).join(' ')).toUpperCase();
    const identification=/\bSID RNAV ([A-Z][A-Z0-9]{1,5} \d[A-Z]) RWY (\d{2}[LRC]?)(?![A-Z0-9/,]|\s+(?:AND |E |OU )?\d{2}\b)/.exec(head);
    const code=/\b((S[BDIJNSW][A-Z0-9]{2})_SID_[A-Z0-9]+)\b/.exec(head);
    if(!identification||!code||!head.includes('CODING TABLE')||!head.includes('TERMINATOR')||!head.includes('SPECIFICATION')||
      (head.match(/\bSID RNAV\b/g)||[]).length!==1||!head.includes('('+code[2]+')'))throw incompatible();
    const effective=publicationDate(head),positions=coordinateIndex(clean(appendix.map(p=>p.str).join(' ')));
    const [,name,runway]=identification,[,chartCode,airport]=code,segments=new Map();
    let prev='';
    for(const [seq,transition,flyOver,navaid,rawFix,path,course,turn,upper,lower,speed,speedDesc,distance,angle,role,specification] of extractRows(parts)){
      const fix=blank(rawFix),position=positions.get(fix);
      if(fix&&!position)throw Error('O anexo WGS84 não contém uma posição inequívoca para '+fix+'.');
      if(prev!==transition&&segments.has(transition))throw incompatible();
      if(!segments.has(transition))segments.set(transition,[]);
      const legs=segments.get(transition);
      if(legs.length&&legs.at(-1).seq>=Number(seq))throw incompatible();
      if(transition!=='RWY'&&!legs.length&&path!=='IF')throw incompatible();
      const hi=blank(upper),lo=blank(lower),both=hi&&lo,one=hi||lo;
      const altDesc=both?(hi[0]==='-'&&lo[0]==='+'?'B':''):(one?.[0]||'');
      legs.push({seq:Number(seq),fix,path,lat:position?.lat??null,lon:position?.lon??null,missed:false,
        flyOver:flyOver==='Y',navaid:blank(navaid),course:blank(course),turn:blank(turn),upperAltitude:hi,lowerAltitude:lo,
        altitude:[hi,lo].filter(Boolean).join(' / '),altDesc,alt1:both&&!altDesc?'':one.slice(1),alt2:both&&altDesc?lo.slice(1):'',
        speed:[blank(speedDesc),blank(speed)].filter(Boolean).join(' '),speedLimit:blank(speed),speedDesc:blank(speedDesc),
        distance:blank(distance),angle:blank(angle),role,specification});
      prev=transition;
    }
    if(!segments.has('RWY'))throw incompatible();
    const exit=segments.get('RWY').at(-1).fix;
    for(const [key,legs] of segments)if(key!=='RWY'&&(!exit||legs[0].fix!==exit||legs.at(-1).fix!==key))throw incompatible();
    const records=Array.from(segments,([group,legs])=>({kind:'SID',name,runway,chartCode,effectiveDate:effective,
      routeType:group==='RWY'?'4':'6',transition:group==='RWY'?'RW'+runway:group,legs}));
    return {byAirport:{[airport]:records},source:'TAB COD pessoal · DECEA',chartCode,cycle:'',effective,nextEffective:null,count:records.length};
  }
  async function read(file){
    if(file.size>32*1024*1024)throw Error('O PDF excede 32 MB.');
    const pdfjs=await import(new URL('pdfjs/pdf.min.mjs',moduleBase).href);
    pdfjs.GlobalWorkerOptions.workerSrc=new URL('pdfjs/pdf.worker.min.mjs',moduleBase).href;
    const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:false,useWorkerFetch:false,useWasm:false,stopAtErrors:true});
    try{
      const doc=await task.promise;
      async function parts(pageNumber){
        const page=await doc.getPage(pageNumber),content=await page.getTextContent();
        return content.items.filter(t=>t.str?.trim()).map(t=>({str:clean(t.str),x:t.transform[4],y:t.transform[5],width:t.width}));
      }
      const first=await parts(1);
      if(!/\bCODING TABLE\b/i.test(clean(first.map(p=>p.str).join(' '))))return null;
      if(doc.numPages!==2)throw incompatible();
      return table(first,await parts(2));
    }finally{await task.destroy();}
  }
  window.BrCodingTable={read};
})();
