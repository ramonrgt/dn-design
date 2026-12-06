  // (embutido em tocarMov pela montagem) toca a animação i no palco do canal Movimento, com a cor primária do design system
  const el = document.getElementById('palco-mov');
  if (el) {
    if (!el._palco) el._palco = window.DS_MOTION.montar(el);
    const cor = getComputedStyle(raiz).getPropertyValue('--primaria').trim();
    el._palco.tocar(a.numero ?? i + 1, { loop: true, cor: cor || undefined });
  }
