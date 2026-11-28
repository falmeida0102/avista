# Avista — protótipo ao vivo (celular → painel)

O celular vira a câmera do ônibus, do poste ou do caminhão de lixo. A IA roda **dentro do celular**,
olhando a imagem várias vezes por segundo. Quando ela reconhece um problema, a foto, o tipo, a cor e o GPS
vão sozinhos para o painel no notebook. Ninguém aperta nada.

Tempo total para deixar pronto: cerca de 30 minutos.

## Passo 1 — Treinar a IA (15 min) no Teachable Machine
1. No notebook, abra https://teachablemachine.withgoogle.com/train/image
2. Crie as classes (o NOME importa, porque é ele que vira categoria):
   - **Normal** (rua, chão, parede, a sala do evento, tudo SEM problema). Esta é a mais importante.
   - **Lixo** (o saco de lixo que vocês vão usar na apresentação, de vários ângulos e distâncias)
   - Opcional: **Fogo** (fotos ou vídeos de fogo na tela de outro celular), **Buraco**, **Bueiro**
3. Em cada classe, clique em *Webcam* e segure o botão para gravar pelo menos 100 imagens. Mexa o objeto,
   mude a distância e a luz. Na classe Normal, grave bastante coisa diferente.
4. Clique em **Train Model** e espere terminar. Teste no próprio site.
5. Clique em **Export Model** > aba **Tensorflow.js** > **Upload my model**.
6. Copie o link que aparece (algo como `https://teachablemachine.withgoogle.com/models/AbCdEf123/`).

## Passo 2 — Configurar (2 min)
Abra o arquivo `config.js` e troque:
- `MODELO_URL`: cole o link do passo 1.6.
- `TOPICO`: troque por um nome só de vocês, por exemplo `avista-vertigo-filipe-2911`.
- `NOME`: o nome do projeto, se mudarem.

## Passo 3 — Colocar no ar com HTTPS (10 min) pelo GitHub Pages
O celular só libera a câmera em endereço `https://`.
1. Entre em https://github.com e crie um repositório **público** (ex.: `avista`).
2. Clique em *Add file* > *Upload files* e arraste TODOS os arquivos desta pasta. Clique em *Commit changes*.
3. Vá em *Settings* > *Pages*. Em *Branch*, escolha `main` e `/ (root)`. Clique em *Save*.
4. Espere 1 ou 2 minutos. O endereço será `https://SEU-USUARIO.github.io/avista/`.

## Passo 4 — Usar
- **Notebook:** abra `https://SEU-USUARIO.github.io/avista/painel.html`. Clique em *Ativar som de alerta*.
- **Celular:** leia o QR code que aparece no painel (ou abra `.../camera.html`), escolha onde a câmera está
  (Ônibus, Poste, Caminhão de lixo…) e toque em **Ligar câmera**. Permita câmera e localização.
- Passe com o celular pelo saco de lixo. Em 1 ou 2 segundos o painel mostra: foto, "Lixo na rua na [rua]",
  a cor, o órgão e o ponto no mapa.

## Dicas para a apresentação
- Teste no MESMO lugar e com a MESMA luz da apresentação. A IA treinada em 15 minutos reconhece bem o que viu
  no treino, e menos o que nunca viu. Isso é normal num protótipo.
- Se ela disparar sem motivo, grave mais imagens na classe **Normal** e treine de novo (o link continua o mesmo
  se vocês clicarem em *Update my cloud model*).
- Se demorar a disparar, baixe `LIMIAR` para 0.75 no `config.js`.
- Deixe o celular carregando: câmera e IA gastam bateria.
- Plano B sem internet: o protótipo antigo no Claude tem o modo demonstração.

## Como funciona por dentro
1. O celular filma e, a cada 0,4 s, a IA do Teachable Machine (TensorFlow.js) classifica a imagem.
2. Se a mesma classe aparece 3 vezes seguidas com 85% de certeza, conta como detecção.
3. As regras do `config.js` (não a IA) decidem a cor e o órgão: Vermelho (emergência), Laranja (urgente),
   Amarelo (prioritário), Verde (rotina).
4. O celular envia foto + dados pelo serviço gratuito ntfy.sh. O painel escuta esse canal e mostra na hora.
   O nome da rua vem do OpenStreetMap.

**Atenção:** o canal do ntfy.sh é público. Quem souber o nome do `TOPICO` vê as mensagens. Para o protótipo
está ok; não usem fotos com pessoas identificáveis. Na versão final, o envio vai para um servidor próprio,
com rostos e placas borrados no aparelho.
