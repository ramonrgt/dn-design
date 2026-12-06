---
description: (Dono do plugin) Roda o agente pesquisador e põe as propostas de regra nova na página Evoluções da IA da sua vitrine
argument-hint: "[subir ID | recusar ID]"
---

Rode uma rodada das **Evoluções da IA**: o agente pesquisador varre a internet e o próprio sistema e propõe até 5 regras; o dono decide na vitrine o que sobe para todos. Só o dono do plugin faz isso, com a **fábrica** aberta (a pasta com `.git` e `plugins/dn-design-system/`; do Ramon: `C:\Dev\dn-design-system`). A tarefa agendada de 2 em 2 dias, às 7h, roda este mesmo comando.

Fale com o dono em português simples, sem termo técnico.

## Rodada (sem argumento)
1. **Fábrica aberta?** Se o projeto aberto não for a fábrica, diga numa linha e pare (`node plugins/dn-design-system/scripts/evolucao.mjs` recusa fora dela).
2. **Pesquisa:** chame o agente `dn-design-system:pesquisador-ds` pedindo a rodada em `plugins/dn-design-system/evolucoes/rodada.json` (diga a ele a data de hoje). Espere o arquivo.
3. **Régua:** `node plugins/dn-design-system/scripts/evolucao.mjs rodada plugins/dn-design-system/evolucoes/rodada.json`. Ele tira as inválidas, as recusadas, as já decididas e as repetidas, guarda no máximo 5 em `evolucoes/propostas.json` e anota a rodada em `evolucoes/rodadas.json`. Apague o `rodada.json` depois.
4. **Na vitrine do dono:** `node plugins/dn-design-system/scripts/evolucao.mjs pedidos` imprime os documentos. Grave no banco do link da vitrine (`ArtifactData`, ou `db_write`): `pedidos/evolucoes` com o `agente` (`set`) e cada proposta em `pedidos/evolucao-ID` (`set` só se ainda não existir: não apague a decisão de quem já decidiu). Os pedidos só se leem por quem edita a vitrine; a vista do dono aparece na vitrine montada na fábrica.
5. **Commit** de `plugins/dn-design-system/evolucoes/*.json` na `main` com a mensagem "Evoluções da IA: rodada AAAA-MM-DD" e push.
6. Diga ao dono, numa linha por proposta, o título e a fonte, e que ele decide na página Evoluções da IA.

## Decisão (a vitrine avisa pelo comentário, ou o dono pede aqui)
- **Subir para todos:** `node plugins/dn-design-system/scripts/evolucao.mjs subir ID` escreve a regra em `skills/biblioteca-base/regras/NN-*.md` como opcional (`<!-- id: ID opcional AAAA-MM-DD -->`). Rode os testes (`node --test plugins/dn-design-system/scripts/testes/*.test.mjs`), suba a versão do plugin (patch) com a linha "Regra nova do dono: TÍTULO (chega desligada)" no README e faça commit e push. No pedido `pedidos/evolucao-ID`, grave `estado: "feito"` e `resposta`. Quem atualiza o plugin vê a regra em **Novidades do dono** e liga no design system dela.
- **Não quero:** `node plugins/dn-design-system/scripts/evolucao.mjs recusar ID` guarda em `evolucoes/recusadas.json` (o agente não propõe de novo). Commit e push; no pedido, `estado: "feito"`.
- O agente e este comando nunca mudam regra sem a decisão do dono.
