// =====================================================================
// CONFIGURAÇÃO — troque só o que está aqui
// =====================================================================
window.AVISTA = {
  // Nome que aparece nas telas
  NOME: "SeeThrough",

  // Link do modelo do Teachable Machine (termina com "/").
  // Exemplo: "https://teachablemachine.withgoogle.com/models/AbCdEf123/"
  MODELO_URL: "https://teachablemachine.withgoogle.com/models/a8BEJGKuZ/",

  // Modelo só para a aba Vídeo (buracos). Deixe "" para usar o mesmo da câmera.
  MODELO_VIDEO_URL: "https://teachablemachine.withgoogle.com/models/9Sne1OtEl/",

  // Canal que liga o celular ao painel. Troque por algo só de vocês
  // (letras, números e hífen). Os dois aparelhos usam o mesmo arquivo, então ficam iguais.
  TOPICO: "seethrough-vertigo-2911b",

  // Sensibilidade da detecção
  LIMIAR: 0.85,          // certeza mínima (0 a 1) para contar
  QUADROS_SEGUIDOS: 3,   // quantas leituras seguidas precisam concordar
  INTERVALO_MS: 400,     // de quanto em quanto tempo a IA olha a imagem
  ESPERA_MESMO_PROBLEMA_S: 20, // não reenviar o mesmo tipo antes desse tempo

  // Como cada classe do Teachable Machine vira categoria, cor e órgão.
  // "chaves" = palavras que podem aparecer no NOME da classe que vocês criarem.
  CATEGORIAS: [
    { chaves: ["normal", "nada", "limpo", "fundo", "vazio", "rua"], ignorar: true },
    { chaves: ["fogo", "incendio", "incêndio", "fumaca", "fumaça", "queimada"],
      titulo: "Foco de incêndio", cor: "vermelho",
      orgao: "Corpo de Bombeiros (193)", acao: "Alerta imediato" },
    { chaves: ["fio", "poste caido", "energia"],
      titulo: "Fio de energia caído", cor: "vermelho",
      orgao: "Coelba e Defesa Civil", acao: "Alerta imediato" },
    { chaves: ["bueiro", "boca de lobo"],
      titulo: "Bueiro aberto", cor: "laranja",
      orgao: "Serviços Públicos · drenagem", acao: "Atendimento em até 24 h" },
    { chaves: ["alag", "enchente", "agua", "água"],
      titulo: "Alagamento", cor: "laranja",
      orgao: "Defesa Civil (199)", acao: "Atendimento em até 24 h" },
    { chaves: ["buraco", "asfalto", "cratera"],
      titulo: "Buraco na via", cor: "amarelo",
      orgao: "Serviços Públicos · pavimentação", acao: "Atendimento em até 7 dias" },
    { chaves: ["lixo", "saco", "entulho"],
      titulo: "Lixo na rua", cor: "verde",
      orgao: "Limpeza urbana · coleta", acao: "Caminhão de coleta da próxima rota" }
  ],

  // Tipos de câmera que dá para escolher no celular
  FONTES: ["Ônibus · linha 080", "Poste · cruzamento", "Caminhão de lixo", "Carro de aplicativo", "Mototáxi"]
};
