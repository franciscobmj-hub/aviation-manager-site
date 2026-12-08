window.BrPanel = (() => {
  'use strict';
  const nav=window.BrNav;
  const el=id=>document.getElementById('br-'+id);
  const labels={RWY:'Pistas',SID:'Saídas · SID',STAR:'Chegadas · STAR',IAC:'Aproximações · IAC'};
  const fmt=new Intl.NumberFormat('pt-BR');
  let current=nav.airport('SBBR'), category='RWY', showOfficial=false;
  function node(tag,text,cls) {
    const n=document.createElement(tag);
    if(text!=null)n.textContent=text;
    if(cls)n.className=cls;
    return n;
  }
  function action(text,fn,cls='br-action') {
    const b=node('button',text,cls);b.type='button';b.onclick=fn;return b;
  }
  function link(text,url) {
    const a=node('a',text,'br-link');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  function date(value) {
    const parts=String(value||'').slice(0,10).split('-');
    return parts.length===3?parts.reverse().join('/'):null;
  }
  const message=text=>{el('message').textContent=text;};
  function results() {
    const query=el('search').value,found=nav.search(query,32);
    const container=el('results');
    container.replaceChildren();
    for(const a of found){
      const b=action('',()=>{current=a;category='RWY';showOfficial=false;message('');render();},'br-result');
      if(a.id===current?.id)b.setAttribute('aria-current','true');
      b.append(node('strong',a.icao||a.localCode||a.id),node('span',a.name),node('small',[a.city,a.uf].filter(Boolean).join(' / ')));
      container.append(b);
    }
    if(!found.length)container.append(node('p','Nenhum aeródromo encontrado.','br-muted'));
  }
  function stage(name,args,description) {
    try {
      window.FlightSuite.control(name,args);
      message(description+' Confira a alteração em Flight Plan e selecione Execute MOD.');
      render();
    } catch(e) {message(e.message);}
  }
  function runwayDetail() {
    const dest=el('detail'), state=window.FlightSuite.state(), route=state.mod?.route||state.route;
    const selected=state.mod?.airportRunways||state.airportRunways||{};
    if(!current.runways.length)dest.append(node('p','Sem pista cadastrada nesta edição. Consulte o registro do aeródromo no AISWEB.','br-muted'));
    for(const r of current.runways){
      const row=node('article',null,'br-runway'), ends=[r.low,r.high].filter(e=>e?.ident);
      row.append(node('h3','RWY '+ends.map(e=>e.ident).join(' / ')));
      const dimensions=[r.lengthM!=null?fmt.format(r.lengthM)+' m':null,r.widthM!=null?fmt.format(r.widthM)+' m':null];
      const surface={ASP:'Asfalto',ASPH:'Asfalto',CON:'Concreto',GRS:'Grama',GRVL:'Cascalho'}[r.surface]||r.surface;
      row.append(node('p',[dimensions.every(Boolean)?dimensions.join(' × '):dimensions[0]?'Comprimento '+dimensions[0]:dimensions[1]?'Largura '+dimensions[1]:null,surface].filter(Boolean).join(' · ')||'Dimensões sem registro.'));
      for(const end of ends) {
        const info=[];
        if(Number.isFinite(end.headingTrue))info.push(fmt.format(end.headingTrue)+'° verdadeiro');
        if(Number.isFinite(end.displacedThresholdM)&&end.displacedThresholdM>0)info.push('cabeceira deslocada '+fmt.format(end.displacedThresholdM)+' m');
        if(info.length)row.append(node('p',end.ident+' · '+info.join(' · '),'br-muted br-meta'));
      }
      for(const [role,code] of [['origin',route[0]],['destination',route.at(-1)]]) {
        if(nav.airport(code)!==current)continue;
        const buttons=node('div',null,'br-actions');
        for(const end of ends){
          const used=selected[role]?.airport===code&&selected[role]?.id===end.ident;
          const b=action((used?'✓ ':'')+(role==='origin'?'Saída ':'Chegada ')+end.ident,()=>stage('airportRunway',{role,id:code,runway:end.ident},'Cabeceira '+end.ident+' em MOD.'));
          b.disabled=used;buttons.append(b);
        }
        row.append(buttons);
      }
      dest.append(row);
    }
    if(state.mod)dest.append(action('Revisar plano em MOD',()=>window.Studio.open('Flight Plan','SDU1')));
  }
  function coded(record) {
    const detail=node('details',null,'br-proc');
    detail.append(node('summary',record.name+' · '+(record.transition||'Trecho comum')+' · tipo '+record.routeType));
    const wrap=node('div',null,'br-detail-table'),table=node('table'),head=table.createTHead().insertRow();
    for(const name of ['Seq.','Perna','Fixo','Altitude¹','Velocidade¹'])head.append(node('th',name));
    const body=table.createTBody();
    for(const leg of record.legs){
      const row=body.insertRow();
      for(const value of [leg.seq,leg.path,leg.fix,leg.altitude,leg.speed])row.append(node('td',value||'—'));
    }
    wrap.append(table);detail.append(wrap,node('p','¹ Campos de restrição conforme a codificação do arquivo. Sequência para leitura no simulador.','br-meta br-muted'));
    return detail;
  }
  function chartsDetail() {
    const dest=el('detail'), rows=nav.procedures(current.id).filter(r=>r.kind===category);
    if(rows.length){
      for (const r of rows){
        if(r.legs){dest.append(coded(r));continue;}
        const item=node('article',null,'br-proc');
        item.append(node('h3',r.name));
        const expired=r.nextEffective&&new Date().toISOString().slice(0,10)>=r.nextEffective;
        const info=[r.source,r.effectiveDate?'Efetiva em '+date(r.effectiveDate):'',expired?'Edição anterior':'',r.special?'Procedimento especial':''].filter(Boolean);
        item.append(node('p',info.join(' · '),'br-meta '+(expired?'br-unavailable':'br-muted')));
        const button=link(r.url===nav.officialUrl(current.id)?'Localizar no AISWEB ↗':'Abrir carta ↗',r.url);
        item.append(button);
        if(r.codingUrl)item.append(link('Tabela de codificação ↗',r.codingUrl));
        dest.append(item);
      }
    }else{
      dest.append(node('p','Consulte as cartas publicadas pelo DECEA para este aeródromo. Um índice importado permite selecionar os procedimentos por nome e tipo neste painel.'));
    }
    const url=nav.officialUrl(current.id), actions=node('div',null,'br-actions');
    actions.append(link('Cartas no AISWEB ↗',url));
    if(location.protocol!=='file:')actions.append(action(showOfficial?'Fechar consulta no painel':'Consultar AISWEB no painel',()=>{showOfficial=!showOfficial;renderDetail();}));
    dest.append(actions);
    if(showOfficial){
      const frame=node('iframe',null,'br-official');frame.title='Cartas no AISWEB · '+current.id;
      frame.src=url;frame.referrerPolicy='no-referrer';dest.append(frame);
    }
  }
  function renderDetail() {
    el('detail').replaceChildren();
    if(!current)return;
    if(category==='RWY')runwayDetail();else chartsDetail();
  }
  function render() {
    results();
    const heading=el('heading'),tabs=el('tabs');heading.replaceChildren();tabs.replaceChildren();
    if(!current){heading.append(node('p','Base de aeródromos indisponível. Recarregue o simulador.'));el('detail').replaceChildren();return;}
    const codes=[...new Set([current.icao,current.localCode,current.ciad,current.iata].filter(Boolean))];
    const ident=node('div',null,'br-ident'), title=node('div'), actions=node('div',null,'br-actions');
    title.append(node('strong',codes.join(' / ')||current.id,'br-code'),node('h2',current.name),node('p',[current.city,current.uf,Number.isFinite(current.elev_ft)?'Elevação '+fmt.format(current.elev_ft)+' ft':null].filter(Boolean).join(' · '),'br-muted'));
    if(current.status && /interdit|fechad|suspens/i.test(current.status))title.append(node('p',current.status,'br-unavailable'));
    if(Number.isFinite(current.lat)&&Number.isFinite(current.lon)){
      actions.append(action('Direct-To',()=>{
        const state=window.FlightSuite.state(),route=state.mod?.route||state.route,id=current.id;
        stage('direct',{id,anchor:route.includes(id)?id:'DEST'},'Direct-To '+id+' em MOD.');
      },'br-action primary'));
    }
    actions.append(link('AISWEB ↗',nav.officialUrl(current.id)));
    ident.append(title,actions);heading.append(ident);
    for(const [key,label] of Object.entries(labels)){
      const b=action(label,()=>{category=key;showOfficial=category!=='RWY'&&!nav.procedures(current.id).some(r=>r.kind===category)&&location.protocol!=='file:';message('');render();},'br-tab');
      b.setAttribute('aria-pressed',String(category===key));tabs.append(b);
    }
    renderDetail();
  }
  function show(id,requested) {
    if(id)current=nav.airport(id)||current;
    if(labels[requested])category=requested;
    showOfficial=Boolean(requested && category!=='RWY'&&current&&!nav.procedures(current.id).some(r=>r.kind===category)&&location.protocol!=='file:');render();
  }
  const counts=nav.data.counts;
  if(counts)el('coverage').textContent=fmt.format(counts.airports)+' aeródromos · '+fmt.format(counts.runways)+' pistas cadastradas';
  el('source').textContent='Pistas e aeródromos · ANAC e OurAirports · '+(date(nav.data.generatedAt)||'data indisponível');
  el('search').oninput=results;
  el('shortcut').onclick=()=>nav.open(current?.id,'RWY');
  el('files').addEventListener('change',async event=>{
    const files=Array.from(event.target.files);event.target.value='';if(!files.length)return;
    const details=[];
    for(const file of files){
      try{
        message('Lendo '+file.name+'…');
        if(file.size>32*1024*1024)throw Error('O tamanho máximo por arquivo é 32 MB.');
        const cifp=/\.dat$/i.test(file.name);
        const pack=cifp?window.BrCifp.read(file.name,await file.text()):await window.BrChartImport.read(file);
        const codes=Object.keys(pack.byAirport);
        if(!codes.length)throw Error('Nenhum procedimento brasileiro encontrado.');
        // A complete checklist replaces the previous national edition. A partial export is isolated by aerodrome.
        const key=cifp?'cifp:'+codes[0]:'checklist';
        let persisted=true;
        if(!cifp&&!/\.pdf$/i.test(file.name)){
          for(const code of codes){
            const ok=await nav.save('charts:'+code,'charts',{...pack,byAirport:{[code]:pack.byAirport[code]}});
            persisted=ok&&persisted;
          }
        }else persisted=await nav.save(key,cifp?'cifp':'charts',pack);
        details.push(file.name+' · '+fmt.format(pack.count)+(cifp?' sequências':' cartas')+(persisted?'':' · disponível apenas nesta sessão'));
        if(codes.length===1&&nav.airport(codes[0]))current=nav.airport(codes[0]);
        const first=pack.byAirport[nav.indicator(current)||current?.id]?.[0];
        if(first&&labels[first.kind])category=first.kind;
      }catch(e){details.push(file.name+' · '+e.message);}
    }
    showOfficial=false;render();message(details.join(' | '));
  });
  el('api-form').addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget,selected=current;
    const icao=nav.indicator(selected);
    if(!icao){message('Selecione um aeródromo com indicador no AISWEB.');return;}
    const apiKey=form.elements.apiKey.value,apiPass=form.elements.apiPass.value,button=form.querySelector('button');
    form.reset();button.disabled=true;
    try {
      message('Consultando '+icao+' no DECEA…');
      const pack=await window.BrChartImport.fetchAirport(icao,{apiKey,apiPass});
      if(!pack.byAirport[icao])pack.byAirport[icao]=[];
      const ok=await nav.save('charts:'+icao,'charts',pack);
      if(current===selected){category=pack.byAirport[icao][0]?.kind||'IAC';render();}
      message(icao+' · '+fmt.format(pack.count)+' cartas disponíveis'+(ok?' neste dispositivo.':' nesta sessão.'));
    } catch(e){message(e.message);}finally{button.disabled=false;}
  });
  nav.ready.then(()=>{if(!document.getElementById('brasil-view').hidden)render();});
  return {show};
})();
