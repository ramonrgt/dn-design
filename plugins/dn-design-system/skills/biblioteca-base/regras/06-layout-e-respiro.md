# 06 — Layout e respiro

Formato: **regra** · por quê · medida · erro comum.

## Fazer × consultar

**Onde se trabalha e onde se procura são telas diferentes.** <!-- id: respiro-onde-trabalha-onde-procura -->
Formulário e histórico na mesma tela disputam atenção e confundem o que é para fazer agora.
Medida: a tela de **fazer** tem um trabalho, um passo por vez, sem histórico nem busca (no máximo um link "ver os …");
a tela de **consultar** é lista com busca.
Erro comum: formulário de cadastro em cima e tabela de todos os cadastros embaixo.

**Porta de entrada só com dois caminhos de verdade.** <!-- id: respiro-porta-entrada-dois-caminhos -->
Medida: se a área tem mais de um caminho ("Novo" × "Continuar"), abre com cartões de caminho (imagem, uma frase, uma
contagem curta, um botão); com um caminho só, abre direto nele.
Erro comum: tela de escolha com um único botão.

**Consulta é lista de linhas, não grade de cartões.** <!-- id: respiro-consulta-lista-linhas-grade -->
A consulta cresce sem fim; linhas escaneiam melhor.
Medida: busca no topo, filtros por situação com contagem, linhas agrupadas (por mês, da mais nova para a mais antiga);
o que pede ação num grupo à parte no topo. Grade de cartões só para conjunto pequeno e vivo (até ~6 itens).
Erro comum: 200 cartões em grade, sem busca.

**Abrir um item é só leitura.** <!-- id: respiro-abrir-item-leitura -->
Medida: tocar na linha abre o detalhe: o que é, quem fez, quando. Editar é ação explícita, com botão visível.
A mesma coisa nunca é editável em dois lugares.
Erro comum: o mesmo campo editável na lista e na ficha, com valores que divergem.

**O que abre aparece sem rolar.** <!-- id: respiro-abre-aparece-rolar -->
Medida: detalhe, edição ou formulário aberto por toque entra em primeiro plano (no lugar da lista, numa folha ou
diálogo) com o topo dentro da janela, abaixo das barras fixas.
Erro comum: o detalhe abre embaixo de uma lista longa e a pessoa nem percebe que abriu.

## Hierarquia

**Quem olha entende em 2 segundos.** <!-- id: respiro-quem-olha-entende-segundos -->
Medida: principal, apoio e ação diferenciados por tamanho, peso, cor e posição, nessa ordem de preferência.
Erro comum: tudo no mesmo tamanho e peso, separado só por caixas.

**Destaque pelo contraste, não só pelo tamanho.** <!-- id: respiro-destaque-pelo-contraste-pelo -->
Diminuir o secundário costuma funcionar melhor que aumentar o principal.
Medida: texto de apoio em cor mais suave e peso normal; principal em peso 600–700.
Erro comum: título enorme que empurra o conteúdo para fora da tela.

**Rótulo só quando o valor não se explica.** <!-- id: respiro-rotulo-quando-valor-explica -->
"maria@exemplo.com" dispensa o rótulo "E-mail"; "12" precisa de "Itens".
Erro comum: rótulo em cada dado óbvio, dobrando a altura da ficha.

**O essencial no começo e no fim.** <!-- id: respiro-essencial-comeco-fim -->
Medida: estado e ação da vez no topo; total e botão principal no fim.
Erro comum: a ação principal no meio de blocos informativos.

## Cartões

**Pouco cartão, muito respiro.** <!-- id: respiro-pouco-cartao-muito-respiro -->
Caixa em tudo cria ruído e esconde a hierarquia.
Medida: cartão só para o principal ou para o que tem ação; o resto direto no fundo, separado por espaço ou filete de 1 px.
Nunca cartão dentro de cartão.
Erro comum: cada parágrafo dentro de uma caixa com sombra.

**Cartões da mesma fileira são iguais.** <!-- id: respiro-cartoes-mesma-fileira-sao -->
Alturas e larguras diferentes parecem erro e cansam o olho.
Medida: grade de colunas iguais, altura esticada até a maior; a fileira fecha, sem meia fileira vazia.
Erro comum: três cartões de alturas 180, 240 e 300 lado a lado.

**Cartão cheio vira dois iguais, sem perder informação.** <!-- id: respiro-cartao-cheio-vira-dois -->
Medida: um cartão de 300 px de altura vira dois de 150, nunca um de 200 e outro de 100.
Erro comum: cortar informação para caber.

**Cada bloco precisa se pagar.** <!-- id: respiro-cada-bloco-precisa-pagar -->
Medida: para cada bloco, duas perguntas: "é preciso para agir agora?" e "dá para ser menor?". Bloco sem ação não
passa de ¼ da altura da tela.
Erro comum: herói gigante com um número que já aparece abaixo.

**Altura segue o conteúdo.** <!-- id: respiro-altura-segue-conteudo -->
Medida: nada vaza do cartão, nada fica com buraco vazio; meça vazio e cheio.
Erro comum: cartão de altura fixa que corta o texto longo.

## Escala de espaço

**Espaço sempre múltiplo de 4.** <!-- id: respiro-espaco-multiplo -->
Escala fechada dá ritmo e acaba com o "13 px aqui, 15 ali".
Medida: 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64. Valores de 1 e 2 px só em filete e acerto de borda.
Erro comum: valores soltos como 10, 15, 18 espalhados pelo CSS.

**Respiro generoso no computador.** <!-- id: respiro-respiro-generoso-computador -->
Medida (referência): 32 px entre seções, 20 px entre cartões, 20–24 px de recuo interno, 24–32 px de margem da tela.
Cartão pequeno de número pode usar 12/16.
Erro comum: tudo com 8 px, a tela parece apertada e confusa.

**Espaço dentro do grupo menor que entre grupos.** <!-- id: respiro-espaco-dentro-grupo-menor -->
Medida: proporção de pelo menos 1 : 2 (ex.: 8 dentro, 16–24 entre).
Erro comum: espaço igual em tudo; não se vê onde um grupo acaba.

**Raio interno = raio externo − recuo.** <!-- id: respiro-raio-interno-raio-externo -->
Cantos concêntricos parecem paralelos.
Medida: cartão de raio 12 com recuo 4 → peça interna com raio 8 (piso 0).
Erro comum: mesmo raio dentro e fora, criando um canto mais grosso.

**Linha de texto com comprimento legível.** <!-- id: respiro-linha-texto-comprimento-legivel -->
Medida: 45–75 caracteres por linha no texto corrido; colunas largas ganham largura máxima.
Erro comum: parágrafo de 1.800 px de largura num monitor grande.

**Alinhamento ótico acima do matemático.** <!-- id: respiro-alinhamento-otico-acima-matematico -->
Medida: ícone + texto, número + unidade e seta + rótulo conferidos ampliados; desvio visual de no máximo 1 px.
Erro comum: ícone "centralizado" pelo número que parece caído.

**Nada cortado, sobreposto, encostado ou com rolagem lateral.** <!-- id: respiro-nada-cortado-sobreposto-encostado -->
Medida: confira 375, 768, 1024, 1280, 1440 e 1920 px, vazio e cheio; nenhum elemento com largura de rolagem maior
que a largura visível.
Erro comum: testar só com dado curto e só numa largura.

**Menu se adapta à largura.** <!-- id: respiro-menu-adapta-largura -->
Medida: abaixo de ~1280 px o menu lateral recolhe; abaixo de 768 px vale a regra do celular (07).
Erro comum: menu de seis itens espremido numa linha a 1024 px.

**Layout primeiro, imagem depois: o lugar da imagem diz o que vai nele.** <!-- id: respiro-lugar-imagem-diz-o-que-e -->
Medida: a tela nasce com os lugares das imagens vazios e marcados com o tamanho; cada lugar traz escrito o que é a imagem
("um homem jogando tênis, visto de lado, no momento da batida"), o papel dela na tela ("chama a atenção para o título") e
o movimento, se tiver. As imagens só são geradas depois do ok no layout, a partir desse texto, no tamanho do lugar e no
estilo das imagens do design system.
Erro comum: caixa cinza escrito "imagem", ou gerar as imagens antes de a pessoa aprovar a tela.
