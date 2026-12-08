/* Brazilian instrument chart indexes for personal use in the study simulator. */
(() => {
  'use strict';

  const moduleBase = new URL('.', document.currentScript.src);
  const source = 'Fonte: Departamento de Controle do Espaço Aéreo - DECEA';
  const kinds = new Set(['SID', 'STAR', 'IAC']);
  const brazilId = /^S[BDIJNSW][A-Z0-9]{2}$/;
  const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
  const months = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  const airportCharts = code => `https://aisweb.decea.mil.br/?i=aerodromos&codigo=${code}#cartas`;

  function isoDate(input) {
    const value = clean(input);
    let year, month, day;
    const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|[ T])/);
    const wef = value.match(/^(\d{1,2}) ([a-z]{3}) (\d{2}|\d{4})(?:$| AIRAC)/i);
    if (iso) [,year,month,day] = iso;
    else if (wef) {
      year = wef[3].length === 2 ? '20' + wef[3] : wef[3];
      month = months.indexOf(wef[2].toLowerCase()) + 1;
      day = wef[1];
    } else return '';
    const date = new Date(Date.UTC(+year, +month - 1, +day));
    if (date.getUTCFullYear() !== +year || date.getUTCMonth() + 1 !== +month || date.getUTCDate() !== +day) return '';
    return date.toISOString().slice(0, 10);
  }

  function officialLink(raw, secrets = []) {
    if (!raw) return '';
    try {
      const url = new URL(clean(raw).replace(/&amp;/gi, '&'), 'https://aisweb.decea.mil.br/');
      const officialHost = /^(?:[a-z0-9-]+\.)*(?:decea\.(?:mil|gov)\.br|aisweb\.aer\.mil\.br)$/.test(url.hostname);
      if (!officialHost || !['http:', 'https:'].includes(url.protocol) || url.port || url.username || url.password) return '';
      // Key/pass pairs from a personal API request must never be persisted as PDF links.
      if ([...url.searchParams].some(([key,val]) => /pass|token|secret/i.test(key) || secrets.includes(val))) return '';
      url.protocol = 'https:';
      return url.href;
    } catch { return ''; }
  }

  function createIndex(effective = '', cycle = '') {
    return {source, effective: isoDate(effective), nextEffective: '', cycle, byAirport: Object.create(null), count: 0, airportCount: 0};
  }

  function store(index, icao, data, secrets) {
    const code = clean(icao).toUpperCase();
    const kind = clean(data.kind).toUpperCase();
    const name = clean(data.name);
    if (!brazilId.test(code) || !kinds.has(kind) || !name || name.length > 320 || /[<>]/.test(name)) return;
    if (/exclusiv|\bACFT MIL\b/i.test(name) || /^(?:1|exclusivo|uso exclusivo)$/i.test(clean(data.use))) return;
    const direct = officialLink(data.chartUrl, secrets);
    const fallback = airportCharts(code);
    const chart = {kind, name, chartUrl:direct || fallback, effectiveDate: isoDate(data.effectiveDate)};
    const coding = officialLink(data.codingUrl, secrets);
    if (coding) chart.codingUrl = coding;
    if (data.special) chart.special = true;
    if (!index.byAirport[code]) {
      index.byAirport[code] = [];
      index.airportCount++;
    }
    const rows = index.byAirport[code];
    if (rows.some(r => r.kind === kind && r.name.toUpperCase() === name.toUpperCase() && r.effectiveDate === chart.effectiveDate)) return;
    rows.push(chart);
    index.count++;
  }

  function xmlIndex(text, scope, secrets) {
    if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw Error('O XML precisa ser uma exportação de cartas AISWEB sem DTD.');
    const xml = new DOMParser().parseFromString(text, 'application/xml');
    const listing = xml.querySelector('aisweb > cartas, :root:is(cartas)');
    if (xml.querySelector('parsererror, error, erro') || !listing) throw Error('O AISWEB não retornou um índice de cartas válido. Confira a consulta e as credenciais de acesso.');
    const items = [...listing.children].filter(node => node.localName === 'item');
    if (listing.hasAttribute('total') && Number(listing.getAttribute('total')) !== items.length) throw Error('O índice XML está incompleto. Importe a resposta integral do AISWEB.');
    if (!items.length && listing.getAttribute('total') !== '0') throw Error('O XML não contém a lista de cartas solicitada.');
    const index = createIndex(listing.getAttribute('emenda'));
    const now = new Date().toISOString().slice(0,10);
    if (scope && index.effective && index.effective > now) throw Error('O AISWEB retornou uma emenda futura. Consulte a emenda vigente.');
    for (const item of items) {
      const fields = Object.fromEntries([...item.children].map(node => [node.localName.toLowerCase(), clean(node.textContent)]));
      if (scope && (fields.icaocode?.toUpperCase() !== scope || isoDate(fields.dt) > now)) continue;
      store(index, fields.icaocode, {kind:fields.tipo, name:fields.nome, effectiveDate:fields.dt, chartUrl:fields.link, codingUrl:fields.tabcode, special:fields.pe === '1', use:fields.use}, secrets);
    }
    return index;
  }

  function jsonIndex(text) {
    let root;
    try { root = JSON.parse(text); } catch { throw Error('Não foi possível ler o JSON de cartas.'); }
    if (!root || typeof root.byAirport !== 'object' || !root.byAirport || Array.isArray(root.byAirport)) throw Error('O JSON deve conter o índice de cartas por aeródromo (byAirport).');
    const index = createIndex(root.effective, clean(root.cycle).slice(0,16));
    index.nextEffective = isoDate(root.nextEffective);
    for (const [code, charts] of Object.entries(root.byAirport)) {
      if (!Array.isArray(charts)) throw Error('A lista de cartas do JSON é inválida.');
      for (const chart of charts) if (chart && typeof chart === 'object') store(index, code, chart);
    }
    return index;
  }

  function indexedPage(items, header, index) {
    // The official table vertically centres the airport code on one- or two-line entries.
    // Assign title fragments to the nearest such row, within the title column.
    const column = name => header.find(t => t.str === name).x;
    const airportX = column('Location'), kindX = column('Type'), titleX = column('Charts'), dateX = column('AMDT');
    const below = items.filter(t => t.y < header[0].y - 1);
    const anchors = below.filter(t => Math.abs(t.x - airportX) < 3 && /^[A-Z0-9]{4}$/.test(t.str));
    const assigned = new Map(anchors.map(anchor => [anchor, []]));
    for (const part of below) {
      if (part.x < titleX-2 || part.x >= dateX-2) continue;
      let nearest;
      for (const anchor of anchors) if (!nearest || Math.abs(anchor.y-part.y) < Math.abs(nearest.y-part.y)) nearest = anchor;
      if (nearest && Math.abs(nearest.y-part.y) <= 9) assigned.get(nearest).push(part);
    }
    for (const anchor of anchors) {
      const row = below.filter(t => Math.abs(t.y-anchor.y) < 1.3);
      const kind = row.find(t => Math.abs(t.x-kindX) < 3)?.str;
      if (!kinds.has(kind)) continue;
      const fragments = assigned.get(anchor).sort((a,b) => Math.abs(a.y-b.y) < 1.3 ? a.x-b.x : b.y-a.y);
      const name = fragments.map(t => t.str).join(' ');
      const effectiveDate = row.find(t => Math.abs(t.x-dateX) < 3)?.str;
      if (!name || !isoDate(effectiveDate)) throw Error('Uma linha do checklist não pôde ser lida por inteiro. Confira o formato do PDF.');
      store(index, anchor.str, {kind, name, effectiveDate});
    }
  }

  async function pdfIndex(file) {
    if (globalThis.location?.protocol === 'file:') {
      throw Error('Para importar o checklist PDF, abra o simulador no site. Na cópia aberta como arquivo local, selecione um índice XML ou JSON.');
    }
    let pdfjs;
    try { pdfjs = await import(new URL('pdfjs/pdf.min.mjs', moduleBase).href); }
    catch { throw Error('O leitor de PDF não carregou. Reabra o simulador no site ou importe um índice XML ou JSON.'); }
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs/pdf.worker.min.mjs', moduleBase).href;
    const task = pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()), isEvalSupported:false, useSystemFonts:false, useWorkerFetch:false, useWasm:false, stopAtErrors:true});
    try {
      const doc = await task.promise;
      if (doc.numPages > 240) throw Error('Selecione o checklist de cartas AISWEB, não a AIP completa.');
      let index;
      for (let pageNo=1; pageNo<=doc.numPages; pageNo++) {
        const page = await doc.getPage(pageNo);
        const content = await page.getTextContent();
        const parts = content.items.filter(t => clean(t.str)).map(t => ({x:t.transform[4],y:t.transform[5],str:clean(t.str)}));
        if (parts.some(t => t.str.toUpperCase() === 'CHECKLIST')) {
          const wef = parts.find(t => t.str === 'WEF');
          const published = wef && parts.find(t => Math.abs(t.y-wef.y)<1.3 && t.x>wef.x && isoDate(t.str));
          const cycle = parts.find(t => /^\d{4}A\d$/.test(t.str));
          if (!index) {
            if (!published) throw Error('O checklist não identifica a sua data de efetivação.');
            index = createIndex(published.str, cycle?.str || '');
            if (cycle && /^\d{4}A\d$/.test(cycle.str)) {
              const next = new Date(index.effective+'T00:00:00Z');
              next.setUTCDate(next.getUTCDate()+28);
              index.nextEffective = next.toISOString().slice(0,10);
            }
          }
        }
        if (!index) continue; // Skip the separate Insert/Destroy section, including deleted procedures.
        const location = parts.find(t => t.str === 'Location');
        const header = location && parts.filter(t => Math.abs(t.y-location.y)<1.3);
        if (!header || header.filter(t => t.str === 'Location').length !== 1 || !['Type','Charts','AMDT','Code'].every(s => header.some(t => t.str===s))) throw Error('O formato da tabela de cartas mudou. Importe o XML autorizado do AISWEB.');
        indexedPage(parts, header, index);
        page.cleanup();
      }
      if (!index) throw Error('Selecione o checklist de cartas do AISWEB, com a seção CHECKLIST.');
      return index;
    } finally { await task.destroy(); }
  }

  async function read(file) {
    if (!file || !file.size || file.size > 32 * 1024 * 1024) throw Error('Selecione um arquivo de cartas de até 32 MB.');
    const suffix = file.name?.split('.').pop().toLowerCase();
    let index;
    if (suffix === 'pdf') index = await pdfIndex(file);
    else if (suffix === 'xml') index = xmlIndex(await file.text());
    else if (suffix === 'json') index = jsonIndex(await file.text());
    else throw Error('Selecione o checklist PDF, uma exportação XML do AISWEB ou o índice em JSON.');
    if (!index.count) throw Error('O arquivo não contém cartas brasileiras SID, STAR ou IAC de uso ostensivo.');
    return index;
  }

  async function fetchAirport(input, credentials) {
    const code = clean(input).toUpperCase();
    const key = clean(credentials?.apiKey), pass = clean(credentials?.apiPass);
    if (!brazilId.test(code)) throw Error('Informe o código de quatro caracteres de um aeródromo brasileiro.');
    if (!key || !pass) throw Error('Informe a chave e a senha da API AISWEB.');
    const url = new URL('https://api.decea.mil.br/aisweb/');
    url.search = new URLSearchParams({area:'cartas', icaoCode:code, use:'0', apiKey:key, apiPass:pass});
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      let response, text;
      try {
        response = await fetch(url, {signal:controller.signal, credentials:'omit', cache:'no-store', redirect:'error', referrerPolicy:'no-referrer'});
        if (response.ok) text = await response.text();
      } catch { throw Error('A conexão com o AISWEB não foi concluída. Tente novamente.'); }
      if (response.status === 429) throw Error('O AISWEB limitou as consultas. Aguarde um minuto e tente novamente.');
      if (!response.ok) throw Error('O AISWEB recusou a consulta. Confira as credenciais e a conexão.');
      return xmlIndex(text, code, [key,pass]);
    } finally { clearTimeout(timer); }
  }

  window.BrChartImport = Object.freeze({read, fetchAirport});
})();
