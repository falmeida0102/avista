// Funções usadas pelas duas páginas
(function(){
  const C = window.AVISTA;
  const NIVEL = {
    vermelho: "Vermelho · Emergência",
    laranja: "Laranja · Urgente",
    amarelo: "Amarelo · Prioritário",
    verde: "Verde · Rotina"
  };
  function semAcento(s){ return String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,""); }
  function categoriaDaClasse(nomeClasse){
    const n = semAcento(nomeClasse);
    for(const cat of C.CATEGORIAS){
      if(cat.chaves.some(k => n.includes(semAcento(k)))) return cat;
    }
    return { titulo: nomeClasse, cor: "verde", orgao: "Triagem do Fala Feira 156", acao: "Triagem por um atendente" };
  }
  function topicoValido(){ return /^[A-Za-z0-9_-]{6,64}$/.test(C.TOPICO); }
  function urlTopico(){ return "https://ntfy.sh/" + encodeURIComponent(C.TOPICO); }
  function el(tag, attrs, ...kids){
    const n = document.createElement(tag);
    if(attrs) for(const [k,v] of Object.entries(attrs)){ if(k === "class") n.className = v; else n.setAttribute(k, v); }
    for(const k of kids){ if(k != null) n.append(k); }
    return n;
  }
  const ABAS = [["index.html","Câmera"],["video.html","Vídeo"],["painel.html","Mapa ao vivo"],["rota.html","Rotas"],["recomendacoes.html","Recomendações"]];
  const atual = (location.pathname.split("/").pop() || "index.html");
  document.querySelectorAll("[data-abas]").forEach(nav => {
    ABAS.forEach(([href, nome]) => { const a = el("a", { href }, nome); if(href === atual) a.setAttribute("aria-current", "page"); nav.append(a); });
  });
  window.AvistaComum = { NIVEL, categoriaDaClasse, topicoValido, urlTopico, el };
  document.title = document.title.replace("{NOME}", C.NOME);
  document.querySelectorAll("[data-nome]").forEach(e => e.textContent = C.NOME);
})();
