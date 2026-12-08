(() => {
  'use strict';
  const refs={'AFCS CPDLC':714,'COM Abnormal':236,'Datalink Status':822,'ESP':816};
  const link={key:'ALT',queue:null,selection:'',status:'',mic:{mode:'Normal',start:0,ended:false},failed:false,esp:{bank:0,height:3000,ap:false,applied:false}};
  const types={ALT:{name:'Altitude',value:12000,units:'ft',min:0,max:30000},HDG:{name:'Heading',value:90,units:'°',min:1,max:360},SPD:{name:'Speed',value:200,units:'kt',min:110,max:240},BARO:{name:'Altimeter',value:29.92,units:'inHg',min:27,max:32},VS:{name:'Vertical Speed',value:1000,units:'ft/min',min:-4000,max:4000}};
  const notice=(text,source)=>globalThis.PrimePages?.pushMessage(text,source);
  function tick(){const m=link.mic;if(m.mode==='Stuck PTT'&&!m.ended&&performance.now()-m.start>=35000){m.ended=true;notice('MIC STUCK · transmissor inibido no cenário','COM');}}
  setInterval(tick,1000);
  function mount(host,page){
    const {key,keys,line,field,select,esc}=DeckUI;let msg='';
    function afcs(){
      const q=link.queue;
      if(!q){const t=types[link.key];return select('kind','Clearance',['ALT','HDG','SPD','BARO','VS'],link.key)+field('ref',t.name+' · '+t.units,t.value,'number','min="'+t.min+'" max="'+t.max+'" step="'+(link.key==='BARO'?'.01':link.key==='VS'?'100':'1')+'"')+key('Receber uplink de treino','receive');}
      let result=line('ATC · SIM',q.key+' '+q.value+' '+types[q.key].units)+line('Status',q.status);
      if(['Need Response','Standby'].includes(q.status))result+=keys(['WILCO','Unable','Unable due to weather','Unable due to aircraft performance'].map(x=>key(x,'response:'+x,q.response===x)))+keys([key('Send','send'),key('Standby','standby')]);
      if(q.status==='WILCO sent')result+=key('Set '+q.key,'set');
      if(['Closed','Applied'].includes(q.status))result+=key('Nova mensagem','new');
      return result;
    }
    function com(){const m=link.mic;return keys(['Normal','Stuck PTT','COM Tuning Failure'].map(k=>key(k,'mic:'+k,m.mode===k)))+line('COM1 ACTIVE',AvionicsApp.state.com1.active)+(m.mode==='Stuck PTT'?'<output data-ptt></output>':m.mode==='COM Tuning Failure'?key('EMER COM · COM1','emer'):'');}
    function data(){return key('Falha simulada GDL 60','fail',link.failed)+line('GDL 60',link.failed?'Fail':'Normal')+line('Iridium Voice · cenário',link.failed?'Unavailable':'Available')+key('Avionics Info','info');}
    function esp(){const s=link.esp;return field('bank','Ângulo de inclinação da bancada · °',s.bank,'number','min="-90" max="90"')+field('height','Altura simulada AGL · ft',s.height,'number','min="0" max="30000"')+keys([key('AP engaged','espAP',s.ap),key('Aplicar condição','espSet')])+line('Roll ESP',s.applied?'Correção comandada':'Sem comando')+'<p class="native-note">Bancada de estudo para observar os limiares de entrada e saída da proteção lateral. O manche virtual não reproduz a força do servo.</p>';}
    function live(){const o=host.querySelector('[data-ptt]');if(o&&link.mic.mode==='Stuck PTT'){tick();const sec=Math.min(35,Math.floor((performance.now()-link.mic.start)/1000));o.textContent=link.mic.ended?'MIC STUCK · transmissão interrompida':'TRANSMIT · '+sec+' s / 35 s';}}
    function render(){host.innerHTML='<section class="native-page"><h3>'+esc(page)+'</h3>'+({'AFCS CPDLC':afcs,'COM Abnormal':com,'Datalink Status':data,ESP:esp}[page])()+'<p role="status" class="native-status">'+esc(msg)+'</p><a class="native-ref" target="_blank" rel="noopener" href="assets/pilots-guide.pdf#page='+refs[page]+'">Pilot’s Guide · p. '+(refs[page]-20)+'</a></section>';live();}
    const read=id=>{const o=host.querySelector('[name='+id+']');if(!o.value||!o.checkValidity())throw Error('Confira o valor e os limites do exercício.');return Number(o.value);};
    host.onchange=e=>{if(e.target.name==='kind'){link.key=e.target.value;render();}};
    host.onclick=e=>{const k=e.target.closest('[data-control]')?.dataset.control;if(!k)return;const [cmd,x]=k.split(':');const q=link.queue;msg='';
      try{switch(cmd){
        case 'receive':link.queue={key:link.key,value:read('ref'),status:'Need Response',response:''};notice('CPDLC · '+link.key+' '+link.queue.value,'ATC SIM');break;
        case 'response':q.response=x;break;case 'standby':q.status='Standby';break;
        case 'send':if(!q.response)throw Error('Selecione a resposta antes de tocar em Send.');q.status=q.response==='WILCO'?'WILCO sent':'Closed';break;
        case 'set':{
          const a=AvionicsApp.state,v=q.value;
          if(q.key==='ALT'||q.key==='HDG')AvionicsApp.act('target',{key:q.key==='ALT'?'altitude':'heading',value:v});
          else if(q.key==='BARO'){const value=a.baroUnit==='HPA'?Math.round(v*33.86389):v;for(const seat of ['pilot','copilot'])AvionicsApp.act('baro',{seat,value});}
          else if(q.key==='VS'){if(a.vertical!=='VS')throw Error('Selecione VS no controlador para aplicar a referência do exercício.');AvionicsApp.act('target',{key:'vs',value:v});}
          else {if(!a.at&&a.vertical!=='FLC')throw Error('Selecione FLC ou AT para aplicar a velocidade de referência no exercício.');AvionicsApp.act('target',{key:'ias',value:v});}
          q.status='Applied';msg='Referência aplicada ao painel.';break;
        }
        case 'new':link.queue=null;break;
        case 'mic':link.mic={mode:x,start:performance.now(),ended:false};break;
        case 'emer':{AvionicsApp.act('frequency',{radio:'COM1',value:'121.500',transfer:true,emergency:true});msg='COM1 · 121.500 MHz';break;}
        case 'fail':link.failed=!link.failed;if(link.failed){DeckComms.state.call=null;notice('GDL 60 · Fail','LRU Info');}break;
        case 'info':return Studio.open('Avionics Info');
        case 'espAP':link.esp.ap=!link.esp.ap;break;
        case 'espSet':{const s=link.esp;s.bank=read('bank');s.height=read('height');const a=Math.abs(s.bank);s.applied=!s.ap&&s.height>200&&a<75&&(s.applied?a>30:a>50);break;}
      }}catch(err){msg=err.message;}if(cmd==='espAP'&&link.esp.ap)link.esp.applied=false;render();Studio.refresh();
    };
    if(page==='COM Abnormal'){const id=setInterval(()=>host.isConnected?live():clearInterval(id),300);}render();
  }
  globalThis.AFCSLink={handles:name=>Object.hasOwn(refs,name),refs,mount,state:link};
})();
