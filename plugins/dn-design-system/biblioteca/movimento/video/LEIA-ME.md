# Movimento · vídeo — as 61 animações do Estúdio de Motion

## Origem

Vêm do **Estúdio de Motion** do Ramon (repositório `ramonrgt/estudio-motion`, página `estudio/index.html`). Cada animação é um objeto com metadados e um `draw(t, r)`: função pura do tempo `t` (segundos) que mexe nos elementos marcados com `data-r` num palco de 1280×720. O motor (curvas `oC`, `oE`, `oB`, ajudantes `T`, `clipR`, `starPath`, `hand`, `rise`...) foi copiado sem mudança; o que mudou:

- a cor de destaque deixou de ser fixa: `LIME` e `ACC_RGB` viram variáveis trocadas pelo palco, e o `html` de cada animação tem o lime (`#B7F34A` e `183,243,74`) trocado pela cor escolhida na hora de abrir;
- o menu, a pilha de camadas e o transporte da página do Estúdio ficaram de fora; no lugar entrou um palco que se monta em qualquer elemento;
- `pad` (que no Estúdio mora na interface) foi trazido para o motor, porque a animação 33 usa.

## Arquivos

| Arquivo | O que é |
|---|---|
| `animacoes.js` | Script clássico com `window.DS_MOTION` (gerado; não editar à mão) |
| `catalogo.md` | As 61 em tabela (gerado) |
| `teste.html` | Grade 1–61, palco 16:9 e seletor de cor |
| `gerar.mjs` + `gerar-motor.js` | Gerador e o motor do palco que ele cola no fim |
| `contato.png` | Folha de contato de 8 animações (conferência) |

## Como atualizar quando o Estúdio ganhar animações

1. Atualize o clone do Estúdio (`git pull` em `C:\Dev\estudio-motion`).
2. Rode, nesta pasta: `node gerar.mjs` (ou `node gerar.mjs CAMINHO\DO\index.html`).
3. Abra `teste.html` e toque as novas. O gerador para com erro se os marcadores do Estúdio (`// ───────── tempo e curvas` e `// ───────── interface`) ou a linha do `LIME` mudarem. Se uma animação nova usar um ajudante que mora na interface do Estúdio (como o `pad`), traga-o para `gerar-motor.js`.

## API

```js
const palco = DS_MOTION.montar(elemento);      // palco 16:9 dentro de qualquer elemento (escala junto com a largura)
palco.tocar(37, { loop: true, velocidade: 1, cor: '#FF5A5F', pausaFinal: 0.8, aoTerminar(d) {} });
palco.tocar('Price tag swing');                // também por id, nome em português ou termo em inglês
palco.parar();                                 // congela no quadro atual
palco.quadro(1.2);                             // desenha o quadro em 1,2 s (bom para miniatura ou exportar)
palco.cor('#6CC4FF');                          // troca o destaque na hora
palco.destruir();
DS_MOTION.tocar(n, opcoes); DS_MOTION.parar(); // atalhos para o último palco montado
DS_MOTION.animacoes;                           // [{ numero, nome, termo, grupo, duracao, id, faz, quando, dica, layers, html, draw }]
DS_MOTION.buscar(x);                           // objeto da animação ou null
```

- **Cor de destaque:** `opcoes.cor`, senão a variável CSS `--primaria` do elemento, senão lime `#B7F34A`.
- **Fontes:** carregar Inter, Inter Tight, JetBrains Mono e Caveat (Google Fonts), como no `teste.html`.
- **Movimento reduzido:** com `prefers-reduced-motion`, `tocar()` mostra o quadro final parado; `ignorarReducao: true` força tocar.
- **Artifact:** o `animacoes.js` não tem `import`/`export`; pode ir inline num `<script>` da página.
