// X-Plane CIFP 1101/1102 procedure records, grouped by route type and transition.
window.BrCifp = (() => {
  const kinds = { SID: 'SID', STAR: 'STAR', APPCH: 'IAC' };
  function read(filename, text) {
    const id = /^([a-z]{2}[a-z0-9]{2})\.dat$/i.exec(filename)?.[1].toUpperCase();
    if (!id || !window.BrNav.airport(id)) throw Error('Selecione o arquivo CIFP de um aeródromo cadastrado, por exemplo SBBR.dat.');
    const grouped = new Map();
    for (const line of text.split(/\r?\n/)) {
      const match = /^(SID|STAR|APPCH):([^;]+);/.exec(line.trim());
      if (!match) continue;
      const fields = match[2].split(',').map(field => field.trim());
      const [seq, routeType, name, transition, fix] = fields;
      if (fields.length < 28 || !/^\d{1,3}$/.test(seq) || !name || !routeType || !/^[A-Z]{2}$/.test(fields[11])) {
        throw Error('Registro CIFP incompleto. Confira o formato do arquivo do aeródromo.');
      }
      const key = JSON.stringify([match[1], name, routeType, transition]);
      if (!grouped.has(key)) grouped.set(key, {kind:kinds[match[1]], name, routeType, transition, legs:[]});
      const leg = {seq:Number(seq), fix, path:fields[11], altitude:[fields[22], fields[23], fields[24]].filter(Boolean).join(' '),
        speed:[fields[26], fields[27]].filter(Boolean).join(' '), course:fields[20]};
      grouped.get(key).legs.push(leg);
    }
    if (!grouped.size) throw Error('O arquivo não contém registros SID, STAR ou APPCH.');
    for (const record of grouped.values()) {
      record.legs.sort((a,b) => a.seq-b.seq);
      if (new Set(record.legs.map(leg => leg.seq)).size !== record.legs.length) throw Error('Sequência CIFP ambígua na transição de '+record.name+'.');
    }
    return {byAirport:{[id]:Array.from(grouped.values())}, source:'CIFP pessoal', effective:null, nextEffective:null, count:grouped.size};
  }
  return {read};
})();
