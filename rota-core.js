// Tratamento dos dados REAIS: só o que as câmeras e os vídeos detectaram.
// Junta registros repetidos, prioriza, monta a rota e gera recomendações.
(function(raiz){
  const PESO_COR = { vermelho: 100, laranja: 60, amarelo: 30, verde: 15 };
  const NOME_COR = { vermelho: "Emergência", laranja: "Urgente", amarelo: "Prioritário", verde: "Rotina" };

  // Casos reais noticiados em Feira de Santana (com fonte). A localização é buscada pelo endereço.
  const CASOS = [
    { titulo: "Entulho na via", cor: "amarelo", orgao: "Limpeza urbana", rua: "Transversal da R. Araújo Pinho, Jardim Acácia", busca: ["Rua Araújo Pinho, Feira de Santana", "Jardim Acácia, Feira de Santana"], data: "2025-04-03", fonte: "Jornal Grande Bahia, 03/04/2025", url: "https://jornalgrandebahia.com.br/?p=1241253" },
    { titulo: "Descarte irregular de lixo", cor: "amarelo", orgao: "Limpeza urbana", rua: "Av. Transnordestina", busca: ["Avenida Transnordestina, Feira de Santana"], data: "2025-09-24", fonte: "Jornal Grande Bahia, 24/09/2025", url: "https://jornalgrandebahia.com.br/2025/09/sesp-de-feira-de-santana-intensifica-fiscalizacao-contra-descarte-irregular-de-lixo-na-avenida-transnordestina/" },
    { titulo: "Buracos por erosão no asfalto", cor: "amarelo", orgao: "Pavimentação", rua: "Av. Iguatemi, Mangabeira", busca: ["Avenida Iguatemi, Feira de Santana", "Mangabeira, Feira de Santana"], data: "2026-07-06", fonte: "Jornal Grande Bahia, 06/07/2026", url: "https://jornalgrandebahia.com.br/?p=1367376" },
    { titulo: "Asfalto deteriorado", cor: "amarelo", orgao: "Pavimentação", rua: "R. Alcides Fadigas, Queimadinha", busca: ["Rua Alcides Fadigas, Feira de Santana", "Queimadinha, Feira de Santana"], data: "2025-05-12", fonte: "Jornal Grande Bahia, 12/05/2025", url: "https://jornalgrandebahia.com.br/2025/05/feira-de-santana-rua-alcides-fadigas-no-bairro-queimadinha-necessita-de-recapeamento-asfaltico-alerta-vereador/" },
    { titulo: "Mato e lixo em terreno", cor: "verde", orgao: "Limpeza urbana", rua: "R. Francolino de Souza Matos Filho, SIM", busca: ["Rua Francolino de Souza Matos Filho, Feira de Santana", "Sim, Feira de Santana"], data: "2026-01-31", fonte: "Jornal Grande Bahia, 31/01/2026", url: "https://jornalgrandebahia.com.br/2026/01/vereador-pede-limpeza-de-canteiros-e-terrenos-baldios-no-bairro-sim-e-cobra-acao-da-prefeitura-de-feira-de-santana-por-risco-a-saude-publica/" },
    { titulo: "Rua sem pavimento, com lama", cor: "verde", orgao: "Pavimentação", rua: "R. Nilo Peçanha, Tomba", busca: ["Rua Nilo Peçanha, Feira de Santana", "Tomba, Feira de Santana"], data: "2026-03-14", fonte: "Jornal Grande Bahia, 14/03/2026", url: "https://jornalgrandebahia.com.br/2026/03/moradores-do-bairro-tomba-cobram-pavimentacao-da-rua-nilo-pecanha-e-instalacao-de-rede-de-esgoto-em-feira-de-santana/" }
  ];

  const espera = ms => new Promise(r => setTimeout(r, ms));
  async function geocodificar(textos){
    for(const q of textos){
      const chave = "st-geo-" + q;
      try{ const c = localStorage.getItem(chave); if(c) return JSON.parse(c); }catch(e){}
      try{
        const url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=br&viewbox=-39.10,-12.13,-38.85,-12.36&bounded=1&q=" + encodeURIComponent(q);
        const j = await (await fetch(url, { headers: { "Accept-Language": "pt-BR" } })).json();
        await espera(1100);
        if(j && j[0]){ const p = { lat: +j[0].lat, lon: +j[0].lon }; try{ localStorage.setItem(chave, JSON.stringify(p)); }catch(e){} return p; }
      }catch(e){}
    }
    return null;
  }
  async function casosReais(){
    const out = [];
    for(const c of CASOS){
      const p = await geocodificar(c.busca);
      if(p) out.push({ id: "caso-" + c.data + c.rua, titulo: c.titulo, cor: c.cor, orgao: c.orgao, lat: p.lat, lon: p.lon, rua: c.rua,
        hora: Date.parse(c.data), fonte: c.fonte, url: c.url, origem: "noticia", foto: null });
    }
    return out;
  }

  function km(a, b){
    const R = 6371, r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  // 1) Mesmo tipo a até `raioM` metros = o mesmo problema
  function agrupar(registros, raioM){
    const grupos = [];
    registros.slice().sort((a, b) => a.hora - b.hora).forEach(p => {
      const g = grupos.find(g => g.titulo === p.titulo && km(g, p) * 1000 <= raioM);
      if(g){ g.itens.push(p); const k = g.itens.length; g.lat += (p.lat - g.lat) / k; g.lon += (p.lon - g.lon) / k; }
      else grupos.push({ titulo: p.titulo, cor: p.cor, orgao: p.orgao, lat: p.lat, lon: p.lon, rua: p.rua, itens: [p] });
    });
    grupos.forEach(g => {
      g.foto = (g.itens.find(i => i.foto) || {}).foto || null;
      g.primeiro = g.itens[0].hora; g.ultimo = g.itens[g.itens.length - 1].hora;
      g.fontes = [...new Set(g.itens.map(i => i.fonte).filter(Boolean))];
      // 2) Prioridade: gravidade + quantas vezes foi visto
      g.prioridade = (PESO_COR[g.cor] || 15) + 5 * (g.itens.length - 1);
    });
    return grupos.sort((a, b) => b.prioridade - a.prioridade);
  }

  function extensao(pontos){ let t = 0; for(let i = 1; i < pontos.length; i++) t += km(pontos[i - 1], pontos[i]); return t; }

  // 3) Rota: começa no problema mais grave e segue pelo mais próximo, com melhoria 2-opt
  function rotaOtimizada(grupos){
    if(grupos.length < 2) return grupos.slice();
    const resto = grupos.slice(1), ordem = [grupos[0]];
    while(resto.length){ const at = ordem[ordem.length - 1]; let mi = 0; resto.forEach((p, i) => { if(km(at, p) < km(at, resto[mi])) mi = i; }); ordem.push(resto.splice(mi, 1)[0]); }
    let melhorou = true;
    while(melhorou){
      melhorou = false;
      for(let i = 1; i < ordem.length - 1; i++) for(let j = i + 1; j < ordem.length; j++){
        const nova = ordem.slice(0, i).concat(ordem.slice(i, j + 1).reverse(), ordem.slice(j + 1));
        if(extensao(nova) + 1e-9 < extensao(ordem)){ ordem.splice(0, ordem.length, ...nova); melhorou = true; }
      }
    }
    return ordem;
  }

  // Problemas a até `raioM` metros uns dos outros saem juntos
  function saidas(grupos, raioM){
    const pai = grupos.map((_, i) => i), f = i => pai[i] === i ? i : (pai[i] = f(pai[i]));
    for(let i = 0; i < grupos.length; i++) for(let j = i + 1; j < grupos.length; j++)
      if(km(grupos[i], grupos[j]) * 1000 <= raioM) pai[f(i)] = f(j);
    const m = {}; grupos.forEach((g, i) => { (m[f(i)] = m[f(i)] || []).push(g); });
    return Object.values(m);
  }

  function recomendacoes(grupos){
    const rec = [];
    grupos.filter(g => g.cor === "vermelho" || g.cor === "laranja").forEach(g =>
      rec.push({ tipo: "Atender primeiro", cor: g.cor, grupo: g, texto: `${g.titulo}${g.rua ? " · " + g.rua : ""}. ${NOME_COR[g.cor]}: acionar ${g.orgao}.` }));
    grupos.filter(g => g.itens.length > 1).forEach(g =>
      rec.push({ tipo: "Mesmo problema", cor: "azul", grupo: g, texto: `${g.titulo}: visto ${g.itens.length} vezes no mesmo lugar. Tratado como 1 problema, 1 visita.` }));
    saidas(grupos, 300).filter(s => s.length > 1).forEach(s =>
      rec.push({ tipo: "Mesma saída", cor: "azul", grupo: s[0], texto: `${s.length} problemas a menos de 300 m um do outro (${s.map(g => g.titulo.toLowerCase()).join(", ")}). Resolver na mesma saída da equipe.` }));
    return rec;
  }

  // Cada problema vai para a equipe certa: rotas separadas
  const EQUIPES = { limpeza: "Limpeza urbana", pavimentacao: "Pavimentação", outros: "Drenagem e emergências" };
  function equipeDe(r){
    const t = ((r.orgao || "") + " " + (r.titulo || "")).toLowerCase();
    if(/limpeza|coleta|lixo|entulho|mato|descarte/.test(t)) return "limpeza";
    if(/paviment|buraco|asfalto/.test(t)) return "pavimentacao";
    return "outros";
  }

  function analisar(registros){
    const grupos = agrupar(registros, 40);
    const chegada = registros.slice().sort((a, b) => a.hora - b.hora);
    const ordem = rotaOtimizada(grupos);
    return { registros, grupos, ordem, kmSemTratar: extensao(chegada), kmRota: extensao(ordem), recomendacoes: recomendacoes(grupos), saidas: saidas(grupos, 300) };
  }

  // Lê do canal o que câmeras e vídeos enviaram nas últimas `horas`
  async function carregar(U, horas){
    const out = [];
    const txt = await (await fetch(U.urlTopico() + "/json?poll=1&since=" + (horas || 24) + "h")).text();
    txt.split("\n").forEach(l => {
      let m; try{ m = JSON.parse(l); }catch(e){ return; }
      if(m.event && m.event !== "message") return;
      let d = null; try{ d = JSON.parse(m.message); }catch(e){ try{ d = JSON.parse(decodeURIComponent(m.message)); }catch(e2){} }
      if(!d || d.app !== "avista" || typeof d.lat !== "number" || typeof d.lon !== "number") return;
      const foto = m.attachment && /^https:\/\//.test(m.attachment.url) ? m.attachment.url : null;
      out.push({ id: m.id, titulo: d.titulo, cor: d.cor || "verde", orgao: d.orgao || "Triagem do 156", lat: d.lat, lon: d.lon,
        hora: m.time ? m.time * 1000 : Date.parse(d.hora), fonte: d.fonte, confianca: d.confianca, foto });
    });
    return out;
  }

  async function carregarTudo(U, horas){
    let cam = []; try{ cam = await carregar(U, horas); }catch(e){}
    cam.forEach(r => r.origem = "camera");
    const casos = await casosReais();
    return cam.concat(casos);
  }

  // Melhor caminho pelas ruas (OSRM): começa no mais grave e escolhe a melhor ordem para o resto
  async function rotaPelasRuas(ordem){
    if(ordem.length < 2) return null;
    const coords = ordem.map(g => g.lon.toFixed(6) + "," + g.lat.toFixed(6)).join(";");
    const r = await fetch("https://router.project-osrm.org/trip/v1/driving/" + coords + "?source=first&roundtrip=false&geometries=geojson&overview=full");
    const j = await r.json();
    if(j.code !== "Ok" || !j.trips || !j.trips[0]) return null;
    const seq = ordem.map((g, i) => ({ g, k: j.waypoints[i].waypoint_index })).sort((a, b) => a.k - b.k).map(x => x.g);
    return { ordem: seq, km: j.trips[0].distance / 1000, min: j.trips[0].duration / 60, linha: j.trips[0].geometry.coordinates.map(([lon, lat]) => [lat, lon]) };
  }

  raiz.FeiraRota = { analisar, carregar, carregarTudo, rotaPelasRuas, km, NOME_COR, EQUIPES, equipeDe };
})(this);
