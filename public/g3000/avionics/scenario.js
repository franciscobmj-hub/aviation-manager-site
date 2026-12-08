/* Instructor-controlled, airborne snapshots. These data never modify radio tuning or the flight plan. */
globalThis.ScenarioApp = (() => {
  "use strict";
  const displays = ["PPFD","MFD","CPFD"];
  const fixingSensors = ["GPS1","GPS2","DME/DME"];
  const sources = [...fixingSensors,"AHRS1","AHRS2","ADC1","ADC2"];
  const seats = ["pilot","copilot"];
  const views = new Set();
  function initial() {
    return {active:false,failedDisplay:null,reversionary:[],failed:{},inhibited:{},requested:{pilot:{adc:1,ahrs:1},copilot:{adc:2,ahrs:2}},difference:"None",pfds:{},comparators:[]};
  }
  const state = initial();
  function usable(key) {
    const enabled=state.active || globalThis.PrimePages?.state?.sensors?.enabled?.[key]!==false;
    return enabled && !state.failed[key] && !state.inhibited[key];
  }
  function other(n) {return n===1?2:1;}
  function chooseSource(kind,n) {return usable(kind+n)?n:usable(kind+other(n))?other(n):null;}
  function derive() {
    state.reversionary = state.failedDisplay ? displays.filter(d=>d!==state.failedDisplay) : [];
    for(const [index,seat] of seats.entries()){
      const adc=chooseSource("ADC",state.requested[seat].adc);
      const ahrs=chooseSource("AHRS",state.requested[seat].ahrs);
      const gps=chooseSource("GPS",index+1);
      const dme=!gps && usable("DME/DME") && (globalThis.GuidePosition?.dmeAvailable()??true);
      const fix=gps?"GPS"+gps:dme?"DME/DME":"DR";
      state.pfds[seat]={adc,ahrs,gps,fix,airDataValid:Boolean(adc),attitudeValid:Boolean(ahrs),headingValid:Boolean(ahrs),annunciations:[]};
    }
    const a=state.pfds.pilot,b=state.pfds.copilot;
    for(const [k,title] of [["adc","ADC"],["ahrs","ATT/HDG"],["gps","GPS"]]){
      if(a[k] && a[k]===b[k]){
        const msg="BOTH ON "+title+a[k];a.annunciations.push(msg);b.annunciations.push(msg);
      } else if(a[k]===2 && b[k]===1){
        a.annunciations.push("USING "+title+"2");b.annunciations.push("USING "+title+"1");
      }
    }
    for(const side of [a,b]){
      if(side.fix==="DME/DME")side.annunciations.push("GPS NOT USED");
      if(side.fix==="DR")side.annunciations.push("UNABLE RNP");
    }
    state.comparators=[];
    for(const [label,type] of [["HDG","AHRS"],["ALT","ADC"]]){
      if(state.failed[type+"1"]||state.failed[type+"2"])state.comparators.push({label,status:"NO COMPARE"});
      else if(state.difference===label)state.comparators.push({label,status:"MISCOMPARE"});
    }
  }
  function notify() {
    derive();
    for(const view of views){
      if(!view.el.isConnected||view.el.parentNode!==view.host){views.delete(view);continue;}
      draw(view);
    }
    if(typeof window!=="undefined")window.dispatchEvent(new CustomEvent("scenario-change",{detail:state}));
  }
  function act(action,value,seat,key) {
    if(action==="start"){if(!state.active){Object.assign(state,initial());state.active=true;}}
    else if(action==="reset"){Object.assign(state,initial());}
    else {
      if(!state.active)return false;
      switch(action){
        case "display":
          if(value!==null&&!displays.includes(value))return false;
          state.failedDisplay=value;break;
        case "source":
          if(!sources.includes(value))return false;
          state.failed[value]=!state.failed[value];break;
        case "inhibit":
          if(!fixingSensors.includes(value))return false;
          state.inhibited[value]=!state.inhibited[value];break;
        case "select":
          if(!seats.includes(seat)||!["adc","ahrs"].includes(key)||![1,2].includes(value)||!usable(key.toUpperCase()+value))return false;
          state.requested[seat][key]=value;break;
        case "difference":
          if(!["None","HDG","ALT"].includes(value))return false;
          state.difference=value;break;
        default:return false;
      }
    }
    notify();return true;
  }
  const n = (tag,cls,text) => {
    const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;
  };
  function btn(group,txt,click,selected=false,disabled=false){
    const b=n("button","avn-key"+(selected?" is-on":""),txt);b.type="button";b.disabled=disabled;
    b.setAttribute("aria-pressed",String(selected));b.addEventListener("click",click);group.append(b);return b;
  }
  function section(root,title){
    const g=n("section","avn-group"); g.append(n("h4","",title));root.append(g);return g;
  }
  function row(g){const r=n("div","avn-row");g.append(r);return r;}
  function note(g,text){g.append(n("p","avn-note",text));}
  function readings(g,fields) {
    const dl=n("dl","avn-values");
    for(const [label,value] of fields){const d=n("div","");d.append(n("dt","",label),n("dd","",value));dl.append(d);}
    g.append(dl);
  }
  function link(g,page,label) {
    const a=n("a","sc-link",label+" · p. "+page);a.href="assets/pilots-guide.pdf#page="+(page+20);a.target="_blank";a.rel="noopener";
    a.addEventListener("click",event=>{
      if(!window.dispatchEvent(new CustomEvent("avionics-reference",{detail:{page},cancelable:true})))event.preventDefault();
    });g.append(a);
  }
  function displayApp(root){
    const g=section(root,"Reversionary Mode · falha única de PDU");
    const controls=row(g);btn(controls,"Três displays disponíveis",()=>act("display",null),!state.failedDisplay,!state.active);
    for(const d of displays)btn(controls,d+" off-line",()=>act("display",d),state.failedDisplay===d,!state.active);
    if(state.failedDisplay){
      readings(g,[["Off-line",state.failedDisplay],["Em reversão",state.reversionary.join(" · ")]]);
      const page=state.failedDisplay==="CPFD"?20:19;
      link(g,page,"Falha de display");
    }else {
      note(g,"Ative a bancada e selecione o display que ficará apagado. Compare os dois sobreviventes com a configuração mostrada no guia.");
      link(g,19,"Configurações após falha");
    }
    note(root,"O cenário considera um único PDU off-line, SDUs operacionais e reversão automática. As configurações com duas falhas e a reversão manual estão descritas nas páginas 19–20.");
  }
  function sensorApp(v,root){
    const tr=row(root);
    for(const tab of ["Position Sensors","ADC / AHRS","Comparator"])btn(tr,tab,()=>{v.tab=tab;draw(v);},tab===v.tab);
    if(v.tab==="Position Sensors"){
      const g=section(root,"Position fixing · cenário em rota");
      const rep = state.pfds.pilot;
      readings(g,[["PFW1",rep.fix],["PFW2",state.pfds.copilot.fix]]);
      for(const id of fixingSensors){
        const r=row(g),st=state.inhibited[id]?"Inhibited":state.failed[id]?"Unavailable":rep.fix===id?"Used (PFW1)":"Ready";
        r.append(n("span","sc-src",id+" · "+st));
        btn(r,state.inhibited[id]?"Enable "+id:"Inhibit "+id,()=>act("inhibit",id),false,!state.active);
        btn(r,state.failed[id]?"Restaurar "+id:"Indisponibilizar "+id,()=>act("source",id),Boolean(state.failed[id]),!state.active);
      }
      const p=section(root,"Indicações do cenário");note(p,rep.annunciations.join(" · ")||"GPS1 e GPS2 válidos. Cada lado utiliza seu receptor preferencial neste cenário.");
      note(p,"Com os dois GPS indisponíveis, existe geometria DME/DME nesta amostra. Se essa fonte também ficar indisponível, o caso em rota parte de uma posição anterior conhecida e passa a DR.");
      link(p,447,"Inibição e fonte em uso");link(p,454,"Prioridade dos modos de posição");
    }else if(v.tab==="ADC / AHRS"){
      const g=section(root,"Sensors · seleção por lado");
      const seatButtons=row(g);for(const side of seats)btn(seatButtons,side==="pilot"?"PFW1 · Pilot":"PFW2 · Copilot",()=>{v.seat=side;draw(v);},v.seat===side);
      const side=state.pfds[v.seat],req=state.requested[v.seat];
      for(const [key,label] of [["adc","ADC"],["ahrs","AHRS"]]){
        const r=row(g);r.append(n("span","sc-src",label+" usado · "+(side[key]||"—")));
        for(const number of [1,2])btn(r,"Selecionar "+label+number,()=>act("select",number,v.seat,key),req[key]===number,!state.active||!usable(label+number));
      }
      const loss=section(root,"Bancada · disponibilidade das fontes");
      const r=row(loss);for(const id of ["ADC1","ADC2","AHRS1","AHRS2"])btn(r,(state.failed[id]?"Restaurar ":"Falha ")+id,()=>act("source",id),Boolean(state.failed[id]),!state.active);
      note(loss,side.annunciations.join(" · ")||"Fontes primárias do lado disponíveis.");
      note(loss,"No cenário em voo, o outro canal atende à falha de uma fonte. A perda dos dois canais de uma categoria invalida as indicações correspondentes nesta bancada de dois canais.");
      link(loss,116,"Seleção e comparação");link(loss,117,"Mensagens do sensor");
    }else {
      const g=section(root,"Comparator · amostras de dois sensores");
      const d=row(g);
      for(const [key,caption] of [["None","Valores coincidentes"],["HDG","Diferença HDG · 9°"],["ALT","Diferença ALT · 300 ft"]]){
        btn(d,caption,()=>act("difference",key),state.difference===key,!state.active);
      }
      readings(g,[["Heading 1",state.failed.AHRS1?"—":"045°"],["Heading 2",state.failed.AHRS2?"—":state.difference==="HDG"?"054°":"045°"],
        ["Altitude 1",state.failed.ADC1?"—":"8000 FT"],["Altitude 2",state.failed.ADC2?"—":state.difference==="ALT"?"8300 FT":"8000 FT"]]);
      const r=row(g);
      if(!state.comparators.length)r.append(n("span","sc-norm","Sem annunciations de comparação."));
      for(const item of state.comparators)r.append(n("strong",item.status==="MISCOMPARE"?"sc-amber":"sc-white",item.label+" · "+item.status));
      note(g,"Amostras estáticas. Um par disponível que difere além do limiar gera indicação âmbar. A perda de pelo menos uma referência gera indicação branca de comparação indisponível.");
      link(g,116,"Tabela de comparadores");
    }
    note(root,"Esta bancada representa GPS, DME/DME e dois canais de ADC/AHRS. A navegação estimada, o receptor de standby e as transições de precisão e integridade exigem os modelos do equipamento.");
  }
  function draw(v){
    const root=n("div","avn-body sc-body");
    const control=section(root,"Bancada de instrutor");
    const r=row(control);
    if(!state.active)btn(r,"Iniciar cenário",()=>act("start"));
    else btn(r,"Encerrar e restaurar normal",()=>act("reset"));
    note(control,state.active?"Cenário de estudo ativo. As alterações aparecem no painel até a restauração.":"Painel em configuração normal. Inicie o cenário para alterar a disponibilidade dos displays e sensores.");
    if(v.name==="Sensor Status")sensorApp(v,root);else displayApp(root);
    v.el.replaceChildren(root);
  }
  function mount(host,name){
    if(!host||!["Sensor Status","Reversionary Mode"].includes(name))return false;
    for(const v of views)if(v.host===host||!v.el.isConnected)views.delete(v);
    const el=n("div","avn");host.replaceChildren(el);
    const v={host,el,name,seat:"pilot",tab:"Position Sensors"};views.add(v);draw(v);return true;
  }
  derive();
  return Object.freeze({mount,act,state,refresh:notify});
})();
