# 10 — Gráficos, KPI e desempenho da tela

Formato: **regra** · por quê · medida · erro comum.

## Gráficos e KPI

**Tela de desempenho começa por KPI e gráfico, não por tabela.** <!-- id: grafico-tela-desempenho-comeca-kpi -->
"Vai bem?", "se paga?" e "quem rende mais?" se respondem num olhar, não lendo linhas de números.
Medida: no topo, até 4 KPIs com um desenho pequeno (tendência, meta); abaixo, os gráficos; o número exato fica no
rótulo, na dica ao tocar ou no detalhe.
Erro comum: tela de análise que abre numa tabela de 40 linhas de valores.

**A forma do gráfico vem da pergunta.** <!-- id: grafico-forma-grafico-vem-pergunta -->
Medida: evolução no tempo → linha; comparar categorias → barras (horizontais se os nomes forem longos); parte de um
todo com poucas partes → barra empilhada ou rosca de até 4–5 fatias; distribuição → histograma; meta → barra com marca.
Erro comum: pizza com 12 fatias.

**Cor pela função, não por enfeite.** <!-- id: grafico-cor-pela-funcao-enfeite -->
Medida: uma cor principal para a série que importa; o resto em neutro; cores de estado (verde, âmbar, vermelho)
só quando a série é estado; mesma métrica, mesma cor em todos os gráficos.
Erro comum: arco-íris de cores sem significado.

**Paleta conferida.** <!-- id: grafico-paleta-conferida -->
Medida: séries distinguíveis por quem não vê cor (confira com simulador); contraste de 3 : 1 da marca com o fundo;
no máximo 5–6 cores numa visualização.
Erro comum: verde e vermelho como única diferença entre duas séries.

**Marcas finas, dado em primeiro plano.** <!-- id: grafico-marcas-finas-dado-primeiro -->
Medida: linhas de grade leves ou ausentes; eixo começa em zero em barra; rótulo direto na série em vez de legenda
distante.
Erro comum: grade forte, sombra 3D e legenda longe do gráfico.

**Número com unidade e período.** <!-- id: grafico-numero-unidade-periodo -->
Medida: "R$ 12,4 mil · nov", "+8% vs. out"; variação com seta e palavra, não só cor.
Erro comum: KPI "12.400" sem dizer o quê nem quando.

**Gráfico acessível.** <!-- id: grafico-grafico-acessivel -->
Medida: título que diz a conclusão; tabela equivalente para leitor de tela (pode ser oculta); dica ao tocar com o valor exato.
Erro comum: gráfico em imagem sem texto alternativo.

**Gráfico no celular.** <!-- id: grafico-grafico-celular -->
Medida: largura cheia, poucos pontos no eixo, toque mostra o valor; prazo e progresso viram anel, não barra com datas.
Erro comum: gráfico do computador encolhido até os rótulos se sobreporem.

**Estado vazio e pouco dado.** <!-- id: grafico-estado-vazio-pouco-dado -->
Medida: sem dado, frase do porquê; com 1–2 pontos, mostre o número em vez de um gráfico vazio.
Erro comum: eixo e grade desenhados sem nenhum dado.

## Desempenho da tela (checklist)

**A tela é rápida para quem usa, não para quem testa no computador bom.** <!-- id: grafico-tela-rapida-quem-usa -->
Medida: teste com rede "Slow 4G" e processador 4× mais lento; resposta em até 400 ms; nenhum quadro travado ao rolar.

- [ ] Indicador de espera pela régua de carregamento (02); nada pisca, nada passa de 20 s sem etapas.
- [ ] Imagem em formato moderno (WebP ou AVIF; SVG para traço), com largura e altura declaradas para a tela não pular.
- [ ] Ilustração de até ~150 KB; imagem fora da tela com carregamento preguiçoso; a imagem principal com prioridade.
- [ ] Fontes: só os pesos usados, com troca sem tela em branco.
- [ ] Busca e autocompletar esperam ~300 ms depois da última tecla antes de buscar.
- [ ] Lista longa paginada ou virtualizada (acima de ~50–100 linhas visíveis).
- [ ] Buscar só os campos usados; sem uma requisição por linha; requisições independentes em paralelo.
- [ ] Tempo limite em toda chamada externa, com mensagem e "Tentar de novo".
- [ ] Sem chamada duplicada ao abrir a tela; dado já carregado é reaproveitado.
- [ ] Atualização otimista só em preferência sem efeito importante (filtro, ordem, aba, tema), com volta atrás e aviso;
      nunca em ato que grava decisão ou dinheiro: esse espera a confirmação do servidor.
- [ ] Nenhuma leitura de medida do layout dentro do desenho da tela; leituras e escritas agrupadas.
- [ ] Movimento só em transform e opacity (09).
- [ ] Script de terceiros carregado depois que a tela fica usável.
- [ ] Estado da tela na URL (filtro, aba, página) para recarregar e compartilhar sem perder o lugar.

**Não reimplemente o que a plataforma já dá.** <!-- id: grafico-reimplemente-plataforma-ja -->
Medida: compressão, cache de arquivo estático, divisão do código e CDN costumam vir prontos; meça antes de otimizar.
Erro comum: cache caseiro que serve dado velho.

**Meça, não adivinhe.** <!-- id: grafico-meca-adivinhe -->
Medida: tempo até o conteúdo principal aparecer, quanto a tela pula durante o carregamento, tempo de resposta ao toque;
compare antes e depois de cada mudança.
Erro comum: "parece mais rápido" sem número.
