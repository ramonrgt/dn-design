# 02 — Carregamento e espera

A régua escolhe o indicador pelo tempo de espera e pelo que está carregando.
Formato: **regra** · por quê · medida · erro comum.

## Régua por tempo

| Espera | O que aparece |
|---|---|
| Até 100 ms | Nada além do retorno do clique. A tela não pisca indicador. |
| 100 ms a 1 s | Retorno no próprio elemento (botão pressionado, spinner pequeno dentro dele). |
| 1 a 10 s | Esqueleto no lugar do conteúdo, ou spinner dentro do botão na ação curta. |
| Acima de 10 s | Barra de progresso com etapas explicadas, tempo restante e Cancelar. |
| Trabalho longo (lote, envio de arquivos) | Barra por etapas desde o começo, com contagem ("13 de 21"). |

**Resposta local não mostra indicador.** <!-- id: carga-resposta-local-mostra-indicador -->
Indicador que pisca por 50 ms parece defeito.
Medida: só mostre indicador se a espera passar de ~300 ms; uma vez mostrado, deixe pelo menos 500 ms para não piscar.
Erro comum: spinner de tela inteira ao trocar de aba com dado já em memória.

**Esqueleto no carregamento de tela, lista, cartão ou imagem.** <!-- id: carga-esqueleto-carregamento-tela-lista -->
Mostra a forma do que vem e evita que a tela pule quando o dado chega.
Medida: mesmo tamanho e posição do conteúdo real; troca com transição curta (150–200 ms de opacidade).
Erro comum: esqueleto genérico de três barras que não tem nada a ver com o layout final, e a tela pula ao trocar.

**Spinner dentro do botão na ação curta.** <!-- id: carga-spinner-dentro-botao-acao -->
O retorno fica onde a pessoa está olhando e o botão não muda de lugar.
Medida: o botão mantém a largura; o texto vira "Salvando…"; a ação não se repete enquanto gira.
Erro comum: o botão encolhe ao trocar o texto pelo spinner, ou aceita um segundo clique e grava duas vezes.

**Spinner nunca passa de 20 s.** <!-- id: carga-spinner-nunca-passa-s -->
Spinner parado por muito tempo parece travado.
Medida: se a operação pode passar de 10 s, comece com barra por etapas.
Erro comum: spinner girando por um minuto num envio de lote.

**Barra por etapas diz o que está acontecendo.** <!-- id: carga-barra-etapas-diz-esta -->
Saber o que o sistema faz reduz a ansiedade e mostra que não travou.
Medida: barra fina (4–6 px); cada etapa com nome em linguagem simples; etapa feita ganha um sinal de concluída;
contagem quando houver ("Enviando imagens · 13 de 21").
Erro comum: barra que vai a 99% e para ali por um minuto.

**Acima de 10 s: tempo restante e Cancelar.** <!-- id: carga-acima-s-tempo-restante -->
Quem espera muito precisa decidir se fica ou faz outra coisa.
Medida: tempo estimado arredondado ("cerca de 2 min"); Cancelar sempre visível e que realmente para o trabalho.
Erro comum: Cancelar que só fecha o diálogo enquanto o trabalho continua por trás.

**O trabalho pesado vai para a abertura.** <!-- id: carga-trabalho-pesado-vai-abertura -->
Quando a primeira tela precisa de muita coisa, é melhor uma abertura com etapas do que uma tela que engasga no
primeiro toque.
Medida: abertura dura pelo menos ~0,7 s (para não piscar) e cada etapa tem um teto; estourou o teto, a tela abre
mesmo assim e o resto carrega com esqueleto.
Erro comum: abertura que prende a pessoa para sempre porque uma etapa não respondeu.

**Progresso que só anda para frente.** <!-- id: carga-progresso-anda-frente -->
Barra que volta faz a pessoa desconfiar de tudo.
Erro comum: recalcular a estimativa e mostrar a barra encolhendo.

**Conteúdo parcial antes de tudo pronto.** <!-- id: carga-conteudo-parcial-antes-tudo -->
Mostrar o que já chegou é melhor que esconder tudo até o fim.
Medida: lista aparece com as primeiras linhas e esqueleto no resto; imagem fora da tela carrega quando chega perto.
Erro comum: tela branca até a última imagem carregar.

**Falha no carregamento tem saída.** <!-- id: carga-falha-carregamento-tem-saida -->
Erro de rede é comum; a pessoa precisa saber o que fazer.
Medida: mensagem no lugar do conteúdo, com "Tentar de novo"; o que já foi preenchido não se perde.
Erro comum: esqueleto girando para sempre depois que a requisição falhou.

**Movimento do indicador é leve.** <!-- id: carga-movimento-indicador-leve -->
Indicador pesado deixa o aparelho fraco ainda mais lento.
Medida: só opacity e transform; em prefers-reduced-motion o esqueleto fica parado (sem brilho que passa) e a barra
continua mostrando o avanço.
Erro comum: brilho do esqueleto animado com background-position em toda a tela.

## Conferência

- Teste com rede lenta (perfil "Slow 4G") e processador 4× mais lento.
- Cada espera tem indicador certo pela régua? Nenhum pisca? Nenhum passa de 20 s sem etapas?
- O botão não muda de tamanho nem aceita clique duplo enquanto espera?
