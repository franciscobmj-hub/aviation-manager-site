/* Offline index, reference reader and written command practice for the supplied guide. */
(function () {
  'use strict';
  const D = window.ManualData;
  if (!D) throw new Error('Carregue manual-data.js antes de manual.js.');
  const sections = [{title:'Páginas iniciais',start:1}, ...D.outline.filter(t=>t[0]===1).map(t=>({title:t[1],start:t[2]}))];
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z\d]+/g,' ').trim();
  const keywords = [
    ['plano de voo','flight plan'],['piloto automatico','automatic flight control'],['aproximacao','approach'],
    ['radio','radio'],['direto','direct to'],['combustivel','fuel'],['peso','weight'],['balanco','balance'],
    ['sintetica','synthetic'],['meteorologia','weather'],['trafego','traffic'],['cartas','charts'],
    ['motor','engine'],['pista','runway'],['altitude selecionada','selected altitude'],['proa','heading'],
    ['janela','window'],['tela','display'],['listas','checklists'],['alertas','alerts'],
    ['transponder','transponder'],['decolagem','takeoff'],['espera','hold'],['alternado','alternate'],
    ['navegacao vertical','vnav'],['frequencia','frequency'],['terreno','terrain'],['iluminacao','lighting']
  ];
  const fmt = n => n.toLocaleString('pt-BR');
  const pdf = p => './assets/pilots-guide.pdf#page=' + p;
  const label = p => D.pages[p-1][0] || String(p);
  const pageLabel = p => (label(p) === String(p) ? 'PDF '+p : 'Guia '+label(p)+' · PDF '+p);
  const sectionIdx = p => {let i=0;for(let n=1;n<sections.length&&sections[n].start<=p;n++) i=n;return i;};
  const group = p => sections[sectionIdx(p)].title;
  function headingAt(p) {
    let entry;
    for (const item of D.outline) {
      if (item[2] > p) break;
      entry = item[1];
    }
    return entry || (p === 1 ? 'Capa' : 'Páginas iniciais');
  }
  const workflowRecords = D.workflows.map((w,id)=>({kind:'flow',id,p:w.p,title:w.t,terms:norm(w.t),body:norm(w.s.map(s=>s[1]).join(' '))}));
  const topicRecords = D.outline.map(([level,title,p],id)=>({kind:'topic',level,id,p,title,terms:norm(title),body:''}));
  const pageRecords = D.pages.map(([printed,body],i)=>({kind:'page',id:i+1,p:i+1,title:headingAt(i+1),terms:norm(headingAt(i+1)),body:norm(body)}));
  const allLabels=[...new Set(D.workflows.flatMap(w=>w.s.filter(s=>s[3]).map(s=>s[3][0])))];
  const numCommands=D.workflows.reduce((n,w)=>n+w.s.filter(s=>s[3]).length,0);
  const numberSteps=D.workflows.reduce((n,w)=>n+w.s.length,0);
  const maps={flow:workflowRecords,topic:topicRecords,page:pageRecords};
  const escape = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const readKey='g3000-prime-pg-study-1900302101a-v1';
  const storage={get(){try{return JSON.parse(localStorage.getItem(readKey)||'{}')||{}}catch{return {}}},set(v){try{localStorage.setItem(readKey,JSON.stringify(v))}catch{}}};
  const link = (p, text) => '<a class="ma-source" target="_blank" rel="noopener" href="'+pdf(p)+'">'+escape(text || 'Abrir no PDF original')+' ↗</a>';
  function listChoices(w,wn,sn,answer) {
    const labels=w.s.filter(s=>s[3]).map(s=>s[3][0]);
    let seed=(wn+1)*37+(sn+2)*109;
    const rotate=(a,k)=>a.length ? a.slice(k%a.length).concat(a.slice(0,k%a.length)) : [];
    const possibles=[...new Set([...rotate(labels,seed),...rotate(allLabels,seed)])];
    const options=[answer];
    for(const a of possibles) {
      if(options.some(b=>norm(a)===norm(b)))continue;
      if(!a||a.length>40)continue;
      options.push(a);if(options.length===3)break;
    }
    return rotate(options,seed);
  }
  function mount(el, query) {
    if(!el)throw new Error('Falta o elemento que recebe o manual.');
    if(el._manualCleanup)el._manualCleanup();
    el.classList.add('ma-host');
    el.innerHTML='<div class="ma-shell"><div class="ma-top"><div><p class="ma-kicker">BIBLIOTECA DE ESTUDO</p><h2>Pilot’s Guide</h2><p class="ma-lead">Garmin G3000 PRIME · PC-12 PRO · '+escape(D.version)+'</p></div>'+link(1,'PDF completo')+'</div><div class="ma-controls"><label>Buscar no guia<input class="ma-query" type="search" placeholder="Função, palavra ou página" autocomplete="off"></label><label>Seção<select class="ma-section"><option value="">Todas as seções</option>'+sections.map((s,i)=>'<option value="'+i+'">'+escape(s.title)+'</option>').join('')+'</select></label></div><div class="ma-tabs" aria-label="Tipo de consulta"><button type="button" data-ma="tab" data-value="flow">Procedimentos</button><button type="button" data-ma="tab" data-value="topic">Sumário</button><button type="button" data-ma="tab" data-value="page">Páginas</button></div><div class="ma-contains"><div class="ma-results"><p class="ma-count"></p><div class="ma-list"></div></div><section class="ma-detail" aria-label="Conteúdo selecionado"></section></div></div>';
    const qInput=el.querySelector('.ma-query'), section=el.querySelector('.ma-section'), list=el.querySelector('.ma-list'), count=el.querySelector('.ma-count'), detail=el.querySelector('.ma-detail');
    let tab='flow',current=null,limit=35,mode='read',step=0, feedback='', selectedOptions=[];
    let persisted=storage.get();
    if(!persisted.flows || typeof persisted.flows!=='object')persisted.flows={};
    const progress=id=>persisted.flows[id]||(persisted.flows[id]={step:0,mode:'read',done:false,answers:{}});
    let matches=[];
    const setStore=()=>storage.set(persisted);
    const setTab=(t)=>{tab=t;limit=35;el.querySelectorAll('[data-ma=tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===t)));};
    function filter() {
      const q=qInput.value.trim();const sectionNo=section.value;
      const pMatch=q.match(/^(?:(pdf|p[áa]gina|p[aá]g\.?|guia|page)\s*[:#]?\s*)?(\d+|[ivxlcdm]+)$/i);
      const terms=norm(q);
      let translated=terms;for(const [pt,en] of keywords)translated=translated.replace(new RegExp('\\b'+pt+'\\b','g'),en);
      const variants=[...new Set([terms,translated].filter(Boolean))].map(v=>v.split(' '));
      const score=r=>{
        if(sectionNo!==''&&sectionIdx(r.p)!==Number(sectionNo))return 0;
        if(!q)return 1;
        if(pMatch){
          const part=pMatch[2].toLowerCase(),explicitPDF=String(pMatch[1]||'').toLowerCase()==='pdf';
          const from=r.p,to=r.kind==='flow'?D.workflows[r.id].e:from;
          for(let p=from;p<=to;p++){
            if((!explicitPDF&&label(p).toLowerCase()===part)||(explicitPDF&&String(p)===part))return 9;
          }
          return 0;
        }
        let best=0;
        for(const tokens of variants){
          const title=r.terms+' '+norm(group(r.p)), body=r.body;
          if(tokens.every(w=>title.includes(w)))best=Math.max(best,r.terms.includes(tokens.join(' '))?8:5);
          else if(tokens.every(w=>title.includes(w)||body.includes(w)))best=Math.max(best,2);
        }
        return best;
      };
      matches=maps[tab].map(r=>({r,rank:score(r)})).filter(x=>x.rank).sort((a,b)=>b.rank-a.rank||a.r.id-b.r.id).map(x=>x.r);
      showList();
    }
    function showList() {
      const titles={flow:['procedimento','procedimentos'],topic:['tópico','tópicos'],page:['página','páginas']};
      count.textContent=fmt(matches.length)+' '+titles[tab][matches.length===1?0:1];
      const scroll=list.scrollTop;
      list.innerHTML=matches.slice(0,limit).map(r=>{
        const done=r.kind==='flow'&&persisted.flows[r.id]?.done;
        const sub=(r.kind==='flow'?D.workflows[r.id].s.length+' etapas · ':'')+pageLabel(r.p);
        return '<button type="button" class="ma-row" data-ma="show" data-kind="'+r.kind+'" data-id="'+r.id+'" aria-pressed="'+String(current?.kind===r.kind&&current?.id===r.id)+'"><span>'+escape(r.title)+(done?' ✓':'')+'</span><small>'+escape(sub)+'</small></button>';
      }).join('')+ (matches.length>limit?'<button type="button" class="ma-more" data-ma="more">Ver mais '+Math.min(35,matches.length-limit)+'</button>':'')+(!matches.length?'<p class="ma-empty">Nenhum resultado. Tente um termo em inglês ou consulte todas as seções.</p>':'');
      list.scrollTop=scroll;
    }
    function intro() {
      const last=persisted.last;let resume='';
      if(Number.isInteger(last)&&D.workflows[last])resume='<button type="button" class="ma-strong" data-ma="show" data-kind="flow" data-id="'+last+'">Retomar · '+escape(D.workflows[last].t)+'</button>';
      detail.innerHTML='<p class="ma-kicker">GUIA INTERATIVO</p><h3>Estude por função</h3><p>Escolha um procedimento para ler as etapas ou praticar a identificação dos comandos. Os termos do painel e o texto do guia estão em inglês.</p><div class="ma-stats"><div><b>'+fmt(D.pages.length)+'</b><span>páginas</span></div><div><b>'+fmt(workflowRecords.length)+'</b><span>procedimentos</span></div><div><b>'+fmt(numCommands)+'</b><span>perguntas de comandos</span></div></div><p>A busca alcança o texto das páginas, os títulos e as etapas. Use <b>guia 54</b> para a numeração impressa ou <b>PDF 74</b> para a posição no arquivo. Figuras e símbolos aparecem com a diagramação original no PDF.</p>'+resume;
    }
    function openItem(kind,id,scrollToDetail=true,overrideMode=null) {
      const r=kind==='page'?pageRecords[id-1]:maps[kind]?.[id];
      if(!r)return;
      current=r;feedback='';let data;
      if(kind==='flow'){
        data=progress(id);step=Math.max(0,Math.min(D.workflows[id].s.length,Number(data.step)||0));mode=overrideMode||data.mode||'read';persisted.last=id;setStore();
      }
      render();showList();
      if(scrollToDetail&&window.matchMedia('(max-width:760px)').matches) detail.scrollIntoView({block:'start'});
    }
    function saveStep() {
      if(current?.kind!=='flow')return;
      const w=D.workflows[current.id], data=progress(current.id);
      data.mode=mode;data.step=step;if(step>=w.s.length)data.done=true;persisted.last=current.id;setStore();
    }
    function pathFor(w,n) {
      const parts=w.paths||[0]; let ix=0;
      for(let i=1;i<parts.length&&parts[i]<=n;i++)ix=i;
      return ix;
    }
    function advance(scroll=true) {
      const w=D.workflows[current.id],part=pathFor(w,step);
      if(mode==='practice'&&part+1<(w.paths||[]).length&&step+1===w.paths[part+1])jump(w.s.length,scroll);
      else jump(step+1,scroll);
    }
    function jump(n, scroll=true) {
      step=Math.max(0,Math.min(D.workflows[current.id].s.length,n));feedback='';saveStep();render();showList();
      if(scroll&&detail.getBoundingClientRect().top<0)detail.scrollIntoView({block:'start'});
    }
    function render() {
      if(!current){intro();return;}
      const r=current;
      if(r.kind!=='flow') {
        const page=r.p,body=D.pages[page-1][1];
        const related=D.workflows.map((w,id)=>({w,id})).filter(o=>o.w.p<=page&&o.w.e>=page);
        const names=new Set();
        const figureLinks=(window.PanelFigures||[]).filter(f=>f[2]===page&&window.NativeInstrument?.reviewed(f[0])).map(f=>{
          const entry=NativeInstrument.route?.(f[0]);const name=entry?.app||NativeInstrument.title(entry?.fig||f[0]);if(names.has(name))return '';names.add(name);
          return '<button type="button" data-figure-open="'+escape(f[0])+'">Operar '+escape(name)+'</button>';
        }).join('');
        const pageView='<div class="ma-nav">'+figureLinks+'<button type="button" data-ma="page" data-page="'+(page-1)+'" '+(page<=1?'disabled':'')+'>Página anterior</button><button type="button" data-ma="page" data-page="'+(page+1)+'" '+(page>=D.pages.length?'disabled':'')+'>Próxima página</button></div>';
        detail.innerHTML='<p class="ma-kicker">'+escape(group(page))+'</p><h3>'+escape(r.title)+'</h3><p class="ma-ref">'+escape(pageLabel(page))+' · '+link(page)+'</p>'+pageView+(related.length?'<details class="ma-related"><summary>Procedimentos nesta página ('+related.length+')</summary>'+related.map(({w,id})=>'<button type="button" data-ma="show" data-kind="flow" data-id="'+id+'">'+escape(w.t)+'</button>').join('')+'</details>':'')+'<div class="ma-page-text" lang="en">'+(body?escape(body):'Página sem texto extraível. Consulte o PDF original para visualizar o conteúdo visual.')+'</div>';
        return;
      }
      const w=D.workflows[r.id], data=progress(r.id), last=w.s.length;
      const done=step===last;const pathIndex=pathFor(w,step),paths=w.paths||[0];
      const s=w.s[Math.min(step,last-1)], page=s[2];
      const cockpitLink=''+'<button type="button" data-practice-work="'+r.id+'">Praticar no painel</button>';
      const base='<p class="ma-kicker">'+escape(group(w.p))+'</p><h3 lang="en">'+escape(w.t)+'</h3><p class="ma-ref">'+escape(w.p===w.e?pageLabel(w.p):'Guia '+label(w.p)+'–'+label(w.e)+' · PDF '+w.p+'–'+w.e)+' · '+link(page,'Ver a etapa no PDF')+'</p><div class="ma-modes">'+cockpitLink+'<button type="button" data-ma="mode" data-value="read" aria-pressed="'+(mode==='read')+'">Leitura guiada</button><button type="button" data-ma="mode" data-value="practice" aria-pressed="'+(mode==='practice')+'">Praticar comandos</button></div>';
      const chooser=paths.length>1?'<label class="ma-route">Via de execução<select class="ma-path" aria-label="Escolher via de execução">'+paths.map((start,j)=>'<option value="'+start+'" '+(!done&&j===pathIndex?'selected':'')+'>Via '+(j+1)+' · '+escape(w.s[start][1].split(/\n|\. /)[0].slice(0,80))+'</option>').join('')+'</select></label>':'';
      if(done){
        const correct=Object.keys(data.answers||{}).length;
        detail.innerHTML=base+chooser+'<div class="ma-step"><p class="ma-kicker">SEQUÊNCIA PERCORRIDA</p><h4>Revisão concluída</h4><p>Você chegou ao fim da via escolhida. Comandos identificados no procedimento completo: '+correct+' de '+w.s.filter(a=>a[3]).length+'.</p><button type="button" class="ma-strong" data-ma="restart">Rever desde o início</button></div>';return;
      }
      const challenge=mode==='practice'&&s[3], canReview=Boolean(data.answers?.[step]);
      let body='';
      if(challenge){
        const [answer,begin,end]=s[3];selectedOptions=listChoices(w,r.id,step,answer);
        body='<p class="ma-prompt">Qual comando completa esta etapa?</p><p class="ma-original" lang="en">'+escape(s[1].slice(0,begin))+'<mark>a selecionar</mark>'+escape(s[1].slice(end))+'</p><div class="ma-choices">'+selectedOptions.map((v,i)=>'<button type="button" data-ma="answer" data-id="'+i+'">'+escape(v)+'</button>').join('')+'</div>';
      }else {
        selectedOptions=[];
        body='<p class="ma-original" lang="en">'+escape(s[1])+'</p>';
        if(mode==='practice')body+='<p class="ma-note">Etapa de leitura. Identifique as condições e alternativas aplicáveis no texto.</p>';
      }
      const alt=step>0&&(s[0]==='1)'||/\bOr:\s*$/i.test(w.s[step-1][1]))?'<p class="ma-note">O guia apresenta uma via alternativa nesta parte da sequência.</p>':'';
      detail.innerHTML=base+chooser+'<div class="ma-step"><p class="ma-counter">Etapa '+(step+1)+' de '+last+' · numeração do guia '+escape(s[0])+'</p><progress value="'+(step+1)+'" max="'+last+'"></progress>'+alt+body+'<p class="ma-feedback" role="status">'+escape(feedback)+'</p></div><div class="ma-nav"><button type="button" data-ma="prev" '+(step===0?'disabled':'')+'>Voltar</button>'+(challenge&&!canReview?'':'<button type="button" class="ma-strong" data-ma="next">'+(challenge?'Avançar':mode==='practice'?'Lido · continuar':step===last-1?'Concluir leitura':'Avançar')+'</button>')+'</div>'+ (mode==='practice'?'<p class="ma-note">Exercício de reconhecimento dos comandos descritos no guia. Os controles do cockpit simulado ficam no painel.</p>':'');
    }
    function searchEvent() {limit=35;filter();}
    function click(e) {
      const b=e.target.closest('[data-ma]');if(!b||!el.contains(b))return;
      const act=b.dataset.ma;
      if(act==='tab'){setTab(b.dataset.value);filter();return;}
      if(act==='more'){limit+=35;showList();return;}
      if(act==='show'){openItem(b.dataset.kind,Number(b.dataset.id));return;}
      if(act==='page'){openItem('page',Number(b.dataset.page),false);return;}
      if(current?.kind!=='flow')return;
      if(act==='mode'){mode=b.dataset.value;if(step>=D.workflows[current.id].s.length)step=0;feedback='';saveStep();render();return;}
      if(act==='restart'){jump(0);return;}
      if(act==='prev'){jump(step-1);return;} if(act==='next'){advance();return;}
      if(act==='answer'){
        const answer=D.workflows[current.id].s[step][3][0],picked=selectedOptions[Number(b.dataset.id)];
        if(picked!==answer){feedback='Esse comando não corresponde à etapa. Tente novamente.';render();return;}
        const data=progress(current.id);if(!data.answers)data.answers={};data.answers[step]=true;
        advance(false);
        const message='Correto · '+answer+'.';
        const node=detail.querySelector('.ma-feedback');if(node){node.textContent=message;}else{const confirm=document.createElement('p');confirm.setAttribute('role','status');confirm.className='ma-feedback';confirm.textContent=message;detail.appendChild(confirm);}
      }
    }
    function change(e){if(e.target.matches('.ma-path'))jump(Number(e.target.value));}
    el.addEventListener('change',change);
    qInput.addEventListener('input',searchEvent);section.addEventListener('change',searchEvent);el.addEventListener('click',click);
    el._manualCleanup=()=>{qInput.removeEventListener('input',searchEvent);section.removeEventListener('change',searchEvent);el.removeEventListener('click',click);el.removeEventListener('change',change);};
    setTab('flow');intro();
    if(typeof query==='string'&&query.trim()){qInput.value=query; if(/^(pdf|p[áa]g|guia|\d)/i.test(query))setTab('page');}
    if(typeof query==='number'){qInput.value='PDF '+query;setTab('page');}
    filter();
    if(query&&matches.length===1)openItem(matches[0].kind,matches[0].id,false);
    return {search(term){qInput.value=term;searchEvent()},openPage(page){openItem('page',page,false)},openProcedure(id){openItem('flow',id,false)},destroy(){el._manualCleanup?.();el.replaceChildren();el.classList.remove('ma-host');}};
  }
  window.ManualApp={mount,stats:{pages:D.pages.length,bookmarks:D.outline.length,workflows:D.workflows.length,steps:numberSteps,commands:numCommands,workflowsWithCommands:D.workflows.filter(w=>w.s.some(s=>s[3])).length}};
})();
