/**
 * Modelo padrao: posto de combustivel — revenda varejista de combustiveis
 * automotivos e de lubrificantes (CNAE 4731-8/00 e 4732-6/00), com pista,
 * tanques subterraneos, troca de oleo, lavagem e loja de conveniencia.
 *
 * NR-20 (inflamaveis e combustiveis; posto de servico e instalacao Classe I,
 * Tabela 1) e NR-20, Anexo IV (exposicao ao benzeno em postos, ex-Anexo 2 da
 * NR-9, Portaria MTP 427/2021). Codigos de ementa, graus e tipos do Anexo II
 * da NR-28 (consolidada ate a Portaria MTE 1.758/2026); multa pela gradacao
 * do Anexo I (regras MTE-NR28-*).
 * ANP: Lei 9.847/1999, art. 3o (regras ANP-ART3-*). Licenca ambiental do
 * posto: Resolucao CONAMA 273/2000; multa do Decreto 6.514/2008, art. 66.
 *
 * Capacitacao NR-20: o curso (Basico 4 h ou Intermediario 12 h, Anexo I,
 * Tabela 1) depende de como a atividade do frentista e classificada; o item
 * pede a conferencia no PGR. SRV (recuperacao de vapores): o cronograma de
 * implantacao dos postos existentes esta na portaria, nao no item 14.1.
 */
import type { AreaDoModelo, ModeloDeChecklist } from '@/types/inspecao';
import { item, itensDaIndustria } from '@/lib/inspecao/modeloIndustria';
import { itensDoVarejo } from '@/lib/inspecao/modeloVarejoAlimentos';

export const ID_DO_MODELO_POSTO_COMBUSTIVEL = 'modelo-posto-combustivel';

const AREAS: AreaDoModelo[] = [
  {
    id: 'pos-area-01-gestao',
    nome: 'Gestão de SST e benzeno',
    descricao: 'PGR com exposição ao benzeno, PCMSO com hemograma semestral, CIPA, FDS e contratadas',
    itens: [
      ...itensDaIndustria(['ind-001', 'ind-004', 'ind-006', 'ind-008', 'ind-009'], 'pos-i'),
      item('pos-001', 'PGR identifica as atividades com possível exposição ao benzeno, por via respiratória e cutânea', 'NR-20, Anexo IV, 7.1', 'MTE-NR28-S3', 'Revisar o inventário de riscos do PGR com a exposição ao benzeno por atividade', { ementa: '220314-6' }),
      item('pos-002', 'Avaliação do benzeno cobre a operação normal, a manutenção e as situações de emergência', 'NR-20, Anexo IV, 7.1.1', 'MTE-NR28-S3', 'Incluir manutenção e emergência (vazamento, derramamento) na avaliação', { ementa: '220315-4' }),
      item('pos-003', 'PCMSO com hemograma completo, plaquetas e reticulócitos no mínimo a cada seis meses', 'NR-20, Anexo IV, 6.1', 'MTE-NR28-M3', 'Incluir o hemograma semestral no PCMSO e convocar os expostos', { ementa: '220311-1' }),
      item('pos-004', 'Resultados e série histórica dos hemogramas entregues ao trabalhador, com recibo, em até 30 dias', 'NR-20, Anexo IV, 6.5 e 6.6', 'MTE-NR28-M1', 'Entregar os resultados e a série histórica mediante recibo', { ementa: '220313-8' }),
      item('pos-005', 'Treinamento da CIPA (ou do designado) com ênfase nos riscos do benzeno e nas medidas de prevenção', 'NR-20, Anexo IV, 4.1', 'MTE-NR28-S3', 'Complementar o treinamento da CIPA com o conteúdo do benzeno', { ementa: '220309-0' }),
      item('pos-006', 'FDS dos combustíveis acessíveis e trabalhadores informados sobre os riscos do benzeno e os procedimentos', 'NR-20, Anexo IV, 3.1 c, d e f', 'MTE-NR28-S2', 'Disponibilizar as FDS na pista e divulgar os procedimentos', { ementa: '220307-3', placas: ['EM-07'] }),
      item('pos-007', 'Contratos com terceiros (descarga, manutenção, limpeza de tanques) com cláusulas de SST', 'NR-20, Anexo IV, 3.1 a', 'MTE-NR28-S2', 'Incluir as obrigações de SST nos contratos com as contratadas', { ementa: '220305-7' }),
    ],
  },
  {
    id: 'pos-area-02-capacitacao',
    nome: 'Capacitação (NR-20 e benzeno)',
    descricao: 'Curso NR-20 pela classe da instalação e treinamento do benzeno com reciclagem',
    itens: [
      item('pos-010', 'Treinamento inicial do benzeno (mínimo de 4 horas) antes da exposição, com o conteúdo do anexo', 'NR-20, Anexo IV, 5.1 e 5.1.1', 'MTE-NR28-S3', 'Realizar o treinamento do benzeno com os frentistas e trocadores de óleo', { ementa: '220310-3' }),
      item('pos-011', 'Reciclagem do treinamento do benzeno a cada dois anos', 'NR-20, Anexo IV, 5.2', 'MTE-NR28-S3', 'Programar a reciclagem bienal e guardar os registros', { ementa: '220310-3' }),
      item('pos-012', 'Curso da NR-20 conforme a atividade e a classe da instalação (posto: Classe I — Básico 4 h ou Intermediário 12 h)', 'NR-20, 20.12.2 e Anexo I, Tabela 1', 'MTE-NR28-S3', 'Definir no PGR o curso de cada função e realizar a capacitação', { ementa: '220254-9', conferir: true }),
      item('pos-013', 'Capacitações da NR-20 custeadas pelo empregador e feitas durante o expediente', 'NR-20, 20.12.1', 'MTE-NR28-S2', 'Realizar os cursos no horário de trabalho, sem custo ao empregado', { ementa: '220253-0' }),
    ],
  },
  {
    id: 'pos-area-03-pista',
    nome: 'Pista e abastecimento',
    descricao: 'Bicos automáticos, proibições do anexo do benzeno, sinalização e controle de fontes de ignição',
    itens: [
      item('pos-020', 'Bicos de abastecimento com sistema de desarme automático', 'NR-20, Anexo IV, 9.4', 'MTE-NR28-S3', 'Substituir os bicos sem desarme automático', { ementa: '220321-9' }),
      item('pos-021', 'Não se completa o tanque após o desarme automático nem se vende combustível em recipiente não certificado', 'NR-20, Anexo IV, 9.5 d e e', 'MTE-NR28-S3', 'Orientar a equipe e afixar a proibição nas bombas', { ementa: '220322-7', placas: ['PR-12'] }),
      item('pos-022', 'Respingos contidos só com dispositivo próprio ou papel absorvente descartável (com luva) — sem flanela ou estopa', 'NR-20, Anexo IV, 9.6, 9.7 e 9.8', 'MTE-NR28-S3', 'Recolher flanelas e estopas e fornecer os dispositivos e o papel absorvente', { ementa: '220323-5', placas: ['PR-13'] }),
      item('pos-023', 'Aviso do benzeno (20 × 14 cm) visível junto às bombas: “A gasolina contém benzeno, substância cancerígena. Risco à saúde.”', 'NR-20, Anexo IV, 13.1', 'MTE-NR28-S1', 'Afixar o aviso em cada bomba de gasolina', { ementa: '220332-4', placas: ['AL-23'] }),
      item('pos-024', 'Sistema de recuperação de vapores (SRV) instalado nos bicos, conforme o cronograma aplicável ao posto', 'NR-20, Anexo IV, 14.1 a 14.3', 'MTE-NR28-S3', 'Verificar o prazo do posto e instalar o SRV', { ementa: '220333-2', conferir: true }),
      item('pos-025', 'Sinalização proibindo fontes de ignição na área de abastecimento (fumar, chamas, celular, motor ligado)', 'NR-20, 20.13.4', 'MTE-NR28-S4', 'Afixar as placas de proibição nas ilhas de bombas', { ementa: '220269-7', placas: ['PR-01', 'PR-02', 'PR-04', 'OB-10'] }),
      item('pos-026', 'Instalações e equipamentos elétricos da área classificada (bombas, iluminação) adequados à atmosfera explosiva', 'NR-20, 20.13.1', 'MTE-NR28-S4', 'Adequar as instalações à classificação de área (equipamentos certificados Ex)', { ementa: '220266-2' }),
      item('pos-027', 'Controle da eletricidade estática: bombas aterradas e aterramento do caminhão-tanque na descarga', 'NR-20, 20.13.2', 'MTE-NR28-S4', 'Medir o aterramento e instalar o ponto de aterramento da descarga', { ementa: '220267-0' }),
      item('pos-028', 'Trabalho com chama, calor ou faísca na área classificada só com permissão de trabalho', 'NR-20, 20.13.3', 'MTE-NR28-S4', 'Implantar a permissão de trabalho a quente', { ementa: '220268-9' }),
      item('pos-029', 'Análises de qualidade do combustível em local ventilado, com exaustão localizada ou capela, longe de refeitório e vestiário', 'NR-20, Anexo IV, 9.9 e 9.9.1', 'MTE-NR28-S4', 'Instalar exaustão ou capela no local das análises', { ementa: '220325-1' }),
      item('pos-030', 'Amostras de combustível guardadas em área ventilada, fora de locais fechados com presença de trabalhadores', 'NR-20, Anexo IV, 10.1', 'MTE-NR28-S3', 'Transferir as amostras para armário ou área ventilada', { ementa: '220326-0' }),
    ],
  },
  {
    id: 'pos-area-04-instalacao',
    nome: 'Tanques, descarga e documentação da instalação',
    descricao: 'Prontuário, análise de riscos, procedimentos, plano de emergência e simulados (NR-20)',
    itens: [
      item('pos-040', 'Prontuário da instalação com projeto, plano de inspeção e manutenção, análise de riscos, plano de prevenção de vazamentos e plano de emergência', 'NR-20, 20.6.1', 'MTE-NR28-S3', 'Organizar o prontuário com os cinco documentos e o índice', { ementa: '220226-3' }),
      item('pos-041', 'Análise de riscos documentada (Classe I: análise preliminar de perigos/riscos)', 'NR-20, 20.7.1 e 20.7.3', 'MTE-NR28-S3', 'Elaborar a APP/APR da instalação', { ementa: '220231-0' }),
      item('pos-042', 'Recomendações da análise de riscos implementadas com prazo e responsável', 'NR-20, 20.7.6', 'MTE-NR28-S3', 'Montar o plano de ação das recomendações', { ementa: '220301-4' }),
      item('pos-043', 'Procedimentos operacionais escritos e divulgados (descarga do caminhão-tanque, medição dos tanques, abastecimento)', 'NR-20, 20.9.1', 'MTE-NR28-S4', 'Escrever os procedimentos e treinar a equipe', { ementa: '220236-0' }),
      item('pos-044', 'Plano de resposta a emergências para vazamento, derramamento, incêndio e explosão', 'NR-20, 20.15.1', 'MTE-NR28-S4', 'Elaborar o plano com cenários e ações de resposta', { ementa: '220275-1' }),
      item('pos-045', 'Simulados de emergência ao menos uma vez por ano, durante a jornada, com registro', 'NR-20, 20.15.5', 'MTE-NR28-S3', 'Programar e registrar o simulado anual', { ementa: '220279-4' }),
      item('pos-046', 'Descarga com área isolada, motor do caminhão desligado, extintor posicionado e acompanhamento do posto', 'Lei 9.847/1999, art. 3º, VIII; regulamento da ANP para a revenda', 'ANP-ART3-VIII', 'Isolar a área e seguir o procedimento de descarga', { gravidade: 'CRITICA', placas: ['ID-01', 'AL-02'] }),
    ],
  },
  {
    id: 'pos-area-05-anp-ambiental',
    nome: 'ANP e meio ambiente',
    descricao: 'Autorização da ANP, informações ao consumidor, qualidade, licença ambiental e SASC',
    itens: [
      item('pos-050', 'Autorização da ANP para a revenda varejista vigente', 'Lei 9.847/1999, art. 3º, I', 'ANP-ART3-I', 'Regularizar a autorização antes de operar', { gravidade: 'CRITICA' }),
      item('pos-051', 'Alterações cadastrais (sócios, bandeira, tanques, bicos) comunicadas à ANP', 'Lei 9.847/1999, art. 3º, XII', 'ANP-ART3-XII', 'Atualizar o cadastro na ANP'),
      item('pos-052', 'Tanques, bombas e equipamentos instalados e operados conforme as normas', 'Lei 9.847/1999, art. 3º, IX', 'ANP-ART3-IX', 'Corrigir as instalações em desacordo'),
      item('pos-053', 'Combustível dentro da especificação; teste de qualidade feito ao consumidor quando solicitado', 'Lei 9.847/1999, art. 3º, XI', 'ANP-ART3-XI', 'Manter o kit de análise e os registros de recebimento'),
      item('pos-054', 'Informações obrigatórias ao consumidor visíveis (preços, bandeira, dados do posto e da ANP)', 'Lei 9.847/1999, art. 3º, XV', 'ANP-ART3-XV', 'Afixar o painel de preços e o quadro de avisos'),
      item('pos-055', 'Licença ambiental de operação válida e condicionantes atendidas (monitoramento, estanqueidade)', 'Resolução CONAMA 273/2000; Decreto 6.514/2008, art. 66', 'AMB-DEC6514-ART66', 'Renovar a licença e cumprir as condicionantes'),
      item('pos-056', 'SASC em funcionamento: monitoramento intersticial, câmaras de contenção secas, canaletas e caixa separadora de água e óleo limpas', 'Resolução CONAMA 273/2000; Decreto 6.514/2008, art. 66, parágrafo único, II', 'AMB-DEC6514-ART66', 'Limpar e testar o SASC e registrar o monitoramento'),
      item('pos-057', 'Óleo lubrificante usado, filtros e embalagens destinados a coletor autorizado, com comprovante', 'Resolução CONAMA 362/2005; Decreto 6.514/2008, art. 62, V', 'AMB-DEC6514-ART62', 'Contratar coletor autorizado e arquivar os certificados'),
    ],
  },
  {
    id: 'pos-area-06-uniformes-epi',
    nome: 'Uniformes e EPI',
    descricao: 'Vestimenta fornecida e lavada pelo empregador, respirador nas atividades críticas e EPI',
    itens: [
      item('pos-060', 'Uniforme e calçado adequados fornecidos gratuitamente, com conjunto extra para ao menos 1/3 dos expostos', 'NR-20, Anexo IV, 11.1 e 11.3', 'MTE-NR28-S3', 'Fornecer os uniformes e manter o estoque de troca', { ementa: '220328-6' }),
      item('pos-061', 'Uniformes higienizados pelo empregador no mínimo uma vez por semana', 'NR-20, Anexo IV, 11.2', 'MTE-NR28-S3', 'Contratar lavanderia ou lavar no posto; proibir a lavagem em casa', { ementa: '220329-4' }),
      item('pos-062', 'Respirador facial inteiro com filtro para vapores orgânicos nas atividades críticas (descarga, medição de tanque, coleta de amostra)', 'NR-20, Anexo IV, 12.1.1 e 12.1.1.1', 'MTE-NR28-S4', 'Fornecer o respirador e treinar o uso (frentista no abastecimento é dispensado)', { ementa: '220331-6', placas: ['OB-05'] }),
      item('pos-063', 'Troca periódica dos filtros do respirador conforme o fabricante e o PPR', 'NR-20, Anexo IV, 12.1 e 12.1.1.3', 'MTE-NR28-S3', 'Definir e registrar a troca dos filtros', { ementa: '220330-8' }),
      ...itensDaIndustria(['ind-034', 'ind-036', 'ind-038'], 'pos-i'),
    ],
  },
  {
    id: 'pos-area-07-servicos',
    nome: 'Troca de óleo, lubrificação e lavagem',
    descricao: 'Elevador automotivo, produtos químicos, área molhada e efluentes',
    itens: [
      item('pos-070', 'Elevador automotivo com trava mecânica e dispositivos de segurança em funcionamento; vala protegida quando fora de uso', 'NR-12, 12.5.1', 'MTE-NR28-S4', 'Revisar as travas do elevador e cobrir ou proteger a vala', { ementa: '312358-8', conferir: true, placas: ['AL-11'] }),
      ...itensDaIndustria(['ind-063', 'ind-064', 'ind-065'], 'pos-i'),
      item('pos-071', 'Área de lavagem com instalações elétricas protegidas contra umidade e dispositivo DR', 'NR-10, 10.4.1', 'MTE-NR28-S4', 'Adequar tomadas e equipamentos da área molhada', { ementa: '210042-8', conferir: true, placas: ['AL-03'] }),
      item('pos-072', 'Efluentes da lavagem e da troca de óleo direcionados à caixa separadora, sem lançamento na rede pluvial', 'Decreto 6.514/2008, art. 62, V', 'AMB-DEC6514-ART62', 'Corrigir o direcionamento das canaletas e limpar a caixa separadora'),
    ],
  },
  {
    id: 'pos-area-08-eletrica',
    nome: 'Instalações elétricas',
    descricao: 'Quadros, esquemas e qualificação (NR-10)',
    itens: itensDaIndustria(['ind-023', 'ind-025', 'ind-026', 'ind-028'], 'pos-i'),
  },
  {
    id: 'pos-area-09-incendio',
    nome: 'Prevenção e combate a incêndio',
    descricao: 'Extintores na pista e na descarga, licença do Corpo de Bombeiros e manutenção',
    itens: [
      item('pos-080', 'Extintores nas ilhas de bombas e extintor sobre rodas próximo à descarga, conforme a instrução técnica', 'Legislação estadual de segurança contra incêndio (IT de postos de combustível)', 'CBM-MEDIDAS-AUSENTES', 'Instalar os extintores exigidos e demarcar o piso', { placas: ['EM-01', 'EM-01-PISO'] }),
      ...itensDaIndustria(['ind-044', 'ind-045', 'ind-050', 'ind-051', 'ind-052', 'ind-053'], 'pos-i'),
    ],
  },
  {
    id: 'pos-area-10-loja',
    nome: 'Loja de conveniência',
    descricao: 'Prateleiras, piso, caixa e armazenamento',
    itens: [...itensDoVarejo(['var-001', 'var-002', 'var-003'], 'pos-v'), ...itensDaIndustria(['ind-033'], 'pos-i')],
  },
  {
    id: 'pos-area-11-conforto',
    nome: 'Condições sanitárias e de conforto',
    descricao: 'Sanitários, vestiários, refeições e água (NR-24)',
    itens: itensDaIndustria(['ind-067', 'ind-068', 'ind-069', 'ind-070'], 'pos-i'),
  },
];

export function modeloPostoCombustivel(organizationId = ''): ModeloDeChecklist {
  return {
    id: ID_DO_MODELO_POSTO_COMBUSTIVEL,
    organization_id: organizationId,
    nome: 'Inspeção — Posto de combustível',
    descricao:
      'Checklist de campo para postos revendedores pela NR-20 e pelo Anexo IV (benzeno): hemograma semestral, capacitação, bicos automáticos, flanela proibida, aviso do benzeno, recuperação de vapores, uniformes lavados pelo empregador, prontuário e plano de emergência, mais ANP, licença ambiental, troca de óleo, lavagem e loja, com multa pela NR-28, da ANP, ambiental e do Corpo de Bombeiros da UF.',
    ramo: 'POSTO_COMBUSTIVEL',
    norma_principal: 'NR-20 e Anexo IV; NR-1, 6, 7, 10, 12, 23, 24 e 26; Lei 9.847/1999; CONAMA 273/2000',
    versao: '2026.1',
    areas: JSON.parse(JSON.stringify(AREAS)),
    origem: 'PADRAO_DO_SISTEMA',
    ativo: true,
    created_at: '2026-11-29T00:00:00.000Z',
    updated_at: '2026-11-29T00:00:00.000Z',
  };
}
