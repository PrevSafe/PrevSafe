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

## Corpo de Bombeiros: regras por estado

Não existe multa nacional do Corpo de Bombeiros: cada estado tem a sua lei. As
regras do órgão `CBM` têm UF, e a inspeção também (vem do cadastro da unidade ou
do cliente e pode ser trocada na aba Dados). Vale a regra da UF da inspeção; se
a tabela não tem regra para a UF, o item fica "sem regra" e a tela avisa. A lei
de outro estado nunca é usada.

| UF | Base | Cálculo |
|---|---|---|
| BA | Lei 12.929/2013 (red. Lei 15.066/2025) | R$ 718,57 a R$ 7.185,70; licença vencida R$ 718,57 |
| MG | Decreto 47.998/2020, arts. 14 e 15 | por área construída, 150 a 2.400 Ufemg |
| SP | Decreto 69.118/2024, arts. 44 e 45 | 10 a 10.000 UFESP |
| RS | Decreto 51.803/2014, art. 14 | 110 (média) a 140 (grave) UPF-RS |

Valores em unidade fiscal (UFESP, Ufemg, UPF-RS) são convertidos pelo valor
cadastrado em **Unidades fiscais** da tabela — atualizar o valor do ano basta
para recalcular todas as regras que usam a unidade.

Para incluir outro estado: nova versão da tabela → **Nova regra** com o mesmo
código (`CBM-SEM-LICENCA`, `CBM-LICENCA-VENCIDA`, `CBM-MEDIDAS-AUSENTES`,
`CBM-SEM-MANUTENCAO`, `CBM-INFLAMAVEIS`) e a UF, ou pela planilha (coluna `uf`).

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

## Expostos por área, fotos e sinalização (rev. 2026.2)

- **Expostos por área**: cada área tem o campo "Empregados expostos nesta área". Nas multas por empregado vale, nesta ordem: o número do item, o da área, o quadro geral da inspeção (`contextoDaArea` em `lib/inspecao/multas.ts`).
- **Navegação**: "Próxima área", o clique numa área e o clique numa NC do resumo levam ao topo da área (ou ao item), com `scrollIntoView` — a tela rola num contêiner do layout, não na janela.
- **Fotos**: até `MAX_FOTOS_POR_ITEM` (6) por item. No aparelho, a foto é reduzida para no máximo 1600 px no lado maior e gravada em WebP qualidade 0,8 (JPEG 0,82 onde o navegador não gera WebP). O banco (`prevsafe_records`) guarda só os metadados (caminho, SHA-256, data, aparelho); o arquivo vai para o bucket privado `prevsafe-evidencias`.
- **Placas**: catálogo em `lib/inspecao/placas.ts`, imagens em `public/placas/<código>.webp`. O item do modelo lista as placas que comprovam a conformidade (`placas`); em campo dá para ver, tirar e incluir placas. No PDF, as placas dos itens não conformes aparecem no bloco da NC e na seção "5. Sinalização a instalar" (imagem, código, tamanho, quantidade mínima por área). Inspeções abertas antes desta versão recebem as placas do modelo ao carregar.
