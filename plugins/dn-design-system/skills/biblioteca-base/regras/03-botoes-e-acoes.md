# 03 — Botões e ações

Formato: **regra** · por quê · medida · erro comum.

## Tipos de botão

| Tipo | Uso |
|---|---|
| Principal | A ação que conclui o passo. Um por área. Cor de destaque, preenchido. |
| Secundário | Ação útil, mas não a principal (Pré-visualizar, Salvar rascunho). Contorno ou fundo neutro. |
| Fantasma / texto | Ação de baixa importância (Cancelar, Ver mais). Sem fundo. |
| Perigo | Ação que apaga ou desfaz algo importante. Vermelho, separado dos outros. |
| Ícone | Ação repetida em linha (editar, abrir). Sempre com nome acessível e dica ao passar o mouse. |

**Um botão principal por área.** <!-- id: botao-botao-principal-area -->
Dois destaques competem e a pessoa hesita.
Medida: um preenchido com a cor de destaque por tela ou por passo; os outros são secundário ou fantasma.
Erro comum: "Salvar" e "Enviar" com o mesmo peso lado a lado.

**O botão diz o efeito, com verbo.** <!-- id: botao-botao-diz-efeito-verbo -->
A pessoa precisa saber o que vai acontecer antes de clicar.
Medida: verbo + objeto, até ~16 caracteres ("Salvar pedido", "Imprimir 3").
Erro comum: "OK", "Confirmar", "Prosseguir".

**Ordem previsível.** <!-- id: botao-ordem-previsivel -->
Botão no mesmo lugar em toda tela vira hábito.
Medida: principal no fim do fluxo de leitura (rodapé à direita no computador, fixo embaixo no celular); Cancelar ao lado,
antes dele; Voltar em cima à esquerda, com o nome do destino ("← Pedidos").
Erro comum: trocar a ordem de Cancelar e Salvar entre telas.

**Ações na ordem em que acontecem.** <!-- id: botao-acoes-ordem-acontecem -->
O que vem primeiro fica antes do que vem depois.
Erro comum: "Enviar" acima de "Revisar" quando revisar vem antes.

**Excluir fica longe das ações comuns.** <!-- id: botao-excluir-fica-longe-acoes -->
Clique errado num botão destrutivo custa caro.
Medida: canto oposto ou menu de mais ações; estilo de perigo; confirmação que diz o que some.
Erro comum: Excluir colado ao Salvar, com o mesmo estilo.

## Tamanho

**Botão tem tamanho padrão e não estica.** <!-- id: botao-botao-tem-tamanho-padrao -->
Botões de largura variável deixam a tela irregular e o principal perde força.
Medida: principal com 168 px de largura; botão de linha com 96 px no mínimo; altura de 40 px no computador e área de
toque de 44 px no celular. Botão fixo do celular é a exceção: largura cheia, 48 px de altura.
Erro comum: botão que ocupa a largura do cartão porque ninguém definiu largura.

**O texto nunca passa do botão.** <!-- id: botao-texto-nunca-passa-botao -->
Texto cortado, em duas linhas ou com fonte menor parece defeito.
Medida: não coube, reescreva mais curto; não use reticências, não diminua a fonte, não quebre linha.
Erro comum: "Imprimir as etiquetas marcadas" estourando o botão.

## Estados

**Todo botão tem todos os estados.** <!-- id: botao-todo-botao-tem-todos -->
Cada tela inventar o seu comportamento gera inconsistência.
Medida: descansando, mouse em cima (só em aparelho com mouse), foco visível, apertado, carregando, desativado.
Erro comum: foco removido sem substituto; quem usa teclado se perde.

**Botão desativado explica por quê.** <!-- id: botao-botao-desativado-explica -->
Botão apagado sem motivo parece quebrado.
Medida: aviso colado ao botão (âmbar, uma linha) com a lista do que falta e um link "ir ao campo"; o mesmo texto
aparece ao tocar no botão; visível sem rolar.
Erro comum: botão cinza e nenhuma pista do que falta preencher.

**Clique dá retorno na hora.** <!-- id: botao-clique-retorno-hora -->
Sem retorno, a pessoa clica de novo.
Medida: estado apertado em até 100 ms (ex.: escala 0,97); spinner dentro do botão se for ao servidor; bloqueio de
clique duplo enquanto processa.
Erro comum: pedido gravado duas vezes por clique duplo.

## Confirmação e desfazer

**Ação que dispara outra pede confirmação.** <!-- id: botao-acao-dispara-outra-pede -->
Quando um clique gera efeitos em cadeia (enviar e-mail, cobrar, mover para outra etapa), a pessoa precisa ver tudo antes.
Medida: diálogo próprio que lista o que vai acontecer; botão do diálogo repete o verbo ("Enviar 12 e-mails"); Cancelar
é o foco inicial quando a ação é perigosa.
Erro comum: diálogo "Tem certeza?" com "Sim / Não", sem dizer o que acontece.

**Ação que não se desfaz diz isso.** <!-- id: botao-acao-desfaz-diz-isso -->
A pessoa decide melhor sabendo que não tem volta.
Medida: frase explícita no diálogo ("Isto não pode ser desfeito"); para apagar muita coisa, pedir para digitar o nome
ou a quantidade.
Erro comum: excluir sem aviso nenhum.

**Desfazer é melhor que confirmar quando dá.** <!-- id: botao-desfazer-melhor-confirmar-quando -->
Confirmação demais vira clique automático; desfazer protege sem atrasar.
Medida: ação reversível executa na hora e mostra "Desfazer" por 5–10 s.
Erro comum: pedir confirmação para arquivar um item que se desarquiva com um clique.

**Fim de fluxo diz o que foi feito e o próximo passo.** <!-- id: botao-fim-fluxo-diz-foi -->
Fechar bem dá confiança e encaminha.
Medida: mensagem ou diálogo curto ("Pedido salvo") com o próximo passo ("Ir para entrega" / "Depois").
Erro comum: voltar para a lista sem nenhuma confirmação.

## Botão ou link

**Ação é botão; navegação é link.** <!-- id: botao-acao-botao-navegacao-link -->
Leitor de tela, teclado e "abrir em nova aba" dependem disso.
Erro comum: elemento genérico com clique que não recebe foco nem funciona com Enter.

**Menu e painel abrem no clique, não ao passar o mouse.** <!-- id: botao-menu-painel-abrem-clique -->
Abrir sozinho atrapalha e não funciona no toque.
Erro comum: menu que some quando o mouse escapa um pixel.
