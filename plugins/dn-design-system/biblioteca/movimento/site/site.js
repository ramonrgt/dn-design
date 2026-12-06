/* Motion do site (DN Design System, Fatia 11H). Sem dependência. Liga só os estilos de <html data-motion-site="...">
   e não faz nada com movimento reduzido (o site.css já deixa tudo no lugar). */
(() => {
  const raiz = document.documentElement;
  const liga = (id) => (raiz.dataset.motionSite || '').split(/\s+/).includes(id);
  const reduz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // progresso de 0 a 1 da rolagem dentro de uma seção alta
  const progresso = (sec) => { const r = sec.getBoundingClientRect(); const m = r.height - innerHeight; return m > 0 ? Math.min(1, Math.max(0, -r.top / m)) : 0; };
  const porQuadro = [];
  let pedido = false;
  const quadro = () => { pedido = false; if (!reduz()) porQuadro.forEach((f) => f()); };
  addEventListener('scroll', () => { if (!pedido) { pedido = true; requestAnimationFrame(quadro); } }, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(quadro));

  function revelar() {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const irmaos = $$('[data-revelar]', e.target.parentElement); e.target.style.transitionDelay = `${(irmaos.indexOf(e.target) % 2) * 90}ms`;
      e.target.classList.add('is-visivel'); io.unobserve(e.target);
    }), { threshold: 0.25 });
    $$('[data-revelar]').forEach((b) => io.observe(b));
  }
  function camadas() {
    porQuadro.push(() => $$('[data-camadas]').forEach((s) => { const p = progresso(s); $$('[data-camada]', s).forEach((c) => { c.style.transform = `translateY(${-p * Number(c.dataset.camada || 0) * 400}px)`; }); }));
  }
  function angulo() {
    porQuadro.push(() => $$('[data-angulo-secao]').forEach((s) => { const t = progresso(s); const el = s.querySelector('[data-angulo]'); if (el) el.style.transform = `rotateY(${t * 540 - 25}deg) rotateX(${Math.sin(t * Math.PI * 2) * 22 + 8}deg) scale(${0.9 + Math.sin(t * Math.PI) * 0.55})`; }));
  }
  function prende() {
    porQuadro.push(() => $$('[data-prende]').forEach((s) => { const ps = $$('[data-passo]', s); const k = Math.min(ps.length - 1, Math.floor(progresso(s) * ps.length)); ps.forEach((p, i) => p.classList.toggle('is-ativo', i === k)); }));
  }
  function lado() {
    porQuadro.push(() => $$('[data-lado]').forEach((s) => { const tr = s.querySelector('[data-trilho]'); const cena = tr?.parentElement; if (tr) tr.style.transform = `translateX(${-progresso(s) * Math.max(0, tr.scrollWidth - cena.clientWidth)}px)`; }));
  }
  function texto() {
    $$('[data-texto-monta]').forEach((t) => { if (t.dataset.montado) return; t.dataset.montado = '1'; t.setAttribute('aria-label', t.textContent.trim()); t.innerHTML = t.textContent.trim().split(/\s+/).map((w) => `<span class="palavra" aria-hidden="true">${w.replace(/[<&]/g, (c) => (c === '<' ? '&lt;' : '&amp;'))}</span>`).join(' '); });
    porQuadro.push(() => $$('[data-texto-monta]').forEach((t) => { const r = t.getBoundingClientRect(); const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.7))); const ws = $$('.palavra', t); const n = Math.round(p * ws.length * 1.15); ws.forEach((w, i) => w.classList.toggle('is-acesa', i < n)); }));
  }
  function ponteiro() {
    $$('[data-ponteiro]').forEach((t) => {
      const inclina = (x, y) => { if (reduz()) return; const r = t.getBoundingClientRect(); const px = (x - r.left) / r.width; const py = (y - r.top) / r.height; t.style.setProperty('--px', `${px * 100}%`); t.style.setProperty('--py', `${py * 100}%`); t.style.transform = `perspective(700px) rotateX(${(0.5 - py) * 18}deg) rotateY(${(px - 0.5) * 18}deg)`; };
      t.addEventListener('pointermove', (e) => inclina(e.clientX, e.clientY));
      t.addEventListener('pointerleave', () => { t.style.transform = ''; });
      t.addEventListener('pointerdown', (e) => { inclina(e.clientX, e.clientY); if (e.pointerType !== 'mouse') setTimeout(() => { t.style.transform = ''; }, 600); });
    });
    $$('[data-atrai]').forEach((b) => {
      const area = b.parentElement;
      area.addEventListener('pointermove', (e) => { if (reduz()) return; const r = b.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2); const dy = e.clientY - (r.top + r.height / 2); b.style.transform = Math.hypot(dx, dy) < 120 ? `translate(${dx * 0.3}px, ${dy * 0.3}px)` : ''; });
      area.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }
  // a câmera: a caixa nasce do tamanho da origem e cresce até a área (o pai posicionado mais perto); o conteúdo entra dentro dela
  function camera(origem, conteudo, area = origem.closest('[data-camera-area]') || origem.offsetParent || document.body) {
    const pr = area.getBoundingClientRect(); const r = origem.getBoundingClientRect();
    const z = document.createElement('div'); z.className = 'motion-camera';
    Object.assign(z.style, { left: `${r.left - pr.left}px`, top: `${r.top - pr.top}px`, width: `${r.width}px`, height: `${r.height}px`, background: getComputedStyle(origem).backgroundColor, borderRadius: getComputedStyle(origem).borderRadius });
    area.append(z);
    const d = reduz() || !liga('camera') ? 0 : 650;
    return z.animate([{}, { left: '0px', top: '0px', width: `${pr.width}px`, height: `${pr.height}px` }], { duration: d, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }).finished.then(() => {
      if (typeof conteudo === 'string') z.innerHTML = conteudo; else z.append(conteudo);
      [...z.children].forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: d ? 320 : 0, delay: d ? i * 60 : 0, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }));
      return z;
    });
  }
  window.dsMotionSite = { camera };
  const iniciar = () => {
    if (liga('revelar')) { if (reduz()) $$('[data-revelar]').forEach((b) => b.classList.add('is-visivel')); else revelar(); }
    if (liga('camadas')) camadas();
    if (liga('angulo')) angulo();
    if (liga('prende')) prende();
    if (liga('lado')) lado();
    if (liga('texto')) texto();
    if (liga('ponteiro')) ponteiro();
    quadro();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
