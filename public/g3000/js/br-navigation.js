window.BrNav = (() => {
  'use strict';
  const data = window.BrRunwayData || {airports:[]};
  const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim();
  const byCode = new Map();
  function searchable(airport) {
    const entry = {...airport, lat:airport.latitude, lon:airport.longitude, elev_ft:airport.elevationFt};
    entry.terms = [entry.id, entry.icao, entry.localCode, entry.ciad, entry.iata, entry.name, entry.city, entry.uf].filter(Boolean).map(normalize);
    return entry;
  }
  const airports = data.airports.map(searchable);
  for (const airport of airports) byCode.set(airport.id, airport);
  const aliases=new Map();
  for (const airport of airports) {
    for (const code of new Set([airport.icao,airport.localCode,airport.ciad])) {
      if(code)aliases.set(code,!aliases.has(code)||aliases.get(code)===airport?airport:null);
    }
  }
  for(const [id,entry] of aliases) if(entry&&!byCode.has(id))byCode.set(id,entry);
  function indicator(entry) {
    if(!entry)return null;
    return [entry.icao,entry.localCode,entry.id].find(code=>/^S[BDIJNSW][A-Z0-9]{2}$/.test(code)&&byCode.get(code)===entry)||null;
  }
  const airport = id => byCode.get(normalize(id));
  function search(query, limit=24) {
    const term = normalize(query);
    if (!term) return ['SBBR','SBGO','SBSP','SBGR','SBRJ','SBCF','SBPA','SBEG'].map(airport).filter(Boolean).slice(0,limit);
    const words = term.split(/\s+/);
    const matches = [];
    for (const entry of airports) {
      if (!words.every(word => entry.terms.some(field => field.includes(word)))) continue;
      const score = airport(term) === entry ? 0 : entry.terms.includes(term) ? 1 : entry.terms.some(field => field.startsWith(term)) ? 2 : 3;
      matches.push({entry,score});
    }
    return matches.sort((a,b) => a.score-b.score || a.entry.id.localeCompare(b.entry.id)).slice(0,limit).map(match=>match.entry);
  }
  function nearest(lat,lon,limit=12) {
    const rad = Math.PI/180;
    if (!Number.isFinite(lat)||!Number.isFinite(lon)) return [];
    return airports.filter(a=>Number.isFinite(a.lat)&&Number.isFinite(a.lon)).map(a=>{
      const d = Math.sin((a.lat-lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(a.lat*rad)*Math.sin((a.lon-lon)*rad/2)**2;
      return {a,d};
    }).sort((a,b)=>a.d-b.d).slice(0,limit).map(v=>v.a);
  }

  let db;
  const imports = new Map();
  const coordinateIndexes = new Map();
  function registerSnapshot(snapshot) {
    imports.set(snapshot.key,snapshot);
    if(snapshot.points)coordinateIndexes.delete(snapshot.cycle);
    for(const code of Object.keys(snapshot.byAirport||{})) {
      if(byCode.has(code)||aliases.has(code))continue;
      const entry=searchable({id:code,icao:code,name:code,city:'',runways:[],latitude:null,longitude:null,chartOnly:true});
      airports.push(entry);byCode.set(code,entry);
    }
  }
  // Save an imported snapshot atomically. API queries replace only the queried aerodrome.
  const ready = new Promise(resolve => {
    let request;
    try { request = indexedDB.open('pc12-br-navigation',1); } catch { resolve(); return; }
    request.onupgradeneeded = () => request.result.createObjectStore('datasets',{keyPath:'key'});
    request.onerror = request.onblocked = () => resolve();
    request.onsuccess = () => {
      db=request.result;
      const records=db.transaction('datasets').objectStore('datasets').getAll();
      records.onsuccess=()=>{for(const record of records.result) registerSnapshot(record); resolve();};
      records.onerror=()=>resolve();
    };
  });
  function safeLink(address) {
    if (!address) return null;
    try {
      const url=new URL(address);
      return url.protocol==='https:' && (['aisweb.decea.mil.br','ais.decea.mil.br','aisweb.decea.gov.br','ais.decea.gov.br','aisweb.aer.mil.br','www.aisweb.aer.mil.br'].includes(url.hostname)) && !url.username && !url.password ? url.href : null;
    } catch {return null;}
  }
  function officialUrl(id) {
    const a=airport(id);
    const icao=indicator(a);
    return icao?'https://aisweb.decea.mil.br/?i=aerodromos&codigo='+encodeURIComponent(icao)+'#cartas':'https://aisweb.decea.mil.br/?i=cartas';
  }
  function recordsFor(id) {
    const apt = airport(id);
    const key=indicator(apt)||apt?.id||normalize(id);
    const result=[];
    const chartSets=[imports.get('charts:'+key),imports.get('checklist')].filter(v=>v&&(v.key==='checklist'||Object.hasOwn(v.byAirport,key))).sort((a,b)=>(b.effective||'').localeCompare(a.effective||'')||b.imported-a.imported);
    const local=imports.get('cifp:'+key)||imports.get('cifp:'+apt?.id);
    const personal=[...imports.values()].filter(s=>['procedures','tabcod'].includes(s.family) && Object.hasOwn(s.byAirport,key));
    for(const set of [chartSets[0],local,...personal].filter(Boolean)) {
      for(const record of set.byAirport[key]||[]) {
        const legs=record.legs?.map(leg=>locateLeg(leg,key,set.cycle));
        result.push({...record,...(legs?{legs}:{}),airport:key,sourceKey:set.key,chartCode:set.chartCode,cycle:set.cycle||record.cycle||'',type:record.kind,title:record.name,url:safeLink(record.chartUrl)||officialUrl(id),
          codingUrl:safeLink(record.codingUrl),source:set.source,effectiveDate:record.effectiveDate||set.effective,
          nextEffective:set.nextEffective,kind:record.kind});
      }
    }
    return result;
  }
  // A reference is identified by ident, ICAO region, ARINC section/subsection and terminal airport.
  function recent(family) {
    return [...imports.values()].filter(s=>s.family===family).sort((a,b)=>b.imported-a.imported)[0]||null;
  }
  function indexFor(cycle) {
    if(!cycle) {
      const available=[...imports.values()].filter(v=>v.points).sort((a,b)=>b.imported-a.imported);
      cycle=available[0]?.cycle;
    }
    if(!cycle)return null;
    if(!coordinateIndexes.has(cycle)) {
      const index=new Map();
      for(const snapshot of imports.values()){
        if(snapshot.cycle!==cycle || !snapshot.points)continue;
        for(const [id,region,type,scope,lat,lon] of snapshot.points) {
          if(!index.has(id))index.set(id,[]);
          const entries=index.get(id);
          if(entries.some(p=>p.region===region && p.scope===scope && p.section+p.subsection===type && p.lat===lat && p.lon===lon))continue;
          entries.push({id,region,scope,section:type[0],subsection:type[1]||'',lat,lon,cycle});
        }
      }
      coordinateIndexes.set(cycle,index);
    }
    return coordinateIndexes.get(cycle);
  }
  function unique(records) {
    if(!records.length)return null;
    const first=records[0];
    return records.every(p=>p.lat===first.lat && p.lon===first.lon)?first:null;
  }
  function locateLeg(leg,airportId,cycle) {
    if(Number.isFinite(leg.lat)&&Number.isFinite(leg.lon))return {...leg};
    if(!cycle || !leg.fix || !leg.section || !leg.region)return {...leg,lat:null,lon:null};
    const points=indexFor(cycle)?.get(leg.fix)||[];
    const matches=points.filter(p=>p.region===leg.region && p.section===leg.section && p.subsection===leg.subsection &&
      p.scope===(leg.section==='P'?airportId:'ENRT'));
    const found=unique(matches);
    return {...leg,lat:found?.lat??null,lon:found?.lon??null};
  }
  const baseline = (window.BrNavaids||[]).map(p=>({...p,subsection:(p.subsection||'').trim()}));
  function withBaseline(points,extra,cycle) {
    if(cycle)return points;
    const isImported=p=>points.some(q=>q.id===p.id && q.region===p.region && q.section===p.section && q.subsection===p.subsection && q.scope===p.scope);
    return [...points,...extra.filter(p=>!isImported(p))];
  }
  function fix(id,region,type,cycle) {
    const key=normalize(id);
    const candidates=withBaseline(indexFor(cycle)?.get(key)||[],baseline.filter(p=>p.id===key),cycle);
    const types={'11':'EA','3':'D','2':'DB'};
    if(type!=null && !types[type])return null;
    return unique(candidates.filter(p=>(!region || p.region===region) && (type==null || p.scope==='ENRT' && p.section+p.subsection===types[type])));
  }
  function searchFixes(query,limit=24,cycle) {
    const term=normalize(query), index=indexFor(cycle);
    if(!term || limit<=0)return [];
    const result=[...(index?.get(term)||[])];
    for(const [id,values] of index||[]) {
      if(result.length>=limit)break;
      if(id!==term && id.startsWith(term))result.push(...values);
    }
    const matches=withBaseline(result,baseline.filter(p=>p.id.startsWith(term)),cycle);
    return matches.sort((a,b)=>Number(b.id===term)-Number(a.id===term)||a.id.localeCompare(b.id)).slice(0,limit);
  }
  async function saveAll(snapshots) {
    await ready;
    let persisted=false;
    if(db) {
      try {
        await new Promise((resolve,reject)=>{
          const tx=db.transaction('datasets','readwrite'), store=tx.objectStore('datasets');
          tx.oncomplete=resolve;tx.onabort=tx.onerror=reject;
          for(const snapshot of snapshots)store.put(snapshot);
        });
        persisted=true;
      } catch { /* The entire batch remains available in memory for this session. */ }
    }
    for(const snapshot of snapshots)registerSnapshot(snapshot);
    window.dispatchEvent(new Event('br-nav-change'));
    return persisted;
  }
  function asSnapshot(key,family,pack) {
    return {...pack,key,family,imported:Date.now()};
  }
  async function save(key,family,pack) {
    return saveAll([asSnapshot(key,family,pack)]);
  }
  function sources() {
    return [...imports.values()].map(({key,source,cycle,count,imported,byAirport})=>({key,source,cycle:cycle||'',
      count:count??Object.values(byAirport||{}).reduce((n,rows)=>n+rows.length,0),imported})).sort((a,b)=>b.imported-a.imported);
  }
  async function importFiles(files,options={}) {
    const declared=window.BrCifp.validCycle(options.cycle), snapshots=[], cycles=new Set(), airports=new Set(), warnings=[];
    const filenames=new Set();
    let count=0;
    for(const file of files) {
      const name=file.name.toLowerCase();
      if(filenames.has(name))throw Error('Nome de arquivo duplicado: '+file.name+'.');
      filenames.add(name);
      let pack,family;
      const references=['earth_fix.dat','earth_nav.dat','earth_awy.dat'];
      if(references.includes(name)) {
        if(!file.size || file.size>192*1024*1024)throw Error('Arquivo de navegação vazio ou maior que 192 MB.');
        if(name==='earth_awy.dat') {
          if(!window.BrAirways)throw Error('O leitor de aerovias não está disponível.');
          pack=window.BrAirways.parse(await file.text(),{cycle:declared});
          family='airways';pack={...pack,source:file.name,count:pack.segments.length};
        } else {
          pack=window.BrCifp.referenceFile(name,await file.text());
          family=name==='earth_fix.dat'?'fix':'nav';
        }
        if(declared && declared!==pack.cycle)throw Error('O ciclo AIRAC de '+file.name+' difere do ciclo informado.');
        snapshots.push(asSnapshot(family+':'+pack.cycle,family,pack));
      } else {
        if(!file.size || file.size>32*1024*1024)throw Error('Selecione um arquivo de procedimentos de até 32 MB.');
        if(name.endsWith('.dat')) {
          pack=window.BrCifp.read(file.name,await file.text(),{cycle:declared});family='cifp';
          if(!declared)warnings.push(file.name+' sem AIRAC declarado. Para associar fixos externos, reimporte o CIFP informando o ciclo do seu pacote.');
        } else {
          let structured;
          if(name.endsWith('.json')) {
            const parsed=JSON.parse(await file.text());
            if(parsed?.format==='br-procedures-v1')structured=window.BrCifp.structured(parsed);
          }
          const tabcod=name.endsWith('.pdf') ? await window.BrCodingTable?.read(file) : null;
          pack=structured||tabcod||await window.BrChartImport.read(file);
          family=structured?'procedures':tabcod?'tabcod':'charts';
        }
        if(family==='charts' && name.endsWith('.pdf'))snapshots.push(asSnapshot('checklist',family,pack));
        else for(const [code,rows] of Object.entries(pack.byAirport)) {
          const document=family==='tabcod'?pack.chartCode:family==='procedures'?name:'';
          const key=[family,code,document].filter(Boolean).join(':');
          if(snapshots.some(s=>s.key===key))throw Error('Mais de uma edição de '+family+' para '+code+' no mesmo lote.');
          snapshots.push(asSnapshot(key,family,{...pack,count:rows.length,byAirport:{[code]:rows}}));
        }
        for(const code of Object.keys(pack.byAirport))airports.add(code);
      }
      if(pack.cycle && family!=='charts')cycles.add(pack.cycle);
      count+=pack.count;
    }
    if(!snapshots.length)throw Error('Selecione os arquivos de navegação.');
    if(cycles.size>1)throw Error('O lote contém ciclos AIRAC diferentes. Importe os arquivos de um ciclo por vez.');
    if(!await saveAll(snapshots))warnings.push('Disponível apenas nesta sessão.');
    return {count,airports:[...airports],cycle:[...cycles][0]||declared,warnings};
  }
  function open(id,category) {
    window.Studio.tab('brasil');
    window.BrPanel.show(id,category);
  }
  return {ready,airport,indicator,search,nearest,procedures:recordsFor,open,officialUrl,save,importFiles,sources,fix,searchFixes,airways:()=>recent('airways'),data};
})();
