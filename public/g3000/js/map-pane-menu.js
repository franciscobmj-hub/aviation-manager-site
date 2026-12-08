/* Touch menus of the MFW navigation map. Pilot's Guide, figs. 5-16, 5-18 and 5-27. */
globalThis.MapPaneMenu = (() => {
  'use strict';
  const orientationNames = {'North Up':'NORTH UP','Heading Up':'HDG UP','Track Up':'TRK UP'};
  function element(tag, parent, label = '') {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    parent.append(node);
    return node;
  }
  function mount(parent, dismiss) {
    const menu = element('section',parent);
    menu.className = 'map-pane-menu';
    menu.setAttribute('aria-label','Map Menu');
    let page = 'Map Menu';
    function back() {
      if (page === 'Map Menu') return dismiss();
      show('Map Menu');
    }
    function show(name, focusKey) {
      const oldScroll = name === page ? menu.querySelector('.mpm-body')?.scrollTop || 0 : 0;
      page = name;
      const state = FlightSuite.state(), settings = state.mapSettings;
      menu.replaceChildren();
      const heading = element('div',menu);
      heading.className = 'mpm-heading';
      const returnButton = element('button',heading,'↶');
      returnButton.type = 'button';
      returnButton.setAttribute('aria-label','Back');
      returnButton.onclick = back;
      element('span',heading,page);
      const body = element('div',menu);
      body.className = 'mpm-body';
      function key(label, action, {value, selected, enabled} = {}) {
        const b = element('button',body);
        b.type = 'button';
        b.dataset.mapKey = label;
        element('span',b,label);
        if (value !== undefined) element('strong',b,value);
        if (selected !== undefined) {
          b.classList.toggle('mpm-selected',selected);
          b.setAttribute('aria-pressed',String(selected));
        }
        if (enabled !== undefined) {
          const lamp = element('i',b);
          lamp.classList.toggle('lit',enabled);
          b.setAttribute('aria-pressed',String(enabled));
        }
        b.onclick = action;
        return b;
      }
      function layer(label, field) {
        key(label,() => {
          FlightSuite.setMapLayer(field,!FlightSuite.state().layers[field]);
          show(page,label);
        },{enabled:state.layers[field]});
      }
      function toggle(label, field) {
        key(label,() => {
          FlightSuite.setMapSettings({[field]:!FlightSuite.state().mapSettings[field]});
          show(page,label);
        },{enabled:settings[field]});
      }
      function choices(field, items, selected) {
        for (const [value,caption] of Object.entries(items)) {
          key(caption,() => {
            FlightSuite.setMapSettings({[field]:value});
            show('Map Menu',name);
          },{selected:selected === value});
        }
      }
      if (page === 'Basemap') choices('basemap',{Off:'Off',Topo:'Topo'},settings.basemap);
      else if (page === 'Map Orientation') choices('orientation',orientationNames,state.orientation);
      else if (page === 'Advanced Settings') {
        const tab = element('div',body,'General');
        tab.className = 'mpm-general';
        toggle('TRK/HDG Range Ring','headingRing');
      } else {
        if (typeof settings.vsdInset === 'boolean') {
          const row = key('Inset',() => {
            FlightSuite.setMapSettings({vsdInset:!FlightSuite.state().mapSettings.vsdInset});
            show(page,'Inset');
          },{enabled:settings.vsdInset});
          row.setAttribute('aria-label','Inset · VSD');
          row.classList.add('mpm-inset');
          const type = element('span',row,'Inset Type');
          element('strong',type,'VSD');
        }
        layer('Traffic','traffic');
        layer('Terrain','terrain');
        layer('Datalink Radar','weather');
        const detail = element('label',body);
        detail.className = 'mpm-detail';
        const caption = element('span',detail,'Map Detail');
        const slider = element('input',detail);
        slider.type = 'range';
        slider.min = 0; slider.max = 100; slider.step = 1;
        slider.value = settings.detail;
        slider.setAttribute('aria-label','Map Detail');
        const level = () => {
          const v = Number(slider.value);
          caption.textContent = 'Map Detail ' + (v === 0 ? 'Min' : v === 100 ? 'Max' : v+'%');
        };
        level();
        slider.oninput = () => { FlightSuite.setMapSettings({detail:Number(slider.value)}); level(); };
        key('Map Orientation',() => show('Map Orientation'),{value:orientationNames[state.orientation]});
        key('Basemap',() => show('Basemap'),{value:settings.basemap});
        key('Advanced Settings',() => show('Advanced Settings'));
      }
      body.scrollTop = oldScroll;
      const next = focusKey && Array.from(body.querySelectorAll('button')).find(b => b.dataset.mapKey === focusKey);
      (next || returnButton).focus({preventScroll:true});
    }
    menu.onkeydown = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); back(); }
    };
    show(page);
    return menu;
  }
  function open(host, box, display, opener) {
    const old = host.querySelector('.map-pane-menu-layer');
    if (old) old.remove();
    const layer = element('div',host);
    layer.className = 'map-pane-menu-layer';
    Object.assign(layer.style,{left:box.x+'px',top:box.y+'px',width:box.w+'px',height:box.h+'px'});
    layer.dataset.display = display;
    const close = () => { layer.remove(); if (opener?.isConnected) opener.focus({preventScroll:true}); };
    layer.onpointerdown = e => { e.stopPropagation(); if (e.target === layer) close(); };
    mount(layer,close);
  }
  return {mount,open};
})();
