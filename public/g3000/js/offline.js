(() => {
  const link=document.getElementById("offline");
  if(location.protocol==="file:"){link.hidden=true;return}
  let busy=false,downloadUrl=null;
  link.addEventListener("click",async e=>{
    if(downloadUrl)return;e.preventDefault();if(busy)return;busy=true;
    const original=link.textContent;link.textContent="Preparando ZIP…";link.setAttribute("aria-busy","true");
    try{
      const blobs=await Promise.all(["offline/start.bin","assets/pc12-pro-cockpit-poster.pdf","offline/middle.bin","assets/pilots-guide.pdf","offline/end.bin"].map(async path=>{
        const r=await fetch(path);if(!r.ok)throw Error("Arquivo indisponível.");return r.blob();
      }));
      const zip=new Blob(blobs,{type:"application/zip"});downloadUrl=URL.createObjectURL(zip);
      link.href=downloadUrl;link.download="PC12_PRO_G3000_PRIME_Offline.zip";link.textContent=original;link.click();
    }catch{link.textContent="Tentar baixar novamente"}finally{busy=false;link.removeAttribute("aria-busy")}
  });
})();
