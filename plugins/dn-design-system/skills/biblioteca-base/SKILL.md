---
name: biblioteca-base
description: Regras gerais de interface (UX, carregamento, botões, formulários, texto, layout, celular, cor e tipografia, movimento, gráficos e desempenho) que valem para todo design system gerado por este plugin. Use SEMPRE antes de desenhar, revisar ou exportar qualquer tela, componente, peça ou design system — mockup, protótipo, CSS, código de tela, revisão de layout ou versão de celular. O design system do projeto pode trocar medidas e cores, mas não derruba estas regras sem dizer por quê.
---

# Biblioteca-base — as regras de toda tela

Esta é a camada **Regras** do plugin. Ela não define marca, cor nem fonte: diz **como** uma tela boa se comporta.
O design system de cada projeto põe a identidade por cima; onde ele contrariar uma regra daqui, escreve a exceção e o
motivo. Sem exceção escrita, vale a regra.

## Quando usar

- Antes de desenhar uma tela, um componente ou uma peça.
- Antes de revisar um mockup ou uma tela rodando (use os grupos como lista de conferência).
- Antes de exportar ou entregar um design system: cada token e componente precisa respeitar os grupos abaixo.

## Regras-mestras

1. **Fazer e consultar nunca dividem a tela**: onde se trabalha é um passo por vez; onde se procura é lista com busca.
2. **Quem olha entende em 2 segundos** o que é principal, o que é apoio e o que é ação.
3. **Um botão principal por área**, dizendo o efeito ("Salvar pedido", não "OK"), no fim do fluxo de leitura.
4. **Botão desativado explica** o que falta e leva até lá; ação que dispara outra pede confirmação.
5. **Erro diz o quê, por quê e o que fazer**, com o caminho para corrigir; melhor ainda, evita o erro antes.
6. **O clique responde na hora** (até 100 ms de retorno visual, até 400 ms de resposta do sistema); espera longa
   mostra etapas, tempo restante e Cancelar.
7. **Pouco cartão, muito respiro**: cartão só para o principal ou para o que tem ação; nunca cartão dentro de cartão.
8. **Cartões da mesma fileira têm a mesma altura e largura**; cartão cheio vira dois iguais, sem perder informação.
9. **Nada cortado, sobreposto, encostado ou com rolagem lateral**, em nenhuma largura, vazio e cheio.
10. **Celular não é o computador empilhado**: layout próprio, no máximo 2 telas de rolagem, alvo de toque de 44 px.
11. **Cor nunca fala sozinha**: sempre com texto, ícone ou posição; contraste 4,5:1 no texto e 3:1 em indicador.
12. **Só valores da escala**: espaço múltiplo de 4, texto na escala do projeto, cores por token. Nada inventado
    que já exista.
13. **Movimento só em transform e opacity**, 150–300 ms, um por área, parado em prefers-reduced-motion.
14. **Tela de desempenho começa por KPI e gráfico**; o número exato fica no rótulo ou no detalhe.
15. **Medir antes de entregar**: largura, altura, corte e toque conferidos por script em 375, 768, 1024, 1440 e 1920 px.
16. **Ícone e fonte só do design system**: ícone só do pacote dele (licença livre, com o texto da licença e o
    crédito gravados; o que falta no pacote vem do Lucide), fonte só das que ele traz. Nunca emoji, logo ou marca
    como ícone, nunca desenho à mão nem de outro site, e nada de terceiro vai para o GitHub.

## Grupos de regras

| Arquivo | Do que trata |
|---|---|
| [regras/01-ux-e-nielsen.md](regras/01-ux-e-nielsen.md) | As 10 heurísticas de Nielsen aplicadas e as leis de UX (Fitts, Hick, Jakob, Miller, proximidade e outras). |
| [regras/02-carregamento.md](regras/02-carregamento.md) | Régua por tempo de espera: nada, spinner, esqueleto, barra por etapas, tempo restante e Cancelar. |
| [regras/03-botoes-e-acoes.md](regras/03-botoes-e-acoes.md) | Tipos de botão, um primário por área, ordem, tamanho, desativado que explica, confirmação e desfazer. |
| [regras/04-formularios-e-erros.md](regras/04-formularios-e-erros.md) | Rótulo acima, campo do tamanho do dado, unidade colada, validação, erro que orienta, aviso em uma linha. |
| [regras/05-texto.md](regras/05-texto.md) | Texto simples, verbo no botão, sem jargão, números e datas legíveis, estado vazio. |
| [regras/06-layout-e-respiro.md](regras/06-layout-e-respiro.md) | Fazer × consultar, hierarquia, pouco cartão, cartões iguais, escala de espaço e de raio. |
| [regras/07-celular.md](regras/07-celular.md) | Layout próprio, rolagem curta, nada de rolagem lateral, alvo de toque, botão fixo, folha que sobe. |
| [regras/08-cor-e-tipografia.md](regras/08-cor-e-tipografia.md) | Tokens, cor pela função, contraste AA, escala áurea de texto, destaque que nunca vira fundo, tema escuro. |
| [regras/09-movimento.md](regras/09-movimento.md) | Quando animar, duração, curva, saída mais rápida, interrupção, reduced-motion, desempenho. |
| [regras/10-graficos-e-desempenho.md](regras/10-graficos-e-desempenho.md) | KPI e gráfico antes de tabela, cor pela função, acessibilidade do gráfico, checklist de desempenho da tela. |

## Como usar na prática

- **Desenhar:** leia as regras-mestras, depois os grupos que o trabalho toca (tela de formulário: 03, 04, 05; painel: 06, 10).
- **Revisar:** passe grupo a grupo; cada achado cita o arquivo, a regra e a medida encontrada.
- **Exportar um design system:** confira se os tokens cobrem a escala de espaço (06), a de texto e o contraste (08), as
  durações (09) e os estados de cada componente (03 e 04).
- Conflito entre duas regras: vence a que protege quem usa a tela (entender, não errar, não perder trabalho).

Créditos das ideias em [CREDITOS.md](CREDITOS.md).
