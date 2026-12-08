/* X-Plane AWY 1100/1101. Airways retain the direction, region and fix type of each edge. */
window.BrAirways = (() => {
  'use strict';
  const ident = /^[A-Z0-9]{1,5}$/;
  const region = /^[A-Z0-9]{2}$/;
  const kind = value => ['2','3','11'].includes(value);
  function parse(text, {cycle} = {}) {
    const lines = text.trim().split(/\r?\n/);
    const header = lines[1] || '';
    const declared = header.match(/data cycle\s+(\d{4})/i)?.[1];
    if (!/^[IA]$/.test(lines[0]?.trim()) || lines.at(-1)?.trim()!=='99' || !/^110[01]\s+Version/i.test(header) ||
        !window.BrCifp?.validCycle(declared) || cycle && cycle !== declared)
      throw Error('Verifique a versão e o ciclo de earth_awy.dat.');
    const segments = [];
    for (const line of lines.slice(2)) {
      const fields = line.trim().split(/\s+/);
      if (fields.length !== 11) continue;
      const [from,fromRegion,fromType,to,toRegion,toType,direction,level,base,top,names] = fields;
      if (!/^S[A-Z]$/.test(fromRegion) && !/^S[A-Z]$/.test(toRegion)) continue;
      if (![from,to].every(id=>ident.test(id)) || ![fromRegion,toRegion].every(id=>region.test(id)) ||
          ![fromType,toType].every(kind) || !['N','F','B'].includes(direction) ||
          !['1','2'].includes(level) || ![base,top].every(n=>/^\d{1,3}$/.test(n)&&Number(n)<=600) || +top<+base) continue;
      for (const name of names.split('-').filter(name=>/^[A-Z0-9]{1,12}$/.test(name)))
        segments.push({name,from,fromRegion,fromType:+fromType,to,toRegion,toType:+toType,direction,level:+level,base:+base,top:+top});
    }
    if (!segments.length) throw Error('Nenhum segmento sul-americano em earth_awy.dat.');
    return {cycle:declared,segments};
  }
  let dataset, byAirway = new Map(), byFix = new Map();
  function index() {
    const source = window.BrNav?.airways?.();
    if (source === dataset) return;
    dataset=source; byAirway=new Map(); byFix=new Map();
    for (const segment of source?.segments || []) {
      if (!byAirway.has(segment.name)) byAirway.set(segment.name,[]);
      byAirway.get(segment.name).push(segment);
      for (const id of [segment.from,segment.to]) {
        if (!byFix.has(id)) byFix.set(id,new Set());
        byFix.get(id).add(segment.name);
      }
    }
  }
  function names(entry) {index();return [...(byFix.get(entry)||[])].sort();}
  const nodeKey=(id,region,type)=>[id,region,type].join('/');
  function network(name,entry) {
    index();
    const nodes=new Map(),edges=new Map();
    function node(id,region,type) {
      const key=nodeKey(id,region,type);
      if (!nodes.has(key)) nodes.set(key,{id,region,type,key});
      return key;
    }
    function edge(a,b) {if(!edges.has(a))edges.set(a,new Set());edges.get(a).add(b);}
    for(const s of byAirway.get(name)||[]) {
      const a=node(s.from,s.fromRegion,s.fromType),b=node(s.to,s.toRegion,s.toType);
      if(s.direction!=='B')edge(a,b);
      if(s.direction!=='F')edge(b,a);
    }
    const starts=[...nodes.values()].filter(n=>n.id===entry);
    if(starts.length!==1)return {paths:new Map(),nodes};
    const start=starts[0].key, parents=new Map([[start,null]]),queue=[start];
    for(let i=0;i<queue.length;i++)for(const key of edges.get(queue[i])||[]){
      if(!parents.has(key)){parents.set(key,queue[i]);queue.push(key);}
    }
    const paths=new Map();
    for(const key of queue.slice(1)) {
      const id=nodes.get(key).id;
      paths.set(id,paths.has(id)?null:key);
    }
    return {paths,parents,nodes,edges};
  }
  function exits(name,entry){return [...network(name,entry).paths].filter(([,k])=>k).map(([id])=>id).sort();}
  function segment(name,entry,exit) {
    const {paths,parents,nodes,edges}=network(name,entry),end=paths.get(exit);
    if(!end)throw Error('A saída não é alcançável no sentido selecionado.');
    const route=[];
    for(let at=end;at;at=parents.get(at))route.unshift(nodes.get(at));
    // A branch that rejoins can give the same exit more than one valid sequence.
    // Recheck reachability without each selected edge before offering that sequence.
    for(let i=1;i<route.length;i++){
      const blockedFrom=route[i-1].key,blockedTo=route[i].key;
      const queue=[route[0].key],seen=new Set(queue);
      for(let j=0;j<queue.length;j++)for(const next of edges.get(queue[j])||[]){
        if(queue[j]===blockedFrom&&next===blockedTo||seen.has(next))continue;
        if(next===end)throw Error('Há mais de um trajeto nessa aerovia. Escolha uma saída antes da bifurcação.');
        seen.add(next);queue.push(next);
      }
    }
    return route.map(n=>{
      const fix=window.BrNav.fix(n.id,n.region,n.type,dataset.cycle);
      if(!fix)throw Error(n.id+' · faltam coordenadas inequívocas do ciclo '+dataset.cycle+'. Importe earth_fix.dat e earth_nav.dat.');
      return fix;
    });
  }
  return {parse,names,exits,segment,cycle:()=>{index();return dataset?.cycle;}};
})();
