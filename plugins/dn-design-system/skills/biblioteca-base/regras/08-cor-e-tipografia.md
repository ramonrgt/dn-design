# 08 — Cor e tipografia

Formato: **regra** · por quê · medida · erro comum.

## Tokens

**Toda cor, fonte, espaço, raio e duração sai de um token.** <!-- id: cor-toda-cor-fonte-espaco -->
Valor solto no código é o começo de dez cinzas parecidos.
Medida: tokens com nome pela função (fundo, superfície, texto, texto-apoio, borda, destaque, sucesso, atenção, erro,
informação), não pela cor ("azul-2").
Erro comum: hexadecimal escrito direto no componente.

**Forma separada da cor.** <!-- id: cor-forma-separada-cor -->
O componente precisa funcionar em outro tema e em outra marca sem ser redesenhado.
Medida: o componente usa só tokens; trocar o tema troca os valores dos tokens, não o componente. Desenhe primeiro em
tons de cinza; a hierarquia tem de funcionar sem cor.
Erro comum: componente que só fica legível na cor original da marca.

**Nada inventado que já exista.** <!-- id: cor-nada-inventado-ja-exista -->
Medida: antes de criar um token ou componente, procure o que o design system já tem.
Erro comum: um "cinza-claro-novo" quase igual ao que já existia.

## Cor

**Cor pela função.** <!-- id: cor-cor-pela-funcao -->
Medida: destaque para a ação principal e o que é marca; verde sucesso, âmbar atenção, vermelho só erro e perigo;
neutros para o resto. Uma cor, um significado, em todas as telas.
Erro comum: vermelho como cor decorativa de seção.

**Neutros são a maior parte.** <!-- id: cor-neutros-sao-maior-parte -->
Muita cor cansa e tira força do destaque.
Medida (referência): cerca de 70% neutros, o destaque em pequenas áreas.
Erro comum: cada bloco com uma cor diferente.

**Destaque nunca vira fundo.** <!-- id: cor-destaque-nunca-vira-fundo -->
A cor de destaque perde a força quando cobre áreas grandes, e o texto sobre ela costuma perder contraste.
Medida: destaque em botão principal, ícone, número bom, linha fina, indicador; fundo de tela e de área é neutro.
Erro comum: seção inteira pintada com a cor de destaque.

**Cor nunca fala sozinha.** <!-- id: cor-cor-nunca-fala-sozinha -->
Cerca de 1 em cada 12 homens tem alguma deficiência de visão de cor.
Medida: estado sempre com palavra, ícone, traço ou posição além da cor.
Erro comum: lista com bolinhas verde e vermelha e nenhum texto.

**Contraste AA.** <!-- id: cor-contraste-aa -->
Medida: 4,5 : 1 para texto normal; 3 : 1 para texto grande (24 px, ou 19 px em negrito), ícone, borda de campo,
indicador de estado e anel de foco. Medir sobre o fundo real (inclusive vidro e imagem).
Erro comum: texto cinza-claro em fundo branco "porque é elegante".

**Cada cor com escala.** <!-- id: cor-cada-cor-escala -->
Medida: 5–9 tons por cor (do fundo suave ao texto forte); fundo suave para pílula, tom forte para texto e ícone.
Erro comum: uma única versão de cada cor, usada em tudo.

**Tema escuro não é inversão.** <!-- id: cor-tema-escuro-inversao -->
Medida: profundidade por degraus de superfície (mais clara = mais à frente), não por sombra; texto em quase-branco,
não branco puro; cores de estado ajustadas para o contraste no escuro.
Erro comum: preto puro com branco puro e sombras que não aparecem.

## Tipografia

**Escala de texto fechada, de razão áurea.** <!-- id: cor-escala-texto-fechada-razao -->
Escala fechada evita tamanhos soltos e dá ritmo.
Medida: 12 · 14 · 16 · 20 · 26 · 42 (os degraus de título seguem a razão ~1,618: 16 → 26 → 42).
Piso de 10–12 px só em rótulo curto. O projeto pode ter a sua escala, mas fechada e em token.
Erro comum: 13, 15, 17, 18 e 22 na mesma tela.

**Poucos tamanhos e pesos por tela.** <!-- id: cor-poucos-tamanhos-pesos-tela -->
Medida: até 3–4 tamanhos e 2–3 pesos (regular, médio ou seminegrito, negrito).
Erro comum: seis tamanhos para criar hierarquia que espaço e cor resolveriam.

**Entrelinha pelo uso.** <!-- id: cor-entrelinha-pelo-uso -->
Medida: 1,5 no texto corrido; ~1,2 no título e no número grande.
Erro comum: título de 42 px com entrelinha 1,5, linhas soltas demais.

**Número em algarismos de largura igual em coluna e comparação.** <!-- id: cor-numero-algarismos-largura-igual -->
Medida: algarismos tabulares em tabela, total e cronômetro; alinhados à direita.
Erro comum: coluna de valores que "dança" porque o 1 é mais estreito.

**Uma família para a interface, no máximo uma de apoio.** <!-- id: cor-familia-interface-maximo-apoio -->
Medida: uma sem serifa para tudo; uma monoespaçada só para código ou dado técnico; carregar só os pesos usados.
Erro comum: três famílias e oito pesos carregados para usar dois.

**Título sem viúva.** <!-- id: cor-titulo-viuva -->
Medida: título e chamada com quebra equilibrada; nenhuma palavra sozinha na última linha.
Erro comum: título de duas linhas com uma palavra na segunda.

**Texto de apoio menor e mais suave, não mais claro que o contraste permite.** <!-- id: cor-texto-apoio-menor-suave -->
Medida: apoio um degrau abaixo e na cor de texto-apoio, ainda com 4,5 : 1.
Erro comum: apoio tão claro que some.

**Na tela de trabalho, texto menor que na entrada.** <!-- id: cor-tela-trabalho-texto-menor -->
Medida: número grande só no destaque; no trabalho do dia a dia, corpo de 14–16 px.
Erro comum: número de 42 px em toda linha de uma lista.
