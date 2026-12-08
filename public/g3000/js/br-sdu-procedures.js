/* National navigation database pages in the native G3000 SDU window. */
window.BrSduProcedures = (() => {
  'use strict';
  const nav = () => window.BrNav;
  const suite = () => window.FlightSuite;
  const types = {SID:'Departure', STAR:'Arrival', IAC:'Approach'};
  const exampleTable = {name:'SBBR · SID · 20 MAR 2025',url:'https://aisweb.decea.mil.br/download/?t=BR00V&tabela=8557ec7f-015a-49f3-8f1c6acd50174c42'};
  const labels = {SID:'Saída', STAR:'Chegada', IAC:'Aproximação', RWY:'Cabeceiras'};
  const peers = new WeakMap();
  const text = (tag, value, cls) => {
    const el = document.createElement(tag);
    if (value != null) el.textContent = value;
    if (cls) el.className = cls;
    return el;
  };
  function key(label, action, subtitle, cls) {
    const button = text('button', label, cls);
    button.type = 'button';
    if (subtitle) button.append(text('small', subtitle));
    button.onclick = action;
    return button;
  }
  function field(parent, label, control) {
    const row = text('label', label, 'bs-field');
    control.setAttribute('aria-label', label);
    row.append(control);
    parent.append(row);
    return control;
  }
  function select(parent, label, options, value, change) {
    const control = field(parent, label, text('select'));
    for (const [id, name] of options) control.add(new Option(name, id));
    control.value = value || '';
    control.onchange = () => change(control.value);
    return control;
  }
  function plan(s) {
    const flight=suite().state();
    const primary=s.slot!=null ? window.NativeSDU.standbyPlan(s.slot) : flight.mod||{...flight,proc:flight.procedures};
    return (s.alternate ? structuredClone(primary?.alternate) : primary) || {route:[],proc:{}};
  }
  function writeRecord(s,p) {
    if(s.alternate)globalThis.FlightPlanOptions.writeAlternate(s.slot,p);
    else if(!window.NativeSDU.writeStandby(s.slot,p))throw Error('Não foi possível atualizar o plano standby.');
  }
  const endpoint = (p, kind) => kind === 'SID' ? p.route[0] : p.route.at(-1);
  const defaultAirport = (p, kind) => endpoint(p,kind) || '';
  const mode = s => s.slot != null ? 'STBY '+(s.slot+1) : suite().state().mod ? 'MOD' : 'ACT';
  function open(hooks, options = {}) {
    hooks.figure?.('5-154',{routeSeat:!/^SDU[12]$/.test(hooks.display || ''),sub:{brPlanning:options}});
  }
  function initial(id, options) {
    const kind = options.kind || ({'5-145':'SID','5-150':'IAC','5-152':'IAC'}[id]) || 'SID';
    const s = {slot:Number.isInteger(options.standbySlot) ? options.standbySlot : null, kind,
      view:options.view || (options.kind || ['5-145','5-150','5-152'].includes(id) ? 'catalog' : 'hub'),
      alternate:!!options.alternate, contextAirport:options.view==='hub' ? options.airport : '', importedAirports:[], airport:'', runway:'', name:'', variant:'', message:'', search:'', cycle:'', busy:false};
    s.airport = options.airport || defaultAirport(plan(s),s.kind);
    s.runway = preferredRunway(s);
    return s;
  }
  function preferredRunway(s) {
    const end = plan(s).airportRunways?.[s.kind === 'SID' ? 'origin' : 'destination'];
    return end?.airport === s.airport ? end.id : '';
  }
  function runwayEnds(airport) {
    return (nav().airport(airport)?.runways || []).flatMap(r => [r.low,r.high]
      .filter(end => end?.ident).map(end => ({...end,lengthM:r.lengthM,widthM:r.widthM,surface:r.surface})));
  }
  function clearProc(s) { s.name=''; s.variant=''; }
  function mount(host, id, hooks = {}) {
    const frame = hooks.pageState || {};
    const s = frame.brProcedures ||= initial(id,hooks.sub?.brPlanning || {});
    if (!peers.has(s)) peers.set(s,new Set());
    return window.NativeSDU.mountWindow(host,{...hooks,id,title:'Procedimentos',ownsTitle:true},inner => {
      const root = text('section',null,'bs-screen');
      root.setAttribute('aria-label','Procedimentos do Brasil');
      inner.append(root);
      let alive = true;
      const renderAll = () => peers.get(s)?.forEach(draw => draw());
      function change(view) {s.view=view; s.message=''; renderAll();}
      function goBack() {
        switch (s.view) {
          case 'discard': change(s.beforeDiscard || 'hub'); break;
          case 'airport': change(s.fromAirport || 'catalog'); break;
          case 'document': change(s.fromDocument || 'catalog'); break;
          case 'sources': change(s.fromSources || 'hub'); break;
          case 'catalog': change('hub'); break;
          default: hooks.back?.();
        }
      }
      function category(kind, airport) {
        s.kind=kind; s.airport=airport || defaultAirport(plan(s),kind);
        s.runway=preferredRunway(s); clearProc(s); change('catalog');
      }
      function chooseAirport() {s.fromAirport=s.view; s.search=''; change('airport');}
      function sources() {s.fromSources=s.view; change('sources');}
      function guard(operation) {
        try {operation();} catch (error) {s.message=error.message;}
        renderAll();
      }
      function planPage() {
        if (s.slot != null) {hooks.back?.();return;}
        const id=suite().state().mod?'5-80':'5-98';
        if(hooks.returnToFigure)hooks.returnToFigure(id,{routeSeat:false});
        else hooks.figure?.(id,{routeSeat:false});
      }
      function airportKey(parent) {
        const airport=nav().airport(s.airport);
        parent.append(key(s.airport || 'Selecionar aeródromo',chooseAirport,airport?.name || 'Buscar aeródromo','bs-airport'));
      }
      function missedAction(parent) {
        if(s.slot!=null || s.alternate)return;
        const flight=suite().state(),approach=flight.procedures?.Approach;
        if(flight.mod || !approach?.coded || !approach.missedLegs?.length)return;
        if(approach.missedPrepared) {
          parent.append(text('p','Aproximação perdida preparada. No MAP, selecione a próxima perna com posição no Flight Plan e toque em Activate Leg.','bs-note'));return;
        }
        parent.append(key('Preparar aproximação perdida',()=>guard(()=>{
          suite().control('prepareMissedApproach',{});
          s.message='Aproximação perdida em MOD. Revise as pernas antes de EXEC.';
        }),approach.name,'bs-secondary'));
      }
      function hub(parent) {
        const p=plan(s);
        for (const kind of Object.keys(types)) {
          const airport=s.contextAirport || defaultAirport(p,kind), loaded=p.proc?.[types[kind]];
          const record=loaded?.airport===airport ? loaded : null;
          parent.append(key(labels[kind]+' · '+kind,()=>category(kind,airport),[airport,record?.name,record?.transition].filter(Boolean).join(' · ') || 'Selecionar aeródromo','bs-choice'));
        }
        if(!s.alternate && s.slot==null && p.proc?.Approach && (!s.contextAirport || s.contextAirport===p.proc.Approach.airport)) {
          const ap=p.proc.Approach,first=suite().lookupWaypoint(ap.fixes[0]);
          if(first && !first.discontinuity)parent.append(key('Ativar aproximação',()=>guard(()=>{suite().control('activateApproach');s.message='Aproximação em MOD.';}),ap.name));
          if(!ap.coded)parent.append(key('Vetores para a final',()=>guard(()=>{suite().control('vectors');s.message='Vetores em MOD.';}),ap.name));
          missedAction(parent);
        }
        parent.append(key('Cabeceiras',()=>category('RWY',s.contextAirport || p.route[0]),s.contextAirport || [p.route[0],p.route.at(-1)].filter(Boolean).join(' / '),'bs-choice'),key('Fontes de navegação',sources,null,'bs-secondary'));
      }
      function exercise(parent) {
        if (s.slot!=null || s.alternate || !suite().exerciseRunways(s.airport).length)return;
        parent.append(key('Procedimentos de exercício',()=>hooks.figure?.('5-154',{routeSeat:false,sub:{trainingProcedures:true,airport:s.airport}}),s.airport,'bs-secondary'));
      }
      function airportPicker(parent) {
        const input=field(parent,'Buscar por código, nome ou cidade',text('input'));
        input.type='search'; input.autocomplete='off'; input.value=s.search;
        const list=text('div',null,'bs-list');parent.append(list);
        function results() {
          list.replaceChildren();
          for (const apt of nav().search(input.value,30)) list.append(key(apt.id,()=>{
            s.airport=apt.id; s.runway=preferredRunway(s); clearProc(s); change(s.fromAirport || 'catalog');
          },[apt.name,apt.city,apt.uf].filter(Boolean).join(' · '),'bs-choice'));
          if (!list.children.length) list.append(text('p','Nenhum aeródromo encontrado.'));
        }
        input.oninput=()=>{s.search=input.value;results();};
        input.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click();};
        results();
      }
      function stageRunway(role, ident) {
        guard(()=>{
          if (!s.alternate && s.slot == null) suite().control('airportRunway',{role,id:s.airport,runway:ident});
          else {
            const p=plan(s), linked=role==='origin' ? [p.proc?.Departure] : [p.proc?.Arrival,p.proc?.Approach];
            if (linked.some(proc=>proc?.runway && proc.runway!==ident)) throw Error('Remova o procedimento da outra cabeceira antes de trocar a pista.');
            p.airportRunways ||= {}; p.airportRunways[role]={airport:s.airport,id:ident};
            writeRecord(s,p);
          }
          s.message='RWY '+ident+' em '+mode(s)+'.';
        });
      }
      function runways(parent) {
        const p=plan(s), ends=runwayEnds(s.airport);
        if(!ends.length)parent.append(text('p','Sem cabeceira cadastrada para este aeródromo.'));
        for(const end of ends) {
          const row=text('section',null,'bs-item'), dims=[end.lengthM,end.widthM].every(Number.isFinite)?end.lengthM+' × '+end.widthM+' m':'';
          row.append(text('b','RWY '+end.ident),text('small',[dims,end.surface,Number.isFinite(end.headingTrue)?end.headingTrue+'°T':''].filter(Boolean).join(' · ')));
          for(const [role,airport,title] of [['origin',p.route[0],'saída'],['destination',p.route.at(-1),'chegada']]) {
            if(airport!==s.airport)continue;
            const chosen=p.airportRunways?.[role]?.airport===airport && p.airportRunways[role].id===end.ident;
            const set=key((chosen?'✓ ':'Selecionar ')+title,()=>stageRunway(role,end.ident));set.disabled=chosen;row.append(set);
          }
          parent.append(row);
        }
      }
      function writeProcedure(variant) {
        const type=types[s.kind];
        const concrete=variant?.runway && /^\d{2}[LRCT]?$/.test(variant.runway) ? variant.runway : s.runway;
        const payload=variant && {...variant,airport:s.airport,type,runway:concrete};
        if(s.slot != null || s.alternate) {
          const updated=suite().editCodedStandby(plan(s),type,payload);
          writeRecord(s,updated);
        } else if(payload) suite().control('loadCodedProcedure',payload);
        else suite().control('removeProcedure',{type});
        s.message=(variant?variant.name+' carregado':'Procedimento removido')+' em '+mode(s)+'.';
      }
      function legs(parent,title,items) {
        if(!items.length)return;
        parent.append(text('h4',title));
        const seq=text('ol',null,'bs-legs');
        for(const leg of items) {
          const row=text('li'), manual=Boolean(leg.discontinuity) || !leg.fix || !['IF','TF','DF'].includes(leg.path) || ![leg.lat,leg.lon].every(Number.isFinite);
          row.append(text('strong',leg.fix || leg.path || 'MANSEQ'),text('span',[leg.path,manual?'Descontinuidade':''].filter(Boolean).join(' · '),manual?'bs-caution':''));
          const alt=leg.altitude || [leg.altDesc,leg.alt1,leg.alt2].filter(Boolean).join(' ');
          const speed=leg.speed || [leg.speedDesc,leg.speedLimit].filter(Boolean).join(' ');
          const constraints=[alt && 'ALT '+alt,speed && 'SPD '+speed].filter(Boolean);
          if (constraints.length)row.append(text('small',constraints.join(' · ')));
          seq.append(row);
        }
        parent.append(seq);
      }
      function documentView(record, src) {
        s.fromDocument=s.view; s.chart={name:record.name,source:record.source,date:record.effectiveDate,url:src};change('document');
      }
      function chartRows(parent,charts) {
        if(!charts.length)return;
        const list=text('details',null,'bs-charts');
        list.append(text('summary','Cartas para consulta ('+charts.length+')'));
        for(const record of charts) {
          const row=text('div',null,'bs-item');row.append(text('b',record.name),text('small',[record.source,record.effectiveDate,record.nextEffective && record.nextEffective<=new Date().toISOString().slice(0,10) && 'Edição anterior'].filter(Boolean).join(' · ')));
          if(record.url)row.append(key('Consultar carta',()=>documentView(record,record.url)));
          if(record.codingUrl) {
            row.append(key('Consultar tabela',()=>documentView(record,record.codingUrl)));
            row.append(key('Importar tabela na SDU',()=>readOfficialTable(record.codingUrl,record.name)));
          }
          list.append(row);
        }
        parent.append(list);
      }
      function catalog(parent) {
        airportKey(parent);
        const tabs=text('div',null,'bs-tabs');
        for (const kind of ['RWY','SID','STAR','IAC']) {
          const btn=key(kind,()=>category(kind,s.airport));btn.setAttribute('aria-pressed',String(s.kind===kind));tabs.append(btn);
        }
        parent.append(tabs);
        if(s.kind==='RWY'){runways(parent);return;}
        const p=plan(s), codedKind=types[s.kind], record=p.proc?.[codedKind], records=nav().procedures(s.airport);
        const charts=records.filter(r=>r.kind===s.kind && !Array.isArray(r.legs));
        const ends=runwayEnds(s.airport).map(end=>end.ident);
        const rw=select(parent,'Cabeceira',[['','Todas'],...ends.map(end=>[end,'RWY '+end])],s.runway,value=>{s.runway=value;clearProc(s);s.message='';renderAll();});
        rw.disabled=!ends.length;
        const variants=window.BrCifp.variants(records,s.kind,s.runway);
        const names=[...new Set(variants.map(v=>v.name))];
        if(names.length) {
          select(parent,'Procedimento',[['','Selecionar '+s.kind],...names.map(name=>[name,name])],s.name,name=>{s.name=name;s.variant='';s.message='';renderAll();});
          const options=variants.filter(v=>v.name===s.name);
          let chosen=options.find(v=>v.id===s.variant);
          if(!chosen && options.length===1)chosen=options[0];
          if(options.length)select(parent,'Transição',[...(!chosen || options.length>1 ? [['','Selecionar transição']] : []),...options.map(v=>[v.id,v.label || [v.transition || 'Trecho comum',v.runway && 'RWY '+v.runway].filter(Boolean).join(' · ')])],chosen?.id,value=>{s.variant=value;s.message='';renderAll();});
          if(chosen) {
            parent.append(text('p',[chosen.source,chosen.cycle?'AIRAC '+chosen.cycle:'Ciclo não informado',chosen.effectiveDate].filter(Boolean).join(' · '),'bs-meta'));
            const missedIndex=chosen.legs.findIndex(leg=>leg.missed);
            const main=missedIndex<0?chosen.legs:chosen.legs.slice(0,missedIndex);
            const missed=chosen.missedLegs?.length?chosen.missedLegs:missedIndex<0?[]:chosen.legs.slice(missedIndex);
            legs(parent,'Sequência',main);legs(parent,'Aproximação perdida · consulta',missed);
            const matches=endpoint(p,s.kind)===s.airport;
            const load=key(s.slot==null?'Carregar em MOD':'Carregar no standby',()=>guard(()=>writeProcedure(chosen)),null,'bs-primary');
            const ambiguousRunway=/^\d{2}B$/.test(chosen.runway) && !s.runway;
            load.disabled=!matches || !main.length || ambiguousRunway || p.route.length<2; parent.append(load);
            if(ambiguousRunway)parent.append(text('p','Selecione a cabeceira esquerda ou direita.','bs-caution'));
            if(!matches)parent.append(text('p','Selecione '+s.airport+' como '+(s.kind==='SID'?'origem':'destino')+' no Flight Plan para carregar este procedimento.','bs-caution'));
          }
        }else parent.append(text('p','Sem sequência de pernas para '+s.kind+(s.runway?' na RWY '+s.runway:'')+'. Importe uma base codificada nas fontes de navegação.','bs-note'));
        if(record?.airport===s.airport) {
          if(record.coded) {
            const loaded=text('details',null,'bs-charts');loaded.append(text('summary','No plano · '+record.name));
            legs(loaded,'Sequência',(record.legs || []).filter(leg=>!leg.missed));legs(loaded,'Aproximação perdida',record.missedLegs || []);parent.append(loaded);
          }
          if(s.kind==='IAC')missedAction(parent);
          parent.append(key('Remover '+record.name,()=>guard(()=>writeProcedure(null)),null,'bs-secondary'));
        }
        chartRows(parent,charts);
        if(!charts.length&&nav().indicator(nav().airport(s.airport)))parent.append(key('Consultar cartas no AISWEB',()=>documentView({name:'Cartas · '+s.airport,source:'DECEA / AISWEB'},nav().officialUrl(s.airport))));
        parent.append(key('Fontes de navegação',sources,null,'bs-secondary'));
        exercise(parent);
      }
      function chart(parent) {
        const {name,source,date,url}=s.chart;
        parent.append(text('b',name),text('small',[source,date].filter(Boolean).join(' · ')));
        const frame=text('iframe',null,'bs-document');frame.title=name;frame.referrerPolicy='no-referrer';frame.src=url;parent.append(frame);
        const external=text('a','Abrir no AISWEB ↗');external.href=url;external.target='_blank';external.rel='noopener noreferrer';parent.append(external);
      }
      async function saveFiles(files) {
        const result=await nav().importFiles(files,{cycle:s.cycle});
        s.importedAirports=result.airports || [];
        s.message=[result.count+' registros importados',result.cycle && 'AIRAC '+result.cycle,...(result.warnings || [])].filter(Boolean).join(' · ');
      }
      async function readOfficialTable(url, name) {
        if(s.busy)return;
        s.busy=true;s.message='Lendo tabela do AISWEB…';renderAll();
        try {
          const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'});
          if(!response.ok)throw Error('AISWEB · HTTP '+response.status);
          const pdf=await response.blob();
          if(!pdf.size || pdf.size>32*1024*1024)throw Error('O tamanho máximo por tabela é 32 MB.');
          await saveFiles([new File([pdf],'TAB-COD.pdf',{type:'application/pdf'})]);
          s.download=null;
        }catch(error) {
          s.download={url,name};
          if(s.view!=='sources'){s.fromSources=s.view;s.view='sources';}
          s.message=(error instanceof TypeError?'A conexão direta ao AISWEB está indisponível.':error.message)+' Baixe a tabela e selecione o PDF em Arquivos de navegação.';
        }finally{s.busy=false;renderAll();}
      }
      async function readFiles(files) {
        if(!files.length || s.busy)return;
        s.busy=true;s.message='Lendo arquivos…';renderAll();
        try {
          await saveFiles(files);s.download=null;
        } catch(error) {s.message=error.message;}
        finally{s.busy=false;renderAll();}
      }
      function sourcePanel(parent) {
        const counts=nav().data.counts;
        if(counts)parent.append(text('p','Cadastro nacional · '+counts.airports.toLocaleString('pt-BR')+' aeródromos · '+counts.runways.toLocaleString('pt-BR')+' pistas','bs-meta'));
        parent.append(text('h4','Importação local'),text('p','Selecione os arquivos CIFP do aeródromo e earth_fix.dat, earth_nav.dat ou earth_awy.dat do mesmo ciclo. Também é possível importar JSON, checklist PDF, TAB COD SID RNAV do DECEA em PDF ou índice XML de cartas.'));
        const cycle=field(parent,'Ciclo AIRAC do CIFP (opcional)',text('input'));
        cycle.inputMode='numeric';cycle.maxLength=4;cycle.placeholder='Ex. 2601';cycle.value=s.cycle;cycle.oninput=()=>{s.cycle=cycle.value;};
        if(s.download) {
          const link=text('a','Baixar tabela · '+s.download.name+' ↗');
          link.href=s.download.url;link.target='_blank';link.rel='noopener noreferrer';parent.append(link);
        }
        const upload=text('input');upload.type='file';upload.multiple=true;upload.accept='.dat,.pdf,.xml,.json';upload.disabled=s.busy;
        field(parent,'Arquivos de navegação',upload);
        upload.onchange=()=>{const files=Array.from(upload.files);upload.value='';readFiles(files);};
        for (const code of s.importedAirports) {
          const records=nav().procedures(code), kind=records.find(r=>r.legs?.length)?.kind || records[0]?.kind || 'RWY';
          parent.append(key('Consultar '+code,()=>category(kind,code)));
        }
        if(s.airport==='SBBR' && !nav().procedures('SBBR').some(r=>r.codingUrl===exampleTable.url)) {
          const example=text('details',null,'bs-charts');example.append(text('summary','Tabela de arquivo · '+exampleTable.name));
          example.append(text('p','Edição de março de 2025 para exercício.'),key('Consultar tabela',()=>documentView({name:exampleTable.name,source:'DECEA / AISWEB'},exampleTable.url)),
            key('Importar tabela na SDU',()=>readOfficialTable(exampleTable.url,exampleTable.name)));
          parent.append(example);
        }
        const installed=nav().sources();
        if(installed.length) {
          const list=text('details',null,'bs-charts');list.append(text('summary','Fontes instaladas ('+installed.length+')'));
          for(const item of installed) {
            const row=text('div',null,'bs-item');
            row.append(text('strong',item.source),text('small',[item.key,item.cycle && 'AIRAC '+item.cycle,item.count+' registros'].filter(Boolean).join(' · ')));list.append(row);
          }
          parent.append(list);
        }
        const access=text('details',null,'bs-api');access.append(text('summary','Consultar API do AISWEB'));
        const form=text('form');form.autocomplete='off';
        const apt=field(form,'Aeródromo',text('input'));apt.value=nav().indicator(nav().airport(s.airport)) || '';apt.maxLength=4;apt.required=true;
        const apiKey=field(form,'Chave da API',text('input'));apiKey.required=true;apiKey.type='password';
        const apiPass=field(form,'Senha da API',text('input'));apiPass.required=true;apiPass.type='password';
        const submit=text('button','Consultar cartas');submit.type='submit';submit.disabled=s.busy;form.append(submit);
        form.onsubmit=async e=>{
          e.preventDefault();if(s.busy)return;
          const code=apt.value.trim().toUpperCase(), credentials={apiKey:apiKey.value,apiPass:apiPass.value};
          apiKey.value='';apiPass.value='';s.busy=true;s.message='Consultando '+code+'…';renderAll();
          try {
            const pack=await window.BrChartImport.fetchAirport(code,credentials);
            if(!pack.byAirport[code])pack.byAirport[code]=[];
            const saved=await nav().save('charts:'+code,'charts',pack);
            s.message=code+' · '+pack.count+' cartas'+(saved?' salvas.':' disponíveis nesta sessão.');
          }catch(error){s.message=error.message;}finally{s.busy=false;renderAll();}
        };
        access.append(form);parent.append(access);
      }
      function discard(parent) {
        parent.append(text('p','Descartar as alterações pendentes do plano?'),
          key('Descartar alterações',()=>guard(()=>{suite().control('discard');s.view=s.beforeDiscard || 'hub';s.message='Alterações em MOD descartadas.';})),
          key('Voltar ao plano em MOD',goBack));
      }
      function draw() {
        if(!alive)return;
        const scroll=root.querySelector('.bs-body')?.scrollTop || 0, same=root.dataset.view===s.view;
        const expanded=same ? Array.from(root.querySelectorAll?.('details[open]') || [],el=>el.querySelector('summary').textContent) : [];
        root.dataset.view=s.view;
        const bar=text('header'),back=key('‹',goBack,null,'bs-back');back.setAttribute('aria-label','Voltar');back.dataset.sduBack='';
        const title={hub:'Procedimentos',discard:'Cancelar MOD',airport:'Selecionar aeródromo',sources:'Fontes de navegação',document:'Carta · consulta',catalog:labels[s.kind]}[s.view];
        bar.append(back,text('strong',title),text('span',mode(s),'bs-mode'));
        const body=text('div',null,'bs-body');
        ({hub,discard,airport:airportPicker,sources:sourcePanel,catalog,document:chart}[s.view] || hub)(body);
        const status=text('output',s.message,'bs-status');status.setAttribute('role','status');status.hidden=!s.message;
        const actions=text('footer');actions.append(key('Flight Plan',planPage));
        if(s.slot==null && suite().state().mod && s.view!=='discard')actions.append(
          key('Cancelar MOD',()=>{s.beforeDiscard=s.view;change('discard');}),
          key('EXEC MOD',()=>guard(()=>{suite().control('execute');s.message='Plano ativo atualizado.';}),null,'bs-exec'));
        root.replaceChildren(bar,body,status,actions);
        if(same) {
          for(const el of body.querySelectorAll?.('details') || [])el.open=expanded.includes(el.querySelector('summary').textContent);
          body.scrollTop=scroll;
        }
      }
      function flightUpdate(event) {if(!['position','advance'].includes(event.detail?.reason) && !s.busy && !['airport','sources','document'].includes(s.view))draw();}
      const subs=peers.get(s);subs.add(draw);
      window.addEventListener('br-nav-change',draw);window.addEventListener('flight-change',flightUpdate);window.addEventListener('standby-plan-change',draw);
      draw();nav().ready.then(()=>{if(alive && !['airport','sources'].includes(s.view))draw();});
      return ()=>{alive=false;subs.delete(draw);window.removeEventListener('br-nav-change',draw);window.removeEventListener('flight-change',flightUpdate);window.removeEventListener('standby-plan-change',draw);};
    });
  }
  return {mount,open};
})();
