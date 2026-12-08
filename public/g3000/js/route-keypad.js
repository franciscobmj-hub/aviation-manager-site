// G3000 PRIME, Route Entry Keypad. All geometry and database reads stay in the simulator.
window.RouteKeypad=(()=>{
  'use strict';
  const suite=()=>window.FlightSuite;
  const published=w=>w?.ident||w?.offsetLabel||w?.id||'';
  const located=w=>w&&!w.discontinuity&&Number.isFinite(w.lat)&&Number.isFinite(w.lon);
  const same=(a,b)=>a&&b&&Math.abs(a.lat-b.lat)<.00002&&Math.abs(a.lon-b.lon)<.00002;
  const norm=s=>String(s??'').trim().toUpperCase();
  const fail=s=>{throw Error(s);};
  function hash(text){
    let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);
    return (h>>>0).toString(36).toUpperCase();
  }
  function pointFor(p){
    if(!located(p))return null;
    return {...p,...suite().projectGeo(p.lat,p.lon)};
  }
  function candidates(query,options={},exact=false){
    const q=norm(query),origin=options.origin||suite().state().position;
    const source=options.choices?options.choices:[
      ...suite().searchWaypoints(q,32),
      ...(q?window.BrNav?.searchFixes?.(q,150)||[]:[])
    ];
    const found=[];
    for(const raw of source){
      if(!located(raw)||raw.coded&&!options.choices||options.mode==='airport'&&raw.type!=='Airport')continue;
      const p=pointFor(raw),id=published(p);
      if(exact?id!==q&&p.id!==q:q&&!id.includes(q)&&!norm(p.name).includes(q)&&!norm(p.city).includes(q))continue;
      const duplicate=found.find(w=>published(w)===id&&same(w,p)&&
        ((w.type==='Airport')===(p.type==='Airport'))&&(!w.section||!p.section||w.section+w.subsection===p.section+p.subsection));
      if(duplicate){if(p.section&&!duplicate.section)Object.assign(duplicate,p);continue;}
      found.push(p);
    }
    found.sort((a,b)=>Number(published(b)===q)-Number(published(a)===q)||suite().courseDistance(origin,a).distance-suite().courseDistance(origin,b).distance);
    for(const p of found){
      if(options.choices||p.coded||p.entryPoint)continue;
      const canonical=suite().lookupWaypoint(p.id);
      if(canonical&&same(canonical,p)&&(!p.section||!canonical.section||p.section+p.subsection===canonical.section+canonical.subsection))continue;
      if(!canonical&&found.filter(w=>published(w)===published(p)).length===1)continue;
      const ident=published(p);
      p.id='WP'+hash([ident,p.region,p.section,p.subsection,p.lat,p.lon].join('|'));p.ident=ident;p.offsetLabel=ident;p.entryPoint=true;
    }
    return found;
  }
  const training=()=>suite().airwayCatalog();
  function names(id){
    return [...new Set([...Object.entries(training()).filter(([,w])=>w.includes(id)).map(([name])=>name),...window.BrAirways?.names(id)||[]])];
  }
  function exits(airway,entry){
    return training()[airway]?.filter(id=>id!==entry)||window.BrAirways?.exits(airway,entry)||[];
  }
  function segment(airway,entry,exit){
    const way=training()[airway];
    if(!way)return window.BrAirways.segment(airway,entry,exit).map(pointFor);
    const start=way.indexOf(entry),end=way.indexOf(exit);
    if(start<0||end<0||start===end)fail('Saída indisponível nesta aerovia.');
    const legs=way.slice(Math.min(start,end),Math.max(start,end)+1);if(end<start)legs.reverse();
    return legs.map(id=>suite().lookupWaypoint(id));
  }
  function degrees(value,width,limit){
    const [digits,fraction]=value.split('.');
    if(!/^\d+$/.test(digits)||digits.length>width+2||fraction!==undefined&&!/^\d{1,2}$/.test(fraction))return NaN;
    const group=fraction===undefined?digits.padEnd(width+2,'0'):digits.padStart(width+2,'0');
    const minutes=Number(group.slice(width)+(fraction?'.'+fraction:'')),result=Number(group.slice(0,width))+minutes/60;
    // Degrees alone occupy the degrees field, including one-digit entries.
    if(fraction===undefined&&digits.length<width)return Number(digits);
    return minutes<60&&result<=limit?result:NaN;
  }
  function latlon(text){
    const n='(\\d{1,5}(?:\\.\\d{1,2})?)';
    for(const [pattern,order] of [
      ['([NS])'+n+'/?([EW])'+n,[1,2,3,4]], [n+'([NS])/?'+n+'([EW])',[2,1,4,3]],
      ['([NS])'+n+'/'+n+'([EW])',[1,2,4,3]],[n+'([NS])/([EW])'+n,[2,1,3,4]]
    ]){
      const m=new RegExp('^'+pattern+'$').exec(text);if(!m)continue;
      const [ns,lat,ew,lon]=order.map(i=>m[i]),a=degrees(lat,2,90),b=degrees(lon,3,180);
      if(!Number.isFinite(a+b)||a>90||b>180)fail('Latitude ou longitude inválida.');
      return {lat:a*(ns==='S'?-1:1),lon:b*(ew==='W'?-1:1)};
    }
    return null;
  }
  const rad=Math.PI/180;
  function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function normal(p,bearing){
    const l=p.lon*rad,a=p.lat*rad,h=bearing*rad;
    const origin=[Math.cos(a)*Math.cos(l),Math.cos(a)*Math.sin(l),Math.sin(a)];
    const north=[-Math.sin(a)*Math.cos(l),-Math.sin(a)*Math.sin(l),Math.cos(a)],east=[-Math.sin(l),Math.cos(l),0];
    return cross(origin,north.map((v,i)=>v*Math.cos(h)+east[i]*Math.sin(h)));
  }
  function intersection(a,ah,b,bh){
    const vec=cross(normal(a,ah),normal(b,bh)),len=Math.hypot(...vec);
    if(len<1e-8)fail('Radiais paralelas ou coincidentes.');
    for(const sign of [1,-1]){
      const [x,y,z]=vec.map(v=>v/len*sign),p=pointFor({lat:Math.atan2(z,Math.hypot(x,y))/rad,lon:Math.atan2(y,x)/rad,national:true});
      const ahead=(ref,hdg)=>{const v=suite().courseDistance(ref,p);return v.distance>.01&&Math.abs((v.bearing-hdg+540)%360-180)<.3;};
      if(ahead(a,ah)&&ahead(b,bh))return p;
    }
    fail('Não há interseção à frente das duas referências.');
  }
  function userWaypoint(token,resolve,previous){
    let pos=latlon(token);
    if(!pos&&token.includes('/')){
      let parts=token.split('/');
      const bearingPattern=/^\d{1,3}(?:\.\d)?T?$/;
      const splitPair=part=>/^([A-Z0-9]{1,6}?)(\d{3}(?:\.\d)?T?)$/.exec(part)?.slice(1);
      if(parts.length===2){
        const first=splitPair(parts[0]),second=splitPair(parts[1]);
        if(first)parts=second?[...first,...second]:[...first,parts[1]];
      }
      const radial=(value,w)=>{
        if(!bearingPattern.test(value)||parseFloat(value)>360)fail('Radial fora do intervalo 000–360.');
        return (parseFloat(value)+(value.endsWith('T')?0:w.magneticVariation??suite().state().magneticVariation)+360)%360;
      };
      if(parts.length===3||parts.length===4){
        const a=parts[0]?resolve(parts[0]):previous;if(!a)fail('Selecione o waypoint de referência.');
        const ah=radial(parts[1],a);
        if(parts.length===3){
          if(!/^\d{1,4}(?:\.\d)?$/.test(parts[2]))fail('Distância inválida.');
          pos=suite().moveNational(a,ah,Number(parts[2]));
        }else{
          const b=resolve(parts[2]);pos=intersection(a,ah,b,radial(parts[3],b));
        }
      }
    }
    if(!pos)return null;
    let id,used,serial=0;
    do{
      id='U'+hash([token,pos.lat.toFixed(6),pos.lon.toFixed(6),serial++].join('|')).padStart(4,'0').slice(-4);
      used=suite().lookupWaypoint(id);
    }while(used&&(!used.user||used.name!==token||!same(used,pos)));
    return pointFor({id,name:token,user:true,entryPoint:true,type:'User',national:true,lat:pos.lat,lon:pos.lon});
  }
  function liveRecord(){
    const s=suite().state(),p=s.mod||{...s,proc:s.procedures,holds:s.hold,leg:s.activeLeg};
    return {route:[...p.route],waypoints:s.points.filter(w=>p.route.includes(w.id)),proc:p.proc||{},holds:p.holds||{},
      airways:p.airways||[],airportRunways:p.airportRunways||{},headings:p.headings||{},constraints:p.constraints||{},
      legRestrictions:p.legRestrictions||{},flyOver:p.flyOver||{},parallelOffset:p.parallelOffset};
  }
  function getRecord(o){
    const p=o.readRecord?o.readRecord():o.slot!=null?window.NativeSDU.standbyPlan(o.slot):liveRecord();
    return p||{route:[],waypoints:[]};
  }
  function insertAt(p,o){
    if(p.route.length<2||o.create)return 0;
    const ref=o.ref||p.proc?.Arrival?.fixes?.[0]||p.proc?.Approach?.fixes?.[0]||p.route.at(-1);
    const i=p.route.indexOf(ref)+(o.side==='after'?1:0);
    if(!p.route.includes(ref)||i<1||i>=p.route.length)fail('Selecione uma posição entre origem e destino.');
    const a=p.route[i-1],b=p.route[i];
    if(Object.values(p.proc||{}).some(proc=>proc.fixes.includes(a)&&proc.fixes.includes(b))||
      (p.airways||[]).some(s=>s.legs.includes(a)&&s.legs.includes(b))||p.parallelOffset)
      fail('Selecione uma posição fora do procedimento, aerovia ou offset.');
    if(p.proc?.Approach?.coded&&p.proc.Approach.fixes.at(-1)===a&&b===p.route.at(-1))fail('A inserção após a última perna da aproximação é indisponível.');
    return i;
  }
  function offsetRoute(record,token){
    const m=/^([A-Z0-9]{1,9})\/?([+-])(\d{1,3})$/.exec(token);
    if(!m)return null;
    const dir=m[2]==='-'?-1:1,nm=Number(m[3]);if(!nm)fail('O offset deve ser de 1 a 999 NM.');
    const wpts=new Map(record.waypoints.map(w=>[w.id,w])),at=record.route.findIndex(id=>published(wpts.get(id))===m[1]);
    if(at<0)fail('O fixo de referência precisa constar no plano.');
    let left=nm,from=wpts.get(record.route[at]);
    for(let i=at+dir;i>=0&&i<record.route.length;i+=dir){
      const to=wpts.get(record.route[i]);if(!located(from)||!located(to)||from.coded||to.coded||record.headings?.[to.id])break;
      const leg=suite().courseDistance({...from,national:true},to);
      if(Math.abs(left-leg.distance)<.001)fail('O offset coincide com um waypoint do plano.');
      if(left<leg.distance){
        const w=pointFor({...suite().moveNational(from,leg.bearing,left),id:'AT'+hash(token+from.id+to.id),offsetRef:record.route[at],offsetNm:nm*dir,offsetLabel:token,name:token,type:'Along Track Offset',entryPoint:true,calculated:true,national:true});
        const index=dir>0?i:i+1;insertAt(record,{ref:record.route[index],side:'before'});
        if(record.route.includes(w.id))fail('O offset já integra o plano.');
        record.route.splice(index,0,w.id);record.waypoints.push(w);return w;
      }
      left-=leg.distance;from=to;
    }
    fail('O offset precisa estar entre fixos com trajetória definida.');
  }
  function prepare(text,o={},allowPending=false){
    const base=getRecord(o),expected=[...base.route],create=!!o.create||base.route.length<2;
    let record=create?{route:[],waypoints:[],proc:{},holds:{},constraints:{},airways:[]}:structuredClone(base);
    record.waypoints||=[];record.airways||=[];
    let i=insertAt(record,o),last=record.waypoints.find(w=>w.id===record.route[i-1]),pending='',arrival=null;
    const details=[],added=[],segments=[],tokens=norm(text).split('*');
    const origin=create&&base.route.length===1?(base.waypoints||[]).find(w=>w.id===base.route[0])||suite().lookupAirport(base.route[0]):null;
    if(origin){record.route.push(origin.id);record.waypoints.push(origin);last=origin;i=1;}
    if(tokens.some(t=>!t)||!tokens.length)fail('Complete a entrada antes de confirmar.');
    const resolve=id=>{
      const chosen=o.picks?.get?.(id),matches=chosen?[chosen]:candidates(id,{origin:last||undefined},true);
      if(!matches.length)fail('Waypoint não encontrado: '+id);
      return matches[0];
    };
    function append(w,first=false){
      if(!located(w))fail('O waypoint não tem uma posição disponível.');
      w={...w,entryPoint:w.entryPoint||false};
      if(first&&last&&published(w)===published(last)&&same(w,last))return last;
      const stored=record.waypoints.find(p=>p.id===w.id);
      if(record.route.includes(w.id)||stored&&!same(stored,w)){
        const ident=published(w);let n=1,id;
        do{id='WP'+hash(w.id+'|'+w.lat+'|'+w.lon+'|'+n++);}while(record.route.includes(id));
        w={...w,id,ident,offsetLabel:ident,entryPoint:true};
      }
      record.route.splice(i++,0,w.id);record.waypoints.push(w);added.push(w);last=w;return w;
    }
    function extend(airway,exit){
      const entry=last,legs=segment(airway,published(entry),exit);
      if(!same(entry,legs[0])||legs.length<2)fail('A entrada da aerovia não corresponde ao waypoint escolhido.');
      const ids=[entry.id];
      for(const leg of legs.slice(1)){
        let w=leg;
        const registered=suite().lookupWaypoint(w.id);
        if(!registered||!same(w,registered)){
          const selected=candidates(w.id,{},true).find(p=>same(p,w)&&(!w.section||!p.section||w.section+w.subsection===p.section+p.subsection));
          if(selected)w=selected;
          else if(registered)w={...w,ident:w.id,offsetLabel:w.id,id:'WP'+hash([w.id,w.region,w.section,w.lat,w.lon].join('|')),entryPoint:true};
        }
        ids.push(append(w).id);
      }
      const s={name:airway,entry:ids[0],exit:ids.at(-1),legs:ids,inserted:ids.slice(1)};
      if(!training()[airway])s.cycle=window.BrAirways.cycle();
      record.airways.push(s);segments.push(s);details.push(airway+' · '+legs.map(published).join(' → '));
    }
    for(const [n,t] of tokens.entries()){
      if(pending){
        const ends=exits(pending,published(last));
        if(ends.includes(t)){extend(pending,t);pending='';continue;}
        const joins=ends.filter(id=>names(id).includes(t));
        if(!joins.length)fail('Saída ou conexão indisponível em '+pending+': '+t);
        if(joins.length>1)fail('As aerovias têm várias interseções. Digite o fixo de transição.');
        extend(pending,joins[0]);pending=t;continue;
      }
      if(last&&names(published(last)).includes(t)){pending=t;continue;}
      const star=/^([A-Z0-9]{4})\.([A-Z0-9]+)\.([A-Z0-9 -]+)\.(NONE|\d{2}[LRC]?)$/.exec(t);
      if(star){
        if(n!==tokens.length-1)fail('A chegada deve encerrar a entrada.');
        const [,airport,transition,name,rwy]=star,runway=rwy==='NONE'?'':rwy;
        if(create&&record.route.at(-1)!==airport)append(resolve(airport));
        if(record.route.at(-1)!==airport)fail('O aeroporto da chegada deve corresponder ao destino.');
        const opts=window.BrCifp.variants(window.BrNav.procedures(airport),'STAR',runway).filter(v=>v.name.replace(/\s/g,'')===name.replace(/\s/g,'')&&
          (v.transition===transition||transition==='NONE'&&!v.transition)&&(runway||!v.runway||v.runway==='ALL'));
        if(opts.length!==1)fail('Selecione uma chegada, transição e pista inequívocas da base carregada.');
        arrival={...opts[0],type:'Arrival',airport,runway};
        record=suite().editCodedStandby(record,'Arrival',arrival);details.push('STAR '+name+' · '+arrival.legs.map(l=>l.fix||l.path).join(' → '));continue;
      }
      if(/^[A-Z0-9]+\/?[+-]\d+$/.test(t)){
        const w=offsetRoute(record,t);added.push(w);details.push(w.offsetLabel);continue;
      }
      const u=userWaypoint(t,resolve,last);
      if(u)details.push(u.name+' · '+u.lat.toFixed(4)+', '+u.lon.toFixed(4));
      append(u||resolve(t),n===0&&(!create||!!origin));
    }
    if(pending&&!allowPending)fail('Selecione a saída da aerovia '+pending+'.');
    if(create&&!allowPending){
      const first=record.waypoints.find(w=>w.id===record.route[0]),end=record.waypoints.find(w=>w.id===record.route.at(-1));
      if(record.route.length<2||first?.type!=='Airport'||end?.type!=='Airport')fail('Comece na origem e termine no aeródromo de destino.');
    }
    suite().checkPlanCapacity(record,base);
    return {record,expected,arrival,create,pending,last,details,added,segments,selected:added.at(-1)?.id};
  }
  function save(result,o){
    if(JSON.stringify(getRecord(o).route)!==JSON.stringify(result.expected))fail('O plano mudou. Confira a entrada novamente.');
    if(o.onRoute)o.onRoute(result.record);
    else if(o.slot!=null){
      if(!window.NativeSDU.writeStandby(o.slot,result.record))fail('Não foi possível atualizar o plano standby.');
    }else suite().control('routeEntry',result);
  }
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const button=(cmd,label,cls='',disabled=false)=>'<button type="button" data-rk="'+escape(cmd)+'" class="'+cls+'"'+(cmd==='back'?' data-sdu-back aria-label="Back"':'')+(disabled?' disabled':'')+'>'+escape(label)+'</button>';
  const openings=new WeakMap();
  function open(host,options={}){
    if(!host?.append)throw Error('Tela SDU indisponível.');
    openings.get(host)?.();
    const o={mode:'route',...options,picks:new Map()},route=o.mode==='route';
    const shell=document.createElement('section');shell.className='route-kp';shell.setAttribute('role','dialog');shell.setAttribute('aria-modal','true');
    if(route&&!o.create){
      const p=getRecord(o);
      if(p.route.length){
        const i=insertAt(p,o),points=(p.waypoints||[]),from=points.find(w=>w.id===p.route[i-1]),to=points.find(w=>w.id===p.route[i]);
        if(located(from)&&located(to)){
          const leg=suite().courseDistance({...from,national:true},to);
          o.origin=suite().moveNational(from,leg.bearing,leg.distance/2);
        }else if(located(from))o.origin=from;
      }
    }
    const positioned=getComputedStyle(host).position==='static',oldPosition=host.style.position;
    if(positioned)host.style.position='relative';
    const title=o.title||(route?'Insert Waypoint or Route':o.mode==='airport'?'Select Airport':'Select Waypoint');
    shell.setAttribute('aria-label',title);host.append(shell);shell.tabIndex=-1;
    const base=route?getRecord(o):null;
    let input=base?.route.length===1?base.route[0]+'*':'',tab='',items=[],review=null,message='',keepOpen=false,active=true;
    let suggestion='',lastResult=null;
    function close(done,silent=false){
      if(!active)return;active=false;openings.delete(host);shell.remove();if(positioned)host.style.position=oldPosition;if(!silent){if(done)o.onDone?.(lastResult);else o.onCancel?.();o.onClose?.();}
    }
    openings.set(host,()=>close(false,true));
    function current(){return input.split('*').at(-1)||'';}
    function setCurrent(text){input=input.slice(0,input.length-current().length)+text;}
    function getHints(){
      const t=current(),ctx=input.split('*').slice(0,-1);
      if(route&&ctx.length){
        try{
          const p=prepare(ctx.join('*'),o,true),id=published(p.last);
          if(p.pending)return exits(p.pending,id).filter(x=>x.startsWith(t));
          const airways=names(id).filter(x=>x.startsWith(t));if(t&&airways.length)return airways;
        }catch{ /* Incomplete manual entries have no contextual FastFind. */ }
      }
      return t?candidates(t,o).map(published).filter(id=>id.startsWith(t)):[];
    }
    function render(){
      if(!active)return;
      const ed=shell.querySelector('input'),scroll=shell.querySelector('.rk-list')?.scrollTop||0;
      const wasTyping=ed===document.activeElement,start=ed?.selectionStart,end=ed?.selectionEnd;
      const t=current(),exact=t&&!tab?candidates(t,o,true):[],hint=tab?'':getHints()[0]||'';
      suggestion=hint.startsWith(t)&&hint!==t?hint:'';
      const head=button('back','‹ Back')+'<h3>'+escape(tab==='duplicates'?'Waypoint Duplicates':tab==='find'?'Find Waypoint':tab==='review'?'Review Route Entry':title)+'</h3>';
      let body='';
      if(tab==='find'||tab==='duplicates'){
        body='<div class="rk-list">'+(items.map((w,j)=>'<button type="button" data-rk="pick:'+j+'"><strong>'+escape(published(w))+'</strong> '+escape([w.type||w.section,w.name,w.region,w.scope].filter(Boolean).join(' · '))+'<small>'+w.lat.toFixed(4)+'°, '+w.lon.toFixed(4)+'°</small></button>').join('')||'<p>Nenhum waypoint encontrado.</p>')+'</div>';
      }else if(tab==='review'){
        body='<div class="rk-list"><p>'+escape(review.record.route.map(id=>published(review.record.waypoints.find(w=>w.id===id))||id).join(' → '))+'</p>'+review.details.map(x=>'<p>'+escape(x)+'</p>').join('')+'</div>'+button('accept',review.arrival?'OK · Load Arrival':review.added.some(w=>w.user)?'Create / Load':'Load','rk-enter');
      }else{
        const layout=window.PrimePages?.state?.setup?.keyboard,abc=['Alphabetical','ABC'].includes(layout);
        const rows=abc?['1234567890','ABCDEFGHIJ','KLMNOPQRST','UVWXYZ']:['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM'];
        body='<div class="rk-top">'+button(exact.length>1?'duplicates':'find',exact.length>1?'Select Duplicate':'Find')+
          '<label><input aria-label="Route Entry Field" autocomplete="off" autocorrect="off" spellcheck="false" value="'+escape(input)+'" maxlength="512">'+
          '<small>'+escape(suggestion?'FastFind · '+suggestion:o.picks.get(t)?.name||'')+'</small></label>'+button('erase','⌫')+'</div>'+
          '<div class="rk-keys">'+rows.map(r=>'<div>'+[...r].map(c=>button('char:'+c,c)).join('')+'</div>').join('')+'</div>'+
          '<div class="rk-bottom">'+(route?button('char:/','/')+button('char:.','.')+button('star','* Route')+button('char:-','−')+button('char:+','+'):'')+button('enter','↵ Enter','rk-enter',!input&&o.mode!=='route')+'</div>';
      }
      shell.innerHTML='<header>'+head+'</header>'+body+(message?'<p role="status" class="rk-msg">'+escape(message)+'</p>':'');
      if(tab)shell.querySelector('.rk-list').scrollTop=scroll;
      if(!tab&&wasTyping){const n=shell.querySelector('input');n.focus({preventScroll:true});n.setSelectionRange(Math.min(start??input.length,input.length),Math.min(end??input.length,input.length));}
    }
    function apply(){
      save(review,o);lastResult=review;
      suite().storeEntryUsers(review.added);
      if(!keepOpen){close(true);return;}
      if(o.side==='after'&&review.last)o.ref=review.last.id;
      input=published(review.last)+(review.pending?'*'+review.pending:'')+'*';
      if(review.last)o.picks.set(published(review.last),review.last);
      tab='';review=null;message=o.slot!=null?'Segmento no plano standby.':'Segmento inserido em MOD.';
    }
    function finish(star){
      if(!input&&lastResult&&!star){close(true);return;}
      if(input.endsWith('*')){
        if(star)return;
        if(lastResult&&input===published(lastResult.last)+'*'){close(true);return;}
        fail('Complete a entrada ou apague o último *.');
      }
      if(!input)fail('Digite um identificador.');
      if(suggestion&&!candidates(current(),o,true).length)setCurrent(suggestion);
      if(!route){
        const id=norm(input),w=o.picks.get(id)||candidates(id,o,true)[0];
        if(!w)fail('Selecione um waypoint cadastrado.');
        const picked=o.choices?w:suite().registerEntryPoint(w);o.onSelect?.(picked.id,picked);close(true);return;
      }
      const result=prepare(input,o,star);
      if(star&&(result.create||(!result.added.length&&!result.arrival))){
        input+='*';message=result.pending?'Selecione a saída ou a próxima aerovia.':'';return;
      }
      if(!result.added.length&&!result.arrival&&!result.create){close(true);return;}
      keepOpen=star;review=result;
      if(result.arrival||result.details.length&&(o.slot!=null||!suite().state().mod)){tab='review';return;}
      apply();
    }
    function act(cmd){
      message='';
      try{
        if(cmd==='back'){if(tab){tab='';review=null;}else{close(false);return;}}
        else if(cmd==='confirm-hint'&&suggestion)setCurrent(suggestion);
        else if(cmd==='find'||cmd==='duplicates'){tab=cmd;items=candidates(current(),o,cmd==='duplicates');}
        else if(cmd.startsWith('pick:')){const w=items[Number(cmd.slice(5))];o.picks.set(published(w),w);setCurrent(published(w));tab='';}
        else if(cmd==='erase')input=input.slice(0,-1);
        else if(cmd.startsWith('char:'))input=(input+cmd.slice(5)).slice(0,512);
        else if(cmd==='enter'||cmd==='star')finish(cmd==='star');
        else if(cmd==='accept')apply();
      }catch(e){message=e.message;tab=tab==='review'?'':tab;}
      render();
    }
    shell.addEventListener('click',e=>{const k=e.target.closest('[data-rk]');if(k)act(k.dataset.rk);});
    shell.addEventListener('input',e=>{if(e.target.tagName==='INPUT'){input=norm(e.target.value).replace(/[^A-Z0-9*./+ -]/g,'');message='';render();}});
    shell.addEventListener('keydown',e=>{
      let action='';
      if(e.key==='Escape')action='back';
      else if(e.key==='Enter')action=tab==='review'?'accept':tab?'':'enter';
      else if(!tab&&e.key==='Tab'&&suggestion&&!e.shiftKey)action='confirm-hint';
      else if(!tab&&e.key==='*')action='star';
      else if(!tab&&e.target.tagName!=='INPUT'&&e.key==='Backspace')action='erase';
      else if(!tab&&e.target.tagName!=='INPUT'&&/^[a-z0-9./+\-]$/i.test(e.key)&&!e.ctrlKey&&!e.metaKey)action='char:'+e.key.toUpperCase();
      e.stopPropagation();
      if(action){e.preventDefault();act(action);}
    });
    render();if(o.focus!==false)shell.focus({preventScroll:true});return ()=>close(false,true);
  }
  return {open,prepare,candidates};
})();
