# DN Design System

Plugin do Claude Code para criar o seu design system, ver tudo ao vivo numa vitrine e levar para os seus projetos: cores, fonte, medidas, botões, campos, cartões, avisos, navegação, ícones, movimento e regras de UX.

## Instalar

**1. Tenha o Claude Code e o Node.js.** O Claude Code: https://claude.com/claude-code. O Node.js (versão 18 ou mais nova) roda os scripts do plugin. Para conferir, no terminal:

```powershell
cd $HOME; node --version
```

Se aparecer "não é reconhecido", instale (Windows) e feche e abra o terminal depois:

```powershell
cd $HOME; winget install OpenJS.NodeJS.LTS
```

No Mac: `brew install node`.

**2. Instale o plugin.** Na caixa de mensagem do Claude Code, um de cada vez:

```
/plugin marketplace add ramonrgt/dn-design
```

```
/plugin install dn-design-system@dn-design
```

Depois rode `/reload-plugins` (ou feche e abra o Claude Code).

**3. Abra a sua vitrine:** `/ds-vitrine`. Na primeira vez o plugin dá as boas-vindas, cria a sua pasta pessoal (`Documentos\dn-design-system` no Windows; `~/dn-design-system` no Mac e no Linux) e publica a vitrine num Artifact privado da sua conta do claude.ai.

## Receber as atualizações sozinho

Ligue uma vez: `/plugin` → aba **Marketplaces** → `dn-design` → ligar a atualização automática. Daí em diante o Claude Code confere ao abrir e traz a versão nova. Sem ligar, o `/ds-vitrine` avisa quando sair versão nova (confere uma vez por dia) e diz o que fazer.

Para atualizar à mão: `/plugin` → aba **Installed** → **Update now**, ou:

```
/plugin marketplace update dn-design
```

```
/reload-plugins
```

Depois de atualizar, rode `/ds-vitrine` para a vitrine ganhar as novidades.

**A sua pasta pessoal nunca é tocada pela atualização.** Os seus design systems, estilos, referências e a vitrine ficam nela, fora do plugin, e nada disso vem para cá nem para a conta de outra pessoa.

## Comandos

- `/ds-vitrine`: monta e publica a sua vitrine (`/ds-vitrine vigiar` atende o que você pede nela).
- `/ds-novo`: cria um design system a partir de imagens, links ou Figma.
- `/ds-trocar`, `/ds-estilo`, `/ds-proporcao`: trocam peças, criam estilos e mudam a proporção de cor.
- `/ds-exportar`: leva o design system para um projeto. Pela vitrine, o botão **Levar para o Claude** faz o mesmo sem comando.

Este repositório só tem o plugin. Ele é atualizado a partir do repositório de trabalho do autor; pedidos e problemas: abra uma issue.
