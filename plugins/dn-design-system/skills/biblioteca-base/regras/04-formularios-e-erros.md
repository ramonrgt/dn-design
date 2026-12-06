# 04 — Formulários, erros e avisos

Formato: **regra** · por quê · medida · erro comum.

## Campos

**Rótulo acima do campo, sempre visível.** <!-- id: form-rotulo-acima-campo-visivel -->
O olho desce em linha reta e o rótulo não some ao digitar.
Medida: rótulo de 12–14 px a 4–8 px acima do campo; no celular pode ficar dentro do campo, pequeno, no alto.
Erro comum: usar o texto de exemplo (placeholder) como rótulo; ele some ao digitar.

**Campo do tamanho do dado.** <!-- id: form-campo-tamanho-dado -->
A largura já diz o que se espera e a tela fica organizada.
Medida: 3–4 dígitos 72 px · quantidade ou valor 112 px · data 136 px · código, documento, telefone 176 px ·
nome 280 px. Só busca e texto livre ocupam a coluna inteira.
Erro comum: todo campo com largura de 100%, até o de 2 dígitos.

**Unidade colada ao campo.** <!-- id: form-unidade-colada-campo -->
Evita a dúvida "é em metros ou centímetros?" e o erro de digitar a unidade.
Medida: unidade ao lado do valor, dentro ou colada ao campo (R$, kg, m, %), em cor de apoio.
Erro comum: unidade só no rótulo, longe do número.

**Tipo certo de campo.** <!-- id: form-tipo-certo-campo -->
O teclado certo no celular e o preenchimento automático poupam tempo.
Medida: tipo e teclado de número, e-mail, telefone; preenchimento automático com nome significativo; nunca bloquear colar.
Erro comum: teclado de letras para digitar CEP.

**Escolha curta vira botões; escolha longa vira lista com busca.** <!-- id: form-escolha-curta-vira-botoes -->
Ver as opções é mais rápido que abrir uma lista.
Medida: até 4–5 opções em botões de escolha visíveis; acima disso, lista suspensa; acima de ~15, lista com busca.
Erro comum: lista suspensa com duas opções ("Sim" / "Não").

**Escolha de item mostra a cara do item.** <!-- id: form-escolha-item-mostra-cara -->
Um nome sozinho é difícil de reconhecer.
Medida: o campo de escolha mostra o item como ele aparece no resto da tela (imagem, nome, situação).
Erro comum: lista suspensa nativa só com texto, quando o item tem foto e situação.

**Opcional é dito; obrigatório é o padrão.** <!-- id: form-opcional-dito-obrigatorio-padrao -->
Marcar poucos opcionais é mais limpo que asterisco em tudo.
Medida: "(opcional)" no rótulo; se quase tudo é opcional, pergunte se o campo precisa existir.
Erro comum: asterisco vermelho em todos os 15 campos.

**Formulário curto é uma tela; processo longo é passo a passo.** <!-- id: form-formulario-curto-tela-processo -->
Passo a passo para três campos só atrasa.
Medida: até ~7 campos numa tela só; processo com etapas de verdade vira passos, uma página por passo, com o passo
atual marcado. Nunca acordeão com o processo inteiro.
Erro comum: assistente de 4 passos para nome, e-mail e telefone.

**Agrupar e ordenar como a pessoa pensa.** <!-- id: form-agrupar-ordenar-como-pessoa -->
A ordem lógica (quem, o quê, quando, quanto) reduz voltas.
Medida: grupos de 3–5 campos com título curto; campos curtos relacionados lado a lado (cidade e estado).
Erro comum: CEP depois do endereço que ele preencheria sozinho.

**Resultado calculado aparece logo abaixo.** <!-- id: form-resultado-calculado-aparece-logo -->
A pessoa confere sem fazer conta.
Medida: total, troco ou prazo numa linha de texto abaixo dos campos, atualizando ao digitar.
Erro comum: total só na tela seguinte.

## Validação e erro

**Evite o erro antes.** <!-- id: form-evite-erro-antes -->
Medida: máscara, limite de caracteres, valor mínimo e máximo, opção impossível desativada (com explicação).
Erro comum: aceitar qualquer coisa e reclamar só no fim.

**Valide na hora certa.** <!-- id: form-valide-hora-certa -->
Erro mostrado enquanto a pessoa ainda digita é irritante.
Medida: valide ao sair do campo; depois do primeiro erro, revalide a cada tecla até ficar certo; no envio, leve o foco
ao primeiro campo com erro.
Erro comum: "e-mail inválido" aparecendo na primeira letra.

**Erro diz o quê, por quê e o que fazer.** <!-- id: form-erro-diz-fazer -->
"Inválido" não ensina a corrigir.
Medida: mensagem colada ao campo, em vermelho com ícone (nunca só a cor); texto como "A data precisa ser depois de hoje".
Erro de sistema em diálogo, com botão que leva ao lugar de corrigir.
Erro comum: "Erro ao processar", ou código de erro sozinho.

**Erro não apaga o que foi preenchido.** <!-- id: form-erro-apaga-foi-preenchido -->
Refazer tudo por um campo errado faz a pessoa desistir.
Erro comum: recarregar a página e perder o formulário depois de um erro do servidor.

**Avisar antes de sair com alteração não salva.** <!-- id: form-avisar-antes-sair-alteracao -->
Medida: diálogo "Sair sem salvar?" com "Salvar" e "Sair sem salvar"; ou gravação automática que diz que gravou.
Erro comum: perder o formulário ao tocar fora do diálogo.

**Gravação automática diz que gravou.** <!-- id: form-gravacao-automatica-diz-gravou -->
Sem aviso, a pessoa não confia e procura um Salvar.
Medida: "Salvo há instantes" discreto perto do título, ou aviso curto que some.
Erro comum: nenhum sinal; a pessoa copia o texto para outro lugar por medo.

## Avisos

**Aviso é uma linha; o detalhe vem ao tocar.** <!-- id: form-aviso-linha-detalhe-vem -->
Cartão grande de aviso empurra o trabalho para baixo e cansa.
Medida: faixa compacta (ícone + título curto + o essencial, ~40–56 px de altura); quem, quando e a explicação aparecem
ao tocar, com a faixa expandindo.
Erro comum: aviso de três parágrafos no topo de toda tela.

**Aviso com ação tem o botão nele.** <!-- id: form-aviso-acao-tem-botao -->
Medida: a faixa leva o botão que resolve ("Completar cadastro →").
Erro comum: aviso que diz o problema mas não leva até onde resolver.

**Cor do aviso pela gravidade.** <!-- id: form-cor-aviso-pela-gravidade -->
Medida: informação neutra, atenção em âmbar, erro e perigo em vermelho, sucesso em verde; sempre com ícone e texto.
Avisos que somem sozinhos: sucesso ~4 s, atenção ~6 s; erro fica até a pessoa fechar.
Erro comum: tudo em vermelho, até a informação neutra.

**O que depende de outra tela aparece na cara.** <!-- id: form-depende-outra-tela-aparece -->
Medida: se o campo depende de algo feito em outro lugar, mostre o estado e o link para lá, nunca o campo escondido.
Erro comum: campo que não aparece e ninguém sabe por quê.

**Estado vazio explica e encaminha.** <!-- id: form-estado-vazio-explica-encaminha -->
Medida: ícone neutro, uma frase do que não há, uma do porquê e o botão para começar. Sem vermelho.
Erro comum: tabela vazia sem nada escrito.
