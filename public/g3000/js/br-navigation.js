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
  function registerSnapshot(snapshot) {
    imports.set(snapshot.key,snapshot);
    for(const code of Object.keys(snapshot.byAirport)) {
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
    for(const set of [chartSets[0],local].filter(Boolean)) {
      for(const record of set.byAirport[key]||[]) {
        result.push({...record,type:record.kind,title:record.name,url:safeLink(record.chartUrl)||officialUrl(id),
          codingUrl:safeLink(record.codingUrl),source:set.source,effectiveDate:record.effectiveDate||set.effective,
          nextEffective:set.nextEffective,kind:record.kind});
      }
    }
    return result;
  }
  async function save(key,family,pack) {
    await ready;
    const snapshot={key,family,source:pack.source,effective:pack.effective,nextEffective:pack.nextEffective,
      byAirport:pack.byAirport,imported:Date.now()};
    let persisted=false;
    if(db) {
      try {
        await new Promise((resolve,reject)=>{
          const tx=db.transaction('datasets','readwrite');
          tx.objectStore('datasets').put(snapshot);tx.oncomplete=resolve;tx.onabort=tx.onerror=reject;
        });
        persisted=true;
      } catch { /* The snapshot remains available in memory for this session. */ }
    }
    registerSnapshot(snapshot);
    window.dispatchEvent(new Event('br-nav-change'));
    return persisted;
  }
  function open(id,category) {
    window.Studio.tab('brasil');
    window.BrPanel.show(id,category);
  }
  return {ready,airport,indicator,search,nearest,procedures:recordsFor,open,officialUrl,save,data};
})();
