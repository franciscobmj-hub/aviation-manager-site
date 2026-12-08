// Pilot’s Guide pp. 34–35. The Apps window belongs to the MFW that opened it.
globalThis.MfwApps = (() => {
  'use strict';
  const menus = {
    Apps: ['Map','Traffic','Weather','Flight Plan','Audio','Charts','Systems','Video'],
    Weather: ['Radar','Lightning','Datalink WX'],
    Audio: ['Pilot Audio','Copilot Audio','Passenger Audio','Transponder'],
    Systems: ['Tests','Summary']
  };
  const destinations = {'Radar':'Weather Radar','Datalink WX':'Datalink Weather','Tests':'System Tests','Summary':'Aircraft Systems'};
  const quick = ['Map','Traffic','Radar','Charts','Apps'];
  const windows = new WeakMap();

  function element(parent,tag,className,text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text) item.textContent = text;
    parent.append(item);
    return item;
  }
  function button(parent,name,className,action,icon) {
    const item = element(parent,'button',className);
    item.type = 'button';
    item.setAttribute('aria-label',name);
    if (icon) item.innerHTML = globalThis.ManualSymbols?.markup(icon) || '';
    item.onclick = action;
    return item;
  }
  function draw(root,options) {
    const {display,content} = options;
    let level = options.sub === 'CNS' ? 'Audio' : options.sub;
    if (!Object.hasOwn(menus,level)) level = 'Apps';

    const choose = name => {
      if (Object.hasOwn(menus,name)) {
        level = name;
        render();
        return;
      }
      const app = destinations[name] || name;
      if (name === 'Tests' || menus.Audio.includes(name)) options.onOpen(app);
      else options.onContent(app);
    };
    const back = () => {
      if (level === 'Apps') options.back();
      else { const previous = level; level = 'Apps'; render(previous); }
    };
    function render(focusName) {
      root.replaceChildren();
      const header = element(root,'div','mfwa-header');
      const backKey = button(header,'Back','mfwa-back',back,'Back');
      element(header,'span','mfwa-title',level);
      if (level === 'Apps') {
        const label = display === 'MFD' ? 'PFW' : 'EIS';
        const config = globalThis.StudyApps?.windows?.[display];
        const mode = button(header,label+' Display Mode','mfwa-mode',() => {
          const applied = globalThis.FigurePFD?.dispatch('appDisplayMode',{display,refresh:options.refresh});
          if (applied) options.back();
        });
        element(mode,'span','',label);
        element(mode,'i','');
        mode.setAttribute('aria-pressed',String(Boolean(config?.[label==='PFW'?'pfwMode':'eisMode'])));
      }
      const grid = element(root,'div','mfwa-grid');
      let focus = backKey;
      for (const name of menus[level]) {
        const audio = menus.Audio.includes(name);
        const key = button(grid,name,'mfwa-tile'+(audio?' mfwa-audio-key':''),() => choose(name),audio ? null : name);
        element(key,'span','',name);
        const app = destinations[name] || name;
        const selected = content === app || (menus[name] || []).some(label => (destinations[label] || label) === content);
        key.setAttribute('aria-pressed',String(selected));
        if (name === focusName) focus = key;
      }
      if (options.focus !== false) focus.focus({preventScroll:true});
    }
    root.onkeydown = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault(); event.stopPropagation(); back();
    };
    render();
  }
  function isOpen(host,pane) {
    return Boolean(windows.get(host)?.get(pane)?.layer.isConnected);
  }
  function close(host,pane) {
    const active = windows.get(host);
    if (!active) return;
    if (pane === undefined) {
      for (const key of [...active.keys()]) close(host,key);
      return;
    }
    const record = active.get(pane);
    if (!record) return;
    active.delete(pane);
    record.layer.remove();
    if (!active.size) windows.delete(host);
    record.options.opener?.setAttribute('aria-expanded','false');
    record.options.onClose?.();
  }
  function open(host,options) {
    const {bounds,display,pane,opener} = options;
    const wasOpen = isOpen(host,pane);
    close(host,pane);
    if (wasOpen) { opener?.focus({preventScroll:true}); return false; }
    const layer = element(host,'div','mfwa-layer');
    layer.dataset.pane = pane;
    const [x,y,w,h] = Array.isArray(bounds) ? bounds : [bounds.x,bounds.y,bounds.w,bounds.h];
    Object.assign(layer.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    const root = element(layer,'section','mfwa-window');
    root.setAttribute('role','dialog');
    root.setAttribute('aria-label',display+' · Apps');
    const exit = () => {
      close(host,pane);
      if (opener?.isConnected) opener.focus({preventScroll:true});
    };
    function launch(callback,app) {
      close(host,pane);
      callback?.(app);
    }
    if (!windows.has(host)) windows.set(host,new Map());
    windows.get(host).set(pane,{layer,options});
    layer.onpointerdown = e => {
      e.stopPropagation();
      if (e.target === layer) exit();
    };
    opener?.setAttribute('aria-expanded','true');
    draw(root,{...options,display,back:exit,
      onOpen:app=>launch(options.onOpen,app),onContent:app=>launch(options.onContent,app)});
    return true;
  }
  function mount(host,hooks={}) {
    const display = hooks.display || 'MFD', config = globalThis.StudyApps?.windows?.[display] || {};
    const manager = globalThis.StudyApps?.windowManager;
    const options = manager?.panes(display) || [];
    const pane = (config.selectedMfw !== 'pfw' && options.includes(config.selectedMfw)) ? config.selectedMfw : options.find(p=>p!=='pfw');
    const content = config[pane === 'second' ? 'second' : 'app'] || 'Map';
    host.replaceChildren();
    const instrument = element(host,'section','mfwa-standalone');
    instrument.setAttribute('aria-label','MFW Apps');
    const layer = element(instrument,'div','mfwa-standalone-body');
    const root = element(layer,'div','mfwa-window');
    const go = app => { if(pane) manager.select(display,pane); hooks.open?.(app); };
    draw(root,{...hooks,display,content,focus:false,onOpen:go,onContent:go,back:()=>hooks.back?.()});
    const nav = element(instrument,'nav','mfwa-dock');
    nav.setAttribute('aria-label','MFW navigation');
    for (const label of quick) {
      const app = destinations[label] || label;
      const key = button(nav,app,'mfwa-quick',label==='Apps'?()=>hooks.back?.():()=>go(app),label);
      key.setAttribute('aria-pressed',String(label==='Apps' || app===content));
    }
    return true;
  }
  return {open,close,isOpen,mount};
})();
