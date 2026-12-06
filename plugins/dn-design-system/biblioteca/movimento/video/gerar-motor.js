// Pedaço do motor do palco: gerar.mjs cola este texto depois das animações, dentro do IIFE de animacoes.js.
// Não roda sozinho (usa A, CF, LIME e ACC_RGB do Estúdio).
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
