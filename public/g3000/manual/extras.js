/* Local study exercises. No radio, Bluetooth, network or navigation service is invoked. */
(function(){
  'use strict';
  const esc=v=>String(v??'').replace(/[&"'<>]/g,c=>({'&':'&amp;','"':'&quot;',"'":'&#39;','<':'&lt;','>':'&gt;'}[c]));
  const btn=(cmd,text,extra='')=>'<button type="button" data-ge="'+cmd+'" '+extra+'>'+esc(text)+'</button>';
  const source=(p,t)=>'<a target="_blank" rel="noopener" href="./assets/pilots-guide.pdf#page='+p+'">Guia p. '+(p-20)+(t?' · '+esc(t):'')+' ↗</a>';
  const defaultState=()=>({cp:'idle',facility:'ZZZZ',flight:'STUDY01',msg:'none',log:[],acars:[],recipient:'DISPATCH',draft:'',bt:'offline',auto:false,ch:0,zoom:1,night:false,check:[false,false,false],checkProc:0,checkGroups:[[false,false,false],[false,false,false]]});
  const s=defaultState();
  const ref={Datalink:[209,'CPDLC / ACARS'],Charts:[736,'Electronic Charts'],Connectivity:[787,'Connext'],Checklists:[809,'Electronic Checklists']};
  const location={Datalink:'Comunicações',Charts:'Cartas e superfície',Connectivity:'Conexões e bases',Checklists:'Checklists eletrônicos'};
  const charts=[{name:'Airport Diagram',day:'airport-day',night:'airport-night',p:748,fig:'8-27 / 8-28'},{name:'Approach Chart',day:'approach',p:740,fig:'8-10'},{name:'SafeTaxi',day:'safetaxi',p:729,fig:'8-1'}];
  const procedures=[['Preparar a sessão',['Identificar a versão do guia utilizada','Selecionar um módulo de estudo','Abrir a página correspondente no guia']],['Revisar a sessão',['Rever a função praticada','Comparar a resposta com a indicação do painel','Registrar uma dúvida para o instrutor']]];
  const printedLists={
    Normal:['Cabin 4-3-07','Cockpit 4-4-1-01','Before Engine Start 4-4-2-01'],
    Transit:['Cabin 4-3-07','Cockpit 4-4-1-01'],
    'Active CAS':['Battery 1 / 2 Hot','Passenger / Cargo Door','Pusher','Battery 1 / 2 / 1+2 Off','SATCOM Connext Fail'],
    Unannunciated:[],'PFW Warning':[]
  };
  const listState={group:'Normal',name:'Cockpit 4-4-1-01',filter:'All',records:{},mode:'',pending:''};
  const chartState={source:'ChartView',mode:'Day',threshold:38,autoDiagram:true,rotate:0,fit:'Width',base:'8-27',series:[],useGuide:false,airport:'KHEF',category:'Info',catalog:false,view:'All',selected:''};
  const chartSamples={
    '8-18':['FliteCharts · Airport Diagram','8-19'],'8-27':['ChartView · Airport Diagram','8-28'],
    '8-8':['FliteCharts · Off-scale areas'],'8-20':['ChartView · Off-scale areas'],
    '8-29':['VFR chart'],'8-30':['IFR Low Altitude'],'8-31':['IFR High Altitude']
  };
  function notifyPanel(){window.dispatchEvent(new CustomEvent('panel-static-change'));}
  function listRecord(group=listState.group,name=listState.name){
    const key=group+'|'+name;
    return listState.records[key] ||= {priorChecked:group==='Normal'&&name==='Cockpit 4-4-1-01',lastChecked:false};
  }
  function chooseGroup(group){if(!Object.hasOwn(printedLists,group))return false;const next=printedLists[group].includes(listState.name)?listState.name:group==='Normal'?'Cockpit 4-4-1-01':printedLists[group][0]||'';listState.group=group;listState.name=next;listState.mode='procedures';notifyPanel();return true;}
  function chooseProcedure(group,name){if(!printedLists[group]?.includes(name))return false;listState.group=group;listState.name=name;listState.mode='detail';notifyPanel();return true;}
  function listComplete(group=listState.group,name=listState.name){const r=listRecord(group,name);return r.priorChecked&&r.lastChecked;}
  function listAction(op){
    const r=listRecord();
    if(op==='last')r.lastChecked=!r.lastChecked;
    else if(op==='checkAll')r.lastChecked=r.priorChecked=true;
    else if(op==='reset')r.lastChecked=r.priorChecked=false;
    else if(op==='resetGroup'){for(const name of printedLists[listState.group]){const item=listRecord(listState.group,name);item.lastChecked=item.priorChecked=false;}}
    else return false;
    listState.pending='';notifyPanel();return true;
  }
  function selectGuideChart(id){
    if(!Object.hasOwn(chartSamples,id))return false;
    chartState.base=id;chartState.useGuide=true;chartState.catalog=false;chartState.view='All';chartState.rotate=0;chartState.fit='Width';s.zoom=1;
    chartState.series=id==='8-18'||id==='8-8'?['8-18','8-8']:id==='8-27'||id==='8-20'?['8-27','8-20']:['8-29','8-30','8-31'];
    s.ch=0;notifyPanel();return true;
  }
  function chartAction(op,value){
    if(op==='source'&&['ChartView','FliteCharts'].includes(value)){chartState.source=value;selectGuideChart(value==='ChartView'?'8-27':'8-18');}
    else if(op==='light'&&['Auto','Day','Night'].includes(value)){chartState.mode=value;chartState.lightChanged=true;s.night=value==='Night'||(value==='Auto'&&Number(globalThis.PrimePages?.state?.setup?.brightness??100)<=chartState.threshold);}
    else if(op==='threshold'){chartState.threshold=Math.min(100,Math.max(0,chartState.threshold+Number(value||0)));if(chartState.mode==='Auto')chartAction('light','Auto');}
    else if(op==='view'&&['All','Plan','Header'].includes(value)){chartState.view=value;s.zoom=1;}
    else if(op==='autoDiagram')chartState.autoDiagram=!chartState.autoDiagram;
    else if(op==='rotate')chartState.rotate=(chartState.rotate+Number(value)+360)%360;
    else if(op==='fit'&&(value==='Width'||value==='Height')){chartState.fit=value;s.zoom=1;}
    else if(op==='zoom')s.zoom=Math.max(.75,Math.min(3,s.zoom+Number(value)));
    else return false;
    notifyPanel();return true;
  }
  function currentChart(){const q=chartSamples[chartState.base];return s.night&&q?.[1]?q[1]:chartState.base;}
  function selectChartCatalog(airport,category,selected=''){
    chartState.useGuide=true;chartState.catalog=true;chartState.airport=airport;chartState.category=category;chartState.selected=selected;
    notifyPanel();
  }
  const panel={selectChartCatalog,printedLists,listState,chartState,listRecord,listComplete,chooseGroup,chooseProcedure,listAction,selectGuideChart,chartAction,currentChart};
  function mount(el,asked){
    if(!el)return; if(el._geCleanup)el._geCleanup();
    const normalized=String(asked||'').toLowerCase().replace(/[^a-z]/g,'');
    const aliases={datalink:'Datalink',cpdlc:'Datalink',acars:'Datalink',connectivity:'Connectivity',connections:'Connectivity',charts:'Charts',safetaxi:'Charts',checklists:'Checklists'};
    const app=aliases[normalized];if(!app)throw new Error('Módulo desconhecido.');
    if(app==='Charts')return NativeCharts.mount(el,{display:'MFD',safeTaxi:normalized==='safetaxi'});
    let view=app==='Datalink'?(normalized==='acars'?'ACARS':'CPDLC'):app==='Connectivity'?'Bluetooth':'';
    let info='',db='Active';const node=document.createElement('div');node.className='gex';el.replaceChildren(node);
    const field=(key,label,value,max)=>'<label>'+label+'<input data-ge-field="'+key+'" maxlength="'+max+'" value="'+esc(value)+'" autocomplete="off" autocapitalize="characters"></label>';
    const logItem=(str,acars=false)=>{(acars?s.acars:s.log).unshift(str);};
    const logList=list=>'<ol class="ge-log">'+list.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>';
    const tabs=items=>'<div class="ge-tabs">'+items.map(v=>btn('view',v,'data-name="'+v+'" aria-pressed="'+String(v===view)+'"')).join('')+'</div>';
    const results=()=>'<p class="ge-status" role="status">'+esc(info)+'</p>';
    function cpdlc(){
      const ready=s.cp==='ready',waiting=s.cp==='waiting';
      const status=ready?'CPDLC Ready':waiting?'Waiting for ATC':'Not connected';
      return tabs(['CPDLC','ACARS'])+'<div class="ge-buttons"><button type="button" data-open="AFCS CPDLC">AFCS CPDLC</button><button type="button" data-open="ACARS Weather">ACARS Weather</button></div><div class="ge-statusline"><strong>CPDLC · Logon</strong><span class="ge-status">'+status+'</span></div><p class="ge-note">Sessão local com uma estação fictícia. As respostas são geradas pelo exercício.</p><div class="ge-card"><div class="ge-form">'+(s.cp==='idle'?field('facility','Facility',s.facility,4)+field('flight','Flight ID',s.flight,7):'<p>'+esc(s.facility)+' · '+esc(s.flight)+'</p>')+'</div><div class="ge-buttons">'+(s.cp==='idle'?btn('logon','Send Logon','class="ge-primary"'):waiting?btn('ready','Simular aceite ATC','class="ge-primary"')+btn('disconnect','Cancel'):btn('disconnect','Disconnect')+(s.msg==='none'||s.msg==='closed'?btn('uplink','Gerar mensagem de treino','class="ge-primary"'):''))+'</div></div>'+(ready&&['open','standby'].includes(s.msg)?'<div class="ge-card"><h3>Uplink · clearance de exercício</h3><p lang="en">SIMULATION ONLY. PROCEED DIRECT TO TRAINING FIX.</p><p class="ge-note">STANDBY mantém o diálogo aberto para uma resposta final.</p><div class="ge-buttons">'+btn('reply','WILCO','data-name="WILCO"')+btn('reply','STANDBY','data-name="STANDBY" '+(s.msg==='standby'?'disabled':''))+btn('reply','UNABLE','data-name="UNABLE"')+'</div></div>':'')+results()+(s.log.length?'<h3>Histórico local</h3>'+logList(s.log):'')+source(214,'message dialogs');
    }
    function acars(){
      return tabs(['CPDLC','ACARS'])+'<h3>ACARS · Free Text</h3><p class="ge-note">Exercício de AOC com caixa de saída local. O texto fica nesta sessão.</p><div class="ge-card"><div class="ge-form">'+field('recipient','To',s.recipient,16)+'</div><label>New Message<textarea data-ge-field="draft" maxlength="240">'+esc(s.draft)+'</textarea></label><div class="ge-buttons">'+btn('acsend','Send','class="ge-primary"')+'</div></div>'+results()+'<h3>Outbox · '+s.acars.length+'</h3>'+logList(s.acars)+source(781,'Free Text');
    }
    function connectivity(){
      if(view==='Databases'){
        return tabs(['Bluetooth','Databases'])+'<h3>Databases · catálogo de exemplo</h3><p class="ge-note">Os identificadores seguintes pertencem ao cenário de estudo. Não há download nem validade operacional.</p><div class="ge-buttons">'+['Active','Standby'].map(x=>btn('db',x,'data-name="'+x+'" aria-pressed="'+(x===db)+'"')).join('')+'</div><div class="ge-card"><div class="ge-row">Navigation <mark>SIM-NAV-'+(db==='Active'?'A':'B')+'</mark></div><div class="ge-row">Basemap <mark>SIM-MAP-'+(db==='Active'?'A':'B')+'</mark></div><div class="ge-row">SafeTaxi <mark>SIM-SFC-'+(db==='Active'?'A':'B')+'</mark></div></div>'+source(870,'Databases and Cycles');
      }
      const names={offline:'Disabled',pairing:'Pairing Mode',prompt:'Confirm passkey',auto:'Autoreconnect',connected:'Connected'};
      return tabs(['Bluetooth','Databases'])+'<div class="ge-statusline"><h3>Datalink Bluetooth</h3><span class="ge-status">'+names[s.bt]+'</span></div><p class="ge-note">O tablet e o código desta atividade são simulados.</p><div class="ge-card">'+(s.bt==='offline'?btn('enable','Bluetooth · Enable','class="ge-primary"'):s.bt==='pairing'?'<p>Device Name · PC12-STUDY</p><div class="ge-buttons">'+btn('discover','Simular solicitação do tablet','class="ge-primary"')+btn('off','Bluetooth · Off')+'</div>':s.bt==='prompt'?'<p>Accept Bluetooth pairing with device “Study Tablet”?</p><p>Passkey · 472208</p><div class="ge-buttons">'+btn('pair','OK','class="ge-primary"')+btn('reject','Cancel')+'</div>':s.bt==='auto'?'<p>Enable Autoreconnect for “Study Tablet”?</p><div class="ge-buttons">'+btn('autoreconnect','Yes','data-name="yes"')+btn('autoreconnect','No','data-name="no"')+'</div>':'<p>Study Tablet · Connected</p><p>Autoreconnect · '+(s.auto?'On':'Off')+'</p><div class="ge-buttons">'+btn('off','Disconnect')+'</div>')+'</div>'+results()+source(790,'Pairing');
    }
    function checklist(){
      if(listState.mode){
        const l=listState,groups=Object.keys(printedLists),all=printedLists[l.group],checkUI=l.group==='Normal'&&l.name==='Cockpit 4-4-1-01',r=listRecord();
        const ops=(ids,cmd)=>ids.map((label,i)=>btn(cmd,label,'data-id="'+i+'"')).join('');
        const head='<div class="ge-buttons">'+btn('guideGroups','Group · '+l.group)+btn('guideProcs','Procedure · '+(l.name||'—'))+btn('guideFilter','Filter · '+l.filter)+'</div>';
        let body='';
        if(l.mode==='groups')body='<h3>Group</h3>'+ops(groups,'guideGroup');
        else if(l.mode==='filter')body='<h3>Filter</h3>'+ops(['All','Incomplete','Complete'],'guideFilterValue');
        else if(l.mode==='procedures'){
          const visible=all.map((name,i)=>({name,i})).filter(o=>l.filter==='All'||(l.filter==='Complete')===listComplete(l.group,o.name));
          body='<h3>Procedure · '+esc(l.group)+'</h3>'+visible.map(o=>btn('guideProcedure',o.name,'data-id="'+o.i+'"')).join('')+(visible.length?'':'<p>O guia não ilustra procedimentos deste grupo com o filtro selecionado.</p>');
        }else if(l.mode==='info')body='<h3>Checklist Info</h3><p>'+esc(l.group)+' · '+esc(l.name)+'</p>'+btn('guideDetail','Back');
        else body='<h3>'+esc(l.name||l.group)+'</h3>'+(checkUI?btn('guideLast',(r.lastChecked?'☑ ':'☐ ')+'GEN 1, GEN 2, CABIN BUS · ON','aria-pressed="'+r.lastChecked+'"'):'<p>O guia identifica esta lista. Seu conteúdo detalhado depende do arquivo de checklist da aeronave.</p>')+'<p>'+((listComplete()&&l.name)?'Procedure Complete':'Incomplete')+'</p>'+btn('guideInfo','Checklist Info');
        return head+'<div class="ge-card ge-buttons">'+body+'</div><p class="ge-note">Exemplo ilustrado no guia · '+source(811)+'</p>'+btn('studyLists','Exercícios da sessão');
      }
      const [title,items]=procedures[s.checkProc],ticks=s.checkGroups[s.checkProc],num=ticks.filter(Boolean).length,next=ticks.indexOf(false);
      return '<p class="ge-note">Sequências fictícias para estudar os controles de checklist.</p><div class="ge-tabs">'+procedures.map((c,i)=>btn('procedure',c[0],'data-id="'+i+'" aria-pressed="'+(i===s.checkProc)+'"')).join('')+'</div><div class="ge-statusline"><h3>'+title+'</h3><span class="ge-status">'+num+' / '+items.length+' · '+(num===items.length?'Procedure Complete':'Incomplete')+'</span></div><div class="ge-card">'+items.map((x,i)=>btn('check',(ticks[i]?'☑  ':i===next?'▸  ☐  ':'☐  ')+x,'class="ge-checkitem" data-id="'+i+'" aria-pressed="'+ticks[i]+'"')).join('')+'</div><div class="ge-buttons">'+btn('resetchecks','Reset Procedure')+(num===items.length?btn('nextproc','Next Procedure','class="ge-primary"'):'')+'</div>'+results()+source(811,'fig. 8-119');
    }
    function render(){
      const [p,t]=ref[app];
      node.innerHTML='<div class="ge-top"><div><span class="ge-note">EXERCÍCIO LOCAL · PC-12 PRO</span><h2>'+location[app]+'</h2></div>'+source(p,t)+'</div><div class="ge-body">'+(app==='Datalink'?(view==='ACARS'?acars():cpdlc()):app==='Connectivity'?connectivity():checklist())+'</div>';
    }
    function input(e){const k=e.target.dataset.geField;if(['draft','recipient','flight','facility'].includes(k))s[k]=e.target.value;}
    function click(e){
      const b=e.target.closest('[data-ge]');if(!b||b.disabled)return;const c=b.dataset.ge, n=b.dataset.name, i=Number(b.dataset.id);info='';
      switch(c){
        case 'guideGroups':listState.mode='groups';break;
        case 'guideGroup':chooseGroup(Object.keys(printedLists)[i]);break;
        case 'guideProcs':listState.mode='procedures';break;
        case 'guideFilter':listState.mode='filter';break;
        case 'guideFilterValue':listState.filter=['All','Incomplete','Complete'][i]||'All';listState.mode='procedures';break;
        case 'guideProcedure':chooseProcedure(listState.group,printedLists[listState.group][i]);break;
        case 'guideDetail':listState.mode='detail';break;
        case 'guideInfo':listState.mode='info';break;
        case 'guideLast':listAction('last');break;
        case 'studyLists':listState.mode='';break;
        case 'chartAirport':selectChartCatalog(n,chartState.category);break;
        case 'chartCategory':selectChartCatalog(chartState.airport,n);break;
        case 'chartPlate':selectChartCatalog(chartState.airport,chartState.category,n);break;
        case 'chartAirportView':selectGuideChart(chartState.source==='FliteCharts'?'8-18':'8-27');break;
        case 'guidechart':selectGuideChart(chartState.series[i]);break;
        case 'guideprev':case 'guidenext':selectGuideChart(chartState.series[chartState.series.indexOf(chartState.base)+(c==='guideprev'?-1:1)]);break;
        case 'guidein':case 'guideout':chartAction('zoom',c==='guidein'?.25:-.25);break;
        case 'guideleft':case 'guideright':chartAction('rotate',c==='guideleft'?-90:90);break;
        case 'guidewidth':case 'guideheight':chartAction('fit',c==='guidewidth'?'Width':'Height');break;
        case 'guideday':case 'guidenight':chartAction('light',c==='guideday'?'Day':'Night');break;
        case 'studyCharts':chartState.useGuide=false;s.zoom=1;break;
        case 'view':view=n;break;
        case 'logon':s.facility=s.facility.trim().toUpperCase();s.flight=s.flight.trim().toUpperCase();if(!/^[A-Z]{4}$/.test(s.facility)||!/^[A-Z0-9]{1,7}$/.test(s.flight)){info='Use quatro letras em Facility e de um a sete caracteres alfanuméricos em Flight ID.';break;}s.cp='waiting';logItem('Logon solicitado · '+s.facility+' / '+s.flight);break;
        case 'ready':s.cp='ready';logItem('Sessão simulada disponível.');break;
        case 'disconnect':s.cp='idle';s.msg='none';logItem('Sessão encerrada.');break;
        case 'uplink':s.msg='open';logItem('Uplink de treino recebido.');break;
        case 'reply':s.msg=n==='STANDBY'?'standby':'closed';logItem(n+' · '+(s.msg==='closed'?'diálogo encerrado':'resposta pendente'));break;
        case 'acsend':if(!s.draft.trim()||!s.recipient.trim()){info='Preencha o destinatário e a mensagem.';break;}logItem(s.recipient.trim()+' · '+s.draft.trim(),true);s.draft='';info='Mensagem registrada na caixa de saída da sessão.';break;
        case 'enable':s.bt='pairing';break;case 'discover':s.bt='prompt';break;case 'reject':s.bt='pairing';break;case 'pair':s.bt='auto';break;case 'autoreconnect':s.auto=n==='yes';s.bt='connected';break;case 'off':s.bt='offline';s.auto=false;break;case 'db':db=n;break;
        case 'chart':s.ch=i;s.zoom=1;break;case 'prev':s.ch--;s.zoom=1;break;case 'next':s.ch++;s.zoom=1;break;case 'zoomin':s.zoom=Math.min(2.5,s.zoom+.25);break;case 'zoomout':s.zoom=Math.max(.75,s.zoom-.25);break;case 'fit':s.zoom=1;break;case 'day':s.night=false;break;case 'night':s.night=true;break;
        case 'procedure':s.checkProc=i;break;case 'check':s.checkGroups[s.checkProc][i]=!s.checkGroups[s.checkProc][i];break;case 'resetchecks':s.checkGroups[s.checkProc]=[false,false,false];info='Marcações reiniciadas.';break;case 'nextproc':s.checkProc=(s.checkProc+1)%procedures.length;break;
        default:return;
      }
      render();
    }
    // The chart body accepts pinch and drag as described on printed pp. 720 and 726.
    const pointers=new Map();let startDistance=0,startZoom=1;
    function distance(){const a=[...pointers.values()];return a.length===2?Math.hypot(a[1].x-a[0].x,a[1].y-a[0].y):0;}
    function applyZoom(frame,value){
      s.zoom=Math.max(.75,Math.min(3,value));const stage=frame.querySelector('[data-chart-zoom-stage]');
      if(stage)stage.style.width=(s.zoom*100)+'%';
      const status=node.querySelector('.ge-statusline span:last-child');if(status)status.textContent=Math.round(s.zoom*100)+'% · '+chartState.rotate+'°';
    }
    function pointerDown(e){
      const f=e.target.closest('[data-chart-gestures]');if(!f||e.button!==0)return;
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});f.setPointerCapture?.(e.pointerId);
      if(pointers.size===2){startDistance=distance();startZoom=s.zoom;}
    }
    function pointerMove(e){
      const last=pointers.get(e.pointerId),f=e.target.closest('[data-chart-gestures]');if(!f||!last)return;
      if(pointers.size===1){f.scrollLeft+=last.x-e.clientX;f.scrollTop+=last.y-e.clientY;}
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pointers.size===2&&startDistance>0)applyZoom(f,startZoom*distance()/startDistance);
    }
    function pointerEnd(e){if(!pointers.delete(e.pointerId))return;if(pointers.size<2)startDistance=0;}
    function wheel(e){const f=e.target.closest('[data-chart-gestures]');if(!f||!e.ctrlKey)return;e.preventDefault();applyZoom(f,s.zoom*Math.exp(-e.deltaY*.005));}
    const events=[['input',input],['click',click],['pointerdown',pointerDown],['pointermove',pointerMove],['pointerup',pointerEnd],['pointercancel',pointerEnd],['lostpointercapture',pointerEnd],['wheel',wheel]];
    for(const [event,fn] of events)node.addEventListener(event,fn,event==='wheel'?{passive:false}:false);
    el._geCleanup=()=>{for(const [event,fn] of events)node.removeEventListener(event,fn);pointers.clear();};render();
    return {destroy(){el._geCleanup();node.remove();}};
  }
  window.ExtraApps={mount,state:s,panel};
})();
