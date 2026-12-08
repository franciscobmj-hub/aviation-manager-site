(() => {
  const memory=new Map(), views=new Set();
  function mount(host,seat){
    const key="pc12-poster-notepad-"+seat;
    let data=memory.get(key);
    if(!data){try{data=JSON.parse(localStorage.getItem(key))}catch{}}
    if(!data||typeof data.text!=="string"||!Array.isArray(data.strokes))data={text:"",strokes:[]};
    memory.set(key,data);
    host.innerHTML='<div class="sgrid"><section class="sbox"><h3>Anotação à mão</h3><canvas class="scratch-canvas" width="900" height="460" aria-label="Área de escrita à mão com mouse ou toque"></canvas><div class="cmdrow"><button data-note="undo">Desfazer traço</button><button data-note="clear">Limpar desenho</button></div></section><section class="sbox"><label class="field">Anotações de treino<textarea class="scratch-input" rows="8" maxlength="5000" placeholder="Digite sua anotação…"></textarea></label><p class="hint">Bloco local do '+(seat==="copilot"?"copiloto":"piloto")+'.</p></section></div>';
    const c=host.querySelector("canvas"),ctx=c.getContext("2d"),input=host.querySelector("textarea");
    let stroke=null,pointer=null;
    function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{} broadcast();}
    function paint(){
      const box=c.getBoundingClientRect();if(box.width<1)return;
      const width=Math.max(1,Math.min(4096,Math.round(box.width*(window.devicePixelRatio||1)))),height=Math.round(width*460/900);
      if(c.width!==width||c.height!==height){c.width=width;c.height=height;}
      ctx.setTransform(width/900,0,0,height/460,0,0);
      ctx.fillStyle="#112124";ctx.fillRect(0,0,900,460);ctx.lineCap="round";ctx.lineJoin="round";
      ctx.lineWidth=1;ctx.strokeStyle="#2a4144";
      for(let y=45;y<460;y+=46){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(900,y);ctx.stroke()}
      ctx.strokeStyle="#caebe8";ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=3;
      for(const path of data.strokes){
        if(!Array.isArray(path)||!path.length)continue;
        ctx.beginPath();const p=path[0];ctx.moveTo(p[0]*900,p[1]*460);
        if(path.length===1){ctx.arc(p[0]*900,p[1]*460,1.5,0,Math.PI*2);ctx.fill()}
        else{for(let i=1;i<path.length;i++)ctx.lineTo(path[i][0]*900,path[i][1]*460);ctx.stroke()}
      }
    }
    const view={seat,canvas:c,repaint(){paint();if(document.activeElement!==input)input.value=data.text;}};
    for(const other of views)if(!other.canvas.isConnected)views.delete(other);
    views.add(view);
    function broadcast(){for(const other of views){if(!other.canvas.isConnected){views.delete(other);continue;}if(other!==view&&other.seat===seat)other.repaint();}}
    const resize=new ResizeObserver(()=>{if(!c.isConnected){resize.disconnect();views.delete(view);}else paint();});resize.observe(c);
    function xy(e){const r=c.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))]}
    c.onpointerdown=e=>{if(!e.isPrimary||e.button!==0||stroke)return;pointer=e.pointerId;c.setPointerCapture(pointer);stroke=[xy(e)];data.strokes.push(stroke);paint()};
    c.onpointermove=e=>{if(!stroke||e.pointerId!==pointer)return;stroke.push(xy(e));paint()};
    const end=e=>{if(e.pointerId!==pointer)return;pointer=null;stroke=null;save()};
    c.onpointerup=end;c.onpointercancel=end;c.onlostpointercapture=end;
    host.querySelector('[data-note="undo"]').onclick=()=>{data.strokes.pop();paint();save()};
    host.querySelector('[data-note="clear"]').onclick=()=>{if(data.strokes.length&&window.confirm("Limpar o desenho deste bloco?")){data.strokes=[];paint();save()}};
    input.value=data.text;input.oninput=()=>{data.text=input.value;save()};paint();
  }
  window.PosterScratchpad={mount};
})();
