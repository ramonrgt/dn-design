---
description: Muda a proporção de cor de um design system (de 2 a 6 faixas) e grava a versão nova com o histórico
argument-hint: "NOME token=pct ... (ex.: salvia fundo=55 superficie=15 secundaria=20 primaria=10)"
---

Mude a proporção de cor de um design system do DN Design System. As cores não mudam: muda quanto de área cada uma ocupa.

Pedido: $ARGUMENTS

## Onde gravar
Na **pasta pessoal**, fora do plugin (o plugin é apagado a cada atualização): `node "${CLAUDE_PLUGIN_ROOT}/scripts/pasta.mjs"` cria a pasta na primeira vez e mostra o caminho (Windows: `Documentos\dn-design-system`; Mac e Linux: `~/dn-design-system`; a variável `DN_DS_PASTA` troca o lugar). **Rode esse comando antes de tudo:** se a saída começar com "Boas-vindas ao DN Design System" (primeira vez da pessoa com o plugin), mostre esse bloco a ela com as mesmas palavras e depois siga o pedido. Funciona com qualquer projeto aberto. Abaixo, PLUGIN = `${CLAUDE_PLUGIN_ROOT}` e PESSOAL = essa pasta. Os **exemplos** do plugin (Sálvia, Grafite, Laca, biblioteca-base e os que vierem) só se leem: mudar um exemplo faz o seu a partir dele.
- **Exemplo:** mudar a proporção de um exemplo cria o **seu** a partir dele: pergunte o nome e grave com `--como NOVO [--titulo "Título"]` (v1 = cópia do exemplo, v2 = a proporção nova).

## Passos
1. **Ver a atual:** `node PLUGIN/scripts/trocar.mjs --ds NOME --listar` (linha "proporção").
2. **Conferir o pedido:** de 2 a 6 faixas, soma 100, cada token é uma cor da paleta do design system e aparece uma vez só. O comando que a vitrine copia já vem nesse formato (`/ds-proporcao NOME token=pct ...`).
3. **Faixa nova** (token que não estava na proporção) precisa de papel e uso: pergunte numa mensagem só, com uma sugestão primeiro (ex. `superficie` → papel "cartões", uso "cartões e painéis"). Faixa que já existia mantém o papel e o uso.
4. **Ensaiar:** `node PLUGIN/scripts/trocar.mjs --ds NOME --proporcao "token=pct token=pct ..." [--papel token="papel"] [--uso token="uso"] --seco`. O script recusa soma diferente de 100, token fora da paleta ou repetido, e faixa nova sem papel.
5. **Gravar:** o mesmo sem `--seco` (`--mudou "TEXTO"` dá o motivo em palavras). Sobe a `versao` e põe no `historico` `{versao, data, mudou, trocas: [], proporcao: {de, para}}`. A versão anterior fica: `--voltar N` grava uma versão nova com a proporção e as camadas da vN.
6. **Mostrar:** monte e republique a vitrine com o `/ds-vitrine` (ele monta exemplos + os seus e publica no mesmo link da sua vitrine, lendo antes).
7. **Responder curto:** o design system, a versão nova e a proporção de → para. Lembre: projeto que já exportou este design system só recebe a proporção nova exportando de novo (`/ds-exportar`), e o script de medida passa a cobrar a proporção nova.
