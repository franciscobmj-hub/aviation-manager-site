(() => {
  'use strict';
  const defaults=()=>({svt:'Off',wind:'Off',fpm:false,horizonHeading:false,fdFormat:'Single Cue',fdSelected:'Single Cue',speedError:false,accelCaret:false,runwayLocator:false,metersOverlay:false,fpaMode:'Off',fpa:0,angle:false,hsiMap:false,orientation:'Heading',cdi:true,signs:true,cdiSync:false});
  const data={PPFD:defaults(),CPFD:defaults()};
  const seatId=id=>['CPFD','SDU2'].includes(id)?'CPFD':'PPFD';
  const refs={'PFD Menu':56,'PFD Settings':97,'HSI Settings':108,'Wind':119,'Wind Scenario':119};
  function config(id){return data[seatId(id)];}
  function setFlightDirector(display,format){
    if(!['Single Cue','Dual Cue','Flight Path'].includes(format))return false;
    config(display).fdSelected=format;
    const flightPath=Object.values(data).some(cfg=>cfg.fdSelected==='Flight Path');
    for(const cfg of Object.values(data)){
      cfg.fdFormat=flightPath?'Flight Path':cfg.fdSelected;
      cfg.fpm=cfg.svt!=='Off'||cfg.fdFormat==='Flight Path';
    }
    return true;
  }
  function mount(host,name,display){
    const {key,keys,line,field,esc}=DeckUI,side=seatId(display),seat=side==='CPFD'?'copilot':'pilot';
    const cfg=config(display);let section='Synthetic Vision',msg='';
    const sections=['Synthetic Vision','Flight Director','Flight Path Angle','Horizon Heading','Other Settings'];
    const navButton=(label,target=label)=>key(label,'open:'+target);
    const pair=(label,items,current,cmd)=>'<h4>'+esc(label)+'</h4>'+keys(items.map(i=>key(i,cmd+':'+i,i===current)));
    function view(){
      if(name==='PFD Menu')return keys([navButton('EIS Display Mode'),key('CDI · '+AvionicsApp.state.pfds[seat].cdi,'cycleCDI'),key('SUSP','susp',Boolean(FlightSuite.state().suspended)),navButton('Bearing Pointers','Navigation'),navButton('Speed Bugs'),navButton('Timers & Messages'),navButton('Minimums'),navButton('HSI Settings'),navButton('Sensors','Sensor Status'),navButton('PFD Settings')]);
      if(name==='HSI Settings')return keys([key('HSI Map','hsiMap',cfg.hsiMap),key('CDI','cdi',cfg.cdi)])+pair('Orientation',['Heading','Track'],cfg.orientation,'orientation')+navButton('Bearing Pointers','Navigation');
      if(name==='Wind')return pair('Wind Data',['Off','Option 1','Option 2','Option 3'],cfg.wind,'wind')+navButton('Vento do cenário','Wind Scenario');
      if(name==='Wind Scenario'){const f=FlightDeck.state;return field('dir','Direção de onde vem · °T',f.windDirection??0,'number','min="0" max="360" step="1"')+field('speed','Velocidade · kt',f.windSpeed??0,'number','min="0" max="80" step="1"')+key('Aplicar vento','applyWind');}
      const tabs='<nav class="native-tabs">'+sections.map(k=>key(k,'section:'+k,k===section)).join('')+'</nav>';
      if(section==='Synthetic Vision')return tabs+pair('Synthetic Vision',['Off','On'],cfg.svt==='Off'?'Off':'On','svt')+key('Airport Signs','signs',cfg.signs)+'<p class="native-note">Relevo e pista de treino gerados a partir da posição e atitude do cenário.</p>';
      if(section==='Flight Director')return tabs+pair('Mode',['Single Cue','Dual Cue','Flight Path'],cfg.fdFormat,'fdFormat')+line('Flight Path Marker',cfg.fpm?'On':'Off');
      if(section==='Horizon Heading')return tabs+key('Horizon Heading','horizonHeading',cfg.horizonHeading);
      if(section==='Flight Path Angle')return tabs+pair('Reference',['Off','Auto','Manual'],cfg.fpaMode,'fpaMode')+(cfg.fpaMode==='Manual'?field('fpa','Flight Path Angle · °',cfg.fpa,'number','min="-10" max="10" step=".1"')+key('Enter','setFpa'):'');
      return tabs+keys([navButton('Altimeter Settings','Altimeter'),navButton('Wind'),key('CDI Sync','cdiSync',cfg.cdiSync)]);
    }
    function render(){host.innerHTML='<section class="native-page"><h3>'+esc(name)+' · '+side+'</h3>'+view()+'<p class="native-status" role="status">'+esc(msg)+'</p><a class="native-ref" target="_blank" rel="noopener" href="assets/pilots-guide.pdf#page='+refs[name]+'">Pilot’s Guide · p. '+(refs[name]-20)+'</a></section>';}
    host.onclick=e=>{
      const k=e.target.closest('[data-control]')?.dataset.control;if(!k)return;const [cmd,val]=k.split(':');msg='';
      if(cmd==='open')return Studio.open(val);
      try{
        switch(cmd){
          case 'section':section=val;break;
          case 'svt':cfg.svt=val==='On'?'Terrain':'Off';cfg.fpm=cfg.svt!=='Off'||cfg.fdFormat==='Flight Path';break;
          case 'fdFormat':setFlightDirector(display,val);break;
          case 'fpaMode':cfg.fpaMode=val;cfg.angle=val!=='Off';break;
          case 'setFpa':{const input=host.querySelector('[name=fpa]');if(!input.value||!input.checkValidity())throw Error('Informe um ângulo entre −10,0° e +10,0°.');cfg.fpa=Number(input.value);break;}
          case 'orientation':cfg.orientation=val;break;
          case 'wind':cfg.wind=val;break;
          case 'applyWind':{const [d,v]=host.querySelectorAll('input');if(!d.value||!v.value||!d.checkValidity()||!v.checkValidity())throw Error('Confira a direção e a velocidade.');FlightDeck.setWind(Number(d.value),Number(v.value));msg='Vento aplicado ao cenário.';break;}
          case 'cycleCDI':{const ids=['FMS','NAV1','NAV2'],cur=AvionicsApp.state.pfds[seat].cdi;AvionicsApp.act('cdi',{seat,value:ids[(ids.indexOf(cur)+1)%3]});break;}
          case 'cdiSync':cfg.cdiSync=!cfg.cdiSync;for(const item of Object.values(data))item.cdiSync=cfg.cdiSync;if(cfg.cdiSync)AvionicsApp.act('cdi',{seat,value:AvionicsApp.state.pfds[seat].cdi});break;
          case 'susp':if(!FlightSuite.setSuspended)throw Error('Use o controle SUSP no plano de voo.');FlightSuite.setSuspended(!FlightSuite.state().suspended);break;
          default:if(typeof cfg[cmd]==='boolean')cfg[cmd]=!cfg[cmd];break;
        }
      }catch(err){msg=err.message;}render();Studio.refresh();
    };
    render();
  }
  globalThis.DeckPFD={mount,config,refs,setFlightDirector,handles:n=>Object.hasOwn(refs,n)};
})();
