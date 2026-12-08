/* Links use the one-based PDF page number, including the preliminary matter. */
globalThis.GuideReview=(()=>{
  'use strict';
  function mount(host){
    const rows=globalThis.PanelFigures, counts=globalThis.GuideImageCounts;
    const wrapper=document.createElement('details');wrapper.className='guide-review';
    const create=(parent,tag,txt)=>{const node=document.createElement(tag);if(txt!=null)node.textContent=txt;parent.append(node);return node;};
    create(wrapper,'summary','Índice de figuras e imagens do manual');
    const n=rows.filter(row=>!row[0].startsWith('U')).length;
    const groups={operable:[],controls:[],reference:[]};
    const kindById=new Map();
    for(const row of rows){
      const id=row[0],kind=NativeInstrument.reviewed(id)?'operable':NativeInstrument.has(id)?'controls':'reference';
      groups[kind].push(row);kindById.set(id,kind);
    }
    create(wrapper,'p',n+' figuras numeradas e '+(rows.length-n)+' ilustrações complementares. '+groups.operable.length+' entradas abrem telas correspondentes, '+groups.controls.length+' abrem controles relacionados e '+groups.reference.length+' estão disponíveis para consulta no PDF.');
    const filters=create(wrapper,'div');filters.className='review-filters';
    const query=create(filters,'input');query.type='search';query.placeholder='Buscar por figura, título ou página';query.setAttribute('aria-label',query.placeholder);
    const kind=create(filters,'select');kind.setAttribute('aria-label','Conteúdo do índice');
    for(const [value,name] of [['figure','Figuras e ilustrações'],['operable','Com tela no treinador'],['controls','Com controles relacionados'],['reference','Somente no PDF'],['page','Páginas com imagens']])kind.add(new Option(name,value));
    const count=create(wrapper,'output');count.setAttribute('aria-live','polite');
    const list=create(wrapper,'ol');list.className='review-rows';
    const more=create(wrapper,'button','Mostrar mais');more.type='button';let limit=20;
    const pageUrl=p=>'assets/pilots-guide.pdf#page='+p;
    const link=(li,p)=>{const a=create(li,'a','PDF pág. '+p);a.href=pageUrl(p);a.target='_blank';a.rel='noopener';};
    const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    function draw(){
      const q=norm(query.value.trim()),pages=kind.value==='page';
      const scope=groups[kind.value]||rows;
      const exact=scope.find(r=>norm(r[0])===q);
      const found=pages?counts.map((images,i)=>[i+1,images]).filter(([p,images])=>images&&(!q||String(p)===q||rows.some(([id,title,page])=>page===p&&norm(id+' '+title).includes(q)))):
        exact?[exact]:scope.filter(([id,title,p])=>!q||norm(id+' '+title).includes(q)||String(p)===q);
      count.textContent=found.length+(pages?' páginas':' resultados');list.replaceChildren();
      for(const r of found.slice(0,limit)){
        const li=create(list,'li');
        if(pages){
          const [p,num]=r,details=create(li,'details');create(details,'summary',num+(num===1?' imagem':' imagens'));
          const images=create(details,'ul');
          globalThis.GuideRasterIndex[p-1].forEach(([w,h,...rect],i)=>{
            const item=create(images,'li'),a=create(item,'a','Imagem '+(i+1)+' · '+w+' × '+h+' px');
            a.href=pageUrl(p)+'&view=FitR,'+rect.join(',');a.target='_blank';a.rel='noopener';
          });
          link(li,p);continue;
        }
        const [id,title,p]=r;const text=create(li,'div');const label=id.startsWith('U')?'Ilustração complementar':'Figura '+id;
        const printed=globalThis.ManualData?.pages?.[p-1]?.[0];create(text,'small',label+(printed?' · Guia pág. '+printed:''));create(text,'span',title);
        const actions=create(li,'div');actions.className='review-actions';link(actions,p);
        const kind=kindById.get(id);
        if(kind!=='reference'){
          const caption=kind==='controls'?'Abrir controles relacionados':'Abrir no painel';
          const key=create(actions,'button',caption);key.type='button';key.dataset.figureOpen=id;key.setAttribute('aria-label',caption+' · '+title);
        }
      }
      more.hidden=found.length<=limit;
    }
    query.oninput=kind.onchange=()=>{limit=20;draw();};more.onclick=()=>{limit+=30;draw();};wrapper.addEventListener('toggle',()=>{if(wrapper.open)draw();});
    host.replaceChildren(wrapper);
  }
  return {mount};
})();
