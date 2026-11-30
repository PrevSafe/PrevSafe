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

## Outros ramos de atividade (base comum + indústria)

- **Ramo do modelo** (`ModeloDeChecklist.ramo`): RURAL, INDUSTRIA, COMERCIO, CONSTRUCAO, MINERACAO, SAUDE, SERVICOS, GERAL. Na nova inspeção, o modelo é sugerido pela divisão da CNAE da unidade (ou do cliente) — `lib/inspecao/ramos.ts`.
- **Multa do MTE fora do meio rural** (NR-28, 28.3.1 e Anexo I): tipo de cálculo `FAIXA_POR_EMPREGADOS`. Oito regras na tabela do sistema, `MTE-NR28-S1..S4` e `MTE-NR28-M1..M4` (grau e tipo do Anexo II), em UFIR. A faixa vem do número de empregados do **estabelecimento** (quadro geral da inspeção), nunca dos expostos da área ou do item. O patamar posiciona o valor na faixa. Reincidência, embaraço ou fraude: valor fixo do art. 201, parágrafo único, da CLT (6.304 UFIR S / 3.782 UFIR M).
- **UFIR**: indexador com R$ 1,0641 (último valor). O item 28.3.3 da NR-28 (Portaria MTE 104/2026) prevê reajuste anual por portaria: quando sair, basta atualizar o valor da UFIR numa nova versão da tabela.
- **Modelo da indústria** (`lib/inspecao/modeloIndustria.ts`): 70 itens em 11 áreas (NR-1, 5, 6, 7, 10, 11, 12, 13, 17, 23, 24, 26, 33, 35 e Corpo de Bombeiros). Ementas, graus e tipos tirados do Anexo II da NR-28 consolidado até a Portaria MTE 1.758/2026. Itens com `ementa_a_conferir` têm o grau confirmado, mas a correspondência entre texto e subitem deve ser conferida antes de uso formal. A NR-10 nova (Portaria MTE 737/2026) renumera itens: revisar a área elétrica quando ela entrar em vigor.
- **Placas novas**: AL-16 (empilhadeiras), ID-07 (carga máxima), ID-08 (vaso de pressão).
- **Próximos ramos**: comércio varejista, construção civil (NR-18), mineração (NR-22), saúde (NR-32 + vigilância sanitária) — cada um é um novo arquivo de modelo + regras de outros órgãos, se houver.

### Varejo de alimentos (supermercado, padaria, açougue)

- **Modelo** `lib/inspecao/modeloVarejoAlimentos.ts` (ramo COMERCIO, CNAE 45–47): 12 áreas — gestão, loja, caixas (NR-17 Anexo I), açougue (NR-12 Anexo VII), padaria (NR-12 Anexo VI), câmaras frias, depósito/docas, EPI, elétrica, incêndio, sanitárias e boas práticas. Reaproveita itens da indústria com `itensDaIndustria(ids, 'var-i')`.
- **Novo órgão `VISA`** (Vigilância Sanitária): regras `VISA-LEVE` (R$ 2 mil a 75 mil), `VISA-GRAVE` (75 mil a 200 mil) e `VISA-GRAVISSIMA` (200 mil a 1,5 milhão), Lei 6.437/1977, art. 2º, § 1º; em dobro na reincidência. A classe depende de atenuantes/agravantes; o modelo parte de "leve". Código sanitário estadual ou municipal prevalece: cadastre a regra com a UF.
- **Resumo e PDF** mostram só os órgãos que têm itens no modelo da inspeção.
- **Placas novas**: OB-13 (touca), OB-14 (lavar as mãos antes de manipular), OB-15 (luva de malha de aço), AL-17 (câmara fria).

### Restaurantes e varejo diverso

- **Ramos**: `ALIMENTACAO` (CNAE 56 — restaurantes, lanchonetes, bares, fornecimento de refeições) e `COMERCIO_ALIMENTOS` (classes 47.1 e 47.2). O restante de 45–47 fica em `COMERCIO` (varejo diverso). Sem modelo do ramo exato, a sugestão cai no ramo mais próximo (`RAMO_ALTERNATIVO` em `ramos.ts`).
- **Restaurantes** (`modeloAlimentacao.ts`): 11 áreas — gestão, cozinha (fogões, coifa, piso, calor), máquinas (NR-12 Anexo VII vale para bares e restaurantes), GLP, câmaras e estoque, salão, EPI, elétrica, ergonomia e brigada, sanitárias e boas práticas (RDC 216/2004: temperatura quente/fria, etiquetagem, óleo de fritura, higienização de hortifrutícolas).
- **Varejo diverso** (`modeloVarejoGeral.ts`): 10 áreas — gestão, loja (vitrines, trabalho em pé), caixas, estoque e mezanino, produtos perigosos, EPI, elétrica, incêndio, sanitárias e licenças de atividades reguladas (farmácia, cosméticos). Áreas que a loja não tiver: marcar "não se aplica".
- Reaproveitamento de itens entre modelos: `itensDaIndustria(ids, prefixo)` e `itensDoVarejo(ids, prefixo)` copiam o item com id novo.

### Construção civil

- **Modelo** `lib/inspecao/modeloConstrucao.ts` (ramo CONSTRUCAO, CNAE 41–43): 9 áreas — gestão da obra (PGR do canteiro, treinamento básico de 4 h, capacitação de operadores), áreas de vivência, elétrica do canteiro, demolição/escavações, proteção contra quedas, escadas e andaimes, máquinas e cargas, sinalização e EPI, incêndio. NR-18 na redação da Portaria SEPRT 3.733/2020 (consolidada até a Portaria MTE 203/2026); ementas do Anexo II da NR-28 (quase todas I3).
- A faixa da NR-28 usa o número de empregados do estabelecimento — numa obra, informe o efetivo do canteiro.
- **Placas novas**: OB-16 (capacete), OB-17 (cinto paraquedista), AL-18 (escavação), AL-19 (carga suspensa).

### Mineração

- **Modelo** `lib/inspecao/modeloMineracao.ts` (ramo MINERACAO, CNAE 05–09): 10 áreas — gestão (PGR, PAE, CIPAMIN, Anexo II), lavra e estabilidade, vias e leiras, correias e beneficiamento, explosivos, subsolo, elétrica e acessos, estéril/rejeitos/barragens, sinalização/incêndio/EPI/conforto e obrigações na ANM. NR-22 na redação da Portaria MTE 225/2024 (alterada pelas Portarias 105 e 261/2026); ementas do Anexo II da NR-28 (quase todas I4).
- **Novo órgão `ANM`**: regra `ANM-INFRACAO` (Decreto 9.406/2018, art. 53, red. Decreto 11.197/2022 — R$ 2 mil a R$ 1 bilhão, em dobro na reincidência). O valor real vem da dosimetria da Resolução ANM 122/2022: informe o valor arbitrado quando houver.
- **Placas novas**: AL-20 (explosivos), PR-11 (proibido permanecer na área de detonação).

### Serviços de saúde

- **Modelo** `lib/inspecao/modeloSaude.ts` (ramo SAUDE, CNAE 86–88): 10 áreas — gestão (PGR com riscos biológicos, PCMSO, CAT, vacinação, capacitação), áreas assistenciais (lavatório, vedações do 32.2.4.5, vestimentas, EPI), perfurocortantes, químicos/gases/quimioterápicos, radiações ionizantes, resíduos (NR-32 e PGRSS da RDC 222/2018), lavanderia/limpeza/manutenção, conforto e ergonomia, elétrica e incêndio, e Vigilância Sanitária (licença, RDC 63/2011, 15/2012, 36/2013). Ementas da NR-32 no Anexo II da NR-28.
- **Placas novas**: AL-21 (risco biológico), AL-22 (radiação ionizante), OB-18 (perfurocortantes — não reencape).

### Modelo Geral

- **Modelo** `lib/inspecao/modeloGeral.ts` (ramo GERAL): base comum para qualquer empresa sem modelo próprio — gestão de SST, ambientes, ergonomia, teleatendimento (NR-17 Anexo II), máquinas e cargas, químicos, EPI, elétrica, incêndio, conforto e licença sanitária quando exigida. Blocos marcados "(se houver)" são marcados "não se aplica" quando não existirem.
- **Sugestão**: ramo sem modelo próprio (ex.: Serviços — escritórios, TI, educação, hotelaria, bancos, transporte) e cliente sem CNAE passam a receber o modelo Geral. Antes, sem modelo do ramo, o sistema sugeria o primeiro da lista (o rural).

### Posto de combustível

- **Modelo** `lib/inspecao/modeloPostoCombustivel.ts` (ramo `POSTO_COMBUSTIVEL`, grupo CNAE 47.3 — 4731-8/00 combustíveis e 4732-6/00 lubrificantes): 11 áreas — gestão e benzeno, capacitação (NR-20 e benzeno), pista e abastecimento, tanques/descarga/documentação da instalação, ANP e meio ambiente, uniformes e EPI, troca de óleo/lubrificação/lavagem, elétrica, incêndio, loja de conveniência e conforto.
- **NR-20, Anexo IV** (exposição ao benzeno em postos): hemograma semestral (6.1), treinamento de 4 h com reciclagem bienal (5.1/5.2), bicos com desarme automático (9.4), proibição de completar após o desarme e de vender em recipiente não certificado (9.5), flanela/estopa proibidas (9.6/9.7), aviso do benzeno de 20×14 cm nas bombas (13.1), uniformes fornecidos e lavados pelo empregador ao menos semanalmente (11.1–11.3), respirador nas atividades críticas (12.1.1) e recuperação de vapores (14.1–14.3). Ementas 220305-7 a 220334-0 do Anexo II da NR-28.
- **NR-20 geral** (posto = instalação Classe I): prontuário (20.6.1), análise de riscos (20.7), procedimentos (20.9.1), capacitação (20.12), fontes de ignição (20.13), plano de resposta e simulados (20.15). O curso (Básico 4 h ou Intermediário 12 h) depende da classificação da atividade do frentista no PGR — item marcado "a conferir".
- **Regras novas**: `ANP-ART3-VIII` (normas de segurança, R$ 20 mil a R$ 1 milhão), `ANP-ART3-XI` (qualidade, R$ 20 mil a R$ 5 milhões), `ANP-ART3-XV` (informação ao consumidor, R$ 5 mil a R$ 50 mil) e `AMB-DEC6514-ART66` (sem licença ambiental ou descumprindo condicionantes, R$ 500 a R$ 10 milhões — CONAMA 273/2000). O helper `item()` agora deriva o órgão também de `ANP-*` e `AMB-*`.
- **Placas novas**: PR-12 (proibido completar após o desarme), PR-13 (proibido flanela/estopa), AL-23 (aviso do benzeno, 20×14 cm).

### Transporte e logística, hotelaria e educação

- **Ramos novos**: `TRANSPORTE` (CNAE 49–53), `HOTELARIA` (CNAE 55) e `EDUCACAO` (CNAE 85). Antes caíam no modelo Geral.
- **Transporte e logística** (`modeloTransporte.ts`): gestão (PGR com a atividade externa do motorista e fatores psicossociais), pátio e docas, empilhadeiras e equipamentos (NR-11: 111038-1, 111039-0, 111046-2, 111127-2), armazenagem (111058-6, 111129-9; câmara fria do varejo), oficina/lavagem/abastecimento (ANP, NR-20, óleo usado), EPI, ergonomia, elétrica (sala de baterias), incêndio e conforto. Jornada do motorista (CLT 235-A a 235-H) e produtos perigosos (ANTT) ficam fora.
- **Hotelaria** (`modeloHotelaria.ts`): gestão com psicossociais, governança e camareiras (NR-17), lavanderia (NR-12, calor), cozinha (itens do restaurante via `itensDaAlimentacao`), manutenção predial, caldeiras e aquecedores (NR-13), piscina (químicos, casa de máquinas, controle sanitário), EPI, elétrica, incêndio (planta de evacuação nos quartos, brigada por turno) e conforto/licença sanitária.
- **Educação** (`modeloEducacao.ts`): gestão com psicossociais e primeiros socorros (Lei 13.722/2018, sem multa federal — item de PGR), salas de aula (conforto acústico e uso da voz, trocadores na educação infantil), laboratórios e oficinas, cozinha e merenda, limpeza/portaria/manutenção, elétrica, brigada e plano de abandono (Lei 13.425/2017) e conforto.
- **Fatores psicossociais**: os três modelos trazem o item NR-1, 1.5.3.1.4 (ementa 101137-5, I3) marcado "a conferir".
- **Placas novas**: AL-24 (doca de carga — risco de queda) e OB-19 (laboratório — jaleco, óculos e luvas).
