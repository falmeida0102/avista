# SeeThrough

Protótipo que transforma a câmera do celular em um fiscal de rua. Ela filma, a IA reconhece o problema (lixo, buraco) e a foto, o tipo e a localização aparecem sozinhos em um painel com mapa.

Fiz em dupla com [Idalo Cavalcanti](https://www.linkedin.com/in/idalocavalcanti/) para o Desafio Cidade do Amanhã, do InovaUEFS, em novembro de 2026. Ficamos entre as 14 equipes selecionadas de 52.

**[Abrir o protótipo](https://falmeida0102.github.io/avista/)** · [Ver o painel](https://falmeida0102.github.io/avista/painel.html)

## Como funciona

1. O celular filma e a IA olha a imagem várias vezes por segundo, no próprio aparelho.
2. Se ela reconhece o mesmo problema três vezes seguidas, com pelo menos 85% de certeza, conta como detecção.
3. Regras fixas definem a urgência e o órgão responsável. Quem decide isso não é a IA.
4. O painel recebe a ocorrência na hora, marca no mapa e monta a rota de cada equipe.

A ideia é usar em ônibus, carros e pontos fixos da cidade.

## Telas

| Arquivo | O que é |
|---|---|
| `index.html` | Câmera |
| `video.html` | Teste com vídeo gravado |
| `painel.html` | Painel com mapa e lista de ocorrências |
| `rota.html` | Rotas separadas por equipe |
| `recomendacoes.html` | O que atender primeiro |

## Feito com

HTML, CSS e JavaScript, TensorFlow.js com Teachable Machine para a IA, OpenStreetMap e OSRM para mapa e rotas, e ntfy.sh para o envio. Parte do código foi escrita com ajuda de IA (Claude).

## Limites

- É um protótipo. Nenhum alerta chega a órgão público.
- O canal de envio é público, então não use com imagens de pessoas. Numa versão real, o envio iria para um servidor próprio, com rostos e placas borrados.
- O modelo foi treinado com poucas imagens e pode errar.

O passo a passo para montar o seu está no [LEIA-ME.md](LEIA-ME.md).

Filipe Carneiro · [LinkedIn](https://www.linkedin.com/in/filipe-c-11664113a)
