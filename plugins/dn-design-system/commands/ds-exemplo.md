---
description: (Dono do plugin) Promove um design system da sua pasta pessoal a exemplo do plugin, para todos que instalam
argument-hint: "NOME [--atualizar]"
---

Promova um design system da pasta pessoal a **exemplo do plugin**: quem instala ou atualiza o plugin passa a ver o exemplo na vitrine. Só o dono do plugin faz isso, com a **fábrica** aberta (a pasta com `.git` e `plugins/dn-design-system/`; do Ramon: `C:\Dev\dn-design-system`).

Pedido: $ARGUMENTS

1. **Fábrica aberta?** O projeto aberto tem de ser a fábrica. Se não for, diga numa linha e peça para abri-la (o script recusa e nunca grava no cache do plugin).
2. **Ensaiar:** `node plugins/dn-design-system/scripts/exemplo.mjs NOME --seco` mostra o que vai para o plugin: o `ds.json` e as variantes pessoais que ele usa (cores, tipografia, medidas, forma, movimento, estilos de peça). Imagens de referência nunca vão (o ds.json leva só o texto delas).
3. **Conflito:** se o plugin já tem um exemplo ou uma variante de mesmo nome com outro conteúdo, o script para e lista. Pergunte se é para substituir (atualizar o exemplo); com o sim, repita com `--atualizar`.
4. **Copiar:** o mesmo sem `--seco`.
5. **Conferir:** `node plugins/dn-design-system/scripts/contraste.mjs --todas`, monte a vitrine (`node plugins/dn-design-system/vitrine/montar.mjs`) e meça em 1440 e 375 (nada rola de lado).
6. **Publicar o exemplo:** suba a versão em `plugins/dn-design-system/.claude-plugin/plugin.json`, commit e push na main (pergunte antes de dar push). Quem atualizar o plugin recebe o exemplo.
7. **Responder curto:** o exemplo novo (ou atualizado), os arquivos copiados e o que falta (versão, commit, push). O seu continua na pasta pessoal e vale no lugar do exemplo na sua vitrine; para mudar o exemplo depois, mude o seu e rode `/ds-exemplo NOME --atualizar`.
