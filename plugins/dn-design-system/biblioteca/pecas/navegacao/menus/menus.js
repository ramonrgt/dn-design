/* Navegação · Menu do site (Fatia 11D). Abre e fecha os menus do menus.css, sem dependência.
   Origem: DN Design System · Fatia 11 · licença do plugin
   - .menu-abre, .menu-tg e .menu-busca abrem (e fecham) o menu do .menu-site; .menu-veu e .menu-fecha fecham.
   - Esc fecha e devolve o foco a quem abriu; Ctrl+K (ou Cmd+K) abre a paleta de comandos.
   - Escolher um item numa gaveta, tela cheia, ilha ou paleta fecha o menu. aria-expanded acompanha.
   - A paleta filtra enquanto digita. Movimento reduzido: o CSS já tira o deslize; aqui nada anima.
   Uso: <script src="menus.js" defer></script>; chame window.dsMenus(raiz) se o menu for posto na página depois. */
(function () {
  function ligar(site) {
    if (site.dataset.menuLigado) return; site.dataset.menuLigado = '1';
    let quem = null;
    const abridores = () => site.querySelectorAll('.menu-abre, .menu-tg, .menu-busca');
    const aberto = () => site.dataset.aberto === '1';
    function por(sim, de) {
      site.dataset.aberto = sim ? '1' : '0';
      abridores().forEach((b) => b.setAttribute('aria-expanded', String(sim)));
      if (sim) {
        quem = de || document.activeElement;
        const alvo = site.dataset.menu === 'paleta' ? site.querySelector('.menu-paleta input')
          : site.querySelector('.menu-gaveta a, .menu-cheia a, .menu-ilha nav a');
        if (alvo && site.dataset.menu !== 'recolhe') setTimeout(() => alvo.focus(), 30);
      } else if (quem && site.contains(quem)) { quem.focus(); quem = null; }
    }
    site.addEventListener('click', (ev) => {
      const t = ev.target;
      if (t.closest('.menu-abre, .menu-tg, .menu-busca')) { por(!aberto(), t.closest('button')); return; }
      if (t.closest('.menu-veu, .menu-fecha')) { por(false); return; }
      const item = t.closest('.menu-gaveta a, .menu-cheia a, .menu-ilha nav a, .menu-paleta a');
      if (item && aberto()) por(false);
    });
    site.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && aberto()) { ev.stopPropagation(); por(false); } });
    const campo = site.querySelector('.menu-paleta input');
    if (campo) campo.addEventListener('input', () => {
      const q = campo.value.trim().toLowerCase();
      site.querySelectorAll('.menu-paleta li').forEach((li) => { li.hidden = !!q && !li.textContent.toLowerCase().includes(q); });
    });
    site.dsMenuPor = por;
  }
  function ligarTodos(raiz) { (raiz || document).querySelectorAll('.menu-site').forEach(ligar); }
  document.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
      const s = document.querySelector('.menu-site[data-menu="paleta"]');
      if (s && s.dsMenuPor) { ev.preventDefault(); s.dsMenuPor(s.dataset.aberto !== '1'); }
    }
  });
  window.dsMenus = ligarTodos;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => ligarTodos()); else ligarTodos();
})();
