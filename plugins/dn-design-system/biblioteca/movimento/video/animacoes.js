/* DS_MOTION — as 61 animações do Estúdio de Motion (ramonrgt/estudio-motion) para a camada Movimento do DN Design System.
 * Arquivo GERADO por gerar.mjs a partir de estudio/index.html. Não edite à mão: rode "node gerar.mjs" de novo.
 * Script clássico (sem import/export): pode ser embutido inline numa página do Artifact.
 *
 * API
 *   DS_MOTION.animacoes            lista: { numero, nome, termo, grupo, duracao, id, faz, quando, dica, layers, html, draw(t, r) }
 *   DS_MOTION.montar(elemento)     cria um palco 16:9 (mundo 1280×720 escalado à largura) dentro de qualquer elemento; devolve o palco
 *   palco.tocar(n, opcoes)         toca a animação n (1–61, id, nome ou termo); opcoes: { loop = true, velocidade = 1, cor, pausaFinal = 0.8, aoTerminar }
 *   palco.parar()                  para o relógio (o quadro atual fica na tela)
 *   palco.quadro(t)                desenha o quadro no tempo t (s), sem tocar — draw é função pura de t
 *   palco.cor(c)                   troca a cor de destaque na hora (reabre a animação atual no mesmo tempo)
 *   palco.destruir()               para e remove o palco do elemento
 *   DS_MOTION.tocar(n, opcoes) / DS_MOTION.parar()   atalhos para o último palco montado
 *   DS_MOTION.buscar(x)            acha por número, id, nome ou termo (devolve o objeto ou null)
 * Cor de destaque: opcoes.cor > variável CSS --primaria do elemento > lime #B7F34A (o padrão do Estúdio).
 * Fontes: Inter, Inter Tight, JetBrains Mono e Caveat (Google Fonts) devem estar carregadas na página.
 * Movimento reduzido: com prefers-reduced-motion, tocar() mostra o quadro final parado (opcoes.ignorarReducao = true força tocar).
 * Exemplo:  const p = DS_MOTION.montar(document.querySelector('#tela')); p.tocar(37, { cor: '#FF5A5F' });
 */
(function () {
// ───────── tempo e curvas (tudo é função pura do tempo t, em segundos) ─────────
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const sg = (t, a, b) => cl((t - a) / (b - a));
const L = (a, b, p) => a + (b - a) * p;
const oC = p => 1 - Math.pow(1 - p, 3), iC = p => p * p * p, ioC = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const oE = p => p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
const oB = (p, s = 1.70158) => p <= 0 ? 0 : 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2);
const hs = (i, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const PI = Math.PI;
// aplica transformações: x, y, s, sx, sy, r (graus), rx, ry, o (opacidade), b (desfoque)
function T(el, o) {
  if (!el) return;
  let s = el.classList.contains('c') ? 'translate(-50%,-50%) ' : '';
  s += `translate(${(o.x || 0).toFixed(2)}px,${(o.y || 0).toFixed(2)}px)`;
  if (o.rx) s += ` rotateX(${o.rx}deg)`;
  if (o.ry) s += ` rotateY(${o.ry}deg)`;
  if (o.r) s += ` rotate(${o.r}deg)`;
  if (o.s != null) s += ` scale(${Math.max(o.s, .0001)})`;
  if (o.sx != null || o.sy != null) s += ` scale(${Math.max(o.sx ?? 1, .0001)},${Math.max(o.sy ?? 1, .0001)})`;
  el.style.transform = s;
  if (o.o != null) el.style.opacity = cl(o.o);
  if (o.b != null) el.style.filter = o.b > .05 ? `blur(${o.b.toFixed(1)}px)` : 'none';
}
const clipR = (el, p) => el.style.clipPath = `inset(0 ${(100 - p * 100).toFixed(2)}% 0 0)`;
let LIME = '#B7F34A', ACC_RGB = '183,243,74'; const INK = '#0B0D12'; // DS: destaque trocável
const starPath = (cx, cy, R, r) => { let d = ''; for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, rr = k % 2 ? r : R; d += (k ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); } return d + 'Z'; };

// ───────── as animações (01–30: vol. 1; 31–61: vol. 2) ─────────
// layers: [nome, papel, início, fim] de cima para baixo (como na linha do tempo do After Effects)
const A = [];

// ── CAIXAS DE TEXTO ──
A.push({ id: 'lower-third', cat: 'Caixas de texto', pt: 'Rodapé em camadas', en: 'Layered lower third',
  faz: 'Barra verde cresce, a caixa abre a partir dela e o nome e o cargo sobem de dentro da caixa. A saída é o mesmo caminho ao contrário.',
  quando: 'Entrevista, depoimento, live, apresentar quem está falando.',
  dica: 'A caixa é a máscara (track matte) do nome e do cargo: o texto sobe de dentro dela em vez de aparecer com fade. Cada camada entra 100 ms depois da anterior e sai na ordem inversa.',
  pedido: 'quero um Lower third em camadas com nome e cargo', dur: 3.2,
  layers: [['Nome', 'texto', .35, 2.6], ['Cargo', 'texto', .45, 2.7], ['Caixa (máscara)', 'forma', .15, 2.85], ['Barra verde', 'forma', 0, 3.0], ['Vídeo', 'fundo', 0, 3.2]],
  html: `<div class="scene"></div>
  <div class="a" data-r="bar" style="left:96px;top:520px;width:10px;height:110px;background:${LIME};transform-origin:50% 100%"></div>
  <div class="a" data-r="box" style="left:106px;top:520px;width:560px;height:110px;background:rgba(12,14,19,.92);overflow:hidden">
    <div class="a" data-r="nm" style="left:30px;top:16px;font:700 42px/1.1 var(--fd);color:#F4F5F7">Ana Souza</div>
    <div class="a" data-r="rl" style="left:30px;top:68px;font:500 23px/1.2 var(--fb);color:#A3A9B6">Gerente · Loja Centro</div>
  </div>`,
  draw(t, r) {
    T(r.bar, { sy: oE(sg(t, 0, .4)) * (1 - iC(sg(t, 2.7, 3.0))) });
    clipR(r.box, oE(sg(t, .15, .65)) * (1 - ioC(sg(t, 2.45, 2.85))));
    T(r.nm, { y: 70 * (1 - oE(sg(t, .35, .85))) - 70 * iC(sg(t, 2.3, 2.6)) });
    T(r.rl, { y: 60 * (1 - oE(sg(t, .45, .95))) - 60 * iC(sg(t, 2.38, 2.68)) });
  } });

A.push({ id: 'chat', cat: 'Caixas de texto', pt: 'Conversa de chat', en: 'Chat bubbles',
  faz: 'Balões de mensagem nascem do canto da "cauda", o indicador de digitando aparece antes da resposta e a conversa sobe a cada balão novo.',
  quando: 'Atendimento, depoimento de cliente, contar uma história em mensagens.',
  dica: 'Ponto de âncora de cada balão no canto da cauda (embaixo, do lado de quem fala). A conversa inteira é filha de uma camada nula: para subir a pilha você anima só esse pai.',
  pedido: 'quero a conversa em Chat bubbles, com o digitando antes da resposta', dur: 3.3,
  layers: [['Balão 3', 'texto', 2.4, 3.3], ['Balão 2', 'texto', 1.6, 3.3], ['Digitando…', 'detalhe', .8, 1.6], ['Balão 1', 'texto', .2, 3.3], ['Pilha (nulo que sobe)', 'controle', .2, 2.8], ['Tela do celular', 'fundo', 0, 3.3]],
  html: `<div class="grid"></div>
  <div class="a" style="left:430px;top:50px;width:420px;height:620px;border-radius:40px;background:#11141B;border:1px solid #2A303C;overflow:hidden">
    <div class="a" style="left:0;top:0;width:420px;height:84px;background:#181C25;border-bottom:1px solid #2A303C"></div>
    <div class="a" style="left:24px;top:20px;width:44px;height:44px;border-radius:50%;background:${LIME};color:${INK};font:800 22px/44px var(--fd);text-align:center">L</div>
    <div class="a" style="left:80px;top:20px;font:700 20px/1.2 var(--fb)">Loja Centro</div>
    <div class="a" style="left:80px;top:46px;font:500 15px/1.2 var(--fb);color:${LIME}">online</div>
    <div class="a" data-r="col" style="left:20px;width:380px;top:auto;bottom:24px;display:flex;flex-direction:column;gap:12px">
      <div class="bl" data-r="b1">Oi! Tem o tênis no 42?</div>
      <div class="br" data-r="b2">Tem sim! Separo pra você 😊</div>
      <div class="bl" data-r="b3">Perfeito, passo aí hoje 🙌</div>
    </div>
    <div class="br a" data-r="ty" style="left:auto;right:20px;top:auto;bottom:24px;display:flex;gap:7px;padding:20px 22px">
      <i data-r="d0" style="width:11px;height:11px;border-radius:50%;background:${INK};display:block"></i><i data-r="d1" style="width:11px;height:11px;border-radius:50%;background:${INK};display:block"></i><i data-r="d2" style="width:11px;height:11px;border-radius:50%;background:${INK};display:block"></i>
    </div>
  </div>`,
  init(r) { r._h = [r.b1, r.b2, r.b3].map(b => b.offsetHeight + 12); r._ht = r.ty.offsetHeight + 12; },
  draw(t, r) {
    const ts = [.2, 1.6, 2.4]; let off = 0;
    [r.b1, r.b2, r.b3].forEach((b, k) => {
      const p = sg(t, ts[k], ts[k] + .35); off += (1 - oC(sg(t, ts[k], ts[k] + .3))) * r._h[k];
      T(b, { s: L(.35, 1, oB(p, 1.6)), o: sg(t, ts[k], ts[k] + .1) });
    });
    const pt = oC(sg(t, .8, 1.0)) * (1 - sg(t, 1.5, 1.62));
    off -= pt * r._ht * (t < 1.6 ? 1 : 0);
    T(r.col, { y: off });
    T(r.ty, { s: L(.4, 1, oB(sg(t, .8, 1.05), 1.6)) * (1 - sg(t, 1.5, 1.6)), o: t > .8 && t < 1.6 ? 1 : 0 });
    [r.d0, r.d1, r.d2].forEach((d, i) => d.style.transform = `translateY(${(-7 * Math.max(0, Math.sin(t * 9 - i * .9))).toFixed(1)}px)`);
  } });

A.push({ id: 'callout', cat: 'Caixas de texto', pt: 'Chamada com linha', en: 'Callout / Leader line',
  faz: 'Um ponto pulsa sobre o produto, uma linha se desenha até o lado e abre uma caixa com a informação.',
  quando: 'Mostrar detalhe de produto, tutorial, apontar algo no vídeo.',
  dica: 'Ordem de causa: ponto → linha → caixa → texto, cada um começa quando o anterior chega. Ligue tudo como filho do ponto: se o produto se mexer no vídeo, a chamada vai junto.',
  pedido: 'quero um Callout apontando a bateria do fone', dur: 3.0,
  layers: [['Texto', 'texto', 1.1, 3], ['Caixa', 'forma', .95, 3], ['Linha', 'forma', .45, 3], ['Anel do pulso', 'detalhe', .3, 1.6], ['Ponto', 'forma', .1, 3], ['Produto', 'fundo', 0, 3]],
  html: `<div class="grid"></div>
  <div class="c" style="left:430px;top:380px;width:360px;height:360px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#4A5262,#171A22 70%);box-shadow:0 40px 90px rgba(0,0,0,.6)"></div>
  <div class="c" style="left:430px;top:380px;width:200px;height:200px;border-radius:50%;border:14px solid #262B36;background:#101318"></div>
  <svg class="a" width="1280" height="720"><path data-r="ln" d="M520 320 L700 200 L900 200" fill="none" stroke="${LIME}" stroke-width="3" pathLength="1" stroke-dasharray="1 1"/></svg>
  <div class="c" data-r="ring" style="left:520px;top:320px;width:44px;height:44px;border-radius:50%;border:3px solid ${LIME}"></div>
  <div class="c" data-r="dot" style="left:520px;top:320px;width:20px;height:20px;border-radius:50%;background:${LIME};box-shadow:0 0 20px ${LIME}"></div>
  <div class="a" data-r="box" style="left:900px;top:150px;width:310px;height:108px;background:#F4F5F7;border-radius:4px 14px 14px 14px;overflow:hidden">
    <div class="a" data-r="t1" style="left:22px;top:16px;font:800 32px/1.1 var(--fd);color:${INK}">Bateria de 30 h</div>
    <div class="a" data-r="t2" style="left:22px;top:60px;font:500 20px/1.2 var(--fb);color:#4A5160">carrega em 15 min</div>
  </div>`,
  draw(t, r) {
    T(r.dot, { s: oB(sg(t, .1, .4), 2.2) });
    const rp = sg(t, .3, 1.0), rp2 = sg(t, .9, 1.6); T(r.ring, { s: 1 + 2.2 * oC(t < .9 ? rp : rp2), o: t < .3 ? 0 : 1 - (t < .9 ? rp : rp2) });
    r.ln.style.strokeDashoffset = 1 - ioC(sg(t, .45, 1.0));
    clipR(r.box, oE(sg(t, .95, 1.4)));
    T(r.t1, { y: 40 * (1 - oE(sg(t, 1.1, 1.5))), o: sg(t, 1.1, 1.3) });
    T(r.t2, { y: 30 * (1 - oE(sg(t, 1.2, 1.6))), o: sg(t, 1.2, 1.4) });
  } });

A.push({ id: 'quote', cat: 'Caixas de texto', pt: 'Cartão de citação', en: 'Quote card',
  faz: 'As aspas grandes caem com um quique, as linhas da frase sobem por máscara, um fio se desenha e o autor entra por último.',
  quando: 'Depoimento, frase de cliente, citação de especialista.',
  dica: 'Aspas, cada linha, fio e autor são camadas separadas. As aspas são decoração (podem ter overshoot); o texto entra limpo, com máscara e sem quique, para não cansar a leitura.',
  pedido: 'quero o depoimento num Quote card com as aspas caindo', dur: 3.0,
  layers: [['Autor', 'texto', 1.35, 3], ['Fio', 'forma', 1.15, 3], ['Linha 2', 'texto', .5, 3], ['Linha 1', 'texto', .38, 3], ['Aspas', 'detalhe', .1, 3], ['Fundo', 'fundo', 0, 3]],
  html: `<div class="grid"></div>
  <div class="a" data-r="qm" style="left:170px;top:80px;font:900 260px/1 var(--fd);color:${LIME}">“</div>
  <div class="a" style="left:200px;top:290px;font:700 64px/1.15 var(--fd);letter-spacing:-.01em">
    <div class="ln"><span data-r="l1">Atendimento que parece</span></div>
    <div class="ln"><span data-r="l2" style="color:${LIME}">conversa de vizinho.</span></div>
  </div>
  <div class="a" data-r="fio" style="left:204px;top:470px;width:120px;height:3px;background:#F4F5F7;transform-origin:0 50%"></div>
  <div class="a" data-r="au" style="left:204px;top:494px;font:500 24px/1.3 var(--fb);color:#A3A9B6">Marina · cliente desde 2021</div>`,
  draw(t, r) {
    const q = sg(t, .1, .6); T(r.qm, { y: -80 * (1 - oB(q, 2)), s: L(1.4, 1, oC(q)), o: sg(t, .1, .25) });
    T(r.l1, { y: 80 * (1 - oE(sg(t, .38, 1.0))) }); T(r.l2, { y: 80 * (1 - oE(sg(t, .5, 1.12))) });
    T(r.fio, { sx: oE(sg(t, 1.15, 1.6)) });
    T(r.au, { x: -30 * (1 - oE(sg(t, 1.35, 1.8))), o: sg(t, 1.35, 1.6) });
  } });

A.push({ id: 'notificacao', cat: 'Caixas de texto', pt: 'Notificação', en: 'Push notification',
  faz: 'O aviso desce do topo com um leve passo além do ponto, o vídeo escurece um pouco embaixo, e depois o aviso sobe e some.',
  quando: 'Pedido confirmado, mensagem chegando, alerta de oferta dentro do vídeo.',
  dica: 'A sombra é uma camada própria embaixo do aviso, mais desfocada e 50 ms atrasada: dá a sensação de altura. Uma camada preta a 20% sobre o vídeo faz o aviso ler melhor sem tapar nada.',
  pedido: 'quero uma Push notification descendo com "seu pedido saiu"', dur: 3.1,
  layers: [['Aviso', 'texto', .3, 2.75], ['Sombra do aviso', 'detalhe', .35, 2.8], ['Escurecer vídeo', 'controle', .3, 2.8], ['Vídeo', 'fundo', 0, 3.1]],
  html: `<div class="scene"></div>
  <div class="a" data-r="dim" style="inset:0;width:1280px;height:720px;background:#000"></div>
  <div class="a" data-r="sh" style="left:400px;top:52px;width:480px;height:92px;border-radius:26px;background:#000;filter:blur(22px)"></div>
  <div class="a" data-r="bn" style="left:380px;top:36px;width:520px;height:104px;border-radius:28px;background:rgba(34,37,46,.82);backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.14)">
    <div class="a" style="left:20px;top:22px;width:60px;height:60px;border-radius:16px;background:${LIME};color:${INK};font:900 32px/60px var(--fd);text-align:center">F</div>
    <div class="a" style="left:98px;top:22px;font:700 22px/1.2 var(--fb)">Fale com o dono</div>
    <div class="a" style="left:98px;top:54px;font:500 20px/1.2 var(--fb);color:#C9CDD6">Seu pedido saiu para entrega 🚚</div>
    <div class="a" style="left:446px;top:24px;font:500 16px/1 var(--fb);color:#9AA1AE">agora</div>
  </div>`,
  draw(t, r) {
    const yi = (d) => L(-180, 0, oB(sg(t, .3 + d, .8 + d), 1.3)) - 200 * iC(sg(t, 2.4 + d, 2.75 + d));
    T(r.bn, { y: yi(0) }); T(r.sh, { y: yi(.05) + 16, o: .55 });
    r.dim.style.opacity = .22 * (oC(sg(t, .3, .6)) - sg(t, 2.4, 2.8));
  } });

A.push({ id: 'pilula', cat: 'Caixas de texto', pt: 'Pílula que vira caixa', en: 'Container morph',
  faz: 'Um botão redondo nasce, estica até virar uma pílula com título e depois cresce para baixo, virando uma caixa com o texto completo.',
  quando: 'Aviso de benefício, "saiba mais", interface que se abre dentro do vídeo.',
  dica: 'A forma muda de tamanho (largura e altura do retângulo), não de escala: assim o canto arredondado não deforma. O texto é outra camada e só entra quando a forma termina de crescer.',
  pedido: 'quero um Container morph: botão vira pílula e depois caixa com o texto', dur: 3.0,
  layers: [['Texto do corpo', 'texto', 1.7, 3], ['Título', 'texto', 1.0, 3], ['Ícone', 'detalhe', .1, 3], ['Caixa (forma)', 'forma', .1, 3], ['Fundo', 'fundo', 0, 3]],
  html: `<div class="grid"></div>
  <div class="a" data-r="bx" style="left:340px;top:240px;background:#F4F5F7;overflow:hidden;box-shadow:0 30px 60px rgba(0,0,0,.45);transform-origin:32px 32px">
    <div class="a" data-r="ic" style="left:8px;top:8px;width:48px;height:48px;border-radius:50%;background:${LIME};color:${INK};font:800 30px/48px var(--fd);text-align:center">✓</div>
    <div class="a" data-r="tt" style="left:76px;top:13px;white-space:nowrap;font:800 30px/38px var(--fd);color:${INK}">Frete grátis</div>
    <div class="a" data-r="bd" style="left:28px;top:96px;width:540px;font:500 25px/1.4 var(--fb);color:#3B414E">Em compras acima de R$ 199, para todo o Brasil, sem cupom.</div>
  </div>`,
  draw(t, r) {
    const w = L(64, 600, ioC(sg(t, .6, 1.1))), h = L(64, 240, ioC(sg(t, 1.2, 1.7)));
    r.bx.style.width = w + 'px'; r.bx.style.height = h + 'px'; r.bx.style.borderRadius = Math.min(32, h / 2) + 'px';
    T(r.bx, { s: oB(sg(t, .1, .4), 2.2) });
    T(r.ic, { r: -90 * (1 - oC(sg(t, .2, .6))) });
    T(r.tt, { x: -20 * (1 - oE(sg(t, 1.0, 1.4))), o: sg(t, 1.0, 1.2) });
    T(r.bd, { y: 24 * (1 - oE(sg(t, 1.7, 2.1))), o: sg(t, 1.7, 1.9) });
  } });

A.push({ id: 'caixa-revela', cat: 'Caixas de texto', pt: 'Caixa que revela', en: 'Box wipe reveal',
  faz: 'Uma caixa colorida passa por cima de cada linha e, quando sai, o texto já está lá. Fecha com um selo de desconto.',
  quando: 'Promoção, chamada de notícia, título de Reels com energia.',
  dica: 'A caixa fica numa camada acima do texto. O texto liga exatamente no quadro em que a caixa cobre a linha toda; a caixa entra pela esquerda e sai pela direita (troca o ponto de âncora no meio).',
  pedido: 'quero o título da promoção em Box wipe reveal', dur: 3.0,
  layers: [['Selo -40%', 'detalhe', 1.1, 3], ['Caixa 2', 'forma', .18, .93], ['Linha 2', 'texto', .54, 3], ['Caixa 1', 'forma', 0, .75], ['Linha 1', 'texto', .36, 3], ['Fundo', 'fundo', 0, 3]],
  html: `<div class="grid"></div>
  <div class="a" data-r="t1" style="left:180px;top:200px;font:900 120px/1 var(--fd);letter-spacing:-.02em;white-space:nowrap">PROMOÇÃO</div>
  <div class="a" data-r="k1" style="left:170px;top:192px;height:136px;background:${LIME}"></div>
  <div class="a" data-r="t2" style="left:180px;top:340px;font:900 120px/1 var(--fd);letter-spacing:-.02em;color:${LIME};white-space:nowrap">DE INVERNO</div>
  <div class="a" data-r="k2" style="left:170px;top:332px;height:136px;background:#F4F5F7"></div>
  <div class="c" data-r="sl" style="left:1040px;top:250px;width:180px;height:180px;border-radius:50%;background:#FF4D6D;color:#fff;font:900 52px/180px var(--fd);text-align:center">-40%</div>`,
  init(r) { r.k1.style.width = r.t1.offsetWidth + 20 + 'px'; r.k2.style.width = r.t2.offsetWidth + 20 + 'px'; },
  draw(t, r) {
    [[r.k1, r.t1, 0], [r.k2, r.t2, .18]].forEach(([k, tx, d]) => {
      if (t < d + .36) { k.style.transformOrigin = '0 50%'; T(k, { sx: oE(sg(t, d, d + .36)) }); }
      else { k.style.transformOrigin = '100% 50%'; T(k, { sx: 1 - ioC(sg(t, d + .4, d + .75)) }); }
      tx.style.opacity = t >= d + .36 ? 1 : 0;
    });
    T(r.sl, { s: oB(sg(t, 1.1, 1.45), 2.5), r: L(-40, -12, oC(sg(t, 1.1, 1.6))) });
  } });

A.push({ id: 'etiqueta', cat: 'Caixas de texto', pt: 'Etiqueta de preço', en: 'Price tag swing',
  faz: 'A etiqueta cai pendurada no pino, balança como pêndulo e vai parando. Depois o preço antigo ganha um risco.',
  quando: 'Preço, oferta, lançamento com valor, vitrine.',
  dica: 'Ponto de âncora no furo da etiqueta: toda rotação gira em volta dele. Preço, preço antigo e risco são filhos da etiqueta, então balançam junto sem animar nada neles.',
  pedido: 'quero o preço numa Price tag balançando', dur: 3.2,
  layers: [['Risco no preço antigo', 'detalhe', 1.6, 3.2], ['Preços', 'texto', 0, 3.2], ['Etiqueta (pai)', 'forma', 0, 3.2], ['Pino', 'controle', 0, 3.2], ['Fundo', 'fundo', 0, 3.2]],
  html: `<div class="grid"></div>
  <div class="a" data-r="g" style="left:640px;top:130px;width:0;height:0;transform-origin:0 0">
    <div class="a" style="left:-1px;top:0;width:2px;height:96px;background:#C9CDD6"></div>
    <div class="a" style="left:-150px;top:90px;width:300px;height:330px;border-radius:28px;background:${LIME};box-shadow:0 30px 60px rgba(0,0,0,.45)">
      <div class="a" style="left:136px;top:18px;width:28px;height:28px;border-radius:50%;background:#0B0D12"></div>
      <div class="a" style="left:0;width:300px;top:78px;text-align:center;font:600 28px/1 var(--fb);color:${INK}">de <span style="position:relative">R$ 179<i data-r="rk" style="position:absolute;left:-4px;right:-4px;top:50%;height:4px;background:#FF4D6D;transform-origin:0 50%"></i></span></div>
      <div class="a" style="left:0;width:300px;top:130px;text-align:center;font:600 28px/1 var(--fb);color:${INK}">por</div>
      <div class="a" style="left:0;width:300px;top:172px;text-align:center;font:900 66px/1 var(--fd);color:${INK};letter-spacing:-.02em">R$ 129<small style="font-size:36px">,90</small></div>
      <div class="a" style="left:0;width:300px;top:262px;text-align:center;font:600 18px/1 var(--fm);color:${INK};letter-spacing:.1em">À VISTA</div>
    </div>
  </div>
  <div class="c" style="left:640px;top:130px;width:22px;height:22px;border-radius:50%;background:#8A90A0;box-shadow:0 2px 0 #444"></div>`,
  draw(t, r) {
    const d = sg(t, 0, .5), y = -560 * (1 - oB(d, 1.2)), u = t - .5;
    const ang = t < .5 ? -6 * d : 24 * Math.exp(-2.3 * u) * Math.sin(7.2 * u);
    T(r.g, { y, r: ang }); T(r.rk, { sx: oE(sg(t, 1.6, 1.95)) });
  } });

// ── REAÇÕES E EMOJIS ──
const RE = ['❤️', '😂', '🔥', '👏', '😍', '❤️', '🔥', '😮'];
A.push({ id: 'reacoes', cat: 'Reações e emojis', pt: 'Reações flutuando', en: 'Floating reactions',
  faz: 'Corações e emojis sobem do canto da tela em ondas, cada um com tamanho, velocidade e balanço próprios, como numa live.',
  quando: 'Live, vídeo de comunidade, celebrar um número, mostrar que o público reage.',
  dica: 'É uma camada só, repetida com atraso e posição sorteados (no After Effects: duplicar e usar wiggle + deslocamento de tempo). Três tamanhos e três velocidades já parecem multidão.',
  pedido: 'quero Floating reactions subindo no canto, estilo live', dur: 3.6,
  layers: [['Contador', 'texto', 0, 3.6], ['Reações (cópias)', 'detalhe', 0, 3.6], ['Selo AO VIVO', 'forma', 0, 3.6], ['Vídeo', 'fundo', 0, 3.6]],
  html: `<div class="scene"></div>
  <div class="a" style="left:32px;top:28px;padding:8px 16px;border-radius:10px;background:#E5484D;font:800 20px/1 var(--fd);letter-spacing:.06em">● AO VIVO</div>
  <div class="a" data-r="ct" style="left:32px;top:76px;padding:8px 14px;border-radius:10px;background:rgba(0,0,0,.5);font:700 20px/1 var(--fb)">❤️ 1.248</div>
  <div data-r="em"></div>`,
  init(r) { r._e = []; for (let i = 0; i < 22; i++) { const d = document.createElement('div'); d.className = 'a'; d.textContent = RE[i % RE.length]; d.style.font = '56px/1 system-ui'; d.style.left = '1080px'; d.style.top = '600px'; r.em.appendChild(d); r._e.push(d); } },
  draw(t, r) {
    r._e.forEach((d, i) => {
      const t0 = i * .14, life = 1.9 + hs(i, 1) * .6, p = (t - t0) / life;
      if (p < 0 || p > 1) { d.style.opacity = 0; return; }
      const x = (hs(i, 2) - .5) * 120 + Math.sin(p * 7 + i) * 34 * p, y = -p * (480 + hs(i, 3) * 140);
      T(d, { x, y, s: (p < .12 ? oB(p / .12, 2) : 1) * (.65 + hs(i, 4) * .6), o: 1 - sg(p, .65, 1) });
    });
    r.ct.textContent = '❤️ ' + (1248 + Math.floor(Math.max(0, t) / .14)).toLocaleString('pt-BR');
  } });

A.push({ id: 'curtida', cat: 'Reações e emojis', pt: 'Curtida com explosão', en: 'Like burst',
  faz: 'O coração vazio encolhe (antecipação), um anel estoura, partículas voam e o coração cheio nasce com overshoot. O número rola de 128 para 129.',
  quando: 'Pedir curtida, reagir a algo bom, micro-interação dentro do vídeo.',
  dica: 'O coração cheio é outra camada (não é o vazio mudando de cor): ele nasce do zero com passo além do ponto. Anel e partículas vivem só 0,5 s e ficam entre os dois corações.',
  pedido: 'quero um Like burst no coração', dur: 2.4,
  layers: [['Número', 'texto', .6, 2.4], ['Coração cheio', 'forma', .45, 2.4], ['Partículas', 'detalhe', .55, 1.05], ['Anel', 'detalhe', .45, .8], ['Coração vazio', 'forma', 0, .45], ['Fundo', 'fundo', 0, 2.4]],
  html: `<div class="grid"></div>
  <svg class="a" width="1280" height="720">
    <circle data-r="ring" cx="640" cy="320" r="60" fill="none" stroke="#FF8FB1"/>
    <g data-r="pts"></g>
    <path data-r="h0" d="M640 440 C520 360 470 300 470 250 C470 200 510 170 550 170 C590 170 620 195 640 225 C660 195 690 170 730 170 C770 170 810 200 810 250 C810 300 760 360 640 440Z" fill="none" stroke="#8A90A0" stroke-width="12" style="transform-origin:640px 300px"/>
    <path data-r="h1" d="M640 440 C520 360 470 300 470 250 C470 200 510 170 550 170 C590 170 620 195 640 225 C660 195 690 170 730 170 C770 170 810 200 810 250 C810 300 760 360 640 440Z" fill="#FF4D6D" style="transform-origin:640px 300px"/>
  </svg>
  <div class="a" style="left:560px;top:500px;width:160px;height:64px;overflow:hidden;font:800 54px/64px var(--fd);text-align:center;font-variant-numeric:tabular-nums"><div data-r="num">128<br>129</div></div>`,
  init(r) { const ns = 'http://www.w3.org/2000/svg'; r._p = []; for (let i = 0; i < 12; i++) { const c = document.createElementNS(ns, 'circle'); c.setAttribute('fill', ['#FF4D6D', LIME, '#FFC83D'][i % 3]); r.pts.appendChild(c); r._p.push(c); } },
  draw(t, r) {
    const an = 1 - .14 * Math.sin(PI * sg(t, .25, .45));
    r.h0.style.transform = `scale(${an})`; r.h0.style.opacity = t < .45 ? 1 : 0;
    const hp = sg(t, .45, .85); r.h1.style.transform = `scale(${Math.max(.001, oB(hp, 2.4))})`; r.h1.style.opacity = t >= .45 ? 1 : 0;
    const rp = sg(t, .45, .8); r.ring.setAttribute('r', 60 + 150 * oC(rp)); r.ring.setAttribute('stroke-width', Math.max(0, 34 * (1 - rp))); r.ring.style.opacity = t > .45 && rp < 1 ? 1 : 0;
    const pp = sg(t, .55, 1.05);
    r._p.forEach((c, i) => { const a = i / 12 * 2 * PI + .2, d = 170 + 80 * oC(pp); c.setAttribute('cx', 640 + Math.cos(a) * d); c.setAttribute('cy', 300 + Math.sin(a) * d); c.setAttribute('r', Math.max(0, 11 * (1 - pp))); c.style.opacity = t > .55 ? 1 : 0; });
    T(r.num, { y: -64 * oB(sg(t, .6, .95), 1.4) });
  } });

A.push({ id: 'emoji-quica', cat: 'Reações e emojis', pt: 'Emoji que quica', en: 'Squash & stretch',
  faz: 'O emoji cai, amassa no chão, quica cada vez mais baixo, pisca e dá um pulinho de alegria. A sombra acompanha a altura.',
  quando: 'Vídeo divertido, infantil, reação de personagem, mascote.',
  dica: 'Amasse na batida e estique na subida mantendo o volume (se alarga 30%, baixa 30%). Âncora na base do emoji. A sombra no chão é outra camada: encolhe e clareia quando ele sobe.',
  pedido: 'quero o emoji caindo com Squash & stretch', dur: 3.0,
  layers: [['Olhos (piscar)', 'detalhe', 1.9, 2.1], ['Emoji', 'forma', 0, 3], ['Sombra', 'detalhe', 0, 3], ['Chão', 'fundo', 0, 3]],
  html: `<div class="grid"></div>
  <div class="a" style="left:300px;top:562px;width:680px;height:2px;background:#2E3442"></div>
  <div class="c" data-r="sh" style="left:640px;top:566px;width:170px;height:26px;border-radius:50%;background:#000;filter:blur(6px)"></div>
  <div class="a" data-r="em" style="left:550px;top:380px;width:180px;height:180px;transform-origin:50% 100%">
    <svg width="180" height="180" viewBox="0 0 180 180"><circle cx="90" cy="90" r="88" fill="#FFC83D"/><circle cx="90" cy="90" r="88" fill="url(#gl)"/>
      <defs><radialGradient id="gl" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
      <g data-r="ey" style="transform-origin:90px 72px"><ellipse cx="62" cy="72" rx="11" ry="16" fill="#3A2A10"/><ellipse cx="118" cy="72" rx="11" ry="16" fill="#3A2A10"/></g>
      <path d="M52 108 Q90 150 128 108" fill="none" stroke="#3A2A10" stroke-width="10" stroke-linecap="round"/></svg>
  </div>`,
  draw(t, r) {
    let h, imp = -1, k = 0; const H0 = 420, T0 = .45, e = .42;
    if (t < T0) h = H0 * (1 - Math.pow(Math.max(t, 0) / T0, 2)); else {
      let u = t - T0, Tt = 2 * T0 * e, Hk = H0 * e * e; h = 0; imp = u; k = 9;
      for (let j = 1; j < 7; j++) { if (u < Tt) { const x = u / Tt; h = 4 * Hk * x * (1 - x); imp = u; k = j; break; } u -= Tt; Tt *= e; Hk *= e * e; imp = u; }
    }
    const hop = 80 * Math.sin(PI * sg(t, 2.25, 2.65)); h += hop;
    let sq = imp >= 0 ? .32 * Math.exp(-imp * 20) * Math.pow(.5, k - 1) : 0;
    sq += .12 * Math.exp(-Math.max(0, t - 2.65) * 20) * (t > 2.65 ? 1 : 0) - .08 * Math.sin(PI * sg(t, 2.2, 2.3));
    T(r.em, { y: -h, sx: 1 + sq, sy: 1 - sq });
    T(r.sh, { s: 1 - h / 700, o: .55 * (1 - h / 600) });
    r.ey.style.transform = `scaleY(${1 - .9 * Math.sin(PI * sg(t, 1.9, 2.1))})`;
  } });

A.push({ id: 'humor', cat: 'Reações e emojis', pt: 'Rosto que muda de humor', en: 'Expression morph',
  faz: 'Um rosto passa de triste para neutro e depois para feliz: a boca vira, as sobrancelhas sobem, a lágrima some e as bochechas coram.',
  quando: 'Antes e depois, problema e solução, satisfação do cliente, pesquisa de humor.',
  dica: 'Separe o rosto em camadas: base, olhos, sobrancelhas, boca, bochechas, lágrima. Mexer só boca e sobrancelhas já muda a emoção. O pulinho do fim vai na camada pai (o rosto inteiro).',
  pedido: 'quero um Expression morph de triste para feliz', dur: 3.2,
  layers: [['Legenda do humor', 'texto', 0, 3.2], ['Lágrima', 'detalhe', 0, 1.2], ['Bochechas', 'detalhe', 1.9, 3.2], ['Boca', 'forma', .8, 2.4], ['Sobrancelhas', 'forma', .8, 2.4], ['Olhos', 'forma', 0, 3.2], ['Rosto (pai)', 'controle', 2.0, 2.5]],
  html: `<div class="grid"></div>
  <svg class="a" width="1280" height="720"><g data-r="fc" style="transform-origin:640px 320px">
    <circle data-r="base" cx="640" cy="320" r="170" fill="#FFC83D"/>
    <circle data-r="ck1" cx="545" cy="375" r="28" fill="#FF8FA3"/><circle data-r="ck2" cx="735" cy="375" r="28" fill="#FF8FA3"/>
    <ellipse cx="582" cy="295" rx="16" ry="24" fill="#3A2A10"/><ellipse cx="698" cy="295" rx="16" ry="24" fill="#3A2A10"/>
    <path data-r="b1" fill="none" stroke="#3A2A10" stroke-width="10" stroke-linecap="round"/><path data-r="b2" fill="none" stroke="#3A2A10" stroke-width="10" stroke-linecap="round"/>
    <path data-r="mo" fill="none" stroke="#3A2A10" stroke-width="12" stroke-linecap="round"/>
    <path data-r="tr" d="M560 330 q-14 26 0 36 q14 -10 0 -36Z" fill="#6CC4FF"/>
  </g></svg>
  <div class="a" data-r="lb" style="left:0;width:1280px;top:540px;text-align:center;font:700 34px/1 var(--fd)"></div>`,
  draw(t, r) {
    const m = .5 * ioC(sg(t, .8, 1.4)) + .5 * oB(sg(t, 1.8, 2.3), 1.4);
    r.mo.setAttribute('d', `M570 ${L(400, 385, m)} Q640 ${L(345, 470, m)} 710 ${L(400, 385, m)}`);
    r.b1.setAttribute('d', `M548 ${L(258, 242, m)} L612 ${L(236, 244, m)}`); r.b2.setAttribute('d', `M668 ${L(236, 244, m)} L732 ${L(258, 242, m)}`);
    r.base.setAttribute('fill', m < .5 ? '#E8C664' : '#FFC83D');
    r.ck1.style.opacity = r.ck2.style.opacity = sg(m, .6, 1) * .8;
    r.tr.style.opacity = 1 - sg(t, .8, 1.1); r.tr.style.transform = `translateY(${30 * (t % 1.2) / 1.2}px)`;
    r.fc.style.transform = `scale(${1 + .07 * Math.sin(PI * sg(t, 2.0, 2.45))})`;
    r.lb.textContent = m < .25 ? 'triste' : m < .75 ? 'neutro' : 'feliz'; r.lb.style.color = m >= .75 ? LIME : '#A3A9B6';
  } });

const CF = [LIME, '#FFFFFF', '#FF4D6D', '#FFC83D', '#6CC4FF'];
A.push({ id: 'confete', cat: 'Reações e emojis', pt: 'Confete', en: 'Confetti burst',
  faz: 'Dois canhões disparam confete dos cantos de baixo; os papéis sobem rápido, giram, viram no ar e caem com a gravidade enquanto o título estoura no centro.',
  quando: 'Parabéns, meta batida, primeira compra, sorteio, aniversário da loja.',
  dica: 'Confete são muitas cópias de 3 ou 4 formas. Gire no eixo X (achata e abre) para parecer papel. Velocidade inicial alta e gravidade puxando, nunca cair em linha reta. Título acima do confete.',
  pedido: 'quero um Confetti burst com "Parabéns!"', dur: 3.4,
  layers: [['Título', 'texto', .15, 3.4], ['Confete (cópias)', 'detalhe', .1, 3.4], ['Fundo', 'fundo', 0, 3.4]],
  html: `<div class="grid"></div><div data-r="cf"></div>
  <div class="c" data-r="tt" style="left:640px;top:330px;font:900 130px/1 var(--fd);letter-spacing:-.02em;white-space:nowrap">Parabéns!</div>
  <div class="c" data-r="st" style="left:640px;top:430px;font:600 32px/1 var(--fb);color:#C9CDD6;white-space:nowrap">Primeiro pedido da loja 🎉</div>`,
  init(r) { r._c = []; for (let i = 0; i < 90; i++) { const d = document.createElement('div'); d.className = 'a'; d.style.width = (8 + hs(i, 5) * 8) + 'px'; d.style.height = (14 + hs(i, 6) * 10) + 'px'; d.style.background = CF[i % 5]; d.style.borderRadius = i % 4 ? '2px' : '50%'; r.cf.appendChild(d); r._c.push(d); } },
  draw(t, r) {
    r._c.forEach((d, i) => {
      const left = i % 2 === 0, t0 = .1 + hs(i, 7) * .18, u = t - t0;
      if (u < 0) { d.style.opacity = 0; return; }
      const ang = (left ? -62 : -118) + (hs(i, 8) - .5) * 40, v = 1000 + hs(i, 9) * 700, a = ang * PI / 180;
      const drag = 1 - Math.exp(-u * 1.6);
      const x = (left ? 80 : 1200) + Math.cos(a) * v * drag / 1.6 + Math.sin(u * 4 + i) * 20, y = 740 + Math.sin(a) * v * drag / 1.6 + 260 * u * u;
      d.style.transform = `translate(${x}px,${y}px) rotate(${u * 400 * (hs(i, 10) - .5) + i * 40}deg) scaleX(${Math.cos(u * 10 + i)})`;
      d.style.opacity = 1 - sg(t, 2.9, 3.4);
    });
    T(r.tt, { s: oB(sg(t, .15, .55), 2.2) }); T(r.st, { y: 20 * (1 - oE(sg(t, .5, .9))), o: sg(t, .5, .7) });
  } });

A.push({ id: 'estrelas', cat: 'Reações e emojis', pt: 'Avaliação em estrelas', en: 'Star rating fill',
  faz: 'Cinco estrelas acendem em sequência, cada uma com um pulinho e uma faísca; a última enche só pela metade. A nota sobe junto.',
  quando: 'Avaliação de clientes, prova social, comparativo de produto.',
  dica: 'Cada estrela tem duas camadas: contorno (fica) e preenchimento (anima). A meia estrela é o mesmo preenchimento com máscara cortando a metade. A nota é texto ligado ao tempo das estrelas.',
  pedido: 'quero um Star rating fill até 4,5', dur: 2.8,
  layers: [['Nota e total', 'texto', .2, 2.8], ['Faíscas', 'detalhe', .3, 1.5], ['Preenchimentos', 'forma', .3, 1.3], ['Contornos', 'forma', 0, 2.8], ['Fundo', 'fundo', 0, 2.8]],
  html: `<div class="grid"></div><div data-r="row"></div>
  <div class="c" data-r="nt" style="left:640px;top:470px;font:800 72px/1 var(--fd);font-variant-numeric:tabular-nums">0,0</div>
  <div class="c" data-r="tot" style="left:640px;top:530px;font:500 24px/1 var(--fb);color:#A3A9B6;white-space:nowrap">1.204 avaliações</div>`,
  init(r) {
    r._s = [];
    for (let i = 0; i < 5; i++) {
      const w = document.createElement('div'); w.className = 'a'; w.style.cssText = `left:${340 + i * 130}px;top:250px;width:120px;height:120px`;
      w.innerHTML = `<svg class="a" width="120" height="120"><path d="${starPath(60, 62, 56, 24)}" fill="#1B1F29" stroke="#3A4050" stroke-width="4" stroke-linejoin="round"/></svg>
        <div class="a" style="width:120px;height:120px${i === 4 ? ';clip-path:inset(0 50% 0 0)' : ''}"><svg class="a" width="120" height="120" style="transform-origin:60px 62px"><path d="${starPath(60, 62, 56, 24)}" fill="#FFC83D" stroke="#FFC83D" stroke-width="4" stroke-linejoin="round"/></svg></div>
        <div class="c" style="left:104px;top:14px;font:700 30px/1 system-ui;color:#FFF3C4">✦</div>`;
      r.row.appendChild(w); r._s.push([w.children[1].firstElementChild, w.children[2]]);
    }
  },
  draw(t, r) {
    r._s.forEach(([f, sp], i) => { const a = .3 + i * .18, p = sg(t, a, a + .4); f.style.transform = `scale(${Math.max(.001, L(.3, 1, oB(p, 2.6)))})`; f.style.opacity = p > 0 ? 1 : 0; const q = sg(t, a + .12, a + .5); T(sp, { s: Math.sin(PI * q), r: q * 90, o: q > 0 && q < 1 ? 1 : 0 }); });
    r.nt.textContent = (4.5 * oC(sg(t, .3, 1.3))).toFixed(1).replace('.', ',');
    T(r.tot, { o: sg(t, 1.2, 1.5) });
  } });

A.push({ id: 'pow', cat: 'Reações e emojis', pt: 'Onomatopeia', en: 'Comic burst',
  faz: 'Uma explosão em estrela estoura, o "POW!" despenca e trava no impacto, tudo treme e as linhas de velocidade espirram para fora.',
  quando: 'Impacto, humor, virada de preço, revelação surpresa.',
  dica: 'A estrela branca de trás nasce um quadro antes da verde da frente (duas camadas dão profundidade). O texto acelera ao cair (ease-in) e trava no impacto. O tremor vai na camada pai, nunca em cada peça.',
  pedido: 'quero um Comic burst com "POW!"', dur: 2.4,
  layers: [['Texto POW!', 'texto', .3, 2.4], ['Linhas de velocidade', 'detalhe', .45, .9], ['Estrela verde', 'forma', .2, 2.4], ['Estrela branca', 'forma', .15, 2.4], ['Grupo (tremor)', 'controle', .45, .8], ['Fundo', 'fundo', 0, 2.4]],
  html: `<div class="grid"></div><div class="a" data-r="grp" style="width:1280px;height:720px">
    <svg class="a" width="1280" height="720"><g data-r="sl"></g>
      <path data-r="s0" fill="#F4F5F7" style="transform-origin:640px 360px"/><path data-r="s1" fill="${LIME}" stroke="${INK}" stroke-width="8" stroke-linejoin="round" style="transform-origin:640px 360px"/></svg>
    <div class="c" data-r="tx" style="left:640px;top:360px;font:900 170px/1 var(--fd);color:#fff;-webkit-text-stroke:16px ${INK};paint-order:stroke fill;letter-spacing:-.02em">POW!</div></div>`,
  init(r) {
    const burst = (R, r2, n, j) => { let d = ''; for (let k = 0; k < n * 2; k++) { const a = k * PI / n + j, rr = (k % 2 ? r2 : R) * (1 + (hs(k, 11) - .5) * .18); d += (k ? 'L' : 'M') + (640 + Math.cos(a) * rr * 1.35).toFixed(1) + ' ' + (360 + Math.sin(a) * rr).toFixed(1); } return d + 'Z'; };
    r.s0.setAttribute('d', burst(270, 200, 14, .1)); r.s1.setAttribute('d', burst(235, 165, 14, 0));
    const ns = 'http://www.w3.org/2000/svg'; r._l = [];
    for (let i = 0; i < 18; i++) { const l = document.createElementNS(ns, 'line'); l.setAttribute('stroke', i % 3 ? '#F4F5F7' : LIME); l.setAttribute('stroke-width', 5); l.setAttribute('stroke-linecap', 'round'); r.sl.appendChild(l); r._l.push(l); }
  },
  draw(t, r) {
    r.s0.style.transform = `scale(${Math.max(.001, oB(sg(t, .15, .45), 2))}) rotate(${-14 * (1 - oC(sg(t, .15, .6)))}deg)`;
    r.s1.style.transform = `scale(${Math.max(.001, oB(sg(t, .2, .48), 2))}) rotate(${10 * (1 - oC(sg(t, .2, .6)))}deg)`;
    const tp = sg(t, .3, .45); T(r.tx, { s: L(3.2, 1, iC(tp)), o: tp > 0 ? 1 : 0, r: -8 });
    const sk = t > .45 ? 16 * Math.exp(-(t - .45) * 9) : 0; T(r.grp, { x: Math.sin(t * 95) * sk, y: Math.cos(t * 77) * sk });
    const lp = sg(t, .45, .9);
    r._l.forEach((l, i) => { const a = i / 18 * 2 * PI, r0 = 330 + 60 * oC(lp), r1 = r0 + 120 * (1 - lp); l.setAttribute('x1', 640 + Math.cos(a) * r0 * 1.3); l.setAttribute('y1', 360 + Math.sin(a) * r0); l.setAttribute('x2', 640 + Math.cos(a) * r1 * 1.3); l.setAttribute('y2', 360 + Math.sin(a) * r1); l.style.opacity = lp > 0 && lp < 1 ? 1 : 0; });
  } });

A.push({ id: 'pensamento', cat: 'Reações e emojis', pt: 'Balão de pensamento', en: 'Thought bubble',
  faz: 'Três bolinhas saem da cabeça uma a uma, a nuvem cresce a partir da última e dentro dela acende uma ideia com texto.',
  quando: 'Dúvida do cliente, ideia, "e se…?", personagem pensando.',
  dica: 'Âncora da nuvem na ponta da última bolinha: ela cresce saindo da cabeça. O conteúdo (lâmpada e texto) só entra quando a nuvem para de crescer. Bolinhas com 100 ms entre elas.',
  pedido: 'quero um Thought bubble com uma ideia dentro', dur: 3.0,
  layers: [['Texto', 'texto', 1.2, 3], ['Lâmpada', 'detalhe', 1.05, 3], ['Nuvem', 'forma', .55, 3], ['Bolinhas', 'forma', .1, 3], ['Pessoa', 'fundo', 0, 3]],
  html: `<div class="grid"></div>
  <div class="a" style="left:250px;top:470px;width:150px;height:150px;border-radius:50%;background:#2A303C"></div>
  <div class="a" style="left:200px;top:610px;width:250px;height:140px;border-radius:120px 120px 0 0;background:#2A303C"></div>
  <div class="c" data-r="d1" style="left:430px;top:470px;width:22px;height:22px;border-radius:50%;background:#F4F5F7"></div>
  <div class="c" data-r="d2" style="left:470px;top:420px;width:34px;height:34px;border-radius:50%;background:#F4F5F7"></div>
  <div class="c" data-r="d3" style="left:525px;top:362px;width:50px;height:50px;border-radius:50%;background:#F4F5F7"></div>
  <svg class="a" width="1280" height="720"><g data-r="cl" fill="#F4F5F7" style="transform-origin:560px 340px">
    <circle cx="700" cy="240" r="95"/><circle cx="820" cy="200" r="115"/><circle cx="940" cy="240" r="95"/><circle cx="780" cy="300" r="95"/><circle cx="890" cy="310" r="90"/><circle cx="640" cy="290" r="65"/><circle cx="1000" cy="300" r="65"/><rect x="640" y="230" width="360" height="130" rx="60"/></g></svg>
  <div class="c" data-r="lp" style="left:690px;top:260px;font:76px/1 system-ui">💡</div>
  <div class="a" data-r="tx" style="left:740px;top:236px;font:800 36px/1.15 var(--fd);color:${INK};width:250px"></div>`,
  draw(t, r) {
    [r.d1, r.d2, r.d3].forEach((d, i) => T(d, { s: oB(sg(t, .1 + i * .12, .4 + i * .12), 2.4) }));
    r.cl.style.transform = `scale(${Math.max(.001, oB(sg(t, .55, 1.0), 1.5))})`;
    T(r.lp, { s: oB(sg(t, 1.05, 1.35), 3), r: 20 * Math.sin(t * 3) * sg(t, 1.3, 1.6) * 0 });
    const s = 'e se o frete fosse grátis?'; r.tx.textContent = s.slice(0, Math.floor(sg(t, 1.2, 2.2) * s.length));
  } });

// ── TÍTULOS ──
A.push({ id: 'linhas', cat: 'Títulos', pt: 'Revelação por linhas', en: 'Line mask reveal',
  faz: 'Cada linha do título sobe de trás de uma borda invisível, uma depois da outra, com desaceleração longa. Na saída sobem e somem do mesmo jeito.',
  quando: 'Abertura de marca, título premium, frase de efeito.',
  dica: 'Cada linha é uma camada com máscara própria. A máscara fica parada e o texto passa por baixo dela. 100 ms entre linhas, 0,6 s cada, curva de saída exponencial: é o "título caro" dos estúdios.',
  pedido: 'quero o título em Line mask reveal, linha por linha', dur: 3.2,
  layers: [['Linha 3', 'texto', .55, 2.85], ['Linha 2', 'texto', .45, 2.8], ['Linha 1', 'texto', .35, 2.75], ['Sobretítulo', 'texto', .1, 2.7], ['Máscaras (paradas)', 'controle', 0, 3.2], ['Fundo', 'fundo', 0, 3.2]],
  html: `<div class="grid"></div>
  <div class="a" data-r="ey" style="left:160px;top:150px;font:600 20px/1 var(--fm);letter-spacing:.2em;color:${LIME}">MARCENARIA SILVA</div>
  <div class="a" style="left:156px;top:190px;font:800 96px/1.08 var(--fd);letter-spacing:-.02em">
    <div class="ln"><span data-r="l1">Feito à mão.</span></div><div class="ln"><span data-r="l2">Pensado para durar.</span></div><div class="ln"><span data-r="l3" style="color:${LIME}">Desde 1998.</span></div></div>`,
  draw(t, r) {
    T(r.ey, { o: sg(t, .1, .4) - sg(t, 2.5, 2.7), x: -20 * (1 - oE(sg(t, .1, .6))) });
    [r.l1, r.l2, r.l3].forEach((l, i) => T(l, { y: 115 * (1 - oE(sg(t, .35 + i * .1, .95 + i * .1))) - 115 * iC(sg(t, 2.45 + i * .06, 2.8 + i * .06)) }));
  } });

A.push({ id: 'trailer', cat: 'Títulos', pt: 'Título de trailer', en: 'Cinematic title',
  faz: 'O título surge do desfoque com as letras bem separadas e vai fechando devagar; um risco de luz atravessa a tela e o subtítulo aparece embaixo.',
  quando: 'Lançamento, abertura dramática, coleção nova, evento.',
  dica: 'Três camadas lentas: o texto (desfoque + espaçamento fechando), o flare (camada de luz em modo Tela/Screen, por cima) e o subtítulo. Movimento lento e saída com fade longo.',
  pedido: 'quero a abertura em Cinematic title com flare passando', dur: 3.6,
  layers: [['Flare de luz', 'detalhe', .9, 1.8], ['Subtítulo', 'texto', 1.9, 3.6], ['Título', 'texto', .2, 3.6], ['Fundo preto', 'fundo', 0, 3.6]],
  html: `<div class="a" style="inset:0;width:1280px;height:720px;background:radial-gradient(ellipse at 50% 50%,#14161C,#000 75%)"></div>
  <div class="c" data-r="tt" style="left:640px;top:340px;font:800 120px/1 var(--fd);white-space:nowrap">O RETORNO</div>
  <div class="a" data-r="fl" style="left:0;top:336px;width:900px;height:8px;background:linear-gradient(90deg,transparent,rgba(${ACC_RGB},.5) 35%,#fff 50%,rgba(${ACC_RGB},.5) 65%,transparent);filter:blur(1.5px);mix-blend-mode:screen;box-shadow:0 0 40px rgba(${ACC_RGB},.6)"></div>
  <div class="c" data-r="sb" style="left:640px;top:440px;font:600 22px/1 var(--fm);letter-spacing:.5em;color:#A3A9B6;white-space:nowrap">EM BREVE · DEZEMBRO</div>`,
  draw(t, r) {
    const p = oC(sg(t, .2, 2.6)), fo = 1 - sg(t, 3.0, 3.6);
    r.tt.style.letterSpacing = L(60, 12, p) + 'px'; T(r.tt, { s: L(1.12, 1, p), b: L(20, 0, oC(sg(t, .2, 1.7))), o: sg(t, .2, 1.0) * fo });
    const fp = sg(t, .9, 1.8); T(r.fl, { x: L(-900, 1280, ioC(fp)), o: Math.sin(PI * fp) });
    T(r.sb, { o: sg(t, 1.9, 2.5) * fo });
  } });

A.push({ id: 'troca-caixa', cat: 'Títulos', pt: 'Palavra que troca na caixa', en: 'Word swap with resizing box',
  faz: 'A palavra dentro da caixa verde sai por cima, a caixa estica ou encolhe até o tamanho da próxima e a nova palavra entra por baixo.',
  quando: 'Lista de públicos ou benefícios, slogan, abertura de site e de vídeo de produto.',
  dica: 'Caixa e palavra são camadas separadas. Anime o tamanho do retângulo (não a escala) para os cantos não deformarem. A palavra nova só entra quando a caixa já está quase no tamanho final.',
  pedido: 'quero um Word swap com a caixa ajustando ao tamanho da palavra', dur: 3.4,
  layers: [['Palavra que entra', 'texto', .9, 3.4], ['Palavra que sai', 'texto', .1, 2.7], ['Caixa (tamanho)', 'forma', .1, 3.4], ['Texto fixo', 'texto', 0, 3.4], ['Fundo', 'fundo', 0, 3.4]],
  html: `<div class="grid"></div>
  <div class="a" style="left:0;width:600px;top:304px;text-align:right;font:800 76px/112px var(--fd);letter-spacing:-.02em">Feito para</div>
  <div class="a" data-r="bx" style="left:624px;top:304px;height:112px;border-radius:18px;background:${LIME};overflow:hidden">
    <div class="a" data-r="wa" style="left:26px;top:0;font:800 76px/112px var(--fd);letter-spacing:-.02em;color:${INK};white-space:nowrap"></div>
    <div class="a" data-r="wb" style="left:26px;top:0;font:800 76px/112px var(--fd);letter-spacing:-.02em;color:${INK};white-space:nowrap"></div></div>
  <div class="a" data-r="ms" style="visibility:hidden;font:800 76px/112px var(--fd);letter-spacing:-.02em;white-space:nowrap"></div>`,
  init(r) { r._w = ['lojas', 'você', 'equipes', 'crescer']; r._ww = r._w.map(w => { r.ms.textContent = w; return r.ms.offsetWidth + 52; }); },
  draw(t, r) {
    const C = [.9, 1.7, 2.5], W = r._w, WW = r._ww;
    let k = C.filter(c => t >= c).length, j = C.findIndex(c => t >= c && t < c + .5);
    let w;
    if (j >= 0) {
      const c = C[j]; r.wa.textContent = W[j]; r.wb.textContent = W[j + 1];
      T(r.wa, { y: -60 * iC(sg(t, c, c + .22)), o: 1 - sg(t, c, c + .2) });
      T(r.wb, { y: 70 * (1 - oE(sg(t, c + .22, c + .5))), o: sg(t, c + .22, c + .32) });
      w = L(WW[j], WW[j + 1], ioC(sg(t, c + .05, c + .42)));
    } else {
      r.wa.textContent = W[k]; T(r.wa, { y: 70 * (1 - oE(sg(t, .3, .65))), o: k ? 1 : sg(t, .3, .4) }); T(r.wb, { o: 0 });
      w = WW[k] * (k ? 1 : oE(sg(t, .1, .45)));
    }
    r.bx.style.width = Math.max(0, w) + 'px';
  } });

A.push({ id: 'letras-3d', cat: 'Títulos', pt: 'Letras que viram em 3D', en: '3D letter flip',
  faz: 'Cada letra cai virando em 3D a partir do topo, como placas penduradas; depois uma onda gira as letras em volta do próprio eixo.',
  quando: 'Novidade, revelação de nome, título com energia sem ser bagunçado.',
  dica: 'Âncora no topo de cada letra (placa pendurada) para a queda. A perspectiva fica numa câmera única para o grupo todo, não em cada letra. 50–70 ms entre letras.',
  pedido: 'quero o nome em 3D letter flip', dur: 3.2,
  layers: [['Letras (uma camada cada)', 'texto', .1, 3.2], ['Câmera 3D (perspectiva)', 'controle', 0, 3.2], ['Fundo', 'fundo', 0, 3.2]],
  html: `<div class="grid"></div>
  <div class="a" data-r="wd" style="left:0;width:1280px;top:290px;display:flex;justify-content:center;perspective:900px;font:900 150px/1 var(--fd);letter-spacing:-.01em"></div>`,
  init(r) { r._l = [...'NOVIDADE'].map((ch, i) => { const s = document.createElement('span'); s.textContent = ch; s.style.cssText = `display:inline-block;transform-origin:50% 0;color:${i >= 4 ? LIME : '#F4F5F7'}`; r.wd.appendChild(s); return s; }); },
  draw(t, r) {
    r._l.forEach((s, i) => { const p = sg(t, .1 + i * .06, .65 + i * .06), w = ioC(sg(t, 1.7 + i * .07, 2.4 + i * .07));
      s.style.transform = `rotateX(${(-100 * (1 - oB(p, 1.6))).toFixed(1)}deg) rotateY(${(360 * w).toFixed(1)}deg)`; s.style.opacity = sg(t, .1 + i * .06, .3 + i * .06); });
  } });

A.push({ id: 'capitulo', cat: 'Títulos', pt: 'Cartão de capítulo', en: 'Chapter card',
  faz: 'Um painel escuro entra da esquerda, o número grande desliza dentro dele, um fio se desenha e o título do capítulo sobe por máscara.',
  quando: 'Vídeo longo dividido em partes, tutorial, aula, série.',
  dica: 'O painel é a máscara do número: o número desliza dentro dele e nunca aparece fora. Rótulo, fio e título entram 100 ms um depois do outro, sempre da esquerda para a direita (a direção do filme).',
  pedido: 'quero um Chapter card com o número 02', dur: 3.0,
  layers: [['Título linha 2', 'texto', .8, 3], ['Título linha 1', 'texto', .7, 3], ['Fio', 'forma', .6, 3], ['Rótulo CAPÍTULO', 'texto', .5, 3], ['Número', 'texto', .2, 3], ['Painel (máscara)', 'forma', 0, 3], ['Fundo', 'fundo', 0, 3]],
  html: `<div class="grid"></div>
  <div class="a" data-r="pn" style="left:0;top:0;width:560px;height:720px;background:#151922;overflow:hidden">
    <div class="a" data-r="nb" style="left:70px;top:190px;font:800 320px/1 var(--fd);letter-spacing:-.04em;color:transparent;-webkit-text-stroke:3px ${LIME}">02</div></div>
  <div class="a" data-r="lb" style="left:640px;top:236px;font:600 22px/1 var(--fm);letter-spacing:.3em;color:${LIME}">CAPÍTULO</div>
  <div class="a" data-r="fio" style="left:640px;top:282px;width:460px;height:2px;background:#3A4050;transform-origin:0 50%"></div>
  <div class="a" style="left:636px;top:310px;font:800 68px/1.1 var(--fd);letter-spacing:-.02em"><div class="ln"><span data-r="t1">Como escolher</span></div><div class="ln"><span data-r="t2">o tamanho certo</span></div></div>`,
  draw(t, r) {
    clipR(r.pn, oE(sg(t, 0, .55)));
    T(r.nb, { x: -260 * (1 - oE(sg(t, .2, .9))) });
    T(r.lb, { x: -20 * (1 - oE(sg(t, .5, .9))), o: sg(t, .5, .7) });
    T(r.fio, { sx: oE(sg(t, .6, 1.1)) });
    T(r.t1, { y: 90 * (1 - oE(sg(t, .7, 1.3))) }); T(r.t2, { y: 90 * (1 - oE(sg(t, .8, 1.4))) });
  } });

const CAP = [[['SE', 'VOCÊ', 'VENDE'], .2], [['NA', 'INTERNET,'], .86], [['PRESTA', 'ATENÇÃO', 'NISSO.'], 1.3]];
A.push({ id: 'legenda-reels', cat: 'Títulos', pt: 'Legenda de Reels', en: 'Animated captions',
  faz: 'A fala aparece em blocos curtos; cada palavra entra com um pulinho no tempo da voz e a palavra que está sendo dita fica verde.',
  quando: 'Reels, TikTok, Shorts, qualquer vídeo de fala para ver sem som.',
  dica: 'Uma camada por bloco de 2–3 palavras (ou um texto com animador por palavra). A palavra ativa troca de cor e escala; a borda preta grossa é o que deixa ler sobre qualquer vídeo. Legenda sempre na camada de cima.',
  pedido: 'quero a fala em Animated captions, palavra ativa em verde', dur: 3.4,
  layers: [['Emoji de ênfase', 'detalhe', 1.9, 3.4], ['Bloco 3', 'texto', 1.3, 3.4], ['Bloco 2', 'texto', .86, 1.3], ['Bloco 1', 'texto', .2, .86], ['Vídeo', 'fundo', 0, 3.4]],
  html: `<div class="scene"></div><div data-r="ls"></div>
  <div class="c" data-r="emj" style="left:640px;top:440px;font:84px/1 system-ui">⚠️</div>`,
  init(r) { r._b = CAP.map(([ws, t0]) => { const d = document.createElement('div'); d.className = 'a'; d.style.cssText = 'left:0;width:1280px;top:530px;display:flex;justify-content:center;gap:22px'; const sp = ws.map(w => { const s = document.createElement('span'); s.className = 'cap'; s.textContent = w; d.appendChild(s); return s; }); r.ls.appendChild(d); return { d, sp, t0 }; }); },
  draw(t, r) {
    r._b.forEach((b, i) => {
      const nx = r._b[i + 1]?.t0 ?? 9; b.d.style.opacity = t >= b.t0 && t < nx ? 1 : 0;
      b.sp.forEach((s, k) => { const ts = b.t0 + k * .22, p = sg(t, ts, ts + .14), act = t >= ts && t < ts + .22 + (k === b.sp.length - 1 && i === 2 ? 9 : 0);
        T(s, { s: p > 0 ? L(1.35, 1, oB(p, 2)) : 0, y: act ? -6 : 0 }); s.style.color = act ? LIME : '#fff'; });
    });
    T(r.emj, { s: oB(sg(t, 1.9, 2.2), 3), r: 10 * Math.sin(t * 12) * sg(t, 2.2, 2.3) * (1 - sg(t, 2.5, 2.7)) });
  } });

A.push({ id: 'contagem', cat: 'Títulos', pt: 'Contagem regressiva', en: 'Countdown',
  faz: 'O anel esvazia a cada segundo enquanto 3, 2, 1 entram do desfoque e saem encolhendo; no fim "JÁ!" estoura em verde.',
  quando: 'Lançamento, início de live, oferta relâmpago, sorteio.',
  dica: 'O anel é uma forma com "aparar caminho" (Trim paths) indo de 100% a 0% a cada número. Os números são três camadas empilhadas no tempo, não uma camada trocando texto: assim cada um tem entrada e saída próprias.',
  pedido: 'quero um Countdown 3, 2, 1 com anel', dur: 3.4,
  layers: [['JÁ!', 'texto', 2.6, 3.4], ['Número 1', 'texto', 1.8, 2.6], ['Número 2', 'texto', 1.0, 1.8], ['Número 3', 'texto', .2, 1.0], ['Anel (trim paths)', 'forma', .2, 2.6], ['Trilho do anel', 'fundo', 0, 3.4]],
  html: `<div class="grid"></div>
  <svg class="a" width="1280" height="720"><circle cx="640" cy="360" r="170" fill="none" stroke="#232834" stroke-width="16"/>
    <circle data-r="rg" cx="640" cy="360" r="170" fill="none" stroke="${LIME}" stroke-width="16" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" transform="rotate(-90 640 360)"/></svg>
  <div class="c" data-r="n3" style="left:640px;top:360px;font:800 210px/1 var(--fd)">3</div>
  <div class="c" data-r="n2" style="left:640px;top:360px;font:800 210px/1 var(--fd)">2</div>
  <div class="c" data-r="n1" style="left:640px;top:360px;font:800 210px/1 var(--fd)">1</div>
  <div class="c" data-r="go" style="left:640px;top:360px;font:900 200px/1 var(--fd);color:${LIME};white-space:nowrap">JÁ!</div>`,
  draw(t, r) {
    [r.n3, r.n2, r.n1].forEach((n, k) => { const a = .2 + k * .8, i = sg(t, a, a + .3), o = sg(t, a + .6, a + .8);
      T(n, { s: L(1.6, 1, oE(i)) * L(1, .55, iC(o)), b: L(12, 0, oE(i)), o: (t >= a ? sg(t, a, a + .15) : 0) * (1 - o) }); });
    const k = Math.floor((t - .2) / .8);
    r.rg.style.strokeDashoffset = t < .2 ? 0 : t >= 2.6 ? 1 : sg(t, .2 + k * .8, 1 + k * .8);
    r.rg.style.opacity = t >= 2.6 ? 0 : 1;
    T(r.go, { s: oB(sg(t, 2.6, 2.95), 2.6), o: t >= 2.6 ? 1 : 0 });
  } });

// ── TRANSIÇÕES E VÍDEO ──
A.push({ id: 'barras', cat: 'Transições e vídeo', pt: 'Transição com barras', en: 'Shape wipe transition',
  faz: 'Três barras inclinadas atravessam a tela uma atrás da outra; quando a última cobre tudo, a cena troca por baixo e as barras saem revelando a nova.',
  quando: 'Passar de um assunto a outro, abrir um quadro, ritmo de Reels.',
  dica: 'As barras ficam acima das duas cenas. A troca acontece no quadro em que a última barra cobre a tela toda. Duas ou três barras com 60–90 ms de diferença e cores da marca.',
  pedido: 'quero a troca de cena com Shape wipe transition em três barras', dur: 2.4,
  layers: [['Barra 3', 'forma', .58, 1.38], ['Barra 2', 'forma', .49, 1.29], ['Barra 1', 'forma', .4, 1.2], ['Cena 2', 'fundo', .98, 2.4], ['Cena 1', 'fundo', 0, .98]],
  html: `<div class="a" data-r="sa" style="width:1280px;height:720px;background:#0B0D12"><div class="grid"></div><div class="c" style="left:640px;top:330px;font:800 150px/1 var(--fd);white-space:nowrap">CENA 1</div><div class="c" style="left:640px;top:430px;font:500 28px/1 var(--fb);color:#9AA1AE;white-space:nowrap">o problema</div></div>
  <div class="a" data-r="sb" style="width:1280px;height:720px;background:#F1F3EC"><div class="c" style="left:640px;top:330px;font:800 150px/1 var(--fd);color:${INK};white-space:nowrap">CENA 2</div><div class="c" style="left:640px;top:430px;font:500 28px/1 var(--fb);color:#4A5160;white-space:nowrap">a solução</div></div>
  <div class="a" data-r="b0" style="top:-100px;width:2000px;height:920px;background:${LIME}"></div>
  <div class="a" data-r="b1" style="top:-100px;width:2000px;height:920px;background:#F4F5F7"></div>
  <div class="a" data-r="b2" style="top:-100px;width:2000px;height:920px;background:#1D2230"></div>`,
  draw(t, r) {
    [r.b0, r.b1, r.b2].forEach((b, k) => { b.style.transform = `translateX(${L(-2300, 1500, ioC(sg(t, .4 + k * .09, 1.2 + k * .09))).toFixed(1)}px) skewX(-14deg)`; });
    const sw = t >= .98; r.sa.style.visibility = sw ? 'hidden' : 'visible'; r.sb.style.visibility = sw ? 'visible' : 'hidden';
  } });

A.push({ id: 'logo', cat: 'Transições e vídeo', pt: 'Assinatura de marca', en: 'Logo sting',
  faz: 'O símbolo estoura no centro, anda para a esquerda e o nome da marca sai de trás dele; um brilho passa pelas letras e o slogan aparece.',
  quando: 'Abertura ou fim de vídeo, vinheta, intro de canal.',
  dica: 'O nome sai de trás do símbolo porque a máscara do texto começa na borda do símbolo e o símbolo está numa camada acima. O brilho é uma cópia do texto com gradiente, em modo Adicionar (Add).',
  pedido: 'quero um Logo sting com o nome saindo de trás do símbolo', dur: 3.2,
  layers: [['Símbolo', 'forma', .1, 3.2], ['Brilho (glint)', 'detalhe', 1.3, 2.0], ['Nome (mascarado)', 'texto', .7, 3.2], ['Slogan', 'texto', 1.7, 3.2], ['Fundo', 'fundo', 0, 3.2]],
  html: `<div class="grid"></div>
  <div class="a" style="left:500px;top:300px;width:600px;height:120px;overflow:hidden">
    <div class="a" data-r="nm" style="left:24px;top:0;font:800 96px/120px var(--fd);letter-spacing:-.02em;white-space:nowrap">SUA MARCA</div>
    <div class="a" data-r="gl" style="left:24px;top:0;font:800 96px/120px var(--fd);letter-spacing:-.02em;white-space:nowrap;color:transparent;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.95) 50%,${LIME} 54%,transparent 62%) no-repeat;background-size:300% 100%;-webkit-background-clip:text;background-clip:text">SUA MARCA</div></div>
  <div class="c" data-r="sy" style="left:640px;top:360px;width:140px;height:140px;border-radius:50%;background:${LIME};color:${INK};font:900 80px/140px var(--fd);text-align:center;box-shadow:0 0 0 10px #0B0D12">S</div>
  <div class="a" data-r="sl" style="left:528px;top:440px;font:500 22px/1 var(--fm);letter-spacing:.3em;color:#9AA1AE;white-space:nowrap">MÓVEIS · DESDE 1998</div>`,
  draw(t, r) {
    const m = ioC(sg(t, .7, 1.25));
    T(r.sy, { x: -210 * m, s: oB(sg(t, .1, .5), 2.4) });
    T(r.nm, { x: -560 * (1 - m) }); T(r.gl, { x: -560 * (1 - m) });
    r.gl.style.backgroundPosition = `${L(110, -10, ioC(sg(t, 1.3, 2.0)))}% 0`;
    T(r.sl, { y: 20 * (1 - oE(sg(t, 1.7, 2.1))), o: sg(t, 1.7, 1.95) });
  } });

A.push({ id: 'antes-depois', cat: 'Transições e vídeo', pt: 'Antes e depois', en: 'Before / After slider',
  faz: 'Uma divisória com alça varre a imagem da direita para a esquerda mostrando o depois, volta um pouco e para no meio para comparar.',
  quando: 'Reforma, vitrine, edição de foto, resultado de serviço.',
  dica: 'O "antes" fica por cima com uma máscara que acompanha a divisória; o "depois" fica embaixo, inteiro. A alça e a linha são filhas da mesma posição. Pare no meio no final para o olho comparar.',
  pedido: 'quero um Before / After slider da vitrine', dur: 3.0,
  layers: [['Alça e linha', 'forma', .3, 3], ['Etiquetas', 'texto', .1, 3], ['Antes (com máscara)', 'fundo', 0, 3], ['Depois', 'fundo', 0, 3]],
  html: `<div class="a" style="width:1280px;height:720px;background:radial-gradient(ellipse at 40% 40%,#3E5A1A,#121810 70%)">
    <div class="a" style="left:220px;top:210px;width:220px;height:300px;border-radius:14px;background:${LIME};box-shadow:0 0 80px rgba(${ACC_RGB},.45)"></div><div class="a" style="left:520px;top:170px;width:240px;height:340px;border-radius:14px;background:#F4F5F7;box-shadow:0 0 80px rgba(255,255,255,.25)"></div><div class="a" style="left:840px;top:240px;width:220px;height:270px;border-radius:14px;background:#FFC83D;box-shadow:0 0 80px rgba(255,200,61,.35)"></div>
    <div class="a" style="left:0;top:520px;width:1280px;height:200px;background:#0E120C"></div></div>
  <div class="a" data-r="bf" style="width:1280px;height:720px;background:#24262B;filter:grayscale(1)">
    <div class="a" style="left:220px;top:210px;width:220px;height:300px;border-radius:14px;background:#3A3D44"></div><div class="a" style="left:520px;top:170px;width:240px;height:340px;border-radius:14px;background:#44474E"></div><div class="a" style="left:840px;top:240px;width:220px;height:270px;border-radius:14px;background:#3A3D44"></div>
    <div class="a" style="left:0;top:520px;width:1280px;height:200px;background:#1A1B1F"></div></div>
  <div class="a" style="left:28px;top:28px;padding:8px 14px;border-radius:8px;background:rgba(0,0,0,.55);font:700 18px/1 var(--fm);letter-spacing:.14em">ANTES</div>
  <div class="a" style="left:auto;right:28px;top:28px;padding:8px 14px;border-radius:8px;background:${LIME};color:${INK};font:700 18px/1 var(--fm);letter-spacing:.14em">DEPOIS</div>
  <div class="a" data-r="hd" style="left:0;top:0;width:0;height:720px">
    <div class="a" style="left:-2px;top:0;width:4px;height:720px;background:#fff"></div>
    <div class="c" style="left:0;top:360px;width:64px;height:64px;border-radius:50%;background:#fff;color:${INK};font:800 26px/64px var(--fd);text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.4)">‹ ›</div></div>`,
  draw(t, r) {
    const x = t < 1.6 ? L(1180, 300, ioC(sg(t, .3, 1.4))) : L(300, 640, ioC(sg(t, 1.7, 2.3)));
    r.bf.style.clipPath = `inset(0 ${1280 - x}px 0 0)`; T(r.hd, { x });
  } });

A.push({ id: 'pino', cat: 'Transições e vídeo', pt: 'Pino no mapa', en: 'Location pin drop',
  faz: 'O pino cai no mapa, quica, solta ondas no chão e abre um cartão com o endereço. O mapa se aproxima devagar.',
  quando: 'Endereço da loja, área de entrega, "onde estamos", evento.',
  dica: 'Pino, sombra, ondas e cartão são camadas separadas; o cartão tem âncora na ponta de baixo (nasce do pino). O mapa fica num nulo com zoom bem lento: é o movimento de ambiente.',
  pedido: 'quero um Location pin drop com o endereço da loja', dur: 3.2,
  layers: [['Cartão do endereço', 'texto', 1.0, 3.2], ['Pino', 'forma', .1, 3.2], ['Ondas', 'detalhe', .5, 1.5], ['Sombra do pino', 'detalhe', .1, 3.2], ['Mapa (zoom lento)', 'controle', 0, 3.2]],
  html: `<div class="a" data-r="mp" style="width:1280px;height:720px;background:#161A22;transform-origin:640px 420px">
    <svg class="a" width="1280" height="720"><path d="M-20 520 C 300 460 500 600 820 520 S 1200 420 1300 470" stroke="#1F3550" stroke-width="40" fill="none"/>
    <g stroke="#262C38" stroke-width="14"><line x1="0" y1="200" x2="1280" y2="260"/><line x1="0" y1="380" x2="1280" y2="330"/><line x1="200" y1="0" x2="260" y2="720"/><line x1="640" y1="0" x2="600" y2="720"/><line x1="1000" y1="0" x2="1060" y2="720"/></g>
    <g stroke="#1E232D" stroke-width="6"><line x1="0" y1="100" x2="1280" y2="120"/><line x1="0" y1="640" x2="1280" y2="620"/><line x1="420" y1="0" x2="440" y2="720"/><line x1="820" y1="0" x2="840" y2="720"/></g></svg>
    <div class="c" data-r="sh" style="left:640px;top:422px;width:70px;height:18px;border-radius:50%;background:#000;filter:blur(3px)"></div>
    <div class="c" data-r="w1" style="left:640px;top:420px;width:40px;height:16px;border-radius:50%;border:3px solid ${LIME}"></div>
    <div class="c" data-r="w2" style="left:640px;top:420px;width:40px;height:16px;border-radius:50%;border:3px solid ${LIME}"></div>
    <div class="a" data-r="pn" style="left:604px;top:324px;width:72px;height:96px;transform-origin:50% 100%"><svg width="72" height="96" viewBox="0 0 72 96"><path d="M36 96 C 24 70 2 56 2 34 A34 34 0 0 1 70 34 C 70 56 48 70 36 96Z" fill="${LIME}" stroke="${INK}" stroke-width="3"/><circle cx="36" cy="34" r="12" fill="${INK}"/></svg></div>
    <div class="a" data-r="cd" style="left:470px;top:170px;width:340px;height:120px;border-radius:16px;background:#F4F5F7;color:${INK};transform-origin:50% 140px;box-shadow:0 20px 40px rgba(0,0,0,.5)">
      <div class="a" style="left:22px;top:20px;font:800 30px/1.1 var(--fd)">Loja Centro</div>
      <div class="a" style="left:22px;top:62px;font:500 19px/1.35 var(--fb);color:#4A5160">Rua Augusta, 1200<br>aberta até 20h</div>
      <div class="a" style="left:160px;top:112px;width:20px;height:20px;background:#F4F5F7;transform:rotate(45deg)"></div></div></div>`,
  draw(t, r) {
    T(r.mp, { s: L(1, 1.07, ioC(sg(t, 0, 3.2))) });
    const f = sg(t, .1, .5); let y = -460 * (1 - f * f); const hop = 26 * Math.sin(PI * sg(t, .5, .78)); y -= hop;
    const sq = .22 * Math.exp(-Math.max(0, t - .5) * 18) * (t > .5 ? 1 : 0) + .1 * Math.exp(-Math.max(0, t - .78) * 18) * (t > .78 ? 1 : 0);
    T(r.pn, { y, sx: 1 + sq, sy: 1 - sq, o: t > .1 ? 1 : 0 });
    T(r.sh, { s: L(.3, 1, f) * (1 - hop / 80), o: .6 * f });
    [[r.w1, .5], [r.w2, .7]].forEach(([w, a]) => { const p = sg(t, a, a + .8); T(w, { s: 1 + 5 * oC(p), o: p > 0 && p < 1 ? 1 - p : 0 }); });
    T(r.cd, { s: oB(sg(t, 1.0, 1.35), 1.8), o: sg(t, 1.0, 1.1) });
  } });

A.push({ id: 'cursor', cat: 'Transições e vídeo', pt: 'Cursor de tutorial', en: 'Cursor click + zoom',
  faz: 'O cursor anda em curva até o botão, a câmera aproxima, o clique afunda o botão, solta uma onda e o botão muda de estado com um aviso.',
  quando: 'Tutorial de site ou app, demonstração de compra, passo a passo.',
  dica: 'Mova o cursor em curva, nunca em linha reta, e com aceleração no meio. O zoom vai numa camada pai (nulo/câmera) que segura a tela e o cursor juntos. Onda do clique acima do botão, abaixo do cursor.',
  pedido: 'quero um Cursor de tutorial clicando no botão, com zoom', dur: 3.4,
  layers: [['Cursor', 'controle', .2, 3.4], ['Aviso', 'texto', 1.5, 3.4], ['Onda do clique', 'detalhe', 1.2, 1.7], ['Botão', 'forma', 0, 3.4], ['Câmera (zoom)', 'controle', .8, 3.1], ['Tela do site', 'fundo', 0, 3.4]],
  html: `<div class="a" data-r="cam" style="width:1280px;height:720px;transform-origin:790px 470px"><div class="grid"></div>
    <div class="a" style="left:190px;top:110px;width:900px;height:520px;border-radius:18px;background:#151922;border:1px solid #2A303C;overflow:hidden">
      <div class="a" style="left:0;top:0;width:900px;height:44px;background:#1C212B"></div>
      <div class="a" style="left:18px;top:16px;width:12px;height:12px;border-radius:50%;background:#E5484D;box-shadow:20px 0 #F5A524,40px 0 #46A758"></div>
      <div class="a" style="left:40px;top:90px;width:340px;height:340px;border-radius:14px;background:linear-gradient(135deg,#2A303C,#1C212B)"></div>
      <div class="a" style="left:420px;top:96px;font:800 40px/1.1 var(--fd)">Tênis Leve 42</div>
      <div class="a" style="left:420px;top:150px;font:500 22px/1.4 var(--fb);color:#9AA1AE">Malha respirável, sola macia.</div>
      <div class="a" style="left:420px;top:210px;font:800 44px/1 var(--fd);color:${LIME}">R$ 129,90</div></div>
    <div class="a" data-r="bt" style="left:610px;top:430px;width:360px;height:80px;border-radius:14px;background:#2A303C;font:800 28px/80px var(--fd);text-align:center">Comprar agora</div>
    <div class="c" data-r="rp" style="left:800px;top:470px;width:40px;height:40px;border-radius:50%;border:4px solid #fff"></div>
    <div class="a" data-r="tp" style="left:700px;top:540px;padding:12px 18px;border-radius:12px;background:#F4F5F7;color:${INK};font:700 22px/1 var(--fb);transform-origin:50% 0;white-space:nowrap">✓ 1 item no carrinho</div>
    <svg class="a" data-r="cu" width="44" height="56" viewBox="0 0 44 56" style="transform-origin:4px 4px"><path d="M4 4 L4 46 L15 35 L23 53 L31 49 L23 32 L39 32Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg></div>`,
  draw(t, r) {
    T(r.cam, { s: L(1, 1.14, ioC(sg(t, .8, 1.5))) * L(1, 1 / 1.14, ioC(sg(t, 2.6, 3.1))) });
    const p = ioC(sg(t, .2, 1.1)), m = 1 - p, P = [[230, 680], [360, 300], [640, 600], [800, 470]];
    const bx = m * m * m * P[0][0] + 3 * m * m * p * P[1][0] + 3 * m * p * p * P[2][0] + p * p * p * P[3][0], by = m * m * m * P[0][1] + 3 * m * m * p * P[1][1] + 3 * m * p * p * P[2][1] + p * p * p * P[3][1];
    T(r.cu, { x: bx - 4, y: by - 4, s: 1 - .18 * Math.sin(PI * sg(t, 1.15, 1.3)) });
    const press = Math.sin(PI * sg(t, 1.15, 1.32)); T(r.bt, { s: 1 - .05 * press });
    const on = t >= 1.22; r.bt.style.background = on ? LIME : '#2A303C'; r.bt.style.color = on ? INK : '#F4F5F7'; r.bt.textContent = on ? 'Adicionado ✓' : 'Comprar agora';
    const rp = sg(t, 1.2, 1.7); T(r.rp, { s: 1 + 4 * oC(rp), o: rp > 0 && rp < 1 ? 1 - rp : 0 });
    T(r.tp, { s: oB(sg(t, 1.5, 1.8), 2), o: sg(t, 1.5, 1.6) });
  } });

A.push({ id: 'inscrever', cat: 'Transições e vídeo', pt: 'Botão de inscrever', en: 'Subscribe CTA',
  faz: 'O botão aparece, o cursor clica, o botão encolhe e vira "Inscrito", e o sininho pula e balança pedindo para ativar.',
  quando: 'Fim de vídeo, chamada para seguir o perfil ou ativar notificações.',
  dica: 'Botão, texto do botão, sino e cursor em camadas separadas. O botão muda de largura e cor no quadro do clique; o sino só começa a balançar depois que o botão assenta (causa e efeito).',
  pedido: 'quero um Subscribe CTA com o sininho balançando', dur: 3.2,
  layers: [['Cursor', 'controle', .3, 1.6], ['Dica "ative"', 'texto', 1.9, 3.2], ['Sino', 'detalhe', 1.3, 3.2], ['Texto do botão', 'texto', .1, 3.2], ['Botão', 'forma', .1, 3.2], ['Canal', 'texto', 0, 3.2]],
  html: `<div class="grid"></div>
  <div class="a" style="left:420px;top:210px;width:64px;height:64px;border-radius:50%;background:${LIME};color:${INK};font:900 30px/64px var(--fd);text-align:center">L</div>
  <div class="a" style="left:500px;top:212px;font:700 26px/1.2 var(--fb)">Canal da Loja</div>
  <div class="a" style="left:500px;top:244px;font:500 19px/1.2 var(--fb);color:#9AA1AE">12 mil inscritos</div>
  <div class="a" data-r="bt" style="left:420px;top:320px;height:92px;border-radius:46px;background:${LIME};color:${INK};font:900 30px/92px var(--fd);letter-spacing:.04em;text-align:center;white-space:nowrap;overflow:hidden">INSCREVA-SE</div>
  <div class="a" data-r="bl" style="left:780px;top:320px;width:92px;height:92px;border-radius:50%;background:#2A303C;font:44px/92px system-ui;text-align:center"><span data-r="bi" style="display:inline-block;transform-origin:50% 10%">🔔</span></div>
  <div class="a" data-r="hn" style="left:780px;top:430px;font:600 20px/1.2 var(--fb);color:${LIME};white-space:nowrap">ative o sininho</div>
  <svg class="a" data-r="cu" width="44" height="56" viewBox="0 0 44 56" style="transform-origin:4px 4px"><path d="M4 4 L4 46 L15 35 L23 53 L31 49 L23 32 L39 32Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`,
  draw(t, r) {
    const on = t >= 1.05, w = on ? L(340, 300, oB(sg(t, 1.05, 1.4), 1.4)) : 340;
    r.bt.style.width = w + 'px'; r.bt.style.background = on ? '#2A303C' : LIME; r.bt.style.color = on ? '#F4F5F7' : INK; r.bt.textContent = on ? 'INSCRITO ✓' : 'INSCREVA-SE';
    T(r.bt, { s: oB(sg(t, .1, .45), 2) * (1 - .06 * Math.sin(PI * sg(t, .95, 1.12))) });
    const bl = r.bl; bl.style.left = (420 + w + 20) + 'px'; T(bl, { s: oB(sg(t, 1.3, 1.6), 2.6) });
    const u = t - 1.6; r.bi.style.transform = `rotate(${u > 0 ? 28 * Math.exp(-u * 2.2) * Math.sin(u * 18) : 0}deg)`;
    r.hn.style.left = (420 + w + 20) + 'px'; T(r.hn, { o: sg(t, 1.9, 2.2), y: 10 * (1 - oE(sg(t, 1.9, 2.3))) });
    const p = ioC(sg(t, .3, .95)); T(r.cu, { x: L(1060, 600, p), y: L(620, 370, p) + Math.sin(p * PI) * -60, s: 1 - .18 * Math.sin(PI * sg(t, .95, 1.12)), o: 1 - sg(t, 1.4, 1.6) });
  } });

A.push({ id: 'checklist', cat: 'Transições e vídeo', pt: 'Lista com check', en: 'Checklist tick',
  faz: 'Os itens entram em cascata; depois cada caixinha enche de verde, o check se desenha, o texto apaga e ganha um risco, e a barra de progresso anda.',
  quando: 'Passo a passo, o que está incluso, tarefas concluídas, como comprar.',
  dica: 'Cada item tem 4 camadas: caixinha, check (desenho com Trim paths), texto e risco. A barra de progresso é ligada aos checks: anda um degrau a cada item. Entrada 100 ms entre itens; checks com 0,45 s.',
  pedido: 'quero um Checklist tick com os três passos da compra', dur: 3.2,
  layers: [['Barra de progresso', 'forma', .9, 2.4], ['Checks', 'detalhe', .9, 2.4], ['Riscos no texto', 'detalhe', 1.0, 2.5], ['Itens', 'texto', .1, 3.2], ['Cartão', 'fundo', 0, 3.2]],
  html: `<div class="grid"></div>
  <div class="a" style="left:340px;top:130px;width:600px;height:460px;border-radius:24px;background:#151922;border:1px solid #2A303C"></div>
  <div class="a" style="left:384px;top:170px;font:800 36px/1 var(--fd)">Como comprar</div>
  <div class="a" data-r="pc" style="left:780px;top:178px;font:600 20px/1 var(--fm);color:#9AA1AE;font-variant-numeric:tabular-nums">0 de 3</div>
  <div class="a" style="left:384px;top:230px;width:512px;height:8px;border-radius:4px;background:#232834"><div data-r="pb" style="width:100%;height:8px;border-radius:4px;background:${LIME};transform-origin:0 50%"></div></div>
  <div data-r="its"></div>`,
  init(r) {
    const tx = ['Escolha o modelo', 'Confirme o tamanho', 'Finalize o pedido']; r._i = tx.map((s, i) => {
      const d = document.createElement('div'); d.className = 'a'; d.style.cssText = `left:384px;top:${280 + i * 92}px;width:520px;height:64px`;
      d.innerHTML = `<div class="a" style="left:0;top:4px;width:56px;height:56px;border-radius:14px;border:3px solid #4A5163"></div><div class="a" style="left:0;top:4px;width:56px;height:56px;border-radius:14px;background:${LIME}"></div>
        <svg class="a" width="56" height="56" style="top:4px"><polyline points="15,29 25,39 42,19" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1"/></svg>
        <div class="a" style="left:84px;top:12px;font:600 32px/40px var(--fb);white-space:nowrap">${s}<i style="position:absolute;left:-4px;right:-4px;top:21px;height:3px;background:#9AA1AE;transform-origin:0 50%;transform:scaleX(0)"></i></div>`;
      r.its.appendChild(d); return { d, fill: d.children[1], ck: d.querySelector('polyline'), tx: d.children[3], st: d.querySelector('i') };
    });
  },
  draw(t, r) {
    let n = 0;
    r._i.forEach((it, i) => {
      T(it.d, { x: -40 * (1 - oE(sg(t, .1 + i * .1, .6 + i * .1))), o: sg(t, .1 + i * .1, .3 + i * .1) });
      const a = .9 + i * .45; T(it.fill, { s: oB(sg(t, a, a + .25), 2.2) });
      it.ck.style.strokeDashoffset = 1 - oC(sg(t, a + .1, a + .35));
      it.st.style.transform = `scaleX(${oE(sg(t, a + .15, a + .45))})`; it.tx.style.color = t > a + .15 ? '#7A8191' : '#F4F5F7';
      if (t >= a + .1) n++;
    });
    const pr = r._i.reduce((s, _, i) => s + oE(sg(t, .9 + i * .45 + .1, .9 + i * .45 + .45)) / 3, 0);
    r.pb.style.transform = `scaleX(${pr})`; r.pc.textContent = `${n} de 3`; r.pc.style.color = n === 3 ? LIME : '#9AA1AE';
  } });

// ───────── vol. 2 do estúdio (31–61): ajudantes ─────────
const kick = (u, f = 70, z = 14) => u < 0 ? 0 : Math.exp(-u * z) * Math.sin(u * f); // tremida que morre
// traço à mão: curva suave pelos pontos (Catmull-Rom), com tremido "a" sorteado pela semente
function hand(pts, seed = 0, a = 0) {
  const p = pts.map(([x, y], i) => [x + (hs(i, seed) - .5) * a * 2, y + (hs(i, seed + 7) - .5) * a * 2]);
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}
// desenha (p 0→1) e apaga a partir do começo (e 0→1) um traço com pathLength="1" stroke-dasharray="1 1"
const ink = (el, p, e = 0) => { el.style.strokeDashoffset = e > 0 ? -e : 1 - p; el.style.opacity = p > .002 && e < .998 ? 1 : 0; };
const boil = t => 1 + Math.floor(t * 8) % 3; // 3 desenhos alternando a 8 por segundo: o traço "ferve" como animação à mão
// texto sobe de dentro da máscara (pai com overflow hidden) e sai por cima
const rise = (el, t, a, out = 99, d = .45, h = 110) => { el.style.transform = `translateY(${(h * (1 - oE(sg(t, a, a + d))) - h * iC(sg(t, out, out + .22))).toFixed(2)}%)`; };
const fmt = n => Math.round(n).toLocaleString('pt-BR');
const box = (el, x, y, w, h) => { el.style.left = x.toFixed(1) + 'px'; el.style.top = y.toFixed(1) + 'px'; el.style.width = w.toFixed(1) + 'px'; el.style.height = h.toFixed(1) + 'px'; };
const lerpR = (a, b, p) => a.map((v, i) => L(v, b[i], p));

// ── GANCHO E RETENÇÃO ──
A.push({ id: 'punch-in', cat: 'Gancho e retenção', pt: 'Abertura com soco de zoom', en: 'Punch-in title',
  faz: 'A primeira palavra bate na tela vindo de perto da câmera, a imagem treme e dá um zoom curto, um clarão marca o impacto e a segunda linha bate logo depois. Na saída, tudo atravessa a câmera.',
  quando: 'Os 3 primeiros segundos do vídeo, a frase-gancho, a virada de um assunto.',
  dica: 'O tremor fica numa camada nula (câmera) que é pai do vídeo e do texto, assim tudo treme junto. Cada batida tem três coisas no mesmo quadro: a palavra (escala 340% → 100%, desacelerando), um clarão branco de 0,1 s em modo Tela e um zoom de 5% no vídeo.',
  pedido: 'quero a abertura com Punch-in title: "NINGUÉM / TE CONTA ISSO"', dur: 3.0,
  layers: [['Clarão', 'detalhe', .37, .6], ['Linha 2', 'texto', .62, 2.85], ['Linha 1', 'texto', .15, 2.85], ['Câmera (nulo que treme)', 'controle', 0, 3.0], ['Vinheta', 'fundo', 0, 3.0], ['Vídeo', 'fundo', 0, 3.0]],
  html: `<div class="a" data-r="cam" style="width:1280px;height:720px">
    <div class="scene" data-r="sc"></div>
    <div class="a" style="inset:0;background:radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,.65))"></div>
    <div class="c" data-r="l1" style="left:640px;top:300px;font:900 160px/1 var(--fd);letter-spacing:-.03em;white-space:nowrap">NINGUÉM</div>
    <div class="c" data-r="l2" style="left:640px;top:432px;font:900 74px/1 var(--fd);color:${LIME};white-space:nowrap;letter-spacing:.02em">TE CONTA ISSO</div>
  </div>
  <div class="a" data-r="fl" style="inset:0;background:#fff;opacity:0"></div>`,
  draw(t, r) {
    const i1 = .15, i2 = .62, d = .22, h1 = i1 + d, h2 = i2 + d;
    const sh = 20 * kick(t - h1) + 13 * kick(t - h2);
    T(r.cam, { x: sh, y: -sh * .6, r: sh * .04 });
    const p1 = oE(sg(t, i1, h1)), p2 = oE(sg(t, i2, h2)), ex = iC(sg(t, 2.5, 2.85)), dr = 1 + .035 * sg(t, h2, 2.5);
    T(r.l1, { s: L(3.4, 1, p1) * dr * (1 + 2 * ex), o: sg(t, i1, i1 + .05) * (1 - ex), b: 16 * (1 - p1) + 12 * ex });
    T(r.l2, { s: L(2.6, 1, p2) * dr * (1 + 2 * ex), o: sg(t, i2, i2 + .05) * (1 - ex), b: 12 * (1 - p2) + 12 * ex });
    T(r.sc, { s: 1 + .05 * oE(sg(t, h1, h1 + .3)) + .05 * oE(sg(t, h2, h2 + .3)) + .25 * ex });
    r.fl.style.opacity = (t >= h1 ? .55 * Math.exp(-(t - h1) * 12) : 0) + (t >= h2 ? .35 * Math.exp(-(t - h2) * 12) : 0);
  } });

const TOP = [['5', 'Fone com fio', 'R$ 49 · o mais barato'], ['4', 'Fone esportivo', 'R$ 129 · não cai na corrida'], ['3', 'Fone de estúdio', 'R$ 249 · som mais fiel'], ['2', 'Fone sem fio', 'R$ 199 · bateria de 30 h'], ['1', 'Fone com cancelamento', 'R$ 399 · silêncio total']];
A.push({ id: 'top5', cat: 'Gancho e retenção', pt: '"Top 5" com número grande', en: 'Countdown ranking',
  faz: 'Um número gigante conta de 5 até 1. A cada troca, o número velho sobe e some por cima da máscara, o novo sobe de baixo, e o nome e o detalhe vêm logo atrás, um depois do outro. As bolinhas embaixo mostram em que posição está.',
  quando: 'Listas e rankings, "os 5 erros", "3 motivos": dá ao público um motivo para ficar até o número 1.',
  dica: 'Número, nome e detalhe são três colunas em três máscaras, e cada coluna rola 80 ms depois da anterior. A troca usa curva que acelera e desacelera (in-out), porque o número já está parado na tela. A barrinha verde se recolhe antes da troca e cresce de novo depois: o olho entende que mudou.',
  pedido: 'quero um Countdown ranking de 5 a 1 com o número grande à esquerda', dur: 4.4,
  layers: [['Bolinhas de posição', 'detalhe', .2, 4.3], ['Barrinha', 'forma', .4, 4.0], ['Detalhe (coluna)', 'texto', .16, 4.36], ['Nome (coluna)', 'texto', .08, 4.34], ['Número (coluna)', 'texto', 0, 4.3], ['Máscaras', 'forma', 0, 4.4], ['Fundo', 'fundo', 0, 4.4]],
  html: `<div class="grid"></div>
  <div class="a ln" style="left:120px;top:118px"><span data-r="kk" style="font:600 22px/1.3 var(--fm);letter-spacing:.2em;color:#9AA1AE">TOP 5 · FONES</span></div>
  <div class="a" style="left:110px;top:160px;width:340px;height:380px;overflow:hidden"><div data-r="nc" class="a" style="width:340px">${TOP.map(x => `<div style="height:380px;font:900 380px/380px var(--fd);color:${LIME};letter-spacing:-.04em"><span style="font-size:120px;vertical-align:top;line-height:200px;color:#646B79">#</span>${x[0]}</div>`).join('')}</div></div>
  <div class="a" style="left:480px;top:250px;width:760px;height:96px;overflow:hidden"><div data-r="tc" class="a">${TOP.map(x => `<div style="height:96px;font:800 70px/96px var(--fd);white-space:nowrap">${x[1]}</div>`).join('')}</div></div>
  <div class="a" style="left:484px;top:350px;width:740px;height:44px;overflow:hidden"><div data-r="dc" class="a">${TOP.map(x => `<div style="height:44px;font:500 28px/44px var(--fb);color:#A3A9B6;white-space:nowrap">${x[2]}</div>`).join('')}</div></div>
  <div class="a" data-r="bar" style="left:486px;top:424px;width:140px;height:8px;border-radius:4px;background:${LIME};transform-origin:0 50%"></div>
  <div class="a" data-r="dots" style="left:120px;top:600px;display:flex;gap:10px;align-items:center"></div>`,
  init(r) { r._d = TOP.map(() => { const d = document.createElement('i'); d.style.cssText = 'display:block;height:14px;border-radius:7px;background:#3A4150'; r.dots.appendChild(d); return d; }); },
  draw(t, r) {
    const tk = [1, 2, 3, 4].map(k => .55 + k * .72);
    const pos = off => tk.reduce((s, a) => s + ioC(sg(t, a + off, a + off + .38)), 0);
    const col = (el, h, off) => T(el, { y: -h * pos(off) + h * (1 - oE(sg(t, off, off + .45))) - h * iC(sg(t, 4.0 + off, 4.3 + off * .4)) });
    col(r.nc, 380, 0); col(r.tc, 96, .08); col(r.dc, 44, .16);
    rise(r.kk, t, 0, 4.0);
    const k = tk.filter(a => t >= a).length, ts = k ? tk[k - 1] : 0, tn = k < 4 ? tk[k] : 4.0;
    r.bar.style.transform = `scaleX(${(oE(sg(t, ts + .3, ts + .65)) * (1 - iC(sg(t, tn - .15, tn)))).toFixed(3)})`;
    const P = pos(0);
    r._d.forEach((d, i) => { const a = 1 - Math.min(1, Math.abs(P - i)); d.style.width = L(14, 46, a) + 'px'; d.style.background = a > .5 ? LIME : '#3A4150'; d.style.opacity = sg(t, .2 + i * .06, .4 + i * .06) * (1 - iC(sg(t, 4.0, 4.3))); });
  } });

const CAPS = ['O problema', 'O teste', 'O resultado', 'Vale a pena?'];
A.push({ id: 'capitulos', cat: 'Gancho e retenção', pt: 'Capítulos na barra de progresso', en: 'Chapter progress bar',
  faz: 'Uma barra dividida em capítulos aparece no pé do vídeo e vai enchendo. Quando o preenchimento entra num capítulo novo, aquele pedaço engorda e o nome do capítulo sobe de dentro da máscara, empurrando o anterior para fora.',
  quando: 'Vídeos longos, tutoriais e reviews: mostra onde a pessoa está e o que ainda vem, e isso segura quem ia sair.',
  dica: 'Quem manda é o preenchimento (o "relógio"): o pedaço engorda e o nome troca no quadro em que ele cruza a divisa, causa e efeito. Cada pedaço tem a sua camada de fundo e de preenchimento; os nomes ficam em máscaras do tamanho do pedaço. Escureça o pé do vídeo com um degradê para ler.',
  pedido: 'quero Chapter progress bar com 4 capítulos no pé do vídeo', dur: 4.1,
  layers: [['Ponto do tempo', 'controle', .2, 3.9], ['Nomes dos capítulos', 'texto', .45, 3.85], ['Preenchimento', 'forma', .45, 3.6], ['Pedaços da barra', 'forma', 0, 4.0], ['Degradê do pé', 'fundo', 0, 4.1], ['Vídeo', 'fundo', 0, 4.1]],
  html: `<div class="scene"></div>
  <div class="a" style="left:0;top:460px;width:1280px;height:260px;background:linear-gradient(transparent,rgba(0,0,0,.8))"></div>
  <div class="a" data-r="bar" style="left:80px;top:648px;width:1120px;height:10px"></div>
  <div data-r="lb"></div>
  <div class="a" data-r="ph" style="width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 0 0 5px rgba(${ACC_RGB},.35)"></div>
  <div class="a" data-r="tm" style="left:80px;top:676px;font:500 17px var(--fm);color:#C9CED8;font-variant-numeric:tabular-nums">0:00 / 12:40</div>`,
  init(r) {
    r._s = CAPS.map((c, k) => {
      const s = document.createElement('div'); s.style.cssText = `position:absolute;left:${k * 282}px;top:0;width:274px;height:10px;border-radius:3px;background:rgba(255,255,255,.28);transform-origin:50% 100%;overflow:hidden`;
      s.innerHTML = `<div style="width:100%;height:100%;background:${LIME};transform-origin:0 50%;transform:scaleX(0)"></div>`; r.bar.appendChild(s);
      const w = document.createElement('div'); w.className = 'a'; w.style.cssText = `left:${80 + k * 282}px;top:596px;width:274px;height:42px;overflow:hidden`;
      w.innerHTML = `<div style="font:700 23px/42px var(--fb);white-space:nowrap;transform:translateY(110%)"><b style="color:${LIME};font-family:var(--fm)">${k + 1}</b> · ${c}</div>`; r.lb.appendChild(w);
      return { s, f: s.firstChild, l: w.firstChild, t0: .45 + 3.15 * (k * 282 / 1120) };
    });
  },
  draw(t, r) {
    const ex = iC(sg(t, 3.7, 4.0)); clipR(r.bar, oE(sg(t, 0, .5)) * (1 - ex));
    const pr = sg(t, .45, 3.6);
    r._s.forEach((c, k) => {
      const tn = k < 3 ? r._s[k + 1].t0 : 3.62;
      c.f.style.transform = `scaleX(${cl((pr * 1120 - k * 282) / 274).toFixed(4)})`;
      c.s.style.transform = `scaleY(${1 + .8 * (oE(sg(t, c.t0, c.t0 + .25)) - iC(sg(t, tn, tn + .2)))})`;
      rise(c.l, t, c.t0, tn, .4);
    });
    T(r.ph, { x: 80 + pr * 1120 - 10, y: 643, s: oB(sg(t, .2, .5), 2) * (1 - ex) });
    const sec = Math.round(pr * 760); r.tm.textContent = `${Math.floor(sec / 60)}:${pad(sec % 60)} / 12:40`; r.tm.style.opacity = sg(t, .2, .5) * (1 - ex);
  } });

A.push({ id: 'teaser', cat: 'Gancho e retenção', pt: '"Fica até o fim" (teaser)', en: 'Stay-till-the-end teaser',
  faz: 'Um cartão entra pelo canto com uma miniatura desfocada do que vem no final, um "?" pulsando e a frase subindo linha por linha. Uma barrinha mostra quanto falta. Depois o cartão sai pelo mesmo canto, acelerando.',
  quando: 'Logo depois do gancho, para prometer a recompensa do fim: "no final eu mostro o resultado".',
  dica: 'A borda da tela é a máscara do cartão: ele entra e sai por ali, sem fade. A miniatura fica desfocada de propósito (curiosidade) e tem um zoom lento por dentro, para não ficar parada. As três linhas sobem de máscaras próprias, 80 ms entre elas.',
  pedido: 'quero um Stay-till-the-end teaser no canto: "no fim do vídeo, o resultado que ninguém esperava"', dur: 3.5,
  layers: [['Barrinha de falta pouco', 'detalhe', .7, 3.25], ['Frase (3 linhas)', 'texto', .32, 3.25], ['Selo "?"', 'detalhe', .55, 3.25], ['Miniatura desfocada', 'forma', .1, 3.25], ['Cartão', 'forma', .1, 3.25], ['Vídeo', 'fundo', 0, 3.5]],
  html: `<div class="scene"></div>
  <div class="a" data-r="cd" style="left:750px;top:420px;width:480px;height:250px;border-radius:20px;background:rgba(14,16,22,.94);border:1px solid #2E3442;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.5)">
    <div class="a" style="left:18px;top:18px;width:200px;height:214px;border-radius:12px;overflow:hidden">
      <div data-r="th" class="a" style="left:-20px;top:-20px;width:240px;height:254px;background:radial-gradient(circle at 60% 40%, #FFC83D, transparent 45%), linear-gradient(135deg,#3A5BD0,#E5484D)"></div>
      <div class="c" data-r="q" style="left:100px;top:107px;width:70px;height:70px;border-radius:50%;background:rgba(0,0,0,.55);border:2px solid rgba(255,255,255,.6);font:900 42px/66px var(--fd);text-align:center">?</div>
    </div>
    <div class="a ln" style="left:242px;top:28px"><span data-r="k1" style="font:600 15px/1.4 var(--fm);letter-spacing:.16em;color:${LIME}">NO FIM DO VÍDEO</span></div>
    <div class="a ln" style="left:242px;top:60px"><span data-r="t1" style="font:800 31px/1.18 var(--fd)">O resultado</span></div>
    <div class="a ln" style="left:242px;top:97px"><span data-r="t2" style="font:800 31px/1.18 var(--fd)">que ninguém</span></div>
    <div class="a ln" style="left:242px;top:134px"><span data-r="t3" style="font:800 31px/1.18 var(--fd);color:${LIME}">esperava</span></div>
    <div class="a" style="left:242px;top:204px;width:210px;height:6px;border-radius:3px;background:#2A303C"><div data-r="pg" style="height:6px;width:100%;border-radius:3px;background:${LIME};transform-origin:0 50%"></div></div>
  </div>`,
  draw(t, r) {
    T(r.cd, { x: 560 * (1 - oE(sg(t, .1, .65))) + 560 * iC(sg(t, 2.95, 3.3)) });
    T(r.th, { s: L(1.25, 1.05, sg(t, .1, 3.3)), b: L(16, 8, sg(t, .3, 2.6)) });
    T(r.q, { s: oB(sg(t, .55, .85), 2.6) * (1 + .07 * Math.sin((t - .85) * 9) * sg(t, .85, 1.05)) });
    ['k1', 't1', 't2', 't3'].forEach((k, i) => rise(r[k], t, .32 + i * .08));
    r.pg.style.transform = `scaleX(${(oE(sg(t, .7, 1.3)) * .25 + .45 * sg(t, 1.3, 3.0)).toFixed(3)})`;
  } });

const QW = [['Você', 'sabia', 'que', '8 em cada 10'], ['pessoas', 'erram', 'nisso?']];
A.push({ id: 'pergunta', cat: 'Gancho e retenção', pt: 'Pergunta na tela', en: 'On-screen question',
  faz: 'O vídeo escurece e desfoca um pouco, um "?" gira e entra, a pergunta sobe palavra por palavra, duas respostas surgem como botões e um "comenta aí" fecha o convite.',
  quando: 'Abrir com curiosidade, puxar comentário, testar o público antes de dar a resposta.',
  dica: 'O vídeo de fundo escurece 45% e desfoca 6 px, assim a pergunta lê sem caixa. Cada palavra é uma máscara própria e entra 70 ms depois da outra; o número fica em verde porque é o dado que prende. Os botões vêm depois da pergunta inteira, nunca junto.',
  pedido: 'quero On-screen question: "Você sabia que 8 em cada 10 pessoas erram nisso?" com duas respostas', dur: 3.7,
  layers: [['"Comenta aí"', 'texto', 2.15, 3.5], ['Respostas (botões)', 'forma', 1.55, 3.45], ['Pergunta (palavras)', 'texto', .35, 3.6], ['Selo "?"', 'forma', .1, 3.4], ['Escurecer + desfocar', 'fundo', 0, 3.7], ['Vídeo', 'fundo', 0, 3.7]],
  html: `<div class="scene" data-r="sc"></div><div class="a" data-r="dim" style="inset:0;background:#05060A;opacity:0"></div>
  <div class="c" data-r="ic" style="left:640px;top:170px;width:112px;height:112px;border-radius:50%;background:${LIME};color:${INK};font:900 76px/112px var(--fd);text-align:center">?</div>
  <div data-r="qw" class="a" style="left:0;top:255px;width:1280px;text-align:center"></div>
  <div class="a" style="left:0;top:500px;width:1280px;display:flex;justify-content:center;gap:24px"><div data-r="c1" style="padding:16px 30px;border-radius:16px;background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.35);font:700 28px var(--fb)">Sim, eu sabia</div><div data-r="c2" style="padding:16px 30px;border-radius:16px;background:${LIME};color:${INK};font:700 28px var(--fb)">Não fazia ideia</div></div>
  <div class="c" data-r="cm" style="left:640px;top:640px;font:600 24px var(--fb);color:#C9CED8">comenta aí 👇</div>`,
  init(r) {
    r._w = []; QW.forEach(line => {
      const d = document.createElement('div'); d.style.font = '800 62px/1.22 var(--fd)';
      line.forEach(w => { const o = document.createElement('span'); o.style.cssText = 'display:inline-block;overflow:hidden;vertical-align:top;padding:0 .12em'; const s = document.createElement('span'); s.style.display = 'inline-block'; s.textContent = w; if (/\d/.test(w)) s.style.color = LIME; o.appendChild(s); d.appendChild(o); r._w.push(s); });
      r.qw.appendChild(d);
    });
  },
  draw(t, r) {
    const ex = sg(t, 3.3, 3.6);
    r.dim.style.opacity = .45 * oC(sg(t, 0, .45)) * (1 - iC(ex));
    T(r.sc, { b: 6 * oC(sg(t, 0, .45)) * (1 - iC(ex)), s: 1.04 });
    T(r.ic, { s: oB(sg(t, .1, .45), 2.2) * (1 - iC(sg(t, 3.2, 3.4))), r: L(-120, 0, oE(sg(t, .1, .6))) + 5 * Math.sin(t * 5) * sg(t, .6, 1) });
    r._w.forEach((s, i) => { const a = .35 + i * .07; s.style.transform = `translateY(${(110 * (1 - oE(sg(t, a, a + .45))) + 110 * iC(sg(t, 3.3 + i * .02, 3.5 + i * .02))).toFixed(1)}%)`; });
    [r.c1, r.c2].forEach((c, i) => { const a = 1.55 + i * .1; T(c, { s: oB(sg(t, a, a + .35), 2) * (1 - iC(sg(t, 3.2 + i * .05, 3.4 + i * .05))), o: sg(t, a, a + .1) }); });
    T(r.cm, { y: 24 * (1 - oE(sg(t, 2.15, 2.55))) + 24 * iC(sg(t, 3.3, 3.5)), o: sg(t, 2.15, 2.35) * (1 - sg(t, 3.3, 3.5)) });
  } });

A.push({ id: 'zoom-fala', cat: 'Gancho e retenção', pt: 'Zoom de câmera na fala', en: 'Punch-in / Ken Burns',
  faz: 'A imagem de quem fala vai chegando bem devagar (Ken Burns). Uma moldura tracejada mostra onde vai cortar e, na frase forte, a câmera pula de uma vez para 138% no rosto junto com a legenda. Depois volta num corte seco.',
  quando: 'Vídeo de uma câmera só (talking head): troque o enquadramento a cada frase importante para o vídeo não parecer parado.',
  dica: 'São duas animações na mesma camada nula de câmera, com o ponto de âncora no rosto: o zoom lento é linear (6% em 3,6 s) e o soco é um corte de 70 ms. Gravar em 4K e entregar em 1080p deixa cortar até 200% sem perder nitidez. A moldura tracejada é só guia: não vai para o vídeo final.',
  pedido: 'quero Punch-in na frase "isso muda tudo", com zoom lento Ken Burns no resto', dur: 3.6,
  layers: [['Legenda', 'texto', 1.5, 2.9], ['Guia do corte (não exporta)', 'detalhe', .6, 1.5], ['Câmera (nulo, âncora no rosto)', 'controle', 0, 3.6], ['Pessoa', 'fundo', 0, 3.6], ['Vídeo', 'fundo', 0, 3.6]],
  html: `<div class="a" data-r="cam" style="width:1280px;height:720px;transform-origin:640px 300px">
    <div class="scene"></div>
    <svg class="a" width="1280" height="720"><defs><radialGradient id="sk36" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#E9B48C"/><stop offset="1" stop-color="#9C6A4A"/></radialGradient></defs>
      <path d="M360 720 C380 560 500 505 640 505 C780 505 900 560 920 720Z" fill="#26324A"/>
      <rect x="598" y="400" width="84" height="125" rx="32" fill="#B98060"/>
      <ellipse cx="640" cy="300" rx="112" ry="138" fill="url(#sk36)"/>
      <path d="M526 292 C510 92 770 84 756 292 C748 222 700 200 640 200 C580 200 534 222 526 292Z" fill="#2B1D16"/>
      <ellipse cx="600" cy="300" rx="9" ry="12" fill="#2B1D16"/><ellipse cx="680" cy="300" rx="9" ry="12" fill="#2B1D16"/>
      <path data-r="mo" d="M610 370 Q640 385 670 370" fill="none" stroke="#5A2E22" stroke-width="7" stroke-linecap="round"/>
    </svg>
  </div>
  <div class="a" data-r="gd" style="left:176px;top:83px;width:927px;height:522px;border:3px dashed ${LIME};border-radius:6px;transform-origin:50% 50%"></div>
  <div class="a" data-r="gl" style="left:180px;top:50px;font:600 17px var(--fm);color:${LIME};letter-spacing:.08em">CORTE 138%</div>
  <div class="c" data-r="cp" style="left:640px;top:615px"><span class="cap">ISSO MUDA TUDO</span></div>`,
  draw(t, r) {
    const kb = 1 + .06 * sg(t, 0, 3.6), pu = t >= 1.5 && t < 2.9 ? L(1, 1.38, oC(sg(t, 1.5, 1.57))) : 1;
    T(r.cam, { s: kb * pu });
    r.mo.setAttribute('d', `M610 370 Q640 ${385 + 12 * Math.abs(Math.sin(t * 13))} 670 370`);
    const g = t >= .6 && t < 1.5; clipR(r.gd, g ? oE(sg(t, .6, 1.0)) : 0); r.gl.style.opacity = g ? sg(t, .8, 1.0) : 0;
    T(r.cp, { s: t >= 1.5 ? oB(sg(t, 1.5, 1.75), 2.2) * (1 - iC(sg(t, 2.72, 2.9))) : 0 });
  } });

// ── ANOTAÇÕES À MÃO ──
A.push({ id: 'seta-mao', cat: 'Anotações à mão', pt: 'Seta desenhada à mão', en: 'Hand-drawn arrow',
  faz: 'A frase é escrita da esquerda para a direita, a seta se desenha num gesto só até o preço e a ponta vem logo depois. Quando a seta chega, o cartão do produto dá um pulinho. O traço "ferve" de leve, como desenho de verdade.',
  quando: 'Apontar preço, botão, detalhe de um print, "olha isso aqui" em review e tutorial.',
  dica: 'A seta é um traço com Trim paths (no CapCut: máscara de pincel animada): o corpo desenha em 0,5 s e a ponta em 0,2 s, 80 ms depois. O "ferver" (line boil) é trocar entre 3 versões do mesmo traço 8 vezes por segundo. A saída apaga a partir do começo da seta, no mesmo sentido do desenho.',
  pedido: 'quero uma Hand-drawn arrow amarela do texto "olha o preço!" até o preço', dur: 3.2,
  layers: [['Texto à mão', 'texto', .1, 2.9], ['Ponta da seta', 'detalhe', 1.08, 2.9], ['Corpo da seta', 'detalhe', .55, 2.9], ['Cartão do produto', 'forma', 0, 3.2], ['Fundo', 'fundo', 0, 3.2]],
  html: `<div class="grid"></div>
  <div class="a" data-r="pc" style="left:700px;top:250px;width:380px;height:260px;border-radius:20px;background:#171B24;border:1px solid #2A303C">
    <div class="a" style="left:28px;top:28px;font:600 20px var(--fb);color:#9AA1AE">Fone Pro X</div>
    <div class="a" style="left:28px;top:64px;font:900 80px/1 var(--fd)">R$ 89</div>
    <div class="a" style="left:28px;top:162px;font:500 22px var(--fb);color:#7A8191;text-decoration:line-through">R$ 199</div>
    <div class="a" style="left:28px;top:200px;padding:6px 12px;border-radius:8px;background:${LIME};color:${INK};font:800 18px var(--fb)">-55%</div>
  </div>
  <svg class="a" width="1280" height="720"><path data-r="sh" fill="none" stroke="#FFE15A" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1"/><path data-r="hd" fill="none" stroke="#FFE15A" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1"/></svg>
  <div class="a" data-r="tx" style="left:130px;top:140px;font:700 68px/1.1 Caveat, cursive;color:#FFE15A;transform:rotate(-6deg);white-space:nowrap">olha o preço!</div>`,
  draw(t, r) {
    const sd = boil(t), P = [[300, 245], [340, 330], [450, 385], [590, 372], [690, 330]];
    r.sh.setAttribute('d', hand(P, sd, 3));
    const e = [690, 330], ang = Math.atan2(330 - 372, 690 - 590), a1 = ang + PI - .5, a2 = ang + PI + .5, j = (k) => (hs(k, sd) - .5) * 4;
    r.hd.setAttribute('d', `M${e[0] + Math.cos(a1) * 42 + j(1)} ${e[1] + Math.sin(a1) * 42 + j(2)} L${e[0]} ${e[1]} L${e[0] + Math.cos(a2) * 42 + j(3)} ${e[1] + Math.sin(a2) * 42 + j(4)}`);
    const ex = iC(sg(t, 2.6, 2.9));
    ink(r.sh, ioC(sg(t, .55, 1.05)), ex); ink(r.hd, oC(sg(t, 1.08, 1.28)), ex);
    r.tx.style.clipPath = `inset(-20% ${(100 - 100 * oC(sg(t, .1, .6))).toFixed(1)}% -20% ${(100 * iC(sg(t, 2.55, 2.85))).toFixed(1)}%)`;
    T(r.pc, { s: 1 + .05 * Math.sin(PI * sg(t, 1.12, 1.42)) });
  } });

A.push({ id: 'circulo-mao', cat: 'Anotações à mão', pt: 'Círculo rabiscado', en: 'Scribble circle',
  faz: 'Três planos entram na tela. Um círculo é rabiscado em volta do do meio, passando um pouco do ponto de partida como à mão. Quando o traço fecha, o plano escolhido cresce e os outros apagam. Um bilhete à mão explica o porquê.',
  quando: 'Escolher uma opção, marcar o item certo num print, destacar um rosto numa foto de grupo.',
  dica: 'O círculo dá 1,1 volta e não fecha no mesmo ponto: é isso que faz parecer mão. Ele desenha com curva que acelera e desacelera (0,55 s). O plano reage só quando o traço termina (causa e efeito), e os outros caem para 45% de opacidade em vez de sumir.',
  pedido: 'quero um Scribble circle verde em volta do plano do meio', dur: 3.2,
  layers: [['Bilhete à mão', 'texto', 1.1, 2.95], ['Círculo', 'detalhe', .4, 2.95], ['Plano B (escolhido)', 'forma', .1, 3.2], ['Planos A e C', 'forma', 0, 3.2], ['Fundo', 'fundo', 0, 3.2]],
  html: `<div class="grid"></div>
  ${[['Plano A', 'R$ 49', 'básico'], ['Plano B', 'R$ 79', 'mais vendido'], ['Plano C', 'R$ 129', 'completo']].map((p, i) => `<div class="a" data-r="p${i}" style="left:${140 + i * 360}px;top:230px;width:280px;height:260px;border-radius:22px;background:#171B24;border:1px solid #2A303C">
    <div class="a" style="left:28px;top:30px;font:600 22px var(--fb);color:#9AA1AE">${p[0]}</div><div class="a" style="left:28px;top:72px;font:900 64px/1 var(--fd)">${p[1]}</div><div class="a" style="left:28px;top:150px;font:500 20px var(--fb);color:#7A8191">por mês · ${p[2]}</div>
    <div class="a" style="left:28px;top:200px;width:224px;height:10px;border-radius:5px;background:#262C38"></div></div>`).join('')}
  <svg class="a" width="1280" height="720"><path data-r="ci" fill="none" stroke="${LIME}" stroke-width="8" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1"/></svg>
  <div class="a" data-r="nt" style="left:560px;top:556px;font:700 52px/1.1 Caveat, cursive;color:${LIME};transform:rotate(-3deg);white-space:nowrap">o melhor custo!</div>`,
  draw(t, r) {
    const sd = boil(t), P = [];
    for (let i = 0; i <= 26; i++) { const u = i / 26, a = -2.6 + u * 2.2 * PI, w = 1 + .04 * Math.sin(3 * a + 1); P.push([640 + u * 16 + Math.cos(a) * 192 * w, 360 - u * 12 + Math.sin(a) * 168 * w]); }
    r.ci.setAttribute('d', hand(P, sd, 2.5));
    const ex = iC(sg(t, 2.65, 2.95)); ink(r.ci, ioC(sg(t, .4, .95)), ex);
    const hit = oB(sg(t, .95, 1.3), 2.2) * (1 - ex), dim = oC(sg(t, .9, 1.3)) * (1 - sg(t, 2.65, 2.95));
    [0, 1, 2].forEach(i => T(r['p' + i], { y: 40 * (1 - oE(sg(t, i * .08, .5 + i * .08))), o: sg(t, i * .08, .25 + i * .08) * (i === 1 ? 1 : 1 - .55 * dim), s: i === 1 ? 1 + .045 * hit : 1 }));
    r.nt.style.clipPath = `inset(-20% ${(100 - 100 * oC(sg(t, 1.1, 1.55))).toFixed(1)}% -20% 0)`; r.nt.style.opacity = 1 - ex;
  } });

A.push({ id: 'marca-texto', cat: 'Anotações à mão', pt: 'Marca-texto à mão', en: 'Hand highlighter',
  faz: 'Um papel entra com um parágrafo. O marca-texto verde passa por trás de "frete grátis", depois de "48 horas", sempre da esquerda para a direita e meio torto, e por fim um sublinhado ondulado risca "até domingo".',
  quando: 'Ler um trecho de contrato, regra, notícia ou print de texto e mostrar o que importa.',
  dica: 'O marca-texto fica atrás do texto (camada de baixo, modo Multiplicar), nunca por cima: assim a letra continua preta. Cada passada é uma faixa que cresce em escala X a partir da esquerda, com cantos irregulares e 1° de inclinação. Entre as passadas, uns 300 ms: é a mão indo para a próxima palavra.',
  pedido: 'quero Hand highlighter verde passando em "frete grátis" e "48 horas"', dur: 3.3,
  layers: [['Sublinhado ondulado', 'detalhe', 1.55, 3.0], ['Texto', 'texto', 0, 3.3], ['Marca-texto 2', 'detalhe', 1.0, 3.0], ['Marca-texto 1', 'detalhe', .5, 3.0], ['Papel', 'forma', 0, 3.3], ['Fundo', 'fundo', 0, 3.3]],
  html: `<div class="grid"></div>
  <div class="a" data-r="pp" style="left:230px;top:150px;width:820px;height:420px;border-radius:14px;background:#F3EFE4;box-shadow:0 30px 60px rgba(0,0,0,.45);isolation:isolate;padding:58px 66px;color:#1D1F24;font:500 40px/1.6 var(--fb)">
    Só esta semana: <span style="position:relative;white-space:nowrap"><i data-r="h1" style="position:absolute;left:-8px;right:-8px;top:.2em;bottom:.12em;background:#C8F55A;z-index:-1;border-radius:3px 10px 4px 9px;transform-origin:0 50%;transform:scaleX(0)"></i>frete grátis</span> para todo o Brasil e entrega em <span style="position:relative;white-space:nowrap"><i data-r="h2" style="position:absolute;left:-8px;right:-8px;top:.2em;bottom:.12em;background:#C8F55A;z-index:-1;border-radius:6px 3px 9px 4px;transform-origin:0 50%;transform:scaleX(0)"></i>48 horas</span>. A promoção vale <span style="position:relative;white-space:nowrap">até domingo<svg viewBox="0 0 200 20" preserveAspectRatio="none" style="position:absolute;left:-4px;bottom:-10px;width:calc(100% + 8px);height:18px;overflow:visible"><path data-r="ul" d="M2 12 C30 4 50 18 80 10 S130 4 160 12 S190 8 198 9" fill="none" stroke="#E5484D" stroke-width="4" stroke-linecap="round" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1 1"/></svg></span>.
  </div>`,
  draw(t, r) {
    const ex = iC(sg(t, 2.85, 3.25));
    T(r.pp, { y: 60 * (1 - oE(sg(t, 0, .5))) + 760 * ex, r: L(-2.5, -1, oE(sg(t, 0, .5))) - 5 * ex });
    r.h1.style.transform = `scaleX(${oC(sg(t, .5, .85)).toFixed(3)}) rotate(-1deg)`;
    r.h2.style.transform = `scaleX(${oC(sg(t, 1.0, 1.3)).toFixed(3)}) rotate(.8deg)`;
    ink(r.ul, oC(sg(t, 1.55, 1.95)));
  } });

A.push({ id: 'sticker', cat: 'Anotações à mão', pt: 'Sticker que cola', en: 'Sticker slap',
  faz: 'O adesivo vem de perto da câmera, acelera, bate na tela, amassa um pouco e assenta girando. A sombra começa larga e desfocada e fica curta e firme na batida, e riscos de impacto saem dele. Um segundo adesivo bate logo depois. Na saída, eles descolam.',
  quando: '"NOVO", "PROMO", "-50%", selo de opinião ("eu uso"), reação engraçada sobre o vídeo.',
  dica: 'Batida é ao contrário da entrada comum: o adesivo ACELERA até a tela (ease-in), porque está caindo. No quadro do impacto: amassa 12% (mola) e a sombra fecha de 30 px para 6 px de desfoque. A borda branca grossa (die-cut) é o que faz parecer adesivo e não caixa.',
  pedido: 'quero um Sticker slap "NOVO!" com borda branca batendo na tela', dur: 3.0,
  layers: [['Riscos de impacto', 'detalhe', .38, .7], ['Adesivo 2', 'forma', .6, 2.6], ['Sombra 2', 'detalhe', .6, 2.6], ['Adesivo 1', 'forma', .2, 2.75], ['Sombra 1', 'detalhe', .2, 2.75], ['Vídeo', 'fundo', 0, 3.0]],
  html: `<div class="scene"></div>
  <div class="c" data-r="d0" style="left:800px;top:300px;width:360px;height:150px;border-radius:34px;background:#000"></div>
  <div class="c" data-r="s0" style="left:800px;top:300px"><div style="padding:20px 38px;border-radius:26px;background:${LIME};color:${INK};font:900 84px/1 var(--fd);border:9px solid #fff;letter-spacing:-.02em;white-space:nowrap">NOVO!</div></div>
  <div class="c" data-r="d1" style="left:1010px;top:470px;width:186px;height:186px;border-radius:50%;background:#000"></div>
  <div class="c" data-r="s1" style="left:1010px;top:470px"><div style="width:186px;height:186px;border-radius:50%;background:#FF4D6D;border:9px solid #fff;color:#fff;font:900 40px/1.05 var(--fd);display:grid;place-items:center;text-align:center;box-sizing:border-box">🔥<br>TOP</div></div>
  <svg class="a" width="1280" height="720"><g data-r="ln" stroke="#fff" stroke-width="7" stroke-linecap="round"></g></svg>`,
  init(r) { r._l = []; for (let i = 0; i < 6; i++) { const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); r.ln.appendChild(l); r._l.push(l); } },
  draw(t, r) {
    [[.2, -6, 2.53], [.6, 8, 2.45]].forEach(([ts, r0, te], k) => {
      const u = t - ts, p = iC(sg(u, 0, .18)), v = u - .18, pe = iC(sg(t, te, te + .22));
      const sq = v > 0 ? .12 * Math.exp(-v * 16) * Math.cos(v * 46) : 0;
      const rot = L(r0 - 24, r0, p) + (v > 0 ? 5 * Math.exp(-v * 9) * Math.cos(v * 28) : 0) - 18 * pe;
      const s = L(2.1, 1, p) * (1 + .45 * pe);
      T(r['s' + k], { s: null, sx: s * (1 + sq), sy: s * (1 - sq), r: rot, y: -70 * pe, o: sg(u, 0, .05) * (1 - pe) });
      const pp = iC(sg(u, .03, .21));
      T(r['d' + k], { x: L(60, 8, pp) + 40 * pe, y: L(80, 12, pp) + 40 * pe, s: L(1.8, 1.02, pp) * (1 + .5 * pe), r: rot, b: L(30, 6, pp) + 24 * pe, o: L(.08, .45, pp) * sg(u, 0, .05) * (1 - pe) });
    });
    const v = t - .38, q = sg(v, 0, .3);
    r._l.forEach((l, i) => { const a = -2.6 + i * .42, r1 = 210 + 60 * oC(q), r2 = r1 + 70 * (1 - q); l.setAttribute('x1', 800 + Math.cos(a) * r1); l.setAttribute('y1', 300 + Math.sin(a) * r1 * .6); l.setAttribute('x2', 800 + Math.cos(a) * r2); l.setAttribute('y2', 300 + Math.sin(a) * r2 * .6); l.style.opacity = v > 0 && q < 1 ? 1 : 0; });
  } });

A.push({ id: 'x-check', cat: 'Anotações à mão', pt: 'X de errado e ✓ de certo', en: 'Wrong X & right check',
  faz: 'Dois cartões entram. Um X vermelho é riscado em dois traços no da esquerda, que treme e apaga como quem diz "não". Depois um ✓ verde se desenha num gesto só no da direita, que cresce e ganha brilho. Os selos ERRADO e CERTO carimbam.',
  quando: 'Mito e verdade, faça e não faça, jeito errado e jeito certo, antes e depois.',
  dica: 'O X são dois traços em camadas separadas, o segundo 90 ms depois; o ✓ é um traço só, porque a mão faz assim. Cada cartão reage ao próprio traço: o errado treme na horizontal (como balançar a cabeça) e perde a cor, o certo cresce 4% com mola. O selo carimba de 160% para 100%.',
  pedido: 'quero o Wrong X & right check comparando os dois jeitos de lavar', dur: 3.3,
  layers: [['Selos ERRADO / CERTO', 'texto', 1.15, 3.1], ['✓ verde', 'detalhe', 1.5, 3.1], ['X vermelho (2 traços)', 'detalhe', .6, 3.1], ['Cartão certo', 'forma', .1, 3.2], ['Cartão errado', 'forma', 0, 3.2], ['Fundo', 'fundo', 0, 3.3]],
  html: `<div class="grid"></div>
  ${[['Lavar com água quente', 'ERRADO', '#FF5A5F'], ['Lavar com água fria', 'CERTO', LIME]].map((c, i) => `<div class="c" data-r="c${i}" style="left:${330 + i * 620}px;top:360px;width:470px;height:330px;border-radius:26px;background:#171B24;border:2px solid #2A303C">
    <svg width="470" height="220" style="position:absolute;left:0;top:6px">${i ? `<path data-r="k" fill="none" stroke="${LIME}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1"/>` : `<path data-r="x1" fill="none" stroke="#FF5A5F" stroke-width="18" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1"/><path data-r="x2" fill="none" stroke="#FF5A5F" stroke-width="18" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1"/>`}</svg>
    <div data-r="tx${i}" style="position:absolute;left:0;right:0;top:220px;text-align:center;font:700 30px/1.2 var(--fb)">${c[0]}</div>
    <div data-r="st${i}" style="position:absolute;left:50%;top:268px;padding:4px 14px;border:3px solid ${c[2]};border-radius:8px;transform:translateX(-50%);font:800 20px/1.2 var(--fm);letter-spacing:.2em;color:${c[2]};opacity:0">${c[1]}</div></div>`).join('')}`,
  draw(t, r) {
    const sd = boil(t), ex = iC(sg(t, 2.9, 3.2));
    r.x1.setAttribute('d', hand([[180, 50], [232, 108], [284, 162]], sd, 3)); r.x2.setAttribute('d', hand([[288, 52], [234, 106], [178, 160]], sd + 3, 3));
    r.k.setAttribute('d', hand([[160, 112], [210, 160], [312, 50]], sd, 3));
    ink(r.x1, oC(sg(t, .6, .8))); ink(r.x2, oC(sg(t, .89, 1.09))); ink(r.k, ioC(sg(t, 1.5, 1.85)));
    const u = t - 1.09, shake = u > 0 ? 16 * Math.exp(-u * 8) * Math.sin(u * 48) : 0, gone = oC(sg(t, 1.1, 1.5));
    T(r.c0, { x: shake, y: 40 * (1 - oE(sg(t, 0, .5))), s: 1 - .1 * ex, o: sg(t, 0, .2) * (1 - ex) });
    r.tx0.style.color = `rgba(244,245,247,${1 - .5 * gone})`; r.c0.style.borderColor = gone > .5 ? '#5A2A30' : '#2A303C';
    const pop = oB(sg(t, 1.85, 2.15), 2.5);
    T(r.c1, { y: 40 * (1 - oE(sg(t, .1, .6))), s: (1 + .04 * pop) * (1 - .1 * ex), o: sg(t, .1, .3) * (1 - ex) });
    r.c1.style.boxShadow = `0 0 ${60 * pop}px rgba(${ACC_RGB},${.35 * pop})`; r.c1.style.borderColor = pop > .5 ? LIME : '#2A303C';
    [[r.st0, 1.15], [r.st1, 1.95]].forEach(([s, a]) => { const p = oE(sg(t, a, a + .22)); s.style.transform = `translateX(-50%) scale(${L(1.6, 1, p)}) rotate(-4deg)`; s.style.opacity = sg(t, a, a + .06); });
  } });

// ── TELA E APP ──
const CART = `<div class="a" style="inset:0;background:#0F1218"></div>
  <div class="a" style="left:0;top:0;width:210px;height:720px;background:#151922;border-right:1px solid #232835"></div>
  ${[0, 1, 2, 3, 4].map(i => `<div class="a" style="left:32px;top:${90 + i * 54}px;width:${110 + (i % 2) * 30}px;height:14px;border-radius:7px;background:${i === 2 ? LIME : '#2A303C'}"></div>`).join('')}
  <div class="a" style="left:250px;top:36px;font:800 36px var(--fd)">Carrinho</div>
  ${[['Camiseta básica · M', 'R$ 89,00', '#3A5BD0'], ['Tênis corrida · 41', 'R$ 149,00', '#E5484D']].map((p, i) => `<div class="a" style="left:250px;top:${100 + i * 110}px;width:980px;height:92px;border-radius:14px;background:#171B24;border:1px solid #232835"><div class="a" style="left:14px;top:14px;width:64px;height:64px;border-radius:10px;background:${p[2]}"></div><div class="a" style="left:96px;top:30px;font:600 24px var(--fb)">${p[0]}</div><div class="a" style="left:820px;top:30px;width:140px;text-align:right;font:700 24px var(--fb)">${p[1]}</div></div>`).join('')}
  <div class="a" style="left:300px;top:385px;font:500 18px var(--fb);color:#9AA1AE">Cupom de desconto</div>
  <div class="a" style="left:300px;top:420px;width:420px;height:64px;border-radius:12px;border:2px solid #343B49;background:#141820;font:500 22px/60px var(--fb);color:#646B79;padding-left:20px">Digite o cupom</div>
  <div class="a" style="left:900px;top:470px;width:280px;text-align:right;font:500 20px var(--fb);color:#9AA1AE">Total <b style="font:800 30px var(--fd);color:#F4F5F7;margin-left:10px">R$ 238,00</b></div>
  <div class="a" style="left:900px;top:560px;width:280px;height:70px;border-radius:14px;background:${LIME};color:${INK};font:800 24px/70px var(--fb);text-align:center">Finalizar compra</div>`;
A.push({ id: 'spotlight', cat: 'Tela e app', pt: 'Destaque com o resto escurecido', en: 'Spotlight',
  faz: 'A tela do app escurece toda, menos um recorte que se fecha em volta do campo de cupom. Uma etiqueta explica o passo. Depois o recorte desliza até o botão de finalizar e a etiqueta troca. No fim, o recorte abre até a tela inteira.',
  quando: 'Tutorial de app ou site, mostrar onde clicar, explicar um painel passo a passo.',
  dica: 'O escuro é uma camada só com um furo (máscara invertida, ou sombra gigante em volta de um retângulo). Anime só o retângulo do furo: posição, largura e altura, com o mesmo canto arredondado. Escurecer 70% já basta: o público ainda vê onde está. O anel que pulsa só começa depois que o furo para.',
  pedido: 'quero Spotlight no campo de cupom e depois no botão Finalizar', dur: 3.9,
  layers: [['Etiquetas dos passos', 'texto', .75, 3.3], ['Anel pulsando', 'detalhe', .7, 3.3], ['Furo (máscara)', 'controle', .1, 3.75], ['Escuro 70%', 'forma', .1, 3.75], ['Tela do app', 'fundo', 0, 3.9]],
  html: `${CART}
  <div class="a" data-r="ho" style="border-radius:16px"></div>
  <div class="a" data-r="rg" style="border:3px solid ${LIME};border-radius:18px"></div>
  <div class="a" style="left:756px;top:426px;height:52px;overflow:hidden"><div data-r="tp1" style="padding:0 18px;border-radius:12px;background:#fff;color:${INK};font:700 22px/52px var(--fb);white-space:nowrap"><b style="color:#5A8F00">1</b> · Cole o cupom aqui</div></div>
  <div class="a" style="left:888px;top:488px;height:52px;overflow:hidden"><div data-r="tp2" style="padding:0 18px;border-radius:12px;background:#fff;color:${INK};font:700 22px/52px var(--fb);white-space:nowrap"><b style="color:#5A8F00">2</b> · Depois finalize</div></div>`,
  draw(t, r) {
    const F = [0, 0, 1280, 720], A1 = [286, 406, 448, 92], A2 = [886, 546, 308, 98];
    let R = t < 1.9 ? lerpR(F, A1, oE(sg(t, .1, .7))) : lerpR(A1, A2, ioC(sg(t, 1.9, 2.45)));
    R = lerpR(R, F, iC(sg(t, 3.4, 3.75)));
    box(r.ho, ...R);
    const dk = .7 * oC(sg(t, .1, .5)) * (1 - sg(t, 3.5, 3.85));
    r.ho.style.boxShadow = `0 0 0 3000px rgba(5,6,9,${dk.toFixed(3)})`;
    const arr = t < 1.9 ? .7 : 2.45, ph = ((t - arr) % .9) / .9, rgOn = (t > .7 && t < 1.9) || (t > 2.45 && t < 3.35);
    box(r.rg, R[0] - 3, R[1] - 3, R[2] + 6, R[3] + 6); r.rg.style.transform = `scale(${1 + .08 * oC(ph)})`; r.rg.style.opacity = rgOn ? 1 - ph : 0;
    rise(r.tp1, t, .75, 1.75, .4); rise(r.tp2, t, 2.5, 3.3, .4);
  } });

const MAG = `<div class="a" style="inset:0;background:#0F1218"></div>
  <div class="a" style="left:240px;top:60px;width:800px;height:600px;border-radius:22px;background:#171B24;border:1px solid #2A303C"></div>
  <div class="a" style="left:290px;top:100px;font:800 38px var(--fd);color:#F4F5F7">Resumo do pedido</div>
  <div class="a" style="left:290px;top:190px;font:500 26px var(--fb);color:#C9CED8">Produto</div><div class="a" style="left:780px;top:190px;width:210px;text-align:right;font:700 26px var(--fb);color:#F4F5F7">R$ 249,00</div>
  <div class="a" style="left:790px;top:228px;width:200px;text-align:right;font:500 12px var(--fb);color:#7A8191">+ R$ 4,90 de taxa</div>
  <div class="a" style="left:290px;top:280px;font:500 26px var(--fb);color:#C9CED8">Entrega</div><div class="a" style="left:780px;top:280px;width:210px;text-align:right;font:700 26px var(--fb);color:${LIME}">Grátis*</div>
  <div class="a" style="left:290px;top:350px;width:700px;height:1px;background:#2A303C"></div>
  <div class="a" style="left:290px;top:380px;font:700 30px var(--fb);color:#F4F5F7">Total</div><div class="a" style="left:700px;top:372px;width:290px;text-align:right;font:900 44px var(--fd);color:#F4F5F7">R$ 253,90</div>
  <div class="a" style="left:290px;top:470px;width:700px;height:68px;border-radius:14px;background:${LIME};color:${INK};font:800 26px/68px var(--fb);text-align:center">Pagar agora</div>
  <div class="a" style="left:290px;top:580px;font:500 13px var(--fb);color:#7A8191">*Frete grátis só para compras acima de R$ 299. Válido até 30/11.</div>`;
A.push({ id: 'lupa', cat: 'Tela e app', pt: 'Lupa ampliando a tela', en: 'Magnifier',
  faz: 'Uma lupa redonda nasce em cima das letras miúdas do rodapé e mostra o texto 2,4 vezes maior. Depois ela desliza até a taxa escondida embaixo do preço e, no fim, encolhe e some.',
  quando: 'Letra miúda, detalhe de print, número pequeno num painel, "repara aqui".',
  dica: 'Dentro da lupa vai uma cópia da tela ampliada, deslocada ao contrário do movimento da lupa (no After Effects: efeito Lupa ou pré-composição com máscara redonda). O aro e o cabo são camadas por cima, presas a um nulo. A lupa nasce com passo além do ponto no lugar do primeiro detalhe e viaja com curva in-out.',
  pedido: 'quero uma Magnifier na letra miúda do frete e depois na taxa', dur: 3.6,
  layers: [['Aro + cabo', 'forma', .2, 3.45], ['Cópia ampliada (2,4×)', 'detalhe', .2, 3.45], ['Lupa (nulo)', 'controle', .2, 3.45], ['Tela', 'fundo', 0, 3.6]],
  html: `${MAG}
  <div class="a" data-r="lw" style="width:250px;height:250px;transform-origin:125px 125px">
    <div class="a" style="left:196px;top:196px;width:30px;height:120px;border-radius:15px;background:linear-gradient(90deg,#3A4150,#232834);transform:rotate(-45deg);transform-origin:15px 0"></div>
    <div class="a" style="width:250px;height:250px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 7px #E8EAEE, 0 0 0 9px #9AA1AE, 0 24px 50px rgba(0,0,0,.6);background:#0F1218"><div data-r="in" class="a" style="width:1280px;height:720px;transform-origin:0 0">${MAG}</div></div>
    <div class="a" style="width:250px;height:250px;border-radius:50%;background:radial-gradient(circle at 30% 25%, rgba(255,255,255,.22), transparent 40%)"></div>
  </div>`,
  draw(t, r) {
    const R = 125, Z = 2.4, S1 = [L(450, 480, oE(sg(t, .2, .8))), 587], S2 = [940, 236], m = ioC(sg(t, 1.7, 2.25));
    const cx = L(S1[0], S2[0], m), cy = L(S1[1], S2[1], m) - 40 * Math.sin(PI * m);
    T(r.lw, { x: cx - R, y: cy - R, s: oB(sg(t, .2, .55), 1.8) * (1 - iC(sg(t, 3.2, 3.45))) });
    r.in.style.transform = `translate(${(R - cx * Z).toFixed(1)}px,${(R - cy * Z).toFixed(1)}px) scale(${Z})`;
  } });

A.push({ id: 'celular', cat: 'Tela e app', pt: 'Celular com rolagem de tela', en: 'Phone mockup scroll',
  faz: 'Um celular sobe girando de leve em 3D. Dentro dele, um dedo (bolinha) arrasta e a tela rola com inércia: começa rápida e vai freando, três vezes, como alguém lendo o feed. Depois o celular desce e sai.',
  quando: 'Mostrar app, site no celular, perfil, feed, avaliações ou um passo a passo no telefone.',
  dica: 'A tela é uma pré-composição longa dentro da máscara do visor; só ela rola. Cada rolagem é um arraste curto do dedo (0,16 s) seguido de inércia que desacelera (ease-out de 0,6 s). O dedo aparece pouco antes, arrasta e some ao soltar. O celular tem giro 3D lento contínuo para não ficar chapado.',
  pedido: 'quero Phone mockup scroll rolando o feed com o dedo', dur: 4.0,
  layers: [['Dedo (toque)', 'detalhe', .88, 3.12], ['Barra de status', 'forma', 0, 4.0], ['Feed (rola)', 'texto', 0, 4.0], ['Visor (máscara)', 'forma', 0, 4.0], ['Celular (nulo 3D)', 'controle', 0, 4.0], ['Fundo', 'fundo', 0, 4.0]],
  html: `<div class="grid"></div>
  <div class="a" style="inset:0;background:radial-gradient(circle at 50% 55%, rgba(${ACC_RGB},.12), transparent 50%)"></div>
  <div class="c" data-r="ph" style="left:640px;top:370px;width:340px;height:680px;border-radius:52px;background:#0A0C10;border:10px solid #262C38;box-shadow:0 40px 80px rgba(0,0,0,.55)">
    <div style="position:absolute;inset:0;border-radius:42px;overflow:hidden;background:#F4F5F7">
      <div data-r="fd" class="a" style="top:64px;width:320px"></div>
      <div class="a" style="width:320px;height:58px;background:#F4F5F7;border-bottom:1px solid #E1E3E8"><div class="a" style="left:24px;top:18px;font:700 16px var(--fb);color:#111">9:41</div><div class="a" style="left:110px;top:12px;width:100px;height:28px;border-radius:14px;background:#0A0C10"></div></div>
    </div>
  </div>
  <div class="a" data-r="tp" style="width:58px;height:58px;border-radius:50%;background:rgba(255,255,255,.5);border:3px solid #fff;box-shadow:0 4px 14px rgba(0,0,0,.35)"></div>`,
  init(r) {
    for (let i = 0; i < 8; i++) {
      const d = document.createElement('div'); d.className = 'a'; d.style.cssText = `left:0;top:${i * 372}px;width:320px;height:360px`;
      const h = (i * 47) % 360;
      d.innerHTML = `<div class="a" style="left:16px;top:14px;width:38px;height:38px;border-radius:50%;background:hsl(${h} 70% 60%)"></div><div class="a" style="left:66px;top:20px;width:${120 + (i % 3) * 20}px;height:12px;border-radius:6px;background:#2A2F3A"></div><div class="a" style="left:66px;top:38px;width:70px;height:9px;border-radius:5px;background:#B8BDC7"></div>
        <div class="a" style="left:0;top:64px;width:320px;height:230px;background:linear-gradient(135deg,hsl(${h} 65% 62%),hsl(${(h + 60) % 360} 70% 45%))"></div>
        <div class="a" style="left:16px;top:306px;width:250px;height:11px;border-radius:6px;background:#2A2F3A"></div><div class="a" style="left:16px;top:326px;width:180px;height:11px;border-radius:6px;background:#B8BDC7"></div>`;
      r.fd.appendChild(d);
    }
  },
  draw(t, r) {
    const ent = oE(sg(t, 0, .8)), ex = iC(sg(t, 3.65, 4.0));
    const y = 720 * (1 - ent) + 760 * ex, ry = L(-28, -10, ent) + 4 * Math.sin(t * 1.3), rx = L(10, 5, ent);
    r.ph.style.transform = `translate(-50%,-50%) perspective(1400px) translateY(${y.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg)`;
    const fl = [[1.0, 320], [1.9, 440], [2.9, 300]];
    r.fd.style.transform = `translateY(${-fl.reduce((s, [a, d]) => s + d * oE(sg(t, a, a + .7)), 0)}px)`;
    let tp = null; fl.forEach(([a]) => { const u = t - a; if (u > -.14 && u < .24) tp = u; });
    if (tp === null) r.tp.style.opacity = 0; else {
      const s = oB(sg(tp, -.14, 0), 2) * (1 - iC(sg(tp, .14, .24)));
      T(r.tp, { x: 650, y: 560 - 180 * ioC(sg(tp, 0, .16)), s, o: s });
    }
  } });

A.push({ id: 'comentario', cat: 'Tela e app', pt: 'Print de comentário entrando', en: 'Comment card',
  faz: 'O vídeo desfoca e um cartão de comentário sobe inclinado, com a sombra chegando um pouco atrasada. Por dentro, avatar, nome, texto e curtidas entram um depois do outro. O coração bate e o número de curtidas rola de 1.199 para 1.200.',
  quando: 'Mostrar depoimento real, responder comentário, prova social, "vocês pediram".',
  dica: 'O cartão é o pai; avatar, nome, as duas linhas e a barra de curtidas são filhos que entram com 70 ms de diferença. A sombra é camada própria, mais desfocada e 50 ms atrasada: dá altura. Inclinar 1,5° e flutuar 3 px tira a cara de "print colado".',
  pedido: 'quero um Comment card entrando com o comentário da cliente', dur: 3.6,
  layers: [['Coração + contador', 'detalhe', 1.4, 3.3], ['Linhas do comentário', 'texto', .44, 3.3], ['Nome', 'texto', .37, 3.3], ['Avatar', 'forma', .3, 3.3], ['Cartão', 'forma', .1, 3.45], ['Sombra', 'detalhe', .15, 3.45], ['Vídeo (desfocado)', 'fundo', 0, 3.6]],
  html: `<div class="scene" data-r="sc"></div><div class="a" style="inset:0;background:rgba(0,0,0,.25)"></div>
  <div class="c" data-r="sh" style="left:640px;top:380px;width:620px;height:230px;border-radius:26px;background:#000"></div>
  <div class="c" data-r="cd" style="left:640px;top:360px;width:640px;height:240px;border-radius:26px;background:#fff;color:#111">
    <div class="a" data-r="av" style="left:30px;top:30px;width:66px;height:66px;border-radius:50%;background:linear-gradient(135deg,#FFB86B,#E5484D);transform-origin:50% 50%"></div>
    <div class="a ln" style="left:114px;top:32px"><span data-r="nm" style="font:700 24px/1.3 var(--fb)">@mariana.ribeiro <span style="font-weight:500;color:#8A8F98">· 2 h</span></span></div>
    <div class="a ln" style="left:114px;top:72px"><span data-r="l1" style="font:500 31px/1.3 var(--fb)">Comprei depois desse vídeo</span></div>
    <div class="a ln" style="left:114px;top:112px"><span data-r="l2" style="font:500 31px/1.3 var(--fb)">e não me arrependo! 😍</span></div>
    <div class="a" data-r="lk" style="left:114px;top:176px;font:600 22px/30px var(--fb);color:#555;display:flex;gap:10px;align-items:center"><span data-r="ht" style="display:inline-block;color:#C3C6CC;font-size:30px">♥</span><span style="display:inline-block;height:30px;overflow:hidden"><span data-r="ct" style="display:block">1.199<br>1.200</span></span><span style="margin-left:26px;color:#8A8F98">Responder</span></div>
  </div>`,
  draw(t, r) {
    const ex = iC(sg(t, 3.15, 3.45)), en = oE(sg(t, .1, .6)), fl = 3 * Math.sin(t * 2.2);
    T(r.sc, { b: 8 * oC(sg(t, .05, .6)), s: 1.06 });
    T(r.cd, { y: 80 * (1 - en) + fl + 520 * ex, s: L(.9, 1, en), r: L(-4, -1.5, en) - 6 * ex, o: sg(t, .1, .2) });
    const e2 = oE(sg(t, .15, .65));
    T(r.sh, { y: 90 * (1 - e2) + fl * 1.4 + 520 * ex, s: L(.9, 1, e2), r: L(-4, -1.5, e2) - 6 * ex, b: 26, o: .5 * sg(t, .15, .3) });
    T(r.av, { s: oB(sg(t, .3, .6), 2.2) });
    rise(r.nm, t, .37); rise(r.l1, t, .44); rise(r.l2, t, .51);
    T(r.lk, { y: 16 * (1 - oE(sg(t, .58, .95))), o: sg(t, .58, .75) });
    const hb = sg(t, 1.4, 1.75); r.ht.style.transform = `scale(${1 + .6 * Math.sin(PI * hb) * (1 - hb * .4)})`; r.ht.style.color = t > 1.45 ? '#E5484D' : '#C3C6CC';
    T(r.ct, { y: -30 * oB(sg(t, 1.45, 1.75), 1.6) });
  } });

const QUERY = 'como tirar mancha de café';
A.push({ id: 'busca', cat: 'Tela e app', pt: 'Barra de busca digitando', en: 'Search bar typing',
  faz: 'Uma bolinha com a lupa estoura e se abre na barra de busca. O texto é digitado com ritmo humano, as sugestões descem de dentro da barra quando a pessoa já escreveu um pedaço, a primeira fica marcada e a barra afunda no "enter".',
  quando: 'Abrir vídeo com a dúvida do público, "todo mundo pesquisa isso", mostrar uma busca no site.',
  dica: 'Digitação boa não tem ritmo fixo: sorteie 45–105 ms por letra. O cursor só pisca quando a pessoa para de digitar. A lista de sugestões é uma máscara que cresce para baixo; os itens entram com 60 ms de diferença. O "enter" é a barra encolhendo 3% por 0,1 s.',
  pedido: 'quero Search bar typing digitando "como tirar mancha de café"', dur: 4.0,
  layers: [['Cursor', 'controle', .8, 3.6], ['Sugestões', 'texto', 1.75, 3.8], ['Lista (máscara)', 'forma', 1.75, 3.8], ['Texto digitado', 'texto', .9, 4.0], ['Barra', 'forma', 0, 4.0], ['Fundo', 'fundo', 0, 4.0]],
  html: `<div class="grid"></div>
  <div class="c" style="left:640px;top:170px;font:800 46px var(--fd);letter-spacing:-.01em;color:#F4F5F7">busca<span style="color:${LIME}">.</span></div>
  <div class="a" data-r="dd" style="left:262px;top:300px;width:756px;padding:56px 0 14px;border-radius:0 0 22px 22px;background:#1A1E27;border:1px solid #343B49;border-top:0">${['como tirar mancha de café', 'como tirar mancha de café da roupa branca', 'como tirar mancha de café do sofá', 'como tirar mancha de café do tapete'].map(s => `<div style="height:56px;display:flex;align-items:center;gap:18px;padding:0 28px;font:500 25px var(--fb);color:#C9CED8"><svg width="20" height="20" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7" fill="none" stroke="#7A8191" stroke-width="2.5"/><path d="M15 15l6 6" stroke="#7A8191" stroke-width="2.5" stroke-linecap="round"/></svg><span>como tirar mancha de café<b style="color:#F4F5F7">${s.slice(25)}</b></span></div>`).join('')}</div>
  <div class="a" data-r="pl" style="left:260px;top:262px;height:78px;border-radius:39px;background:#1C2029;border:1px solid #343B49;overflow:hidden;transform-origin:39px 39px">
    <svg class="a" style="left:22px;top:22px" width="34" height="34" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7" fill="none" stroke="${LIME}" stroke-width="2.6"/><path d="M15 15l6 6" stroke="${LIME}" stroke-width="2.6" stroke-linecap="round"/></svg>
    <div class="a" style="left:76px;top:0;font:500 30px/78px var(--fb);white-space:nowrap"><span data-r="tx"></span><i data-r="cr" style="display:inline-block;width:3px;height:36px;background:${LIME};vertical-align:-6px;margin-left:2px"></i></div>
  </div>`,
  init(r) { let a = 1.0; r._ct = [...QUERY].map((c, i) => (a += .045 + hs(i, 5) * .06)); r._it = [...r.dd.children]; },
  draw(t, r) {
    const w = L(78, 760, oE(sg(t, .3, .8))), ps = 1 - .03 * Math.sin(PI * sg(t, 3.25, 3.37));
    box(r.pl, 260, 262, w, 78); T(r.pl, { s: oB(sg(t, 0, .3), 2.2) * ps });
    const n = r._ct.filter(a => t >= a).length; r.tx.textContent = QUERY.slice(0, n);
    const typing = n > 0 && n < QUERY.length && t - r._ct[n - 1] < .12;
    r.cr.style.opacity = t < .8 ? 0 : (typing || Math.floor(t * 2.6) % 2 === 0 ? 1 : 0);
    const o0 = r._ct[11] + .05, ex = iC(sg(t, 3.55, 3.8));
    r.dd.style.clipPath = `inset(0 0 ${(100 - 100 * oE(sg(t, o0, o0 + .4)) * (1 - ex)).toFixed(1)}% 0)`;
    const done = r._ct[r._ct.length - 1];
    r._it.forEach((it, i) => { const a = o0 + .1 + i * .06; T(it, { y: 14 * (1 - oE(sg(t, a, a + .3))), o: sg(t, a, a + .15) }); it.style.background = i === 0 && t > done + .15 ? `rgba(${ACC_RGB},.12)` : 'transparent'; });
  } });

// ── DADOS ──
const BARS = [['2022', 38], ['2023', 46], ['2024', 52], ['2025', 61], ['2026', 99]];
A.push({ id: 'grafico-barras', cat: 'Dados', pt: 'Gráfico de barras crescendo', en: 'Bar chart grow',
  faz: 'As linhas de grade aparecem, o eixo se estica e as barras crescem da base, uma depois da outra, com o número contando junto no topo de cada uma. A última, em verde, é a que importa: quando ela para, um selo "+62%" estoura ao lado.',
  quando: 'Crescimento, vendas por ano, comparação de preços, qualquer número que precisa de prova visual.',
  dica: 'O número de cada barra é ligado à altura dela (a mesma curva), então ele sobe junto e para junto. Só uma barra tem cor; as outras ficam cinza. A âncora de cada barra é a base. Saída: as barras descem na ordem inversa, mais rápido.',
  pedido: 'quero um Bar chart grow de 2022 a 2026 com a última barra em verde', dur: 3.4,
  layers: [['Selo +62%', 'detalhe', 1.5, 3.0], ['Números', 'texto', .45, 3.3], ['Barras', 'forma', .45, 3.35], ['Eixo', 'forma', .1, 3.4], ['Grade', 'fundo', 0, 3.4]],
  html: `<div class="grid"></div>
  <div class="a" style="left:200px;top:60px;font:800 34px var(--fd)">Vendas por ano <span style="font:500 20px var(--fb);color:#9AA1AE">mil unidades</span></div>
  ${[0, 1, 2].map(i => `<div class="a" data-r="g${i}" style="left:200px;top:${200 + i * 127}px;width:880px;height:1px;background:#2A303C;transform-origin:0 50%"></div>`).join('')}
  <div class="a" data-r="ax" style="left:200px;top:580px;width:880px;height:3px;background:#4A5163;transform-origin:0 50%"></div>
  ${BARS.map((b, i) => `<div class="a" data-r="b${i}" style="left:${245 + i * 170}px;top:200px;width:110px;height:380px;border-radius:10px 10px 0 0;background:${i === 4 ? LIME : '#3A4150'};transform-origin:50% 100%"></div>
    <div class="a" data-r="v${i}" style="left:${245 + i * 170}px;width:110px;text-align:center;font:800 30px var(--fd);font-variant-numeric:tabular-nums;color:${i === 4 ? LIME : '#F4F5F7'}"></div>
    <div class="a" style="left:${245 + i * 170}px;top:596px;width:110px;text-align:center;font:500 20px var(--fm);color:#9AA1AE">${b[0]}</div>`).join('')}
  <div class="c" data-r="tag" style="left:1120px;top:180px;padding:10px 16px;border-radius:12px;background:${LIME};color:${INK};font:900 30px var(--fd);white-space:nowrap">▲ +62%</div>`,
  draw(t, r) {
    [0, 1, 2].forEach(i => r['g' + i].style.transform = `scaleX(${oE(sg(t, i * .07, .5 + i * .07)) * (1 - iC(sg(t, 3.1, 3.4)))})`);
    r.ax.style.transform = `scaleX(${oE(sg(t, .1, .55)) * (1 - iC(sg(t, 3.1, 3.4)))})`;
    BARS.forEach(([, v], i) => {
      const a = .45 + i * .08, ex = iC(sg(t, 2.95 + (4 - i) * .06, 3.2 + (4 - i) * .06)), p = oE(sg(t, a, a + .75)) * (1 - ex), h = 380 * v / 100 * p;
      r['b' + i].style.transform = `scaleY(${Math.max(.0001, v / 100 * p)})`;
      const lv = r['v' + i]; lv.style.top = (580 - h - 44) + 'px'; lv.textContent = fmt(v * p); lv.style.opacity = sg(t, a, a + .1) * (1 - ex);
    });
    T(r.tag, { s: oB(sg(t, 1.5, 1.8), 2.4) * (1 - iC(sg(t, 2.85, 3.0))) });
  } });

const LN = [14, 18, 16, 24, 22, 31, 38, 48].map((v, i) => [200 + i * 880 / 7, 600 - v / 60 * 400]);
A.push({ id: 'linha', cat: 'Dados', pt: 'Linha que se desenha', en: 'Line chart draw',
  faz: 'A grade entra, a linha do gráfico se desenha da esquerda para a direita e o degradê de baixo acompanha. Um ponto segue a ponta da linha mostrando o valor daquele momento. Quando chega ao fim, o ponto pulsa num anel.',
  quando: 'Evolução no tempo: faturamento, seguidores, preço, peso, qualquer "olha como subiu".',
  dica: 'Linha (Trim paths), área e ponto são camadas separadas presas ao mesmo progresso: a área é revelada por uma máscara que anda até o x do ponto, e o ponto lê a posição da ponta da linha. O valor do rótulo vem da altura do ponto, então nunca mente. Curva in-out de 1,4 s.',
  pedido: 'quero um Line chart draw do faturamento com ponto no fim', dur: 3.4,
  layers: [['Rótulo do valor', 'texto', .5, 3.2], ['Ponto + anel', 'detalhe', .5, 3.25], ['Linha', 'forma', .5, 3.3], ['Área (máscara)', 'forma', .5, 3.3], ['Grade', 'fundo', 0, 3.4]],
  html: `<div class="grid"></div>
  <div class="a" style="left:200px;top:56px;font:800 34px var(--fd)">Faturamento <span style="font:500 20px var(--fb);color:#9AA1AE">R$ mil por mês</span></div>
  <svg class="a" width="1280" height="720"><defs><linearGradient id="la48" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${LIME}" stop-opacity=".35"/><stop offset="1" stop-color="${LIME}" stop-opacity="0"/></linearGradient><clipPath id="lc48"><rect data-r="cr" x="200" y="100" width="0" height="520"/></clipPath></defs>
    <g data-r="gr" stroke="#2A303C" stroke-width="1">${[200, 333, 466, 600].map(y => `<line x1="200" x2="1080" y1="${y}" y2="${y}" pathLength="1" stroke-dasharray="1 1"/>`).join('')}</g>
    <path data-r="ar" fill="url(#la48)" clip-path="url(#lc48)"/>
    <path data-r="ln" fill="none" stroke="${LIME}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1"/>
    <circle data-r="rg" r="10" fill="none" stroke="${LIME}"/><circle data-r="dt" r="11" fill="${INK}" stroke="${LIME}" stroke-width="5"/>
  </svg>
  <div class="a" data-r="vl" style="padding:8px 14px;border-radius:10px;background:#F4F5F7;color:${INK};font:800 24px var(--fd);white-space:nowrap;font-variant-numeric:tabular-nums"></div>`,
  init(r) { const d = hand(LN); r.ln.setAttribute('d', d); r.ar.setAttribute('d', d + ' L1080 600 L200 600 Z'); r._len = r.ln.getTotalLength(); r._g = [...r.gr.children]; },
  draw(t, r) {
    r._g.forEach((g, i) => ink(g, oE(sg(t, i * .07, .5 + i * .07)), iC(sg(t, 3.1, 3.4))));
    const p = ioC(sg(t, .5, 1.9)), ex = iC(sg(t, 2.95, 3.3));
    ink(r.ln, p, ex);
    const q = r.ln.getPointAtLength(Math.max(.01, p) * r._len);
    r.cr.setAttribute('width', Math.max(0, q.x - 200)); r.ar.style.opacity = 1 - ex;
    const ds = sg(t, .5, .62) * (1 - ex); r.dt.setAttribute('cx', q.x); r.dt.setAttribute('cy', q.y); r.dt.style.transform = `scale(${ds})`; r.dt.style.transformBox = 'fill-box'; r.dt.style.transformOrigin = 'center';
    const rp = sg(t, 1.9, 2.5); r.rg.setAttribute('cx', q.x); r.rg.setAttribute('cy', q.y); r.rg.setAttribute('r', 11 + 30 * oC(rp)); r.rg.setAttribute('stroke-width', 5 * (1 - rp)); r.rg.style.opacity = t > 1.9 && rp < 1 ? 1 : 0;
    r.vl.textContent = `R$ ${fmt((600 - q.y) / 400 * 60)} mil`;
    T(r.vl, { x: Math.min(q.x + 22, 1100), y: q.y - 62, o: ds });
  } });

A.push({ id: 'rosca', cat: 'Dados', pt: 'Rosca de porcentagem', en: 'Donut percent',
  faz: 'O trilho da rosca se desenha em volta, o arco verde enche até 78% enquanto o número no meio conta de 0 a 78, e quando ele para um anel de luz pisca na ponta e a frase sobe embaixo.',
  quando: 'Uma porcentagem sozinha: satisfação, aprovação, quanto economiza, quanto falta.',
  dica: 'O número e o arco usam a MESMA curva de 1,2 s (ease-out exponencial): é isso que parece "ligado". A ponta do arco é redonda (round cap). O trilho cinza é camada de baixo e entra antes. A frase só vem quando o número para, nunca durante.',
  pedido: 'quero um Donut percent de 78% com "dos clientes voltam"', dur: 3.3,
  layers: [['Frase', 'texto', 1.65, 3.1], ['Número', 'texto', .4, 3.15], ['Brilho na ponta', 'detalhe', 1.6, 2.1], ['Arco 78%', 'forma', .4, 3.2], ['Trilho', 'forma', 0, 3.3], ['Fundo', 'fundo', 0, 3.3]],
  html: `<div class="grid"></div>
  <svg class="a" width="1280" height="720">
    <circle data-r="tr" cx="640" cy="320" r="170" fill="none" stroke="#232834" stroke-width="36" pathLength="1" stroke-dasharray="1 1" transform="rotate(-90 640 320)"/>
    <circle data-r="ar" cx="640" cy="320" r="170" fill="none" stroke="${LIME}" stroke-width="36" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" transform="rotate(-90 640 320)"/>
    <circle data-r="gl" r="18" fill="none" stroke="${LIME}"/>
  </svg>
  <div class="c" data-r="nb" style="left:640px;top:320px;font:900 108px/1 var(--fd);font-variant-numeric:tabular-nums;letter-spacing:-.03em">0%</div>
  <div class="a ln" style="left:0;top:540px;width:1280px;text-align:center"><span data-r="fr" style="font:600 34px/1.3 var(--fb);color:#C9CED8">dos clientes <b style="color:#F4F5F7">voltam para comprar</b></span></div>`,
  draw(t, r) {
    const ex = iC(sg(t, 2.85, 3.2)), p = oE(sg(t, .4, 1.6)) * (1 - ex);
    ink(r.tr, oC(sg(t, 0, .5)), iC(sg(t, 3.0, 3.3)));
    r.ar.style.strokeDashoffset = 1 - .78 * p; r.ar.style.opacity = p > .003 ? 1 : 0;
    r.nb.textContent = Math.round(78 * p) + '%'; T(r.nb, { s: L(.8, 1, oE(sg(t, .3, .7))) * (1 - .2 * ex), o: sg(t, .3, .5) * (1 - ex) });
    const a = -PI / 2 + 2 * PI * .78, gp = sg(t, 1.6, 2.1);
    r.gl.setAttribute('cx', 640 + Math.cos(a) * 170); r.gl.setAttribute('cy', 320 + Math.sin(a) * 170); r.gl.setAttribute('r', 18 + 34 * oC(gp)); r.gl.setAttribute('stroke-width', 8 * (1 - gp)); r.gl.style.opacity = t > 1.6 && gp < 1 ? 1 : 0;
    rise(r.fr, t, 1.65, 2.85);
  } });

A.push({ id: 'vs', cat: 'Dados', pt: 'Comparação lado a lado (VS)', en: 'VS split screen',
  faz: 'As duas metades entram dos lados e se encontram numa divisa inclinada. O selo "VS" bate no meio, a tela treme e a linha verde da divisa se desenha. Os dados de cada lado entram linha por linha, com o vencedor de cada item em verde.',
  quando: 'Produto contra produto, antes e depois, opção barata contra cara, "qual vale mais a pena".',
  dica: 'Cada metade é um vídeo com máscara em forma de trapézio; a divisa inclinada dá mais energia que um corte reto. O VS ACELERA até a tela (é uma batida) e o tremor fica no nulo da câmera. Os dados entram em pares: esquerda e, 40 ms depois, a direita, 80 ms entre as linhas.',
  pedido: 'quero VS split screen comparando a Marca A com a Marca B', dur: 3.4,
  layers: [['Selo VS', 'forma', .3, 3.0], ['Linha da divisa', 'detalhe', .45, 3.1], ['Dados (linhas)', 'texto', .8, 3.15], ['Metade direita', 'fundo', 0, 3.35], ['Metade esquerda', 'fundo', 0, 3.35], ['Câmera (nulo que treme)', 'controle', 0, 3.4]],
  html: `<div class="a" data-r="cam" style="width:1280px;height:720px">
    <div class="a" data-r="pl" style="width:1280px;height:720px;clip-path:polygon(0 0,55% 0,45% 100%,0 100%);background:radial-gradient(ellipse 50% 60% at 25% 35%, rgba(90,130,200,.6), transparent 70%),linear-gradient(160deg,#1E2A44,#0E121B)">
      <div class="a" style="left:90px;top:110px;font:900 64px var(--fd)">Marca A</div>
      ${[['Preço', 'R$ 120', 0], ['Bateria', '18 h', 0], ['Peso', '210 g', 0]].map((d, i) => `<div class="a ln" style="left:90px;top:${250 + i * 92}px"><span data-r="a${i}" style="font:500 34px/1.3 var(--fb);color:#C9CED8">${d[0]} <b style="font-weight:800;color:#F4F5F7">${d[1]}</b></span></div>`).join('')}
    </div>
    <div class="a" data-r="pr" style="width:1280px;height:720px;clip-path:polygon(55% 0,100% 0,100% 100%,45% 100%);background:radial-gradient(ellipse 50% 60% at 75% 35%, rgba(214,150,96,.6), transparent 70%),linear-gradient(200deg,#3A2A20,#15110E)">
      <div class="a" style="left:800px;top:110px;font:900 64px var(--fd)">Marca B</div>
      ${[['Preço', 'R$ 89'], ['Bateria', '24 h'], ['Peso', '180 g']].map((d, i) => `<div class="a ln" style="left:800px;top:${250 + i * 92}px"><span data-r="b${i}" style="font:500 34px/1.3 var(--fb);color:#C9CED8">${d[0]} <b style="font-weight:800;color:${LIME}">${d[1]} ✓</b></span></div>`).join('')}
    </div>
    <svg class="a" width="1280" height="720"><path data-r="dv" d="M704 0 L576 720" stroke="${LIME}" stroke-width="8" pathLength="1" stroke-dasharray="1 1"/></svg>
    <div class="c" data-r="vs" style="left:640px;top:360px;width:150px;height:150px;border-radius:50%;background:${INK};border:7px solid ${LIME};font:900 62px/136px var(--fd);text-align:center;letter-spacing:-.02em">VS</div>
  </div>`,
  draw(t, r) {
    const en = oE(sg(t, 0, .5)), ex = iC(sg(t, 3.05, 3.35));
    T(r.pl, { x: -720 * (1 - en) - 720 * ex }); T(r.pr, { x: 720 * (1 - en) + 720 * ex });
    const hit = .52, u = t - hit, sh = 16 * kick(u, 60, 12);
    T(r.cam, { x: sh, y: sh * .5 });
    const p = iC(sg(t, .3, hit)), v = u > 0 ? u : 0, sq = u > 0 ? .1 * Math.exp(-v * 14) * Math.cos(v * 40) : 0;
    T(r.vs, { s: L(3, 1, p) * (1 + sq) * (1 - iC(sg(t, 2.8, 3.0))), o: sg(t, .3, .36), r: L(-30, 0, p) });
    ink(r.dv, oC(sg(t, .45, .75)), iC(sg(t, 2.9, 3.1)));
    [0, 1, 2].forEach(i => { rise(r['a' + i], t, .8 + i * .08, 2.9); rise(r['b' + i], t, .84 + i * .08, 2.9); });
  } });

const MS = [['2019', 'Primeira loja'], ['2021', 'Loja online'], ['2023', '100 mil clientes'], ['2026', 'Nova fábrica']];
A.push({ id: 'linha-tempo', cat: 'Dados', pt: 'Linha do tempo com marcos', en: 'Timeline milestones',
  faz: 'Uma linha verde corre da esquerda para a direita com um brilho na ponta. Cada vez que a ponta passa por um marco, a bolinha estoura, o ano sobe de cima e a descrição desce por baixo.',
  quando: 'História da empresa, evolução de um projeto, antes e depois em etapas, cronograma.',
  dica: 'Quem dispara cada marco é a ponta da linha (causa e efeito): calcule o quadro em que ela cruza o x do marco e comece ali a bolinha, depois o ano (+60 ms) e a descrição (+140 ms). A linha tem curva in-out, então os marcos do meio passam mais rápido: é proposital, dá ritmo.',
  pedido: 'quero Timeline milestones com 2019, 2021, 2023 e 2026', dur: 3.9,
  layers: [['Descrições', 'texto', .5, 3.7], ['Anos', 'texto', .45, 3.7], ['Bolinhas', 'forma', .4, 3.75], ['Brilho da ponta', 'detalhe', .3, 2.5], ['Linha verde', 'forma', .3, 3.8], ['Trilho', 'fundo', 0, 3.9]],
  html: `<div class="grid"></div>
  <div class="a" data-r="tk" style="left:120px;top:399px;width:1040px;height:2px;background:#2A303C;transform-origin:0 50%"></div>
  <div class="a" data-r="ln" style="left:120px;top:396px;width:1040px;height:8px;border-radius:4px;background:${LIME}"></div>
  <div class="c" data-r="gw" style="left:0;top:400px;width:60px;height:60px;border-radius:50%;background:radial-gradient(circle, rgba(${ACC_RGB},.9), rgba(${ACC_RGB},0) 65%)"></div>
  ${MS.map((m, i) => `<div class="c" data-r="d${i}" style="left:${200 + i * 290}px;top:400px;width:34px;height:34px;border-radius:50%;background:${INK};border:6px solid ${LIME}"></div>
    <div class="a ln" style="left:${200 + i * 290 - 120}px;top:300px;width:240px;text-align:center"><span data-r="y${i}" style="font:900 52px/1.2 var(--fd)">${m[0]}</span></div>
    <div class="a ln" style="left:${200 + i * 290 - 130}px;top:446px;width:260px;text-align:center"><span data-r="t${i}" style="font:500 26px/1.3 var(--fb);color:#C9CED8">${m[1]}</span></div>`).join('')}`,
  init(r) { r._tt = MS.map((_, i) => { const x = 200 + i * 290; for (let tt = .3; tt <= 2.4; tt += .002) if (120 + 1040 * ioC(sg(tt, .3, 2.4)) >= x) return tt; return 2.4; }); },
  draw(t, r) {
    const p = ioC(sg(t, .3, 2.4)), ex = iC(sg(t, 3.45, 3.8));
    r.tk.style.transform = `scaleX(${oE(sg(t, 0, .4))})`;
    r.ln.style.clipPath = `inset(0 ${(100 - 100 * p).toFixed(2)}% 0 ${(100 * ex).toFixed(2)}%)`;
    T(r.gw, { x: 120 + 1040 * p, o: sg(t, .3, .4) * (1 - sg(t, 2.35, 2.6)) });
    r._tt.forEach((a, i) => {
      const o = 3.3 + (3 - i) * .05;
      T(r['d' + i], { s: oB(sg(t, a, a + .3), 2.6) * (1 - iC(sg(t, o + .1, o + .3))) });
      r['y' + i].style.transform = `translateY(${(110 * (1 - oE(sg(t, a + .06, a + .5))) + 110 * iC(sg(t, o, o + .2))).toFixed(1)}%)`;
      r['t' + i].style.transform = `translateY(${(-110 * (1 - oE(sg(t, a + .14, a + .58))) - 110 * iC(sg(t, o, o + .2))).toFixed(1)}%)`;
    });
  } });

// ── IMAGEM E B-ROLL ──
A.push({ id: 'polaroid', cat: 'Imagem e B-roll', pt: 'Foto entrando como polaroid', en: 'Polaroid drop',
  faz: 'Duas polaroides caem na mesa vindas de perto da câmera, girando e assentando com a sombra chegando logo atrás. A foto de cima "revela" como polaroid de verdade: começa quase branca e ganha cor aos poucos. Na saída, são varridas para o lado.',
  quando: 'Mostrar foto antiga, bastidor, cliente, viagem, "como era antes", memória.',
  dica: 'Cada polaroide é moldura + foto + legenda; a revelação é um efeito na foto (brilho 240% → 100%, saturação 0 → 100%) em 1,4 s, depois do pouso. A queda desacelera e gira 20°. A segunda polaroide pousa 350 ms depois e por cima: a de baixo nunca se mexe quando a outra cai.',
  pedido: 'quero Polaroid drop com duas fotos caindo e revelando', dur: 3.4,
  layers: [['Polaroide 1 (cima)', 'forma', .5, 3.3], ['Sombra 1', 'detalhe', .54, 3.3], ['Polaroide 2', 'forma', .15, 3.35], ['Sombra 2', 'detalhe', .19, 3.35], ['Mesa', 'fundo', 0, 3.4]],
  html: `<div class="a" style="inset:0;background:radial-gradient(circle at 50% 40%, #3A3128, #1A1612)"></div>
  ${[[760, 330, 7, 'primeiro cliente!', 'radial-gradient(circle at 35% 40%, #FFD27A, transparent 50%),linear-gradient(160deg,#5B8DEF,#2B3E7A)'], [540, 360, -5, 'loja nova · 2026', 'radial-gradient(circle at 60% 35%, #FFE3A3, transparent 45%),linear-gradient(200deg,#E58E4D,#6B2E3A)']].map((p, i) => `
    <div class="c" data-r="d${i}" style="left:${p[0]}px;top:${p[1]}px;width:360px;height:430px;background:#000;border-radius:4px"></div>
    <div class="c" data-r="p${i}" style="left:${p[0]}px;top:${p[1]}px;width:360px;height:430px;background:#FAFAF6;border-radius:4px;padding:20px">
      <div data-r="f${i}" style="width:320px;height:320px;background:${p[4]}"></div>
      <div style="font:700 42px/80px Caveat, cursive;color:#2A2A2A;text-align:center">${p[3]}</div></div>`).join('')}`,
  draw(t, r) {
    [[.15, 7, 2], [.5, -5, 1]].forEach(([ts, r0, ord], i) => {
      const u = t - ts, p = oC(sg(u, 0, .5)), ex = iC(sg(t, 2.95 + (i ? 0 : .08), 3.3 + (i ? 0 : .08)));
      const rot = L(r0 - 20, r0, p) - 10 * ex;
      T(r['p' + i], { x: -1100 * ex, y: L(-90, 0, p), s: L(1.4, 1, p), r: rot, o: sg(u, 0, .06) });
      const q = oC(sg(u, .04, .54));
      T(r['d' + i], { x: L(40, 10, q) - 1100 * ex, y: L(70, 16, q), s: L(1.5, 1, q), r: rot, b: L(34, 12, q), o: .55 * sg(u, 0, .08) });
      const dv = ioC(sg(u, .45, 1.85));
      r['f' + i].style.filter = `brightness(${L(2.4, 1, dv).toFixed(2)}) saturate(${dv.toFixed(2)}) contrast(${L(.5, 1, dv).toFixed(2)})`;
    });
  } });

A.push({ id: 'pip', cat: 'Imagem e B-roll', pt: 'Picture-in-picture', en: 'Picture-in-picture',
  faz: 'A câmera 2 começa ocupando a tela toda e encolhe para o canto, revelando o vídeo principal atrás. A borda branca e a sombra aparecem enquanto ela diminui, e a etiqueta com o nome sai de trás dela. Depois ela sobe para o canto de cima, liberando espaço para a legenda.',
  quando: 'Reação a vídeo, entrevista com duas câmeras, tutorial com o rosto no canto, comentário sobre um print.',
  dica: 'É a mesma camada encolhendo (escala + posição + canto arredondado), não um corte: o público entende de onde veio o quadrinho. A etiqueta é filha do quadrinho e sai de trás dele por máscara. Deixe 40 px de margem das bordas, e fuja do canto de baixo quando entrar legenda.',
  pedido: 'quero Picture-in-picture encolhendo a câmera 2 para o canto', dur: 3.7,
  layers: [['Etiqueta do nome', 'texto', 1.2, 3.3], ['Câmera 2 (quadrinho)', 'forma', 0, 3.6], ['Borda + sombra', 'detalhe', .5, 3.6], ['Vídeo principal', 'fundo', 0, 3.7]],
  html: `<div class="scene"></div>
  <div class="a" data-r="tg" style="height:40px;overflow:hidden"><div data-r="tgi" style="padding:0 14px;border-radius:8px 8px 0 0;background:${LIME};color:${INK};font:700 18px/40px var(--fb);white-space:nowrap">Dra. Paula · dermatologista</div></div>
  <div class="a" data-r="pp" style="overflow:hidden">
    <div data-r="pi" class="a" style="width:1280px;height:720px;transform-origin:0 0;background:radial-gradient(ellipse 40% 50% at 50% 45%, rgba(120,200,190,.55), transparent 70%),linear-gradient(180deg,#1B3A40,#0C1A1D)">
      <svg class="a" width="1280" height="720"><path d="M440 720 C460 580 540 530 640 530 C740 530 820 580 840 720Z" fill="#E7E2DA"/><ellipse cx="640" cy="360" rx="104" ry="128" fill="#C99A78"/><path d="M530 360 C520 210 760 200 752 360 C760 250 520 250 530 360Z" fill="#3A2418"/></svg>
      <div class="a" style="left:40px;top:34px;font:600 26px var(--fm);color:rgba(255,255,255,.6);letter-spacing:.1em">CÂMERA 2</div>
    </div>
  </div>`,
  draw(t, r) {
    const F = [0, 0, 1280, 720, 0], C1 = [880, 476, 360, 203, 18], C2 = [880, 40, 360, 203, 18];
    let R = lerpR(F, C1, ioC(sg(t, .5, 1.15)));
    R = lerpR(R, C2, ioC(sg(t, 2.3, 2.8)));
    const ex = iC(sg(t, 3.25, 3.6)); R[0] += 460 * ex;
    box(r.pp, R[0], R[1], R[2], R[3]); r.pp.style.borderRadius = R[4] + 'px';
    const b = sg(t, .5, 1.0); r.pp.style.boxShadow = `0 0 0 ${4 * b}px rgba(255,255,255,${b}), 0 20px 50px rgba(0,0,0,${.5 * b})`;
    r.pi.style.transform = `scale(${R[2] / 1280})`;
    r.tg.style.left = (R[0] + 4) + 'px'; r.tg.style.top = (R[1] - 40) + 'px';
    r.tgi.style.transform = `translateY(${(100 * (1 - oE(sg(t, 1.2, 1.6))) + 100 * iC(sg(t, 3.05, 3.25))).toFixed(1)}%)`;
  } });

const TILES = [[40, 40, 560, 640, 'b', 'radial-gradient(circle at 40% 30%, #FFD27A, transparent 45%),linear-gradient(160deg,#E58E4D,#6B2E3A)'], [620, 40, 300, 310, 'l', 'linear-gradient(135deg,#5B8DEF,#1E2A55)'], [940, 40, 300, 310, 't', 'radial-gradient(circle at 60% 60%, #B7F34A, transparent 50%),linear-gradient(200deg,#2E5E3A,#12241A)'], [620, 370, 300, 310, 'r', 'linear-gradient(200deg,#C86BD9,#3B1E55)'], [940, 370, 300, 310, 'b', 'radial-gradient(circle at 30% 70%, #FFE3A3, transparent 45%),linear-gradient(160deg,#3AA0A8,#123438)']];
A.push({ id: 'colagem', cat: 'Imagem e B-roll', pt: 'Colagem de fotos se montando', en: 'Photo collage build',
  faz: 'Cinco fotos se montam num mosaico, cada uma abrindo por um lado diferente, e por dentro da janela a foto ainda desliza e assenta (zoom de 130% para 100%). O mosaico inteiro chega devagar para perto, e uma etiqueta sobe na foto grande.',
  quando: 'Abertura de resumo, "nossos clientes", bastidores, viagem, antes de um depoimento.',
  dica: 'Duas animações por foto: a janela (máscara) abre em 0,55 s e a imagem dentro dela desacelera mais devagar (0,9 s). Essa diferença é o "parallax" que faz parecer caro. 90 ms entre as fotos, cada uma abrindo de um lado. Um nulo no grupo dá o zoom lento de 4%.',
  pedido: 'quero Photo collage build com 5 fotos e a etiqueta "nossos clientes"', dur: 3.4,
  layers: [['Etiqueta', 'texto', .9, 3.0], ['Fotos (dentro da janela)', 'forma', 0, 3.3], ['Janelas (máscaras)', 'forma', 0, 3.3], ['Mosaico (nulo do zoom)', 'controle', 0, 3.4], ['Fundo', 'fundo', 0, 3.4]],
  html: `<div class="a" style="inset:0;background:#0B0D12"></div>
  <div class="a" data-r="cg" style="width:1280px;height:720px;transform-origin:640px 360px">
    ${TILES.map((p, i) => `<div class="a" data-r="w${i}" style="left:${p[0]}px;top:${p[1]}px;width:${p[2]}px;height:${p[3]}px;border-radius:16px;overflow:hidden"><div data-r="i${i}" class="a" style="width:100%;height:100%;background:${p[5]}"></div></div>`).join('')}
    <div class="a" style="left:76px;top:576px;height:70px;overflow:hidden"><div data-r="lb" style="padding:0 22px;border-radius:12px;background:${INK};font:800 38px/70px var(--fd);white-space:nowrap">Nossos <span style="color:${LIME}">clientes</span></div></div>
  </div>`,
  draw(t, r) {
    T(r.cg, { s: 1 + .04 * sg(t, 0, 3.4) });
    TILES.forEach((p, i) => {
      const a = i * .09, ex = iC(sg(t, 2.9 + (4 - i) * .06, 3.15 + (4 - i) * .06)), q = 100 - 100 * oE(sg(t, a, a + .55)) + 100 * ex;
      const ins = { b: `${q}% 0 0 0`, l: `0 ${q}% 0 0`, t: `0 0 ${q}% 0`, r: `0 0 0 ${q}%` }[p[4]];
      r['w' + i].style.clipPath = `inset(${ins} round 16px)`;
      T(r['i' + i], { s: L(1.3, 1, oE(sg(t, a, a + .9))) });
    });
    r.lb.style.transform = `translateY(${(110 * (1 - oE(sg(t, .9, 1.35))) + 110 * iC(sg(t, 2.8, 3.0))).toFixed(1)}%)`;
  } });

A.push({ id: 'mascara-texto', cat: 'Imagem e B-roll', pt: 'Transição por máscara de texto', en: 'Text mask transition',
  faz: 'A palavra MAR sobe sobre a primeira cena, mas por dentro das letras já aparece a próxima (o mar). A palavra respira, depois cresce até atravessar a câmera e, quando a letra cobre a tela toda, a cena nova já está ali.',
  quando: 'Mudar de assunto ou de lugar com estilo, abertura de capítulo, vinheta de viagem.',
  dica: 'A cena nova fica por cima, com a palavra como máscara (track matte alfa). O zoom é exponencial (cada quadro cresce a mesma porcentagem), centrado num traço cheio de letra, não no buraco do A. Quando a letra já passa da tela, uma máscara cheia entra escondida e fecha a troca. O contorno branco ajuda a ler e some no começo do zoom.',
  pedido: 'quero Text mask transition com a palavra "MAR" abrindo para a próxima cena', dur: 3.2,
  layers: [['Contorno da palavra', 'detalhe', .2, 1.9], ['Palavra (máscara)', 'controle', .2, 3.2], ['Cena nova (mar)', 'fundo', .2, 3.2], ['Cena atual', 'fundo', 0, 2.3]],
  html: `<div class="scene" data-r="sa"></div>
  <svg class="a" width="1280" height="720"><defs>
    <linearGradient id="sky55" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5CC6E8"/><stop offset=".55" stop-color="#BDE8F2"/><stop offset=".56" stop-color="#1E7FA8"/><stop offset="1" stop-color="#0B3D5C"/></linearGradient>
    <clipPath id="cw55"><rect x="0" y="180" width="1280" height="320"/></clipPath>
    <mask id="mk55" maskUnits="userSpaceOnUse" x="0" y="0" width="1280" height="720"><rect width="1280" height="720" fill="#000"/><g data-r="mg"><g clip-path="url(#cw55)"><text data-r="mt" x="640" y="470" text-anchor="middle" fill="#fff" style="font:900 300px 'Inter Tight', sans-serif;letter-spacing:-6px">MAR</text></g></g><rect data-r="mf" width="1280" height="720" fill="#fff" opacity="0"/></mask></defs>
    <g mask="url(#mk55)"><g data-r="sb"><rect width="1280" height="720" fill="url(#sky55)"/><circle cx="930" cy="250" r="70" fill="#FFF3B0"/>${[0, 1, 2, 3, 4].map(i => `<path d="M0 ${430 + i * 60} Q160 ${415 + i * 60} 320 ${430 + i * 60} T640 ${430 + i * 60} T960 ${430 + i * 60} T1280 ${430 + i * 60}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="4"/>`).join('')}</g></g>
    <g data-r="og"><g clip-path="url(#cw55)"><text data-r="ot" x="640" y="470" text-anchor="middle" fill="none" stroke="#fff" stroke-width="3" style="font:900 300px 'Inter Tight', sans-serif;letter-spacing:-6px">MAR</text></g></g>
  </svg>`,
  draw(t, r) {
    const up = oE(sg(t, .2, .75)), dy = 300 * (1 - up);
    r.mt.setAttribute('y', 470 + dy); r.ot.setAttribute('y', 470 + dy);
    const zp = sg(t, 1.4, 2.3), s = (1 + .05 * sg(t, .75, 1.4)) * Math.pow(55, iC(zp)), cx = 335, cy = 400;
    const tr = `translate(${cx} ${cy}) scale(${s.toFixed(4)}) translate(${-cx} ${-cy})`;
    r.mg.setAttribute('transform', tr); r.og.setAttribute('transform', tr);
    r.og.style.opacity = 1 - sg(zp, 0, .4); r.mf.setAttribute('opacity', sg(zp, .62, .85));
    T(r.sa, { s: 1 + .3 * iC(zp) });
    r.sb.setAttribute('transform', `translate(640 360) scale(${(1.15 - .15 * oE(sg(t, 1.6, 3.2))).toFixed(4)}) translate(-640 -360)`);
  } });

A.push({ id: 'zoom-trans', cat: 'Imagem e B-roll', pt: 'Transição de zoom', en: 'Zoom transition',
  faz: 'A cena 1 acelera para dentro da tela com borrão de movimento e um leve giro. No quadro mais borrado ela vira a cena 2, que já chega grande e borrada e freia até assentar, continuando o mesmo movimento.',
  quando: 'Trocar de B-roll no ritmo da música, pular no tempo, ir do plano aberto para o detalhe.',
  dica: 'A troca acontece no pico do borrão (troque escondido). A cena 1 acelera (ease-in) até 320% e a cena 2 começa em 260% e desacelera (ease-out) até 100%: as duas curvas formam um movimento só. Giro de 4° num sentido e depois no outro, borrão de 18 px no pico. Dure 0,6–0,8 s no total.',
  pedido: 'quero uma Zoom transition entre a cena 1 e a cena 2 na batida', dur: 2.8,
  layers: [['Vinheta do pico', 'detalhe', .95, 1.6], ['Cena 2', 'fundo', 1.25, 2.8], ['Cena 1', 'fundo', 0, 1.25]],
  html: `<div class="a" data-r="b" style="width:1280px;height:720px;background:radial-gradient(ellipse 45% 55% at 60% 40%, rgba(${ACC_RGB},.35), transparent 70%),radial-gradient(ellipse 50% 50% at 25% 70%, rgba(90,120,200,.5), transparent 70%),linear-gradient(180deg,#1C2A30,#0B1114)"><div class="a" style="left:60px;top:600px;padding:8px 18px;border-radius:10px;background:rgba(0,0,0,.55);font:800 30px var(--fd)">CENA 2</div><div class="c" style="left:640px;top:330px;width:240px;height:240px;border-radius:50%;border:10px solid rgba(255,255,255,.5)"></div></div>
  <div class="a" data-r="a" style="width:1280px;height:720px"><div class="scene"></div><div class="a" style="left:60px;top:600px;padding:8px 18px;border-radius:10px;background:rgba(0,0,0,.55);font:800 30px var(--fd)">CENA 1</div></div>
  <div class="a" data-r="vg" style="inset:0;background:radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,.85));opacity:0"></div>`,
  draw(t, r) {
    const cut = 1.25, pa = iC(sg(t, .9, cut)), pb = oE(sg(t, cut, 1.8));
    T(r.a, { s: (1 + .04 * sg(t, 0, .9)) * L(1, 3.2, pa), b: 18 * pa, r: 4 * pa, o: t < cut ? 1 : 0 });
    T(r.b, { s: t < cut ? 2.6 : L(2.6, 1, pb) * (1 + .03 * sg(t, 1.8, 2.8)), b: t < cut ? 18 : 18 * (1 - pb), r: t < cut ? -4 : -4 * (1 - pb) });
    r.vg.style.opacity = Math.max(pa, t >= cut ? 1 - pb : 0) * .9;
  } });

// ── FINAL E ENGAJAMENTO ──
A.push({ id: 'tela-final', cat: 'Final e engajamento', pt: 'Tela final com inscrever', en: 'End screen',
  faz: 'O vídeo desfoca e escurece, dois cartões de vídeo sobem um depois do outro, o avatar do canal e o botão de inscrever aparecem. Um cursor vai até o botão e clica: o botão afunda, vira "Inscrito ✓" e o sininho balança.',
  quando: 'Os últimos 20 segundos do vídeo, para mandar a pessoa para o próximo vídeo e pedir a inscrição.',
  dica: 'Deixe os dois retângulos de vídeo onde o YouTube vai pôr os elementos finais (marque no editor do YouTube depois). A troca do botão (vermelho → cinza) acontece no quadro em que ele está mais afundado. O sininho tem âncora no topo e balança com mola. Saída: tudo desce, na ordem inversa.',
  pedido: 'quero uma End screen com dois vídeos, avatar e o clique no Inscrever-se', dur: 4.4,
  layers: [['Cursor', 'controle', 1.6, 3.2], ['Sininho', 'detalhe', 1.06, 4.3], ['Botão Inscrever', 'forma', .98, 4.3], ['Avatar do canal', 'forma', .9, 4.3], ['Títulos', 'texto', .45, 4.2], ['Cartões de vídeo', 'forma', .25, 4.2], ['Vídeo (desfocado)', 'fundo', 0, 4.4]],
  html: `<div class="scene" data-r="sc"></div><div class="a" data-r="dk" style="inset:0;background:#05060A;opacity:0"></div>
  ${[['Como escolher o tamanho certo', '8:42', 'linear-gradient(135deg,#E58E4D,#6B2E3A)'], ['5 erros ao comprar online', '11:07', 'linear-gradient(135deg,#5B8DEF,#1E2A55)']].map((v, i) => `<div class="a" data-r="v${i}" style="left:${120 + i * 560}px;top:110px;width:480px;height:270px;border-radius:16px;overflow:hidden;background:${v[2]};box-shadow:0 20px 40px rgba(0,0,0,.45)${i ? '' : `;outline:4px solid ${LIME};outline-offset:4px`}"><div class="c" style="left:240px;top:135px;width:76px;height:76px;border-radius:50%;background:rgba(0,0,0,.5);font:900 30px/76px var(--fd);text-align:center">▶</div><div class="a" style="left:auto;right:12px;top:auto;bottom:12px;padding:4px 8px;border-radius:6px;background:rgba(0,0,0,.75);font:600 16px var(--fm)">${v[1]}</div></div>
    <div class="a ln" style="left:${120 + i * 560}px;top:398px"><span data-r="n${i}" style="font:700 26px/1.3 var(--fb)">${v[0]}</span></div>`).join('')}
  <div class="a ln" style="left:120px;top:66px"><span data-r="kk" style="font:600 18px/1.3 var(--fm);letter-spacing:.18em;color:${LIME}">ASSISTA AGORA</span></div>
  <div class="c" data-r="av" style="left:470px;top:560px;width:120px;height:120px;border-radius:50%;background:${LIME};color:${INK};font:900 58px/120px var(--fd);text-align:center">C</div>
  <div class="a" data-r="bt" style="left:556px;top:528px;height:64px;padding:0 34px;border-radius:32px;background:#E5484D;font:800 24px/64px var(--fb);letter-spacing:.04em;white-space:nowrap">INSCREVER-SE</div>
  <svg class="a" data-r="bl" width="54" height="54" viewBox="0 0 24 24" style="left:842px;top:533px;transform-origin:50% 10%"><path d="M12 2a6 6 0 0 0-6 6v4l-2 3h16l-2-3V8a6 6 0 0 0-6-6zm-2 15a2 2 0 0 0 4 0" fill="#F4F5F7"/></svg>
  <div class="a" data-r="rp" style="width:60px;height:60px;border-radius:50%;border:3px solid #fff;opacity:0"></div>
  <svg class="a" data-r="cu" width="40" height="40" viewBox="0 0 24 24"><path d="M4 2l16 10-7 1.5L16 21l-3 1.2-3.2-7.5L4 19z" fill="#fff" stroke="#000" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
  draw(t, r) {
    const ex = k => iC(sg(t, 4.0 + k * .05, 4.3 + k * .05)), dn = k => 520 * ex(k);
    T(r.sc, { b: 10 * oC(sg(t, 0, .5)), s: 1.05 }); r.dk.style.opacity = .5 * oC(sg(t, 0, .5));
    [0, 1].forEach(i => { const a = .25 + i * .1; T(r['v' + i], { y: 70 * (1 - oE(sg(t, a, a + .55))) + dn(4 - i), o: sg(t, a, a + .12) }); rise(r['n' + i], t, .45 + i * .1, 3.9); });
    rise(r.kk, t, .2, 3.9);
    T(r.av, { s: oB(sg(t, .9, 1.25), 2.2), y: dn(2) });
    r.bt.style.clipPath = `inset(0 ${(100 - 100 * oE(sg(t, .98, 1.4))).toFixed(1)}% 0 0 round 32px)`;
    const pr = 1 - .08 * Math.sin(PI * sg(t, 2.55, 2.75)), sub = t >= 2.65;
    T(r.bt, { s: pr, y: dn(1) }); r.bt.style.background = sub ? '#2A303C' : '#E5484D'; r.bt.textContent = sub ? 'INSCRITO ✓' : 'INSCREVER-SE';
    const bu = t - 2.8, sw = bu > 0 ? 22 * Math.exp(-bu * 4) * Math.sin(bu * 22) : 0;
    T(r.bl, { s: oB(sg(t, 1.06, 1.4), 2.2), r: sw, y: dn(0) });
    const m = ioC(sg(t, 1.6, 2.45)), cx = L(1150, 690, m), cy = L(720, 562, m) + 60 * Math.sin(PI * m) * -1;
    T(r.cu, { x: cx, y: cy, s: 1 - .15 * Math.sin(PI * sg(t, 2.55, 2.7)), o: sg(t, 1.6, 1.75) * (1 - sg(t, 3.0, 3.2)) });
    const rpp = sg(t, 2.6, 3.0); T(r.rp, { x: 660, y: 530, s: .3 + 1.6 * oC(rpp), o: t > 2.6 ? 1 - rpp : 0 });
  } });

A.push({ id: 'patrocinio', cat: 'Final e engajamento', pt: 'Card de patrocínio com cupom', en: 'Sponsor card + coupon',
  faz: 'Um cartão claro abre da esquerda, com logo, "oferecimento", a marca e a oferta subindo uma linha de cada vez. O cupom se rasga para dentro, as letras do código caem uma a uma, e o botão "copiar" é tocado e vira "copiado ✓".',
  quando: 'Publi, parceria, afiliado, cupom de desconto da sua própria loja no meio do vídeo.',
  dica: 'O cartão é uma máscara que abre para a direita (o conteúdo já está parado por baixo); dentro, cinco camadas entram com 60–80 ms. O código é uma camada por letra, 50 ms entre elas: é o que faz o público ler. Fundo claro diferencia a publi do resto do vídeo. Saída: a máscara fecha da direita para a esquerda.',
  pedido: 'quero um Sponsor card com o cupom VIDEO15 e o botão de copiar', dur: 3.9,
  layers: [['Botão copiar', 'forma', 1.8, 3.6], ['Código (letra por letra)', 'texto', 1.2, 3.6], ['Cupom', 'forma', .9, 3.6], ['Textos', 'texto', .36, 3.6], ['Logo', 'forma', .3, 3.6], ['Cartão (máscara)', 'forma', .1, 3.85], ['Vídeo', 'fundo', 0, 3.9]],
  html: `<div class="scene"></div>
  <div class="a" data-r="cd" style="left:60px;top:360px;width:580px;height:300px;border-radius:22px;background:#F7F7F2;color:${INK};box-shadow:0 24px 50px rgba(0,0,0,.45)">
    <div class="a" data-r="lg" style="left:30px;top:30px;width:72px;height:72px;border-radius:18px;background:${INK};color:${LIME};font:900 40px/72px var(--fd);text-align:center">M</div>
    <div class="a ln" style="left:120px;top:32px"><span data-r="k1" style="font:600 14px/1.4 var(--fm);letter-spacing:.18em;color:#6A6F78">OFERECIMENTO</span></div>
    <div class="a ln" style="left:120px;top:56px"><span data-r="k2" style="font:800 30px/1.3 var(--fd)">Marca Parceira</span></div>
    <div class="a ln" style="left:30px;top:124px"><span data-r="h1" style="font:800 36px/1.25 var(--fd)"><span style="background:${LIME};padding:0 6px;border-radius:6px">15% OFF</span> na primeira compra</span></div>
    <div class="a" data-r="cp" style="left:30px;top:206px;width:330px;height:64px;border-radius:12px;border:3px dashed ${INK};background:#E9F9C9;display:flex;align-items:center;justify-content:center;gap:2px;font:800 34px/1 var(--fm);letter-spacing:.06em"></div>
    <div class="a" data-r="cb" style="left:378px;top:212px;height:52px;padding:0 20px;border-radius:12px;background:${INK};color:#fff;font:700 20px/52px var(--fb);white-space:nowrap">⧉ copiar</div>
  </div>`,
  init(r) { r._c = [...'VIDEO15'].map(c => { const s = document.createElement('span'); s.textContent = c; s.style.display = 'inline-block'; r.cp.appendChild(s); return s; }); },
  draw(t, r) {
    const ex = iC(sg(t, 3.5, 3.85));
    r.cd.style.clipPath = `inset(-30px ${(100 - 100 * oE(sg(t, .1, .6)) + 100 * ex).toFixed(1)}% -30px 0 round 22px)`;
    T(r.cd, { x: 50 * (1 - oE(sg(t, .1, .6))) });
    T(r.lg, { s: oB(sg(t, .3, .6), 2.2) });
    rise(r.k1, t, .36); rise(r.k2, t, .42); rise(r.h1, t, .5);
    r.cp.style.clipPath = `inset(-4px ${(100 - 100 * oC(sg(t, .9, 1.25))).toFixed(1)}% -4px 0)`;
    r._c.forEach((s, i) => { const a = 1.2 + i * .05; T(s, { y: -34 * (1 - oB(sg(t, a, a + .3), 1.8)), o: sg(t, a, a + .08) }); });
    const tap = sg(t, 2.3, 2.45), done = t >= 2.38;
    T(r.cb, { s: oB(sg(t, 1.8, 2.1), 2.2) * (1 - .1 * Math.sin(PI * tap)) });
    r.cb.textContent = done ? 'copiado ✓' : '⧉ copiar'; r.cb.style.background = done ? '#5A8F00' : INK;
  } });

A.push({ id: 'fixado', cat: 'Final e engajamento', pt: 'Comentário fixado aparecendo', en: 'Pinned comment',
  faz: 'Primeiro só a faixa de cima aparece e um alfinete cai nela, batendo e balançando. Depois o cartão se abre para baixo, mostrando o comentário do canal linha por linha, e o selo de coração do criador estoura no canto.',
  quando: 'Avisar "o link está no comentário fixado", dar o cupom, corrigir algo do vídeo, puxar para os comentários.',
  dica: 'A máscara do cartão abre em dois tempos: primeiro só a faixa "Fixado" (64 px), e só depois que o alfinete bate é que ela desce até o fim (causa e efeito). O alfinete cai acelerando e gira com mola de 30° para 0°. Os textos sobem com 70 ms de diferença.',
  pedido: 'quero um Pinned comment com "os links estão aqui" e o alfinete caindo', dur: 3.4,
  layers: [['Selo de coração', 'detalhe', 1.6, 3.1], ['Linhas do comentário', 'texto', .75, 3.1], ['Nome do canal', 'texto', .7, 3.1], ['Alfinete', 'detalhe', .25, 3.15], ['Cartão (máscara em 2 tempos)', 'forma', .1, 3.35], ['Vídeo', 'fundo', 0, 3.4]],
  html: `<div class="scene" data-r="sc"></div><div class="a" style="inset:0;background:rgba(0,0,0,.3)"></div>
  <div class="a" data-r="cd" style="left:300px;top:200px;width:680px;height:300px;border-radius:22px;background:#fff;color:#111;box-shadow:0 24px 60px rgba(0,0,0,.5)">
    <div class="a" style="left:0;top:0;width:680px;height:64px;border-bottom:1px solid #E6E8EC"></div>
    <svg class="a" data-r="pin" width="34" height="34" viewBox="0 0 24 24" style="left:28px;top:15px;transform-origin:50% 90%"><path d="M15 3l6 6-3 1-3 3 1 5-2 2-4-4-5 5-1-1 5-5-4-4 2-2 5 1 3-3z" fill="#E5484D"/></svg>
    <div class="a" style="left:74px;top:0;font:600 20px/64px var(--fb);color:#6A6F78">Fixado por <b style="color:#111">@seucanal</b></div>
    <div class="a" data-r="av" style="left:28px;top:90px;width:60px;height:60px;border-radius:50%;background:${INK};color:${LIME};font:900 30px/60px var(--fd);text-align:center">C</div>
    <div class="a ln" style="left:106px;top:90px"><span data-r="nm" style="font:700 22px/1.3 var(--fb)">@seucanal <span style="font:700 14px var(--fm);background:#111;color:#fff;padding:3px 8px;border-radius:10px;vertical-align:2px">CRIADOR</span></span></div>
    <div class="a ln" style="left:106px;top:130px"><span data-r="l1" style="font:500 29px/1.3 var(--fb)">Os links de tudo que usei estão aqui 👇</span></div>
    <div class="a ln" style="left:106px;top:170px"><span data-r="l2" style="font:500 29px/1.3 var(--fb)">e o cupom <b>VIDEO15</b> vale até domingo!</span></div>
    <div class="a" data-r="hb" style="left:106px;top:232px;padding:6px 14px 6px 8px;border-radius:18px;background:#F1F2F4;font:600 18px/24px var(--fb);color:#444;display:flex;gap:8px;align-items:center"><span style="width:26px;height:26px;border-radius:50%;background:${INK};color:#E5484D;font-size:16px;line-height:26px;text-align:center">♥</span>o criador curtiu</div>
  </div>`,
  draw(t, r) {
    const ex = iC(sg(t, 3.05, 3.35)), hdr = oE(sg(t, .1, .4)), body = oE(sg(t, .55, .95));
    const vis = (64 + 236 * body) * (1 - ex) * hdr;
    r.cd.style.clipPath = `inset(0 0 ${(300 - vis).toFixed(1)}px 0 round 22px)`;
    T(r.cd, { y: 30 * (1 - hdr) });
    const pp = iC(sg(t, .25, .5)), u = t - .5;
    T(r.pin, { y: -70 * (1 - pp), o: sg(t, .25, .3), r: u > 0 ? 30 * Math.exp(-u * 7) * Math.cos(u * 26) : 30 });
    T(r.av, { s: oB(sg(t, .65, .95), 2) });
    rise(r.nm, t, .7); rise(r.l1, t, .77); rise(r.l2, t, .84);
    T(r.hb, { s: oB(sg(t, 1.6, 1.9), 2.4) });
  } });

const POLL = [['Preto básico', 58], ['Verde-limão', 27], ['Estampado', 15]];
A.push({ id: 'enquete', cat: 'Final e engajamento', pt: 'Enquete com barras', en: 'Poll bars',
  faz: 'O cartão da enquete entra, a pergunta sobe e as três opções deslizam uma depois da outra. As barras enchem até a porcentagem de cada opção enquanto os números e o total de votos contam. A vencedora fica verde e ganha um ✓.',
  quando: 'Mostrar resultado de enquete da comunidade, pesquisa com clientes, "vocês escolheram".',
  dica: 'Cada barra e o seu número usam a mesma curva (0,9 s, desacelerando), com 80 ms entre as opções; o total de votos conta junto com elas. Só a vencedora tem cor, e o ✓ dela só aparece depois que todas param. As barras crescem de dentro do contorno da opção (máscara), não por cima.',
  pedido: 'quero Poll bars com o resultado da enquete das cores', dur: 3.6,
  layers: [['✓ da vencedora', 'detalhe', 2.0, 3.3], ['Porcentagens', 'texto', 1.0, 3.4], ['Barras', 'forma', 1.0, 3.4], ['Opções', 'texto', .3, 3.45], ['Pergunta', 'texto', .15, 3.45], ['Cartão', 'forma', 0, 3.55], ['Fundo', 'fundo', 0, 3.6]],
  html: `<div class="grid"></div>
  <div class="c" data-r="cd" style="left:640px;top:360px;width:720px;height:480px;border-radius:26px;background:#151922;border:1px solid #2A303C"></div>
  <div class="a ln" style="left:320px;top:150px"><span data-r="kk" style="font:600 16px/1.4 var(--fm);letter-spacing:.18em;color:${LIME}">ENQUETE</span></div>
  <div class="a ln" style="left:320px;top:178px"><span data-r="q" style="font:800 42px/1.2 var(--fd)">Qual cor você prefere?</span></div>
  ${POLL.map((p, i) => `<div class="a" data-r="o${i}" style="left:320px;top:${270 + i * 84}px;width:640px;height:66px;border-radius:14px;border:2px solid #2F3542;overflow:hidden">
    <div data-r="f${i}" style="position:absolute;inset:0;background:${i ? '#2A3140' : `rgba(${ACC_RGB},.32)`};transform-origin:0 50%;transform:scaleX(0)"></div>
    <div style="position:absolute;left:22px;top:0;font:700 26px/62px var(--fb);color:#F4F5F7">${p[0]} <span data-r="ck${i}" style="display:inline-block;opacity:0;color:${LIME}">✓</span></div>
    <div data-r="pc${i}" style="position:absolute;right:22px;top:0;font:800 26px/62px var(--fd);font-variant-numeric:tabular-nums;color:#F4F5F7">0%</div></div>`).join('')}
  <div class="a" data-r="vt" style="left:320px;top:540px;font:500 20px var(--fb);color:#9AA1AE;font-variant-numeric:tabular-nums">0 votos</div>`,
  draw(t, r) {
    const ex = iC(sg(t, 3.25, 3.55));
    T(r.cd, { s: L(.94, 1, oE(sg(t, 0, .45))) * (1 - .06 * ex), o: sg(t, 0, .15) * (1 - ex) });
    rise(r.kk, t, .12, 3.2); rise(r.q, t, .18, 3.2);
    POLL.forEach(([, v], i) => {
      const a = 1.0 + i * .08, p = oE(sg(t, a, a + .9)), o = 3.1 + (2 - i) * .05;
      T(r['o' + i], { x: -30 * (1 - oE(sg(t, .3 + i * .08, .7 + i * .08))) - 30 * iC(sg(t, o, o + .2)), o: sg(t, .3 + i * .08, .45 + i * .08) * (1 - sg(t, o, o + .2)) });
      r['f' + i].style.transform = `scaleX(${(v / 100 * p).toFixed(4)})`; r['pc' + i].textContent = Math.round(v * p) + '%';
    });
    r['o0'].style.borderColor = t > 2.0 ? LIME : '#2F3542';
    T(r.ck0, { s: oB(sg(t, 2.0, 2.3), 2.6), o: sg(t, 2.0, 2.05) });
    r.vt.textContent = fmt(2341 * oE(sg(t, 1.0, 2.06))) + ' votos'; r.vt.style.opacity = sg(t, .5, .7) * (1 - ex);
  } });

const WN = 56;
A.push({ id: 'waveform', cat: 'Final e engajamento', pt: 'Visualizador de áudio', en: 'Audio waveform',
  faz: 'As barras da onda nascem do centro para as pontas e passam a dançar com a voz. Quem está falando ganha um anel que pulsa no volume da fala, quem escuta apaga um pouco, e a legenda troca quando muda quem fala.',
  quando: 'Podcast em vídeo, trecho de áudio, entrevista por telefone, citar uma fala sem imagem.',
  dica: 'Ligue a altura das barras ao volume do áudio (no After Effects: "Converter áudio em quadros-chave" + expressão; no CapCut: efeito de onda). As barras são espelhadas no centro e afinam nas pontas. O anel do avatar usa o mesmo volume: causa e efeito. Escalone a entrada das barras 12 ms do centro para fora.',
  pedido: 'quero Audio waveform com os dois avatares do podcast', dur: 4.0,
  layers: [['Legenda', 'texto', .35, 3.75], ['Anel de volume', 'detalhe', .3, 3.7], ['Avatares', 'forma', 0, 3.85], ['Barras da onda', 'forma', .05, 3.9], ['Fundo', 'fundo', 0, 4.0]],
  html: `<div class="a" style="inset:0;background:radial-gradient(ellipse 60% 60% at 50% 40%, #1A2030, #0B0D12)"></div>
  <div class="a" style="left:40px;top:34px;font:600 18px var(--fm);letter-spacing:.14em;color:#FF5A5F">● GRAVANDO · EP. 42</div>
  ${[['H', 'Host', 330], ['C', 'Convidada', 950]].map((a, i) => `<div class="c" data-r="rg${i}" style="left:${a[2]}px;top:270px;width:200px;height:200px;border-radius:50%;border:6px solid ${LIME}"></div>
    <div class="c" data-r="av${i}" style="left:${a[2]}px;top:270px;width:180px;height:180px;border-radius:50%;background:${i ? 'linear-gradient(135deg,#C86BD9,#3B1E55)' : 'linear-gradient(135deg,#5B8DEF,#1E2A55)'};font:900 76px/180px var(--fd);text-align:center">${a[0]}</div>
    <div class="c" data-r="nm${i}" style="left:${a[2]}px;top:400px;font:600 22px var(--fb);color:#C9CED8">${a[1]}</div>`).join('')}
  <div data-r="wv" class="a" style="left:0;top:0"></div>
  <div class="a ln" style="left:0;top:610px;width:1280px;text-align:center;height:50px"><span data-r="c0" style="position:absolute;left:0;width:1280px;font:700 34px/50px var(--fb)">Como você começou?</span><span data-r="c1" style="position:absolute;left:0;width:1280px;font:700 34px/50px var(--fb)">Com uma máquina <span style="color:${LIME}">emprestada</span>.</span></div>`,
  init(r) { r._b = []; for (let i = 0; i < WN; i++) { const b = document.createElement('div'); b.className = 'a'; b.style.cssText = `left:${244 + i * 14.4}px;top:430px;width:8px;height:140px;border-radius:4px;background:${LIME}`; r.wv.appendChild(b); r._b.push(b); } },
  draw(t, r) {
    const spk = [[.3, 1.9], [2.1, 3.6]], lvl = k => { const [a, b] = spk[k]; return sg(t, a, a + .12) * (1 - sg(t, b - .12, b)) * (.55 + .45 * Math.abs(Math.sin(t * 11 + k * 2) * Math.sin(t * 4.3 + k))); };
    const l0 = lvl(0), l1 = lvl(1), lv = Math.max(l0, l1);
    r._b.forEach((b, i) => {
      const c = Math.abs(i - (WN - 1) / 2), g = oE(sg(t, .05 + c * .012, .35 + c * .012)) * (1 - iC(sg(t, 3.65 + c * .006, 3.85 + c * .006)));
      const taper = Math.pow(Math.sin(PI * (i + .5) / WN), .7), h = (.07 + .93 * lv * (.3 + .7 * Math.abs(Math.sin(i * .7 + t * 9 + hs(i, 3) * 6)))) * taper;
      b.style.transform = `scaleY(${Math.max(.0001, g * h)})`; b.style.opacity = .45 + .55 * taper;
    });
    [l0, l1].forEach((l, k) => {
      const on = spk[k][0] <= t && t <= spk[k][1], en = oB(sg(t, k * .08, .4 + k * .08), 1.8) * (1 - iC(sg(t, 3.6 + k * .06, 3.85 + k * .06)));
      T(r['av' + k], { s: en * (1 + .04 * l), o: on ? 1 : .55 });
      T(r['rg' + k], { s: en * (1 + .14 * l), o: l * 1.2 });
      T(r['nm' + k], { o: en * (on ? 1 : .55) });
      rise(r['c' + k], t, spk[k][0] + .05, spk[k][1] - .05, .4);
    });
  } });

// ───────── DS: ajudante que no Estúdio mora na interface e a animação 33 usa ─────────
const pad = n => String(n).padStart(2, '0');

// ───────── DS: catálogo com nomes em português ─────────
A.forEach((d, i) => { d.numero = i + 1; d.nome = d.pt; d.termo = d.en; d.grupo = d.cat; d.duracao = d.dur; });

// ───────── DS: motor do palco (o da página do Estúdio, sem o menu e a pilha de camadas) ─────────
const CSS = `
.dsm-palco { position: relative; width: 100%; aspect-ratio: 16 / 9; overflow: hidden; background: #07080B; }
.dsm-world { position: absolute; left: 0; top: 0; width: 1280px; height: 720px; transform-origin: 0 0; overflow: hidden; background: #0B0D12; color: #F4F5F7;
  --fd: "Inter Tight", "Inter", system-ui, sans-serif; --fb: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif; --fm: "JetBrains Mono", ui-monospace, Consolas, monospace;
  --bg: #0E1014; --panel: #15181E; --panel2: #1C2028; --line: #262B35; --fg: #ECEEF2; --dim: #9AA1AE; --mute: #646B79; --ink: #0B0D12;
  font-family: var(--fb); font-size: 15px; line-height: 1.5; text-align: left; letter-spacing: normal; }
.dsm-world * { box-sizing: border-box; }
.dsm-world .a { position: absolute; left: 0; top: 0; }
.dsm-world .c { position: absolute; transform: translate(-50%, -50%); }
.dsm-world .scene { position: absolute; inset: 0; background:
  radial-gradient(ellipse 40% 50% at 28% 40%, rgba(214,150,96,.55), transparent 70%),
  radial-gradient(ellipse 45% 55% at 75% 30%, rgba(90,120,160,.5), transparent 70%),
  radial-gradient(ellipse 60% 40% at 55% 90%, rgba(60,70,52,.7), transparent 70%),
  linear-gradient(180deg, #2A2A30, #15161B); filter: saturate(.9); }
.dsm-world .scene::after { content: "seu vídeo aqui"; position: absolute; right: 22px; top: 18px; font: 500 14px var(--fm); color: rgba(255,255,255,.35); letter-spacing: .1em; text-transform: uppercase; }
.dsm-world .grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px); background-size: 48px 48px; }
.dsm-world .bl, .dsm-world .br { padding: 14px 20px; font: 500 24px/1.3 var(--fb); max-width: 320px; }
.dsm-world .bl { background: #262B37; color: #F4F5F7; border-radius: 24px 24px 24px 6px; align-self: flex-start; transform-origin: 0 100%; }
.dsm-world .br { background: var(--lime); color: #0B0D12; border-radius: 24px 24px 6px 24px; align-self: flex-end; transform-origin: 100% 100%; }
.dsm-world .ln { overflow: hidden; display: block; }
.dsm-world .ln > span { display: inline-block; }
.dsm-world .cap { font: 900 64px/1 var(--fd); color: #fff; -webkit-text-stroke: 12px #000; paint-order: stroke fill; letter-spacing: .01em; display: inline-block; }
`;
let cssPosto = false;
const PADRAO = '#B7F34A', HOLD = .8;
const reduz = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function paraHex(c, ref) {
  if (!c) return null;
  c = String(c).trim();
  if (!c) return null;
  if (/^#[0-9a-f]{6}$/i.test(c)) return c.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(c)) return ('#' + [...c.slice(1)].map(x => x + x).join('')).toUpperCase();
  const tmp = document.createElement('i'); tmp.style.color = c; if (!tmp.style.color) return null;
  (ref || document.body).appendChild(tmp); const m = getComputedStyle(tmp).color.match(/rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/); tmp.remove();
  return m ? '#' + [m[1], m[2], m[3]].map(v => (+v).toString(16).padStart(2, '0')).join('').toUpperCase() : null;
}
const rgbDe = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)).join(',');
function buscar(x) {
  if (x == null) return null;
  if (typeof x === 'number' || /^\d+$/.test(String(x))) return A[+x - 1] || null;
  const s = String(x).trim().toLowerCase();
  return A.find(d => d.id === s || d.pt.toLowerCase() === s || d.en.toLowerCase() === s) || null;
}
let ultimo = null;
function montar(el) {
  if (!el) throw new Error('DS_MOTION.montar: elemento não encontrado');
  if (!cssPosto) { const st = document.createElement('style'); st.id = 'ds-motion-css'; st.textContent = CSS; document.head.appendChild(st); cssPosto = true; }
  const palcoEl = document.createElement('div'); palcoEl.className = 'dsm-palco';
  const world = document.createElement('div'); world.className = 'dsm-world'; palcoEl.appendChild(world); el.appendChild(palcoEl);
  const fit = () => { world.style.transform = 'scale(' + (palcoEl.clientWidth / 1280) + ')'; };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
  if (ro) ro.observe(palcoEl); else addEventListener('resize', fit);
  fit();
  let cur = null, refs = {}, t = 0, playing = false, last = 0, raf = 0, op = {}, acc = PADRAO, accRgb = rgbDe(PADRAO);
  const usarCor = () => { LIME = acc; ACC_RGB = accRgb; CF[0] = acc; };
  const desenhar = () => { if (!cur) return; usarCor(); cur.draw(Math.min(Math.max(t, 0), cur.dur), refs); };
  function abrir() {
    usarCor(); world.style.setProperty('--lime', acc);
    world.innerHTML = cur.html.replace(/#B7F34A/gi, acc).replace(/183,\s*243,\s*74/g, accRgb);
    refs = {}; world.querySelectorAll('[data-r]').forEach(e => refs[e.dataset.r] = e);
    if (cur.init) cur.init(refs);
  }
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (playing && cur) {
      t += dt * (op.velocidade || 1);
      if (t > cur.dur + (op.pausaFinal ?? HOLD)) {
        if (op.loop !== false) t = 0; else { t = cur.dur; playing = false; if (op.aoTerminar) op.aoTerminar(cur); }
      }
      desenhar();
    }
    raf = playing ? requestAnimationFrame(tick) : 0;
  }
  const palco = {
    elemento: palcoEl, mundo: world,
    get atual() { return cur; }, get tempo() { return t; }, get tocando() { return playing; },
    tocar(n, opcoes = {}) {
      const d = buscar(n); if (!d) throw new Error('DS_MOTION: animação não encontrada: ' + n);
      cancelAnimationFrame(raf); raf = 0;
      op = opcoes; cur = d; t = 0;
      acc = paraHex(opcoes.cor, el) || paraHex(getComputedStyle(el).getPropertyValue('--primaria'), el) || PADRAO; accRgb = rgbDe(acc);
      abrir(); ultimo = palco;
      if (reduz() && !opcoes.ignorarReducao) { playing = false; t = cur.dur; desenhar(); return palco; }
      desenhar(); playing = true; raf = requestAnimationFrame(n2 => { last = n2; tick(n2); });
      return palco;
    },
    parar() { playing = false; cancelAnimationFrame(raf); raf = 0; return palco; },
    quadro(tt) { if (cur) { t = tt; desenhar(); } return palco; },
    cor(c) { op = Object.assign({}, op, { cor: c }); if (cur) { const tt = t, tocava = playing; palco.tocar(cur.numero, op); palco.quadro(tt); if (!tocava) palco.parar(); } return palco; },
    destruir() { palco.parar(); if (ro) ro.disconnect(); palcoEl.remove(); if (ultimo === palco) ultimo = null; }
  };
  ultimo = palco; return palco;
}
window.DS_MOTION = {
  versao: '1.0', total: A.length, animacoes: A, montar, buscar,
  tocar(n, opcoes) { if (!ultimo) throw new Error('DS_MOTION.tocar: monte um palco antes (DS_MOTION.montar)'); return ultimo.tocar(n, opcoes); },
  parar() { if (ultimo) ultimo.parar(); }
};
})();
