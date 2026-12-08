/* Short, repeatable lessons. Each capture event comes from the instructor controls. */
(function(){
  'use strict';
  const general={scenarioActive:true,fd:true,ap:true,yd:true,activeLateral:'HDG',armedLateral:'',activeVertical:'ALT',armedVertical:'',vnavActive:false,vnavArmed:false,atActive:'',atArmed:'',atEngaged:false,source:'FMS',speedRef:'',airborne:true};
  const lesson=(title,p,setup,initial,steps,term)=>({title,p,setup,initial,steps,term});
  const step=(key,event,effect,note)=>({key,event,effect,note});
  const lessons={
    nav:lesson('NAV · captura FMS',674,'Em voo, FD/AP em HDG e ALT, fonte FMS, perna ativa válida. Neste exemplo a geometria ainda não permite captura.',{},[
      step('NAV',false,{armedLateral:'FMS'},'O FMS está armado em ciano. HDG ainda orienta lateralmente.'),
      step('Intercepção válida',true,{armedLateral:'',activeLateral:'FMS'},'O FMS passa a ativo em magenta quando as condições de interceptação se tornam válidas. Se já estivessem satisfeitas ao pressionar NAV, o modo poderia entrar diretamente.')
    ],'Navigation Mode'),
    ils:lesson('APR · ILS, LOC e GS',699,'Cenário em voo com frequência ILS válida e LOC selecionado, antes da captura e com desvio lateral inicial. HDG e ALT estão ativos.',{source:'LOC'},[
      step('APR',false,{armedLateral:'LOC',armedVertical:'GS'},'LOC e GS estão armados.'),
      step('Interceptar LOC',true,{activeLateral:'LOC',armedLateral:''},'Condição do cenário: inbound antes do FAF a até 15 NM, FAF ativo, desvio LOC válido e proa dentro de 105° do curso. O LOC está ativo e o GS continua armado.'),
      step('Interceptar GS',true,{activeVertical:'GS',armedVertical:''},'Condição do cenário: sinal GS e desvio vertical válidos, CDI abaixo de escala cheia, FAF ou ponto subsequente ativo e sequenciamento habilitado. O GS passa a ativo após a captura lateral.')
    ],'Glideslope Mode'),
    rnav:lesson('APR · RNAV e GP',697,'Aproximação RNAV com guia vertical carregada. A fonte é FMS, o ponto ativo pertence ao plano e estamos antes da interceptação.',{},[
      step('APR',false,{armedLateral:'FMS',armedVertical:'GP'},'O APR arma o FMS e também o GP. O GP armado por si só não garante que exista glidepath utilizável.'),
      step('Capturar lateral',true,{activeLateral:'FMS',armedLateral:''},'A geometria do cenário permite a captura lateral. O GP segue armado.'),
      step('Interceptar GP',true,{activeVertical:'GP',armedVertical:''},'O evento representa aproximação com guia vertical, FAF ou ponto subsequente ativo, desvio vertical válido, CDI abaixo de escala cheia e sequenciamento habilitado.')
    ],'Glidepath Mode'),
    vnav:lesson('VNAV · descida em PATH',688,'Em voo nivelado a 10.000 ft, preseleção em 10.000 ft e segmentação FMS válida. O perfil está habilitado e contém uma restrição AT de 7.000 ft. Sem OBS, SUSP, offset ou dead reckoning.',{activeLateral:'FMS',selectedAlt:10000},[
      step('VNAV',false,{vnavArmed:true},'V em ciano. A preseleção igual à altitude atual impede a saída automática do voo nivelado neste exercício.'),
      step('ALT SEL 6.000 ft',false,{vnavArmed:false,vnavActive:true,armedVertical:'PATH',selectedAlt:6000},'V fica ativo e PATH fica armado. A condição simulada inclui FMS e perfil válidos, trajetória lateral compatível e altitude selecionada abaixo da atual.'),
      step('Interceptar perfil',true,{activeVertical:'PATH',armedVertical:'ALTV'},'A perna de descida e o desvio vertical tornaram-se válidos. V PATH está ativo e ALTV armado para a restrição AT do cenário.')
    ],'VNAV Path Descent Mode'),
    ga:lesson('TO/GA · arremetida acoplada',702,'Em voo numa aproximação carregada com orientação FMS lateral válida para a arremetida. AP e FD acoplados; o AT está desligado.',{activeLateral:'FMS',activeVertical:'GP'},[
      step('TO/GA',false,{activeLateral:'FMS',activeVertical:'GA'},'GA passa a ativo no eixo vertical. Aqui o FMS continua a orientação lateral da arremetida; o AP permanece engajado. A seleção de GA em voo difere da seleção de TO no solo.')
    ],'Go Around Mode'),
    takeoff:lesson('AT · armar e ativar TO',710,'Aeronave em solo, PCL em idle e AT desengajado. O exemplo começa com FD e AP desligados.',{airborne:false,fd:false,ap:false,yd:false,activeLateral:'',activeVertical:''},[
      step('AT',false,{atArmed:'TO'},'TO aparece armado em ciano. Ainda não há AT engajado.'),
      step('Avançar PCL para TO',true,{atArmed:'',atActive:'TO',atEngaged:true},'Ao atingir aproximadamente a metade do curso do PCL até TO, o cenário engaja o AT. TO fica ativo e o servo prossegue em direção à potência de decolagem.'),
      step('AT DISC',false,{atEngaged:false,atActive:''},'AT desengajado pelo piloto. A transição âmbar e o aviso sonoro temporários não são reproduzidos neste exercício.')
    ],'Autothrottle Takeoff Mode'),
    speed:lesson('AT · SPD, CLB e DESC',709,'Em voo com AP/FD em ALT, altitude de cenário 10.000 ft e referência MAN. O exercício apresenta as relações entre o modo vertical e o AT.',{speedRef:'MAN',selectedAlt:10000},[
      step('AT',false,{atEngaged:true,atActive:'SPD'},'Com ALT ativo, o AT ajusta potência para manter a referência de velocidade.'),
      step('FMS/MAN → FMS',false,{speedRef:'FMS'},'A origem da velocidade agora é FMS. O modo do AT continua SPD.'),
      step('Preparar subida',true,{selectedAlt:12000},'Cenário de subida: a preseleção passa de 10.000 para 12.000 ft antes de selecionar FLC.'),
      step('FLC',false,{activeVertical:'FLC',armedVertical:'ALTS',atActive:'CLB'},'A preseleção superior e FLC ativo selecionam CLB no AT.'),
      step('Nivelar em ALT',true,{activeVertical:'ALT',armedVertical:'',atActive:'SPD'},'O instrutor avança a simulação até o nivelamento a 12.000 ft. O AT volta a SPD.'),
      step('Preparar descida',true,{selectedAlt:8000},'Agora a preseleção de 8.000 ft está abaixo da altitude do cenário.'),
      step('FLC',false,{activeVertical:'FLC',armedVertical:'ALTS',atActive:'DESC'},'A preseleção inferior e FLC ativo selecionam DESC no AT.'),
      step('AT DISC',false,{atEngaged:false,atActive:''},'O piloto desengajou o AT, mantendo o FD em FLC. O exercício não reproduz os avisos temporários da desconexão.')
    ],'Autothrottle Modes'),
    atga:lesson('AT · GA em voo',712,'Em voo na aproximação RNAV, FMS lateral e GP ativos, AP e AT engajados. A orientação lateral da arremetida está disponível.',{activeLateral:'FMS',activeVertical:'GP',atEngaged:true,atActive:'SPD',speedRef:'FMS'},[
      step('TO/GA',false,{activeVertical:'GA',atActive:'GA'},'TO/GA com AT engajado em voo seleciona GA no FD e no AT. O AT comanda potência de decolagem para a arremetida.')
    ],'Go Around Mode')
  };
  const ids={'Advanced AFCS':['nav','ils','rnav','vnav','ga'],'Autothrottle':['takeoff','speed','atga']};
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const local={};let current=null,raising=false,baseSignature='',rendered=new Set();
  const base=()=>window.AvionicsApp?.state||local;
  const signature=st=>[st.lateral,st.vertical,st.fd,st.ap,st.yd,st.altitude,st.heading,st.pfds?.pilot?.cdi,st.pfds?.copilot?.cdi].join('|');
  function notify(){
    raising=true;
    try {
      window.dispatchEvent(new CustomEvent('guidance-change',{detail:base().guidance}));
      window.dispatchEvent(new CustomEvent('avionics-change',{detail:base()}));
    }finally{raising=false;}
    for(const view of rendered){if(!view.node.isConnected)rendered.delete(view);else view.paint();}
  }
  function stop(notifyChange=true) {current=null;if(base().guidance)base().guidance.scenarioActive=false;if(notifyChange)notify();}
  window.addEventListener('avionics-change',e=>{
    if(raising||!current)return;
    if(!base().guidance?.scenarioActive||signature(base())!==baseSignature||['mode','reset','target'].includes(e.avionicsAction)||e.detail?.guidanceCancelled)stop(true);
  });
  function start(id) {
    if(!lessons[id])return;
    const lesson=lessons[id];base().guidance={...general,...lesson.initial};baseSignature=signature(base());
    current={id,index:0,feedback:lesson.setup};notify();
  }
  function run(key) {
    if(!current)return;const l=lessons[current.id],next=l.steps[current.index];if(!next)return;
    if(next.key!==key){current.feedback='Essa ação não produz a transição prevista neste ponto. Consulte a instrução do cenário.';notify();return;}
    Object.assign(base().guidance,next.effect);current.feedback=next.note;current.index++;notify();
  }
  function mount(el,name) {
    if(!ids[name])return false;
    if(el._guidanceEnd)el._guidanceEnd();
    const node=document.createElement('div');node.className='gex gguide';el.replaceChildren(node);
    let selection=ids[name].includes(current?.id)?current.id:ids[name][0],manualOpen=false;
    const button=(a,t,extra='')=>'<button type="button" data-gg="'+a+'" '+extra+'>'+esc(t)+'</button>';
    function paint(){
      const l=lessons[selection],active=current?.id===selection, g=active&&base().guidance, idx=active?current.index:0, next=l.steps[idx];
      const fma=g?'<div class="gg-fma"><div><small>AT</small><b>'+esc(g.atActive||'—')+'</b><i>'+esc(g.atArmed||'—')+'</i></div><div><small>LATERAL</small><b>'+esc(g.activeLateral||'—')+'</b><i>'+esc(g.armedLateral||'—')+'</i></div><div><small>ESTADO</small><strong>'+([g.atEngaged?'AT':'',g.ap?'AP':'',g.yd?'YD':''].filter(Boolean).join(' ')||'—')+'</strong></div><div><small>VERTICAL</small><b>'+esc([g.vnavActive?'V':'',g.activeVertical].filter(Boolean).join(' ')||'—')+'</b><i>'+esc([g.vnavArmed?'V':'',g.armedVertical].filter(Boolean).join(' ')||'—')+'</i></div></div>':'';
      const links='<p class="ge-note"><a href="./assets/pilots-guide.pdf#page='+l.p+'" target="_blank" rel="noopener">Pilot’s Guide · p. '+(l.p-20)+' ↗</a></p>';
      node.innerHTML='<div class="ge-top"><div><span class="ge-note">CENÁRIO DIDÁTICO · ANUNCIADORES</span><h2>'+esc(name)+'</h2></div></div><div class="ge-tabs">'+ids[name].map(id=>button('select',lessons[id].title,'data-key="'+id+'" aria-pressed="'+(id===selection)+'"')).join('')+'</div><h3>'+esc(l.title)+'</h3><p>'+esc(l.setup)+'</p>'+fma+(active?'<p class="ge-note">Linha superior em magenta: modo ativo. Linha inferior em ciano: modo armado.'+(g.speedRef?' Referência '+g.speedRef+'.':'')+(g.selectedAlt?' Preseleção do cenário '+g.selectedAlt.toLocaleString('pt-BR')+' ft.':'')+'</p><div class="ge-card"><p class="ge-status" role="status">'+esc(current.feedback)+'</p>'+(next?'<p class="ge-note">'+(next.event?'Evento do instrutor · configura as condições para a transição.':'Controle de treinamento · selecione a tecla indicada.')+'</p><div class="ge-buttons">'+button('action',next.key,'class="ge-primary" data-key="'+esc(next.key)+'"')+'</div>':'<p class="ge-note">Cenário concluído.</p>')+'</div><div class="ge-buttons">'+button('start','Reiniciar cenário')+button('stop','Sair do cenário')+'</div>':'<div class="ge-buttons">'+button('start','Iniciar cenário','class="ge-primary"')+'</div>')+links+(window.ManualApp?'<div class="ge-buttons">'+button('manual',manualOpen?'Fechar manual interativo':'Consultar no manual interativo')+'</div><div class="gg-reader"></div>':'');
      if(manualOpen&&window.ManualApp)ManualApp.mount(node.querySelector('.gg-reader'),'PDF '+l.p);
    }
    function click(e){const b=e.target.closest('[data-gg]');if(!b)return;const cmd=b.dataset.gg;if(cmd==='manual'){manualOpen=!manualOpen;paint();return;}if(cmd==='select'){manualOpen=false;if(selection!==b.dataset.key&&current)stop();selection=b.dataset.key;paint();}else if(cmd==='start')start(selection);else if(cmd==='stop')stop();else if(cmd==='action')run(b.dataset.key);}
    const view={node,paint};rendered.add(view);node.addEventListener('click',click);el._guidanceEnd=()=>{rendered.delete(view);node.removeEventListener('click',click);};paint();
    return {destroy(){el._guidanceEnd();node.remove();}};
  }
  window.GuidanceApp={mount,stop,start,run,lessons,get active(){return current?.id||null;}};
})();
