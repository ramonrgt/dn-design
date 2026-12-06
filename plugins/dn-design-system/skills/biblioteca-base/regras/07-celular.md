# 07 — Celular

Vale abaixo de 768 px e, ali, por cima das regras de cartão e respiro do computador.
Formato: **regra** · por quê · medida · erro comum.

## Estrutura

**Celular tem layout próprio.** <!-- id: celular-celular-tem-layout-proprio -->
O computador empilhado numa coluna vira rolagem sem fim.
Medida: desenhe o celular a partir da tarefa, não da tela grande; meça a 375 × 812.
Erro comum: os blocos do computador um embaixo do outro, com 4.000 px de altura.

**No máximo 2 telas de rolagem.** <!-- id: celular-maximo-telas-rolagem -->
Medida: cerca de 1.600 px a 375 × 812, vazio e cheio (lista que cresce sem fim não conta: conta o que vem antes dela).
Erro comum: rolar três telas para achar o botão de salvar.

**O que pede ação na primeira tela.** <!-- id: celular-pede-acao-primeira-tela -->
Medida: estado, número principal e o começo da ação antes de 812 px.
Erro comum: descrição da página e números de apoio ocupando a primeira tela inteira.

**Abas no lugar de seções empilhadas.** <!-- id: celular-abas-lugar-secoes-empilhadas -->
Medida: 2 a 4 abas no topo, rótulo de uma palavra e contagem; a tela abre na aba que pede ação; se não couberem,
agrupam num menu, nunca rolam de lado.
Erro comum: barra de abas que rola de lado e esconde a última.

**Lista no lugar de cartão.** <!-- id: celular-lista-lugar-cartao -->
Medida: cada item é uma linha de até 2 alturas (título e uma frase), com a seta ou a ação à direita.
Erro comum: coluna de cartões grandes, um por item.

**Fundo, filete e linha; quase nenhum cartão.** <!-- id: celular-fundo-filete-linha-quase -->
Medida: bloco com borda e fundo próprio só para o que se preenche (campo) ou o que se destaca (um valor, um alerta).
Erro comum: "quadradão" com sombra em tudo.

**Detalhe numa folha que sobe de baixo.** <!-- id: celular-detalhe-numa-folha-sobe -->
Medida: tocar na linha abre a folha; entra em 200–300 ms; fecha arrastando para baixo, no X ou tocando fora.
Erro comum: cartão que cresce no meio da página e empurra a lista.

**Números numa faixa.** <!-- id: celular-numeros-numa-faixa -->
Medida: até 4 números numa linha, separados por filete; rótulo pequeno em cima, valor colado à unidade; se não couber,
quebra em duas linhas.
Erro comum: um cartão grande por número.

**Uma informação, um lugar.** <!-- id: celular-informacao-lugar -->
Medida: estado na pílula, número no indicador, o que fazer numa frase, o que é no rótulo; nada se repete.
Erro comum: a mesma data no topo, no cartão e no rodapé.

**Só o que se faz no celular.** <!-- id: celular-faz-celular -->
Medida: trabalho de computador (relatório, configuração, histórico antigo) vai para o menu "⋯" do topo.
Antes de tirar algo, pergunte a quem decide: nunca corte calado.
Erro comum: tirar uma função do celular sem avisar ninguém.

## Nunca

**Nada de rolagem lateral.** <!-- id: celular-nada-rolagem-lateral -->
Rolagem lateral esconde informação e briga com o gesto de voltar.
Medida: o que não cabe quebra linha, agrupa, esconde coluna menos importante ou empilha; prova: largura de rolagem ≤
largura visível em todo elemento.
Erro comum: tabela larga que rola de lado no celular.

**Nada cortado, sobreposto ou encostado.** <!-- id: celular-nada-cortado-sobreposto-ou -->
Medida: texto longo quebra ou abrevia com o inteiro no detalhe; nada encosta na borda (margem de 16 px); nada fica atrás
de barra fixa ou do recorte da tela.
Erro comum: botão fixo cobrindo o último item da lista.

**Barra horizontal com várias datas não entra no celular.** <!-- id: celular-barra-horizontal-varias-datas -->
As datas se soltam e a tela parece quebrada.
Medida: prazo ou progresso vira **anel** (número do momento no miolo, zonas de cor em ordem, frase do que fazer ao lado);
etapas viram **degraus** em lista vertical (feito, agora, futuro, alvo).
Erro comum: linha do tempo horizontal com datas sobrepostas.

## Toque

**Alvo de toque de 44 × 44 px no mínimo.** <!-- id: celular-alvo-toque-px-minimo -->
Dedo erra mais que mouse.
Medida: o desenho pode ser menor (botão de linha de 32 px) com a área de toque estendida a 44 px, invisível; pelo menos
8 px entre alvos vizinhos.
Erro comum: ícones de 20 px colados uns nos outros.

**Botão principal fixo embaixo, ao alcance do polegar.** <!-- id: celular-botao-principal-fixo-embaixo -->
Medida: um só, largura cheia, 48 px de altura, acima da área segura do sistema; os outros ficam na linha ou na folha.
Erro comum: botão principal no topo da tela, onde o polegar não alcança.

**Escolha de item com a cara do item.** <!-- id: celular-escolha-item-cara-item -->
Medida: campo que mostra o item escolhido como ele aparece na lista; tocar abre a folha com as opções.
Erro comum: seletor nativo só com o nome, quando o item tem foto e situação.

**Gesto sempre tem alternativa visível.** <!-- id: celular-gesto-tem-alternativa-visivel -->
Medida: arrastar para apagar também tem botão; pinçar para zoom também tem controle.
Erro comum: ação que só existe por gesto escondido.

**Nunca bloquear o zoom da página.** <!-- id: celular-nunca-bloquear-zoom-pagina -->
Erro comum: viewport com zoom desligado, quem enxerga pouco não consegue ler.

**Teclado certo e campo visível ao digitar.** <!-- id: celular-teclado-certo-campo-visivel -->
Medida: teclado numérico para número; o campo em foco sobe acima do teclado.
Erro comum: teclado cobrindo o campo e o botão.

## Respiro do celular

**Respiro próprio, menor que o do computador.** <!-- id: celular-respiro-proprio-menor-computador -->
Medida (referência): margem da tela 16 px, 12 px entre itens, 16 px de recuo interno, 20 px entre seções.
Linhas de lista com título de 14 px e apoio de 12 px; topo de 56 px.
Erro comum: usar 32 px entre seções no celular e gastar meia tela em espaço.

## Conferência

- Meça a altura total a 375 × 812, vazio e cheio.
- Confira a largura de rolagem em 375 e 768.
- Toque em cada alvo pelo ponto real e confira se acerta o elemento certo.
- Mande a imagem do tamanho da tela (375 × 812), não da página inteira: a página inteira põe o fixo no meio e parece defeito.
