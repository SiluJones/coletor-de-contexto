# SPEC — F2: subpasta da exportação e ícone próprio

> Última leva da F2 («nome de arquivo configurável», na forma escolhida pelo dono) e o ícone pedido em 2026-11-09. Escolhas do dono em 2026-12-01: «Ícone b, e no nome de arquivo vamos de (1) subpasta com modelo». Gravado e validado pelo chat, sem WO (método C, DEC-016); decisão DEC-022.

## Problema
- A exportação cai solta em `Downloads/` (o simples na raiz, a bruta em `Downloads/cdc-raw/`), e o dono a leva à mão para `- Histórico - <projeto> (CDC)/` do projeto — e mantém uma pasta vazia em `Downloads` só para copiar o nome.
- A extensão usa o ícone genérico do Chrome (um «C» cinza).

## Decisões
- **Subpasta com modelo**, no popup («Pasta em Downloads»), lembrada com as outras preferências. Padrão: `- Histórico - {projeto} (CDC)`. Campos: `{projeto}` = título sem o número do fim («Mapoteca 23» → «Mapoteca»; sem número, o título inteiro); `{título}` ou `{titulo}` = título inteiro. `/` cria níveis. Vazio = direto em `Downloads`, como antes.
- Vale para todos os arquivos do «Exportar», a bruta inclusive (fica em `<subpasta>/cdc-raw/`). O «Copiar» não muda. O «Reprocessar» continua em `Downloads/cdc-reprocessado/<data-hora>/`.
- Cada nível passa pelo saneamento do nome de arquivo (armadilha 7); nível vazio ou só de pontos sai.
- **Ícone:** proposta B do canvas «conversa vira página» — folha branca com o canto dobrado e um balão laranja, sobre fundo verde-petróleo `#0E7C6B` (destaque `#F2A93B`). PNG de 16, 32, 48 e 128 px em `public/icon/` (o WXT os põe no manifesto); o de 16 px sem a linha de baixo, que borra nesse tamanho. Fonte em `src/assets/icon/`.

## Fora de escopo
- Gravar fora de `Downloads` (a API de downloads do Chrome não permite).
- Modelo para o nome do arquivo (opção 2, não escolhida) e subpasta no «Reprocessar».

## Critérios de aceite
- [x] `exportFolder` e `projectName` com teste: padrão, `{título}`, modelo vazio, saneamento, níveis.
- [x] Preferência salva antes desta leva ganha o modelo padrão; modelo vazio é lembrado como vazio.
- [x] `npm run check` verde (132 passando, 3 pulados); manifesto com os quatro ícones.
- [ ] Roteiro do dono no navegador: (1) o ícone novo aparece na barra e em `chrome://extensions`; (2) exportar «Mapoteca N» cria `Downloads/- Histórico - Mapoteca (CDC)/` com o `(simples).md` e `cdc-raw/` dentro; (3) apagar o modelo e exportar põe os arquivos direto em `Downloads`, como antes; (4) fechar e reabrir o popup mantém o modelo escrito.
