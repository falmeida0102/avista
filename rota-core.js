// Tratamento dos dados: junta pedidos repetidos, prioriza e monta a rota da equipe.
// Usado pela página rota.html (e pode rodar no Node para conferir os números).
(function(raiz){
  const PESO_COR = { vermelho: 100, laranja: 60, amarelo: 30, verde: 15 };
  const EQUIPE_DA_CATEGORIA = { lixo: "limpeza", entulho: "limpeza", buraco: "pavimentacao", bueiro: "pavimentacao" };
  const TITULO = { lixo: "Lixo acumulado", entulho: "Entulho (bota-fora)", buraco: "Buraco na via", bueiro: "Bueiro aberto" };
  const COR = { lixo: "verde", entulho: "amarelo", buraco: "amarelo", bueiro: "laranja" };
  const BASE = { nome: "Base da equipe (exemplo)", lat: -12.2665, lon: -38.9555 };

  function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function km(a, b){
    const R = 6371, r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  // Dados de exemplo: pedidos simulados no centro de Feira, com pontos que se repetem
  function exemplo(){
    const r = rng(2911), hoje = Date.UTC(2026, 10, 29);
    const focos = [
      ["lixo", -12.2577, -38.9659, "R. Sales Barbosa", 6], ["lixo", -12.2541, -38.9622, "R. Marechal Deodoro", 4],
      ["entulho", -12.2612, -38.9703, "R. Conselheiro Franco", 5], ["lixo", -12.2498, -38.9571, "Av. Getúlio Vargas", 3],
      ["entulho", -12.2703, -38.9612, "R. Castro Alves", 3], ["lixo", -12.2655, -38.9488, "Av. Presidente Dutra", 2],
      ["buraco", -12.2470, -38.9600, "Av. Maria Quitéria", 4], ["buraco", -12.2488, -38.9640, "Av. Maria Quitéria", 2],
      ["buraco", -12.2455, -38.9575, "Av. Maria Quitéria", 3], ["buraco", -12.2720, -38.9690, "R. Japão", 2],
      ["bueiro", -12.2590, -38.9585, "Av. Getúlio Vargas", 2], ["buraco", -12.2630, -38.9520, "Av. João Durval", 1],
      ["lixo", -12.2735, -38.9550, "R. Aloísio Resende", 1], ["entulho", -12.2520, -38.9710, "R. Visconde do Rio Branco", 1],
      ["buraco", -12.2560, -38.9480, "R. Barão de Cotegipe", 1], ["lixo", -12.2450, -38.9680, "R. Geminiano Costa", 2]
    ];
    const pedidos = []; let n = 1;
    focos.forEach(([cat, lat, lon, rua, qtd]) => {
      for(let i = 0; i < qtd; i++){
        const dias = Math.floor(r() * 85);
        pedidos.push({ id: "156-" + String(2025000 + n++), categoria: cat, rua,
          lat: lat + (r() - .5) * 0.0005, lon: lon + (r() - .5) * 0.0005,
          data: new Date(hoje - dias * 864e5).toISOString().slice(0, 10), origem: i === 0 && r() < .5 ? "câmera" : "156" });
      }
    });
    return pedidos.sort((a, b) => a.data.localeCompare(b.data));
  }

  // 1) Junta pedidos da mesma categoria a até `raioM` metros
  function agrupar(pedidos, raioM){
    const grupos = [];
    pedidos.forEach(p => {
      const g = grupos.find(g => g.categoria === p.categoria && km(g, p) * 1000 <= raioM);
      if(g){ g.pedidos.push(p); const k = g.pedidos.length; g.lat += (p.lat - g.lat) / k; g.lon += (p.lon - g.lon) / k; }
      else grupos.push({ categoria: p.categoria, rua: p.rua, lat: p.lat, lon: p.lon, pedidos: [p] });
    });
    grupos.forEach(g => {
      g.titulo = TITULO[g.categoria] || g.categoria; g.cor = COR[g.categoria] || "verde"; g.equipe = EQUIPE_DA_CATEGORIA[g.categoria] || "limpeza";
      const datas = g.pedidos.map(p => p.data).sort();
      g.primeiro = datas[0]; g.ultimo = datas[datas.length - 1];
      g.semanas = new Set(g.pedidos.map(p => Math.floor(Date.parse(p.data) / (7 * 864e5)))).size;
      g.camera = g.pedidos.some(p => p.origem === "câmera");
      const espera = (Date.UTC(2026, 10, 29) - Date.parse(g.primeiro)) / 864e5;
      // 2) Prioridade: gravidade + quantos pediram + se volta + tempo de espera
      g.prioridade = Math.round(PESO_COR[g.cor] + 8 * g.pedidos.length + 10 * (g.semanas - 1) + 0.3 * espera);
    });
    return grupos.sort((a, b) => b.prioridade - a.prioridade);
  }

  function extensao(base, pontos){ let t = 0, at = base; pontos.forEach(p => { t += km(at, p); at = p; }); return t + km(at, base); }

  // 3) Rota: vizinho mais próximo + melhoria 2-opt
  function rotaOtimizada(base, pontos){
    const resto = pontos.slice(), ordem = []; let at = base;
    while(resto.length){ let mi = 0; resto.forEach((p, i) => { if(km(at, p) < km(at, resto[mi])) mi = i; }); at = resto.splice(mi, 1)[0]; ordem.push(at); }
    let melhorou = true;
    while(melhorou){
      melhorou = false;
      for(let i = 0; i < ordem.length - 1; i++) for(let j = i + 1; j < ordem.length; j++){
        const nova = ordem.slice(0, i).concat(ordem.slice(i, j + 1).reverse(), ordem.slice(j + 1));
        if(extensao(base, nova) + 1e-9 < extensao(base, ordem)){ ordem.splice(0, ordem.length, ...nova); melhorou = true; }
      }
    }
    return ordem;
  }

  // Como é hoje: uma visita por pedido, na ordem em que chegaram
  function rotaHoje(base, pedidos){ return pedidos.slice().sort((a, b) => a.data.localeCompare(b.data)); }

  function recomendacoes(grupos){
    const rec = [];
    grupos.filter(g => g.equipe === "limpeza" && (g.pedidos.length >= 3 || g.semanas >= 3)).forEach(g =>
      rec.push({ tipo: "Ponto viciado", texto: `${g.rua}: ${g.titulo.toLowerCase()} ${g.pedidos.length} vezes em ${g.semanas} semanas diferentes. Recomendamos caçamba ou ponto de entrega, placa e fiscalização, em vez de só recolher de novo.` }));
    const buracos = grupos.filter(g => g.categoria === "buraco");
    const porRua = {}; buracos.forEach(g => { porRua[g.rua] = (porRua[g.rua] || []).concat(g); });
    Object.entries(porRua).filter(([, gs]) => gs.length >= 2).forEach(([rua, gs]) => {
      const total = gs.reduce((s, g) => s + g.pedidos.length, 0);
      rec.push({ tipo: "Recapear o trecho", texto: `${rua}: ${gs.length} buracos diferentes e ${total} pedidos. Recomendamos recapear o trecho de uma vez, antes que vire reconstrução, que custa até 3 vezes mais.` });
    });
    return rec;
  }

  function analisar(pedidos, equipe, raioM){
    const doTime = pedidos.filter(p => (EQUIPE_DA_CATEGORIA[p.categoria] || "limpeza") === equipe);
    const grupos = agrupar(doTime, raioM || 40);
    const hoje = rotaHoje(BASE, doTime), kmHoje = extensao(BASE, hoje);
    const ordem = rotaOtimizada(BASE, grupos), kmNovo = extensao(BASE, ordem);
    return { pedidos: doTime, grupos, ordem, kmHoje, kmNovo, economia: 1 - kmNovo / kmHoje, recomendacoes: recomendacoes(grupos) };
  }

  const api = { exemplo, agrupar, analisar, km, BASE, TITULO, COR, EQUIPE_DA_CATEGORIA };
  if(typeof module !== "undefined" && module.exports) module.exports = api; else raiz.FeiraRota = api;
})(this);
