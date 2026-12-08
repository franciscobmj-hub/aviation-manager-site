/* Database Summary, Unit Details and the detail windows in Table 8-4.
   Dated examples are only shown when the corresponding guide illustration is opened. */
globalThis.GuideDatabases = (() => {
  'use strict';
  const safe='SafeTaxi', charts='FliteCharts', directory='Airport Directory';
  const statuses=['Database Not Yet Effective','Database Current','Database Out of Date','Database Missing'];
  const none='- - - -';
  const examples=[
    [safe,0,'23S5','FullCoverage','05 - Oct - 2025','30 - Nov - 2025'],
    [charts,0,'2501','US','23 - Jan - 2025','20 - Feb - 2025','19 - Aug - 2025'],
    [directory,0,'23D5','Worldwide','05 - Oct - 2025','30 - Nov - 2025'],
    [safe,1,'23S5','FullCoverage','05 - Oct - 2025','30 - Nov - 2025',null,46],
    [charts,1,'2310','US','05 - Oct - 2025','02 - Nov - 2025','30 - Apr - 2026',28],
    [directory,1,'23D5','Worldwide','05 - Oct - 2025','30 - Nov - 2025',null,49],
    [safe,2,'23S5','FullCoverage','05 - Oct - 2024','30 - Nov - 2025'],
    [charts,2,'2310','US','05 - Oct - 2025','02 - Nov - 2025','30 - Apr - 2026'],
    [directory,2,'23D5','Worldwide','05 - Oct - 2025','30 - Nov - 2025'],
    [charts,2,'2310','US','05 - Oct - 2025','02 - Nov - 2025','30 - Apr - 2026'],
    [safe,3,none,none,none,none],[charts,3,none,none,none,none,none],[directory,3,none,none,none,none]
  ];
  const views=['Databases Summary','Unit Details','Airframe Files'];
  const units=['PPFD','MFD','CPFD','SDU1','SDU2'];
  const products=['Navigation',charts,'IFR/VFR Charts','ChartView',directory,'Obstacle',safe,'Basemap','Terrain'];
  const rowsBySeat=new Map();
  const details=Object.fromEntries(examples.map((sample,i)=>['U820-'+(i+1),sample]));
  const has=id=>id==='1-55'||id==='1-56'||Object.hasOwn(details,id);
  const title=id=>details[id]?'Active '+details[id][0]:views[id==='1-56'?1:0];
  const glyph=name=>globalThis.ManualSymbols.markup(name);
  const button=(key,label,body,cls='')=>'<button type="button" class="ns-key '+cls+'" data-db="'+key+'" aria-label="'+label+'">'+body+'</button>';
  function mount(host,id,hooks) {
    if(!has(id))return false;
    return globalThis.NativeSDU.mountWindow(host,{...hooks,id,title:title(id),ownsTitle:true},inner=>{
      const seat=hooks.display||'SDU1';
      if(!rowsBySeat.has(seat))rowsBySeat.set(seat,{unit:1,panes:new Set()});
      const memory=rowsBySeat.get(seat);
      const scene=id+(hooks.example?'|example':'');
      const frame=hooks.pageState||memory;
      if(!frame.databaseView||frame.databaseScene!==scene||(!hooks.pageState&&!memory.panes.size)){
        frame.databaseScene=scene;frame.databaseView={view:id==='1-56'?1:0,menu:'',detail:null};
      }
      const local=frame.databaseView;
      const printed=hooks.example===true;
      const illustrated=[
        ['Navigation',2,'2412','WW - ADB2','28 - Nov','26 - Dec'],
        [charts,2,'2412','US','28 - Nov','26 - Dec'],
        ['IFR/VFR Charts',null,'2412','US IFR/VFR Charts','28 - Nov','N/A']
      ];
      const root=document.createElement('section');
      root.className='gdb';root.setAttribute('aria-label',title(id));inner.append(root);
      const data=globalThis.PrimePages.state.database;
      const back=()=>button('back','Back',glyph('Back'),'gdb-back');
      const heading=text=>'<header>'+back()+'<span>'+text+'</span><i></i></header>';
      function detail(sample,printedId) {
        const [product,status,cycle,region,effective,expires,disables,days]=sample;
        const dates=['Cycle','Region','Effective','Expires','Disables'];
        const emphasize=status===0?2:status===2?(printedId==='U820-10'?4:3):-1;
        const values=[cycle,region,effective,expires,...(disables?[disables]:[])];
        return heading('Active '+product)+'<div class="gdb-detail"><div class="gdb-status gdb-state-'+status+'">'+(statuses[status]||'')+'</div>'+
          (days?'<div class="gdb-days">Database expires in '+days+' days</div>':'')+
          '<dl>'+values.map((value,i)=>'<div><dt>'+dates[i]+'</dt><dd'+(i===emphasize?' class="gdb-amber"':'')+'>'+value+'</dd></div>').join('')+'</dl></div>';
      }
      function render() {
        if(details[id]){root.innerHTML=detail(details[id],id);return;}
        if(local.detail){
          const sample=(printed&&illustrated.find(row=>row[0]===local.detail))||[local.detail,3,none,none,none,none,...(local.detail===charts?[none]:[])];
          root.innerHTML=detail(sample);return;
        }
        const list=local.menu==='views'?views:local.menu==='units'?units:null;
        const headingKey=button('views',views[local.view],views[local.view]+glyph('Dropdown'),'gdb-select');
        if(local.menu==='database'){
          root.innerHTML=heading('Database Menu')+'<div class="gdb-settings">'+button('auto','AUTO Standby Activation','AUTO Standby Activation<i class="gdb-lamp" data-lit="'+(data.autoStandby!==false)+'"></i>')+'</div>';return;
        }
        const unitPicker='<div class="gdb-unit">'+button('prev-unit','Previous unit','◀')+
          button('units','Select unit','<small>Unit</small><strong>'+units[memory.unit]+'</strong>')+button('next-unit','Next unit','▶')+'</div>';
        const keys='<header>'+back()+headingKey+(local.view===0?button('menu','Database Menu',glyph('Menu'),'gdb-menu'):'<i></i>')+'</header>';
        const top=local.view===0?'<div class="gdb-warn">'+(printed?'Databases Out of Date':(globalThis.BrNav?.data.airports.length?'Additional Databases Missing':'Databases Missing'))+'</div>':unitPicker;
        const head='<div class="gdb-labels"><span>Database</span><span>Active Cycle<br>Effective Dates</span><span>Standby Cycle<br>Effective Dates</span></div>';
        const visible=printed?illustrated.map(row=>row[0]):products;
        const fields=visible.map(name=>{
          const i=products.indexOf(name),sample=printed&&illustrated.find(row=>row[0]===name);
          if (!printed && name==='Navigation' && globalThis.BrNav?.data.airports.length) {
            return '<div class="gdb-row"><span>Navigation</span>'+button('brazil','Base Brasil','<strong>Brasil</strong><small>Pistas e cartas IFR</small>','gdb-cycle')+'<span>None</span></div>';
          }
          const cell=sample?'<strong>'+sample[2]+'</strong><small>'+sample[3]+'</small><small class="'+(sample[1]===2?'gdb-amber':'')+'">'+sample[4]+' · '+sample[5]+'</small>':'Missing';
          return '<div class="gdb-row"><span>'+name+'</span>'+button('row-'+i,'Active '+name,cell,sample?'gdb-cycle':'gdb-missing')+'<span>None</span></div>';
        }).join('');
        // No aircraft file manifest is installed in this trainer.
        root.innerHTML=keys+(local.view===2?'':top+head+'<div class="gdb-rows">'+fields+'</div>')+
          (list?'<div class="gdb-options">'+list.map((v,i)=>button((local.menu==='units'?'unit-':'view-')+i,v,v,(local.menu==='units'?memory.unit:local.view)===i?'gdb-current':'')).join('')+'</div>':'');
      }
      function click(e) {
        const control=e.target.closest('[data-db]');if(!control)return;
        const key=control.dataset.db;e.stopPropagation();
        if(key==='brazil'){globalThis.BrSduProcedures?.open(hooks,{view:'sources'});return;}
        if(key==='back'){
          if(local.menu)local.menu='';
          else if(local.detail)local.detail=null;
          else {hooks.back?.();return;}
        }else if(key==='views'||key==='units')local.menu=local.menu===key?'':key;
        else if(key==='menu')local.menu='database';
        else if(key==='auto'){data.autoStandby=data.autoStandby===false;globalThis.PrimePages.timing.commit('databases');}
        else if(key.startsWith('view-')){local.view=Number(key.slice(5));local.menu='';}
        else if(key.startsWith('unit-')){memory.unit=Number(key.slice(5));local.menu='';}
        else if(key==='prev-unit'||key==='next-unit')memory.unit=(memory.unit+(key==='next-unit'?1:-1)+units.length)%units.length;
        else if(key.startsWith('row-'))local.detail=products[Number(key.slice(4))];
        if(key.startsWith('view-'))hooks.studyStatus?.(local.view===2?'Airframe Files · nenhum arquivo de configuração da aeronave carregado na bancada.':printed?'Exemplo do manual · Figura '+id:'Cockpit de familiarização');
        for(const paint of memory.panes)paint();
      }
      memory.panes.add(render);root.addEventListener('click',click);render();
      return ()=>{memory.panes.delete(render);root.removeEventListener('click',click);};
    });
  }
  return {has,title,entry:name=>name==='Databases'?'1-55':null,mount,unmount:host=>globalThis.NativeSDU.unmount(host)};
})();
