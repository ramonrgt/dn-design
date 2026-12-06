# 01 — UX: as heurísticas de Nielsen e as leis de UX

Regras para a tela fazer sentido na primeira vez e não atrapalhar quem usa todo dia.
Formato: **regra** · por quê · medida (quando houver) · erro comum.

## As 10 heurísticas, aplicadas

**1. Mostre sempre o estado do sistema.** <!-- id: ux-mostre-estado-sistema -->
Quem não vê o que aconteceu clica de novo ou desiste.
Medida: retorno visual do clique em até 100 ms; situação de cada item numa pílula com cor e palavra.
Erro comum: salvar sem nenhum sinal; a pessoa salva três vezes.

**2. Fale a língua de quem usa.** <!-- id: ux-fale-lingua-quem-usa -->
Palavra de sistema obriga a traduzir antes de agir.
Erro comum: "Registro persistido com sucesso" em vez de "Pedido salvo".

**3. Dê controle e saída.** <!-- id: ux-controle-saida -->
Quem entra num caminho errado precisa voltar sem perder o que fez.
Medida: Voltar sempre no mesmo lugar (em cima, à esquerda, com o nome do lugar de destino); Cancelar antes de gravar;
desfazer por 5–10 s depois de ações reversíveis.
Erro comum: fluxo de vários passos sem Voltar, ou Voltar que apaga o que já foi preenchido.

**4. Seja consistente.** <!-- id: ux-seja-consistente -->
A mesma função com a mesma cara deixa a pessoa aprender uma vez só.
Medida: mesmo componente, mesma cor e mesma posição para a mesma função em todas as telas.
Erro comum: o botão de salvar à direita numa tela e à esquerda na outra.

**5. Previna o erro antes de explicá-lo.** <!-- id: ux-previna-erro-antes-explica -->
Erro evitado custa menos que erro bem explicado.
Medida: máscara, unidade colada, limite no campo, botão que só acende com tudo pronto, confirmação no que não se desfaz.
Erro comum: aceitar "12,5,0" num campo de valor e só reclamar depois de enviar.

**6. Mostre as opções; não peça para lembrar.** <!-- id: ux-mostre-opcoes-peca-lembrar -->
Memória é o recurso mais fraco de quem está trabalhando.
Medida: escolher tocando numa lista visível; dado já conhecido vem preenchido.
Erro comum: pedir para digitar um código que estava na tela anterior.

**7. Dê atalho para quem usa muito.** <!-- id: ux-atalho-quem-usa-muito -->
Quem repete a tarefa todo dia quer menos passos, sem esconder o caminho de quem está começando.
Medida: atalho que entra direto no passo certo, já preenchido; teclado (Enter, Esc, busca rápida) e leitor de código no
lugar de digitar.
Erro comum: atalho que só existe no teclado e não aparece em lugar nenhum.

**8. Mostre só o que serve para este passo.** <!-- id: ux-mostre-serve-este-passo -->
Cada elemento a mais disputa atenção com o que importa.
Medida: se a tela pede mais de uma decisão ao mesmo tempo, ela vira duas telas.
Erro comum: histórico, filtros e formulário de cadastro na mesma tela.

**9. Erro que se entende e que tem saída.** <!-- id: ux-erro-entende-tem-saida -->
Mensagem sem saída deixa a pessoa parada.
Medida: o quê, por quê, o que fazer e um botão que leva ao lugar de corrigir (detalhe em 04).
Erro comum: "Erro 500" ou "Algo deu errado" sozinho.

**10. Ajuda no lugar, não num manual.** <!-- id: ux-ajuda-lugar-num-manual -->
Ninguém abre o manual no meio da tarefa.
Medida: frase curta sob o rótulo, ou um "?" ao lado do valor que explica de onde ele vem.
Erro comum: link "Ajuda" no rodapé apontando para um PDF de 40 páginas.

## Leis de UX

**Fitts — alvo grande e perto.** <!-- id: ux-fitts-alvo-grande-perto -->
Quanto menor e mais longe o alvo, mais lento e mais erro.
Medida: alvo de toque de 44 × 44 px no mínimo; ação principal onde o dedo ou o olhar termina (rodapé à direita no
computador, fixa embaixo no celular).
Erro comum: ícone de 16 px como única forma de excluir uma linha.

**Hick — menos opções por vez.** <!-- id: ux-hick-menos-opcoes-vez -->
O tempo de decidir cresce com o número de escolhas.
Medida: até 5–7 opções visíveis num menu; o resto agrupado; uma decisão por tela.
Erro comum: barra com 12 botões do mesmo peso.

**Jakob — use o padrão que a pessoa já conhece.** <!-- id: ux-jakob-use-padrao-pessoa -->
Ela passa a maior parte do tempo em outros produtos e traz o hábito de lá.
Medida: busca no topo, logo leva ao início, X fecha, Esc cancela, carrinho e perfil onde todo mundo põe.
Erro comum: inventar um controle novo para uma escolha simples.

**Miller e agrupamento — quebre em blocos.** <!-- id: ux-miller-agrupamento-quebre-blocos -->
A memória de curto prazo guarda poucos itens de uma vez.
Medida: faixa de até 4 números; grupos de 3–5 campos; listas longas agrupadas (por mês, por situação).
Erro comum: telefone, CPF ou código longo mostrado sem separação.

**Proximidade — junte o que é relacionado.** <!-- id: ux-proximidade-junte-relacionado -->
O olho entende como grupo o que está perto.
Medida: espaço dentro do grupo menor que o espaço entre grupos (ex.: 8 dentro, 24 entre); rótulo colado ao valor;
o que falta colado ao botão.
Erro comum: rótulo a meia distância entre dois campos, sem dizer de qual é.

**Região comum — agrupe com fundo leve ou filete.** <!-- id: ux-regiao-comum-agrupe-fundo -->
Uma borda ou um fundo sutil diz "isto é um bloco" sem criar mais uma caixa.
Erro comum: resolver todo agrupamento com um cartão novo, até sobrar cartão dentro de cartão.

**Doherty — o sistema responde em até 400 ms.** <!-- id: ux-doherty-sistema-responde-ate -->
Acima disso a pessoa perde o ritmo e desconfia.
Medida: 400 ms é o teto da resposta, não da animação (que fica em 150–300 ms); passou disso, indicador (ver 02).
Erro comum: animação de 600 ms "para parecer suave" em todo clique.

**Von Restorff — destaque o que importa, só ele.** <!-- id: ux-von-restorff-destaque-importa -->
O diferente é lembrado; se tudo é diferente, nada é.
Medida: um elemento de destaque por área (o botão principal, o alerta da vez).
Erro comum: três botões coloridos lado a lado.

**Posição serial — o essencial no começo e no fim.** <!-- id: ux-posicao-serial-essencial-comeco -->
Começo e fim da tela ou da lista são o que fica na memória.
Erro comum: o total de uma compra no meio da tela, entre itens secundários.

**Pico-fim — capriche no fim do fluxo.** <!-- id: ux-pico-fim-capriche-fim -->
A pessoa julga a experiência pelo momento mais forte e pelo final.
Medida: ao terminar, confirmação do que foi feito e do próximo passo ("Ir para X agora" / "Deixar para depois").
Erro comum: terminar o fluxo e cair numa tela em branco ou numa lista sem retorno.

**Gradiente de objetivo — mostre que falta pouco.** <!-- id: ux-gradiente-objetivo-mostre-falta -->
Quem vê o fim perto acelera e não desiste.
Medida: indicador de passos com o passo atual marcado ("Passo 3 de 5").
Erro comum: formulário longo sem nenhuma noção de quanto falta.

**Tesler — o sistema faz a parte difícil.** <!-- id: ux-tesler-sistema-faz-parte -->
A complexidade não some; alguém paga. Que seja o sistema.
Medida: soma, cálculo, conferência e formatação são do sistema, nunca da pessoa.
Erro comum: pedir para a pessoa calcular o total e digitar.

**Padrão bem escolhido — a melhor opção já vem marcada.** <!-- id: ux-padrao-bem-escolhido-melhor -->
Quase todo mundo fica com o padrão; que ele seja o certo.
Exceção: o que a pessoa **afirma** (contagem, conferência, assinatura, aceite) nasce vazio, senão ela confirma sem olhar.
Erro comum: caixa de aceite já marcada.

**Revelação progressiva — avançado só quando precisar.** <!-- id: ux-revelacao-progressiva-avancado-quando -->
Esconder o raro deixa o comum mais claro.
Medida: esconde só o opcional, nunca a ação; o que abre tem seta ou sinal de que abre.
Erro comum: o botão de salvar dentro de um acordeão fechado.

## Conferência rápida

- Dá para dizer o que a tela faz em uma frase? Se precisa de "e", talvez sejam duas telas.
- Quem nunca viu a tela acha a ação principal em 2 segundos?
- Todo clique tem resposta visível? Todo erro tem saída?
