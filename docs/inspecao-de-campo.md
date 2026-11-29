# Inspeção de campo com estimativa de multas (tela 230)

Checklist por área, com fotos, que funciona sem sinal no celular. Ao final, gera
um relatório em PDF com as não conformidades, as evidências, a exposição
estimada a multas por órgão e o plano de ação.

## Onde os dados ficam

Três coleções em `prevsafe_records` (a RLS que já protege o resto do sistema
vale para elas; nenhuma migração foi necessária):

| Coleção | Conteúdo |
|---|---|
| `inspectionTemplates` | modelos de checklist, por área |
| `fineTables` | tabelas de multas, em versões com vigência |
| `fieldInspections` | cada inspeção: respostas, fotos e a tabela congelada na conclusão |

As fotos vão para o bucket privado `prevsafe-evidencias`. Sem sinal, ficam no
IndexedDB do aparelho (`PrevSafeInspecaoFotos`) e sobem sozinhas quando a
conexão volta. O hash SHA-256 de cada foto é registrado na captura e conferido
na emissão do relatório.

## Como a multa é calculada

O item do checklist não guarda valor: guarda o **código da regra**
(ex.: `MTE-RURAL-ART18`). O valor vem da tabela de multas vigente na data da
inspeção.

- **Por empregado** (MTE rural, Lei 5.889/1973, art. 18): valor × empregados
  expostos. O padrão vem da inspeção e pode ser ajustado item a item.
- **Faixa** (CBMBA, ANP, MAPA/ADAB, ambiental): mínimo + (máximo − mínimo) ×
  patamar (mínimo 0%, baixo 10%, médio 50%, máximo 100%).
- **Fixo**: valor único (ex.: licença do CBMBA vencida).
- Reincidência multiplica pelo fator da regra; valor arbitrado substitui tudo.

## Quando a lei mudar os valores

1. Inspeções de campo → **Tabelas de multas**.
2. Na versão vigente, **Nova versão a partir desta** (cria um rascunho).
3. Ajuste os valores na tela, ou baixe a **Planilha**, edite e use
   **Importar planilha** (casa as linhas pelo código da regra).
4. Informe o **ato normativo** e a data em que os valores **passam a valer**.
5. **Publicar versão**. Publicada, a tabela não muda mais.

Inspeções com data a partir da vigência passam a usar a versão nova. Inspeções
concluídas guardam uma cópia da tabela que usaram, então relatórios antigos não
mudam.

Uma tabela nova que venha no código (lib/inspecao/padroes.ts) entra para todas
as organizações no próximo carregamento, sem mexer nas versões criadas por elas.

## Verificação

```bash
node scripts/verificar-inspecao-multas.mjs
```
