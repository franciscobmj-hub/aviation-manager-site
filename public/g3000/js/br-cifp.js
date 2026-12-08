// X-Plane CIFP 1101/1102, FIX 1101/1200 and NAV 1100+.
// Retain ARINC route and field identity. Identically named terminal and enroute fixes can differ.
window.BrCifp = (() => {
  'use strict';
  const kinds = {SID:'SID', STAR:'STAR', APPCH:'IAC'};
  const approachRoles = {A:'IAF',B:'IF',C:'IAF / HOLD',D:'IAF / FACF',E:'FEP',F:'FAF',H:'HOLD',I:'FACF',M:'MAP'};
  const brAirport = /^S[BDIJNSW][A-Z0-9]{2}$/;
  const cycleId = /^\d{2}(?:0[1-9]|1[0-4])$/;
  const coordinate = (lat,lon) => Number.isFinite(lat) && Math.abs(lat)<=90 && Number.isFinite(lon) && Math.abs(lon)<=180;
  const runwayId = input => String(input || '').trim().toUpperCase().replace(/^RW(?:Y)?\s*/, '');
  const matchesRunway = (pattern,rwy) => !rwy || !pattern || pattern==='ALL' || pattern===rwy ||
    (/^\d{2}B$/.test(pattern) && [pattern.slice(0,2)+'L',pattern.slice(0,2)+'R'].includes(rwy));
  const runId = /^(?:0[1-9]|[12]\d|3[0-6])[LRCTB]?$/;
  const cleaned = value => String(value ?? '').trim();
  function aerodrome(code) {
    if (!brAirport.test(code) || !window.BrNav.airport(code)) throw Error('Aeródromo brasileiro não cadastrado: '+code+'.');
    return code;
  }
  function validCycle(input) {
    const value=cleaned(input);
    if (value && !cycleId.test(value)) throw Error('Informe o AIRAC com quatro dígitos (ano e ciclo).');
    return value;
  }
  function dms(value,isLat) {
    const match=(isLat ? /^([NS])(\d{2})(\d{2})(\d{2})(\d{2})$/ : /^([EW])(\d{3})(\d{2})(\d{2})(\d{2})$/).exec(value);
    if(!match || +match[3]>=60 || +match[4]>=60)return null;
    return (/[SW]/.test(match[1])?-1:1)*(+match[2]+(+match[3]+(+match[4]+match[5]/100)/60)/60);
  }
  function read(filename,text,options={}) {
    const code=/^([a-z]{2}[a-z0-9]{2})\.dat$/i.exec(filename)?.[1].toUpperCase();
    if(!code)throw Error('Selecione o CIFP do aeródromo, por exemplo SBBR.dat.');
    aerodrome(code);
    const cycle=validCycle(options.cycle), grouped=new Map(), runways=new Map();
    for(const raw of text.split(/\r?\n/)) {
      const line=raw.trim();
      if(line.startsWith('RWY:')) {
        // The final three optional fields may form a separate semicolon-delimited group.
        const f=line.slice(4).replace(/;$/,'').split(/[,;]/).map(cleaned);
        const lat=dms(f[8],true),lon=dms(f[9],false),key=f[0];
        if (key && coordinate(lat,lon)) {
          const previous=runways.get(key);
          runways.set(key,previous && (lat!==previous.lat || lon!==previous.lon) ? {lat:null,lon:null} : {lat,lon});
        }
        continue;
      }
      const row=/^(SID|STAR|APPCH):(.*);$/.exec(line);
      if(!row) {
        if(/^(SID|STAR|APPCH):/.test(line))throw Error('Linha CIFP incompleta em '+filename+'.');
        continue;
      }
      const rawFields=row[2].split(';')[0].split(','), f=rawFields.map(cleaned);
      const [seq,routeType,name,transition,fix,region,section,subsection]=f;
      if(f.length<28 || !/^\d{1,3}$/.test(seq) || !name || !/^[A-Z0-9]$/.test(routeType) || !/^[A-Z]{2}$/.test(f[11]))
        throw Error('Registro CIFP inválido em '+filename+'.');
      const key=JSON.stringify([row[1],name,routeType,transition]);
      if(!grouped.has(key))grouped.set(key,{kind:kinds[row[1]],name,routeType,transition,airport:code,cycle,legs:[]});
      const waypointDescription=rawFields[8].padEnd(4);
      grouped.get(key).legs.push({seq:+seq,fix,region,section,subsection,waypointDescription,turn:f[9],rnp:f[10],path:f[11],
        recommendedNavaid:f[13],theta:f[18],rho:f[19],course:f[20],distance:f[21],altDesc:f[22],alt1:f[23],alt2:f[24],
        altitude:f.slice(22,25).filter(Boolean).join(' '),transitionAltitude:f[25],speedDesc:f[26],speedLimit:f[27],
        speed:f.slice(26,28).filter(Boolean).join(' '),verticalAngle:f[28]||'',arcRadius:f[17],centerFix:f[30]||'',
        role:row[1]==='APPCH'?approachRoles[waypointDescription[3]]||'':'',flyOver:waypointDescription[1]==='Y',lat:null,lon:null,missed:false});
    }
    if(!grouped.size)throw Error('O arquivo não contém procedimentos SID, STAR ou APPCH.');
    for(const record of grouped.values()) {
      record.legs.sort((a,b)=>a.seq-b.seq);
      if(new Set(record.legs.map(leg=>leg.seq)).size!==record.legs.length)throw Error('Sequência CIFP ambígua em '+record.name+'.');
      let missed=record.kind==='IAC' && record.routeType==='Z';
      for(const leg of record.legs) {
        if(leg.section==='P' && leg.subsection==='G' && [code.slice(0,2),'SB'].includes(leg.region) && runways.has(leg.fix))Object.assign(leg,runways.get(leg.fix));
        if(record.kind==='IAC') {
          // 5.17 position 3 flags the first missed leg; position 4 M is the MAP itself.
          missed ||= leg.waypointDescription[2]==='M';
          leg.missed=missed;
          missed ||= leg.waypointDescription[3]==='M';
        }
      }
    }
    return {byAirport:{[code]:[...grouped.values()]},source:'CIFP pessoal',cycle,effective:null,nextEffective:null,count:grouped.size};
  }

  // Every named route in a structured package is already one complete runway/transition variant.
  function structured(root) {
    if(root?.format!=='br-procedures-v1' || !root.byAirport || typeof root.byAirport!=='object' || Array.isArray(root.byAirport))
      throw Error('Formato de procedimentos inválido.');
    if(typeof root.source!=='string'||!root.source.trim())throw Error('O JSON de procedimentos precisa identificar a fonte.');
    const pack={source:root.source.trim().slice(0,240),cycle:validCycle(root.cycle),byAirport:{},count:0};
    for(const field of ['effective','nextEffective']){
      if(root[field]==null||root[field]==='')continue;
      const date=cleaned(root[field]),stamp=Date.parse(date+'T00:00:00Z');
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,10)!==date)
        throw Error('Data de efetividade inválida no JSON de procedimentos.');
      pack[field]=date;
    }
    if(pack.effective && pack.nextEffective && pack.nextEffective<=pack.effective)throw Error('Validade invertida no JSON de procedimentos.');
    for(const [id,records] of Object.entries(root.byAirport)) {
      const code=aerodrome(id.toUpperCase()), used=new Set();
      if(!Array.isArray(records))throw Error('Lista de procedimentos inválida em '+code+'.');
      pack.byAirport[code]=[];
      for(const row of records) {
        const kind=cleaned(row?.kind).toUpperCase(),name=cleaned(row?.name),runway=runwayId(row?.runway),transition=cleaned(row?.transition);
        if(!['SID','STAR','IAC'].includes(kind)||!name || (runway && runway!=='ALL' && !runId.test(runway)) ||
            !Array.isArray(row.legs) || !row.legs.length)throw Error('Procedimento ou pista inválida em '+code+'.');
        const key=JSON.stringify([kind,name,runway,transition]);
        if(used.has(key))throw Error('Variante duplicada em '+name+'.');
        used.add(key);
        let previous=-1,missed=false;
        const legs=row.legs.map((input,index)=>{
          const seq=input?.seq ?? index+1, path=cleaned(input?.path).toUpperCase(), fix=cleaned(input?.fix).toUpperCase();
          if(!Number.isSafeInteger(seq)||seq<=previous || !/^[A-Z]{2}$/.test(path))throw Error('Sequência ou tipo de perna inválido em '+name+'.');
          if((input.lat!=null || input.lon!=null) && !coordinate(input.lat,input.lon))throw Error('Coordenadas inválidas em '+name+', perna '+seq+'.');
          if(input.missed!=null && typeof input.missed!=='boolean')throw Error('Indicador de aproximação perdida inválido em '+name+'.');
          previous=seq;missed ||= kind==='IAC' && input.missed===true;
          const leg={seq,path,fix,lat:input.lat??null,lon:input.lon??null,missed,flyOver:input.flyOver===true};
          for(const key of ['role','altitude','speed','course','distance','altDesc','alt1','alt2','speedDesc','speedLimit','turn','waypointDescription','rnp','verticalAngle','arcRadius','centerFix'])
            leg[key]=cleaned(input[key]);
          return leg;
        });
        pack.byAirport[code].push({airport:code,kind,name,runway,transition,routeType:'COMPLETE',cycle:pack.cycle,legs});
        pack.count++;
      }
    }
    if(!pack.count)throw Error('O JSON não contém procedimentos.');
    return pack;
  }

  function referenceFile(filename,text) {
    const isFix=filename.toLowerCase()==='earth_fix.dat', lines=text.trim().split(/\r?\n/);
    const version=lines[1]?.match(/^(\d{4})\s+Version\b/i)?.[1],cycle=lines[1]?.match(/\b(?:data\s+cycle|AIRAC)\s+(\d{4})\b/i)?.[1];
    if(!/^[AI]$/.test(lines[0]?.trim()) || !(isFix?['1100','1101','1200']:['1100','1101','1102','1150','1200']).includes(version) ||
       !validCycle(cycle) || lines.at(-1)?.trim()!=='99')throw Error('Confira a versão, o AIRAC e o fim do arquivo '+filename+'.');
    const points=[],decimal=/^[+-]?\d+(?:\.\d+)?$/;
    for(let i=2;i<lines.length-1;i++){
      const f=lines[i].trim().split(/\s+/);
      const code=isFix ? 0 : +f[0];
      if(!isFix && ![2,3,4,5,13].includes(code))continue;
      const [id,scope,region]=isFix ? f.slice(2,5) : f.slice(7,10);
      const [x,y]=isFix ? f.slice(0,2) : f.slice(1,3);
      const lat=Number(x),lon=Number(y);
      if(!id || !/^[A-Z0-9]{2}$/.test(region||'') || !/^[A-Z0-9]{3,4}$/.test(scope||'') ||
           !decimal.test(x) || !decimal.test(y) || !coordinate(lat,lon))continue;
      // Retain South American regions and border fixes published by adjacent regions.
      if(!region.startsWith('S') && !(lat>=-60 && lat<=15 && lon>=-93 && lon<=-25))continue;
      const type=isFix ? (scope==='ENRT'?'EA':'PC') : code===2 ? (scope==='ENRT'?'DB':'PN') : code===3 || code===13 ? 'D' : 'PI';
      points.push([id,region,type,scope,lat,lon]);
    }
    if(!points.length)throw Error('Nenhum ponto sul-americano válido em '+filename+'.');
    return {source:filename,cycle,points,count:points.length};
  }

  const families={
    SID:[['1','2','3'],['4','5','6'],['F','M','S'],['T','','V']],
    STAR:[['1','2','3'],['4','5','6'],['7','8','9'],['F','M','S']]
  };
  function variants(coded,kind,requestedRunway='') {
    const runway=runwayId(requestedRunway), result=[], groups=new Map();
    for(const record of coded){
      if(record.kind!==kind||!record.legs?.length)continue;
      const key=JSON.stringify([record.airport||'',record.name,record.sourceKey||record.source||'',record.cycle||'']);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(record);
    }
    function add(parts,rwy,transition) {
      const records=parts.filter(Boolean), record=records[0];
      if(!record||!matchesRunway(rwy,runway))return;
      const legs=[];
      for(const part of records) {
        const first=part.legs[0],last=legs.at(-1);
        // An IF shared by adjacent segments is a join, not a second flight leg.
        const same=last && first.path==='IF' && first.fix && last.fix===first.fix && last.region===first.region && last.section===first.section && last.subsection===first.subsection &&
          last.missed===first.missed && last.lat===first.lat && last.lon===first.lon;
        // Preserve any restriction coded only on the IF at a segment join.
        if(same && (!first.altitude || first.altitude===last.altitude) && (!first.speed || first.speed===last.speed))legs.push(...part.legs.slice(1));
        else {
          if(last && first.path==='IF' && !same && !first.missed)
            legs.push({seq:null,fix:'',path:'DISCO',lat:null,lon:null,discontinuity:true,missed:false});
          legs.push(...part.legs);
        }
      }
      const name=record.name, source=record.source, cycle=record.cycle||'', effectiveDate=record.effectiveDate||'';
      const id=JSON.stringify([kind,name,rwy,transition,record.sourceKey||source,cycle,records.map(v=>[v.routeType,v.transition])]);
      result.push({id,airport:record.airport,kind,name,source,cycle,effectiveDate,runway:rwy,transition,legs,
        label:[name,rwy && rwy!=='ALL'?'RWY '+rwy:'',transition].filter(Boolean).join(' · ')});
    }
    for(const rows of groups.values()) {
      for(const row of rows.filter(r=>r.routeType==='COMPLETE'))add([row],row.runway,row.transition);
      if(kind==='IAC'){
        const common=rows.filter(r=>/^[BDFGIJLMNPQRSTUVWXY]$/.test(r.routeType));
        const transitions=rows.filter(r=>r.routeType==='A'), missed=rows.filter(r=>r.routeType==='Z');
        for(const main of common){
          const nameRunway=/^[A-Z]+0?([0-3]\d[LRCT]?)(?:[-A-Z0-9]*)$/.exec(main.name)?.[1] || '';
          const missedVariants=missed.length?missed:[null];
          for(const trans of [null,...transitions])for(const end of missedVariants)
            add([trans,main,end],nameRunway,[trans?.transition,end?.transition?'MA '+end.transition:''].filter(Boolean).join(' / '));
        }
        continue;
      }
      for(const types of families[kind]||[]) {
        const pieces=types.map(t=>rows.filter(r=>r.routeType===t));
        if(!pieces.some(p=>p.length))continue;
        for(const a of pieces[0].length?pieces[0]:[null])for(const b of pieces[1].length?pieces[1]:[null])for(const c of pieces[2].length?pieces[2]:[null]) {
          const rw=kind==='SID'?a:c,enroute=kind==='SID'?c:a;
          const specific=runwayId(rw?.transition),common=runwayId(b?.transition);
          if(specific && common && !matchesRunway(common,specific) && !matchesRunway(specific,common))continue;
          const rwy=specific && specific!=='ALL'?specific:common || specific;
          add([a,b,c],rwy,enroute?.transition||'');
        }
      }
    }
    return result;
  }
  return Object.freeze({read,structured,referenceFile,validCycle,variants});
})();
