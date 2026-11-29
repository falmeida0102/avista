// Tratamento dos dados REAIS: só o que as câmeras e os vídeos detectaram.
// Junta registros repetidos, prioriza, monta a rota e gera recomendações.
(function(raiz){
  const PESO_COR = { vermelho: 100, laranja: 60, amarelo: 30, verde: 15 };
  const NOME_COR = { vermelho: "Emergência", laranja: "Urgente", amarelo: "Prioritário", verde: "Rotina" };

  // Números reais do Fala Feira 156 em 2025 (Prefeitura de Feira de Santana, jan/2026)
  const DADOS_156_2025 = {
    total: 29344,
    categorias: [
      ["Iluminação pública", 11711], ["Poluição sonora", 5781], ["Animais mortos", 1244],
      ["Limpeza de ruas e avenidas", 1129], ["Tapa-buracos", 984], ["Descarte irregular", 665],
      ["Terreno baldio", 658], ["Bota-fora (entulho)", 617], ["Poda de árvores", 278], ["Abelhas", 252]
    ],
    fonte: "Prefeitura de Feira de Santana, balanço do Fala Feira 156 (jan/2026)"
  };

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
      rec.push({ tipo: "Registros repetidos", cor: "azul", grupo: g, texto: `${g.itens.length} registros de "${g.titulo}" no mesmo lugar viraram 1 problema só. Uma ida, não ${g.itens.length}.` }));
    saidas(grupos, 300).filter(s => s.length > 1).forEach(s =>
      rec.push({ tipo: "Mesma saída", cor: "azul", grupo: s[0], texto: `${s.length} problemas a menos de 300 m um do outro (${s.map(g => g.titulo.toLowerCase()).join(", ")}). Resolver na mesma saída da equipe.` }));
    return rec;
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

  raiz.FeiraRota = { analisar, carregar, km, NOME_COR, DADOS_156_2025 };
})(this);
