# 09 — Movimento

Formato: **regra** · por quê · medida · erro comum.

## Quando animar

**Anime para explicar, não para enfeitar.** <!-- id: mov-anime-explicar-enfeitar -->
Movimento bom mostra de onde algo veio, para onde foi ou que algo mudou.
Medida: antes de animar, responda "o que este movimento conta?"; sem resposta, não anime.
Erro comum: tudo entrando com efeito só porque dá.

**Quanto mais frequente a ação, menos animação.** <!-- id: mov-quanto-frequente-acao-menos -->
O que se faz cem vezes por dia não pode atrasar.
Medida: ação de teclado e atalho sem animação; ação diária com resposta curta (100–160 ms); o que é raro (primeiro
acesso, conclusão de um fluxo) pode ter um momento mais marcante.
Erro comum: lista que anima cada linha toda vez que se filtra.

**Um movimento suave por área.** <!-- id: mov-movimento-suave-area -->
Vários movimentos juntos brigam pela atenção.
Medida: um detalhe por área de atenção (entrada dos blocos, número que conta, barra que enche, ícone que reage ao
toque, brilho discreto no destaque).
Erro comum: ícone pulsando, cartão balançando e fundo animado na mesma tela.

## Duração e curva

**Duração curta.** <!-- id: mov-duracao-curta -->
Medida: retorno de clique 100–160 ms; dica e menu pequeno 125–200 ms; lista suspensa 150–250 ms; diálogo e folha
200–300 ms. Movimento de interface fica abaixo de 300 ms; acima disso, só transição grande e rara.
Erro comum: diálogo de 600 ms que faz a interface parecer lenta.

**Saída mais rápida que entrada.** <!-- id: mov-saida-rapida-entrada -->
Quem fecha já decidiu; esperar a saída é atraso.
Medida: saída com cerca de 2/3 da entrada (ex.: entra em 240 ms, sai em 160 ms).
Erro comum: fechar um diálogo com a mesma animação lenta da abertura.

**Curva que começa rápido.** <!-- id: mov-curva-comeca-rapido -->
Movimento que começa devagar parece não ter respondido.
Medida: entrada e resposta com desaceleração (ease-out); movimento na tela de um ponto a outro com ease-in-out;
nunca ease-in em interface. Defina as curvas como tokens.
Erro comum: lista suspensa com ease-in que parece atrasada.

**Nada nasce do zero.** <!-- id: mov-nada-nasce-zero -->
Medida: entrada de escala a partir de ~0,95 com opacidade, nunca de 0; o elemento cresce a partir de onde foi acionado
(origem da transformação no gatilho).
Erro comum: menu que "explode" do centro da tela em vez de sair do botão.

## Interromper

**Movimento pode ser interrompido.** <!-- id: mov-movimento-pode-ser-interrompido -->
A pessoa muda de ideia no meio; a interface tem de acompanhar.
Medida: use transição (que parte do estado atual) para interação, não animação de quadros fixos; clicar de novo no
meio inverte a partir de onde está.
Erro comum: abrir e fechar rápido e o painel terminar a animação inteira antes de voltar.

**Movimento nunca bloqueia a ação.** <!-- id: mov-movimento-nunca-bloqueia-acao -->
Medida: a próxima ação funciona durante a animação; nada espera a animação terminar para aceitar clique.
Erro comum: botão que só responde depois que a entrada da tela acaba.

## Acessibilidade

**Tudo respeita prefers-reduced-motion.** <!-- id: mov-tudo-respeita-prefers-reduced -->
Movimento pode causar enjoo e distrair quem tem dificuldade de atenção.
Medida: com a preferência ligada, sem deslocamento, escala ou laço; fica só troca de opacidade curta (até ~180 ms) ou
nada. Laço decorativo para. Exceção: o indicador de carregando continua girando, devagar (2 s ou mais por volta), porque
diz que algo está acontecendo; sem ele a tela parece travada.
Erro comum: fundo animado que continua girando com a preferência ligada.

**Nada pisca rápido.** <!-- id: mov-nada-pisca-rapido -->
Medida: nunca mais de 3 piscadas por segundo.
Erro comum: alerta piscando em vermelho sem parar.

## Desempenho

**Só transform e opacity.** <!-- id: mov-transform-opacity -->
Outras propriedades recalculam o layout e travam aparelho fraco.
Medida: nunca anime largura, altura, top, left, margem; nada de sombra ou desfoque grande em laço; liste as
propriedades da transição (nunca "all").
Erro comum: barra de progresso animando width.

**Nenhuma biblioteca de animação sem necessidade.** <!-- id: mov-nenhuma-biblioteca-animacao-necessidade -->
Medida: CSS resolve quase tudo (transição, entrada com estado inicial, laço simples); biblioteca só para física de
arrasto ou sequência complexa.
Erro comum: biblioteca de 40 KB para um fade.

**Laço ambiente lento e discreto.** <!-- id: mov-laco-ambiente-lento-discreto -->
Medida: laço de 5 s ou mais, amplitude pequena, pausado fora da tela.
Erro comum: ícone que gira sem parar a cada 800 ms.

## Microinterações

**Toda microinteração tem gatilho, regra, retorno e fim.** <!-- id: mov-toda-microinteracao-tem-gatilho -->
Medida: o que dispara (toque, tempo, dado novo); o que acontece; como a pessoa sabe que aconteceu (visual, texto, som
opcional); o que acontece se repetir ou se der erro.
Erro comum: alternar uma opção sem nenhum retorno de que mudou.

**Retorno no próprio elemento.** <!-- id: mov-retorno-proprio-elemento -->
Medida: o botão afunda, a caixa marca, o campo confirma; aviso solto no canto só quando o efeito é longe dali.
Erro comum: aviso no canto oposto da tela para confirmar um clique no meio.

## Conferência

- Toque em cada elemento animado duas vezes seguidas: inverte sem pular?
- Ligue reduced-motion: algo ainda se desloca?
- Grave em câmera lenta (ou reduza a velocidade nas ferramentas do navegador): a curva começa rápido?
