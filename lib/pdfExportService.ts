import { gruposDoTrabalhador, trabalhadorNoGrupo } from '@/lib/ghesDoCargo';
import { jsPDF } from 'jspdf';
import autoTable, { UserOptions } from 'jspdf-autotable';
import { desenharPranchaExposicao } from './pranchaExposicao';
import { 
  ServiceOrder, 
  ESocialEvent, 
  Client, 
  Organization, 
  UserProfile,
  ServiceStage,
  ServiceTask,
  SSTWorkOrderOS,
  Employee,
  EPIDeliveryRecord,
  EPICatalogItem,
  SSTIntegrationTraining,
  SSTExamProtocol,
  TrainingAttendee,
  Contract,
  Proposal,
  SSTCATRecord
} from '@/types';
import * as XLSX from 'xlsx';
import { formatDate } from '@/lib/utils';
import { DECLARACAO_DE_INTEGRIDADE } from '@/lib/documentoHash';
import { paraWinAnsi } from '@/lib/propostaPdf';
import { localEDataDaOS } from '@/lib/ordemDeServico';
import { montarCorpoInsalubridade, montarCorpoPericulosidade, ehFatorErgonomico, ehRiscoDeAcidente } from '@/lib/laudoDados';
import type { CorpoLaudo } from '@/lib/laudoDados';
import { dataDeHoje, somarMesesISO, dataDoRegistro, dataHoraDoRegistro } from '@/lib/datas';
import { formatarCPF } from '@/lib/validacoesBr';
import { nomeDoAmbiente } from '@/lib/ambientesFisicos';
import { exameSugeridosParaAso } from '@/lib/esocialDados';
import { prazoS2210 } from '@/lib/esocialPrazos';
import { rotuloDaRevisao } from '@/lib/revisaoDocumento';
import type { RevisaoRegistrada } from '@/lib/revisaoDocumento';
import { codigoExisteNaTabela24, consultarAgente, CODIGO_AUSENCIA_DE_RISCO } from '@/lib/tabela24';
import { assinaturaDoDocumento, linhaDeResponsaveis, responsaveisDoCliente, linhaDeAssinatura } from '@/lib/responsabilidadeTecnica';
import {
  evidenciasParaImpressao,
  legendaDeImpressao,
  caixaDaImagem,
  NOTA_SOBRE_AS_FOTOGRAFIAS
} from '@/lib/evidenciasFotograficas';
import type { ImagemParaImpressao } from '@/lib/evidenciasFotograficas';
import type { AssinaturaDoDocumento } from '@/lib/responsabilidadeTecnica';
import type { PgrActionPlanItem, TechnicalProfessional, TechnicalResponsibility, TechnicalRoleCode } from '@/types';
import { VERSAO_DO_DOCUMENTO } from '@/lib/versaoDoDocumento';
import { BASE_POR_EXTENSO } from '@/lib/catalogoDeTreinamentos';
import {
  NR17_ASPECTOS,
  NR17_ALTERNATIVAS_DE_PREVENCAO,
  NR17_GATILHOS_DA_AET,
  CONCLUSAO_POR_EXTENSO,
  ABORDAGEM_POR_EXTENSO,
  dispensadaDeElaborarAET,
  NR17_FUNDAMENTO_DA_DISPENSA,
  faltasDaAEP,
  gatilhosQueObrigamAET,
  NR17_NORMA_DE_REGENCIA
} from '@/lib/nr17';
import {
  classificarRisco,
  matrizDoModelo,
  FAIXAS_DO_MODELO,
  DECISAO_POR_NIVEL
} from '@/lib/classificacaoDeRisco';
import { calculateSesmtDimensioning } from '@/lib/nr4';
import { descreverSituacao } from '@/lib/situacaoOperacional';
import {
  acoesDoPlano,
  alteracoesDePrazo,
  dataBR,
  dataValida,
  indicadorNoPrazo as indicadorNoPrazoDoPlano,
  prazoAlterado
} from '@/lib/planoDeAcao';
import type { AcaoDoPlano } from '@/lib/planoDeAcao';
import {
  montarPcmso,
  ehAsbesto,
  funcoesDoGhe,
  procedimentoVedado,
  agentesDoAnexoI,
  criterioDoExame,
  prazoDeDispensaDoDemissional,
  relatorioAnalitico,
  relatorioPodeSerSimplificado,
  MINIMO_PARA_CATEGORIZAR,
  ehAvaliacaoClinica,
  ehAusenciaDeRisco,
  ehCancerigeno,
  ehRadiacaoIonizante,
  codigoDo,
  OCASIOES
} from '@/lib/pcmso';
import {
  PCMSO_NORMA_DE_REGENCIA,
  PCMSO_SOBRE_A_REVISAO,
  PCMSO_OBJETIVO,
  PCMSO_CAMPO_DE_APLICACAO,
  PCMSO_HARMONIZACAO,
  PCMSO_DIRETRIZES,
  PCMSO_ACOES_DE_VIGILANCIA,
  PCMSO_SEM_CARATER_DE_SELECAO,
  PCMSO_BASE_LEGAL,
  PCMSO_VEDACOES,
  PCMSO_RESPONSABILIDADES,
  PCMSO_RESPONSABILIDADES_CFM,
  PCMSO_EXAMES_E_PRAZOS,
  PCMSO_REGRAS_DOS_COMPLEMENTARES,
  PCMSO_IMUNIZACAO,
  PCMSO_ANEXO_I_TEXTO,
  PCMSO_ASO_EMISSAO,
  PCMSO_ASO_CONTEUDO,
  PCMSO_ASO_APTIDOES_ESPECIFICAS,
  PCMSO_ASO_RECIBO,
  PCMSO_ASO_CFM,
  PCMSO_CONDUTAS,
  PCMSO_CONDUTAS_LEGAIS,
  PCMSO_PRONTUARIO,
  PCMSO_PRONTUARIO_CFM,
  PCMSO_SIGILO,
  PCMSO_RELATORIO_CAPUT,
  PCMSO_RELATORIO_CONTEUDO,
  PCMSO_RELATORIO_REGRAS,
  PCMSO_ESOCIAL,
  PCMSO_CHECKLIST,
  PCMSO_CHECKLIST_SITUACOES,
  PCMSO_CHECKLIST_LEGENDA,
  PCMSO_GUARDA_DO_PRONTUARIO,
  PCMSO_DECLARACAO_DA_ORGANIZACAO,
  PCMSO_NOTA_HIV_POS_EXPOSICAO,
  PCMSO_MEI_ME_EPP,
  PCMSO_ADVERTENCIAS
} from '@/lib/pcmsoModelo';
import { itemDaNr07 } from '@/lib/nr07Texto';
import { RESULTADO_RESTRITO } from '@/lib/resultadosDeExame';
import { consultarProcedimento } from '@/lib/tabela27';
import { fonte } from '@/lib/pcmsoFontes';
import {
  VIGENCIA_DO_CAPITULO_1_5,
  REQUISITO_17_4_4,
  REQUISITO_17_4_7,
  ehRiscoPsicossocial,
  resumoPsicossocial,
  avaliacaoIniciada,
  faltasPsicossociais,
  faltasDeInventarioPsicossocial,
  riscosPsicossociaisSemAEP,
  linhasDosFatores,
  linhasDoMetodo,
  linhasDosRequisitos
} from '@/lib/psicossocial';
import {
  PGR_NORMA_DE_REGENCIA,
  PGR_SEVERIDADE_CABECALHO,
  PGR_SEVERIDADE,
  PGR_PROBABILIDADE_REGRAS,
  PGR_PROBABILIDADE_FISICO_QUIMICO,
  PGR_PROBABILIDADE_REFERENCIAS,
  PGR_PROBABILIDADE_BIOLOGICO,
  PGR_PROBABILIDADE_ACIDENTE,
  PGR_PROBABILIDADE_ERGONOMICO,
  PGR_REGRAS_DE_DECISAO,
  PGR_STATUS_DO_PLANO,
  PGR_CHECKLIST,
  ONDE_PREENCHER_GESTAO_PGR,
  ONDE_PREENCHER_RISCO,
  textoDoCampoGestao,
  faltasDoRegistroGestao,
  filtrarRegistrosGestaoPgr,
  registrosGestaoCompletos,
  ancoraDaProximaRevisaoPgr,
  justificativaDoRiscoCompleta,
  medidaAdministrativaCompleta,
  situacaoDoItemChecklistPgr
} from '@/lib/pgrModelo';
import type { TipoRegistroGestaoPgr } from '@/lib/pgrModelo';
import {
  PGRTR_NORMA_DE_REGENCIA,
  MEDIDAS_31_3_5,
  TEMAS_31_6_A_31_17,
  EXAMES_31_3_7,
  coberturaDosTipos,
  tipoDoRiscoNR31,
  dimensionarSestr,
  dimensionarCipatr
} from '@/lib/pgrtrModelo';

/**
 * POR QUE NAO HA SINAL DE CONFERIDO EM NENHUM TEXTO DESTE ARQUIVO
 *
 * O jsPDF escreve a string em WinAnsi. Quando ela traz UM caractere de fora
 * dessa tabela, ele troca a CODIFICACAO DA STRING INTEIRA para UTF-16BE sem
 * marcar isso no PDF - e o leitor entao desenha cada byte como um caractere.
 * "Regular" com o sinal de conferido no fim saia impresso "R e g u l a r '",
 * letra por letra, e foi assim que o Kit Admissional chegou ao cliente.
 *
 * FORA da tabela (nao usar): U+2713 e U+2714 conferido, U+2715 a U+2718 cruz,
 * U+2192 seta, U+25A0 quadrado, U+26A0 aviso, U+2514 canto de arvore, e os
 * demais simbolos acima de U+2026.
 *
 * DENTRO da tabela (pode usar): acentos, °, º, • bullet, – e — travessoes,
 * … reticencias, « » › chevrons.
 *
 * scripts/verificar-kit-admissional.mjs falha se algum dos proibidos voltar.
 */

// Helper to format currency
const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
};

interface ExportServiceSummaryOptions {
  title?: string;
  subtitle?: string;
  filterStatus?: string;
  organization: Organization;
  clients: Client[];
  serviceOrders: ServiceOrder[];
  profiles?: UserProfile[];
}

interface ExportSingleOSOptions {
  organization: Organization;
  client?: Client;
  serviceOrder: ServiceOrder;
  profiles?: UserProfile[];
}

interface ExportESocialEventsOptions {
  title?: string;
  organization: Organization;
  clients: Client[];
  events: ESocialEvent[];
  filterType?: string;
  filterStatus?: string;
}

/**
 * Adds standard PrevSafe SST Header & Footer to a jsPDF document
 */
function applyDocumentTheme(
  doc: jsPDF, 
  title: string, 
  subtitle: string, 
  organization: Organization
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  
  // Header background bar
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 28, 'F');

  // Brand Name
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(organization.name || organization.legal_name || 'PREVSAFE SST', 14, 12);

  // Document Title in Header
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text(`Sistema de Gestão Ocupacional e eSocial SST`, 14, 18);

  // Date/Time on the right
  const nowStr = `${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  doc.setFontSize(8);
  doc.text(`Gerado em: ${nowStr}`, pageWidth - 14, 12, { align: 'right' });
  doc.text(`Doc: ${organizationDocumentLine(organization)}`, pageWidth - 14, 18, { align: 'right' });

  // Accent Line
  doc.setFillColor(79, 70, 229); // indigo-600
  doc.rect(0, 28, pageWidth, 2, 'F');

  // Document Title in body
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 40);

  // Subtitle
  if (subtitle) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(subtitle, 14, 46);
  }
}

/**
 * Adds footer with page numbers
 */
function applyPageNumbers(doc: jsPDF) {
  const pageCount = (doc as any).internal.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.setFont('helvetica', 'normal');

    // Bottom line
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);

    // Carimbo da versao que gerou o documento. Sem ele nao ha como saber, do
    // PDF na mao, se ele saiu de um build antigo guardado no cache do
    // navegador - foi exatamente o que aconteceu depois da primeira correcao.
    // Vai junto do texto da esquerda: centralizado colidiria com ele.
    doc.text(
      `PrevSafe – G Monteiro Empreendimentos Ltda  |  ${VERSAO_DO_DOCUMENTO}`,
      14, pageHeight - 7
    );
    doc.text(`Página ${i} de ${pageCount}`, pageWidth - 14, pageHeight - 7, { align: 'right' });
  }
}

/**
 * Export a complete summary report of Service Orders (OS) to PDF
 */
// Responsabilidade tecnica dos laudos: vem sempre das Configuracoes da empresa.
// Um PDF entregue ao cliente nunca pode sair com nome/CREA/CRM inventados.
const RT_NAO_INFORMADO = 'Não informado (preencha em Configurações > Responsabilidade Técnica)';
const NAO_INFORMADO = 'Não informado';
const LINHA_PARA_PREENCHER = '____________________';
const SEM_RISCO_NO_INVENTARIO = 'Nenhum agente desta natureza no inventário de riscos (PGR)';
const LINHA_CURTA = '________';

/**
 * Quadro de assinatura do PGR, em milimetros.
 *
 * O quadro tinha 18,6 x 8,8 mm - a largura que sobrava depois de cinco colunas
 * de texto, e a altura de uma linha. Nao cabe rubrica a mao, e nao cabe o
 * carimbo visual de uma assinatura digital, que sai com cerca de 65 x 22 mm.
 * Um campo de assinatura que nao cabe a assinatura obriga a assinar por cima
 * do texto da linha de baixo.
 */
const ASSINATURA_LARGURA_MM = 66;
const ASSINATURA_ALTURA_MM = 26;
const TIPO_DE_ESTABELECIMENTO: Record<string, string> = {
  MATRIZ: 'Matriz',
  FILIAL: 'Filial',
  OBRA: 'Obra de construção civil (CNO)',
  POSTO_SERVICO: 'Posto de trabalho externo'
};
// Documento para o empregador: so apto ou inapto (NR-07, 7.5.19.1, "e"). "Apto
// com restricao" contaria ao RH que ha uma restricao, que pertence ao prontuario.
const RESULTADO_ASO: Record<string, string> = {
  APTO: 'Apto',
  INAPTO: 'Inapto',
  APTO_COM_RESTRICAO: 'Apto'
};
const TIPO_DE_ASO: Record<string, string> = {
  ADMISSIONAL: 'Admissional',
  PERIODICO: 'Periódico',
  RETORNO_TRABALHO: 'Retorno ao trabalho',
  MUDANCA_RISCO: 'Mudança de risco ocupacional',
  DEMISSIONAL: 'Demissional'
};

function technicalResponsibleLine(organization: Organization): string {
  const name = organization?.technical_responsible_name?.trim();
  if (!name) return RT_NAO_INFORMADO;
  const parts = [
    organization?.technical_responsible_title?.trim(),
    organization?.technical_responsible_council?.trim(),
    organization?.technical_responsible_art?.trim() ? `ART ${organization.technical_responsible_art.trim()}` : ''
  ].filter(Boolean);
  return parts.length > 0 ? `${name} (${parts.join(' - ')})` : name;
}

function technicalResponsibleName(organization: Organization): string {
  return organization?.technical_responsible_name?.trim() || RT_NAO_INFORMADO;
}

/**
 * Por que a dispensa do item 17.3.4 da NR-17 ficou indefinida.
 *
 * Sao dois motivos diferentes - falta o porte, ou falta o grau de risco - e o
 * texto mandava preencher o PORTE nos dois casos, inclusive quando ele ja
 * estava preenchido e o que faltava era o grau.
 */
function motivoDaDispensaIndefinida(client: Client): string {
  const temPorte = Boolean(String(client?.porte || '').trim());
  const faltando = temPorte
    ? 'Grau de risco NR-04 não classificado'
    : 'Porte da organização não informado';
  return `${faltando}: a dispensa de elaborar a AET do item 17.3.4 da NR-17 alcança ME e EPP de `
    + 'graus de risco 1 e 2 e o MEI, e depende dos dois campos. Até que estejam preenchidos, este '
    + 'documento não afirma nem nega a dispensa (CRM > Clientes & Unidades, ao editar o cliente).';
}

/** CNAE do cliente, ou aviso de pendencia. Nunca um CNAE de exemplo. */
function cnaeLine(client: Client): string {
  return client?.main_cnae?.trim() || 'CNAE NÃO INFORMADO';
}

/** Grau de risco do Anexo I da NR-04, ou aviso de pendencia. Nunca estimado. */
function riskDegreeLine(client: Client): string {
  return client?.risk_degree
    ? `Grau ${client.risk_degree} (NR-04)`
    : 'GRAU DE RISCO NÃO CLASSIFICADO';
}

/**
 * Documento do cliente (CNPJ/CPF/CAEPF/CNO), ou aviso de pendencia.
 *
 * O fallback antigo era '00.000.000/0001-00' - um CNPJ de aparencia valida que
 * nao pertence a ninguem. Num documento entregue ao cliente, um numero errado e
 * pior que um campo declaradamente vazio.
 */
function clientDocumentLine(client?: Client | null): string {
  return client?.document_number?.trim() || 'DOCUMENTO NÃO INFORMADO';
}

/**
 * Codigo da EMISSAO, nao da revisao (auditoria 28/12/2026, Fase 2).
 *
 * PGR, AEP, psicossocial e PCMSO saiam sempre "REV00" com a data de hoje:
 * a segunda, a terceira e a decima emissao se apresentavam como elaboracao
 * inicial, e o historico de revisoes - que o subitem 1.5.7.3.3.1 da NR-01
 * manda manter por 20 anos - era mascarado pelo proprio documento. O
 * sistema tem o registro de documentos/versoes (types Document e
 * DocumentVersion), mas ele nao e alimentado pela geracao destes PDFs nem
 * chega aos geradores: nao ha de onde derivar um REVnn verdadeiro.
 *
 * Entao o codigo carrega a data de emissao, que e fato, e a ficha declara
 * que a revisao nao e controlada. Numerar a revisao continua possivel -
 * no controle de revisoes, por quem confere o historico de emissoes.
 */
function codigoDeEmissao(
  prefixo: string,
  client: Client,
  emissao: string,
  revisao?: RevisaoRegistrada
): string {
  const inscricao = (client.document_number || '').replace(/\D/g, '') || 'SEM-INSCRICAO';
  // Com emissao registrada no cadastro de documentos (fechamento da
  // auditoria), o codigo carrega a revisao real; sem registro, carrega a
  // data - fato - e a ficha declara a revisao nao controlada.
  return revisao
    ? `${prefixo}-${inscricao}-${rotuloDaRevisao(revisao.numero)}`
    : `${prefixo}-${inscricao}-${emissao}`;
}

const REVISAO_NAO_CONTROLADA =
  'Não controlada pelo sistema — confira o histórico de emissões e numere a revisão antes de entregar';

/** Texto da ficha: revisao real quando registrada, declaracao honesta sem. */
function textoDaRevisao(revisao?: RevisaoRegistrada): string {
  return revisao
    ? `${rotuloDaRevisao(revisao.numero)} — emissão registrada no cadastro de documentos ` +
      `(${revisao.historico.length} emissão(ões) anterior(es) do mesmo documento)`
    : REVISAO_NAO_CONTROLADA;
}

/** Documento da organizacao emitente, ou aviso de pendencia. */
function organizationDocumentLine(organization?: Organization | null): string {
  return organization?.document_number?.trim() || 'CNPJ NÃO INFORMADO';
}

/**
 * Quem assina ESTE documento, para ESTE cliente.
 *
 * Os documentos saiam todos com organization.technical_responsible_name - um
 * nome so para a consultoria inteira. Assinar como responsavel tecnico de um
 * contrato que nao e seu tem consequencia legal, e a NR-07 ainda separa o
 * medico COORDENADOR do PCMSO (item 7.4.1 "c") do medico que REALIZOU o exame
 * (item 7.5.19.1 "g").
 *
 * Sem ninguem atribuido ao cliente, o nome geral continua saindo - senao todo
 * documento ja emitido viraria "NAO INFORMADO" de um dia para o outro - mas
 * `pendencia` volta preenchida e o documento imprime isso.
 */
function assinaturaDoCliente(
  papel: TechnicalRoleCode,
  client: Client,
  organization: Organization,
  data: string,
  profissionais?: TechnicalProfessional[],
  atribuicoes?: TechnicalResponsibility[]
): AssinaturaDoDocumento {
  const medico = papel === 'PCMSO_COORD'
    || papel === 'PCMSO_ELABORADOR'
    || papel === 'MEDICO_EXAMINADOR';
  return assinaturaDoDocumento(papel, {
    atribuicoes,
    profissionais,
    clientId: client?.id,
    data,
    nomeDaOrganizacao: medico
      ? organization?.pcmso_physician_name
      : organization?.technical_responsible_name,
    linhaDaOrganizacao: medico
      ? pcmsoPhysicianLine(organization)
      : technicalResponsibleLine(organization)
  });
}

function pcmsoPhysicianLine(organization: Organization): string {
  const name = organization?.pcmso_physician_name?.trim();
  if (!name) return RT_NAO_INFORMADO;
  const parts = [
    organization?.pcmso_physician_crm?.trim(),
    organization?.pcmso_physician_rqe?.trim() ? `RQE ${organization.pcmso_physician_rqe.trim()}` : ''
  ].filter(Boolean);
  return parts.length > 0 ? `${name} (${parts.join(' / ')})` : name;
}


/** Saida de um gerador de PDF: baixar direto ou devolver os bytes (assinatura A1). */
export interface PdfGerado {
  bytes: Uint8Array;
  arquivo: string;
}

export function exportServiceOrdersSummaryPdf({
  title = 'Relatório Geral de Ordens de Serviço (SST)',
  subtitle = 'Resumo consolidado de entregas técnicas, status de SLA e prazos vigentes',
  organization,
  clients,
  serviceOrders,
  profiles = []
}: ExportServiceSummaryOptions) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  applyDocumentTheme(doc, title, subtitle, organization);

  // Summary Metrics Banner
  const total = serviceOrders.length;
  const inProgress = serviceOrders.filter(o => o.status === 'IN_PROGRESS' || o.status === 'READY' || o.status === 'SCHEDULED').length;
  const completed = serviceOrders.filter(o => o.status === 'COMPLETED' || o.status === 'ACCEPTED').length;
  const delayed = serviceOrders.filter(o => {
    if (o.status === 'COMPLETED' || o.status === 'CANCELLED') return false;
    return new Date(o.due_date) < new Date();
  }).length;
  const rework = serviceOrders.filter(o => o.status === 'REWORK').length;

  const startY = subtitle ? 52 : 46;

  // KPI boxes in PDF
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, startY, 269, 14, 2, 2, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, startY, 269, 14, 2, 2, 'D');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(`Total de O.S.: ${total}`, 20, startY + 9);

  doc.setTextColor(79, 70, 229);
  doc.text(`Em Andamento: ${inProgress}`, 75, startY + 9);

  doc.setTextColor(22, 163, 74);
  doc.text(`Concluídas/Aceitas: ${completed}`, 135, startY + 9);

  doc.setTextColor(220, 38, 38);
  doc.text(`Atrasadas (Fora do SLA): ${delayed}`, 200, startY + 9);

  if (rework > 0) {
    doc.setTextColor(217, 119, 6);
    doc.text(`Em Retrabalho: ${rework}`, 255, startY + 9);
  }

  // Prepare table rows
  const tableData = serviceOrders.map(os => {
    const client = clients.find(c => c.id === os.client_id);
    const clientName = client?.trade_name || client?.legal_name || 'Cliente';
    const isDelayed = os.status !== 'COMPLETED' && os.status !== 'CANCELLED' && new Date(os.due_date) < new Date();
    
    // Status translation
    let statusLabel: string = os.status;
    if (os.status === 'IN_PROGRESS') statusLabel = 'EM ANDAMENTO';
    else if (os.status === 'COMPLETED') statusLabel = 'CONCLUÍDA';
    else if (os.status === 'ACCEPTED') statusLabel = 'ACEITA';
    else if (os.status === 'WAITING_ACCEPTANCE') statusLabel = 'AGUARD. ACEITE';
    else if (os.status === 'REWORK') statusLabel = 'RETRABALHO';
    else if (os.status === 'SCHEDULED') statusLabel = 'AGENDADA';
    else if (os.status === 'CANCELLED') statusLabel = 'CANCELADA';

    const completedStages = os.stages.filter(s => s.status === 'COMPLETED').length;
    const totalStages = os.stages.length;
    const progress = totalStages > 0 ? `${Math.round((completedStages / totalStages) * 100)}% (${completedStages}/${totalStages})` : '100%';

    return [
      os.os_number || `OS-${os.id.slice(0, 5).toUpperCase()}`,
      clientName,
      os.title,
      os.technical_responsible_name || 'Técnico Responsável',
      formatDate(os.due_date),
      isDelayed ? `${statusLabel} (ATRASADA)` : statusLabel,
      progress
    ];
  });

  autoTable(doc, {
    startY: startY + 18,
    head: [['Nº OS', 'Cliente', 'Serviço / Escopo', 'Responsável Técnico', 'Prazo SLA', 'Status', 'Progresso']],
    body: tableData,
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      valign: 'middle'
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    columnStyles: {
      0: { cellWidth: 26, fontStyle: 'bold' },
      1: { cellWidth: 46 },
      2: { cellWidth: 70 },
      3: { cellWidth: 42 },
      4: { cellWidth: 24, halign: 'center' },
      5: { cellWidth: 35, halign: 'center' },
      6: { cellWidth: 26, halign: 'center' }
    },
    didParseCell: (data) => {
      // Highlight delayed or rework rows in status column
      if (data.section === 'body' && data.column.index === 5) {
        const text = String(data.cell.raw);
        if (text.includes('ATRASADA')) {
          data.cell.styles.textColor = [220, 38, 38];
          data.cell.styles.fontStyle = 'bold';
        } else if (text.includes('CONCLUÍDA') || text.includes('ACEITA')) {
          data.cell.styles.textColor = [22, 163, 74];
          data.cell.styles.fontStyle = 'bold';
        } else if (text.includes('RETRABALHO')) {
          data.cell.styles.textColor = [217, 119, 6];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    }
  });

  applyPageNumbers(doc);

  const filename = `relatorio-ordens-servico-sst-${dataDeHoje()}.pdf`;
  doc.save(filename);
}

/**
 * Export an individual Service Order (OS) Detailed Dossier to PDF
 */
export function exportSingleServiceOrderPdf({
  organization,
  client,
  serviceOrder,
  profiles = []
}: ExportSingleOSOptions) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const title = `Dossiê Técnico da O.S.: ${serviceOrder.os_number || 'OS-' + serviceOrder.id.slice(0, 6)}`;
  const subtitle = `Cliente: ${client?.trade_name || client?.legal_name || 'Cliente'} | CNPJ: ${clientDocumentLine(client)}`;

  applyDocumentTheme(doc, title, subtitle, organization);

  const pageWidth = doc.internal.pageSize.getWidth();
  let currentY = 54;

  // OS Overview Card
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, currentY, pageWidth - 28, 38, 2, 2, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, currentY, pageWidth - 28, 38, 2, 2, 'D');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('DADOS GERAIS DA ORDEM DE SERVIÇO', 18, currentY + 7);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);

  doc.text(`Título / Escopo: ${serviceOrder.title}`, 18, currentY + 14);
  doc.text(`Responsável Técnico: ${serviceOrder.technical_responsible_name?.trim() || 'NAO INFORMADO'}`, 18, currentY + 20);
  doc.text(`Gestor Operacional: ${serviceOrder.manager_name || 'Engenharia de Segurança SST'}`, 18, currentY + 26);
  doc.text(`Prazo Final (SLA): ${formatDate(serviceOrder.due_date)}`, 18, currentY + 32);

  // Right column inside overview
  const col2X = pageWidth / 2 + 10;
  doc.text(`Status Atual: ${serviceOrder.status}`, col2X, currentY + 14);
  doc.text(`Prioridade: ${serviceOrder.priority}`, col2X, currentY + 20);
  doc.text(`Pausa de SLA: ${serviceOrder.sla_is_paused ? 'SIM (Aguardando Retorno do Cliente)' : 'NÃO (SLA Ativo)'}`, col2X, currentY + 26);
  doc.text(`Data de Abertura: ${formatDate(serviceOrder.created_at)}`, col2X, currentY + 32);

  currentY += 46;

  // Stages and tasks breakdown table
  const stagesData: any[] = [];
  serviceOrder.stages.forEach((stage, sIdx) => {
    stagesData.push([
      `Etapa ${sIdx + 1}`,
      stage.name,
      stage.status === 'COMPLETED' ? 'CONCLUÍDA' : stage.status === 'WAITING_CLIENT' ? 'AGUARD. CLIENTE' : 'EM ANDAMENTO',
      `${stage.progress || 0}%`,
      stage.completed_at ? formatDate(stage.completed_at) : '-'
    ]);

    // Add sub-tasks if any
    stage.tasks.forEach((t, tIdx) => {
      stagesData.push([
        `   » Tarefa ${sIdx + 1}.${tIdx + 1}`,
        `   ${t.name}`,
        t.status === 'COMPLETED' ? 'OK' : 'PENDENTE',
        `-`,
        t.due_date ? formatDate(t.due_date) : '-'
      ]);
    });
  });

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('CRONOGRAMA DE ETAPAS E TAREFAS TÉCNICAS', 14, currentY);

  autoTable(doc, {
    startY: currentY + 4,
    head: [['Item', 'Descrição da Etapa / Tarefa', 'Status', 'Horas Estimadas', 'Data Conclusão / Prazo']],
    body: stagesData,
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [30, 41, 59]
    },
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold'
    },
    columnStyles: {
      0: { cellWidth: 35, fontStyle: 'bold' },
      1: { cellWidth: 75 },
      2: { cellWidth: 30, halign: 'center' },
      3: { cellWidth: 22, halign: 'center' },
      4: { cellWidth: 26, halign: 'center' }
    },
    didParseCell: (data) => {
      if (data.section === 'body') {
        const itemText = String(data.row.raw[0] || '');
        if (itemText.includes('»')) {
          data.cell.styles.fillColor = [248, 250, 252];
          data.cell.styles.textColor = [100, 116, 139];
          data.cell.styles.fontSize = 7.5;
        } else {
          data.cell.styles.fontStyle = 'bold';
        }
      }
    }
  });

  // Observations / Signatures
  const finalY = (doc as any).lastAutoTable.finalY + 12;

  if (finalY < 230) {
    // Signature block
    doc.setDrawColor(15, 23, 42);
    doc.line(20, finalY + 25, 90, finalY + 25);
    doc.line(pageWidth - 90, finalY + 25, pageWidth - 20, finalY + 25);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(serviceOrder.technical_responsible_name || 'Responsável Técnico SST', 55, finalY + 29, { align: 'center' });
    doc.text(client?.trade_name || client?.legal_name || 'Representante Legal do Cliente', pageWidth - 55, finalY + 29, { align: 'center' });

    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text('PrevSafe Engenharia e Medicina do Trabalho', 55, finalY + 33, { align: 'center' });
    doc.text('Aceite Técnico / Validação de Entrega', pageWidth - 55, finalY + 33, { align: 'center' });
  }

  applyPageNumbers(doc);

  const filename = `dossie-os-${(serviceOrder.os_number || serviceOrder.id).replace(/\s+/g, '-').toLowerCase()}.pdf`;
  doc.save(filename);
}

/**
 * Export eSocial Event Logs and Transmission Statuses to PDF
 */
export function exportESocialEventLogsPdf({
  title = 'Relatório de Logs e Transmissões eSocial SST',
  organization,
  clients,
  events,
  filterType,
  filterStatus
}: ExportESocialEventsOptions) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const subtitle = `Ambiente: ${organization.name || 'Produção'} | Eventos Oficiais: S-2210 (CAT), S-2220 (ASO), S-2230 (Afastamento), S-2240 (Riscos Ambientais), S-3000 (Exclusão)`;

  applyDocumentTheme(doc, title, subtitle, organization);

  const startY = 52;

  // KPI Metrics Banner
  const total = events.length;
  const success = events.filter(e => e.status === 'SUCCESS').length;
  const ready = events.filter(e => e.status === 'READY_TO_SEND' || e.status === 'DRAFT' || e.status === 'VALIDATED').length;
  const processing = events.filter(e => e.status === 'PROCESSING').length;
  const rejected = events.filter(e => e.status === 'REJECTED').length;

  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, startY, 269, 14, 2, 2, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, startY, 269, 14, 2, 2, 'D');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(`Total de Eventos: ${total}`, 20, startY + 9);

  doc.setTextColor(22, 163, 74);
  doc.text(`Transmitidos com Sucesso (Protocolados): ${success}`, 75, startY + 9);

  doc.setTextColor(79, 70, 229);
  doc.text(`Prontos / Validados: ${ready}`, 160, startY + 9);

  doc.setTextColor(220, 38, 38);
  doc.text(`Rejeitados / Inconsistências: ${rejected}`, 215, startY + 9);

  // Prepare table rows
  const tableData = events.map(evt => {
    const client = clients.find(c => c.id === evt.client_id);
    const clientName = client?.trade_name || client?.legal_name || 'Cliente';

    let statusLabel: string = evt.status;
    if (evt.status === 'SUCCESS') statusLabel = 'SUCESSO (RECIBO)';
    else if (evt.status === 'READY_TO_SEND') statusLabel = 'PRONTO P/ ENVIO';
    else if (evt.status === 'PROCESSING') statusLabel = 'PROCESSANDO NO GOV';
    else if (evt.status === 'REJECTED') statusLabel = 'REJEITADO (ERRO)';
    else if (evt.status === 'DRAFT') statusLabel = 'RASCUNHO';
    else if (evt.status === 'VALIDATED') statusLabel = 'VALIDADO (XML OK)';

    const receiptOrError = evt.receipt_number 
      ? `Recibo: ${evt.receipt_number}` 
      : evt.validation_errors?.length 
        ? `Erro: ${evt.validation_errors[0]}` 
        : evt.protocol_number 
          ? `Prot: ${evt.protocol_number}` 
          : 'Aguardando Lote';

    return [
      evt.event_type,
      clientName,
      evt.worker_name || 'Trabalhador',
      evt.worker_cpf || 'CPF',
      evt.worker_cbo || '-',
      evt.event_number || `Ambiente: ${evt.environment}`,
      statusLabel,
      receiptOrError,
      evt.transmitted_at ? formatDate(evt.transmitted_at) : (evt.created_at ? formatDate(evt.created_at) : '-')
    ];
  });

  autoTable(doc, {
    startY: startY + 18,
    head: [['Evento', 'Empresa / Empregador', 'Trabalhador', 'CPF', 'CBO', 'Ambiente / Cód.', 'Status Transmissão', 'Recibo / Diagnóstico eSocial', 'Data Evento']],
    body: tableData,
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      valign: 'middle'
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    columnStyles: {
      0: { cellWidth: 20, fontStyle: 'bold', halign: 'center' },
      1: { cellWidth: 42 },
      2: { cellWidth: 38 },
      3: { cellWidth: 24, halign: 'center' },
      4: { cellWidth: 18, halign: 'center' },
      5: { cellWidth: 26, halign: 'center' },
      6: { cellWidth: 32, halign: 'center' },
      7: { cellWidth: 50 },
      8: { cellWidth: 19, halign: 'center' }
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 6) {
        const text = String(data.cell.raw);
        if (text.includes('SUCESSO')) {
          data.cell.styles.textColor = [22, 163, 74];
          data.cell.styles.fontStyle = 'bold';
        } else if (text.includes('REJEITADO')) {
          data.cell.styles.textColor = [220, 38, 38];
          data.cell.styles.fontStyle = 'bold';
        } else if (text.includes('PRONTO') || text.includes('VALIDADO')) {
          data.cell.styles.textColor = [79, 70, 229];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    }
  });

  applyPageNumbers(doc);

  const filename = `relatorio-esocial-sst-logs-${dataDeHoje()}.pdf`;
  doc.save(filename);
}

/**
 * Ordem de servico de SST (NR-01, 1.4.1, "c"; CLT, art. 157, II) em PDF.
 *
 * O conteudo vem da OS gravada, montada por lib/ordemDeServico.ts: os riscos
 * do inventario do GHE (risks_detail), as medidas de prevencao adotadas, a
 * emergencia do estabelecimento e as pendencias do cadastro. Nada e escrito
 * aqui no lugar de um dado que falta: campo vazio sai "Nao informado" ou
 * remete as pendencias, que abrem o documento numa caixa de destaque.
 *
 * Os fallbacks antigos eram texto plausivel - "Matriz Operacional", "GHE
 * Padrao", "C.A. Valido", "Riscos inerentes as atividades normais", "Sede da
 * Empresa" -, a assinatura saia como "Biometria Facial" qualquer que fosse o
 * metodo, e a declaracao dizia que o trabalhador "foi devidamente treinado":
 * a OS informa, nao comprova treinamento.
 *
 * OS gravadas antes de risks_detail existir saem com a tabela por categoria.
 * Com options.doc, desenha no documento recebido (o lote) e nao numera as
 * paginas nem salva: quem chamou faz isso no fim.
 */
export function exportWorkOrderOSPDF(
  os: SSTWorkOrderOS,
  organization: Organization,
  options?: { returnBlob?: boolean; saveFile?: boolean; doc?: jsPDF }
): jsPDF {
  const emLote = !!options?.doc;
  const doc = options?.doc || new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const TOPO = 32;
  // O rodape de applyPageNumbers ocupa os ultimos 12 mm da pagina.
  const MARGEM_INFERIOR = 18;
  type Cor = [number, number, number];
  const BRANCO: Cor = [255, 255, 255];

  // A Helvetica do jsPDF so desenha WinAnsi (comentario no topo deste
  // arquivo). Fonte, danos, avaliacao, EPI e emergencia sao digitados no
  // cadastro: um "menor ou igual" num limite de tolerancia, ou um emoji,
  // faria a celula inteira sair ilegivel. Todo texto passa por paraWinAnsi,
  // a mesma troca do PDF da proposta.
  const escrever = (t: unknown, x: number, y: number, opcoes?: { align?: 'left' | 'center' | 'right' }) => {
    doc.text(paraWinAnsi(t), x, y, opcoes);
  };
  const texto = (v: unknown) => String(v ?? '').trim();
  // O gerador grava "Nao informado" (com til) quando o cadastro nao tem o dado.
  const informado = (v: unknown) => {
    const t = texto(v);
    return /^n[ãa]o informad[oa]$/i.test(t) ? '' : t;
  };
  const lista = (v: unknown): string[] => (Array.isArray(v) ? v : []).map(texto).filter(Boolean);
  const comMarcador = (itens: string[]) => itens.map((i) => `• ${i}`).join('\n');

  const pendencias = lista(os.pendencias);
  const temPendencia = (inicio: string) => pendencias.some((p) => p.startsWith(inicio));
  const VER_PENDENCIAS = 'Não informado (ver PENDÊNCIAS no início desta OS).';

  // Endereco gravado como "rua, numero, cidade/UF". Cidade ou UF ausentes no
  // cadastro chegavam como "undefined/undefined": saem do texto, e o local da
  // declaracao fica em branco para preencher, sem cidade presumida.
  const partesDoEndereco = informado(os.establishment_address).split(',').map((p) => p.trim());
  const ultimaParte = partesDoEndereco.length > 1 ? partesDoEndereco[partesDoEndereco.length - 1] : '';
  const cidadeGravada = ultimaParte.includes('/') ? ultimaParte.split('/')[0].trim() : '';
  const cidade = /^(undefined|null)?$/i.test(cidadeGravada) ? '' : cidadeGravada;
  const endereco = partesDoEndereco
    .map((p) => p.replace(/\b(undefined|null)\b/g, '').replace(/^\s*\/|\/\s*$/g, '').trim())
    .filter(Boolean)
    .join(', ');

  const paginasComCabecalho = new Set<number>();
  const renderOSPageHeader = () => {
    paginasComCabecalho.add(doc.getCurrentPageInfo().pageNumber);
    // Header Bar
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, pageWidth, 24, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    escrever(organization?.name || 'PREVSAFE SST - GESTÃO OCUPACIONAL', margin, 10);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    escrever('ORDEM DE SERVIÇO DE SEGURANÇA E SAÚDE NO TRABALHO - NR-01 & ART. 157 CLT', margin, 16);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    escrever(`CÓD: ${texto(os.os_code) || NAO_INFORMADO} | REV: ${texto(os.revision).padStart(2, '0')}`, pageWidth - margin, 10, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    escrever(`Emissão: ${formatDate(os.issue_date) || NAO_INFORMADO}`, pageWidth - margin, 16, { align: 'right' });

    // Indigo accent line
    doc.setFillColor(79, 70, 229);
    doc.rect(0, 24, pageWidth, 1.5, 'F');
  };

  let currentY = TOPO;

  /**
   * autoTable com as margens da OS e a troca para WinAnsi em toda celula.
   * Tabela que passa de pagina leva o cabecalho da OS a pagina nova: a folha
   * solta precisa dizer de que OS e de quem e. Devolve onde a tabela terminou.
   */
  const tabela = (opcoes: UserOptions): number => {
    autoTable(doc, {
      theme: 'grid',
      rowPageBreak: 'avoid',
      ...opcoes,
      margin: { left: margin, right: margin, top: TOPO, bottom: MARGEM_INFERIOR },
      didParseCell: (data) => {
        data.cell.text = (data.cell.text || []).map((linha) => paraWinAnsi(linha));
      },
      didDrawPage: () => {
        if (!paginasComCabecalho.has(doc.getCurrentPageInfo().pageNumber)) renderOSPageHeader();
      }
    });
    return (doc as any).lastAutoTable.finalY;
  };

  const novaPaginaSeFaltar = (altura: number) => {
    if (currentY + altura > pageHeight - MARGEM_INFERIOR) {
      doc.addPage();
      renderOSPageHeader();
      currentY = TOPO;
    }
  };

  // Secoes numeradas na ordem em que saem: a do ato faltoso so aparece com texto.
  let secao = 0;
  const titulo = (t: string, colSpan = 1, cor: Cor = [30, 41, 59]): any => ({
    content: `${++secao}. ${t}`,
    colSpan,
    styles: { fillColor: cor, textColor: BRANCO, fontStyle: 'bold', fontSize: 8.5 }
  });
  const rotulo = (t: string): any => ({ content: t, styles: { fontStyle: 'bold', cellWidth: 44, fillColor: [248, 250, 252] } });
  const BORDA = { lineColor: [203, 213, 225] as Cor, lineWidth: 0.2 };

  renderOSPageHeader();

  // Title Box
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, currentY, pageWidth - (margin * 2), 14, 2, 2, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  escrever('ORDEM DE SERVIÇO - SEGURANÇA E MEDICINA DO TRABALHO (NR-01)', pageWidth / 2, currentY + 6, { align: 'center' });
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  escrever('Em cumprimento ao Art. 157, inciso II da CLT e item 1.4.1 da Norma Regulamentadora nº 01 do MTE', pageWidth / 2, currentY + 10.5, { align: 'center' });

  currentY += 18;

  // 1. IDENTIFICACAO
  const grau = os.employer_risk_grade
    ? `Grau de risco ${os.employer_risk_grade} (NR-04)`
    : 'grau de risco não classificado';
  const estabelecimento = [informado(os.employee_unit), endereco].filter(Boolean).join(' - ') || NAO_INFORMADO;
  const ghe = informado(os.employee_ghe_name);
  const gheTexto = !ghe ? 'GHE não atribuído' : /^GHE\b/i.test(ghe) ? ghe : `GHE: ${ghe}`;

  currentY = tabela({
    startY: currentY,
    head: [[titulo('IDENTIFICAÇÃO DO EMPREGADOR E DO TRABALHADOR', 4)]],
    body: [
      [
        { content: 'Razão Social:', styles: { fontStyle: 'bold', cellWidth: 26 } },
        { content: informado(os.employer_name) || NAO_INFORMADO, styles: { cellWidth: 65 } },
        { content: 'CNPJ / CNAE:', styles: { fontStyle: 'bold', cellWidth: 22 } },
        { content: `${informado(os.employer_document) || 'CNPJ não informado'} | CNAE: ${informado(os.employer_cnae) || 'não informado'} (${grau})`, styles: { cellWidth: 69 } }
      ],
      [
        { content: 'Estabelecimento:', styles: { fontStyle: 'bold' } },
        { content: estabelecimento, colSpan: 3 }
      ],
      [
        { content: 'Trabalhador:', styles: { fontStyle: 'bold' } },
        { content: informado(os.employee_name) || NAO_INFORMADO, styles: { fontStyle: 'bold', textColor: [15, 23, 42] } },
        { content: 'CPF / Matrícula:', styles: { fontStyle: 'bold' } },
        { content: `${informado(os.employee_cpf) || 'CPF não informado'} | Matrícula: ${informado(os.employee_registration) || 'não informada'}` }
      ],
      [
        { content: 'Cargo / Função:', styles: { fontStyle: 'bold' } },
        { content: `${informado(os.employee_job_title) || NAO_INFORMADO} (CBO: ${informado(os.employee_cbo) || 'não informado'})`, styles: { fontStyle: 'bold' } },
        { content: 'Setor / GHE:', styles: { fontStyle: 'bold' } },
        { content: `${informado(os.employee_sector) || 'Setor não informado'} | ${gheTexto}` }
      ],
      [
        { content: 'Admissão:', styles: { fontStyle: 'bold' } },
        { content: formatDate(os.employee_admission_date) || NAO_INFORMADO },
        { content: 'Vigência OS:', styles: { fontStyle: 'bold' } },
        { content: formatDate(os.validity_start_date) ? `A partir de ${formatDate(os.validity_start_date)}` : NAO_INFORMADO }
      ]
    ],
    styles: { fontSize: 7.5, cellPadding: 2.2, ...BORDA }
  }) + 4;

  // PENDENCIAS logo apos a identificacao: quem imprime ve, antes de entregar,
  // o que falta no cadastro para a OS sair completa.
  if (pendencias.length > 0) {
    currentY = tabela({
      startY: currentY,
      head: [[{ content: 'PENDÊNCIAS — resolva antes de entregar esta OS ao trabalhador', styles: { fillColor: [180, 83, 9], textColor: BRANCO, fontStyle: 'bold', fontSize: 8.5 } }]],
      body: pendencias.map((p) => [{ content: `• ${p}` }]),
      styles: { fontSize: 7.5, cellPadding: 2.2, fillColor: [255, 251, 235], textColor: [120, 53, 15], lineColor: [245, 158, 11], lineWidth: 0.3 }
    }) + 4;
  }

  // 2. ATIVIDADES DO CARGO: a descricao do cadastro do cargo, ou nada.
  const atividades = lista(os.routine_activities);
  const atividadesTexto = atividades.length > 1
    ? atividades.map((a, i) => `${i + 1}. ${a}`).join('\n')
    : atividades[0] || texto(os.job_description);

  currentY = tabela({
    startY: currentY,
    head: [[titulo('ATIVIDADES DO CARGO', 1, [51, 65, 85])]],
    body: [[{ content: atividadesTexto || (temPendencia('Descrição das atividades') ? VER_PENDENCIAS : NAO_INFORMADO) }]],
    styles: { fontSize: 7.5, cellPadding: 2.5, ...BORDA }
  }) + 4;

  // 3. RISCOS: um por linha, com o que o inventario registra (1.4.1, "b", I e
  // IV). Celula sem registro diz isso; nao ha texto que preencha a lacuna.
  const detalhe = Array.isArray(os.risks_detail)
    ? os.risks_detail.filter((r) => r && typeof r === 'object')
    : null;

  if (detalhe) {
    const linhas: any[] = detalhe.map((r) => {
      const fonte = texto(r.fonte);
      const danos = texto(r.danos);
      const avaliacao = texto(r.avaliacao);
      const epc = texto(r.epc);
      const epis = lista(r.epis);
      // "Ausencia de risco" registrada no inventario: uma linha so, sem as
      // colunas de fonte, avaliacao e medida, que nao se aplicam.
      if (/^aus[êe]ncia/i.test(texto(r.categoria)) && !fonte && !danos && !avaliacao && !epc && epis.length === 0) {
        return [{ content: texto(r.agente) || texto(r.categoria), colSpan: 4 }];
      }
      return [
        `${texto(r.categoria) || 'Sem categoria'}\n${texto(r.agente) || 'Agente sem nome no inventário'}`,
        fonte || danos
          ? `Fonte: ${fonte || 'não registrada no inventário'}\nPossíveis danos: ${danos || 'não registrados no inventário'}`
          : 'Não registrados no inventário',
        avaliacao || 'Não registrada no inventário',
        [epc ? `EPC: ${epc}` : '', epis.length ? `EPI: ${epis.join('; ')}` : ''].filter(Boolean).join('\n')
          || 'Nenhuma registrada no inventário'
      ];
    });
    if (linhas.length === 0) {
      linhas.push([{
        content: temPendencia('Trabalhador sem GHE') || temPendencia('Inventário de riscos')
          ? 'Nenhum risco do inventário nesta OS (ver PENDÊNCIAS no início desta OS).'
          : 'Nenhum risco do inventário nesta OS.',
        colSpan: 4
      }]);
    }

    currentY = tabela({
      startY: currentY,
      head: [
        [titulo('RISCOS OCUPACIONAIS DO INVENTÁRIO (NR-01, 1.4.1, "b", I E IV)', 4, [51, 65, 85])],
        ['Risco (categoria e agente)', 'Fonte e possíveis danos', 'Avaliação ambiental', 'Medidas de proteção (EPC/EPI)']
      ],
      body: linhas,
      styles: { fontSize: 7.2, cellPadding: 2.2, valign: 'top', ...BORDA },
      headStyles: { fillColor: [71, 85, 105], textColor: BRANCO, fontSize: 7.5, fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 40, fontStyle: 'bold' },
        1: { cellWidth: 52 },
        2: { cellWidth: 32 },
        3: { cellWidth: 58 }
      }
    }) + 4;
  } else {
    // OS gravada antes de risks_detail: as listas por categoria, como eram.
    const risksBody: any[] = [];
    if (lista(os.physical_risks).length) risksBody.push(['Físicos', lista(os.physical_risks).join('; ')]);
    if (lista(os.chemical_risks).length) risksBody.push(['Químicos', lista(os.chemical_risks).join('; ')]);
    if (lista(os.biological_risks).length) risksBody.push(['Biológicos', lista(os.biological_risks).join('; ')]);
    if (lista(os.ergonomic_risks).length) risksBody.push(['Ergonômicos', lista(os.ergonomic_risks).join('; ')]);
    if (lista(os.accident_mechanical_risks).length) risksBody.push(['Acidentes / Mecânicos', lista(os.accident_mechanical_risks).join('; ')]);
    if (risksBody.length === 0) {
      risksBody.push([{ content: 'Nenhum risco registrado nesta OS.', colSpan: 2 }]);
    }

    currentY = tabela({
      startY: currentY,
      head: [
        [titulo('RISCOS OCUPACIONAIS', 2, [51, 65, 85])],
        ['Grupo de risco', 'Agentes registrados nesta OS']
      ],
      body: risksBody,
      styles: { fontSize: 7.5, cellPadding: 2.2, ...BORDA },
      headStyles: { fillColor: [71, 85, 105], textColor: BRANCO, fontSize: 8, fontStyle: 'bold' },
      columnStyles: { 0: { cellWidth: 40, fontStyle: 'bold', fillColor: [248, 250, 252] } }
    }) + 4;
  }

  // 4. MEDIDAS DE PREVENCAO ADOTADAS (1.4.1, "b", II): EPC implantado, EPI
  // com CA e as medidas administrativas ja concluidas no plano de acao. Na
  // OS antiga, safe_work_procedures eram boas praticas genericas, e nao
  // medidas adotadas: saem com o rotulo do que sao.
  const novo = !!detalhe;
  const epcs = lista(os.collective_protections_epc);
  const episDaOS = (Array.isArray(os.mandatory_epis) ? os.mandatory_epis : []).filter((e) => texto(e?.epi_name));
  const administrativas = lista(os.safe_work_procedures);

  currentY = tabela({
    startY: currentY,
    head: [[titulo('MEDIDAS DE PREVENÇÃO ADOTADAS (NR-01, 1.4.1, "b", II)', 2, [51, 65, 85])]],
    body: [
      [
        rotulo('Proteção coletiva (EPC)'),
        epcs.length
          ? comMarcador(epcs)
          : novo ? 'Nenhuma medida de proteção coletiva implantada no inventário ou concluída no plano de ação.' : 'Nenhuma registrada nesta OS.'
      ],
      [
        rotulo('Proteção individual (EPI, NR-06)'),
        episDaOS.length
          ? episDaOS.map((e) => {
              const uso = texto(e.usage_recommendation);
              return `• ${texto(e.epi_name)} — CA ${texto(e.ca_number) || 'não informado'}${uso ? ` — ${uso}` : ''}`;
            }).join('\n')
          : novo ? 'Nenhum EPI com CA definido no inventário de riscos.' : 'Nenhum EPI registrado nesta OS.'
      ],
      [
        rotulo(novo ? 'Medidas administrativas e de organização do trabalho' : 'Procedimentos registrados nesta OS'),
        administrativas.length
          ? comMarcador(administrativas)
          : novo ? 'Nenhuma medida administrativa concluída no plano de ação.' : NAO_INFORMADO
      ]
    ],
    styles: { fontSize: 7.5, cellPadding: 2.5, ...BORDA }
  }) + 4;

  // 5. OBRIGACOES, EMERGENCIA E PROIBICOES
  const obrigacoes = lista(os.mandatory_employee_obligations);
  const emergencia = lista(os.emergency_accident_conduct);
  const proibicoes = lista(os.prohibitions_unsafe_acts);
  const corpoDasObrigacoes: any[] = [
    [{ content: `A. OBRIGAÇÕES DO TRABALHADOR:\n${obrigacoes.length ? comMarcador(obrigacoes) : NAO_INFORMADO}`, styles: { fillColor: [248, 250, 252] } }],
    [{
      content: `B. EM CASO DE ACIDENTE OU EMERGÊNCIA (NR-01, 1.4.1, "e"):\n${
        emergencia.length
          ? comMarcador(emergencia)
          : temPendencia('Procedimentos de emergência') ? VER_PENDENCIAS : NAO_INFORMADO
      }`,
      styles: { fillColor: [254, 243, 199], textColor: [146, 64, 14] }
    }]
  ];
  // Proibicao especifica so quem conhece o posto escreve. A lista fixa antiga,
  // igual para todo cargo, saiu; sem itens, a secao nao aparece.
  if (proibicoes.length > 0) {
    corpoDasObrigacoes.push([{ content: `C. PROIBIÇÕES EXPRESSAS E ATOS INSEGUROS:\n${comMarcador(proibicoes)}`, styles: { fillColor: [255, 241, 242], textColor: [159, 18, 57] } }]);
  }

  currentY = tabela({
    startY: currentY,
    head: [[titulo('OBRIGAÇÕES DO TRABALHADOR E PROCEDIMENTOS EM CASO DE ACIDENTE')]],
    body: corpoDasObrigacoes,
    styles: { fontSize: 7.2, cellPadding: 2.5, ...BORDA }
  }) + 4;

  // 6. ATO FALTOSO: o texto gravado na OS (CLT, art. 158, paragrafo unico).
  // O fallback era uma lista de sancoes que a OS nao trazia.
  const atoFaltoso = texto(os.disciplinary_sanctions_text);
  if (atoFaltoso) {
    currentY = tabela({
      startY: currentY,
      head: [[titulo('ATO FALTOSO (CLT, ART. 158)', 1, [159, 18, 57])]],
      body: [[atoFaltoso]],
      styles: { fontSize: 7, cellPadding: 2, lineColor: [254, 205, 211], lineWidth: 0.2, fillColor: [255, 245, 245], textColor: [136, 19, 55] }
    }) + 4;
  }

  // 7. DECLARACAO: o trabalhador declara o que a OS faz - informar os riscos
  // e as medidas - e o compromisso de cumpri-la. Treinamento se comprova com
  // o registro do treinamento (NR-01, 1.7), nao com a OS.
  const empregador = informado(os.employer_name);
  const emissao = formatDate(os.issue_date);
  const localEData = emissao
    ? (cidade ? localEDataDaOS(cidade, os.issue_date) : `${LINHA_PARA_PREENCHER}, ${emissao}`)
    : `${cidade || LINHA_PARA_PREENCHER}, ${LINHA_CURTA}`;

  // Declaracao e assinaturas na mesma pagina.
  novaPaginaSeFaltar(62);
  currentY = tabela({
    startY: currentY,
    head: [[titulo('DECLARAÇÃO DE RECEBIMENTO, CIÊNCIA E COMPROMISSO')]],
    body: [[
      `Declaro que recebi ${empregador ? `da empresa ${empregador}` : 'do empregador'} esta Ordem de Serviço de Segurança e Saúde no Trabalho, ` +
      'que fui informado(a) dos riscos ocupacionais e das medidas de prevenção nela descritos e que me comprometo a cumpri-la.' +
      `\n\nLocal e data: ${localEData}.`
    ]],
    styles: { fontSize: 7.2, cellPadding: 2.5, ...BORDA }
  }) + 12;

  novaPaginaSeFaltar(28);

  // Signatures section
  const colWidth = (pageWidth - (margin * 2) - 10) / 2;
  const centroDoTrabalhador = margin + (colWidth / 2);

  // Employee Signature Box
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.line(margin, currentY + 12, margin + colWidth, currentY + 12);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  escrever(informado(os.employee_name) || 'Trabalhador não informado', centroDoTrabalhador, currentY + 16, { align: 'center' });

  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  escrever(`CPF: ${informado(os.employee_cpf) || 'não informado'} | Matrícula: ${informado(os.employee_registration) || 'não informada'}`, centroDoTrabalhador, currentY + 20, { align: 'center' });

  if (os.employee_signed) {
    // O rotulo segue o metodo gravado. Saia "Biometria Facial" ate para a
    // assinatura em papel, e a data de emissao quando a da assinatura faltava.
    const METODO_DA_ASSINATURA: Record<string, string> = {
      PHYSICAL_MANUAL: 'Assinatura manual',
      DIGITAL_BIOMETRIC: 'Assinatura eletrônica com biometria facial',
      ELECTRONIC_TOKEN: 'Assinatura eletrônica por token'
    };
    const metodo = METODO_DA_ASSINATURA[os.signature_method] || 'Assinatura (método não registrado)';
    const assinadaEm = dataDoRegistro(os.signed_at);
    doc.setTextColor(22, 163, 74);
    doc.setFont('helvetica', 'bold');
    escrever(`[${metodo} registrada ${assinadaEm ? `em ${assinadaEm}` : '- data não registrada'}]`, centroDoTrabalhador, currentY + 8, { align: 'center' });
    if (os.signature_hash) {
      doc.setFontSize(5.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(148, 163, 184);
      escrever(`Hash: ${os.signature_hash.substring(0, 32)}...`, centroDoTrabalhador, currentY + 24, { align: 'center' });
    }
  } else {
    doc.setTextColor(148, 163, 184);
    escrever('Assinatura do trabalhador', centroDoTrabalhador, currentY + 8, { align: 'center' });
  }

  // Engineer Signature Box
  const engX = margin + colWidth + 10;
  const centroDoResponsavel = engX + (colWidth / 2);
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.line(engX, currentY + 12, engX + colWidth, currentY + 12);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  escrever(texto(os.responsible_engineer_name) || 'Responsável técnico não informado', centroDoResponsavel, currentY + 16, { align: 'center' });

  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  escrever(texto(os.responsible_engineer_registration) || 'Registro profissional não informado', centroDoResponsavel, currentY + 20, { align: 'center' });
  const emitente = texto(organization?.name) || texto(organization?.legal_name);
  doc.setTextColor(79, 70, 229);
  doc.setFont('helvetica', 'bold');
  escrever(`[Responsável técnico SST${emitente ? ` - ${emitente}` : ''}]`, centroDoResponsavel, currentY + 8, { align: 'center' });

  if (!emLote) applyPageNumbers(doc);

  if (!emLote && options?.saveFile !== false) {
    const cleanEmpName = texto(os.employee_name).replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    const filename = `ordem-de-servico-nr01-${cleanEmpName}-${os.os_code}.pdf`;
    doc.save(filename);
  }

  return doc;
}

/**
 * Lote de OS num PDF so, cada uma com o mesmo conteudo da OS avulsa.
 *
 * O lote tinha leiaute proprio, resumido: sem as medidas de prevencao e sem a
 * emergencia, "Monitorado no PGR" e "Conforme NR-06" no lugar dos riscos e
 * dos EPI, "Engenharia de Seguranca" e "SESMT PrevSafe" no lugar do
 * responsavel, e uma declaracao de que o trabalhador recebeu treinamento -
 * que a OS nao comprova. Tambem gerava cada OS duas vezes e descartava a
 * primeira.
 */
export function exportBatchWorkOrdersOSPDF(
  workOrders: SSTWorkOrderOS[],
  organization: Organization
): void {
  if (!workOrders || workOrders.length === 0) return;

  const masterDoc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  workOrders.forEach((os, idx) => {
    if (idx > 0) masterDoc.addPage();
    exportWorkOrderOSPDF(os, organization, { saveFile: false, doc: masterDoc });
  });

  applyPageNumbers(masterDoc);

  const filename = `lote-ordens-de-servico-nr01-${workOrders.length}-funcionarios-${dataDeHoje()}.pdf`;
  masterDoc.save(filename);
}

/**
 * Ficha Individual de Controle e Entrega de EPI (NR-06, item 6.5.1).
 *
 * SEM CAMPO DE EXEMPLO (auditoria 28/12/2026, fechamento): a ficha saia com
 * "Empresa Cliente" e "GHE Operacional" quando o dado faltava - documento
 * assinavel declarando empregador e grupo que ninguem confirmou. Campo sem
 * dado sai "NAO INFORMADO" e a ficha sai como MINUTA com as pendencias
 * nomeadas, no padrao do LTCAT/ASO. Linha em branco para preenchimento
 * manual continua existindo, mas declarada: assinar o termo sem registrar
 * as entregas declara recebimento que o sistema nao comprova.
 */
export function exportEPIDeliveryFichaPDF(
  employee: Employee,
  deliveries: EPIDeliveryRecord[],
  organization: Organization,
  client?: Client
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;

  const filteredDeliveries = deliveries.filter(d => d.employee_id === employee.id);
  const pendencias: string[] = [];
  if (!client?.legal_name?.trim() && !client?.trade_name?.trim()) {
    pendencias.push('empregador não identificado (cliente não vinculado à ficha)');
  }
  if (!client?.document_number?.trim()) pendencias.push('CNPJ/documento do empregador não informado');
  if (!employee.cpf?.trim()) pendencias.push('CPF do trabalhador não informado');
  if (!employee.job_title?.trim()) pendencias.push('cargo/função não informado');
  if (!employee.sector_name?.trim() && !employee.ghe_name?.trim()) {
    pendencias.push('setor/GHE não informado');
  }
  if (filteredDeliveries.length === 0) {
    pendencias.push('nenhuma entrega registrada no sistema para este trabalhador');
  }
  const minuta = pendencias.length > 0;

  // Header Bar
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(organization.name || 'PREVSAFE SST', margin, 10);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(
    minuta
      ? 'MINUTA DE FICHA DE EPI - NR-06 - COM PENDÊNCIAS (NÃO ASSINAR)'
      : 'FICHA INDIVIDUAL DE CONTROLE E ENTREGA DE EPI - NR-06 (PORTARIA MTP 672/2021)',
    margin, 16
  );
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(`Colaborador: ${employee.name}`, pageWidth - margin, 10, { align: 'right' });
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 24, pageWidth, 1.5, 'F');

  // Title Box
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, 30, pageWidth - (margin * 2), 12, 2, 2, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.text('FICHA DE REGISTRO E FORNECIMENTO DE EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL', pageWidth / 2, 36, { align: 'center' });
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Em conformidade com a Norma Regulamentadora nº 06, Portaria MTP nº 672/2021 e Art. 166 da CLT', pageWidth / 2, 40, { align: 'center' });

  // Employee details
  autoTable(doc, {
    startY: 46,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      { content: 'IDENTIFICAÇÃO DO EMPREGADOR E DO TRABALHADOR', colSpan: 4, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }
    ]],
    body: [
      [
        { content: 'Empresa:', styles: { fontStyle: 'bold', cellWidth: 22 } },
        { content: client?.legal_name?.trim() || client?.trade_name?.trim() || 'NÃO INFORMADO — empregador não identificado', styles: { cellWidth: 68 } },
        { content: 'CNPJ:', styles: { fontStyle: 'bold', cellWidth: 18 } },
        { content: clientDocumentLine(client), styles: { cellWidth: 74 } }
      ],
      [
        { content: 'Colaborador:', styles: { fontStyle: 'bold' } },
        { content: `${employee.name} (CPF: ${employee.cpf?.trim() || 'NÃO INFORMADO'})`, styles: { fontStyle: 'bold' } },
        { content: 'Matrícula:', styles: { fontStyle: 'bold' } },
        { content: employee.registration_number?.trim() || 'NÃO INFORMADO' }
      ],
      [
        { content: 'Cargo / Função:', styles: { fontStyle: 'bold' } },
        { content: `${employee.job_title?.trim() || 'NÃO INFORMADO'} (CBO: ${employee.cbo?.trim() || 'não informado'})` },
        { content: 'Setor / GHE:', styles: { fontStyle: 'bold' } },
        { content: [employee.sector_name?.trim(), employee.ghe_name?.trim()].filter(Boolean).join(' | ') || 'NÃO INFORMADO' }
      ],
      [
        { content: 'Admissão:', styles: { fontStyle: 'bold' } },
        { content: employee.admission_date ? formatDate(employee.admission_date) : 'NÃO INFORMADO' },
        { content: 'Data Emissão:', styles: { fontStyle: 'bold' } },
        { content: formatDate(dataDeHoje()) }
      ]
    ],
    styles: { fontSize: 7.5, cellPadding: 2 }
  });

  let currentY = (doc as any).lastAutoTable.finalY + 4;

  if (minuta) {
    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      theme: 'grid',
      body: [[{
        content: `MINUTA — pendências: ${pendencias.join('; ')}. Corrija o cadastro e emita de novo; `
          + 'não assine esta via como ficha de entrega.',
        styles: { fillColor: [254, 243, 199], textColor: [146, 64, 14], fontStyle: 'bold' }
      }]],
      styles: { fontSize: 7.2, cellPadding: 2.2 }
    });
    currentY = (doc as any).lastAutoTable.finalY + 4;
  }

  // Legal Term of Commitment
  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      { content: 'TERMO DE RESPONSABILIDADE E GUARDA DO EPI (ITEM 6.5.1 DA NR-06)', styles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 } }
    ]],
    body: [[
      { content: 'Declaro ter recebido gratuitamente da empresa os EPIs relacionados abaixo, novos ou em perfeitas condições de uso e higienização, com Certificado de Aprovação (C.A.) emitido pelo Ministério do Trabalho e Emprego. Comprometo-me a: a) Usar o EPI apenas para a finalidade a que se destina; b) Responsabilizar-me pela guarda, conservação e limpeza; c) Comunicar qualquer alteração que o torne impróprio para uso; d) Cumprir as orientações recebidas em treinamento. Estou ciente de que o não uso constitui ato faltoso passível das penalidades do Art. 158 da CLT c/c Art. 482 da CLT.' }
    ]],
    styles: { fontSize: 6.8, cellPadding: 2.2, fillColor: [248, 250, 252] }
  });

  currentY = (doc as any).lastAutoTable.finalY + 4;

  // Deliveries Table
  const deliveryRows = filteredDeliveries.map((del) => [
    del.delivery_date ? formatDate(del.delivery_date) : 'NÃO INFORMADO',
    del.ca_number?.trim() || 'NÃO INFORMADO',
    del.epi_name?.trim() || 'NÃO INFORMADO',
    del.quantity ? del.quantity.toString() : 'NÃO INFORMADO',
    ({
      ADMISSAO: 'Admissional',
      PERIODICA_SUBSTITUICAO: 'Substituição periódica',
      DESGASTE_DANIFICADO: 'Desgaste/danificado',
      EXTRAVIO: 'Extravio',
      MUDANCA_FUNCAO: 'Mudança de função',
      ADEQUACAO_RISCO: 'Adequação ao risco'
    } as Record<string, string>)[del.delivery_reason] || 'NÃO INFORMADO',
    del.biometric_face_matched
      ? (del.biometric_confidence ? `Biometria Facial (${(del.biometric_confidence * 100).toFixed(0)}%)` : 'Biometria Facial')
      : (del.term_receipt_accepted ? 'Assinatura Manual' : 'Pendente'),
    del.delivered_by_user_name?.trim() || 'NÃO INFORMADO'
  ]);

  if (deliveryRows.length === 0) {
    // Linhas em branco para preenchimento manual, declaradas na faixa de
    // minuta acima - nao sao entregas registradas.
    for (let r = 1; r <= 8; r++) {
      deliveryRows.push(['___/___/______', '_______', '___________________________________', '____', '___________', '___________________________', '______________']);
    }
  }

  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      { content: 'Data', styles: { cellWidth: 20, halign: 'center' } },
      { content: 'Nº C.A.', styles: { cellWidth: 20, halign: 'center' } },
      { content: 'Descrição do EPI / Equipamento', styles: { cellWidth: 55 } },
      { content: 'Qtd', styles: { cellWidth: 12, halign: 'center' } },
      { content: 'Motivo', styles: { cellWidth: 22, halign: 'center' } },
      { content: 'Rubrica / Biometria', styles: { cellWidth: 35, halign: 'center' } },
      { content: 'Entregue Por', styles: { cellWidth: 18, halign: 'center' } }
    ]],
    body: deliveryRows,
    styles: { fontSize: 7, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] }
  });

  currentY = (doc as any).lastAutoTable.finalY + 12;

  // Bottom Signatures
  const colW = (pageWidth - (margin * 2) - 10) / 2;
  doc.setLineWidth(0.3);
  doc.line(margin, currentY + 10, margin + colW, currentY + 10);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text(employee.name, margin + (colW / 2), currentY + 14, { align: 'center' });
  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Assinatura do Empregado (CPF: ${employee.cpf?.trim() || 'NÃO INFORMADO'})`, margin + (colW / 2), currentY + 18, { align: 'center' });

  doc.line(margin + colW + 10, currentY + 10, margin + (colW * 2) + 10, currentY + 10);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Responsável pela Entrega / Almoxarifado SST', margin + colW + 10 + (colW / 2), currentY + 14, { align: 'center' });
  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.text(organization.name?.trim() || 'NÃO INFORMADO', margin + colW + 10 + (colW / 2), currentY + 18, { align: 'center' });

  applyPageNumbers(doc);

  const cleanName = employee.name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
  doc.save(`${minuta ? 'minuta-' : ''}ficha-epi-nr06-${cleanName}.pdf`);
}

/**
 * Batch Generates and downloads Fichas de EPI for multiple employees in one PDF
 */
export function exportBatchEPIDeliveryFichasPDF(
  employees: Employee[],
  deliveries: EPIDeliveryRecord[],
  organization: Organization,
  client?: Client,
  clients?: Client[]
): void {
  if (!employees || employees.length === 0) return;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;

  employees.forEach((emp, index) => {
    if (index > 0) {
      doc.addPage();
    }

    // Header
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 24, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(organization.name || 'PREVSAFE SST', margin, 10);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    // Empregador de CADA trabalhador: usar um cliente unico para o lote
    // inteiro imprimia o empregador errado nas fichas dos demais.
    const empregador = (clients || []).find((c) => c.id === emp.client_id)
      || (client && client.id === emp.client_id ? client : undefined);
    const empDeliveries = deliveries.filter(d => d.employee_id === emp.id);
    const minutaLote = !empregador || !emp.cpf?.trim() || empDeliveries.length === 0;

    doc.setTextColor(148, 163, 184);
    doc.text(
      minutaLote
        ? `MINUTA DE FICHA DE EPI - NR-06 (NÃO ASSINAR) | ${emp.name}`
        : `FICHA DE ENTREGA DE EPI - NR-06 | ${emp.name}`,
      margin, 16
    );
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text(`Lote ${index + 1}/${employees.length}`, pageWidth - margin, 10, { align: 'right' });
    doc.setFillColor(79, 70, 229);
    doc.rect(0, 24, pageWidth, 1.5, 'F');

    // Title
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(margin, 28, pageWidth - (margin * 2), 10, 2, 2, 'F');
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.text(`FICHA INDIVIDUAL DE CONTROLE DE EPI - ${emp.name.toUpperCase()}`, pageWidth / 2, 34, { align: 'center' });

    // Table info
    autoTable(doc, {
      startY: 40,
      margin: { left: margin, right: margin },
      theme: 'grid',
      body: [
        [
          { content: 'Empresa:', styles: { fontStyle: 'bold', cellWidth: 22 } },
          { content: empregador?.legal_name?.trim() || empregador?.trade_name?.trim() || 'NÃO INFORMADO — empregador não identificado' },
          { content: 'CPF / Matrícula:', styles: { fontStyle: 'bold', cellWidth: 26 } },
          { content: `${emp.cpf?.trim() || 'NÃO INFORMADO'} | ${emp.registration_number?.trim() || 'NÃO INFORMADO'}` }
        ],
        [
          { content: 'Função:', styles: { fontStyle: 'bold' } },
          { content: `${emp.job_title?.trim() || 'NÃO INFORMADO'} (CBO: ${emp.cbo?.trim() || 'não informado'})` },
          { content: 'Setor / GHE:', styles: { fontStyle: 'bold' } },
          { content: [emp.sector_name?.trim(), emp.ghe_name?.trim()].filter(Boolean).join(' | ') || 'NÃO INFORMADO' }
        ]
      ],
      styles: { fontSize: 7, cellPadding: 2 }
    });

    let cY = (doc as any).lastAutoTable.finalY + 3;

    // Deliveries
    const dRows = empDeliveries.map(d => [
      d.delivery_date ? formatDate(d.delivery_date) : 'NÃO INFORMADO',
      d.ca_number?.trim() || 'NÃO INFORMADO',
      d.epi_name?.trim() || 'NÃO INFORMADO',
      d.quantity ? d.quantity.toString() : 'NÃO INFORMADO',
      d.biometric_face_matched ? 'Biometria Facial' : (d.term_receipt_accepted ? 'Assinatura' : 'Pendente')
    ]);

    if (dRows.length === 0) {
      for (let i = 1; i <= 6; i++) {
        dRows.push(['___/___/___', '______', '_______________________________________', '____', '________________________']);
      }
    }

    autoTable(doc, {
      startY: cY,
      margin: { left: margin, right: margin },
      theme: 'grid',
      head: [[
        { content: 'Data', styles: { cellWidth: 22, halign: 'center' } },
        { content: 'Nº C.A.', styles: { cellWidth: 22, halign: 'center' } },
        { content: 'Descrição do Equipamento (EPI)', styles: { cellWidth: 78 } },
        { content: 'Qtd', styles: { cellWidth: 14, halign: 'center' } },
        { content: 'Assinatura / Biometria', styles: { cellWidth: 46, halign: 'center' } }
      ]],
      body: dRows,
      styles: { fontSize: 7, cellPadding: 2.2 },
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] }
    });

    cY = (doc as any).lastAutoTable.finalY + 12;

    // Signatures
    const cW = (pageWidth - (margin * 2) - 10) / 2;
    doc.setLineWidth(0.3);
    doc.line(margin, cY + 8, margin + cW, cY + 8);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text(emp.name, margin + (cW / 2), cY + 12, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.text(`CPF: ${emp.cpf?.trim() || 'NÃO INFORMADO'}`, margin + (cW / 2), cY + 15, { align: 'center' });

    doc.line(margin + cW + 10, cY + 8, margin + (cW * 2) + 10, cY + 8);
    doc.setFont('helvetica', 'bold');
    doc.text('Responsável SESMT / Entrega', margin + cW + 10 + (cW / 2), cY + 12, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.text(organization.name?.trim() || 'NÃO INFORMADO', margin + cW + 10 + (cW / 2), cY + 15, { align: 'center' });
  });

  applyPageNumbers(doc);

  doc.save(`lote-fichas-epi-nr06-${employees.length}-funcionarios-${dataDeHoje()}.pdf`);
}

/**
 * Exports Work Orders OS to Microsoft Excel (.xlsx) using the xlsx library
 */
export function exportWorkOrdersOSExcel(
  workOrders: SSTWorkOrderOS[], 
  fileName?: string
): void {
  if (!workOrders || workOrders.length === 0) return;

  // Sheet 1: Main OS Data
  const osData = workOrders.map(os => ({
    'Código OS': os.os_code,
    'Revisão': os.revision,
    'Status': os.status,
    'Data de Emissão': os.issue_date,
    'Início Vigência': os.validity_start_date,
    'Empresa': os.employer_name,
    'CNPJ Empregador': os.employer_document,
    'CNAE': os.employer_cnae,
    'Grau de Risco': os.employer_risk_grade,
    'Unidade / Estabelecimento': os.employee_unit,
    'Endereço': os.establishment_address,
    'Nome do Colaborador': os.employee_name,
    'CPF': os.employee_cpf,
    'Matrícula': os.employee_registration,
    'Cargo / Função': os.employee_job_title,
    'CBO': os.employee_cbo,
    'Setor': os.employee_sector,
    'GHE': os.employee_ghe_name,
    'Data Admissão': os.employee_admission_date,
    'Assinado?': os.employee_signed ? 'SIM' : 'NÃO',
    'Data Assinatura': os.signed_at || 'Pendente',
    'Método Assinatura': os.signature_method,
    'Hash Biometria': os.signature_hash || '',
    'Responsável Técnico': os.responsible_engineer_name,
    'Registro Profissional': os.responsible_engineer_registration,
    'Qtd Riscos Físicos': os.physical_risks?.length || 0,
    'Qtd Riscos Químicos': os.chemical_risks?.length || 0,
    'Qtd Riscos Biológicos': os.biological_risks?.length || 0,
    'Qtd Riscos Ergonômicos': os.ergonomic_risks?.length || 0,
    'Qtd Riscos Acidentes': os.accident_mechanical_risks?.length || 0,
    'Qtd EPIs Obrigatórios': os.mandatory_epis?.length || 0,
    'Amparo Legal': os.legal_framework
  }));

  // Sheet 2: Detailed Risks and Safe Procedures
  const detailsData: any[] = [];
  workOrders.forEach(os => {
    (os.physical_risks || []).forEach(r => detailsData.push({ 'Código OS': os.os_code, 'Colaborador': os.employee_name, 'Tipo': 'Risco Físico', 'Descrição / Fonte': r }));
    (os.chemical_risks || []).forEach(r => detailsData.push({ 'Código OS': os.os_code, 'Colaborador': os.employee_name, 'Tipo': 'Risco Químico', 'Descrição / Fonte': r }));
    (os.biological_risks || []).forEach(r => detailsData.push({ 'Código OS': os.os_code, 'Colaborador': os.employee_name, 'Tipo': 'Risco Biológico', 'Descrição / Fonte': r }));
    (os.ergonomic_risks || []).forEach(r => detailsData.push({ 'Código OS': os.os_code, 'Colaborador': os.employee_name, 'Tipo': 'Risco Ergonômico', 'Descrição / Fonte': r }));
    (os.accident_mechanical_risks || []).forEach(r => detailsData.push({ 'Código OS': os.os_code, 'Colaborador': os.employee_name, 'Tipo': 'Risco Acidente', 'Descrição / Fonte': r }));
    (os.mandatory_epis || []).forEach(epi => detailsData.push({ 'Código OS': os.os_code, 'Colaborador': os.employee_name, 'Tipo': 'EPI Obrigatório', 'Descrição / Fonte': `${epi.epi_name} (CA ${epi.ca_number}) - ${epi.usage_recommendation}` }));
  });

  const workbook = XLSX.utils.book_new();
  const osWorksheet = XLSX.utils.json_to_sheet(osData);
  const detailsWorksheet = XLSX.utils.json_to_sheet(detailsData);

  XLSX.utils.book_append_sheet(workbook, osWorksheet, 'Ordens de Serviço NR-01');
  XLSX.utils.book_append_sheet(workbook, detailsWorksheet, 'Riscos e EPIs Detalhados');

  const finalName = fileName || `ordens-de-servico-nr01-${dataDeHoje()}.xlsx`;
  XLSX.writeFile(workbook, finalName);
}

/**
 * Exports EPI Deliveries to Microsoft Excel (.xlsx)
 */
export function exportEPIDeliveriesExcel(
  deliveries: EPIDeliveryRecord[],
  fileName?: string
): void {
  if (!deliveries || deliveries.length === 0) return;

  const data = deliveries.map(d => ({
    'ID Entrega': d.id,
    'Data da Entrega': d.delivery_date,
    'Nome do Colaborador': d.employee_name,
    'CPF': d.employee_cpf,
    'Matrícula': d.employee_registration,
    'Cargo': d.employee_job,
    'Setor': d.employee_sector,
    'Nome do EPI': d.epi_name,
    'C.A. (Certificado)': d.ca_number,
    'Quantidade': d.quantity,
    'Motivo': d.delivery_reason,
    'Método': d.delivery_method,
    'Biometria Facial?': d.biometric_face_matched ? 'SIM' : 'NÃO',
    'Confiabilidade Biometria': d.biometric_confidence ? `${(d.biometric_confidence * 100).toFixed(1)}%` : 'N/A',
    'Termo Assinado?': d.term_receipt_accepted ? 'SIM' : 'NÃO',
    'Entregue Por': d.delivered_by_user_name,
    'Data Próxima Troca': d.replacement_due_date || 'N/A'
  }));

  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Controle de Entregas EPI');

  const finalName = fileName || `relatorio-entregas-epi-nr06-${dataDeHoje()}.xlsx`;
  XLSX.writeFile(workbook, finalName);
}

// SSTIntegrationTraining carries two generations of field names (see types/index.ts);
// records created by the UI use the *_title / nr_framework / program_content_* spelling.
function resolveTrainingFields(training: SSTIntegrationTraining) {
  return {
    // Sem titulo/norma padrao: treinamento sem titulo cadastrado nao vira
    // "integracao NR-01" no documento - vira pendencia nomeada.
    title: training.title || training.training_title || '',
    code: training.code || training.training_code || '',
    normativeReference: training.normative_reference || training.nr_framework || '',
    location: training.location || training.location_or_platform || 'Não informado',
    scheduleTime: training.schedule_time || 'Não informado',
    syllabus: training.syllabus || training.program_content_syllabus || [],
    evaluationMethod: training.evaluation_method || training.training_evaluation_method || 'Não informado',
    instructorRegistration: training.instructor_registration || training.instructor_registration_number || 'Não informado',
    technicalManagerName: training.technical_manager_name || training.technical_supervisor_name,
    technicalManagerRegistration: training.technical_manager_registration || training.technical_supervisor_registration,
  };
}

/**
 * Generates an official, legally compliant Ata de Presença / Lista de Presença de Treinamento de Integração (NR-01 item 1.7) PDF
 */
export function exportTrainingAttendanceListPDF(
  training: SSTIntegrationTraining,
  organization: Organization,
  client?: Client
): void {
  const t = resolveTrainingFields(training);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;

  // Header
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(organization.name || 'PREVSAFE SST', margin, 10);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('LISTA DE PRESENÇA DE TREINAMENTO (NR-01, item 1.7)', margin, 16);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(t.code ? `Cód: ${t.code}` : 'Sem código de registro', pageWidth - margin, 10, { align: 'right' });
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 24, pageWidth, 1.5, 'F');

  // Title Box
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, 28, pageWidth - (margin * 2), 12, 2, 2, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text((t.title || 'PENDENTE — título do treinamento não registrado').toUpperCase(), pageWidth / 2, 34, { align: 'center' });
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Referência normativa registrada: ${t.normativeReference || 'PENDENTE — não registrada'} | Carga Horária: ${training.workload_hours}h | Modalidade: ${training.modality}`, pageWidth / 2, 38, { align: 'center' });

  // Identification Table
  autoTable(doc, {
    startY: 42,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      { content: 'DADOS DO EMPREGADOR E DO TREINAMENTO', colSpan: 4, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }
    ]],
    body: [
      [
        { content: 'Empresa / Razão Social:', styles: { fontStyle: 'bold', cellWidth: 32 } },
        { content: client?.legal_name || training.client_name || 'PENDENTE — empregador não informado', styles: { cellWidth: 58 } },
        { content: 'CNPJ / Inscrição:', styles: { fontStyle: 'bold', cellWidth: 26 } },
        { content: clientDocumentLine(client), styles: { cellWidth: 66 } }
      ],
      [
        { content: 'Local de Realização:', styles: { fontStyle: 'bold' } },
        { content: t.location },
        { content: 'Data e Horário:', styles: { fontStyle: 'bold' } },
        { content: `${formatDate(training.start_date)} ${training.end_date && training.end_date !== training.start_date ? `a ${formatDate(training.end_date)}` : ''} (${t.scheduleTime})` }
      ],
      [
        { content: 'Instrutor Responsável:', styles: { fontStyle: 'bold' } },
        { content: training.instructor_name ? `${training.instructor_name}${training.instructor_qualification ? ` (${training.instructor_qualification})` : ' (qualificação não registrada)'}` : 'PENDENTE — instrutor não registrado' },
        { content: 'Registro / Conselho:', styles: { fontStyle: 'bold' } },
        { content: t.instructorRegistration }
      ],
      [
        { content: 'Critério de Avaliação:', styles: { fontStyle: 'bold' } },
        { content: t.evaluationMethod !== 'Não informado' ? t.evaluationMethod : 'Não registrada — sem avaliação registrada, nenhum aproveitamento é atestado', colSpan: 3 }
      ]
    ],
    styles: { fontSize: 7.5, cellPadding: 2 }
  });

  let currentY = (doc as any).lastAutoTable.finalY + 3;

  // Programmatic Content (Conteúdo Programático Obrigatório NR-01)
  const syllabusBullets = t.syllabus.map((s, idx) => `${idx + 1}. ${s}`).join('\n');
  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      { content: 'CONTEÚDO PROGRAMÁTICO REGISTRADO (NR-01, subitem 1.7.1.1)', styles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 } }
    ]],
    body: [[
      // Sem syllabus cadastrado nao se imprime conteudo generico como
      // "ministrado": e a pendencia que impede atestar o que foi dado.
      { content: syllabusBullets || 'PENDENTE — conteúdo programático não registrado no cadastro do treinamento. Sem esse registro não se atesta o que foi ministrado (NR-01, subitem 1.7.1.1).' }
    ]],
    styles: { fontSize: 7, cellPadding: 2.2, fillColor: [248, 250, 252] }
  });

  currentY = (doc as any).lastAutoTable.finalY + 3;

  // Attendees Table (Lista de Presença com Assinatura)
  const attendeeRows = (training.attendees || []).map((att, idx) => [
    (idx + 1).toString(),
    att.employee_name,
    att.employee_cpf,
    att.employee_job_title,
    att.employee_sector,
    att.present ? 'PRESENTE' : 'AUSENTE',
    att.present ? (att.signature_type === 'DIGITAL_BIOMETRIC' ? 'Biometria Facial' : 'Assinado') : 'Pendente'
  ]);

  if (attendeeRows.length === 0) {
    for (let i = 1; i <= 6; i++) {
      attendeeRows.push([i.toString(), '__________________________________', '___.___.___-__', '________________', '____________', '____________', '____________________________']);
    }
  }

  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      { content: '#', styles: { cellWidth: 8, halign: 'center' } },
      { content: 'Nome do Trabalhador', styles: { cellWidth: 50 } },
      { content: 'CPF', styles: { cellWidth: 26, halign: 'center' } },
      { content: 'Função / Cargo', styles: { cellWidth: 32 } },
      { content: 'Setor', styles: { cellWidth: 24 } },
      { content: 'Status', styles: { cellWidth: 18, halign: 'center' } },
      { content: 'Assinatura do Participante', styles: { cellWidth: 24, halign: 'center' } }
    ]],
    body: attendeeRows,
    styles: { fontSize: 7, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] }
  });

  currentY = (doc as any).lastAutoTable.finalY + 12;

  // Signatures Section (Instrutor e Responsável Técnico)
  const colWidth = (pageWidth - (margin * 2) - 10) / 2;
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  
  // Instructor signature
  doc.line(margin, currentY + 10, margin + colWidth, currentY + 10);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(training.instructor_name || 'PENDENTE — instrutor não registrado', margin + (colWidth / 2), currentY + 14, { align: 'center' });
  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`Instrutor${training.instructor_qualification ? ` / ${training.instructor_qualification}` : ''} (${t.instructorRegistration})`, margin + (colWidth / 2), currentY + 18, { align: 'center' });

  // Technical Manager signature
  const rightX = margin + colWidth + 10;
  doc.line(rightX, currentY + 10, rightX + colWidth, currentY + 10);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(t.technicalManagerName || 'PENDENTE — responsável técnico não registrado', rightX + (colWidth / 2), currentY + 14, { align: 'center' });
  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(t.technicalManagerRegistration?.trim() || 'REGISTRO PROFISSIONAL NAO INFORMADO', rightX + (colWidth / 2), currentY + 18, { align: 'center' });

  applyPageNumbers(doc);

  const cleanCode = t.code.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
  doc.save(`lista-presenca-treinamento-${cleanCode || 'sem-codigo'}.pdf`);
}

/**
 * Generates an official Individual Training Certificate (NR-01) PDF
 */
export function exportTrainingCertificatePDF(
  training: SSTIntegrationTraining,
  attendee: TrainingAttendee,
  organization: Organization,
  client?: Client
): void {
  const t = resolveTrainingFields(training);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;

  // Outer Border Frame
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(1.5);
  doc.rect(margin, margin, pageWidth - (margin * 2), pageHeight - (margin * 2));
  
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.rect(margin + 2, margin + 2, pageWidth - ((margin + 2) * 2), pageHeight - ((margin + 2) * 2));

  // Certificate Header
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(organization.name?.toUpperCase() || 'PREVSAFE SST - GESTÃO OCUPACIONAL', pageWidth / 2, 28, { align: 'center' });
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  // Sem subtitulo institucional inventado: o emitente e a organizacao
  // cadastrada, e nada alem dela.
  if (organization.document_number) {
    doc.text(`CNPJ ${organization.document_number}`, pageWidth / 2, 33, { align: 'center' });
  }

  // Main Certificate Title
  doc.setTextColor(79, 70, 229);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('CERTIFICADO DE CAPACITAÇÃO', pageWidth / 2, 48, { align: 'center' });

  // Body text
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'normal');
  
  const text1 = `Certificamos que o(a) colaborador(a):`;
  doc.text(text1, pageWidth / 2, 60, { align: 'center' });

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(attendee.employee_name.toUpperCase(), pageWidth / 2, 70, { align: 'center' });

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Portador(a) do CPF nº ${attendee.employee_cpf} | Função: ${attendee.employee_job_title} | Setor: ${attendee.employee_sector}`, pageWidth / 2, 77, { align: 'center' });
  doc.text(`Empresa: ${client?.legal_name || training.client_name || 'PENDENTE — empregador não informado'} - CNPJ: ${clientDocumentLine(client)}`, pageWidth / 2, 83, { align: 'center' });

  doc.setFontSize(10.5);
  doc.setTextColor(30, 41, 59);
  // Aproveitamento so com avaliacao registrada (nota/aprovacao no
  // cadastro do participante); sem ela, o certificado atesta participacao.
  const notaRegistrada = attendee.score_grade ?? attendee.grade_score;
  const aproveitamento = attendee.approved === true || notaRegistrada != null
    ? `concluiu com aproveitamento registrado${notaRegistrada != null ? ` (nota ${notaRegistrada})` : ''} o:`
    : 'participou do:';
  doc.text(aproveitamento, pageWidth / 2, 94, { align: 'center' });

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(79, 70, 229);
  doc.text((t.title || 'PENDENTE — título do treinamento não registrado').toUpperCase(), pageWidth / 2, 103, { align: 'center' });

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Referência normativa registrada: ${t.normativeReference || 'PENDENTE — não registrada'} · carga horária de ${training.workload_hours} horas, modalidade ${training.modality},`, pageWidth / 2, 111, { align: 'center' });
  doc.text(`realizado em ${formatDate(training.start_date)}${training.end_date && training.end_date !== training.start_date ? ` a ${formatDate(training.end_date)}` : ''}, local: ${t.location}.`, pageWidth / 2, 116, { align: 'center' });
  // Conteudo programatico: item expresso do certificado (NR-01, 1.7.1.1).
  // Registrado imprime; ausente vira pendencia, nunca conteudo generico.
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(
    t.syllabus.length > 0
      ? `Conteúdo programático: ${t.syllabus.join('; ')}`
      : 'PENDENTE — conteúdo programático não registrado (NR-01, subitem 1.7.1.1): este certificado está incompleto.',
    pageWidth / 2, 123, { align: 'center', maxWidth: pageWidth - margin * 4 }
  );
  const pendenciasCertificado = [
    ...(attendee.present === true || attendee.completed === true ? [] : ['presença/conclusão do participante não registrada']),
    ...(t.technicalManagerName ? [] : ['responsável técnico não registrado']),
    ...(training.instructor_name ? [] : ['instrutor não registrado'])
  ];
  if (pendenciasCertificado.length > 0) {
    doc.setFontSize(8);
    doc.setTextColor(180, 83, 9);
    doc.text(`MINUTA — pendências: ${pendenciasCertificado.join('; ')}.`, pageWidth / 2, 130, { align: 'center', maxWidth: pageWidth - margin * 4 });
  }

  // Date of Issue
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  // Codigo e o do registro do treinamento (verificavel no sistema), nao
  // derivado do CPF; emissao e a data de hoje, nao a do treinamento.
  doc.text(`Emitido em ${formatDate(dataDeHoje())} | Registro do treinamento: ${t.code || 'sem código registrado'}`, pageWidth / 2, 138, { align: 'center' });

  // Signatures
  const signY = 155;
  const colW = 75;
  
  // Instructor Signature
  const leftX = (pageWidth / 2) - colW - 15;
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.line(leftX, signY, leftX + colW, signY);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(training.instructor_name || 'PENDENTE — instrutor não registrado', leftX + (colW / 2), signY + 4, { align: 'center' });
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`${training.instructor_qualification || 'qualificação não registrada'} - ${t.instructorRegistration}`, leftX + (colW / 2), signY + 8, { align: 'center' });

  // Technical Manager Signature
  const rightX = (pageWidth / 2) + 15;
  doc.line(rightX, signY, rightX + colW, signY);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(t.technicalManagerName || 'PENDENTE — responsável técnico não registrado', rightX + (colW / 2), signY + 4, { align: 'center' });
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(t.technicalManagerRegistration?.trim() || 'REGISTRO PROFISSIONAL NAO INFORMADO', rightX + (colW / 2), signY + 8, { align: 'center' });

  // Participant Signature (small on the side)
  const partX = (pageWidth / 2) - (colW / 2);
  const partY = 178;
  doc.line(partX, partY, partX + colW, partY);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(attendee.employee_name, partX + (colW / 2), partY + 4, { align: 'center' });
  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`Assinatura do Trabalhador (CPF: ${attendee.employee_cpf})`, partX + (colW / 2), partY + 7.5, { align: 'center' });

  const cleanName = attendee.employee_name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
  doc.save(`certificado-treinamento-${cleanName}.pdf`);
}

/**
 * Generates the complete Admission Kit PDF (Kit de Admissão em SST)
 * Containing:
 * 1. Ordem de Serviço NR-01
 * 2. Ficha Individual de EPI NR-06
 * 3. Lista de Presença / Comprovante do Treinamento de Integração NR-01
 */
export function exportAdmissionKitPDF(
  employee: Employee,
  workOrder: SSTWorkOrderOS | null,
  deliveries: EPIDeliveryRecord[],
  training: SSTIntegrationTraining | null,
  organization: Organization,
  client?: Client,
  /**
   * Protocolos de exame do PCMSO. Sem eles o kit nao tinha como mostrar os
   * exames aplicados ao GHE - era a queixa "nao trouxe o exame que foi
   * aplicado". Opcional para nao quebrar quem ainda chama com 6 argumentos.
   */
  examProtocols: SSTExamProtocol[] = []
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;

  // ------------------------------------------------------------------
  // O QUE EXISTE DE FATO
  //
  // Este kit e assinado pelo trabalhador. Cada linha dele e uma afirmacao
  // perante a fiscalizacao, entao nenhuma pode vir de um valor padrao: a
  // versao anterior imprimia "Regular", "Presenca Confirmada" e "Apto"
  // fixos no codigo - o "Apto" do ASO saia de employee.status === 'ACTIVE',
  // ou seja, de o cadastro estar ativo, nao de exame medico nenhum.
  // ------------------------------------------------------------------
  const entregasDoColaborador = deliveries.filter(d => d.employee_id === employee.id);

  const participante = training?.attendees?.find(a => a.employee_id === employee.id) || null;
  const presencaConfirmada = !!participante && (
    participante.present === true ||
    participante.completed === true ||
    (participante.attendance_rate_percent ?? 0) > 0
  );

  const asoDoKit = [...(employee.aso_history || [])]
    .sort((a, b) => String(b.exam_date || '').localeCompare(String(a.exam_date || '')))[0] || null;

  // Exames que o PCMSO exige desta pessoa, vindos dos protocolos aplicados ao
  // GHE dela. E a mesma funcao que a tela usa para montar o ASO, entao o kit
  // nao pode divergir do que o sistema mostra.
  const examesPrevistos = exameSugeridosParaAso(employee, examProtocols, 'ADMISSIONAL');
  const examesRealizados = asoDoKit?.exams || [];
  const MODALIDADE: Record<string, string> = {
    PRESENCIAL: 'Presencial',
    PRESENTIAL: 'Presencial',
    SEMIPRESENCIAL: 'Semipresencial',
    HYBRID: 'Semipresencial',
    EAD: 'EaD',
    EAD_DISTANCE: 'EaD'
  };
  const modalidadeTreinamento = training ? (MODALIDADE[training.modality] || training.modality) : '';

  // O que falta. Alimenta o quadro de pendencias e o termo do Art. 158 - uma
  // clausula so entra no termo se houver registro que a sustente.
  const pendenciasDoKit: string[] = [];
  if (!workOrder) {
    pendenciasDoKit.push('Ordem de Serviço (NR-01) ainda não gerada para esta função.');
  } else if (!workOrder.employee_signed) {
    pendenciasDoKit.push('Ordem de Serviço emitida, mas sem a ciência assinada pelo trabalhador (Art. 157 da CLT).');
  }
  if (entregasDoColaborador.length === 0) {
    pendenciasDoKit.push('Nenhuma entrega de EPI registrada com número de C.A. (NR-06).');
  }
  if (!training) {
    pendenciasDoKit.push('Treinamento de integração não registrado no sistema (NR-01 item 1.7).');
  } else if (!presencaConfirmada) {
    pendenciasDoKit.push('Treinamento de integração registrado, mas sem presença confirmada deste trabalhador.');
  }
  if (!asoDoKit) {
    pendenciasDoKit.push('ASO admissional não registrado (NR-07, subitens 7.5.6 e 7.5.8).');
  }
  if (examesPrevistos.length === 0) {
    pendenciasDoKit.push(
      'Nenhum exame do PCMSO aplicado ao GHE desta função — aplique em Engenharia SST > GHE & Inventário de Riscos > "Aplicar Exame".'
    );
  } else if (asoDoKit && examesRealizados.length === 0) {
    pendenciasDoKit.push(
      `ASO registrado sem o lançamento dos ${examesPrevistos.length} exame(s) previstos no PCMSO — o S-2220 sai incompleto.`
    );
  }
  if (!organization?.technical_responsible_name?.trim()) {
    pendenciasDoKit.push('Responsável técnico não preenchido em Configurações > Responsabilidade Técnica.');
  }

  // ================= PAGE 1: COVER & SUMMARY OF ADMISSION KIT =================
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(organization.name || 'PREVSAFE SST', margin, 12);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('KIT ADMISSIONAL INTEGRADO DE SEGURANÇA E SAÚDE NO TRABALHO', margin, 18);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(`MATRÍCULA: ${employee.registration_number || 'S/N'}`, pageWidth - margin, 12, { align: 'right' });
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 28, pageWidth, 2, 'F');

  // Title Box
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, 34, pageWidth - (margin * 2), 14, 2, 2, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('KIT ADMISSIONAL SST — CAPA-ÍNDICE E PENDÊNCIAS', pageWidth / 2, 41, { align: 'center' });
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Índice dos documentos admissionais e do que falta; os anexos remetem aos documentos originais emitidos', pageWidth / 2, 45.5, { align: 'center' });

  // Employee details table
  autoTable(doc, {
    startY: 52,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      { content: 'IDENTIFICAÇÃO DO COLABORADOR E CONTRATO DE TRABALHO', colSpan: 4, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }
    ]],
    body: [
      [
        { content: 'Colaborador:', styles: { fontStyle: 'bold', cellWidth: 26 } },
        { content: `${employee.name} (CPF: ${formatarCPF(employee.cpf)})`, styles: { cellWidth: 64, fontStyle: 'bold' } },
        { content: 'Data Admissão:', styles: { fontStyle: 'bold', cellWidth: 26 } },
        { content: formatDate(employee.admission_date), styles: { cellWidth: 66 } }
      ],
      [
        { content: 'Cargo / Função:', styles: { fontStyle: 'bold' } },
        { content: `${employee.job_title?.trim() || 'NÃO INFORMADO'} (CBO: ${employee.cbo?.trim() || 'não informado'})` },
        { content: 'Setor / GHE:', styles: { fontStyle: 'bold' } },
        { content: employee.ghe_name
            ? (employee.ghe_name === employee.sector_name
                ? employee.sector_name
                : `${employee.sector_name} | ${employee.ghe_name}`)
            // Era `|| 'GHE'`, que imprimia a sigla como se fosse o nome de um
            // grupo. Sem GHE atribuido o PCMSO e o PGR nao se ligam ao cargo.
            : `${employee.sector_name} | GHE não atribuído` }
      ],
      [
        { content: 'Empresa:', styles: { fontStyle: 'bold' } },
        { content: client?.legal_name || client?.trade_name || 'PENDENTE — empregador não informado' },
        { content: 'CNPJ:', styles: { fontStyle: 'bold' } },
        { content: clientDocumentLine(client) }
      ]
    ],
    styles: { fontSize: 7.5, cellPadding: 2.2 }
  });

  let curY = (doc as any).lastAutoTable.finalY + 4;

  // Documents included in this Kit table
  autoTable(doc, {
    startY: curY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      { content: 'DOCUMENTOS DO KIT ADMISSIONAL', colSpan: 3, styles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }
    ]],
    body: [
      [
        { content: '1. Ordem de Serviço (NR-01)', styles: { fontStyle: 'bold', cellWidth: 60 } },
        // Dizia "Vigência <data>" mostrando a data de EMISSÃO. A OS saia
        // emitida hoje e o kit anunciava essa data como vigência.
        { content: workOrder
            ? `${workOrder.os_code} — emitida em ${formatDate(workOrder.issue_date)}`
            : 'Não gerada', styles: { cellWidth: 80 } },
        { content: workOrder?.employee_signed
            ? `Assinada em ${formatDate(workOrder.signed_at || workOrder.issue_date)}`
            : 'Pendente de assinatura', styles: { halign: 'center' } }
      ],
      [
        { content: '2. Ficha de Entrega de EPI (NR-06)', styles: { fontStyle: 'bold' } },
        { content: entregasDoColaborador.length > 0
            ? `${entregasDoColaborador.length} EPI(s) registrado(s) com C.A.`
            : 'Nenhuma entrega registrada' },
        // Era 'Regular' fixo - impresso também com ZERO EPIs entregues.
        { content: entregasDoColaborador.length > 0 ? 'Registrada' : 'Pendente', styles: { halign: 'center' } }
      ],
      [
        { content: '3. Treinamento de Integração (NR-01 item 1.7)', styles: { fontStyle: 'bold' } },
        { content: training
            ? `${training.training_title || training.title || 'Treinamento de Integração em SST'} (${training.workload_hours}h)${modalidadeTreinamento ? ` — ${modalidadeTreinamento}` : ''}`
            : 'Não registrado no sistema' },
        // Era 'Presença Confirmada' fixo, inclusive sem treinamento nenhum.
        { content: presencaConfirmada ? 'Presença confirmada' : 'Pendente', styles: { halign: 'center' } }
      ],
      [
        { content: '4. ASO Admissional (NR-07)', styles: { fontStyle: 'bold' } },
        { content: asoDoKit
            ? `Realizado em ${formatDate(asoDoKit.exam_date)}${asoDoKit.physician_name ? ` — ${asoDoKit.physician_name}${asoDoKit.physician_crm ? ` (CRM ${asoDoKit.physician_crm}${asoDoKit.physician_uf ? '/' + asoDoKit.physician_uf : ''})` : ''}` : ''}`
            : 'Não registrado' },
        // O 'Apto' vinha de employee.status === 'ACTIVE': cadastro ativo virava
        // aptidão médica. Agora só o resultado do ASO responde por isso.
        { content: asoDoKit ? (RESULTADO_ASO[asoDoKit.result] || asoDoKit.result) : 'Pendente', styles: { halign: 'center' } }
      ]
    ],
    styles: { fontSize: 7.5, cellPadding: 2.5 }
  });

  curY = (doc as any).lastAutoTable.finalY + 4;

  // Pendencias. Sem este quadro o kit parecia completo quando nao estava.
  if (pendenciasDoKit.length > 0) {
    autoTable(doc, {
      startY: curY,
      margin: { left: margin, right: margin },
      theme: 'grid',
      head: [[
        { content: 'PENDÊNCIAS — NÃO ASSINAR ESTE KIT ANTES DE RESOLVER', styles: { fillColor: [180, 83, 9], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 } }
      ]],
      body: [[
        { content: pendenciasDoKit.map(p => `• ${p}`).join('\n') }
      ]],
      styles: { fontSize: 7, cellPadding: 2.5, fillColor: [255, 251, 235], textColor: [120, 53, 15] }
    });
    curY = (doc as any).lastAutoTable.finalY + 4;
  }

  // Legal Term & Consolidated Declaration
  //
  // As quatro clausulas eram impressas SEMPRE. A de numero 3 declarava que o
  // trabalhador recebeu os EPIs - e era posta na frente dele para assinar
  // mesmo com zero entregas registradas. Cada clausula agora depende do
  // registro que a sustenta.
  const clausulasDoTermo: string[] = [];
  if (presencaConfirmada) {
    clausulasDoTermo.push('Participou do Treinamento de Integração de Segurança do Trabalho (NR-01 item 1.7), recebendo orientações sobre os riscos ocupacionais, as medidas preventivas e os procedimentos em caso de emergência e primeiros socorros;');
  }
  if (workOrder) {
    clausulasDoTermo.push('Recebeu e tomou conhecimento formal da Ordem de Serviço de Segurança e Saúde no Trabalho específica de sua função (NR-01 e Art. 157 da CLT);');
  }
  if (entregasDoColaborador.length > 0) {
    clausulasDoTermo.push('Recebeu gratuitamente os Equipamentos de Proteção Individual (EPIs) adequados ao risco, com C.A. válido (NR-06), comprometendo-se ao uso, guarda e conservação;');
  }
  clausulasDoTermo.push('Foi orientado(a) de que o descumprimento das normas de segurança constitui ato faltoso passível de sanções disciplinares (Art. 158 da CLT c/c Art. 482 da CLT).');

  const corpoDoTermo =
    `O(A) empregado(a) acima qualificado(a) declara que, por ocasião de sua admissão${client?.legal_name || client?.trade_name ? ` na empresa ${client?.legal_name || client?.trade_name}` : ' (empregador não informado no cadastro — pendência)'}:\n` +
    clausulasDoTermo.map((c, i) => `${i + 1}. ${c}`).join('\n') +
    (pendenciasDoKit.length > 0
      ? '\n\nOs documentos listados no quadro de pendências ainda não têm registro no sistema e, por isso, não são declarados neste termo.'
      : '');

  autoTable(doc, {
    startY: curY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      { content: 'TERMO CONSOLIDADO DE INTEGRAÇÃO E CONFORMIDADE SST (CLT ART. 158)', styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 } }
    ]],
    body: [[
      { content: corpoDoTermo }
    ]],
    styles: { fontSize: 7, cellPadding: 2.5, fillColor: [248, 250, 252] }
  });

  curY = (doc as any).lastAutoTable.finalY + 14;

  // Signatures on cover page
  const cW = (pageWidth - (margin * 2) - 10) / 2;
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.line(margin, curY + 10, margin + cW, curY + 10);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(employee.name, margin + (cW / 2), curY + 14, { align: 'center' });
  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`Assinatura do Empregado (CPF: ${formatarCPF(employee.cpf)})`, margin + (cW / 2), curY + 18, { align: 'center' });

  doc.line(margin + cW + 10, curY + 10, margin + (cW * 2) + 10, curY + 10);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Responsável Técnico SST / Gestão de Pessoas', margin + cW + 10 + (cW / 2), curY + 14, { align: 'center' });
  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(organization.name || 'Organização não informada', margin + cW + 10 + (cW / 2), curY + 18, { align: 'center' });

  // ================= PAGE 2: ORDEM DE SERVIÇO NR-01 =================
  doc.addPage();
  if (workOrder) {
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 24, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(organization.name || 'PREVSAFE SST', margin, 10);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(`ANEXO 1: ORDEM DE SERVIÇO NR-01 & ART. 157 CLT - ${workOrder.os_code}`, margin, 16);
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text(employee.name, pageWidth - margin, 10, { align: 'right' });
    doc.setFillColor(79, 70, 229);
    doc.rect(0, 24, pageWidth, 1.5, 'F');

    // Anexo de remissao: a OS vale na versao original emitida (com
    // pendencias, medidas e emergencia completas). Reimprimir um resumo
    // aqui criava dois textos de OS para o mesmo trabalhador.
    autoTable(doc, {
      startY: 28,
      margin: { left: margin, right: margin },
      theme: 'grid',
      head: [[
        { content: 'ORDEM DE SERVIÇO EMITIDA — DOCUMENTO ORIGINAL', colSpan: 2, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }
      ]],
      body: [
        [
          { content: 'Código / emissão:', styles: { fontStyle: 'bold', cellWidth: 45 } },
          { content: `${workOrder.os_code} — emitida em ${formatDate(workOrder.issue_date)} para ${workOrder.employee_job_title}` }
        ],
        [
          { content: 'Ciência do trabalhador:', styles: { fontStyle: 'bold' } },
          { content: workOrder.employee_signed
              ? `Assinada em ${formatDate(workOrder.signed_at || workOrder.issue_date)}`
              : 'PENDENTE — OS emitida sem a ciência assinada (NR-01, item 1.4.1; CLT, art. 157, II)' }
        ],
        [
          { content: 'Responsável pela OS:', styles: { fontStyle: 'bold' } },
          { content: workOrder.responsible_engineer_name
              ? `${workOrder.responsible_engineer_name}${workOrder.responsible_engineer_registration ? ` (${workOrder.responsible_engineer_registration})` : ''}`
              : 'PENDENTE — responsável não registrado na OS' }
        ],
        [
          { content: 'Onde está o documento:', styles: { fontStyle: 'bold' } },
          { content: 'A Ordem de Serviço original, com riscos, medidas e procedimentos completos, é emitida e assinada como documento próprio (Engenharia SST > Ordens de Serviço). Este anexo apenas a identifica — não a substitui nem a resume.' }
        ]
      ],
      styles: { fontSize: 7.5, cellPadding: 2.2 }
    });
  } else {
    // Sem OS, esta pagina saia COMPLETAMENTE EM BRANCO no meio do kit, sem
    // dizer o que era nem por que estava vazia.
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 24, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(organization.name || 'PREVSAFE SST', margin, 10);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text('ANEXO 1: ORDEM DE SERVIÇO NR-01 & ART. 157 CLT', margin, 16);
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.text(employee.name, pageWidth - margin, 10, { align: 'right' });
    doc.setFillColor(79, 70, 229);
    doc.rect(0, 24, pageWidth, 1.5, 'F');

    autoTable(doc, {
      startY: 28,
      margin: { left: margin, right: margin },
      theme: 'grid',
      head: [[
        { content: 'ORDEM DE SERVIÇO NÃO GERADA', styles: { fillColor: [180, 83, 9], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }
      ]],
      body: [[
        { content:
            `Não há Ordem de Serviço emitida para ${employee.name} (${employee.job_title}).\n\n` +
            'A OS é o documento pelo qual o trabalhador dá ciência dos riscos da função ' +
            '(NR-01 item 1.4.1 e Art. 157, II, da CLT) e não pode ser substituída por este aviso.\n\n' +
            'Gere a OS em Engenharia SST > Ordens de Serviço (NR-01) e emita o kit novamente.' }
      ]],
      styles: { fontSize: 8, cellPadding: 3, fillColor: [255, 251, 235], textColor: [120, 53, 15] }
    });
  }

  // ================= PAGE 3: FICHA DE ENTREGA DE EPI NR-06 =================
  doc.addPage();
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(organization.name || 'PREVSAFE SST', margin, 10);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('ANEXO 2: FICHA DE ENTREGA E CONTROLE DE EPI - NR-06', margin, 16);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(employee.name, pageWidth - margin, 10, { align: 'right' });
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 24, pageWidth, 1.5, 'F');

  const empDeliveries = entregasDoColaborador;
  const epiRows = empDeliveries.map(d => [
    formatDate(d.delivery_date),
    d.ca_number,
    d.epi_name,
    d.quantity.toString(),
    d.delivery_reason || 'Não informado',
    d.biometric_face_matched ? 'Biometria Facial' : 'Assinatura',
    d.delivered_by_user_name || 'Não informado'
  ]);

  if (epiRows.length === 0) {
    for (let i = 1; i <= 6; i++) {
      // Cada campo cabe na largura da sua coluna. Os tamanhos anteriores
      // estouravam e quebravam em duas linhas dentro da celula.
      epiRows.push(['__/__/____', '________', '___________________________________', '____', '____________', '____________________', '_________']);
    }
  }

  autoTable(doc, {
    startY: 28,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      { content: 'Data', styles: { cellWidth: 20, halign: 'center' } },
      { content: 'Nº C.A.', styles: { cellWidth: 20, halign: 'center' } },
      { content: 'Descrição do EPI / Equipamento', styles: { cellWidth: 55 } },
      { content: 'Qtd', styles: { cellWidth: 12, halign: 'center' } },
      { content: 'Motivo', styles: { cellWidth: 22, halign: 'center' } },
      { content: 'Rubrica / Biometria', styles: { cellWidth: 35, halign: 'center' } },
      { content: 'Entregue Por', styles: { cellWidth: 18, halign: 'center' } }
    ]],
    body: epiRows,
    styles: { fontSize: 7, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] }
  });

  let epiY = (doc as any).lastAutoTable.finalY + 12;
  doc.line(margin, epiY + 8, margin + cW, epiY + 8);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.text(employee.name, margin + (cW / 2), epiY + 12, { align: 'center' });
  doc.setFontSize(6);
  doc.setFont('helvetica', 'normal');
  doc.text(`Assinatura do Trabalhador`, margin + (cW / 2), epiY + 15, { align: 'center' });

  doc.line(margin + cW + 10, epiY + 8, margin + (cW * 2) + 10, epiY + 8);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.text('Responsável pela Entrega / Almoxarifado', margin + cW + 10 + (cW / 2), epiY + 12, { align: 'center' });
  doc.setFontSize(6);
  doc.setFont('helvetica', 'normal');
  doc.text(organization.name || 'Organização não informada', margin + cW + 10 + (cW / 2), epiY + 15, { align: 'center' });

  // ================= PAGE 4: LISTA DE PRESENÇA DO TREINAMENTO DE INTEGRAÇÃO =================
  doc.addPage();
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(organization.name || 'PREVSAFE SST', margin, 10);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('ANEXO 3: TREINAMENTO ADMISSIONAL — REGISTRO E PRESENÇA (NR-01, item 1.7)', margin, 16);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  // Era 'CAP-INT-001' fixo: sem treinamento, o anexo saia com um código
  // de registro que não correspondia a nada.
  const tCode = training?.training_code || (training as any)?.code || '';
  const tTitle = training?.training_title || (training as any)?.title || 'Treinamento Admissional de Integração em Segurança e Saúde no Trabalho (NR-01)';
  const tLocation = training?.location_or_platform || (training as any)?.location || '';
  const tInstructorName = training?.instructor_name || '';
  const tInstructorQualif = training?.instructor_qualification || '';
  const tInstructorReg = training?.instructor_registration_number || (training as any)?.instructor_registration || '';
  const tSupervisorName = training?.technical_supervisor_name || (training as any)?.technical_manager_name || technicalResponsibleName(organization);
  const tSupervisorReg = training?.technical_supervisor_registration || (training as any)?.technical_manager_registration || (organization?.technical_responsible_council || '');
  // Sem syllabus cadastrado, nenhum conteudo generico: pendencia nomeada.
  const tSyllabus = training?.program_content_syllabus || (training as any)?.syllabus || [];

  doc.text(tCode ? `Cód: ${tCode}` : 'Sem registro de treinamento', pageWidth - margin, 10, { align: 'right' });
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 24, pageWidth, 1.5, 'F');

  autoTable(doc, {
    startY: 28,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      { content: 'DADOS DO TREINAMENTO REGISTRADO (a lista de presença original é documento próprio)', colSpan: 4, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }
    ]],
    body: [
      [
        { content: 'Treinamento:', styles: { fontStyle: 'bold', cellWidth: 28 } },
        { content: tTitle },
        { content: 'Carga Horária:', styles: { fontStyle: 'bold', cellWidth: 26 } },
        // Sem treinamento registrado saia "6 Horas (Híbrido)" - carga e
        // modalidade de um curso que ninguém marcou.
        { content: training
            ? `${training.workload_hours} horas${modalidadeTreinamento ? ` (${modalidadeTreinamento})` : ''}`
            : LINHA_PARA_PREENCHER }
      ],
      [
        { content: 'Data / Horário:', styles: { fontStyle: 'bold' } },
        // A data vinha da ADMISSÃO quando nao havia treinamento, e o "(Integral)"
        // era um horário inventado.
        { content: training
            ? `${formatDate(training.start_date)}${training.schedule_time ? ` — ${training.schedule_time}` : ''}`
            : LINHA_PARA_PREENCHER },
        { content: 'Local:', styles: { fontStyle: 'bold' } },
        { content: tLocation || (training ? NAO_INFORMADO : LINHA_PARA_PREENCHER) }
      ],
      [
        { content: 'Instrutor:', styles: { fontStyle: 'bold' } },
        // Saia "()" quando o nome e a qualificação estavam vazios.
        { content: tInstructorName
            ? `${tInstructorName}${tInstructorQualif ? ` (${tInstructorQualif})` : ''}`
            : (training ? NAO_INFORMADO : LINHA_PARA_PREENCHER) },
        { content: 'Registro Instrutor:', styles: { fontStyle: 'bold' } },
        { content: tInstructorReg || (training ? NAO_INFORMADO : LINHA_PARA_PREENCHER) }
      ],
      [
        { content: 'Responsável Técnico:', styles: { fontStyle: 'bold' } },
        // A qualificação caia em 'Engenheiro de Seg. Trabalho': o documento
        // atribuía uma formação a quem quer que estivesse no campo.
        { content: tSupervisorName
            ? `${tSupervisorName}${training?.technical_supervisor_qualification ? ` (${training.technical_supervisor_qualification})` : ''}`
            : RT_NAO_INFORMADO },
        { content: 'Registro Prof. RT:', styles: { fontStyle: 'bold' } },
        { content: tSupervisorReg || NAO_INFORMADO }
      ]
    ],
    styles: { fontSize: 7, cellPadding: 2 }
  });

  let trY = (doc as any).lastAutoTable.finalY + 3;

  const syllabusText = Array.isArray(tSyllabus) && tSyllabus.length > 0
    ? tSyllabus.map((s: string, i: number) => `${i + 1}. ${s}`).join('\n')
    : 'PENDENTE — conteúdo programático não registrado no cadastro do treinamento (NR-01, subitem 1.7.1.1).';

  autoTable(doc, {
    startY: trY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      // "MINISTRADO" so quando ha presenca confirmada; caso contrário o
      // análogo correto e o conteúdo PREVISTO.
      { content: 'CONTEÚDO PROGRAMÁTICO REGISTRADO (NR-01, subitem 1.7.1.1)', styles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 } }
    ]],
    body: [[
      { content: syllabusText }
    ]],
    styles: { fontSize: 6.8, cellPadding: 2, fillColor: [248, 250, 252] }
  });

  trY = (doc as any).lastAutoTable.finalY + 3;

  // Single or multi attendee row
  autoTable(doc, {
    startY: trY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      { content: '#', styles: { cellWidth: 8, halign: 'center' } },
      { content: 'Nome do Trabalhador', styles: { cellWidth: 55 } },
      { content: 'CPF', styles: { cellWidth: 26, halign: 'center' } },
      { content: 'Cargo / Função', styles: { cellWidth: 35 } },
      { content: 'Presença / Nota', styles: { cellWidth: 24, halign: 'center' } },
      { content: 'Assinatura / Biometria', styles: { cellWidth: 34, halign: 'center' } }
    ]],
    body: [
      // Era literal: 'PRESENTE (100%)' e 'Biometria Facial / Assinado' saiam
      // impressos para todo mundo, inclusive sem treinamento registrado. Sem
      // registro a linha fica em branco, para assinar na hora da aula.
      [
        '1',
        employee.name,
        formatarCPF(employee.cpf),
        employee.job_title,
        presencaConfirmada
          ? `PRESENTE${participante?.attendance_rate_percent ? ` (${participante.attendance_rate_percent}%)` : ''}`
          : '____________',
        participante?.signed
          ? (participante.signature_type === 'DIGITAL_BIOMETRIC' ? 'Biometria facial' : 'Assinado')
          : '____________________'
      ]
    ],
    styles: { fontSize: 7.2, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] }
  });

  trY = (doc as any).lastAutoTable.finalY + 12;

  // Instructor & Manager Signatures on Training page
  doc.line(margin, trY + 8, margin + cW, trY + 8);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.text(tInstructorName || 'Instrutor', margin + (cW / 2), trY + 12, { align: 'center' });
  doc.setFontSize(6);
  doc.setFont('helvetica', 'normal');
  doc.text(tInstructorReg || 'Registro profissional', margin + (cW / 2), trY + 15, { align: 'center' });

  doc.line(margin + cW + 10, trY + 8, margin + (cW * 2) + 10, trY + 8);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  // O nome aqui era o RT_NAO_INFORMADO inteiro, com a instrução de
  // configuração impressa embaixo da linha de assinatura.
  doc.text(
    organization?.technical_responsible_name?.trim() || 'Responsável Técnico SST',
    margin + cW + 10 + (cW / 2), trY + 12, { align: 'center' }
  );
  doc.setFontSize(6);
  doc.setFont('helvetica', 'normal');
  doc.text(tSupervisorReg || 'Registro profissional', margin + cW + 10 + (cW / 2), trY + 15, { align: 'center' });

  // ================= PAGE 5: EXAMES OCUPACIONAIS (PCMSO / ASO) =================
  //
  // O kit tinha quatro paginas e nenhuma delas mostrava exame. O usuario
  // aplicava o exame ao GHE e ele nao aparecia em lugar nenhum do dossie.
  doc.addPage();
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(organization.name || 'PREVSAFE SST', margin, 10);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('ANEXO 4: EXAMES OCUPACIONAIS DO PCMSO (NR-07) E ASO', margin, 16);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(employee.name, pageWidth - margin, 10, { align: 'right' });
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 24, pageWidth, 1.5, 'F');

  autoTable(doc, {
    startY: 28,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      { content: 'ATESTADO DE SAÚDE OCUPACIONAL (ASO)', colSpan: 4, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }
    ]],
    body: [
      [
        { content: 'Tipo de ASO:', styles: { fontStyle: 'bold', cellWidth: 30 } },
        { content: asoDoKit ? (TIPO_DE_ASO[asoDoKit.aso_type] || asoDoKit.aso_type) : 'Admissional (a realizar)' },
        { content: 'Data do exame:', styles: { fontStyle: 'bold', cellWidth: 26 } },
        { content: asoDoKit ? formatDate(asoDoKit.exam_date) : LINHA_PARA_PREENCHER }
      ],
      [
        // Alinea "e" do 7.5.19.1: a definicao de apto ou inapto e conteudo do
        // ASO. O resultado de cada exame nao e (Res. CFM 2.323/2022, art. 6, V).
        { content: 'Aptidão:', styles: { fontStyle: 'bold' } },
        { content: asoDoKit ? (RESULTADO_ASO[asoDoKit.result] || asoDoKit.result) : LINHA_PARA_PREENCHER },
        { content: 'Válido até:', styles: { fontStyle: 'bold' } },
        { content: asoDoKit?.valid_until ? formatDate(asoDoKit.valid_until) : LINHA_PARA_PREENCHER }
      ],
      [
        { content: 'Médico examinador:', styles: { fontStyle: 'bold' } },
        // Havia aqui a celula "Restricoes", com asoDoKit.restrictions_notes.
        // Restricao nao esta entre as alineas do 7.5.19.1 e e texto livre do
        // medico, que pode carregar diagnostico: fica no prontuario (NR-07
        // 7.6.1; CEM art. 76). Este kit vai para o RH.
        { content: asoDoKit?.physician_name
            ? `${asoDoKit.physician_name}${asoDoKit.physician_crm ? ` — CRM ${asoDoKit.physician_crm}${asoDoKit.physician_uf ? '/' + asoDoKit.physician_uf : ''}` : ''}`
            : LINHA_PARA_PREENCHER, colSpan: 3 }
      ]
    ],
    styles: { fontSize: 7.5, cellPadding: 2.2 }
  });

  let exY = (doc as any).lastAutoTable.finalY + 4;

  // Uma linha por exame previsto no PCMSO: o exame e a data em que foi feito
  // (NR-07 7.5.19.1, alinea "d"), e nada alem disso. A coluna "Resultado"
  // imprimia Normal/Alterado/Estavel/Agravamento num documento que vai para o
  // RH. Resultado e observacao do exame pertencem ao prontuario (NR-07 7.6.1;
  // CEM arts. 76 e 85; MOS do eSocial, S-2220, item 1.9). Nao leia
  // `realizado.result` nem `realizado.observation` aqui.
  const linhasDeExame = examesPrevistos.map((prev, i) => {
    const realizado = examesRealizados.find(
      (r: any) => r.protocol_id === prev.protocol_id || r.exam_code_table_27 === prev.exam_code_table_27
    );
    return [
      String(i + 1),
      prev.exam_code_table_27,
      prev.exam_name,
      realizado?.exam_date ? formatDate(realizado.exam_date) : LINHA_CURTA
    ];
  });

  if (linhasDeExame.length > 0) {
    autoTable(doc, {
      startY: exY,
      margin: { left: margin, right: margin },
      theme: 'grid',
      head: [[
        { content: '#', styles: { cellWidth: 8, halign: 'center' } },
        { content: 'Cód. Tab. 27', styles: { cellWidth: 20, halign: 'center' } },
        { content: 'Procedimento diagnóstico (denominação oficial do eSocial)', styles: { cellWidth: 124 } },
        { content: 'Realizado em', styles: { cellWidth: 30, halign: 'center' } }
      ]],
      body: linhasDeExame,
      styles: { fontSize: 6.8, cellPadding: 1.8 },
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] }
    });
  } else {
    autoTable(doc, {
      startY: exY,
      margin: { left: margin, right: margin },
      theme: 'grid',
      head: [[
        { content: 'NENHUM EXAME APLICADO AO GHE DESTA FUNÇÃO', styles: { fillColor: [180, 83, 9], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }
      ]],
      body: [[
        { content:
            `Não há protocolo de exame do PCMSO aplicado ao GHE de ${employee.name} (${employee.job_title}).\n\n` +
            'Sem isso o ASO não tem o que listar e o evento S-2220 do eSocial sai sem os procedimentos realizados.\n\n' +
            'Aplique em: Engenharia SST > 2. GHE & Inventário de Riscos > botão "Aplicar Exame".' }
      ]],
      styles: { fontSize: 8, cellPadding: 3, fillColor: [255, 251, 235], textColor: [120, 53, 15] }
    });
  }

  exY = (doc as any).lastAutoTable.finalY + 14;

  doc.setDrawColor(100, 116, 139);
  doc.line(margin, exY + 8, margin + cW, exY + 8);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(employee.name, margin + (cW / 2), exY + 12, { align: 'center' });
  doc.setFontSize(6);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('Recebimento do ASO pelo trabalhador (NR-07 item 7.5.19)', margin + (cW / 2), exY + 15, { align: 'center' });

  doc.line(margin + cW + 10, exY + 8, margin + (cW * 2) + 10, exY + 8);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(asoDoKit?.physician_name || 'Médico examinador', margin + cW + 10 + (cW / 2), exY + 12, { align: 'center' });
  doc.setFontSize(6);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(
    asoDoKit?.physician_crm ? `CRM ${asoDoKit.physician_crm}${asoDoKit.physician_uf ? '/' + asoDoKit.physician_uf : ''}` : 'CRM',
    margin + cW + 10 + (cW / 2), exY + 15, { align: 'center' }
  );

  applyPageNumbers(doc);

  const cleanName = employee.name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
  doc.save(`kit-admissional-sst-${cleanName}.pdf`);
}

/**
 * Batch Generates and downloads Admission Kits for multiple employees in one PDF
 */
export function exportBatchAdmissionKitsPDF(
  employees: Employee[],
  workOrders: SSTWorkOrderOS[],
  deliveries: EPIDeliveryRecord[],
  trainings: SSTIntegrationTraining[],
  organization: Organization,
  client?: Client,
  examProtocols: SSTExamProtocol[] = [],
  clients: Client[] = []
): void {
  if (!employees || employees.length === 0) return;

  employees.forEach(emp => {
    const empOs = workOrders.find(o => o.employee_id === emp.id) || null;
    // Era `|| trainings[0]`: sem treinamento do cliente, o kit saia com o
    // treinamento de OUTRA empresa, com instrutor e codigo de la.
    const empTraining = trainings.find(t => t.client_id === emp.client_id) || null;
    // Empregador e o do vinculo do empregado; sem vinculo localizado o kit
    // sai com a pendencia nomeada, nunca com o primeiro cliente da lista.
    const empClient = clients.find(c => c.id === emp.client_id)
      || (client && client.id === emp.client_id ? client : undefined);
    exportAdmissionKitPDF(emp, empOs, deliveries, empTraining, organization, empClient, examProtocols);
  });
}

/**
 * Exports Training Attendance to Microsoft Excel (.xlsx)
 */
export function exportTrainingAttendanceExcel(
  training: SSTIntegrationTraining,
  fileName?: string
): void {
  if (!training) return;

  const t = resolveTrainingFields(training);

  // Sheet 1: Attendees
  const data = (training.attendees || []).map((att, idx) => ({
    'Nº': idx + 1,
    'Código Treinamento': t.code,
    'Título Treinamento': t.title,
    'Carga Horária': `${training.workload_hours}h`,
    'Modalidade': training.modality,
    'Data Realização': training.start_date,
    'Local': t.location,
    'Instrutor': training.instructor_name,
    'Registro Instrutor': t.instructorRegistration,
    'Nome Participante': att.employee_name,
    'CPF': att.employee_cpf,
    'Matrícula': att.employee_registration || 'S/N',
    'Cargo': att.employee_job_title,
    'Setor': att.employee_sector,
    'Status Presença': att.present ? 'PRESENTE' : 'AUSENTE',
    'Aproveitamento': att.score_grade ? `${att.score_grade}%` : '100%',
    'Aprovado?': att.approved ? 'SIM' : 'NÃO',
    'Tipo Assinatura': att.signature_type,
    'Data/Hora Assinatura': att.signature_timestamp || training.start_date
  }));

  // Sheet 2: Syllabus & Legal Data
  const syllabusData = t.syllabus.map((item, idx) => ({
    'Módulo': idx + 1,
    'Tema Ministrado': item,
    'Amparo Legal': t.normativeReference
  }));

  const workbook = XLSX.utils.book_new();
  const attWorksheet = XLSX.utils.json_to_sheet(data);
  const sylWorksheet = XLSX.utils.json_to_sheet(syllabusData);
  
  XLSX.utils.book_append_sheet(workbook, attWorksheet, 'Lista de Presença');
  XLSX.utils.book_append_sheet(workbook, sylWorksheet, 'Conteúdo Programático');

  const finalName = fileName || `lista-presenca-${t.code}-${dataDeHoje()}.xlsx`;
  XLSX.writeFile(workbook, finalName);
}

/**
 * PGR — Programa de Gerenciamento de Riscos (NR-01, item 1.5).
 *
 * Segue o "Modelo de PGR" da PrevSafe: capa, ficha do documento, controle de
 * revisoes, termo de responsabilidade e as secoes 1 a 7.
 *
 * MODELOS-1 — PGR ENXUTO (29/12/2026): documento = dado coletado + decisao
 * registrada + pendencia nomeada. Saiu o manual que o documento imprimia
 * (objetivo, base legal, definicoes, papeis genericos, transcricao da
 * NR-17, regras narradas, anexos prometidos e nao anexados) e toda frase no
 * presente do indicativo sem registro que a sustente ("e analisada",
 * "recebe", "sao estabelecidos"). Ficou o que a NR-01 pede: identificacao
 * por estabelecimento, criterios (1.5.4.4.2.2), caracterizacao, inventario
 * (1.5.7.3.2), plano de acao aceito (1.5.5.2), registros de gestao,
 * revisao, checklist honesto, pendencias e assinaturas (1.5.7.1/1.5.7.2).
 * Secoes renumeradas: 1 identificacao, 2 criterios, 3 caracterizacao,
 * 4 inventario, 5 plano, 6 gestao e evidencias, 7 checklist e pendencias.
 *
 * O QUE ESTE GERADOR NAO FAZ
 *
 * Nao inventa conteudo nem rotina. Levantamento preliminar, inspecoes,
 * consulta aos trabalhadores, vinculo com o PCMSO, analise de acidentes,
 * data da ultima revisao da avaliacao e guarda sao lidos dos registros de
 * gestao (colecao pgrManagementRecords, Engenharia SST > 175 Gestao do
 * PGR), e a rastreabilidade de cada risco (data, avaliador, justificativa
 * S e P, medida administrativa ou fundamentacao de nao aplicacao) dos
 * campos do risco (GHE & Inventario de Riscos (130)). Com registro ativo
 * completo, a secao imprime o registro e nao gera pendencia; sem registro
 * ou com registro incompleto, sai pendencia nomeada na secao 7.2 e
 * "A atestar" no checklist da 7.1, nunca "Atendido" por existir paragrafo
 * generico. Um PGR com lacuna declarada e auditavel; um PGR com lacuna
 * preenchida por modelo e um problema.
 */
function montarPgr({
  client,
  organization,
  ghes = [],
  risks = [],
  employees = [],
  sectors = [],
  units = [],
  contractedOrganizations = [],
  machinesEquipment = [],
  chemicalProducts = [],
  trainingRequirements = [],
  jobs = [],
  ergonomicAssessments = [],
  technicalProfessionals = [],
  technicalResponsibilities = [],
  pgrActionPlan = [],
  registrosGestao = [],
  unitId,
  revisao
}: {
  client: Client;
  organization: Organization;
  ghes: any[];
  risks: any[];
  employees: Employee[];
  sectors: any[];
  units: any[];
  contractedOrganizations?: any[];
  machinesEquipment?: any[];
  chemicalProducts?: any[];
  trainingRequirements?: any[];
  jobs?: any[];
  ergonomicAssessments?: any[];
  technicalProfessionals?: TechnicalProfessional[];
  technicalResponsibilities?: TechnicalResponsibility[];
  /** Colecao pgrActionPlan (lib/planoDeAcao.ts). Pode vir com todos os clientes. */
  pgrActionPlan?: PgrActionPlanItem[];
  /**
   * Colecao pgrManagementRecords inteira (Engenharia SST > 175 Gestao do
   * PGR). O gerador recorta: cliente deste documento, status ACTIVE e
   * client_unit_id vazio ou igual a unidade do documento
   * (filtrarRegistrosGestaoPgr, lib/pgrModelo.ts).
   */
  registrosGestao?: any[];
  /**
   * Estabelecimento deste PGR (subitem 1.5.3.1.1.1 da NR-01: o PGR e por
   * estabelecimento). Com unitId, GHEs, riscos, setores e empregados sao
   * recortados pela unidade. Sem unitId e com mais de uma unidade, nada e
   * filtrado em silencio: a secao 1.3 lista os estabelecimentos abrangidos
   * e a mistura vira pendencia.
   */
  unitId?: string;
  /**
   * Revisao registrada no cadastro de documentos pela tela geradora
   * (lib/revisaoDocumento.ts). Sem ela, o documento declara a revisao nao
   * controlada em vez de numerar por conta propria.
   */
  revisao?: RevisaoRegistrada;
}, pendenciasDaMinuta = 0): { doc: jsPDF; pendencias: number; arquivo: string } {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  // Com pendencia o documento e MINUTA: capa, cabecalho, termo e marca
  // d'agua dizem isso desde a primeira pagina (ver exportPGRDocumentPdf).
  const minuta = pendenciasDaMinuta > 0;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const util = pageWidth - margin * 2;

  // ------------------------------------------------------------------
  // Apuracao
  // ------------------------------------------------------------------
  // O estabelecimento e a unidade de emissao do PGR (subitem 1.5.3.1.1.1).
  // Apurado antes do recorte porque, com unitId, ele define o recorte.
  const unidadesDoCliente = (units || []).filter(
    (u: any) => u?.client_id === client.id && u?.status !== 'INACTIVE'
  );
  const estabelecimentoSelecionado = unitId
    ? unidadesDoCliente.find((u: any) => u?.id === unitId) || null
    : null;
  const recortePorUnidade = Boolean(estabelecimentoSelecionado);
  const daUnidade = (registro: any) =>
    !recortePorUnidade || registro?.client_unit_id === unitId;

  const gheDoCliente = (ghes || []).filter(
    (g: any) => (!g?.client_id || g.client_id === client.id) && daUnidade(g)
  );
  const idsDeGhe = new Set(gheDoCliente.map((g: any) => g?.id));

  // `risks` chega com o inventario de TODOS os clientes: a tela passa
  // environmentalRisks inteiro. O plano de acao da versao anterior nao
  // filtrava, e o PGR de um cliente listava risco de outro. Com unitId, o
  // risco de outra unidade tambem fica fora, mesmo com o client_id certo.
  const riscosDoCliente = (risks || []).filter(
    (r: any) => (idsDeGhe.has(r?.ghe_id) || r?.client_id === client.id) && daUnidade(r)
  );
  if (recortePorUnidade) {
    sectors = (sectors || []).filter(daUnidade);
    employees = (employees || []).filter(daUnidade);
  }

  const expostosDoGhe = (gheId: string) =>
    (employees || []).filter((e: any) => trabalhadorNoGrupo(e, gheId)).length;

  const emissao = dataDeHoje();

  // Registros de gestao deste documento (secoes 2.1, 6.1, 6.2, 6.3, 6.6,
  // 6.9 e 6.10). Unidade do documento: a selecionada, ou a unica unidade
  // ativa quando nao ha recorte. Com varias unidades e sem recorte, so o
  // registro sem unidade (do cliente inteiro) sustenta a secao.
  const unidadeDoDocumento = estabelecimentoSelecionado?.id
    || (unidadesDoCliente.length === 1 ? unidadesDoCliente[0]?.id : undefined);
  const registrosDoDocumento = filtrarRegistrosGestaoPgr(
    registrosGestao, client.id, unidadeDoDocumento
  );
  const completosDoTipo = (kind: TipoRegistroGestaoPgr) =>
    registrosGestaoCompletos(registrosDoDocumento, kind);
  const levantamentoRegistrado = completosDoTipo('LEVANTAMENTO_PRELIMINAR');
  const inspecoesRegistradas = completosDoTipo('INSPECAO');
  const integracaoPcmsoRegistrada = completosDoTipo('INTEGRACAO_PCMSO');
  const analisesRegistradas = completosDoTipo('ANALISE_ACIDENTE');
  const consultaRegistrada = completosDoTipo('CONSULTA_COMUNICACAO');
  const revisoesRegistradas = completosDoTipo('REVISAO_AVALIACAO');
  const guardaRegistrada = completosDoTipo('GUARDA');

  // Prazo de revisao NAO reinicia a cada PDF. O subitem 1.5.4.4.6 conta da
  // ultima revisao da AVALIACAO: havendo registro REVISAO_AVALIACAO completo
  // (Engenharia SST > 175 Gestao do PGR), a ancora e o reviewed_at mais
  // recente + 24 meses. Sem registro, o fallback declarado e a PRIMEIRA
  // emissao registrada do documento (cadastro de documentos / REVnn):
  // reemitir nao empurra o prazo em nenhum dos casos. Sem registro e sem
  // emissao registrada, nao ha data calculada — a capa declara a falta e a
  // secao 6.9 nomeia a pendencia.
  const primeiraEmissaoRegistrada = revisao?.historico?.[0]?.data?.slice(0, 10)
    || (revisao && revisao.numero === 0 ? emissao : null);
  const ancoraRevisao = ancoraDaProximaRevisaoPgr(
    registrosDoDocumento, primeiraEmissaoRegistrada
  );
  const proximaRevisao = ancoraRevisao ? somarMesesISO(ancoraRevisao.base, 24) : null;

  // Plano de acao (secao 5): os registros da colecao pgrActionPlan, pela
  // regra unica de lib/planoDeAcao.ts - a mesma do relatorio psicossocial,
  // com as mesmas opcoes, ou a numeracao e os prazos divergem. O efetivo e o
  // recorte das outras secoes (os empregados que a tela passa); e dele que
  // sai a regra dos 20% da secao 2.6. Calculado aqui porque o registro do
  // inventario (4.2) remete as suas acoes.
  const efetivoDoCliente = (employees || []).length;
  const acoesDoPlanoDoCliente = acoesDoPlano(riscosDoCliente, gheDoCliente, expostosDoGhe, { acoes: pgrActionPlan, efetivo: efetivoDoCliente, hoje: emissao });

  /** O campo "Acao no plano" do registro do inventario (4.2). */
  const acaoNoPlanoDoRisco = (r: any): string => {
    const doRisco = acoesDoPlanoDoCliente.filter((a) => a.risco === r);
    if (doRisco.length === 0) return 'não consta do plano';
    return doRisco.some((a) => a.aceita)
      ? doRisco.map((a) => `${a.numero} — ${a.status}`).join('; ')
      : `${doRisco.map((a) => a.numero).join(', ')} — sem ação aceita (pendência na seção 5.1)`;
  };

  // Sem unitId, a caracterizacao (secao 3.1) e os campos das secoes 1.1 a
  // 1.3 vem da primeira unidade - e a secao 1.3 declara isso quando ha
  // mais de uma, em vez de o documento fingir um estabelecimento so.
  const estabelecimento = estabelecimentoSelecionado || unidadesDoCliente[0] || null;
  const multiplasUnidadesSemRecorte = !recortePorUnidade && unidadesDoCliente.length > 1;

  // AEP da NR-17 (item 17.3.1): alimenta as secoes 2.2 e 4.4.
  const aepsDoCliente = (ergonomicAssessments || []).filter(
    (a: any) => a?.client_id === client.id && a?.status !== 'INACTIVE'
  );
  // Item 17.3.4: ME e EPP de graus 1 e 2, e o MEI, nao elaboram a AET. null
  // quando o porte nao foi informado - nao se presume a dispensa.
  const dispensaDeAET = dispensadaDeElaborarAET(
    client?.porte,
    (estabelecimento?.risk_degree ?? client?.risk_degree) as any
  );

  // Dimensionamento do SESMT (Anexo II da NR-04) e da CIPA (Quadro I da
  // NR-05) a partir do grau de risco e do efetivo do estabelecimento.
  const dimensionamento = client?.risk_degree
    ? calculateSesmtDimensioning(client.risk_degree, (employees || []).length)
    : null;
  // Decide a aplicabilidade do subitem 1.4.1.1 (secao 6.8).
  const enquadramentoCipa = dimensionamento?.cipa?.status || 'NAO_DIMENSIONADO';

  // Contratadas (secao 6.5), produtos quimicos (3.4) e emergencias (6.4) sao
  // apurados aqui porque a abrangencia (1.3) e a integracao (1.4) dizem a
  // situacao deles antes das secoes proprias. As duas linhas saiam como
  // PENDENTE fixo, com a declaracao de inexistencia feita e o cadastro
  // preenchido.
  const contratadasDoCliente = (contractedOrganizations || []).filter(
    (o: any) => o?.client_id === client.id && o?.status !== 'INACTIVE'
  );
  const quimicosDoCliente = (chemicalProducts || []).filter(
    (q: any) => q?.client_id === client.id && q?.status !== 'INACTIVE'
  );

  /**
   * "Nao aplicavel" escrito num campo da secao 6.4.
   *
   * So a alinea "b" do subitem 1.5.6.2 tem a ressalva "quando aplicavel". O
   * abandono (alinea "a") e os simulados (subitem 1.5.6.3) nao: ali o texto
   * nao e declaracao, e lacuna - e saia impresso como se fosse a definicao
   * da organizacao.
   */
  const declaraNaoAplicavel = (texto: string) =>
    /^(n[ãa]o\s+(se\s+)?aplic|inaplic|n\/a\b|n[ãa]o\s+h[áa]\b)/i.test(texto.trim());
  const emergencia = {
    cenarios: estabelecimento?.emergency_scenarios?.trim() || '',
    socorros: estabelecimento?.emergency_resources?.trim() || '',
    abandono: estabelecimento?.emergency_evacuation?.trim() || '',
    grandeMagnitude: estabelecimento?.emergency_large_scale?.trim() || '',
    periodicidade: estabelecimento?.emergency_drills?.trim() || '',
    ultimoSimulado: estabelecimento?.emergency_drill_last_date?.trim() || ''
  };
  const emergenciaDefinida = Boolean(
    emergencia.cenarios && emergencia.socorros && emergencia.grandeMagnitude
    && emergencia.abandono && !declaraNaoAplicavel(emergencia.abandono)
    && emergencia.periodicidade && !declaraNaoAplicavel(emergencia.periodicidade)
    && emergencia.ultimoSimulado
  );
  const emergenciaEmBranco = Object.values(emergencia).every((v) => !v);

  const codigoDoDocumento = codigoDeEmissao('PGR', client, emissao, revisao);

  // Pendencias: alimentam o checklist da secao 7.1 e o aviso da capa.
  const pendencias: Array<{ secao: string; texto: string }> = [];
  const pendente = (secao: string, texto: string) => {
    pendencias.push({ secao, texto });
    return `PENDENTE — ${texto}`;
  };

  // Quem responde pelo PGR DESTE cliente (NR-01, subitem 1.5.7.2: documentos
  // datados e assinados). Sem atribuicao, sai o nome geral da organizacao e a
  // pendencia entra na secao 7.2 - em vez de o documento sair como se
  // estivesse resolvido.
  const assinaturaPGR = assinaturaDoCliente(
    'PGR_RESP', client, organization, emissao, technicalProfessionals, technicalResponsibilities
  );
  if (assinaturaPGR.pendencia) pendente('Responsabilidade técnica', assinaturaPGR.pendencia);
  if (unitId && !estabelecimentoSelecionado) {
    pendente('1.3', 'Estabelecimento selecionado para este PGR não encontrado entre as unidades ativas do cliente: nenhum recorte por unidade foi aplicado.');
  }

  /**
   * Requisitos que o enquadramento afasta, pela chave `norma` do checklist.
   *
   * Sem isto o checklist da 7.1 so tem dois estados, e um requisito que nao
   * se aplica ao estabelecimento sairia como "Atendido" - afirmar que foi
   * cumprido algo que nunca foi exigido.
   */
  const naoAplicaveis = new Set<string>();

  /**
   * Requisitos com pendencia apurada registro a registro, pela `norma` do
   * checklist. A hierarquia (1.5.5.1.2) e conferida em cada acao aceita; pela
   * secao 5.1 nao da, porque la tambem cai o risco sem acao, que nao fere a
   * hierarquia (ver PGR_CHECKLIST).
   */
  const requisitosComPendencia = new Set<string>();

  /**
   * Secoes cuja pendencia e ausencia de registro de gestao completo.
   * E o que torna o item do checklist 7.1 "A atestar" (condicional):
   * pendencia de outra natureza na mesma secao — revisao registrada e
   * vencida, por exemplo — sai "Com pendencia", sem o sufixo de ausencia.
   */
  const secoesSemRegistroGestao = new Set<string>();

  /** Data do registro formatada, ou '' se nao houver data valida. */
  const dataDoRegistro = (valor: any): string => {
    const texto = textoDoCampoGestao(valor).slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(texto) ? formatDate(texto) : '';
  };

  /** Linha "Rotulo: valor" so quando o registro tem o valor. */
  const linhaDoRegistro = (rotulo: string, valor: any): string => {
    const texto = textoDoCampoGestao(valor);
    return texto ? `${rotulo}: ${texto}` : '';
  };

  const linhaDeDataDoRegistro = (rotulo: string, valor: any): string => {
    const data = dataDoRegistro(valor);
    return data ? `${rotulo}: ${data}` : '';
  };

  /** Evidencia referenciada no registro, quando houver. */
  const linhaDeEvidencia = (registro: any): string =>
    linhaDoRegistro('Evidência', registro?.evidence_ref);

  /** Junta as linhas preenchidas de um registro, sem linha vazia. */
  const conteudoDoRegistro = (linhas: string[]): string =>
    linhas.filter(Boolean).join('\n');

  /**
   * Pendencia de secao sustentada por registro de gestao: sem registro
   * ativo do tipo, ou com registro incompleto — nomeando o que falta no
   * registro mais perto de fechar e onde preencher. Marca a secao em
   * secoesSemRegistroGestao para o checklist sair "A atestar".
   */
  const pendenciaDeRegistroGestao = (
    secao: string,
    kind: TipoRegistroGestaoPgr,
    textoSemRegistro: string
  ): string => {
    secoesSemRegistroGestao.add(secao);
    const doTipo = registrosDoDocumento.filter((r: any) => r?.kind === kind);
    if (doTipo.length === 0) {
      return pendente(secao,
        `${textoSemRegistro} Registre em ${ONDE_PREENCHER_GESTAO_PGR}.`);
    }
    const faltas = doTipo
      .map((r: any) => faltasDoRegistroGestao(kind, r))
      .sort((a, b) => a.length - b.length)[0];
    return pendente(secao,
      `${textoSemRegistro} Há registro ativo incompleto: falta ${faltas.join('; ')}. `
      + `Complete em ${ONDE_PREENCHER_GESTAO_PGR}.`);
  };

  // Vencimento a partir de uma data qualquer, com o fim de mes tratado:
  // 31/01 + 1 mes e 28/02, e nao 03/03 (lib/datas.ts).
  const somarMeses = somarMesesISO;

  // ------------------------------------------------------------------
  // Auxiliares de desenho
  // ------------------------------------------------------------------
  let curY = 0;

  const novaPagina = () => {
    doc.addPage();
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 16, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text(minuta ? 'MINUTA DE PGR — COM PENDÊNCIAS (SEÇÃO 7.2)' : 'PGR — PROGRAMA DE GERENCIAMENTO DE RISCOS', margin, 10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(
      `${client.trade_name || client.legal_name || ''} · ${codigoDoDocumento}`,
      pageWidth - margin, 10, { align: 'right' }
    );
    doc.setFillColor(79, 70, 229);
    doc.rect(0, 16, pageWidth, 1, 'F');
    doc.setTextColor(15, 23, 42);
    curY = 22;
  };

  const garantirEspaco = (mm: number) => {
    if (pageHeight - 18 - curY < mm) novaPagina();
  };

  const tabela = (opcoes: any) => {
    autoTable(doc, {
      startY: curY,
      margin: { left: margin, right: margin, top: 22 },
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 1.8, overflow: 'linebreak' },
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold' },
      ...opcoes
    });
    curY = (doc as any).lastAutoTable.finalY + 4;
  };

  /**
   * Ha medicao de verdade?
   *
   * O catalogo gravava a string "0" quando o agente nao tinha valor sugerido,
   * e a unidade padrao do catalogo ia junto. O resultado era "0 dB(A)" num
   * risco ergonomico - um numero que ninguem mediu, na unidade errada.
   */
  const temMedicao = (r: any) => {
    const v = String(r?.measured_value ?? '').trim().replace(',', '.');
    if (v === '') return false;
    const n = Number(v);
    return !(Number.isFinite(n) && n === 0);
  };

  /** Faixa de titulo de secao, como uma linha de cabecalho que ocupa a largura. */
  const secao = (texto: string) => {
    garantirEspaco(24);
    tabela({
      head: [[{
        content: texto,
        styles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5, cellPadding: 2.4 }
      }]],
      body: []
    });
  };

  const paragrafo = (texto: string, tamanho = 7.2) => {
    garantirEspaco(14);
    tabela({
      body: [[{ content: texto, styles: { fontSize: tamanho, cellPadding: 2.2, fillColor: [248, 250, 252] } }]]
    });
  };

  const lista = (itens: string[], numerada = false) =>
    paragrafo(itens.map((t, i) => `${numerada ? `${i + 1}. ` : '• '}${t}`).join('\n'));

  const duasColunas = (titulo: string, linhas: Array<[string, string]>) => {
    garantirEspaco(20);
    tabela({
      head: [[{ content: titulo, colSpan: 2, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }]],
      body: linhas.map(([a, b]) => [
        { content: a, styles: { fontStyle: 'bold', cellWidth: util * 0.34 } },
        { content: b }
      ])
    });
  };

  // ==================================================================
  // CAPA
  // ==================================================================
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 46, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('ELABORADO POR', margin, 13);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(organization.name || 'PREVSAFE SST', margin, 21);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  if (organization.document_number) {
    doc.text(`CNPJ ${organization.document_number}`, margin, 27);
  }
  doc.setFontSize(8);
  doc.text(
    `Emitido em ${formatDate(emissao)}`,
    pageWidth - margin, 27, { align: 'right' }
  );
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 46, pageWidth, 3, 'F');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.text('PROGRAMA DE', pageWidth / 2, 78, { align: 'center' });
  doc.text('GERENCIAMENTO DE RISCOS', pageWidth / 2, 90, { align: 'center' });
  doc.setFontSize(40);
  doc.setTextColor(79, 70, 229);
  doc.text('PGR', pageWidth / 2, 108, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Gerenciamento de Riscos Ocupacionais — GRO', pageWidth / 2, 119, { align: 'center' });
  doc.text(PGR_NORMA_DE_REGENCIA, pageWidth / 2, 124.5, { align: 'center', maxWidth: util });

  // As duas tabelas passam para a pagina 2: a capa fica so com o titulo,
  // centralizado, como pediu a analise do documento.
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `${client.legal_name || client.trade_name || ''}`,
    pageWidth / 2, 168, { align: 'center', maxWidth: util }
  );
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(
    (client.trade_name && client.trade_name !== client.legal_name) ? client.trade_name : '',
    pageWidth / 2, 175, { align: 'center', maxWidth: util }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(clientDocumentLine(client), pageWidth / 2, 182, { align: 'center' });

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(pageWidth / 2 - 30, 192, pageWidth / 2 + 30, 192);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`Emitido em ${formatDate(emissao)}`, pageWidth / 2, 200, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(codigoDoDocumento, pageWidth / 2, 206, { align: 'center' });
  doc.text(
    proximaRevisao
      ? `Próxima revisão periódica: até ${formatDate(proximaRevisao)}`
      : 'Próxima revisão periódica: não registrada (seção 6.9)',
    pageWidth / 2, 212, { align: 'center' }
  );
  doc.setFontSize(7.5);
  doc.text(
    revisao
      ? `${rotuloDaRevisao(revisao.numero)} — emissão registrada no cadastro de documentos (controle de revisões).`
      : 'Revisão não controlada pelo sistema — confira o histórico de emissões (controle de revisões).',
    pageWidth / 2, 218, { align: 'center', maxWidth: util }
  );
  if (minuta) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(180, 83, 9);
    doc.text(
      `MINUTA — ${pendenciasDaMinuta} pendência(s) na seção 7.2. Não entregar como PGR concluído.`,
      pageWidth / 2, 228, { align: 'center', maxWidth: util }
    );
  }

  novaPagina();
  duasColunas('ORGANIZAÇÃO E ESTABELECIMENTO', [
    ['Organização', client.legal_name || client.trade_name || NAO_INFORMADO],
    ['Estabelecimento', multiplasUnidadesSemRecorte
      ? `MÚLTIPLOS (${unidadesDoCliente.length}) — sem recorte por unidade; ver seção 1.3`
      : (estabelecimento?.name || client.trade_name || client.legal_name || NAO_INFORMADO)],
    ['Inscrição', clientDocumentLine(client)],
    ['Endereço', [client.address, client.city && `${client.city}/${client.state || ''}`]
      .filter(Boolean).join(' — ') || NAO_INFORMADO],
    ['CNAE principal', cnaeLine(client)],
    ['Grau de risco (NR-04, Anexo I)', riskDegreeLine(client)],
    ['Trabalhadores abrangidos', `${(employees || []).length} próprios`]
  ]);

  duasColunas('IDENTIFICAÇÃO DO DOCUMENTO', [
    ['Código do documento', codigoDoDocumento],
    ['Revisão', textoDaRevisao(revisao)],
    ['Data de emissão', `${formatDate(emissao)} (data em que este PDF foi gerado; não é, por si, a data de elaboração nem de revisão do conteúdo)`],
    ['Próxima revisão periódica', proximaRevisao && ancoraRevisao?.origem === 'REVISAO_REGISTRADA'
      ? `Até ${formatDate(proximaRevisao)} — 24 meses da última revisão da avaliação registrada (${formatDate(ancoraRevisao.base)}, seção 6.9); reemitir o PDF não reinicia o prazo`
      : proximaRevisao && ancoraRevisao
        ? `Até ${formatDate(proximaRevisao)} — 24 meses da primeira emissão registrada (${formatDate(ancoraRevisao.base)}), por não haver revisão da avaliação registrada; reemitir o PDF não reinicia o prazo (seção 6.9)`
        : 'Não calculada: sem revisão da avaliação registrada e sem emissão registrada no cadastro (seção 6.9)'],
    ['Composição (subitem 1.5.7.1)', `Inventário de riscos (seção 4): ${riscosDoCliente.length} registro(s) · Plano de ação: seção 2 · Critérios: seção 2`],
    ['Responsável técnico pela elaboração', assinaturaPGR.linha]
  ]);

  // ==================================================================
  // VERSO DA CAPA — controle de revisoes e termo de responsabilidade
  // ==================================================================
  novaPagina();
  secao('CONTROLE DE REVISÕES');
  paragrafo(
    (revisao
      ? 'Numeração do cadastro de documentos, onde esta emissão foi registrada. '
      : 'Emissão sem registro no cadastro de documentos: confira o histórico antes da entrega. ')
    + 'O motivo de cada revisão (hipótese do subitem 1.5.4.4.6) é preenchido por quem a aprova; '
    + 'o histórico do inventário é mantido por no mínimo 20 anos (subitem 1.5.7.3.3.1).'
  );
  tabela({
    head: [['Rev.', 'Data', 'Motivo (subitem 1.5.4.4.6)', 'Itens alterados', 'Elaborado por', 'Aprovado por']],
    body: [
      ...(revisao?.historico || []).map((anterior) => [
        rotuloDaRevisao(anterior.numero),
        formatDate(anterior.data.slice(0, 10)),
        anterior.descricao || 'Emissão registrada no cadastro de documentos',
        'Conteúdo conforme o cadastro na data daquela emissão',
        LINHA_PARA_PREENCHER,
        LINHA_PARA_PREENCHER
      ]),
      [
        revisao ? rotuloDaRevisao(revisao.numero) : LINHA_PARA_PREENCHER,
        formatDate(emissao),
        revisao
          ? 'Emissão registrada no cadastro de documentos — registre a hipótese do subitem 1.5.4.4.6 que a motivou'
          : 'Emissão gerada pelo sistema — confira o histórico de emissões e registre a hipótese do subitem 1.5.4.4.6',
        'Conteúdo conforme o cadastro na data de emissão',
        assinaturaPGR.nome || LINHA_PARA_PREENCHER,
        LINHA_PARA_PREENCHER
      ]
    ],
    columnStyles: { 0: { cellWidth: 12 }, 1: { cellWidth: 20 } }
  });

  secao('TERMO DE RESPONSABILIDADE E APROVAÇÃO');
  paragrafo(
    'A organização declara que este PGR foi elaborado sob sua responsabilidade (subitem 1.5.7.2 '
    + 'da NR-01), a partir dos registros do inventário (seção 4) e do plano de ação (seção 5) '
    + 'constantes deste documento'
    + (minuta ? ', com as pendências nomeadas na seção 7.2' : '')
    + ', e que se compromete a implementar o plano de ação, manter o inventário atualizado e '
    + 'disponibilizar os documentos aos trabalhadores, aos sindicatos das categorias profissionais '
    + 'e à Inspeção do Trabalho (subitem 1.5.7.2.1).'
  );
  /**
   * Identificacao de quem assina, numa celula so.
   *
   * Nome, cargo e data eram tres colunas, e as tres juntas nao deixavam
   * largura para o quadro de assinatura. Empilhadas, sobram 66 mm para ele.
   */
  const identificacaoDoSignatario = (nome: string, cargo: string, data: string) =>
    `${nome}
Cargo / registro: ${cargo}
Data: ${data}`;

  // Sem linha de ciencia da CIPA: a NR-01 pede consulta aos trabalhadores e
  // a CIPA (subitem 1.5.3.3), nao assinatura da CIPA no PGR. Linha em branco
  // para preencher a mao e convite a assinar sem consultar; a consulta sem
  // registro e pendencia nomeada na secao 6.6.
  // O mesmo quadro sai no termo (inicio) e na conclusao (fim, 7.2): o
  // usuario quis os dois lugares de assinatura.
  const quadroDeAssinaturas = () => {
    // O quadro inteiro fica na mesma pagina: um campo de assinatura cortado ao
    // meio pela quebra de pagina nao serve para assinar.
    garantirEspaco(ASSINATURA_ALTURA_MM * (estabelecimento?.pgr_coordinator?.trim() ? 3 : 2) + 16);
    tabela({
      head: [['Função', 'Nome, cargo e data', 'Assinatura (manual ou eletrônica)']],
      body: [
        ['Responsável legal da organização',
          identificacaoDoSignatario(
            estabelecimento?.legal_representative?.trim() || LINHA_PARA_PREENCHER,
            LINHA_PARA_PREENCHER, LINHA_PARA_PREENCHER), ''],
        ['Responsável técnico pela elaboração',
          identificacaoDoSignatario(
            assinaturaPGR.nome || LINHA_PARA_PREENCHER,
            assinaturaPGR.registro
              || organization?.technical_responsible_council?.trim()
              || LINHA_PARA_PREENCHER,
            formatDate(emissao)), ''],
        // So quem foi designado de fato: a NR-01 nao cria o papel de
        // coordenador da implementacao, e linha em branco nao e designacao.
        ...(estabelecimento?.pgr_coordinator?.trim()
          ? [['Responsável pela implementação (designado pela organização)',
              identificacaoDoSignatario(
                estabelecimento.pgr_coordinator.trim(),
                LINHA_PARA_PREENCHER, LINHA_PARA_PREENCHER), '']]
          : [])
      ],
      styles: { fontSize: 6.8, cellPadding: 2.4, overflow: 'linebreak' },
      columnStyles: {
        0: { cellWidth: 40 },
        1: { cellWidth: pageWidth - margin * 2 - 40 - ASSINATURA_LARGURA_MM },
        2: { cellWidth: ASSINATURA_LARGURA_MM, minCellHeight: ASSINATURA_ALTURA_MM }
      },
      didDrawCell: (dados: any) => {
        if (dados.section !== 'body' || dados.column.index !== 2) return;
        // Linha de base para a assinatura a mao, no terco inferior do quadro: o
        // espaco acima dela e onde cabe o carimbo de uma assinatura digital.
        const linhaY = dados.cell.y + dados.cell.height - 7;
        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.15);
        doc.line(dados.cell.x + 5, linhaY, dados.cell.x + dados.cell.width - 5, linhaY);
      }
    });
  };
  quadroDeAssinaturas();
  if (minuta) {
    paragrafo(
      'MINUTA: este PGR tem pendências (seção 7.2). Não o assine nem o entregue como concluído: ' +
      'resolva as pendências e emita o documento de novo, que sai com a conclusão e as assinaturas.'
    );
  }
  paragrafo(
    'Documento emitido só em meio digital deve ser assinado com certificado ICP-Brasil '
    + '(subitem 1.6.2 da NR-01).',
    6.8
  );

  // ==================================================================
  // 1. IDENTIFICACAO E ABRANGENCIA
  // ==================================================================
  novaPagina();
  secao('1. IDENTIFICAÇÃO DA ORGANIZAÇÃO E ABRANGÊNCIA');

  duasColunas('1.1 Organização e estabelecimento', [
    ['Razão social', client.legal_name || NAO_INFORMADO],
    ['Nome fantasia', client.trade_name || NAO_INFORMADO],
    ['CNPJ / CAEPF / CNO', clientDocumentLine(client)],
    ['Endereço completo', [client.address, client.city && `${client.city}/${client.state || ''}`]
      .filter(Boolean).join(' — ') || NAO_INFORMADO],
    ['CNAE principal', cnaeLine(client)],
    ['Grau de risco (NR-04, Anexo I)', riskDegreeLine(client)],
    ['Nº de trabalhadores próprios', String((employees || []).length)],
    ['Nº de terceirizados no local', String(estabelecimento?.outsourced_worker_count || '').trim()
      || pendente('1.1', 'Número de trabalhadores terceirizados no local não cadastrado (Hierarquia > Estabelecimentos).')],
    ['Jornada e turnos', estabelecimento?.work_shifts_description?.trim()
      || pendente('1.1', 'Jornada e turnos do estabelecimento não cadastrados (Hierarquia > Estabelecimentos).')],
    // SESMT e CIPA nao sao cadastro: sao DIMENSIONAMENTO, e o sistema ja
    // calcula os dois pelo grau de risco e pelo numero de trabalhadores
    // (Anexo II da NR-04 e Quadro I da NR-05). Diziam "não cadastrada" para
    // um dado que estava a uma chamada de funcao de distancia.
    ['SESMT (NR-04)', dimensionamento
      ? `${dimensionamento.status === 'DISPENSADO' ? 'Não obrigatório' : dimensionamento.status === 'NAO_DIMENSIONADO' ? 'Não dimensionado' : 'Obrigatório'} — ${dimensionamento.legalBasis}`
      : pendente('1.1', 'Grau de risco ou número de trabalhadores ausente: o Anexo II da NR-04 não pode ser aplicado.')],
    ['CIPA (NR-05)', dimensionamento?.cipa
      ? `${dimensionamento.cipa.efetivos !== null ? `${dimensionamento.cipa.efetivos} efetivo(s) e ${dimensionamento.cipa.suplentes} suplente(s)` : 'Não dimensionada'} — ${dimensionamento.cipa.fundamentacao}`
      : pendente('1.1', 'Grau de risco ou número de trabalhadores ausente: o Quadro I da NR-05 não pode ser aplicado.')],
    ['Certificação em SGSST', 'Não registrada no cadastro']
  ]);

  duasColunas('1.2 Responsáveis', [
    ['Responsável legal', estabelecimento?.legal_representative?.trim()
      || pendente('1.2', 'Responsável legal da organização não cadastrado (Hierarquia > Estabelecimentos).')],
    ['Responsável técnico pela elaboração', assinaturaPGR.linha],
    // Quem acompanha o plano, quando designado de fato. A NR-01 nao cria o
    // papel de coordenador da implementacao: sem designacao registrada, a
    // linha nao sai — papel sem nome nao e responsabilidade.
    ...(estabelecimento?.pgr_coordinator?.trim()
      ? [['Responsável pela implementação (designado pela organização)',
          estabelecimento.pgr_coordinator.trim()] as [string, string]]
      : [])
    // Sem o medico do PCMSO: a NR-01 nao o pede no PGR, e ele responde pelo
    // PCMSO, documento proprio (subitem 4.4.1, "c", da NR-07).
  ]);

  // A pendencia, quando ha, e da 6.5 e sai listada la: repetida aqui, a 7.2
  // contaria duas vezes a mesma lacuna.
  const contratadasNaAbrangencia = (() => {
    const nome = (o: any) => o?.legal_name || 'sem nome';
    if (contratadasDoCliente.length === 0) {
      const declarado = estabelecimento?.no_contracted_organizations_declared_at?.trim();
      return declarado
        ? `Nenhuma — declarado em ${formatDate(declarado)} (seção 6.5)`
        : 'Com pendência na seção 6.5: nenhuma contratada cadastrada e nenhuma declaração de que não há';
    }
    const atuam = contratadasDoCliente.filter(
      (o: any) => o?.work_location === 'DEPENDENCIAS' || o?.work_location === 'LOCAL_CONVENCIONADO'
    );
    const semLocal = contratadasDoCliente.filter((o: any) => !o?.work_location);
    const partes: string[] = [];
    if (atuam.length > 0) partes.push(`${atuam.map(nome).join('; ')} (seção 6.5)`);
    if (semLocal.length > 0) {
      partes.push(`Com pendência na seção 6.5: local de atuação não informado de ${semLocal.map(nome).join('; ')}`);
    }
    return partes.join('. ')
      || 'Nenhuma: as contratadas cadastradas não atuam nas dependências nem em local convencionado (seção 6.5)';
  })();

  secao('1.3 Abrangência');
  // Por estabelecimento (subitem 1.5.3.1.1.1): com recorte, diz qual; sem
  // recorte e com varias unidades, lista todas com o que cada uma tem no
  // inventario - misturar unidades em silencio fazia o PGR de uma filial
  // carregar os riscos da outra.
  const abrangenciaPorUnidade = (() => {
    if (recortePorUnidade) {
      return `Estabelecimento único: ${estabelecimentoSelecionado.name}` +
        `${estabelecimentoSelecionado.code ? ` (${estabelecimentoSelecionado.code})` : ''}. ` +
        'GHEs, riscos, setores e trabalhadores de outras unidades ficaram fora deste documento.';
    }
    if (unidadesDoCliente.length === 0) {
      return pendente('1.3', 'Nenhum estabelecimento cadastrado em Hierarquia > Estabelecimentos: o PGR é emitido por estabelecimento (subitem 1.5.3.1.1.1) e não há a qual se referir.');
    }
    if (unidadesDoCliente.length === 1) {
      const u = unidadesDoCliente[0];
      return `Estabelecimento único cadastrado: ${u.name}${u.code ? ` (${u.code})` : ''}.`;
    }
    const detalhe = unidadesDoCliente.map((u: any) => {
      const ghesDaUnidade = gheDoCliente.filter((g: any) => g?.client_unit_id === u.id).length;
      const riscosDaUnidade = riscosDoCliente.filter((r: any) => r?.client_unit_id === u.id).length;
      return `${u.name}${u.code ? ` (${u.code})` : ''}: ${ghesDaUnidade} GHE(s), ${riscosDaUnidade} risco(s)`;
    }).join('; ');
    const semUnidade = riscosDoCliente.filter((r: any) => !r?.client_unit_id).length;
    return pendente('1.3',
      `Este PGR abrange ${unidadesDoCliente.length} estabelecimentos sem recorte, e o subitem ` +
      `1.5.3.1.1.1 exige um PGR por estabelecimento. Abrangidos: ${detalhe}` +
      `${semUnidade > 0 ? `; e ${semUnidade} risco(s) sem unidade informada` : ''}. ` +
      'Emita um PGR para cada estabelecimento (selecione a unidade ao gerar) ou registre a ' +
      'justificativa de abrangência conjunta.');
  })();
  tabela({
    head: [['Item', 'Preenchimento']],
    body: [
      ['Estabelecimento(s) abrangido(s)', abrangenciaPorUnidade],
      ['Unidades / setores abrangidos',
        (sectors || []).length > 0
          ? (sectors || []).map((s: any) => s?.name).filter(Boolean).join('; ')
          : pendente('1.3', 'Nenhum setor cadastrado na hierarquia do cliente.')],
      ['Grupos de exposição (GES/GHE)',
        gheDoCliente.length > 0
          ? gheDoCliente.map((g: any) => `${g?.code || 's/ código'} — ${g?.name || 's/ nome'}`).join('; ')
          : pendente('1.3', 'Nenhum GHE cadastrado: sem GES não há inventário por grupo de exposição.')],
      ['Frentes de trabalho e locais externos', estabelecimento?.external_work_fronts?.trim()
        || pendente('1.3', 'Frentes de trabalho e locais externos não cadastrados (Hierarquia > Estabelecimentos).')],
      ['Contratadas que atuam no local', contratadasNaAbrangencia],
      ['Exclusões', recortePorUnidade
        ? 'GHEs, riscos, setores e trabalhadores das demais unidades do cliente'
        : 'Nenhuma exclusão registrada no cadastro']
    ],
    columnStyles: { 0: { cellWidth: util * 0.34, fontStyle: 'bold' } }
  });

  // Objetivo, composicao, base legal transcrita, advertencias de escopo,
  // termos e definicoes e os nove papeis genericos de responsabilidades
  // sairam (MODELOS-1): e texto de manual, nao dado da empresa, e a NR-01
  // nao os pede. A norma de regencia esta na capa; os responsaveis reais,
  // na secao 1.2.

  // A situacao vem do cadastro. Lacuna aqui e a da secao propria, e e la que
  // ela entra na 7.2, uma vez so.
  const situacaoDaAep = aepsDoCliente.length > 0
    ? `${aepsDoCliente.length} AEP registrada(s) no sistema (seções 2.2 e 4.4)`
    : 'Com pendência na seção 4.4: nenhuma AEP registrada';
  const situacaoDaEmergencia = emergenciaDefinida
    ? 'Definidos na seção 6.4'
    : emergenciaEmBranco
      ? 'Com pendência na seção 6.4: procedimentos não cadastrados'
      : 'Com pendência na seção 6.4: procedimentos definidos em parte';
  const situacaoDasFds = (() => {
    if (quimicosDoCliente.length === 0) {
      const declarado = estabelecimento?.no_chemical_products_declared_at?.trim();
      return declarado
        ? `Declarado em ${formatDate(declarado)} que não se utiliza produto químico (seção 3.4)`
        : 'Com pendência na seção 3.4: nenhum produto químico cadastrado';
    }
    const comFds = quimicosDoCliente.filter((q: any) => q?.sds_status === 'DISPONIVEL').length;
    return `${quimicosDoCliente.length} produto(s) na seção 3.4, ${comFds} com FDS disponível`;
  })();

  secao('1.4 Documentos relacionados — situação registrada');
  tabela({
    head: [['Documento', 'Situação registrada neste cliente']],
    body: [
      ['PCMSO (NR-07)', integracaoPcmsoRegistrada.length > 0
        ? `PCMSO de ${dataDoRegistro(integracaoPcmsoRegistrada[0]?.pcmso_date)}, médico responsável ${textoDoCampoGestao(integracaoPcmsoRegistrada[0]?.pcmso_physician_name)}, com retorno de dados de saúde registrado (seção 6.2)`
        : 'Vínculo com este PGR e retorno de dados de saúde sem registro completo (seção 6.2)'],
      ['AEP e AET (NR-17)', situacaoDaAep],
      ['Procedimentos de emergência e simulados', situacaoDaEmergencia],
      ['Produtos químicos e FDS (NR-26)', situacaoDasFds],
      ['Organizações contratadas (item 1.5.8)', contratadasNaAbrangencia]
    ],
    columnStyles: { 0: { cellWidth: util * 0.34, fontStyle: 'bold' } },
    styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
  });

  // ==================================================================
  // 2. CRITERIOS DE AVALIACAO
  // ==================================================================
  novaPagina();
  secao('2. CRITÉRIOS DE AVALIAÇÃO DE RISCOS (subitem 1.5.4.4.2.2)');
  paragrafo(
    'Nível de risco = severidade (S, 1 a 5) x probabilidade (P, 1 a 5), com gradações próprias '
    + 'por tipo de perigo (subitem 1.5.4.4.5). Os critérios abaixo são os adotados neste '
    + 'documento e confirmados pelo responsável técnico ao assiná-lo; critério que não for o '
    + 'aplicado na avaliação deve ser corrigido antes da assinatura, não depois.'
  );

  secao('2.1 Levantamento preliminar de perigos e riscos (subitem 1.5.4.2)');
  // Registro de gestao LEVANTAMENTO_PRELIMINAR completo imprime e nao gera
  // pendencia; sem registro ou incompleto, a etapa nao e narrada como se
  // constasse do documento: pendencia nomeada e "A atestar" no checklist.
  if (levantamentoRegistrado.length > 0) {
    tabela({
      head: [['Registro do levantamento preliminar', 'Conteúdo registrado']],
      body: levantamentoRegistrado.map((r: any) => [
        textoDoCampoGestao(r.waiver_justification)
          ? 'Dispensa fundamentada'
          : `Realizado em ${dataDoRegistro(r.performed_at)}`,
        conteudoDoRegistro([
          linhaDeDataDoRegistro('Data de realização', r.performed_at),
          linhaDoRegistro('Responsáveis', r.responsible_names),
          linhaDoRegistro('Perigos eliminados/evitados e riscos evidentes', r.description),
          linhaDoRegistro('Detalhes', r.details),
          linhaDoRegistro('Fundamentação da dispensa', r.waiver_justification),
          linhaDeEvidencia(r)
        ])
      ]),
      columnStyles: { 0: { cellWidth: util * 0.34, fontStyle: 'bold' } },
      styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
    });
  } else {
    paragrafo(
      pendenciaDeRegistroGestao('2.1', 'LEVANTAMENTO_PRELIMINAR',
        'Levantamento preliminar de perigos (subitem 1.5.4.2 da NR-01) sem registro completo: '
        + 'não constam data de realização, responsáveis, perigos eliminados ou evitados e riscos '
        + 'evidentes identificados com suas medidas imediatas, nem a dispensa fundamentada.'),
      7
    );
  }

  secao('2.2 Avaliação ergonômica e fatores psicossociais — método usado (item 17.3 da NR-17)');
  // Sem transcricao da NR-17: o que entra e o metodo de fato usado, quem
  // avaliou, quando e como os empregados foram ouvidos — dado da AEP
  // registrada. O resultado por situacao esta na secao 4.4.
  if (aepsDoCliente.length === 0) {
    paragrafo(
      'Nenhuma avaliação ergonômica preliminar registrada: método, avaliador e data não constam '
      + 'deste documento (pendência na seção 4.4).',
      7
    );
  } else {
    tabela({
      head: [['Situação de trabalho', 'Abordagem e método usados', 'Data e avaliador', 'Empregados ouvidos']],
      body: aepsDoCliente.map((a: any) => [
        a?.situation_name || 'Sem nome',
        [a?.approach ? ABORDAGEM_POR_EXTENSO[a.approach as keyof typeof ABORDAGEM_POR_EXTENSO] : 'PENDENTE',
          a?.methods?.trim()].filter(Boolean).join('\n'),
        [a?.assessment_date?.trim() ? formatDate(a.assessment_date) : 'PENDENTE — data',
          a?.assessor?.trim() || 'PENDENTE — avaliador'].join('\n'),
        a?.workers_heard === 'SIM'
          ? `Sim${a?.workers_heard_note?.trim() ? `: ${a.workers_heard_note.trim()}` : ''}`
          : a?.workers_heard === 'NAO' ? 'Não' : 'PENDENTE'
      ]),
      columnStyles: { 0: { cellWidth: util * 0.26, fontStyle: 'bold' } },
      styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak' }
    });
  }
  // Decisao de enquadramento no caso concreto: a AET e devida ou dispensada
  // para ESTA organizacao (item 17.3.4), sem transcrever gatilhos e etapas.
  if (dispensaDeAET === true) {
    paragrafo(
      `${NR17_FUNDAMENTO_DA_DISPENSA} Esta organização se enquadra na dispensa: a AET só é `
      + 'devida nas hipóteses das alíneas "c" e "d" do item 17.3.2, apuradas na seção 4.4.',
      6.8
    );
  } else if (dispensaDeAET === false) {
    paragrafo(
      'Esta organização não se enquadra na dispensa do item 17.3.4: a AET é devida em qualquer '
      + 'das hipóteses do item 17.3.2, apuradas na seção 4.4.',
      6.8
    );
  } else {
    paragrafo(pendente('2.2', motivoDaDispensaIndefinida(client)), 6.8);
  }

  secao('2.3 Gradação da severidade');
  paragrafo(PGR_SEVERIDADE_CABECALHO);
  tabela({
    head: [['S', 'Grau', 'Acidentes', 'Físicos, químicos e biológicos', 'Ergonômicos e psicossociais']],
    body: PGR_SEVERIDADE.map((l) => [...l]),
    columnStyles: { 0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' }, 1: { cellWidth: util * 0.15 } },
    styles: { fontSize: 6.2, cellPadding: 1.4, overflow: 'linebreak' }
  });

  secao('2.4 Gradação da probabilidade');
  lista(PGR_PROBABILIDADE_REGRAS, true);

  garantirEspaco(40);
  tabela({
    head: [[{ content: 'Agentes físicos e químicos (NA = nível de ação; LEO = limite de exposição)', colSpan: 3, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' } }],
      ['P', 'Critério quantitativo', 'Critério qualitativo (item 6.4.1 da NR-09)']],
    body: PGR_PROBABILIDADE_FISICO_QUIMICO.map((l) => [...l]),
    columnStyles: { 0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' } },
    styles: { fontSize: 6.4, cellPadding: 1.4, overflow: 'linebreak' }
  });
  paragrafo(PGR_PROBABILIDADE_REFERENCIAS, 6.2);

  garantirEspaco(36);
  tabela({
    head: [[{ content: 'Agentes biológicos', colSpan: 2, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' } }], ['P', 'Critério']],
    body: PGR_PROBABILIDADE_BIOLOGICO.map((l) => [...l]),
    columnStyles: { 0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' } },
    styles: { fontSize: 6.4, cellPadding: 1.4, overflow: 'linebreak' }
  });

  garantirEspaco(36);
  tabela({
    head: [[{ content: 'Acidentes (exposição ao perigo + eficácia, subitem 1.5.4.4.5.4)', colSpan: 3, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' } }],
      ['P', 'Exposição', 'Medidas existentes']],
    body: PGR_PROBABILIDADE_ACIDENTE.map((l) => [...l]),
    columnStyles: { 0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' } },
    styles: { fontSize: 6.4, cellPadding: 1.4, overflow: 'linebreak' }
  });

  garantirEspaco(40);
  tabela({
    head: [[{ content: 'Fatores ergonômicos e psicossociais (exigências = duração x intensidade + eficácia, subitem 1.5.4.4.5.3)', colSpan: 4, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' } }],
      ['P', 'Duração da exigência', 'Intensidade', 'Medidas existentes']],
    body: PGR_PROBABILIDADE_ERGONOMICO.map((l) => [...l]),
    columnStyles: { 0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' } },
    styles: { fontSize: 6.4, cellPadding: 1.4, overflow: 'linebreak' }
  });
  paragrafo(
    'Quando a análise qualitativa não permitir decisão, realiza-se avaliação quantitativa (NR-09, ' +
    'item 6.4.2 e NHO) ou AET (NR-17, item 17.3.2).',
    6.6
  );

  // 2.5 Matriz
  garantirEspaco(50);
  secao('2.5 Matriz de risco e níveis');
  const matriz = matrizDoModelo();
  tabela({
    head: [['S \\ P', 'P1', 'P2', 'P3', 'P4', 'P5']],
    body: matriz.map((linha) => [
      { content: `S${linha.severidade}`, styles: { fontStyle: 'bold', fillColor: [241, 245, 249] } },
      ...linha.celulas.map((c) => ({
        content: `${c.score} ${c.rotulo}`,
        styles: { halign: 'center' as const }
      }))
    ]),
    styles: { fontSize: 7, cellPadding: 2, overflow: 'linebreak' }
  });
  paragrafo(
    'Faixas: ' + FAIXAS_DO_MODELO.map((f) => `${f.rotulo} ${f.de}–${f.ate}`).join('; ') + '.',
    7
  );

  // 2.6 Decisao
  garantirEspaco(50);
  secao('2.6 Classificação e tomada de decisão');
  tabela({
    head: [['Nível', 'Classificação', 'Decisão', 'Prazo máximo']],
    body: (['MUITO_ALTO', 'ALTO', 'MEDIO', 'BAIXO'] as const).map((n) => {
      const d = DECISAO_POR_NIVEL[n];
      return [d.rotulo, d.classificacao, d.decisao, d.prazo];
    }),
    columnStyles: { 0: { cellWidth: util * 0.13, fontStyle: 'bold' }, 3: { cellWidth: util * 0.2 } },
    styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
  });
  lista(PGR_REGRAS_DE_DECISAO);

  // ==================================================================
  // 6. CARACTERIZACAO
  // ==================================================================
  novaPagina();
  secao('3. CARACTERIZAÇÃO DO ESTABELECIMENTO, PROCESSOS E GRUPOS EXPOSTOS (alíneas "a", "b" e "e" do subitem 1.5.7.3.2)');

  if (multiplasUnidadesSemRecorte) {
    pendente(
      '3.1',
      `A caracterização abaixo é a de "${estabelecimento?.name || ''}", o primeiro estabelecimento ` +
      'cadastrado; os demais abrangidos estão listados na seção 1.3 e não têm caracterização neste documento.'
    );
  }

  const areas = [estabelecimento?.built_area_m2?.trim(), estabelecimento?.total_area_m2?.trim()];
  const areaTexto = areas[0] || areas[1]
    ? `${areas[0] || 'não informada'} m² construída / ${areas[1] || 'não informada'} m² total`
    : '';

  const campoDoEstabelecimento = (valor: any, oQueFalta: string) =>
    String(valor || '').trim() || pendente('3.1', oQueFalta);

  duasColunas('3.1 Estabelecimento', [
    ['Estabelecimento', estabelecimento
      ? `${estabelecimento.name}${estabelecimento.code ? ` (${estabelecimento.code})` : ''}${estabelecimento.establishment_type ? ` — ${TIPO_DE_ESTABELECIMENTO[estabelecimento.establishment_type] || estabelecimento.establishment_type}` : ''}`
      : pendente('3.1', 'Nenhum estabelecimento cadastrado em Hierarquia > Estabelecimentos: sem ele não há a que se referir a caracterização.')],
    // Area e utilidades so quando cadastradas: campo que a norma nao pede,
    // vazio em toda emissao, vira pendencia eterna e desvaloriza as reais.
    ...(areaTexto ? [['Área construída / área total', areaTexto] as [string, string]] : []),
    ['Edificações e pavimentos', campoDoEstabelecimento(
      estabelecimento?.buildings_description,
      'Descrição das edificações e pavimentos não cadastrada (Hierarquia > Estabelecimentos).')],
    ...(estabelecimento?.utilities_description?.trim()
      ? [['Utilidades', estabelecimento.utilities_description.trim()] as [string, string]] : []),
    ['Entorno e perigos externos', estabelecimento?.external_hazards?.trim() || (() => {
      // So este campo responde ao requisito 1.5.4.3.2 do checklist.
      requisitosComPendencia.add('1.5.4.3.2');
      return pendente('3.1', 'Entorno e perigos externos previsíveis não cadastrados (subitem 1.5.4.3.2, em Hierarquia > Estabelecimentos).');
    })()]
    // Recursos de emergencia: secao 3.4, uma vez so.
  ]);

  secao('3.2 Processos e ambientes de trabalho');
  tabela({
    head: [['Setor / ambiente', 'Descrição física', 'Processo e etapas']],
    body: (sectors || []).length > 0
      // O cadastro do setor JA TEM estes campos (Hierarquia > Setores >
      // Editar Setor): Tipo de Ambiente Físico, Descrição do Setor e
      // Processos, Características Construtivas. O gerador não os lia e
      // imprimia PENDENTE em cima de dado preenchido.
      ? (sectors || []).map((st: any) => {
          const fisica = [
            // environment_label: nome no cadastro da empresa, posto por quem chama.
            st?.environment_label || nomeDoAmbiente([], null, st?.environment_type),
            st?.building_features?.trim() || ''
          ].filter(Boolean).join(' — ');
          return [
            st?.name || 'Setor sem nome',
            fisica || pendente('3.2', `Características construtivas do setor "${st?.name || 's/ nome'}" não preenchidas (Hierarquia > Setores).`),
            st?.description?.trim()
              || pendente('3.2', `Descrição do setor e processos de "${st?.name || 's/ nome'}" não preenchida (Hierarquia > Setores).`)
          ];
        })
      : [[{
          content: pendente('3.2', 'Nenhum setor cadastrado: a caracterização dos processos e ambientes (alínea "a" do subitem 1.5.7.3.2) não pode ser emitida.'),
          colSpan: 3,
          styles: { textColor: [180, 83, 9], fontStyle: 'bold' }
        }]],
    styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
  });

  secao('3.3 Grupos de exposição similar (GES) e atividades');
  tabela({
    head: [['GES', 'Setor', 'Funções / cargos', 'Nº expostos', 'Jornada e turno', 'Atividades reais']],
    body: gheDoCliente.length > 0
      ? gheDoCliente.map((g: any) => {
          const doGhe = (employees || []).filter((e: any) => trabalhadorNoGrupo(e, g?.id));
          // Os cargos do cadastro do grupo e os de quem esta nele: com zero
          // trabalhadores o PGR ja diz a quais funcoes o grupo se refere.
          const cargos = [...new Set([
            ...(jobs || []).filter((j: any) => (g?.job_ids || []).includes(j?.id)).map((j: any) => j?.name),
            ...doGhe.map((e: any) => e?.job_title)
          ].filter(Boolean))];
          const setores = (sectors || []).filter((s: any) => (g?.sector_ids || []).includes(s?.id)).map((s: any) => s?.name).filter(Boolean);
          return [
            g?.code || 'sem código',
            setores.join(', ') || g?.sector_name || g?.name || '',
            cargos.length > 0 ? cargos.join(', ') : pendente('3.3', `Nenhum trabalhador vinculado ao GHE "${g?.name || g?.code || ''}".`),
            String(doGhe.length),
            // work_schedule_description ja existe no cadastro do GHE.
            g?.work_schedule_description?.trim()
              || pendente('3.3', `Jornada e turno do GHE "${g?.name || g?.code || ''}" não preenchidos (GHE & Inventário de Riscos).`),
            g?.environment_description?.trim()
              || pendente('3.3', `Atividades reais do GHE "${g?.name || g?.code || ''}" não descritas.`)
          ];
        })
      : [[{
          content: pendente('3.3', 'Nenhum GHE cadastrado: sem grupos de exposição não há inventário por GES.'),
          colSpan: 6,
          styles: { textColor: [180, 83, 9], fontStyle: 'bold' }
        }]],
    styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak' }
  });

  secao('3.4 Produtos químicos utilizados (registro)');

  if (quimicosDoCliente.length === 0) {
    const declarado = estabelecimento?.no_chemical_products_declared_at?.trim();
    if (declarado) {
      paragrafo(
        `A organização declarou em ${formatDate(declarado)} que nenhum produto químico é `
        + 'utilizado neste estabelecimento.',
        7
      );
    } else {
      paragrafo(
        pendente('3.4', 'Nenhum produto químico cadastrado e nenhuma declaração de que não se utiliza produto químico (Engenharia SST > 11. Produtos Químicos). Lista vazia não é declaração de inexistência.'),
        7
      );
    }
  } else {
    const CLASSIFICACAO: Record<string, string> = {
      PERIGOSO: 'Perigoso (GHS)',
      NAO_PERIGOSO: 'Não perigoso (GHS)'
    };
    const ROTULAGEM: Record<string, string> = {
      CONFORME_GHS: 'Conforme o GHS (26.4.2.2)',
      SIMPLIFICADA: 'Simplificada (26.4.2.3)',
      DISPENSADA_SANEANTE: 'Saneante Anvisa, dispensada (26.4.2.4)',
      IRREGULAR: 'IRREGULAR'
    };
    const FDS: Record<string, string> = {
      DISPONIVEL: 'Disponível',
      SOLICITADA: 'Solicitada ao fornecedor',
      NAO_OBTIDA: 'Não obtida'
    };
    const FALTA = 'PENDENTE';

    const linhas = quimicosDoCliente.map((q: any) => {
      const faltando: string[] = [];
      const perigoso = q?.ghs_classification === 'PERIGOSO';

      if (!q?.ghs_classification) {
        faltando.push('classificação quanto aos perigos segundo o GHS (subitem 26.4.1.1)');
      }
      if (perigoso && !q?.ghs_hazard_classes?.trim()) {
        faltando.push('classes e categorias de perigo do GHS');
      }
      if (!q?.components?.trim()) {
        faltando.push('componentes com nome e número CAS');
      }

      const classificacao = [
        CLASSIFICACAO[q?.ghs_classification] || FALTA,
        q?.ghs_hazard_classes?.trim(),
        q?.ghs_signal_word?.trim()
      ].filter(Boolean).join('\n');

      // Rotulagem: a dispensa do 26.4.2.4 e so dela, e exige o registro.
      let rotulagem = ROTULAGEM[q?.labeling_status] || FALTA;
      if (!q?.labeling_status) {
        faltando.push('conferência da rotulagem preventiva no local (subitem 26.4.2)');
      }
      if (q?.labeling_status === 'DISPENSADA_SANEANTE') {
        if (q?.anvisa_registration?.trim()) {
          rotulagem += `\nAnvisa: ${q.anvisa_registration.trim()}`;
        } else {
          faltando.push('número da notificação ou do registro do saneante na Anvisa, que é o que fundamenta a dispensa do subitem 26.4.2.4');
        }
      }
      if (q?.labeling_status === 'IRREGULAR') {
        faltando.push('regularização da rotulagem preventiva (subitem 26.4.2)');
      }

      // FDS: obrigatoria para o perigoso (26.4.3.1). Para o nao perigoso, o
      // subitem 26.4.3.3 a exige quando os usos previstos derem origem a
      // riscos - juizo que o avaliador faz, e por isso aqui e nota, nao
      // pendencia.
      const partesFds: string[] = [FDS[q?.sds_status] || FALTA];
      if (q?.sds_date?.trim()) partesFds.push(`Revisão: ${formatDate(q.sds_date)}`);
      if (q?.sds_location?.trim()) {
        partesFds.push(`Acesso: ${q.sds_location.trim()}`);
      } else if (q?.sds_status === 'DISPONIVEL') {
        faltando.push('onde o trabalhador acessa a ficha com dados de segurança (subitem 26.5.1)');
      }
      if (perigoso && q?.sds_status !== 'DISPONIVEL') {
        faltando.push('ficha com dados de segurança do produto classificado como perigoso (subitem 26.4.3.1)');
      }
      if (!perigoso && q?.sds_status !== 'DISPONIVEL') {
        partesFds.push('O subitem 26.4.3.3 exige a ficha também para produto não classificado como perigoso cujos usos previstos derem origem a riscos.');
      }

      if (!q?.training_date?.trim()) {
        faltando.push('treinamento sobre rotulagem, ficha com dados de segurança, perigos e emergência (subitem 26.5.2)');
      }

      if (faltando.length > 0) {
        pendente('3.4', `Produto ${q?.name || 'sem nome'}: falta ${faltando.join('; ')}.`);
      }

      return [
        [q?.name || 'Sem nome', q?.manufacturer?.trim()].filter(Boolean).join('\n'),
        [q?.use_description?.trim(), q?.location?.trim(), q?.quantity?.trim()]
          .filter(Boolean).join('\n') || '—',
        q?.components?.trim() || FALTA,
        classificacao,
        rotulagem,
        [
          partesFds.join('. '),
          q?.training_date?.trim() ? `Treinamento: ${formatDate(q.training_date)}` : `Treinamento: ${FALTA}`
        ].join('\n')
      ];
    });

    tabela({
      head: [['Produto', 'Uso, local e quantidade', 'Componentes e CAS', 'Classificação GHS', 'Rotulagem', 'FDS e treinamento']],
      body: linhas,
      columnStyles: {
        0: { cellWidth: util * 0.14, fontStyle: 'bold' },
        1: { cellWidth: util * 0.16 },
        2: { cellWidth: util * 0.17 },
        3: { cellWidth: util * 0.15 },
        4: { cellWidth: util * 0.15 }
      },
      styles: { fontSize: 5.9, cellPadding: 1.3, overflow: 'linebreak' }
    });

    // Consistencia com a secao 4: produto perigoso sem agente quimico no
    // inventario e contradicao entre duas secoes do mesmo documento. A saida
    // e uma so - inventariar o agente -, porque e so ela que o teste abaixo
    // reconhece. A mensagem oferecia tambem "registrar a ausencia de risco",
    // que no sistema e o codigo 09.01.001 do GHE inteiro e nao fecha isto.
    const perigosos = quimicosDoCliente.filter((q: any) => q?.ghs_classification === 'PERIGOSO');
    const temAgenteQuimico = riscosDoCliente.some(
      (r: any) => String(r?.risk_category || '').toUpperCase().startsWith('QU')
    );
    if (perigosos.length > 0 && !temAgenteQuimico) {
      paragrafo(
        pendente('3.4', `Produto classificado como perigoso pelo GHS (${perigosos.map((q: any) => q?.name || 'sem nome').join('; ')}) e nenhum agente químico no inventário da seção 4. Avalie a exposição de quem usa o produto e inventarie o agente químico no GHE dessa pessoa (Engenharia SST > 2. GHE & Inventário de Riscos), ainda que a avaliação resulte em risco baixo.`),
        6.8
      );
    }
  }

  secao('3.5 Máquinas e equipamentos com requisitos específicos (registro)');

  const maquinasDoCliente = (machinesEquipment || []).filter(
    (m: any) => m?.client_id === client.id && m?.status !== 'INACTIVE'
  );

  if (maquinasDoCliente.length === 0) {
    const declarado = estabelecimento?.no_specific_machines_declared_at?.trim();
    if (declarado) {
      paragrafo(
        `A organização declarou em ${formatDate(declarado)} que nenhuma máquina ou `
        + 'equipamento deste estabelecimento tem requisito específico de NR-12, NR-13 ou NR-11.',
        7
      );
    } else {
      paragrafo(
        pendente('3.5', 'Nenhuma máquina ou equipamento cadastrado e nenhuma declaração de que não há requisito específico de NR-12, NR-13 ou NR-11 (Engenharia SST > 10. Máquinas). Lista vazia não é declaração de inexistência.'),
        7
      );
    }
  } else {
    const NORMAS: Record<string, string> = {
      NR_12: 'NR-12',
      NR_13: 'NR-13',
      NR_11: 'NR-11'
    };
    const ESTADOS: Record<string, string> = {
      EM_OPERACAO: 'Em operação',
      PARADA: 'Parada',
      DESATIVADA: 'Desativada'
    };
    const FALTA = 'PENDENTE';

    const linhas = maquinasDoCliente.map((m: any) => {
      const faltando: string[] = [];
      const normas: string[] = Array.isArray(m?.applicable_norms) ? m.applicable_norms : [];
      if (normas.length === 0 && !m?.other_requirements?.trim()) {
        faltando.push('classificação das normas aplicáveis');
      }

      const rotuloNormas = [
        ...normas.map((n: string) => NORMAS[n]).filter(Boolean),
        m?.other_requirements?.trim()
      ].filter(Boolean).join('; ') || FALTA;

      // NR-12: apreciacao de riscos (12.1.9), sistemas de seguranca e o
      // registro das manutencoes (12.11.2).
      let nr12: string;
      if (normas.includes('NR_12')) {
        const apreciacao = m?.risk_appraisal_date?.trim();
        if (!apreciacao) faltando.push('apreciação de riscos da máquina (subitem 12.1.9)');
        if (!m?.safety_systems?.trim()) faltando.push('sistemas de segurança e proteções existentes');
        if (!m?.maintenance_record?.trim()) faltando.push('onde fica o registro das manutenções (subitem 12.11.2)');
        nr12 = [
          `Apreciação de riscos: ${apreciacao ? formatDate(apreciacao) : FALTA}`
          + (m?.risk_appraisal_author?.trim() ? `, ${m.risk_appraisal_author.trim()}` : ''),
          `Segurança: ${m?.safety_systems?.trim() || FALTA}`,
          `Registro de manutenções: ${m?.maintenance_record?.trim() || FALTA}`
        ].join('\n');
      } else {
        nr12 = '—';
      }

      // NR-13 e NR-11.
      const outras: string[] = [];
      if (normas.includes('NR_13')) {
        const categoria = m?.nr13_category?.trim();
        const ultima = m?.nr13_last_inspection_date?.trim();
        const proxima = m?.nr13_next_inspection_date?.trim();
        const ph = m?.nr13_professional?.trim();
        if (!categoria) faltando.push('categoria ou classe definida pelo Profissional Habilitado');
        if (!proxima) faltando.push('data da próxima inspeção de segurança, conforme o relatório do PH');
        if (!ph) faltando.push('nome e registro do Profissional Habilitado da NR-13');
        if (proxima && proxima < emissao) {
          faltando.push(`inspeção de segurança vencida em ${formatDate(proxima)}`);
        }
        outras.push(
          `NR-13 — ${categoria || FALTA}. `
          + `Última inspeção: ${ultima ? formatDate(ultima) : FALTA}. `
          + `Próxima: ${proxima ? formatDate(proxima) : FALTA}. `
          + `PH: ${ph || FALTA}`
        );
      }
      if (normas.includes('NR_11')) {
        if (!m?.nr11_operators?.trim()) faltando.push('operadores habilitados e autorizados (NR-11)');
        if (!m?.nr11_load_capacity?.trim()) faltando.push('capacidade de carga e sua sinalização (NR-11)');
        outras.push(
          `NR-11 — Carga: ${m?.nr11_load_capacity?.trim() || FALTA}. `
          + `Operadores: ${m?.nr11_operators?.trim() || FALTA}`
        );
      }

      if (faltando.length > 0) {
        pendente('3.5', `Máquina ${m?.name || 'sem nome'}${m?.tag?.trim() ? ` (${m.tag.trim()})` : ''}: falta ${faltando.join('; ')}.`);
      }

      return [
        [
          m?.name || 'Sem nome',
          m?.tag?.trim(),
          [m?.location?.trim(), ESTADOS[m?.operational_state]].filter(Boolean).join(' — ')
        ].filter(Boolean).join('\n'),
        [m?.manufacturer?.trim(), m?.manufacture_year?.trim()].filter(Boolean).join('\n') || '—',
        rotuloNormas,
        nr12,
        outras.join('\n') || '—'
      ];
    });

    tabela({
      head: [['Máquina / equipamento', 'Fabricante e ano', 'Normas', 'NR-12', 'NR-13 e NR-11']],
      body: linhas,
      columnStyles: {
        0: { cellWidth: util * 0.19, fontStyle: 'bold' },
        1: { cellWidth: util * 0.12 },
        2: { cellWidth: util * 0.10 },
        3: { cellWidth: util * 0.29 }
      },
      styles: { fontSize: 6.0, cellPadding: 1.4, overflow: 'linebreak' }
    });

    // Os prazos da NR-13 sao os dos relatorios do Profissional Habilitado,
    // registrados na tabela; este PGR nao os recalcula.
  }

  // ==================================================================
  // 7. INVENTARIO DE RISCOS
  // ==================================================================
  novaPagina();
  secao('4. INVENTÁRIO DE RISCOS OCUPACIONAIS (subitem 1.5.7.3.2)');

  // 4.1 Prancha de exposicao -- a pagina que se le antes de ler os numeros.
  // Fica antes dos registros de proposito: quem recebe o PGR ve primeiro
  // onde a empresa esta em relacao aos limites, e so depois o detalhe.
  secao('4.1 Perfil de exposição');
  // A prancha desenha direto no documento, fora do autoTable, entao reserva
  // o espaco antes e devolve o cursor depois -- senao a proxima tabela
  // comecaria por cima do desenho.
  garantirEspaco(92);
  const prancha = desenharPranchaExposicao(doc, riscosDoCliente as any[], {
    topo: curY + 4,
    margem: margin,
    largura: util,
  });
  curY += prancha.altura + 8;
  (doc as any).lastAutoTable = { finalY: curY - 4 };

  secao('4.2 Registros do inventário');
  if (riscosDoCliente.length === 0) {
    paragrafo(
      pendente('4.2', 'Inventário vazio: nenhum agente de risco cadastrado. Sem inventário este documento não atende ao subitem 1.5.7.1 e não deve ser entregue como PGR concluído.'),
      8
    );
  } else {
    // Rastreabilidade (MODELOS-1): data da avaliacao, avaliador, justificativa
    // S e P, setor, atividade e medida administrativa saem dos campos do
    // risco (GHE & Inventario de Riscos (130): evaluation_date, evaluated_by,
    // severity_justification, probability_justification,
    // administrative_measures e administrative_measures_na_reason). O que
    // falta vira UMA pendencia nomeada por lacuna, com os registros
    // atingidos — nao se inventa data de campo nem avaliador a partir da
    // data de emissao do PDF. created_at/updated_at sao datas do CADASTRO e
    // sao rotuladas como tais. Risco vindo de AEP herda data e avaliador da
    // AEP de origem, que sao reais. Justificativa exige as duas (S e P);
    // medida administrativa fecha com a medida ou com a fundamentacao de
    // nao se aplicar nenhuma (lib/pgrModelo.ts).
    const semDataOuAvaliador: string[] = [];
    const semJustificativa: string[] = [];
    const semMedidaAdministrativa: string[] = [];
    const semSetorOuAtividade: string[] = [];
    const semMedidaImplementada: string[] = [];

    riscosDoCliente.forEach((r: any, indice: number) => {
      const ghe = gheDoCliente.find((g: any) => g?.id === r?.ghe_id);
      const codigoDoRisco = `R-${ghe?.code || 'SEM-GHE'}-${String(indice + 1).padStart(2, '0')}`;
      const classificado = classificarRisco(r?.severity, r?.probability);
      const nivel = classificado
        ? `${classificado.score} — ${classificado.rotulo} — ${classificado.classificacao}`
        : pendente('4.2', `Risco "${r?.agent_name || 's/ nome'}" sem severidade e probabilidade avaliadas: não há como classificá-lo (alínea "i").`);

      const setorDoRisco = (sectors || []).find((st: any) => st?.id === r?.sector_id)?.name
        || (sectors || []).filter((st: any) => (ghe?.sector_ids || []).includes(st?.id))
          .map((st: any) => st?.name).filter(Boolean).join(', ')
        || ghe?.sector_name || '';
      const atividadeDoRisco = ghe?.environment_description?.trim()
        || (jobs || []).find((j: any) => j?.id === r?.job_id)?.name || '';
      if (!setorDoRisco || !atividadeDoRisco) semSetorOuAtividade.push(codigoDoRisco);

      const medidaAdministrativa = String(
        r?.administrative_measures || r?.administrative_measure || r?.control_measures || ''
      ).trim();
      const fundamentacaoSemMedidaAdministrativa = textoDoCampoGestao(
        r?.administrative_measures_na_reason
      );
      if (!medidaAdministrativaCompleta(r)) semMedidaAdministrativa.push(codigoDoRisco);

      const medidas = [
        r?.epc_implemented ? `Proteção coletiva: ${r?.epc_description?.trim() || 'descrição não informada'}` : '',
        r?.epc_implemented && !r?.epc_effective ? '(eficácia ainda não verificada — subitem 1.5.5.3)' : '',
        medidaAdministrativa ? `Administrativa / organização do trabalho: ${medidaAdministrativa}` : '',
        fundamentacaoSemMedidaAdministrativa
          ? `Administrativa / organização do trabalho: não aplicável — fundamentação: ${fundamentacaoSemMedidaAdministrativa}`
          : '',
        r?.epi_required
          ? `EPI: ${(r?.epis || []).map((e: any) => `${e?.epi_name || 's/ nome'}${e?.ca_number ? ` (CA ${e.ca_number})` : ''}`).join('; ') || 'exigido, sem EPI cadastrado'}`
          : ''
      ].filter(Boolean).join('\n');
      if (!medidas) semMedidaImplementada.push(codigoDoRisco);

      const avaliacao = [
        r?.evaluation_type ? `Tipo: ${r.evaluation_type}` : '',
        // "0 dB(A)" nao e medicao: era o valor que o catalogo gravava quando
        // o agente nao tinha valor sugerido. Num risco ergonomico entao,
        // decibel nao significa nada.
        temMedicao(r) ? `Resultado: ${r.measured_value} ${r?.measurement_unit || ''}`.trim() : '',
        r?.measurement_methodology ? `Método: ${r.measurement_methodology}` : '',
        r?.action_level ? `NA: ${r.action_level}` : '',
        r?.tolerance_limit ? `LEO: ${r.tolerance_limit}` : ''
      ].filter(Boolean).join('\n');

      const aepDeOrigem = r?.origin_aep_id
        ? aepsDoCliente.find((a: any) => a?.id === r.origin_aep_id) : null;
      const dataDaAvaliacao = String(r?.evaluation_date || r?.assessment_date
        || aepDeOrigem?.assessment_date || '').trim();
      const avaliador = String(r?.evaluated_by || r?.assessor
        || aepDeOrigem?.assessor || '').trim();
      if (!dataDaAvaliacao || !avaliador) semDataOuAvaliador.push(codigoDoRisco);
      const registroNoCadastro = [
        r?.created_at ? `criado em ${formatDate(String(r.created_at).slice(0, 10))}` : '',
        r?.updated_at ? `atualizado em ${formatDate(String(r.updated_at).slice(0, 10))}` : ''
      ].filter(Boolean).join(', ');
      const rastreabilidade = [
        dataDaAvaliacao
          ? `Data da avaliação: ${formatDate(dataDaAvaliacao.slice(0, 10))}${aepDeOrigem && !r?.evaluation_date && !r?.assessment_date ? ' (AEP de origem)' : ''}`
          : 'Data da avaliação: não registrada',
        avaliador
          ? `Avaliador: ${avaliador}${aepDeOrigem && !r?.evaluated_by && !r?.assessor ? ' (AEP de origem)' : ''}`
          : 'Avaliador: não registrado',
        registroNoCadastro ? `Registro no cadastro: ${registroNoCadastro} (data do cadastro, não da avaliação de campo)` : ''
      ].filter(Boolean).join('\n');

      const justificativaSeveridade = textoDoCampoGestao(r?.severity_justification);
      const justificativaProbabilidade = textoDoCampoGestao(r?.probability_justification);
      const justificativa = [
        justificativaSeveridade ? `S: ${justificativaSeveridade}` : '',
        justificativaProbabilidade ? `P: ${justificativaProbabilidade}` : ''
      ].filter(Boolean).join('\n');
      // Exige as duas: uma so deixa o outro eixo sem o porque da graduacao.
      if (!justificativaDoRiscoCompleta(r)) semJustificativa.push(codigoDoRisco);
      const justificativaImpressa = justificativaDoRiscoCompleta(r)
        ? `\nJustificativa: ${justificativa}`
        : justificativa
          ? `\nJustificativa incompleta: ${justificativa}\nFalta a justificativa de ${justificativaSeveridade ? 'probabilidade (P)' : 'severidade (S)'}`
          : '\nJustificativa individual: não registrada';

      garantirEspaco(64);
      tabela({
        head: [[{
          content: `${codigoDoRisco} · ${r?.agent_name || 'Perigo não identificado'}`,
          colSpan: 2,
          styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 }
        }]],
        body: [
          ['Setor / ambiente', setorDoRisco || 'não registrado'],
          ['GES e atividade', [
            `${ghe?.name || 'GHE não vinculado'}${ghe?.code ? ` (${ghe.code})` : ''}`,
            atividadeDoRisco ? `Atividade: ${atividadeDoRisco}` : 'Atividade: não registrada'
          ].join('\n')],
          ['Situação operacional',
            descreverSituacao(r?.operational_situation, r?.operational_situation_note)
              || pendente('4.2', `Situação operacional (R, NR ou E) do risco "${r?.agent_name || ''}" não registrada — edite o risco em GHE & Inventário de Riscos (alínea "b").`)],
          ['Tipo de perigo', r?.risk_category || 'não informado'],
          ['Fonte ou circunstância', r?.generating_source?.trim() || 'não informada'],
          ['Possíveis lesões ou agravos', r?.health_effects?.trim()
            || pendente('4.2', `Possíveis lesões ou agravos do risco "${r?.agent_name || ''}" não descritos (alínea "d").`)],
          ['Nº de expostos', String(expostosDoGhe(r?.ghe_id))],
          ['Medidas implementadas (alínea "f")', medidas || 'Nenhuma medida de controle registrada'],
          // Sem pendencia, o PGR saia sem minuta faltando requisito do
          // subitem 1.5.7.3.2 (auditoria 28/12/2026).
          ['Caracterização da exposição', r?.propagation_path?.trim()
            || pendente('4.2', `Caracterização da exposição do risco "${r?.agent_name || ''}" não registrada (alínea "g").`)],
          ['Avaliação / monitoramento', avaliacao
            || pendente('4.2', `Avaliação do risco "${r?.agent_name || ''}" não registrada: metodologia, resultado e nível de ação quando aplicável (alínea "h").`)],
          ['Severidade (S) e probabilidade (P)',
            classificado
              ? `S${classificado.severidade} x P${classificado.probabilidade} (critérios na seção 2)`
                + justificativaImpressa
              : 'não avaliadas'],
          ['Nível e classificação', nivel],
          ['Data e avaliador', rastreabilidade],
          ['Ação no plano (seção 5)', acaoNoPlanoDoRisco(r)]
        ].map(([a, b]) => [
          { content: a, styles: { fontStyle: 'bold' as const, cellWidth: util * 0.28 } },
          { content: b }
        ]),
        styles: { fontSize: 6.4, cellPadding: 1.4, overflow: 'linebreak' }
      });
    });

    if (semDataOuAvaliador.length > 0) {
      pendente('4.2',
        `${semDataOuAvaliador.length} de ${riscosDoCliente.length} registro(s) do inventário sem data da avaliação e/ou avaliador (${semDataOuAvaliador.join(', ')}): preencha a data da avaliação de campo e quem avaliou em ${ONDE_PREENCHER_RISCO}. A data de emissão deste PDF não é a data da avaliação.`);
    }
    if (semJustificativa.length > 0) {
      pendente('4.2',
        `${semJustificativa.length} de ${riscosDoCliente.length} registro(s) do inventário sem justificativa individual completa de severidade e probabilidade (${semJustificativa.join(', ')}): a justificativa exige as duas, S e P, e não só uma delas. Preencha em ${ONDE_PREENCHER_RISCO}.`);
    }
    if (semMedidaAdministrativa.length > 0) {
      pendente('4.2',
        `${semMedidaAdministrativa.length} de ${riscosDoCliente.length} registro(s) do inventário sem medida administrativa ou de organização do trabalho e sem fundamentação de não aplicação (${semMedidaAdministrativa.join(', ')}): a alínea "f" do subitem 1.5.7.3.2 pede as medidas implementadas por nível da hierarquia. Registre a medida, ou a fundamentação de não se aplicar nenhuma, em ${ONDE_PREENCHER_RISCO}.`);
    }
    if (semSetorOuAtividade.length > 0) {
      pendente('4.2',
        `${semSetorOuAtividade.length} registro(s) do inventário sem setor e/ou atividade registrados (${semSetorOuAtividade.join(', ')}): complete o setor do risco ou do GHE e a descrição das atividades reais do GHE.`);
    }
    if (semMedidaImplementada.length > 0) {
      pendente('4.2',
        `${semMedidaImplementada.length} registro(s) do inventário sem nenhuma medida de controle registrada (${semMedidaImplementada.join(', ')}): se a medida existe, cadastre-a; se não existe, a ação do plano (seção 5) é o registro da decisão.`);
    }
  }

  secao('4.3 Registro de avaliações ambientais');
  const comMedicao = riscosDoCliente.filter(temMedicao);
  tabela({
    head: [['Agente', 'GES', 'Método', 'Resultado', 'NA / LEO', 'Data e avaliador', 'Conclusão']],
    body: comMedicao.length > 0
      ? comMedicao.map((r: any) => {
          const ghe = gheDoCliente.find((g: any) => g?.id === r?.ghe_id);
          const dataMedicao = String(r?.evaluation_date || r?.assessment_date || '').trim();
          const quemMediu = String(r?.evaluated_by || r?.assessor || '').trim();
          return [
            r?.agent_name || '',
            ghe?.code || '',
            r?.measurement_methodology?.trim() || 'não informado',
            `${r.measured_value} ${r?.measurement_unit || ''}`.trim(),
            [r?.action_level, r?.tolerance_limit].filter(Boolean).join(' / ') || 'não informados',
            [dataMedicao ? formatDate(dataMedicao.slice(0, 10)) : 'não registrada',
              quemMediu || 'não registrado'].join('\n'),
            r?.ltcat_technical_conclusion?.trim() || 'não informada'
          ];
        })
      : [[{
          content: 'Nenhuma avaliação quantitativa registrada no inventário deste cliente.',
          colSpan: 7
        }]],
    styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak' }
  });

  secao('4.4 Resultados da avaliação ergonômica preliminar (item 17.3.5 da NR-17)');

  if (aepsDoCliente.length === 0) {
    // Nao cabe declaracao de inexistencia: o item 17.3.1 obriga a AEP das
    // situacoes que demandam adaptacao, e a NR-17 se aplica a TODAS as
    // situacoes de trabalho (item 17.2.1).
    paragrafo(
      pendente('4.4', 'Nenhuma avaliação ergonômica preliminar registrada (Engenharia SST > 13. Avaliação Ergonômica). O subitem 17.3.1.2.1 exige o registro da AEP, e o item 17.2.1 aplica a NR-17 a todas as situações de trabalho.'),
      7
    );
  } else {
    const nomeDoCargoAep = (id: string) =>
      (jobs || []).find((j: any) => j?.id === id)?.name || '';
    const nomeDoGheAep = (id: string) => {
      const g = gheDoCliente.find((x: any) => x?.id === id);
      return g?.code || g?.name || '';
    };

    const linhas = aepsDoCliente.map((a: any) => {
      const alcance = [
        ...(Array.isArray(a?.ghe_ids) ? a.ghe_ids.map(nomeDoGheAep) : []),
        ...(Array.isArray(a?.job_ids) ? a.job_ids.map(nomeDoCargoAep) : [])
      ].filter(Boolean).join('; ');

      // A regra do que falta esta em lib/nr17.ts, unica para a aba de
      // cadastro, para esta secao e para o documento da AEP.
      const faltando = faltasDaAEP(a, { dispensaDeAET: dispensaDeAET, alcance })
        .map((f) => f.longo);
      if (faltando.length > 0) {
        pendente('4.4', `AEP ${a?.situation_name || 'sem nome'}: falta ${faltando.join('; ')}.`);
      }

      const aspectos = a?.aspects || {};
      const medidas: string[] = Array.isArray(a?.prevention_measures) ? a.prevention_measures : [];
      const inadequados = NR17_ASPECTOS.filter(
        (asp) => aspectos?.[asp.chave]?.conclusao === 'INADEQUADO'
      );
      const gatilhos: string[] = Array.isArray(a?.aet_triggers) ? a.aet_triggers : [];
      const gatilhosQueObrigam = gatilhosQueObrigamAET(gatilhos, dispensaDeAET);

      const psico = resumoPsicossocial(a);
      const conclusoes = [
        ...NR17_ASPECTOS.map((asp) => {
          const c = aspectos?.[asp.chave]?.conclusao;
          const obs = aspectos?.[asp.chave]?.observacao?.trim();
          return `${asp.rotulo}: ${c ? CONCLUSAO_POR_EXTENSO[c as keyof typeof CONCLUSAO_POR_EXTENSO] : 'PENDENTE'}`
            + (obs ? ` — ${obs}` : '');
        }),
        // Fatores psicossociais (subitem 1.5.3.2.1 da NR-01), avaliados na AEP.
        !avaliacaoIniciada(a)
          ? 'Fatores psicossociais: PENDENTE'
          : `Fatores psicossociais: ${psico.avaliados}/${psico.total} avaliados`
            + (psico.presentes.length > 0 ? `; presentes: ${psico.presentes.join(', ')}` : '; nenhum presente')
      ].join('\n');

      // Fator presente tem de estar no inventario (item 17.3.5), e o risco que
      // nasceu de um fator que deixou de ser presente tem de ser reavaliado.
      faltasDeInventarioPsicossocial(a, riscosDoCliente, nomeDoGheAep).forEach((f) => {
        pendente('4.4', `AEP ${a?.situation_name || 'sem nome'}: ${f.longo}.`);
      });

      const prevencao = [
        medidas.length > 0
          ? medidas.map((m) => {
            const alt = NR17_ALTERNATIVAS_DE_PREVENCAO.find((x) => x.alinea === m);
            return `${m}) ${alt ? alt.texto : ''}`;
          }).join('\n')
          : (inadequados.length > 0 ? 'PENDENTE' : 'Sem aspecto inadequado a tratar'),
        a?.prevention_description?.trim()
      ].filter(Boolean).join('\n');

      const aet = gatilhos.length === 0
        ? 'Nenhum gatilho do item 17.3.2 observado'
        : [
          `Gatilhos: ${gatilhos.map((g) => `"${g}"`).join(', ')}`,
          a?.aet_report_date?.trim()
            ? `AET de ${formatDate(a.aet_report_date)}`
              + (a?.aet_report_reference?.trim() ? ` (${a.aet_report_reference.trim()})` : '')
            : (gatilhosQueObrigam.length > 0 ? 'AET PENDENTE' : 'AET não exigível pela dispensa do item 17.3.4')
        ].join('\n');

      return [
        [
          a?.situation_name || 'Sem nome',
          alcance,
          a?.worker_count ? `${a.worker_count} trabalhador(es)` : ''
        ].filter(Boolean).join('\n'),
        [
          a?.approach ? ABORDAGEM_POR_EXTENSO[a.approach as keyof typeof ABORDAGEM_POR_EXTENSO] : 'PENDENTE',
          a?.methods?.trim(),
          a?.assessment_date?.trim() ? formatDate(a.assessment_date) : '',
          a?.assessor?.trim()
        ].filter(Boolean).join('\n'),
        conclusoes,
        prevencao,
        [
          a?.workers_heard === 'SIM'
            ? `Empregados ouvidos${a?.workers_heard_note?.trim() ? `: ${a.workers_heard_note.trim()}` : ''}`
            : a?.workers_heard === 'NAO' ? 'Empregados NÃO ouvidos' : 'PENDENTE',
          aet
        ].join('\n')
      ];
    });

    tabela({
      head: [['Situação de trabalho', 'Abordagem e autoria', 'Conclusões por aspecto', 'Prevenção (17.4.3.1)', 'Oitiva e AET']],
      body: linhas,
      columnStyles: {
        0: { cellWidth: util * 0.15, fontStyle: 'bold' },
        1: { cellWidth: util * 0.17 },
        3: { cellWidth: util * 0.20 },
        4: { cellWidth: util * 0.17 }
      },
      styles: { fontSize: 5.8, cellPadding: 1.3, overflow: 'linebreak' }
    });

    // Coerencia com o inventario: risco ergonomico sem AEP, e AEP sem risco
    // ergonomico inventariado - o item 17.3.5 liga as duas coisas.
    const temRiscoErgonomico = riscosDoCliente.some(
      (r: any) => String(r?.risk_category || '').toUpperCase().startsWith('ERGON')
    );
    if (!temRiscoErgonomico) {
      pendente('4.4', 'Há avaliação ergonômica preliminar registrada e nenhum agente ergonômico no inventário da seção 4.2. O item 17.3.5 manda os resultados da AEP integrarem o inventário de riscos do PGR: inventarie o perigo, ou registre a ausência de risco com a justificativa.');
    }

    // GHE sem AEP nenhuma: a NR-17 alcanca todas as situacoes de trabalho.
    const idsComAep = new Set(
      aepsDoCliente.flatMap((a: any) => Array.isArray(a?.ghe_ids) ? a.ghe_ids : [])
    );
    const ghesSemAep = gheDoCliente.filter((g: any) => !idsComAep.has(g?.id));
    if (ghesSemAep.length > 0) {
      pendente('4.4', `${ghesSemAep.length} GHE sem avaliação ergonômica preliminar: ${ghesSemAep.map((g: any) => g?.code || g?.name).join(', ')}. O item 17.2.1 aplica a NR-17 a todas as situações de trabalho.`);
    }
  }

  // Fora do if/else: e justamente quando a AEP de origem foi desativada - e
  // o cliente fica sem AEP ativa - que o risco perde a origem.
  riscosPsicossociaisSemAEP(riscosDoCliente, aepsDoCliente).forEach((r: any) => {
    pendente('4.4', `O inventário mantém "${r?.agent_name}", e a AEP de origem não está mais ativa: reavalie o risco (subitem 1.5.4.4.6 da NR-01).`);
  });

  // ==================================================================
  // 8. PLANO DE ACAO
  // ==================================================================
  // O plano e o registro (acoesDoPlanoDoCliente, apurado no inicio). Era
  // calculado aqui, com o responsavel tecnico como responsavel e "Nao
  // iniciada" em toda linha: um cronograma que ninguem tinha assumido. O
  // quadro agora so afirma o que esta no registro; o que falta e pendencia.
  novaPagina();
  secao('5. PLANO DE AÇÃO (subitens 1.5.5.2.1 e 1.5.5.2.2)');
  paragrafo(
    'Compõe o plano somente a ação aceita, com responsável, prazo, forma de acompanhamento e '
    + 'aferição definidos por quem a aceitou e registrados. Sugestão não aceita aparece no quadro '
    + 'marcada como sugestão, sem responsável nem prazo, e como pendência na seção 7.2 — sugestão '
    + 'não é plano. Prioridade pela classificação do risco e, no mesmo nível, pelo número de '
    + 'trabalhadores possivelmente atingidos (subitem 1.5.5.2.1.1; seção 2.6).'
  );

  secao('5.1 Quadro do plano de ação');

  const AMBAR = { textColor: [180, 83, 9] as [number, number, number], fontStyle: 'bold' as const };
  const pendenteNaCelula = (content: string) => ({ content, styles: AMBAR });

  /** Prazo da faixa da classificacao, ja com a regra do numero de expostos (2.6). */
  const prazoDaFaixaNoQuadro = (a: AcaoDoPlano) => {
    if (!a.prazoDaFaixa) return 'Prazo da faixa: depende da classificação';
    const elevado = a.prazoDaFaixa.elevado
      ? ` (faixa ${DECISAO_POR_NIVEL[a.prazoDaFaixa.nivel].rotulo}, elevada pelo nº de expostos — seção 2.6)`
      : '';
    return `Prazo da faixa: ${a.prazoDaFaixa.rotulo}${elevado}`;
  };

  const linhaDoQuadro = (a: AcaoDoPlano) => {
    const risco = [
      a.risco?.agent_name || 'Perigo não identificado',
      a.classificado ? `${a.classificado.rotulo} (${a.classificado.score})` : 'não classificado',
      prazoDaFaixaNoQuadro(a)
    ].join('\n');
    const marca = a.aceita
      ? ''
      : a.registro ? 'Sugestão não aceita: ' : 'Ação não definida — sugestão do sistema: ';
    const medida = `${marca}${a.medida}\n${a.hierarquia} · ${a.tipo}`;

    if (!a.aceita) {
      // Sugestao nao tem dono nem data: nem o prazo gravado na sugestao (o
      // da faixa, contado do dia em que foi sugerida) e de alguem.
      return [
        a.numero, risco, String(a.expostos), medida,
        pendenteNaCelula('PENDENTE — a definir no aceite'),
        pendenteNaCelula('PENDENTE — a definir no aceite'),
        pendenteNaCelula(a.status)
      ];
    }

    const prazo = dataBR(a.prazo);
    const responsavelEPrazo = `${a.responsavel || 'PENDENTE — responsável'}\n${prazo || 'PENDENTE — prazo'}`;
    const acompanhamento = `${a.acompanhamento || 'PENDENTE — acompanhamento'}\nAferição: ${a.afericao || 'PENDENTE'}`;
    const status = a.faltas.length > 0 ? `${a.status}\nCom pendência (seção 7.2)` : a.status;
    return [
      a.numero, risco, String(a.expostos), medida,
      a.responsavel && prazo ? responsavelEPrazo : pendenteNaCelula(responsavelEPrazo),
      a.acompanhamento && a.afericao ? acompanhamento : pendenteNaCelula(acompanhamento),
      a.atrasada || a.faltas.length > 0 ? pendenteNaCelula(status) : status
    ];
  };

  tabela({
    head: [['Nº', 'Risco · nível · prazo da faixa', 'Exp.', 'Medida · hierarquia · tipo', 'Responsável · prazo', 'Acompanhamento · aferição', 'Status']],
    body: acoesDoPlanoDoCliente.length > 0
      ? acoesDoPlanoDoCliente.map(linhaDoQuadro)
      : [[{
          content: pendente('5.1', 'Plano de ação vazio: sem inventário não há plano, e sem os dois não há PGR (subitem 1.5.7.1).'),
          colSpan: 7,
          styles: AMBAR
        }]],
    columnStyles: {
      0: { cellWidth: 19 },
      1: { cellWidth: util * 0.17 },
      2: { cellWidth: 8, halign: 'center' },
      4: { cellWidth: util * 0.14 },
      6: { cellWidth: util * 0.11 }
    },
    styles: { fontSize: 5.8, cellPadding: 1.2, overflow: 'linebreak' }
  });

  // Pendencias do plano. Risco sem acao aceita vira UMA pendencia com os
  // numeros: um inventario de cem riscos nao pode virar cem linhas iguais na
  // 7.2. Acao aceita incompleta tem pendencia propria, com o que falta.
  const semAceite = acoesDoPlanoDoCliente.filter((a) => !a.aceita);
  const riscosSemAceite = new Set(semAceite.map((a) => a.id)).size;
  if (semAceite.length > 0) {
    const semAcao = semAceite.filter((a) => !a.registro).map((a) => a.numero);
    const sugeridas = semAceite.filter((a) => a.registro).map((a) => a.numero);
    pendente(
      '5.1',
      `${riscosSemAceite} risco(s) do inventário sem ação aceita no plano` +
      (semAcao.length > 0 ? `. Sem ação cadastrada: ${semAcao.join(', ')}` : '') +
      (sugeridas.length > 0 ? `. Sugestão não aceita: ${sugeridas.join(', ')}` : '') +
      '. Cada risco precisa de medida aceita, com responsável, prazo, forma de acompanhamento e ' +
      'de aferição de resultados (subitens 1.5.5.2.1 e 1.5.5.2.2).'
    );
  }
  // A falta so de registro da implementacao vai a 5.2, onde a acao aparece.
  // O grupo vem de faltasDetalhadasDaAcao (lib/planoDeAcao.ts).
  acoesDoPlanoDoCliente
    .filter((a) => a.aceita && a.faltas.length > 0)
    .forEach((a) => {
      pendente(
        a.faltasDetalhadas.every((f) => f.grupo === 'REGISTRO') ? '5.2' : '5.1',
        `Ação ${a.numero}: ${a.faltas.join('; ')}.`
      );
      if (a.faltasDetalhadas.some((f) => f.grupo === 'HIERARQUIA')) {
        requisitosComPendencia.add('1.4.1 "g" e 1.5.5.1.2');
      }
    });

  const aceitas = acoesDoPlanoDoCliente.filter((a) => a.aceita);
  const comStatus = (...status: string[]) =>
    aceitas.filter((a) => status.includes(String(a.registro?.status))).length;
  if (acoesDoPlanoDoCliente.length > 0) {
    paragrafo(
      `Situação do plano na emissão (${formatDate(emissao)}): ${aceitas.length} ação(ões) aceita(s) — ` +
      `${comStatus('NAO_INICIADA')} não iniciada(s), ${comStatus('EM_ANDAMENTO')} em andamento e ` +
      `${comStatus('CONCLUIDA', 'EFICACIA_VERIFICADA')} concluída(s), das quais ` +
      `${comStatus('EFICACIA_VERIFICADA')} com eficácia verificada; ` +
      `${aceitas.filter((a) => a.atrasada).length} atrasada(s); ` +
      `${aceitas.filter((a) => a.faltas.length > 0).length} com o registro incompleto. ` +
      `${riscosSemAceite} de ${riscosDoCliente.length} risco(s) do inventário sem ação aceita.`,
      6.8
    );
  }
  paragrafo(PGR_STATUS_DO_PLANO, 6.4);

  // 5.2: o registro que o subitem 1.5.5.3.1 exige, tirado da propria acao.
  secao('5.2 Registro da implementação e da eficácia (subitens 1.5.5.3.1 e 1.5.5.3.2)');

  const concluidas = aceitas.filter(
    (a) => a.registro?.status === 'CONCLUIDA' || a.registro?.status === 'EFICACIA_VERIFICADA'
  );
  if (concluidas.length === 0) {
    paragrafo('Nenhuma ação do plano concluída até a emissão.', 7);
  } else {
    tabela({
      head: [['Nº', 'Medida', 'Conclusão · evidência (1.5.5.3.1)', 'Trabalhadores informados (1.5.5.1.3)', 'Aferição da eficácia (1.5.5.3.2)']],
      body: concluidas.map((a) => {
        const r = a.registro as PgrActionPlanItem;
        const dataDeConclusao = dataBR(r.completed_at);
        const evidencia = String(r.evidence || '').trim();
        const informados = dataBR(r.workers_informed_at);
        const conclusao = `${dataDeConclusao || 'PENDENTE — data'}\n${evidencia || 'PENDENTE — evidência'}`;
        let afericao: string | { content: string; styles: typeof AMBAR };
        if (r.status === 'EFICACIA_VERIFICADA') {
          const dataDaAfericao = dataBR(r.effectiveness_checked_at);
          const resultado = String(r.effectiveness_result || '').trim();
          const txt = `${dataDaAfericao || 'PENDENTE — data'}: ${resultado || 'PENDENTE — resultado'}`;
          afericao = dataDaAfericao && resultado ? txt : pendenteNaCelula(txt);
        } else {
          afericao = 'Não aferida até a emissão. O risco é reavaliado após a implementação, para ' +
            'avaliação de riscos residuais (alínea "a" do subitem 1.5.4.4.6).';
        }
        return [
          a.numero,
          a.medida,
          dataDeConclusao && evidencia ? conclusao : pendenteNaCelula(conclusao),
          informados || pendenteNaCelula('PENDENTE'),
          afericao
        ];
      }),
      columnStyles: {
        0: { cellWidth: 19 },
        2: { cellWidth: util * 0.24 },
        3: { cellWidth: util * 0.13 },
        4: { cellWidth: util * 0.24 }
      },
      styles: { fontSize: 6.2, cellPadding: 1.3, overflow: 'linebreak' }
    });
  }

  // Prorrogacao: o prazo original e o motivo ficam no historico da acao
  // (contexto, updatePgrActionPlanItem). Sem o motivo, o ajuste nao esta
  // registrado como o subitem 1.5.5.3.1 manda.
  const prorrogadas = aceitas.filter((a) => a.registro && prazoAlterado(a.registro));
  if (prorrogadas.length === 0) {
    paragrafo('Nenhuma ação com prazo prorrogado.', 7);
  } else {
    tabela({
      head: [['Nº', 'Prazo original', 'Prazo atual', 'Alterações de prazo registradas no histórico (data, prazos e motivo)']],
      body: prorrogadas.map((a) => {
        const r = a.registro as PgrActionPlanItem;
        const alteracoes = alteracoesDePrazo(r).map((h) => `${formatDate(h.em)} — ${h.evento}`);
        return [
          a.numero,
          dataBR(r.original_deadline),
          dataBR(r.deadline) || pendenteNaCelula('PENDENTE'),
          alteracoes.length > 0
            ? alteracoes.join('\n')
            // A pendencia ja entrou pelas faltas da acao (faltasDetalhadasDaAcao).
            : pendenteNaCelula('PENDENTE — alteração sem o motivo no histórico (subitem 1.5.5.3.1)')
        ];
      }),
      columnStyles: {
        0: { cellWidth: 19 },
        1: { cellWidth: 18 },
        2: { cellWidth: 18 }
      },
      styles: { fontSize: 6.2, cellPadding: 1.3, overflow: 'linebreak' }
    });
  }

  // ==================================================================
  // 6. GESTAO, EVIDENCIAS E REVISAO
  // ==================================================================
  novaPagina();
  secao('6. GESTÃO, EVIDÊNCIAS E REVISÃO');

  secao('6.1 Acompanhamento das medidas de prevenção (subitem 1.5.5.3)');
  // Fim da rotina inventada: nada de inspecao mensal fotografica, monitoramento
  // anual ou pauta fixa de CIPA que a organizacao nunca assumiu. O que sai e
  // o acompanhamento registrado por acao aceita e o indicador calculado dos
  // registros; o elemento sem registro e pendencia nomeada.
  const aceitasComAcompanhamento = aceitas.filter(
    (a) => a.acompanhamento && a.afericao
  ).length;
  const riscosAltosAbertos = riscosDoCliente.filter((r: any) => {
    const c = classificarRisco(r?.severity, r?.probability);
    return c && (c.nivel === 'ALTO' || c.nivel === 'MUITO_ALTO');
  }).length;
  tabela({
    head: [['Elemento do acompanhamento', 'Registro neste PGR']],
    body: [
      ['Execução e continuidade das ações do plano',
        aceitas.length > 0
          ? `${aceitas.length} ação(ões) aceita(s), ${aceitasComAcompanhamento} com forma de acompanhamento e aferição registradas (seção 5.1); responsáveis e prazos são os de cada ação`
          : 'Nenhuma ação aceita no plano (pendência na seção 5.1)'],
      ['Inspeções de locais e equipamentos',
        inspecoesRegistradas.length > 0
          ? inspecoesRegistradas.map((r: any) => conteudoDoRegistro([
              linhaDoRegistro('Forma', r.description),
              linhaDoRegistro('Periodicidade', r.periodicity),
              linhaDoRegistro('Responsável', r.responsible_names),
              linhaDeDataDoRegistro('Última inspeção registrada', r.performed_at),
              linhaDoRegistro('Detalhes', r.details),
              linhaDeEvidencia(r)
            ])).join('\n')
          : pendenciaDeRegistroGestao('6.1', 'INSPECAO',
              'Forma, periodicidade e responsável pelas inspeções de locais e equipamentos de '
              + 'trabalho (subitem 1.5.5.3.2) sem registro completo; este documento não presume '
              + 'rotina de inspeção.')],
      ['Monitoramento das condições ambientais e exposições',
        comMedicao.length > 0
          ? `${comMedicao.length} avaliação(ões) quantitativa(s) registrada(s) na seção 4.3; periodicidade de monitoramento não registrada`
          : 'Nenhuma avaliação quantitativa registrada (seção 4.3) e periodicidade de monitoramento não registrada'],
      ['Participação dos trabalhadores e da CIPA',
        consultaRegistrada.length > 0
          ? `Consulta registrada em ${dataDoRegistro(consultaRegistrada[0]?.performed_at)} e comunicação em ${dataDoRegistro(consultaRegistrada[0]?.communication_date)} (seção 6.6)`
          : 'Sem registro completo de consulta (pendência na seção 6.6)']
    ],
    columnStyles: { 0: { cellWidth: util * 0.34, fontStyle: 'bold' } },
    styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
  });
  // Indicador so o calculado dos registros do plano. Base: acao aceita ja
  // concluida ou com o prazo original vencido; no prazo: concluida ate o
  // prazo original aceito. Pelo prazo prorrogado, prorrogar viraria
  // pontualidade. Taxa de acidentes e afastamentos nao sao calculados: sem
  // registro (secao 6.3), listar o indicador seria afirmar que ele existe.
  const indicadorNoPrazo = (() => {
    const ind = indicadorNoPrazoDoPlano(aceitas, emissao);
    return ind
      ? `ações concluídas no prazo: ${ind.noPrazo} de ${ind.base} (${ind.percentual}%), contadas as ações aceitas já concluídas ou com o prazo original vencido, e como no prazo a concluída até o prazo original aceito`
      : 'ainda não há ação aceita concluída ou com prazo vencido para calcular as ações concluídas no prazo';
  })();
  paragrafo(
    `Indicadores apurados dos registros na emissão: ${indicadorNoPrazo}; `
    + `${riscosAltosAbertos} risco(s) de nível alto ou muito alto no inventário; `
    + `${aceitas.filter((a) => a.atrasada).length} ação(ões) aceita(s) atrasada(s).`,
    6.8
  );

  secao('6.2 Integração com o PCMSO (subitem 1.5.5.4)');
  if (integracaoPcmsoRegistrada.length > 0) {
    tabela({
      head: [['PCMSO vigente considerado', 'Vínculo e retorno registrados']],
      body: integracaoPcmsoRegistrada.map((r: any) => [
        conteudoDoRegistro([
          linhaDeDataDoRegistro('Data do PCMSO', r.pcmso_date),
          linhaDoRegistro('Médico responsável', r.pcmso_physician_name)
        ]),
        conteudoDoRegistro([
          linhaDoRegistro('Retorno de dados agregados de saúde', r.health_data_feedback),
          linhaDeDataDoRegistro('Data do retorno', r.feedback_at),
          linhaDoRegistro('Descrição do vínculo', r.description),
          linhaDoRegistro('Detalhes', r.details),
          linhaDoRegistro('Responsáveis', r.responsible_names),
          linhaDeEvidencia(r)
        ])
      ]),
      columnStyles: { 0: { cellWidth: util * 0.34, fontStyle: 'bold' } },
      styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
    });
    paragrafo(
      'O retorno acima é de dados agregados, preservado o sigilo médico '
      + '(subitens 1.5.5.4 e 1.5.5.4.2 da NR-01).',
      6.8
    );
  } else {
    paragrafo(
      pendenciaDeRegistroGestao('6.2', 'INTEGRACAO_PCMSO',
        'Integração com o PCMSO sem registro completo: não constam a identificação do PCMSO '
        + 'vigente considerado (data e médico responsável), nem o retorno de dados agregados de '
        + 'saúde que indiquem associação entre agravos e riscos (subitens 1.5.5.4 e 1.5.5.4.2), '
        + 'preservado o sigilo médico.'),
      7
    );
  }

  secao('6.3 Análise de acidentes, doenças e eventos perigosos (subitem 1.5.5.5)');
  if (analisesRegistradas.length > 0) {
    tabela({
      head: [['Evento ou ausência declarada', 'Análise registrada']],
      body: analisesRegistradas.map((r: any) => {
        const ausencia = !dataDoRegistro(r.event_date)
          && textoDoCampoGestao(r.source_consulted);
        return [
          ausencia
            ? conteudoDoRegistro([
                'Ausência de ocorrência declarada',
                `Período: ${dataDoRegistro(r.absence_period_start)} a ${dataDoRegistro(r.absence_period_end)}`,
                linhaDoRegistro('Fonte consultada', r.source_consulted)
              ])
            : conteudoDoRegistro([
                linhaDeDataDoRegistro('Data do evento', r.event_date),
                linhaDoRegistro('Evento', r.description)
              ]),
          conteudoDoRegistro([
            linhaDoRegistro('Causas', r.causes),
            linhaDoRegistro('Medidas decorrentes', r.resulting_measures),
            linhaDoRegistro('Detalhes', r.details),
            linhaDoRegistro('Responsáveis pela análise', r.responsible_names),
            linhaDeDataDoRegistro('Data da análise', r.performed_at),
            linhaDeEvidencia(r)
          ]) || 'Declaração registrada, sem análise de evento no período.'
        ];
      }),
      columnStyles: { 0: { cellWidth: util * 0.34, fontStyle: 'bold' } },
      styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
    });
  } else {
    paragrafo(
      pendenciaDeRegistroGestao('6.3', 'ANALISE_ACIDENTE',
        'Análises de acidentes, doenças relacionadas ao trabalho e eventos perigosos do período '
        + 'sem registro completo: não constam data, evento, causas e medidas decorrentes, nem '
        + 'declaração de ausência de ocorrência com a fonte consultada e o período (subitens '
        + '1.5.5.5.1 e 1.5.5.5.1.1).'),
      7
    );
  }

  secao('6.4 Preparação e resposta a emergências (item 1.5.6)');

  // Periodicidade e ultima realizacao andam juntas: a periodicidade e a
  // promessa (subitem 1.5.6.3) e a data e a evidencia (subitem 1.5.6.3.1).
  // A NR-01 nao fixa prazo, entao nada aqui compara a data com um prazo legal.
  // Mas tambem nao dispensa o simulado: o 1.5.6.3 nao tem o "quando
  // aplicavel" da alinea "b" do 1.5.6.2.
  const simuladosDoEstabelecimento = (() => {
    const { periodicidade, ultimoSimulado: ultimo } = emergencia;
    if (!periodicidade && !ultimo) {
      return pendente('6.4', 'Periodicidade e evidências dos exercícios simulados não cadastradas (subitens 1.5.6.3 e 1.5.6.3.1) (Hierarquia > Estabelecimentos).');
    }
    const partes: string[] = [];
    if (!periodicidade) {
      partes.push(pendente('6.4', 'Periodicidade dos exercícios simulados não cadastrada: o subitem 1.5.6.3 exige que o próprio procedimento a defina (Hierarquia > Estabelecimentos).'));
    } else if (declaraNaoAplicavel(periodicidade)) {
      partes.push(pendente('6.4', `Periodicidade dos exercícios simulados declarada como "${periodicidade}": o subitem 1.5.6.3 obriga a organização a realizar exercícios simulados, com a periodicidade definida no procedimento de resposta a emergências, e não tem a ressalva "quando aplicável" da alínea "b" do subitem 1.5.6.2. Defina a periodicidade (Hierarquia > Estabelecimentos).`));
    } else {
      partes.push(periodicidade);
    }
    partes.push(ultimo
      ? `Último simulado realizado em ${formatDate(ultimo)}.`
      : pendente('6.4', 'Nenhum exercício simulado registrado: o subitem 1.5.6.3 obriga a realizá-los na periodicidade do procedimento, e o 1.5.6.3.1 exige evidência de cada exercício realizado. Informe a data do último (Hierarquia > Estabelecimentos).'));
    return partes.join(' ');
  })();

  tabela({
    head: [['Requisito', 'Definição da organização']],
    body: [
      ['Cenários de emergência (1.5.6.1)',
        estabelecimento?.emergency_scenarios?.trim()
          || pendente('6.4', 'Cenários de emergência não cadastrados (Hierarquia > Estabelecimentos).')],
      ['Primeiros socorros e encaminhamento (1.5.6.2 "a")',
        estabelecimento?.emergency_resources?.trim()
          || pendente('6.4', 'Recursos de primeiros socorros e hospital de referência não cadastrados (Hierarquia > Estabelecimentos).')],
      ['Abandono dos locais afetados (1.5.6.2 "a")',
        !emergencia.abandono
          ? pendente('6.4', 'Alarme, rotas de fuga, ponto de encontro e responsáveis pelo abandono não cadastrados (Hierarquia > Estabelecimentos).')
          : declaraNaoAplicavel(emergencia.abandono)
            ? pendente('6.4', `Abandono dos locais afetados declarado como "${emergencia.abandono}": a alínea "a" do subitem 1.5.6.2 exige, sem ressalva, os meios, responsáveis e recursos para o abandono — alarme, rotas, ponto de encontro e quem coordena (Hierarquia > Estabelecimentos).`)
            : emergencia.abandono],
      ['Emergências de grande magnitude (1.5.6.2 "b")',
        estabelecimento?.emergency_large_scale?.trim()
          || pendente('6.4', 'Medidas para emergências de grande magnitude não declaradas. A alínea "b" vale quando aplicável: se não for o caso, declare por que (Hierarquia > Estabelecimentos).')],
      ['Exercícios simulados e evidências (1.5.6.3)', simuladosDoEstabelecimento]
    ],
    columnStyles: { 0: { cellWidth: util * 0.34, fontStyle: 'bold' } },
    styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
  });

  secao('6.5 Organizações contratadas (item 1.5.8)');

  if (contratadasDoCliente.length === 0) {
    // Lista vazia nao e "nao ha contratada": pode ser cadastro nao feito. So a
    // declaracao datada distingue as duas coisas, e e ela que o auditor le.
    const declarado = estabelecimento?.no_contracted_organizations_declared_at?.trim();
    if (declarado) {
      paragrafo(
        `A organização declarou em ${formatDate(declarado)} que nenhuma organização ` +
        'contratada atua neste estabelecimento nem em local previamente convencionado em ' +
        'contrato. Na contratação de terceiros, esta seção e as medidas de prevenção ' +
        'correspondentes devem ser revistas antes do início das atividades.',
        7
      );
    } else {
      paragrafo(
        pendente('6.5', 'Nenhuma organização contratada cadastrada e nenhuma declaração de que não há contratadas atuando (Engenharia SST > 9. Contratadas). Lista vazia não é declaração de inexistência.'),
        7
      );
    }
  } else {
    const LOCAIS: Record<string, string> = {
      DEPENDENCIAS: 'Nas dependências do contratante',
      LOCAL_CONVENCIONADO: 'Local convencionado em contrato',
      NAO_ATUA_NO_LOCAL: 'Não atua nas dependências nem em local convencionado'
    };
    const REGIMES: Record<string, string> = {
      PGR_DO_CONTRATANTE: 'Medidas neste PGR (1.5.8.1)',
      PROGRAMA_DA_CONTRATADA: 'Programas da contratada (1.5.8.1)',
      SOMENTE_TITULAR_OU_SOCIOS: 'Somente titular ou sócios (1.5.8.1.2)'
    };
    const FALTA = 'PENDENTE';

    const linhas = contratadasDoCliente.map((o: any) => {
      // Uma pendencia por contratada, com a lista do que falta. Uma por campo
      // encheria a 7.2 de dez linhas por contrato e esconderia o resto.
      const faltando: string[] = [];

      const local = LOCAIS[o?.work_location] || '';
      if (!local) faltando.push('onde atua (subitem 1.5.8.1)');
      const localCompleto = [local, o?.work_location_note?.trim()].filter(Boolean).join(' — ');

      const regime = REGIMES[o?.gro_regime] || '';
      if (!regime) faltando.push('regime de GRO: medidas neste PGR ou programas da contratada (subitem 1.5.8.1)');

      // Documentos da contratada: exigidos so quando se usam os programas dela.
      let documentos: string;
      if (o?.gro_regime === 'PROGRAMA_DA_CONTRATADA') {
        const inv = o?.received_inventory_date?.trim();
        const plano = o?.received_action_plan_date?.trim();
        if (!inv) faltando.push('inventário de riscos da contratada (subitem 1.5.8.1.1)');
        if (!plano) faltando.push('plano de ação da contratada (subitem 1.5.8.1.1)');
        documentos = [
          `Inventário: ${inv ? formatDate(inv) : FALTA}`,
          `Plano de ação: ${plano ? formatDate(plano) : FALTA}`
        ].join('\n');
      } else if (o?.gro_regime === 'SOMENTE_TITULAR_OU_SOCIOS') {
        const estendidas = o?.extended_measures?.trim();
        if (!estendidas) faltando.push('como as medidas deste PGR se estendem à atividade contratada (subitem 1.5.8.1.2)');
        documentos = estendidas || FALTA;
      } else if (o?.gro_regime === 'PGR_DO_CONTRATANTE') {
        documentos = 'Medidas de prevenção no inventário e no plano de ação deste PGR';
      } else {
        documentos = FALTA;
      }

      const informou = o?.informed_risks_date?.trim();
      const recebeu = o?.received_risks_date?.trim();
      if (!informou) faltando.push('registro de que os riscos do contratante foram informados à contratada (subitem 1.5.8.2)');
      if (!recebeu) faltando.push('registro dos riscos informados pela contratada (subitem 1.5.8.3)');
      const troca = [
        `Informou (1.5.8.2): ${informou ? formatDate(informou) : FALTA}`
        + (o?.informed_risks_evidence?.trim() ? ` — ${o.informed_risks_evidence.trim()}` : ''),
        `Recebeu (1.5.8.3): ${recebeu ? formatDate(recebeu) : FALTA}`
        + (o?.received_risks_evidence?.trim() ? ` — ${o.received_risks_evidence.trim()}` : '')
      ].join('\n');

      let interacao: string;
      if (o?.interaction_risks === 'SIM') {
        const conjuntas = o?.joint_measures?.trim();
        if (!conjuntas) faltando.push('medidas definidas em conjunto, sob coordenação do contratante (subitem 1.5.8.4)');
        interacao = `Há riscos de interação. ${conjuntas || FALTA}`;
      } else if (o?.interaction_risks === 'NAO') {
        interacao = 'Avaliado: sem riscos resultantes da interação das atividades';
      } else {
        faltando.push('avaliação de riscos resultantes da interação das atividades (subitem 1.5.8.4)');
        interacao = FALTA;
      }

      if (faltando.length > 0) {
        pendente('6.5', `Contratada ${o?.legal_name || 'sem nome'}: falta ${faltando.join('; ')}.`);
      }

      return [
        [o?.legal_name || 'Sem nome', o?.document_number?.trim()].filter(Boolean).join('\n'),
        [o?.contracted_service?.trim() || FALTA, localCompleto || FALTA].join('\n'),
        regime || FALTA,
        documentos,
        troca,
        interacao
      ];
    });

    tabela({
      head: [['Contratada', 'Serviço e local', 'Regime de GRO', 'Documentos e medidas', 'Troca de informações', 'Interação (1.5.8.4)']],
      body: linhas,
      columnStyles: {
        0: { cellWidth: util * 0.16, fontStyle: 'bold' },
        1: { cellWidth: util * 0.17 },
        2: { cellWidth: util * 0.14 },
        4: { cellWidth: util * 0.21 }
      },
      styles: { fontSize: 6.0, cellPadding: 1.4, overflow: 'linebreak' }
    });

    // As que atuam no local sem constar do inventario deste PGR: o subitem
    // 1.5.8.1 obriga a inclui-las de um modo ou de outro.
    const noLocalSemRegime = contratadasDoCliente.filter(
      (o: any) => (o?.work_location === 'DEPENDENCIAS' || o?.work_location === 'LOCAL_CONVENCIONADO')
        && !o?.gro_regime
    );
    if (noLocalSemRegime.length > 0) {
      paragrafo(
        `${noLocalSemRegime.length} contratada(s) atua(m) nas dependências ou em local ` +
        'convencionado sem regime de GRO definido. O subitem 1.5.8.1 não admite a omissão: ou ' +
        'as medidas de prevenção entram neste PGR, ou se utilizam os programas da contratada, ' +
        'que então deve fornecer inventário de riscos e plano de ação.',
        6.8
      );
    }
  }

  secao('6.6 Participação, consulta e comunicação (subitens 1.5.3.1.2 e 1.5.3.3)');
  // Informar nao e consultar: sem registro CONSULTA_COMUNICACAO completo, a
  // secao nao sai como se o mecanismo existisse — pendencia nomeada. Com o
  // registro, imprime mecanismo, consulta, manifestacoes e comunicacao.
  if (consultaRegistrada.length > 0) {
    tabela({
      head: [['Consulta registrada', 'Comunicação registrada']],
      body: consultaRegistrada.map((r: any) => [
        conteudoDoRegistro([
          linhaDoRegistro('Mecanismo de consulta', r.mechanism),
          linhaDeDataDoRegistro('Data da consulta', r.performed_at),
          linhaDoRegistro('Participantes', r.participants),
          linhaDoRegistro('Manifestações dos trabalhadores/CIPA', r.worker_manifestations),
          linhaDoRegistro('Descrição', r.description),
          linhaDoRegistro('Detalhes', r.details),
          linhaDoRegistro('Responsáveis', r.responsible_names)
        ]),
        conteudoDoRegistro([
          linhaDeDataDoRegistro('Comunicação do inventário e do plano em', r.communication_date),
          linhaDoRegistro('Meio da comunicação', r.communication_means),
          linhaDeEvidencia(r)
        ])
      ]),
      columnStyles: { 0: { cellWidth: util * 0.52 } },
      styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
    });
  } else {
    paragrafo(
      pendenciaDeRegistroGestao('6.6', 'CONSULTA_COMUNICACAO',
        'Participação e consulta aos trabalhadores e à CIPA (subitens 1.5.3.1.2 e 1.5.3.3 da '
        + 'NR-01) sem registro completo: não constam mecanismo de consulta, datas, participantes, '
        + 'manifestações sobre os riscos e as medidas deste PGR, nem a comunicação do inventário e '
        + 'do plano de ação aos trabalhadores, com data e meio (ata, lista de presença ou '
        + 'manifestação da CIPA/nomeado).'),
      7
    );
  }

  secao('6.7 Capacitação e treinamento — matriz registrada (item 1.7)');
  const matrizDoCliente = (trainingRequirements || []).filter(
    (t: any) => t?.client_id === client.id && t?.status !== 'INACTIVE'
  );

  if (matrizDoCliente.length === 0) {
    // Aqui nao ha declaracao de inexistencia possivel: o subitem 1.7.1.2.1
    // exige treinamento inicial de todo trabalhador antes de iniciar as
    // funcoes, sem excecao. Matriz vazia e sempre pendencia.
    paragrafo(
      pendente('6.7', 'Matriz de capacitação não cadastrada (Engenharia SST > 12. Matriz de Capacitação). O subitem 1.7.1.2.1 exige treinamento inicial de todo trabalhador antes de iniciar suas funções, de modo que a matriz nunca é vazia.'),
      7
    );
  } else {
    const nomeDoCargo = (id: string) =>
      (jobs || []).find((j: any) => j?.id === id)?.name || '';
    const nomeDoGhe = (id: string) =>
      gheDoCliente.find((g: any) => g?.id === id)?.code
      || gheDoCliente.find((g: any) => g?.id === id)?.name || '';

    const linhas = matrizDoCliente.map((t: any) => {
      const faltando: string[] = [];

      const alcance = [
        ...(Array.isArray(t?.job_ids) ? t.job_ids.map(nomeDoCargo) : []),
        ...(Array.isArray(t?.ghe_ids) ? t.ghe_ids.map(nomeDoGhe) : []),
        t?.audience_note?.trim()
      ].filter(Boolean).join('; ');
      if (!alcance) {
        faltando.push('a quem se aplica: cargo, GHE ou descrição do público');
      }

      if (!t?.basis) {
        faltando.push('se a carga horária e a periodicidade são fixadas na NR ou definidas pelo empregador (subitem 1.7.1.2.2)');
      }
      if (!t?.initial_hours?.trim()) {
        faltando.push('carga horária do treinamento inicial');
      }
      // Sem periodicidade nenhuma o periodico do subitem 1.7.1.2 fica sem
      // prazo - inclusive quando quem o determina e o empregador.
      if (!t?.periodic_months) {
        faltando.push('periodicidade do treinamento periódico, que a NR estabelece ou o empregador determina (subitem 1.7.1.2.2)');
      }

      if (faltando.length > 0) {
        pendente('6.7', `Treinamento ${t?.name || 'sem nome'}: falta ${faltando.join('; ')}.`);
      }

      const periodico = t?.periodic_months
        ? `A cada ${t.periodic_months} ${t.periodic_months === 1 ? 'mês' : 'meses'}`
          + (t?.periodic_hours?.trim() ? `, ${t.periodic_hours.trim()}` : '')
        : 'PENDENTE';

      return [
        t?.name || 'Sem nome',
        [t?.norm?.trim(), t?.norm_reference?.trim()].filter(Boolean).join('\n') || '—',
        alcance || 'PENDENTE',
        t?.initial_hours?.trim() || 'PENDENTE',
        periodico,
        t?.basis ? BASE_POR_EXTENSO[t.basis as keyof typeof BASE_POR_EXTENSO] : 'PENDENTE'
      ];
    });

    tabela({
      head: [['Treinamento', 'Norma e subitem', 'A quem se aplica', 'Inicial', 'Periódico', 'Carga e prazo']],
      body: linhas,
      columnStyles: {
        0: { cellWidth: util * 0.20, fontStyle: 'bold' },
        1: { cellWidth: util * 0.16 },
        3: { cellWidth: util * 0.08, halign: 'center' },
        4: { cellWidth: util * 0.14 },
        5: { cellWidth: util * 0.18 }
      },
      styles: { fontSize: 6.0, cellPadding: 1.3, overflow: 'linebreak' }
    });

    // Quem definiu a carga: a NR ou o empregador. Atribuir a NR um numero que
    // ela nao fixa e o erro classico desta secao - a NR-12 deixa a carga
    // expressamente ao empregador (alinea "c" do subitem 12.16.3).
    if (matrizDoCliente.some((t: any) => t?.basis === 'EMPREGADOR')) {
      paragrafo(
        'Nas linhas marcadas como definidas pelo empregador, a NR exige o treinamento mas não ' +
        'fixa carga horária ou periodicidade: quem as determina é a organização, e a matriz ' +
        'registra o que ela determinou (subitem 1.7.1.2.2 da NR-01).',
        6.8
      );
    }

    // Coerencia com as secoes 3.4, 3.5 e 7: o que esta cadastrado no PGR
    // pressupoe treinamento na matriz.
    const temNorma = (n: string) =>
      matrizDoCliente.some((t: any) => String(t?.norm || '').toUpperCase().replace(/[^0-9A-Z]/g, '') === n);

    const maquinasNr12 = (machinesEquipment || []).filter(
      (m: any) => m?.client_id === client.id && (m?.applicable_norms || []).includes('NR_12')
    );
    if (maquinasNr12.length > 0 && !temNorma('NR12')) {
      pendente('6.7', `Há ${maquinasNr12.length} máquina(s) com requisito de NR-12 na seção 3.5 e nenhum treinamento de NR-12 na matriz. O subitem 12.16.1 exige que a operação, manutenção e inspeção sejam feitas por trabalhador capacitado e autorizado.`);
    }

    const equipamentosNr13 = (machinesEquipment || []).filter(
      (m: any) => m?.client_id === client.id && (m?.applicable_norms || []).includes('NR_13')
    );
    if (equipamentosNr13.length > 0 && !temNorma('NR13')) {
      pendente('6.7', `Há ${equipamentosNr13.length} equipamento(s) da NR-13 na seção 3.5 e nenhum treinamento de NR-13 na matriz.`);
    }

    const quimicos = (chemicalProducts || []).filter(
      (q: any) => q?.client_id === client.id && q?.status !== 'INACTIVE'
    );
    if (quimicos.length > 0 && !temNorma('NR26')) {
      pendente('6.7', `Há ${quimicos.length} produto(s) químico(s) na seção 3.4 e nenhum treinamento de NR-26 na matriz, exigido pelo subitem 26.5.2.`);
    }

    const comEpi = riscosDoCliente.filter((r: any) => r?.epi_required);
    if (comEpi.length > 0 && !temNorma('NR06')) {
      pendente('6.7', `Há ${comEpi.length} risco(s) no inventário com EPI exigido e nenhum treinamento de NR-06 na matriz. A alínea "d" do subitem 6.6.1 obriga a orientar e treinar sobre uso adequado, guarda e conservação do EPI.`);
    }
  }

  secao('6.8 Prevenção e combate ao assédio e à violência (subitem 1.4.1.1)');

  // O subitem 1.4.1.1 obriga as organizacoes OBRIGADAS A CONSTITUIR CIPA nos
  // termos da NR-05, e a CIPA e dimensionada por estabelecimento (Quadro I).
  // Por isso a aplicabilidade sai do dimensionamento (enquadramentoCipa, na
  // apuracao), e nao de uma suposicao.
  if (enquadramentoCipa === 'CIPA') {
    paragrafo(
      `Estabelecimento obrigado a constituir CIPA (${dimensionamento?.cipa?.efetivos} efetivo(s) `
      + 'pelo Quadro I da NR-05): aplicam-se as medidas do subitem 1.4.1.1 da NR-01, registradas abaixo.'
    );

    // Alinea "c": no minimo a cada 12 meses. O prazo esta na propria alinea,
    // por isso aqui se pode dizer que venceu - o que a 6.4 nao pode fazer com
    // os simulados, cuja periodicidade a NR-01 nao fixa.
    const capacitacaoAssedio = (() => {
      const acoes = estabelecimento?.harassment_training_actions?.trim();
      const ultima = estabelecimento?.harassment_training_last_date?.trim();
      if (!acoes && !ultima) {
        return pendente('6.8', 'Ações de capacitação, orientação e sensibilização sobre violência, assédio, igualdade e diversidade não cadastradas (alínea "c" do subitem 1.4.1.1) (Hierarquia > Estabelecimentos).');
      }
      const partes: string[] = [];
      if (acoes) partes.push(acoes);
      const prazo = ultima ? somarMeses(ultima, 12) : null;
      if (ultima && prazo) {
        partes.push(`Última ação em ${formatDate(ultima)}; a alínea "c" exige nova ação até ${formatDate(prazo)}.`);
        if (prazo < emissao) {
          partes.push(pendente('6.8', `Ação de capacitação sobre assédio vencida: a última foi em ${formatDate(ultima)} e o intervalo máximo de 12 meses da alínea "c" do subitem 1.4.1.1 terminou em ${formatDate(prazo)}.`));
        }
      } else {
        partes.push(pendente('6.8', 'Data da última ação de capacitação sobre assédio não cadastrada: sem ela não se comprova o intervalo máximo de 12 meses da alínea "c" (Hierarquia > Estabelecimentos).'));
      }
      return partes.join(' ');
    })();

    tabela({
      head: [['Medida do subitem 1.4.1.1', 'Como a organização atende']],
      body: [
        ['a) Regras de conduta sobre assédio sexual e outras formas de violência nas normas internas, com ampla divulgação',
          estabelecimento?.harassment_conduct_rules?.trim()
            || pendente('6.8', 'Regras de conduta sobre assédio nas normas internas e a forma de divulgação não cadastradas (alínea "a" do subitem 1.4.1.1) (Hierarquia > Estabelecimentos).')],
        ['b) Procedimentos de recebimento e acompanhamento de denúncias, apuração dos fatos e sanções administrativas, garantido o anonimato de quem denuncia',
          estabelecimento?.harassment_report_channel?.trim()
            || pendente('6.8', 'Canal e procedimento de denúncia, apuração e sanções não cadastrados (alínea "b" do subitem 1.4.1.1) (Hierarquia > Estabelecimentos).')],
        ['c) Ações de capacitação, orientação e sensibilização, no mínimo a cada 12 meses, para todos os níveis hierárquicos',
          capacitacaoAssedio]
      ],
      columnStyles: { 0: { cellWidth: util * 0.42, fontStyle: 'bold' } },
      styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
    });
  } else if (enquadramentoCipa === 'REPRESENTANTE_NR05') {
    // Nao se enquadra no Quadro I: nao ha CIPA a constituir, e o subitem
    // 1.4.1.1 nao alcanca o estabelecimento. Nao e pendencia, e tambem nao e
    // requisito atendido - ver `naoAplicaveis`.
    naoAplicaveis.add('1.4.1.1');
    paragrafo(
      'Não aplicável: este estabelecimento não se enquadra no Quadro I da NR-05 (representante '
      + 'nomeado, item 2.3.13), e o subitem 1.4.1.1 alcança quem é obrigado a constituir CIPA.'
    );
    const adotadas = [
      estabelecimento?.harassment_conduct_rules?.trim()
        && `Regras de conduta: ${estabelecimento.harassment_conduct_rules.trim()}`,
      estabelecimento?.harassment_report_channel?.trim()
        && `Canal de denúncia: ${estabelecimento.harassment_report_channel.trim()}`,
      estabelecimento?.harassment_training_actions?.trim()
        && `Capacitação: ${estabelecimento.harassment_training_actions.trim()}`
    ].filter(Boolean) as string[];
    if (adotadas.length > 0) {
      paragrafo('A organização adota, por iniciativa própria, as medidas abaixo:', 7);
      lista(adotadas);
    }
  } else {
    paragrafo(
      pendente('6.8', 'Não é possível dizer se o subitem 1.4.1.1 se aplica: ele alcança quem é obrigado a constituir CIPA, e o Quadro I da NR-05 não pôde ser aplicado. Informe o grau de risco e o efetivo do estabelecimento.'),
      7
    );
  }

  secao('6.9 Revisão da avaliação de riscos (subitem 1.5.4.4.6)');
  if (revisoesRegistradas.length > 0) {
    tabela({
      head: [['Revisão da avaliação registrada', 'Hipótese e conteúdo']],
      body: [...revisoesRegistradas]
        .sort((a: any, b: any) =>
          textoDoCampoGestao(a.reviewed_at).localeCompare(textoDoCampoGestao(b.reviewed_at)))
        .map((r: any) => [
          conteudoDoRegistro([
            linhaDeDataDoRegistro('Data da revisão', r.reviewed_at),
            linhaDoRegistro('Responsáveis', r.responsible_names)
          ]),
          conteudoDoRegistro([
            linhaDoRegistro('Hipótese (subitem 1.5.4.4.6)', r.review_trigger),
            linhaDoRegistro('Descrição', r.description),
            linhaDoRegistro('Detalhes', r.details),
            linhaDeEvidencia(r)
          ])
        ]),
      columnStyles: { 0: { cellWidth: util * 0.34, fontStyle: 'bold' } },
      styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
    });
  }
  paragrafo(
    proximaRevisao && ancoraRevisao?.origem === 'REVISAO_REGISTRADA'
      ? `Próxima revisão periódica: até ${formatDate(proximaRevisao)} — 24 meses contados da `
        + `última revisão da avaliação registrada (${formatDate(ancoraRevisao.base)}). `
        + 'Reemitir o PDF não reinicia o prazo. Revisão antecipada nas hipóteses do subitem '
        + '1.5.4.4.6 (implementação de medidas, mudanças de processo ou organização, ineficácia, '
        + 'acidente ou doença, mudança legal, solicitação justificada dos trabalhadores ou da CIPA), '
        + 'com a hipótese registrada nesta seção.'
      : proximaRevisao && ancoraRevisao
        ? `Próxima revisão periódica: até ${formatDate(proximaRevisao)} — 24 meses contados da `
          + `primeira emissão registrada deste documento (${formatDate(ancoraRevisao.base)}), por não `
          + 'haver revisão da avaliação registrada. Reemitir o PDF não reinicia o prazo. Revisão '
          + 'antecipada nas hipóteses do subitem 1.5.4.4.6 (implementação de medidas, mudanças de '
          + 'processo ou organização, ineficácia, acidente ou doença, mudança legal, solicitação '
          + 'justificada dos trabalhadores ou da CIPA).'
        : 'Próxima revisão periódica não calculada: não há revisão da avaliação registrada nem '
          + 'emissão registrada deste documento no cadastro. O prazo do subitem 1.5.4.4.6.1 '
          + '(24 meses; 36 com certificação SGSST válida) conta da data da última revisão, '
          + 'não da geração deste PDF.'
  );
  // Pendencia de ausencia so sem registro completo; com registro, a unica
  // pendencia possivel aqui e a revisao vencida, logo abaixo.
  if (revisoesRegistradas.length === 0) {
    paragrafo(
      pendenciaDeRegistroGestao('6.9', 'REVISAO_AVALIACAO',
        'Data da última revisão da avaliação de riscos (subitem 1.5.4.4.6 da NR-01) sem registro '
        + 'completo: não constam a data nem a hipótese que motivou a última revisão, e reemissão '
        + 'do PDF não é revisão real da avaliação. Até o registro, o prazo acima é ancorado na '
        + 'primeira emissão registrada, quando houver.'),
      7
    );
  }
  if (proximaRevisao && proximaRevisao < emissao) {
    paragrafo(
      pendente('6.9',
        `Revisão periódica vencida em ${formatDate(proximaRevisao)}: a avaliação de riscos deve `
        + `ser revista e o inventário atualizado (subitem 1.5.4.4.6), com a nova revisão `
        + `registrada em ${ONDE_PREENCHER_GESTAO_PGR}.`),
      7
    );
  }

  secao('6.10 Guarda e disponibilidade (subitens 1.5.7.2.1 e 1.5.7.3.3.1)');
  if (guardaRegistrada.length > 0) {
    tabela({
      head: [['Guarda registrada', 'Disponibilidade registrada']],
      body: guardaRegistrada.map((r: any) => [
        conteudoDoRegistro([
          linhaDoRegistro('Local de guarda', r.storage_location),
          linhaDoRegistro('Responsável pela guarda', r.custodian_name),
          'Histórico do inventário mantido por no mínimo 20 anos '
            + '(subitem 1.5.7.3.3.1): ciência registrada',
          linhaDeDataDoRegistro('Data do registro', r.performed_at)
        ]),
        conteudoDoRegistro([
          linhaDoRegistro(
            'Disponibilidade aos trabalhadores interessados, sindicatos e Inspeção do Trabalho',
            r.availability_means
          ),
          linhaDoRegistro('Descrição', r.description),
          linhaDoRegistro('Detalhes', r.details),
          linhaDoRegistro('Responsáveis', r.responsible_names),
          linhaDeEvidencia(r)
        ])
      ]),
      columnStyles: { 0: { cellWidth: util * 0.42 } },
      styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
    });
  } else {
    paragrafo(
      pendenciaDeRegistroGestao('6.10', 'GUARDA',
        'Local de guarda deste PGR, forma de disponibilidade aos trabalhadores interessados, '
        + 'sindicatos e Inspeção do Trabalho (subitem 1.5.7.2.1), responsável pela guarda e '
        + 'ciência da guarda do histórico do inventário por 20 anos (subitem 1.5.7.3.3.1) sem '
        + 'registro completo.'),
      7
    );
  }

  // Sem lista de anexos I a VIII prometidos e nao anexados: anexo que existe
  // entra com nome e data; o que nao existe nao se lista.
  novaPagina();
  secao('7. CHECKLIST, PENDÊNCIAS E ENCERRAMENTO');

  secao('7.1 Checklist de conformidade para a fiscalização');
  const secoesComPendencia = new Set(pendencias.map((p) => p.secao));
  tabela({
    head: [['Requisito', 'NR-01', 'Onde está', 'Situação']],
    body: PGR_CHECKLIST.map((item) => {
      // "A atestar" condicional (situacaoDoItemChecklistPgr, lib/pgrModelo.ts):
      // so quando a secao correspondente esta sem registro de gestao
      // completo. Com o registro, o item sai "Atendido" e o sufixo de
      // ausencia sai do texto; pendencia de outra natureza na secao (ex.:
      // revisao registrada e vencida) sai "Com pendência", sem o sufixo.
      // A hierarquia so e conferida se houver acao aceita para conferir.
      const { situacao, mostrarSufixoAtestar } = situacaoDoItemChecklistPgr(item, {
        secoesComPendencia,
        secoesSemRegistro: secoesSemRegistroGestao,
        naoAplicavel: naoAplicaveis.has(item.norma),
        requisitoComPendencia: requisitosComPendencia.has(item.norma),
        hierarquiaSemAcao: item.norma === '1.4.1 "g" e 1.5.5.1.2' && aceitas.length === 0
      });
      return [
        mostrarSufixoAtestar && item.atestar
          ? `${item.requisito} — ${item.atestar}` : item.requisito,
        item.norma,
        item.onde,
        {
          content: situacao,
          styles: situacao === 'Não aplicável'
            ? { textColor: [100, 116, 139] as [number, number, number] }
            : situacao === 'A atestar' || situacao === 'Com pendência'
              ? { textColor: [180, 83, 9] as [number, number, number], fontStyle: 'bold' as const }
              : {}
        }
      ];
    }),
    // Sem largura fixa na primeira coluna: com as quatro fixas, a autoTable
    // reclamava de 18 mm que nao cabiam na pagina.
    columnStyles: {
      1: { cellWidth: util * 0.17 },
      2: { cellWidth: util * 0.13 },
      3: { cellWidth: util * 0.15, halign: 'center' }
    },
    styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak' }
  });

  paragrafo(
    'Situação: "Atendido" é requisito conferido em dado real deste documento, inclusive o '
    + 'registro de gestão completo da seção correspondente; "Com pendência" é campo ou registro '
    + 'faltando ou vencido, nomeado na seção 7.2; "A atestar" é requisito cuja seção está sem '
    + 'registro de gestão completo, também nomeado na seção 7.2 — nenhum requisito consta '
    + 'atendido por existir texto genérico sobre ele.',
    6.8
  );

  if (pendencias.length === 0) {
    // Sem pendencia, o documento fecha: conclusao tirada dos dados - nenhuma
    // frase sobre o estabelecimento que nao venha do inventario e do plano - e
    // o quadro de assinaturas do termo, repetido para a entrega.
    secao('7.2 Conclusão e encerramento');
    const niveis = { MUITO_ALTO: 0, ALTO: 0, MEDIO: 0, BAIXO: 0 } as Record<string, number>;
    let ausencias = 0;
    riscosDoCliente.forEach((r: any) => {
      if (ehAusenciaDeRisco(r)) { ausencias++; return; }
      const c = classificarRisco(r?.severity, r?.probability);
      if (c && c.nivel in niveis) niveis[c.nivel]++;
    });
    const comRisco = riscosDoCliente.length - ausencias;
    const porNivel = [
      [niveis.MUITO_ALTO, 'muito alto'], [niveis.ALTO, 'alto'], [niveis.MEDIO, 'médio'], [niveis.BAIXO, 'baixo']
    ].filter(([n]) => (n as number) > 0).map(([n, rotulo]) => `${n} de nível ${rotulo}`);
    // "a, b e c": a enumeracao em portugues, e nao uma lista de virgulas.
    const emFrase = (itens: string[]) =>
      itens.length <= 1 ? (itens[0] || '') : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;
    const aceitasNaConclusao = acoesDoPlanoDoCliente.filter((a) => a.aceita);
    const concluidas = aceitasNaConclusao.filter(
      (a) => a.registro?.status === 'CONCLUIDA' || a.registro?.status === 'EFICACIA_VERIFICADA'
    );
    // Prazo so das que estao em aberto: o da acao concluida ja passou e nao
    // diz nada a quem recebe o documento.
    const prazosEmAberto = aceitasNaConclusao
      .filter((a) => !concluidas.includes(a))
      .map((a) => a.prazo).filter(Boolean).sort();
    const situacaoDoPlano = (() => {
      if (aceitasNaConclusao.length === 0) return 'nenhuma medida a introduzir ou aprimorar no inventário desta emissão';
      const emAberto = aceitasNaConclusao.length - concluidas.length;
      // As concluidas e as em execucao sao PARTE das aceitas: "2 aceitas: 1
      // concluida e 1 em execucao", e nao uma soma.
      const partes: string[] = [];
      if (concluidas.length > 0) partes.push(`${concluidas.length} concluída(s)`);
      if (emAberto > 0) {
        const ate = prazosEmAberto.length
          ? (prazosEmAberto[0] === prazosEmAberto[prazosEmAberto.length - 1]
            ? `, com prazo em ${formatDate(prazosEmAberto[0])}`
            : `, com prazos de ${formatDate(prazosEmAberto[0])} a ${formatDate(prazosEmAberto[prazosEmAberto.length - 1])}`)
          : '';
        partes.push(`${emAberto} em execução${ate}`);
      }
      return `${aceitasNaConclusao.length} ação(ões) aceita(s): ${emFrase(partes)}`;
    })();
    const nomeDoEstabelecimento = estabelecimento?.name || client.trade_name || client.legal_name || '';
    paragrafo(
      `PGR${nomeDoEstabelecimento ? ` do estabelecimento ${nomeDoEstabelecimento}` : ''}, `
      + `da organização ${client.legal_name || client.trade_name || ''}, emitido em ${formatDate(emissao)} `
      + 'sem pendências registradas nas seções deste documento (checklist na seção 7.1).'
    );
    lista([
      comRisco > 0
        ? `Inventário de riscos (seção 4): ${comRisco} risco(s) em ${gheDoCliente.length} grupo(s) de exposição${porNivel.length ? `, sendo ${emFrase(porNivel)}` : ''}.`
        : `Inventário de riscos (seção 4): ausência de risco ocupacional registrada em ${gheDoCliente.length} grupo(s) de exposição.`,
      `Plano de ação (seção 5): ${situacaoDoPlano}.`,
      proximaRevisao
        ? `Revisão: próxima revisão periódica até ${formatDate(proximaRevisao)} (seção 6.9), ou antes, nas hipóteses do subitem 1.5.4.4.6.`
        : 'Revisão: data da última revisão da avaliação não registrada (seção 6.9).'
    ]);
    paragrafo('Assinaturas (subitem 1.5.7.2):', 7);
    quadroDeAssinaturas();
    const cidadeDaEmissao = estabelecimento?.city?.trim() || client.city?.trim() || '';
    paragrafo(`Local e data: ${cidadeDaEmissao ? `${cidadeDaEmissao}${(estabelecimento?.state || client.state) ? `/${estabelecimento?.state || client.state}` : ''}` : LINHA_PARA_PREENCHER}, ${formatDate(emissao)}.`, 7);
  } else {
    secao(`7.2 Pendências deste PGR (${pendencias.length})`);
    tabela({
      head: [['Seção', 'O que falta']],
      body: pendencias.map((p) => [p.secao, p.texto]),
      columnStyles: { 0: { cellWidth: 20, halign: 'center', fontStyle: 'bold' } },
      styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak', textColor: [120, 53, 15] }
    });
    paragrafo(
      'Resolva as pendências acima e emita o documento de novo antes de entregá-lo como PGR concluído.',
      6.8
    );
  }

  applyPageNumbers(doc);
  if (minuta) {
    // Marca d'agua translucida em toda pagina, como no PCMSO sem medico.
    const GState = (doc as any).GState;
    for (let p = 1; p <= doc.getNumberOfPages(); p++) {
      doc.setPage(p);
      doc.saveGraphicsState();
      if (GState) doc.setGState(new GState({ opacity: 0.12 }));
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(72);
      doc.setTextColor(180, 83, 9);
      doc.text('MINUTA', pageWidth / 2 - 48, pageHeight / 2 + 30, { angle: 45 });
      doc.restoreGraphicsState();
    }
  }
  return {
    doc,
    pendencias: pendencias.length,
    arquivo: `${minuta ? 'minuta-' : ''}pgr-nr01-${(client.trade_name || client.legal_name || 'empresa').replace(/\s+/g, '_').toLowerCase()}.pdf`
  };
}

/**
 * PGR — Programa de Gerenciamento de Riscos (NR-01, item 1.5).
 *
 * Monta duas vezes quando precisa: as pendencias so se conhecem no fim, e a
 * capa, o cabecalho e o termo - que saem antes - tem de dizer MINUTA desde a
 * primeira pagina. Sem pendencia, a primeira montagem ja e o documento final,
 * com a conclusao e as assinaturas na 7.2.
 */
export function exportPGRDocumentPdf(
  dados: Parameters<typeof montarPgr>[0],
  opcoes?: { retornarBytes?: boolean }
): PdfGerado | void {
  let montado = montarPgr(dados);
  if (montado.pendencias > 0) montado = montarPgr(dados, montado.pendencias);
  if (opcoes?.retornarBytes) {
    return {
      bytes: new Uint8Array(montado.doc.output('arraybuffer')),
      arquivo: montado.arquivo
    };
  }
  montado.doc.save(montado.arquivo);
}


/**
 * PGRTR — Programa de Gerenciamento de Riscos no Trabalho Rural (NR-31,
 * item 31.3).
 *
 * MODELOS-2 — PGRTR DE VERDADE (29/12/2026, aprovado pelo responsavel
 * tecnico). Reaproveita a maquina do PGR enxuto (Modelos-1): inventario
 * rastreavel, plano de acao so com acao aceita (lib/planoDeAcao.ts),
 * criterios S x P declarados (lib/pgrModelo.ts), pendencia nomeada, minuta
 * com marca d'agua em duas montagens, revisao ancorada na emissao
 * registrada (REVnn, lib/revisaoDocumento.ts) e assinatura A1 pelos bytes.
 * O conteudo e o da NR-31, nao o da NR-01 com capa rural (subitem
 * 31.2.1.1): documentos minimos do subitem 31.3.3.2 (inventario + plano),
 * inventario pelas alineas "a" a "f" do 31.3.3.2.1, cinco tipos do 31.3.2,
 * medidas do item 31.3.5, saude ocupacional dos itens 31.3.6 a 31.3.12,
 * verificacao tematica dos itens 31.6 a 31.17, SESTR/CIPATR (31.4/31.5),
 * capacitacao (31.2.6.1 a 31.2.6.2.1), comunicacao aos trabalhadores
 * (31.3.1.3) e revisao a cada 3 anos (31.3.4). Numeracao e redacao
 * conferidas no texto vigente gov.br/MTE (ver lib/pgrtrModelo.ts).
 *
 * O QUE ESTE GERADOR NAO FAZ
 *
 * Nao inventa vigencia, data de avaliacao, conformidade tematica nem
 * rotina. Estabelecimento rural e frentes, vinculo por prazo determinado
 * ou indeterminado, medidas do item 31.3.5, unidade de saude indicada
 * (31.3.10.1), SESTR/CIPATR constituidos, verificacao tematica com
 * evidencia, data de campo e avaliador, comunicacao aos trabalhadores e
 * medico responsavel nao tem campo proprio no cadastro: saem como
 * pendencia nomeada por alinea/tema na secao 10.3 e o documento sai como
 * MINUTA — nunca "concluido" vazio, nunca paragrafo generico no presente
 * do indicativo.
 */
function montarPgrtr({
  client,
  organization,
  ghes = [],
  risks = [],
  employees = [],
  sectors = [],
  units = [],
  jobs = [],
  chemicalProducts = [],
  machinesEquipment = [],
  trainingRequirements = [],
  examProtocols = [],
  catRecords = [],
  ergonomicAssessments = [],
  technicalProfessionals = [],
  technicalResponsibilities = [],
  pgrActionPlan = [],
  unitId,
  revisao
}: {
  client: Client;
  organization: Organization;
  ghes: any[];
  risks: any[];
  employees: Employee[];
  sectors?: any[];
  units?: any[];
  jobs?: any[];
  chemicalProducts?: any[];
  machinesEquipment?: any[];
  trainingRequirements?: any[];
  examProtocols?: any[];
  catRecords?: any[];
  ergonomicAssessments?: any[];
  technicalProfessionals?: TechnicalProfessional[];
  technicalResponsibilities?: TechnicalResponsibility[];
  /** Colecao pgrActionPlan (lib/planoDeAcao.ts), a mesma do PGR. */
  pgrActionPlan?: PgrActionPlanItem[];
  /** Estabelecimento rural deste PGRTR (subitem 31.3.1: por estabelecimento). */
  unitId?: string;
  /** Revisao registrada no cadastro de documentos (lib/revisaoDocumento.ts). */
  revisao?: RevisaoRegistrada;
}, pendenciasDaMinuta = 0): { doc: jsPDF; pendencias: number; arquivo: string } {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const minuta = pendenciasDaMinuta > 0;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const util = pageWidth - margin * 2;
  const VERDE: [number, number, number] = [5, 150, 105];
  const AMBAR = { textColor: [180, 83, 9] as [number, number, number], fontStyle: 'bold' as const };

  // ------------------------------------------------------------------
  // Apuracao — mesmo recorte do PGR: cliente, e unidade quando escolhida.
  // ------------------------------------------------------------------
  const unidadesDoCliente = (units || []).filter(
    (u: any) => u?.client_id === client.id && u?.status !== 'INACTIVE'
  );
  const estabelecimentoSelecionado = unitId
    ? unidadesDoCliente.find((u: any) => u?.id === unitId) || null
    : null;
  const recortePorUnidade = Boolean(estabelecimentoSelecionado);
  const daUnidade = (registro: any) =>
    !recortePorUnidade || registro?.client_unit_id === unitId;

  const gheDoCliente = (ghes || []).filter(
    (g: any) => (!g?.client_id || g.client_id === client.id) && daUnidade(g)
  );
  const idsDeGhe = new Set(gheDoCliente.map((g: any) => g?.id));
  const riscosDoCliente = (risks || []).filter(
    (r: any) => r?.status !== 'INACTIVE'
      && (idsDeGhe.has(r?.ghe_id) || r?.client_id === client.id) && daUnidade(r)
  );
  const empregados = (employees || []).filter(
    (e: any) => e?.status !== 'DISMISSED' && daUnidade(e)
  );
  const setores = (sectors || []).filter(daUnidade);
  const quimicos = (chemicalProducts || []).filter(
    (q: any) => q?.client_id === client.id && q?.status !== 'INACTIVE' && daUnidade(q)
  );
  const maquinas = (machinesEquipment || []).filter(
    (m: any) => m?.client_id === client.id && m?.status !== 'INACTIVE' && daUnidade(m)
  );
  const matrizCapacitacao = (trainingRequirements || []).filter(
    (t: any) => t?.client_id === client.id && t?.status !== 'INACTIVE' && daUnidade(t)
  );
  const protocolos = (examProtocols || []).filter(
    (p: any) => p?.client_id === client.id && p?.status !== 'INACTIVE'
  );
  const cats = (catRecords || []).filter((c: any) => c?.client_id === client.id);
  const aeps = (ergonomicAssessments || []).filter(
    (a: any) => a?.client_id === client.id && a?.status !== 'INACTIVE'
  );
  const estabelecimento = estabelecimentoSelecionado || unidadesDoCliente[0] || null;
  const multiplasUnidadesSemRecorte = !recortePorUnidade && unidadesDoCliente.length > 1;

  const expostosDoGhe = (gheId: string) =>
    empregados.filter((e: any) => trabalhadorNoGrupo(e, gheId)).length;
  const emissao = dataDeHoje();
  // Revisao a cada 3 anos (31.3.4), ancorada na PRIMEIRA emissao registrada
  // — reemitir o PDF nao reinicia o prazo, e sem emissao registrada nao ha
  // data calculada. Nunca "vigencia do ano corrente".
  const primeiraEmissaoRegistrada = revisao?.historico?.[0]?.data?.slice(0, 10)
    || (revisao && revisao.numero === 0 ? emissao : null);
  const proximaRevisao = primeiraEmissaoRegistrada
    ? somarMesesISO(primeiraEmissaoRegistrada, 36)
    : null;
  const codigoDoDocumento = codigoDeEmissao('PGRTR', client, emissao, revisao);

  const acoes = acoesDoPlano(riscosDoCliente, gheDoCliente, expostosDoGhe, {
    acoes: pgrActionPlan, efetivo: empregados.length, hoje: emissao
  });
  const aceitas = acoes.filter((a) => a.aceita);
  const acaoNoPlanoDoRisco = (r: any): string => {
    const doRisco = acoes.filter((a) => a.risco === r);
    if (doRisco.length === 0) return 'não consta do plano';
    return doRisco.some((a) => a.aceita)
      ? doRisco.map((a) => `${a.numero} — ${a.status}`).join('; ')
      : `${doRisco.map((a) => a.numero).join(', ')} — sem ação aceita (pendência na seção 5)`;
  };

  const pendencias: Array<{ secao: string; texto: string }> = [];
  const pendente = (secao: string, texto: string) => {
    pendencias.push({ secao, texto });
    return `PENDENTE — ${texto}`;
  };

  const assinatura = assinaturaDoCliente(
    'PGR_RESP', client, organization, emissao, technicalProfessionals, technicalResponsibilities
  );
  if (assinatura.pendencia) pendente('1', assinatura.pendencia);
  if (unitId && !estabelecimentoSelecionado) {
    pendente('1', 'Estabelecimento selecionado para este PGRTR não encontrado entre as unidades ativas do cliente: nenhum recorte por unidade foi aplicado.');
  }
  // Medico responsavel pela saude ocupacional (31.3.6 a 31.3.12): papel
  // PCMSO_COORD atribuido ao cliente, ou o medico geral da organizacao.
  const medico = assinaturaDoCliente(
    'PCMSO_COORD', client, organization, emissao, technicalProfessionals, technicalResponsibilities
  );

  // ------------------------------------------------------------------
  // Auxiliares de desenho (os mesmos do PGR enxuto)
  // ------------------------------------------------------------------
  let curY = 0;
  const novaPagina = () => {
    doc.addPage();
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 16, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text(minuta ? 'MINUTA DE PGRTR — COM PENDÊNCIAS (SEÇÃO 10.3)' : 'PGRTR — PROGRAMA DE GERENCIAMENTO DE RISCOS NO TRABALHO RURAL', margin, 10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(`${client.trade_name || client.legal_name || ''} · ${codigoDoDocumento}`, pageWidth - margin, 10, { align: 'right' });
    doc.setFillColor(...VERDE);
    doc.rect(0, 16, pageWidth, 1, 'F');
    doc.setTextColor(15, 23, 42);
    curY = 22;
  };
  const garantirEspaco = (mm: number) => {
    if (pageHeight - 18 - curY < mm) novaPagina();
  };
  const tabela = (opcoes: any) => {
    autoTable(doc, {
      startY: curY,
      margin: { left: margin, right: margin, top: 22 },
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 1.8, overflow: 'linebreak' },
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold' },
      ...opcoes
    });
    curY = (doc as any).lastAutoTable.finalY + 4;
  };
  const secao = (texto: string) => {
    garantirEspaco(24);
    tabela({
      head: [[{ content: texto, styles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5, cellPadding: 2.4 } }]],
      body: []
    });
  };
  const paragrafo = (texto: string, tamanho = 7.2) => {
    garantirEspaco(14);
    tabela({ body: [[{ content: texto, styles: { fontSize: tamanho, cellPadding: 2.2, fillColor: [248, 250, 252] } }]] });
  };
  const lista = (itens: string[], numerada = false) =>
    paragrafo(itens.map((t, i) => `${numerada ? `${i + 1}. ` : '• '}${t}`).join('\n'));
  const duasColunas = (titulo: string, linhas: Array<[string, string]>) => {
    garantirEspaco(20);
    tabela({
      head: [[{ content: titulo, colSpan: 2, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }]],
      body: linhas.map(([a, b]) => [
        { content: a, styles: { fontStyle: 'bold', cellWidth: util * 0.34 } },
        { content: b }
      ])
    });
  };
  const temMedicao = (r: any) => {
    const v = String(r?.measured_value ?? '').trim().replace(',', '.');
    if (v === '') return false;
    const n = Number(v);
    return !(Number.isFinite(n) && n === 0);
  };

  // ==================================================================
  // CAPA
  // ==================================================================
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 46, 'F');
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('ELABORADO POR', margin, 13);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(organization.name || 'PREVSAFE SST', margin, 21);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  if (organization.document_number) doc.text(`CNPJ ${organization.document_number}`, margin, 27);
  doc.text(`Emitido em ${formatDate(emissao)}`, pageWidth - margin, 27, { align: 'right' });
  doc.setFillColor(...VERDE);
  doc.rect(0, 46, pageWidth, 3, 'F');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('PROGRAMA DE GERENCIAMENTO', pageWidth / 2, 76, { align: 'center' });
  doc.text('DE RISCOS NO TRABALHO RURAL', pageWidth / 2, 87, { align: 'center' });
  doc.setFontSize(40);
  doc.setTextColor(...VERDE);
  doc.text('PGRTR', pageWidth / 2, 106, { align: 'center' });
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(PGRTR_NORMA_DE_REGENCIA, pageWidth / 2, 117, { align: 'center', maxWidth: util });
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`${client.legal_name || client.trade_name || ''}`, pageWidth / 2, 166, { align: 'center', maxWidth: util });
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(
    estabelecimento?.name || ((client.trade_name && client.trade_name !== client.legal_name) ? client.trade_name : ''),
    pageWidth / 2, 173, { align: 'center', maxWidth: util }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(clientDocumentLine(client), pageWidth / 2, 180, { align: 'center' });
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(pageWidth / 2 - 30, 190, pageWidth / 2 + 30, 190);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`Emitido em ${formatDate(emissao)}`, pageWidth / 2, 198, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(codigoDoDocumento, pageWidth / 2, 204, { align: 'center' });
  doc.text(
    proximaRevisao
      ? `Revisão periódica (subitem 31.3.4): até ${formatDate(proximaRevisao)}`
      : 'Revisão periódica (subitem 31.3.4): não registrada (seção 10.1)',
    pageWidth / 2, 210, { align: 'center' }
  );
  doc.setFontSize(7.5);
  doc.text(
    revisao
      ? `${rotuloDaRevisao(revisao.numero)} — emissão registrada no cadastro de documentos.`
      : 'Revisão não controlada pelo sistema — confira o histórico de emissões.',
    pageWidth / 2, 216, { align: 'center', maxWidth: util }
  );
  if (minuta) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(180, 83, 9);
    doc.text(
      `MINUTA — ${pendenciasDaMinuta} pendência(s) na seção 10.3. Não entregar como PGRTR concluído.`,
      pageWidth / 2, 226, { align: 'center', maxWidth: util }
    );
  }

  // ==================================================================
  // 1. IDENTIFICACAO DO ESTABELECIMENTO RURAL (31.3.1)
  // ==================================================================
  novaPagina();
  secao('1. IDENTIFICAÇÃO DO ESTABELECIMENTO RURAL (subitem 31.3.1)');
  const localizacao = [
    estabelecimento?.address || client.address,
    (estabelecimento?.city || client.city)
      && `${estabelecimento?.city || client.city}/${estabelecimento?.state || client.state || ''}`
  ].filter(Boolean).join(' — ');
  duasColunas('1.1 Empregador rural ou equiparado e estabelecimento', [
    ['Empregador rural ou equiparado', client.legal_name || client.trade_name || NAO_INFORMADO],
    ['CNPJ / CAEPF', estabelecimento?.document_number?.trim()
      ? `${estabelecimento.document_number} (estabelecimento)`
      : clientDocumentLine(client)],
    ['Estabelecimento rural', multiplasUnidadesSemRecorte
      ? pendente('1', `MÚLTIPLOS estabelecimentos cadastrados (${unidadesDoCliente.length}) sem recorte por unidade: o PGRTR é por estabelecimento rural (subitem 31.3.1). Selecione o estabelecimento na tela geradora e emita um PGRTR por estabelecimento; este documento mistura os dados de todos.`)
      : (estabelecimento?.name
        || pendente('1', 'Nenhum estabelecimento cadastrado em Hierarquia > Estabelecimentos: sem ele não há estabelecimento rural identificado para este PGRTR (subitem 31.3.1).'))],
    ['Localização', localizacao
      || pendente('1', 'Localização do estabelecimento rural não cadastrada (endereço, município/UF).')],
    ['Atividades rurais (subitem 31.2.1)', `${cnaeLine(client)}${estabelecimento?.cnae_description?.trim() ? ` — ${estabelecimento.cnae_description.trim()}` : ''}. O enquadramento na NR-31 (agricultura, pecuária, silvicultura, exploração florestal e aquicultura) é decisão do responsável técnico ao assinar; este documento não o presume pelo CNAE.`],
    ['Trabalhadores no estabelecimento', `${empregados.length} trabalhador(es) cadastrado(s)${recortePorUnidade ? ' neste estabelecimento' : ' no cliente (sem recorte por estabelecimento)'}. ` +
      pendente('1', 'O cadastro não distingue contrato por prazo determinado de indeterminado, nem frentes de trabalho: o número por vínculo — que decide SESTR (31.4.6), CIPATR (31.5.2) e a ferramenta do subitem 31.3.1.1 — não consta deste documento.')],
    ['Frentes de trabalho', estabelecimento?.external_work_fronts?.trim()
      || pendente('1', 'Frentes de trabalho não cadastradas (Hierarquia > Estabelecimentos): sem elas não se sabe onde cada grupo trabalha, nem onde ficam material de primeiros socorros e pessoa treinada nas frentes com 10 ou mais trabalhadores (subitem 31.3.9.1).')],
    ['Turnos de trabalho', estabelecimento?.work_shifts_description?.trim() || NAO_INFORMADO],
    ['Terceirizados no local', estabelecimento?.outsourced_worker_count?.trim() || NAO_INFORMADO]
  ]);
  duasColunas('1.2 Documento, elaboração e responsáveis', [
    ['Código do documento', codigoDoDocumento],
    ['Revisão', textoDaRevisao(revisao)],
    ['Data de emissão', `${formatDate(emissao)} (data em que este PDF foi gerado; não é, por si, a data de elaboração, de avaliação de campo nem de revisão do conteúdo)`],
    ['Data de elaboração / última revisão', primeiraEmissaoRegistrada
      ? `Primeira emissão registrada em ${formatDate(primeiraEmissaoRegistrada)}; a data da última revisão da avaliação não está registrada (seção 10.1)`
      : pendente('1', 'Data de elaboração e da última revisão não registradas: sem emissão no cadastro de documentos, este PGRTR não tem data de elaboração que o sustente.')],
    ['Próxima revisão periódica', proximaRevisao
      ? `Até ${formatDate(proximaRevisao)} — 3 anos da primeira emissão registrada (${formatDate(primeiraEmissaoRegistrada as string)}), subitem 31.3.4; reemitir o PDF não reinicia o prazo`
      : 'Não calculada: sem emissão registrada (seção 10.1)'],
    ['Composição (subitem 31.3.3.2)', `Inventário de riscos ocupacionais (seção 4): ${riscosDoCliente.length} registro(s) · Plano de ação (seção 5): ${aceitas.length} ação(ões) aceita(s)`],
    ['Elaborador / responsável técnico', assinatura.linha],
    ['Responsável legal pelo empregador', estabelecimento?.legal_representative?.trim()
      || pendente('1', 'Responsável legal pelo empregador rural não cadastrado (Hierarquia > Estabelecimentos): é quem assina pela organização na seção 10.4.')],
    ['Ferramenta de avaliação da SEPRT (31.3.1.1)', 'Não consta uso de ferramenta de avaliação de risco disponibilizada pela SEPRT neste documento; se for usada (até 50 empregados por estabelecimento), registre qual e anexe o relatório — o uso não desobriga das demais disposições da NR-31 (subitem 31.3.1.2).']
  ]);

  // ==================================================================
  // 2. CRITERIOS (31.3.3.2.1 "f"; parametros NR-09, 31.3.3.1)
  // ==================================================================
  novaPagina();
  secao('2. CRITÉRIOS DE AVALIAÇÃO E TOMADA DE DECISÃO (alínea "f" do subitem 31.3.3.2.1)');
  paragrafo(
    'Nível de risco = severidade (S, 1 a 5) x probabilidade (P, 1 a 5), com gradações por tipo ' +
    'de perigo. Os critérios são os mesmos adotados no PGR desta organização (lib/pgrModelo.ts), ' +
    'reaproveitados e declarados aqui porque a NR-31 pede os critérios adotados (alínea "f" do ' +
    'subitem 31.3.3.2.1) e não fixa matriz própria. Os parâmetros de avaliação das exposições a ' +
    'agentes físicos, químicos e biológicos seguem os Anexos da NR-09 (subitem 31.3.3.1). ' +
    'Critério que não for o aplicado na avaliação deve ser corrigido antes da assinatura.'
  );
  paragrafo(
    pendente('2', 'Levantamento preliminar de perigos (alínea "a" do subitem 31.3.3) sem registro no sistema: não constam data de realização, responsáveis, perigos eliminados e riscos evidentes com medidas imediatas. Registre a realização e anexe a evidência a este PGRTR.'),
    7
  );
  secao('2.1 Gradação da severidade');
  paragrafo(PGR_SEVERIDADE_CABECALHO.replace('subitem 1.5.4.4.4.1', 'critério adotado'));
  tabela({
    head: [['S', 'Grau', 'Acidentes', 'Físicos, químicos e biológicos', 'Ergonômicos e psicossociais']],
    body: PGR_SEVERIDADE.map((l) => [...l]),
    columnStyles: { 0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' }, 1: { cellWidth: util * 0.15 } },
    styles: { fontSize: 6.2, cellPadding: 1.4, overflow: 'linebreak' }
  });
  secao('2.2 Gradação da probabilidade');
  lista(PGR_PROBABILIDADE_REGRAS.map((r) => r.replace(', conforme subitem 1.5.4.4.5.1 e Manual do GRO do MTE', '')), true);
  garantirEspaco(40);
  tabela({
    head: [[{ content: 'Agentes físicos e químicos (NA = nível de ação; LEO = limite de exposição — Anexos da NR-09, subitem 31.3.3.1)', colSpan: 3, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' } }],
      ['P', 'Critério quantitativo', 'Critério qualitativo']],
    body: PGR_PROBABILIDADE_FISICO_QUIMICO.map((l) => [...l]),
    columnStyles: { 0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' } },
    styles: { fontSize: 6.4, cellPadding: 1.4, overflow: 'linebreak' }
  });
  paragrafo(PGR_PROBABILIDADE_REFERENCIAS, 6.2);
  garantirEspaco(36);
  tabela({
    head: [[{ content: 'Agentes biológicos', colSpan: 2, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' } }], ['P', 'Critério']],
    body: PGR_PROBABILIDADE_BIOLOGICO.map((l) => [...l]),
    columnStyles: { 0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' } },
    styles: { fontSize: 6.4, cellPadding: 1.4, overflow: 'linebreak' }
  });
  garantirEspaco(36);
  tabela({
    head: [[{ content: 'Acidentes (exposição ao perigo + eficácia das medidas)', colSpan: 3, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' } }],
      ['P', 'Exposição', 'Medidas existentes']],
    body: PGR_PROBABILIDADE_ACIDENTE.map((l) => [...l]),
    columnStyles: { 0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' } },
    styles: { fontSize: 6.4, cellPadding: 1.4, overflow: 'linebreak' }
  });
  garantirEspaco(40);
  tabela({
    head: [[{ content: 'Aspectos ergonômicos (duração x intensidade + eficácia; avaliação nos termos do item 31.8)', colSpan: 4, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' } }],
      ['P', 'Duração da exigência', 'Intensidade', 'Medidas existentes']],
    body: PGR_PROBABILIDADE_ERGONOMICO.map((l) => [...l]),
    columnStyles: { 0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' } },
    styles: { fontSize: 6.4, cellPadding: 1.4, overflow: 'linebreak' }
  });
  garantirEspaco(50);
  secao('2.3 Matriz de risco, classificação e decisão');
  const matriz = matrizDoModelo();
  tabela({
    head: [['S \\ P', 'P1', 'P2', 'P3', 'P4', 'P5']],
    body: matriz.map((linha) => [
      { content: `S${linha.severidade}`, styles: { fontStyle: 'bold', fillColor: [241, 245, 249] } },
      ...linha.celulas.map((c) => ({ content: `${c.score} ${c.rotulo}`, styles: { halign: 'center' as const } }))
    ]),
    styles: { fontSize: 7, cellPadding: 2, overflow: 'linebreak' }
  });
  paragrafo('Faixas: ' + FAIXAS_DO_MODELO.map((f) => `${f.rotulo} ${f.de}–${f.ate}`).join('; ') + '.', 7);
  tabela({
    head: [['Nível', 'Classificação', 'Decisão', 'Prazo máximo']],
    body: (['MUITO_ALTO', 'ALTO', 'MEDIO', 'BAIXO'] as const).map((n) => {
      const d = DECISAO_POR_NIVEL[n];
      return [d.rotulo, d.classificacao, d.decisao, d.prazo];
    }),
    columnStyles: { 0: { cellWidth: util * 0.13, fontStyle: 'bold' }, 3: { cellWidth: util * 0.2 } },
    styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
  });
  lista(PGR_REGRAS_DE_DECISAO.map((r) => r
    .replace(' (subitem 1.5.5.2.1.1)', '')
    .replace(' (item 1.4.3)', ' (subitem 31.2.5.1 da NR-31)')));

  // ==================================================================
  // 3. CARACTERIZACAO (31.3.3.2.1 "a" e "b")
  // ==================================================================
  novaPagina();
  secao('3. CARACTERIZAÇÃO DE PROCESSOS, AMBIENTES, ATIVIDADES E GRUPOS (alíneas "a" e "b" do subitem 31.3.3.2.1)');
  duasColunas('3.1 Estabelecimento rural', [
    ['Estabelecimento', estabelecimento?.name || NAO_INFORMADO],
    ...(estabelecimento?.buildings_description?.trim()
      ? [['Edificações', estabelecimento.buildings_description.trim()] as [string, string]] : []),
    ...(estabelecimento?.utilities_description?.trim()
      ? [['Utilidades', estabelecimento.utilities_description.trim()] as [string, string]] : []),
    ['Entorno', estabelecimento?.external_hazards?.trim()
      || pendente('3', 'Entorno do estabelecimento rural não cadastrado (vias, vizinhança, áreas alagáveis, linhas de energia): complete em Hierarquia > Estabelecimentos.')],
    ['Sazonalidade e trabalho a céu aberto', pendente('3', 'Sazonalidade das atividades e frentes a céu aberto sem registro no sistema: são fato do local a caracterizar (alíneas "a" e "b"), não item citado de memória. Registre culturas/safras, períodos de pico e onde o trabalho é a céu aberto.')]
  ]);
  secao('3.2 Processos e ambientes de trabalho');
  tabela({
    head: [['Setor / ambiente', 'Descrição física', 'Processo e etapas']],
    body: setores.length > 0
      ? setores.map((st: any) => [
          st?.name || 'Setor sem nome',
          [st?.environment_label || nomeDoAmbiente([], null, st?.environment_type), st?.building_features?.trim()]
            .filter(Boolean).join(' — ')
            || pendente('3', `Características do setor "${st?.name || 's/ nome'}" não preenchidas (Hierarquia > Setores).`),
          st?.description?.trim()
            || pendente('3', `Descrição do setor e processos de "${st?.name || 's/ nome'}" não preenchida (Hierarquia > Setores).`)
        ])
      : [[{
          content: pendente('3', 'Nenhum setor cadastrado: a caracterização dos processos e ambientes (alínea "a" do subitem 31.3.3.2.1) não pode ser emitida.'),
          colSpan: 3, styles: AMBAR
        }]],
    styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
  });
  secao('3.3 Atividades e grupos de trabalhadores expostos');
  tabela({
    head: [['Grupo (GHE)', 'Setor', 'Funções / cargos', 'Nº expostos', 'Jornada', 'Atividades']],
    body: gheDoCliente.length > 0
      ? gheDoCliente.map((g: any) => {
          const nomesSetores = setores
            .filter((st: any) => (g?.sector_ids || []).includes(st?.id))
            .map((st: any) => st?.name).filter(Boolean).join(', ');
          const nomesCargos = (jobs || [])
            .filter((j: any) => (g?.job_ids || []).includes(j?.id))
            .map((j: any) => j?.name).filter(Boolean).join(', ');
          return [
            `${g?.name || 'Grupo sem nome'}${g?.code ? ` (${g.code})` : ''}`,
            nomesSetores || g?.sector_name || 'não registrado',
            nomesCargos || 'não registrado',
            String(expostosDoGhe(g?.id)),
            g?.work_schedule_description?.trim() || 'não registrada',
            g?.environment_description?.trim() || g?.description?.trim()
              || pendente('3', `Atividades do grupo "${g?.name || 's/ nome'}" não descritas (alínea "b" do subitem 31.3.3.2.1).`)
          ];
        })
      : [[{
          content: pendente('3', 'Nenhum grupo de trabalhadores (GHE) cadastrado: sem grupo não há a quem atribuir os perigos do inventário (alínea "c" do subitem 31.3.3.2.1).'),
          colSpan: 6, styles: AMBAR
        }]],
    styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak' }
  });

  // ==================================================================
  // 4. INVENTARIO (31.3.3.2.1 "c" a "e"; tipos do 31.3.2)
  // ==================================================================
  novaPagina();
  secao('4. INVENTÁRIO DE RISCOS OCUPACIONAIS (alíneas "c" a "e" do subitem 31.3.3.2.1)');
  const cobertura = coberturaDosTipos(riscosDoCliente);
  tabela({
    head: [['Tipo contemplado (subitem 31.3.2)', 'Registros no inventário', 'Situação']],
    body: cobertura.map((c) => [
      c.rotulo,
      String(c.registros),
      c.registros > 0
        ? 'Perigo(s) inventariado(s) na seção 4.1'
        : pendente('4', `${c.rotulo}: nenhum perigo inventariado. Tipo sem perigo exige declaração fundamentada de inexistência, assinada por quem avaliou, ou o levantamento do perigo — silêncio não é declaração (subitem 31.3.2).`)
    ]),
    columnStyles: { 0: { cellWidth: util * 0.3, fontStyle: 'bold' }, 1: { cellWidth: 24, halign: 'center' } },
    styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
  });
  const foraDosTipos = riscosDoCliente.filter((r: any) => !tipoDoRiscoNR31(r?.risk_category));
  if (foraDosTipos.length > 0) {
    paragrafo(
      `${foraDosTipos.length} registro(s) do inventário com categoria fora dos cinco tipos do subitem 31.3.2 ` +
      `(${foraDosTipos.map((r: any) => r?.agent_name || 's/ nome').join(', ')}): não contam como cobertura de tipo nenhum.`,
      6.8
    );
  }

  secao('4.1 Registros do inventário');
  if (riscosDoCliente.length === 0) {
    paragrafo(
      pendente('4', 'Inventário vazio: nenhum perigo cadastrado para este estabelecimento rural. Sem inventário e plano de ação não há PGRTR (subitem 31.3.3.2). Levante os perigos em campo antes de emitir este documento como concluído.'),
      8
    );
  } else {
    const semDataOuAvaliador: string[] = [];
    const semJustificativa: string[] = [];
    const semMedidaAdministrativa: string[] = [];
    const semMedidaImplementada: string[] = [];
    riscosDoCliente.forEach((r: any, indice: number) => {
      const ghe = gheDoCliente.find((g: any) => g?.id === r?.ghe_id);
      const codigoDoRisco = `R-${ghe?.code || 'SEM-GHE'}-${String(indice + 1).padStart(2, '0')}`;
      const classificado = classificarRisco(r?.severity, r?.probability);
      const nivel = classificado
        ? `${classificado.score} — ${classificado.rotulo} — ${classificado.classificacao}`
        : pendente('4', `Risco "${r?.agent_name || 's/ nome'}" sem severidade e probabilidade avaliadas: não há classificação para o plano de ação (alínea "e" do subitem 31.3.3.2.1).`);
      const setorDoRisco = setores.find((st: any) => st?.id === r?.sector_id)?.name
        || setores.filter((st: any) => (ghe?.sector_ids || []).includes(st?.id))
          .map((st: any) => st?.name).filter(Boolean).join(', ')
        || ghe?.sector_name || '';
      const atividade = ghe?.environment_description?.trim()
        || (jobs || []).find((j: any) => j?.id === r?.job_id)?.name || '';
      const medidaAdministrativa = String(
        r?.administrative_measures || r?.administrative_measure || r?.control_measures || ''
      ).trim();
      const fundamentacaoSemMedidaAdministrativa = textoDoCampoGestao(
        r?.administrative_measures_na_reason
      );
      if (!medidaAdministrativaCompleta(r)) semMedidaAdministrativa.push(codigoDoRisco);
      const medidas = [
        r?.epc_implemented ? `Proteção coletiva: ${r?.epc_description?.trim() || 'descrição não informada'}` : '',
        r?.epc_implemented && !r?.epc_effective ? '(eficácia ainda não verificada)' : '',
        medidaAdministrativa ? `Administrativa / organização do trabalho: ${medidaAdministrativa}` : '',
        fundamentacaoSemMedidaAdministrativa
          ? `Administrativa / organização do trabalho: não aplicável — fundamentação: ${fundamentacaoSemMedidaAdministrativa}`
          : '',
        r?.epi_required
          ? `EPI: ${(r?.epis || []).map((e: any) => `${e?.epi_name || 's/ nome'}${e?.ca_number ? ` (CA ${e.ca_number})` : ''}`).join('; ') || 'exigido, sem EPI cadastrado'}`
          : ''
      ].filter(Boolean).join('\n');
      if (!medidas) semMedidaImplementada.push(codigoDoRisco);
      const monitoramento = [
        r?.evaluation_type ? `Tipo: ${r.evaluation_type}` : '',
        temMedicao(r) ? `Resultado: ${r.measured_value} ${r?.measurement_unit || ''}`.trim() : '',
        r?.measurement_methodology ? `Método: ${r.measurement_methodology}` : '',
        r?.action_level ? `NA: ${r.action_level}` : '',
        r?.tolerance_limit ? `LEO: ${r.tolerance_limit}` : ''
      ].filter(Boolean).join('\n');
      const dataDaAvaliacao = String(r?.evaluation_date || r?.assessment_date || '').trim();
      const avaliador = String(r?.evaluated_by || r?.assessor || '').trim();
      if (!dataDaAvaliacao || !avaliador) semDataOuAvaliador.push(codigoDoRisco);
      const justificativaSeveridade = textoDoCampoGestao(r?.severity_justification);
      const justificativaProbabilidade = textoDoCampoGestao(r?.probability_justification);
      const justificativa = [
        justificativaSeveridade ? `S: ${justificativaSeveridade}` : '',
        justificativaProbabilidade ? `P: ${justificativaProbabilidade}` : ''
      ].filter(Boolean).join('\n');
      // Exige as duas: uma so deixa o outro eixo sem o porque da graduacao.
      if (!justificativaDoRiscoCompleta(r)) semJustificativa.push(codigoDoRisco);
      const justificativaImpressa = justificativaDoRiscoCompleta(r)
        ? `\nJustificativa: ${justificativa}`
        : justificativa
          ? `\nJustificativa incompleta: ${justificativa}\nFalta a justificativa de ${justificativaSeveridade ? 'probabilidade (P)' : 'severidade (S)'}`
          : '\nJustificativa individual: não registrada';
      garantirEspaco(64);
      tabela({
        head: [[{
          content: `${codigoDoRisco} · ${r?.agent_name || 'Perigo não identificado'}`,
          colSpan: 2,
          styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 }
        }]],
        body: [
          ['Grupo e atividade', [
            `${ghe?.name || 'GHE não vinculado'}${ghe?.code ? ` (${ghe.code})` : ''}`,
            setorDoRisco ? `Setor/ambiente: ${setorDoRisco}` : 'Setor/ambiente: não registrado',
            atividade ? `Atividade: ${atividade}` : 'Atividade: não registrada'
          ].join('\n')],
          ['Situação operacional',
            descreverSituacao(r?.operational_situation, r?.operational_situation_note)
              || pendente('4', `Situação operacional (rotineira, não rotineira ou emergência) do risco "${r?.agent_name || ''}" não registrada.`)],
          ['Tipo (subitem 31.3.2)', r?.risk_category || 'não informado'],
          ['Perigo, fonte ou circunstância', r?.generating_source?.trim()
            || pendente('4', `Fonte ou circunstância do perigo "${r?.agent_name || ''}" não descrita (alínea "c" do subitem 31.3.3.2.1).`)],
          ['Possíveis lesões ou agravos', r?.health_effects?.trim()
            || pendente('4', `Possíveis lesões ou agravos do risco "${r?.agent_name || ''}" não descritos (alínea "c").`)],
          ['Nº de expostos', String(expostosDoGhe(r?.ghe_id))],
          ['Medidas de prevenção implementadas', medidas || 'Nenhuma medida de controle registrada'],
          ['Caracterização da exposição', r?.propagation_path?.trim()
            || pendente('4', `Caracterização da exposição do risco "${r?.agent_name || ''}" não registrada.`)],
          ['Análise preliminar / monitoramento (alínea "d")', monitoramento
            || pendente('4', `Dados de análise preliminar ou monitoramento do risco "${r?.agent_name || ''}" não registrados: método, resultado e nível de ação quando aplicável, pelos Anexos da NR-09 (subitem 31.3.3.1).`)],
          ['Severidade (S) e probabilidade (P)',
            classificado
              ? `S${classificado.severidade} x P${classificado.probabilidade} (critérios na seção 2)`
                + justificativaImpressa
              : 'não avaliadas'],
          ['Avaliação e classificação (alínea "e")', nivel],
          ['Data e avaliador', [
            dataDaAvaliacao ? `Data da avaliação: ${formatDate(dataDaAvaliacao.slice(0, 10))}` : 'Data da avaliação: não registrada',
            avaliador ? `Avaliador: ${avaliador}` : 'Avaliador: não registrado',
            r?.created_at ? `Registro no cadastro: criado em ${formatDate(String(r.created_at).slice(0, 10))} (data do cadastro, não da avaliação de campo)` : ''
          ].filter(Boolean).join('\n')],
          ['Ação no plano (seção 5)', acaoNoPlanoDoRisco(r)]
        ].map(([a, b]) => [
          { content: a, styles: { fontStyle: 'bold' as const, cellWidth: util * 0.28 } },
          { content: b }
        ]),
        styles: { fontSize: 6.4, cellPadding: 1.4, overflow: 'linebreak' }
      });
    });
    if (semDataOuAvaliador.length > 0) {
      pendente('4', `${semDataOuAvaliador.length} de ${riscosDoCliente.length} registro(s) do inventário sem data da avaliação e/ou avaliador (${semDataOuAvaliador.join(', ')}): preencha a data da avaliação de campo e quem avaliou em ${ONDE_PREENCHER_RISCO}. A data de emissão deste PDF não é a data da avaliação.`);
    }
    if (semJustificativa.length > 0) {
      pendente('4', `${semJustificativa.length} de ${riscosDoCliente.length} registro(s) sem justificativa individual completa de severidade e probabilidade (${semJustificativa.join(', ')}): a justificativa exige as duas, S e P, e não só uma delas. Preencha em ${ONDE_PREENCHER_RISCO}.`);
    }
    if (semMedidaAdministrativa.length > 0) {
      pendente('4', `${semMedidaAdministrativa.length} de ${riscosDoCliente.length} registro(s) sem medida administrativa ou de organização do trabalho e sem fundamentação de não aplicação (${semMedidaAdministrativa.join(', ')}): registre a medida, ou a fundamentação de não se aplicar nenhuma, em ${ONDE_PREENCHER_RISCO}.`);
    }
    if (semMedidaImplementada.length > 0) {
      pendente('4', `${semMedidaImplementada.length} registro(s) sem nenhuma medida de controle registrada (${semMedidaImplementada.join(', ')}): se a medida existe, cadastre-a; se não existe, a ação aceita do plano (seção 5) é o registro da decisão.`);
    }
  }
  secao('4.2 Monitoramento e ergonomia (alínea "d" do subitem 31.3.3.2.1)');
  const comMedicao = riscosDoCliente.filter(temMedicao);
  paragrafo(
    comMedicao.length > 0
      ? `${comMedicao.length} avaliação(ões) quantitativa(s) registrada(s) no inventário (seção 4.1), com método, resultado e NA/LEO quando cadastrados.`
      : 'Nenhuma avaliação quantitativa registrada no inventário deste estabelecimento.',
    7
  );
  paragrafo(
    aeps.length > 0
      ? `Avaliação ergonômica registrada: ${aeps.map((a: any) => `${a?.situation_name || 'situação sem nome'}${a?.assessment_date ? ` (${formatDate(String(a.assessment_date).slice(0, 10))})` : ''}`).join('; ')}. Resultado detalhado no documento de avaliação ergonômica; aqui consta a existência e a data.`
      : pendente('4', 'Nenhum resultado de avaliação de ergonomia registrado (item 31.8 da NR-31, alínea "d" do subitem 31.3.3.2.1): avalie as situações de trabalho e registre método, data e avaliador.'),
    7
  );

  // ==================================================================
  // 5. PLANO DE ACAO (31.3.3 "c"/"d"; 31.3.3.2 "b")
  // ==================================================================
  novaPagina();
  secao('5. PLANO DE AÇÃO (alínea "b" do subitem 31.3.3.2)');
  paragrafo(
    'Compõe o plano somente a ação aceita, com cronograma, responsável e acompanhamento ' +
    'definidos por quem a aceitou (alíneas "c" e "e" do subitem 31.3.3). A implementação segue ' +
    'a ordem de prioridade da alínea "d" do subitem 31.3.3: I eliminação dos fatores de risco; ' +
    'II minimização e controle com proteção coletiva; III medidas administrativas ou de ' +
    'organização do trabalho; IV proteção individual. Sugestão não aceita aparece marcada como ' +
    'sugestão, sem responsável nem prazo, e como pendência na seção 10.3 — sugestão não é plano.'
  );
  const pendenteNaCelula = (content: string) => ({ content, styles: AMBAR });
  const linhaDoQuadro = (a: AcaoDoPlano) => {
    const risco = [
      a.risco?.agent_name || 'Perigo não identificado',
      a.classificado ? `${a.classificado.rotulo} (${a.classificado.score})` : 'não classificado'
    ].join('\n');
    const marca = a.aceita ? '' : a.registro ? 'Sugestão não aceita: ' : 'Ação não definida — sugestão do sistema: ';
    const medida = `${marca}${a.medida}\n${a.hierarquia} · ${a.tipo}`;
    if (!a.aceita) {
      return [a.numero, risco, String(a.expostos), medida,
        pendenteNaCelula('PENDENTE — a definir no aceite'),
        pendenteNaCelula('PENDENTE — a definir no aceite'),
        pendenteNaCelula(a.status)];
    }
    const prazo = dataBR(a.prazo);
    const responsavelEPrazo = `${a.responsavel || 'PENDENTE — responsável'}\n${prazo || 'PENDENTE — prazo'}`;
    const acompanhamento = `${a.acompanhamento || 'PENDENTE — acompanhamento'}\nAferição: ${a.afericao || 'PENDENTE'}`;
    const status = a.faltas.length > 0 ? `${a.status}\nCom pendência (seção 10.3)` : a.status;
    return [a.numero, risco, String(a.expostos), medida,
      a.responsavel && prazo ? responsavelEPrazo : pendenteNaCelula(responsavelEPrazo),
      a.acompanhamento && a.afericao ? acompanhamento : pendenteNaCelula(acompanhamento),
      a.atrasada || a.faltas.length > 0 ? pendenteNaCelula(status) : status];
  };
  tabela({
    head: [['Nº', 'Risco · nível', 'Exp.', 'Medida · prioridade (31.3.3, "d") · tipo', 'Responsável · cronograma', 'Acompanhamento · aferição', 'Status']],
    body: acoes.length > 0
      ? acoes.map(linhaDoQuadro)
      : [[{
          content: pendente('5', 'Plano de ação vazio: sem inventário não há plano, e sem os dois não há PGRTR (subitem 31.3.3.2).'),
          colSpan: 7, styles: AMBAR
        }]],
    columnStyles: {
      0: { cellWidth: 19 }, 1: { cellWidth: util * 0.17 }, 2: { cellWidth: 8, halign: 'center' },
      4: { cellWidth: util * 0.14 }, 6: { cellWidth: util * 0.11 }
    },
    styles: { fontSize: 5.8, cellPadding: 1.2, overflow: 'linebreak' }
  });
  const semAceite = acoes.filter((a) => !a.aceita);
  if (semAceite.length > 0) {
    pendente('5',
      `${new Set(semAceite.map((a) => a.id)).size} risco(s) do inventário sem ação aceita no plano ` +
      `(${semAceite.map((a) => a.numero).join(', ')}). Cada risco precisa de medida aceita, com ` +
      'cronograma, responsável e acompanhamento (alíneas "c" e "e" do subitem 31.3.3).');
  }
  aceitas.filter((a) => a.faltas.length > 0).forEach((a) => {
    pendente('5', `Ação ${a.numero}: ${a.faltas.join('; ')}.`);
  });
  if (acoes.length > 0) {
    paragrafo(
      `Situação do plano na emissão (${formatDate(emissao)}): ${aceitas.length} ação(ões) aceita(s), ` +
      `${aceitas.filter((a) => a.atrasada).length} atrasada(s); ` +
      `${new Set(semAceite.map((a) => a.id)).size} de ${riscosDoCliente.length} risco(s) sem ação aceita. ` +
      PGR_STATUS_DO_PLANO.replace('seção 5.2', 'seção 5'),
      6.8
    );
  }
  const concluidas = aceitas.filter(
    (a) => a.registro?.status === 'CONCLUIDA' || a.registro?.status === 'EFICACIA_VERIFICADA'
  );
  secao('5.1 Registro da implementação e do acompanhamento (alínea "e" do subitem 31.3.3)');
  if (concluidas.length === 0) {
    paragrafo('Nenhuma ação do plano concluída até a emissão.', 7);
  } else {
    tabela({
      head: [['Nº', 'Medida', 'Conclusão · evidência', 'Aferição da eficácia']],
      body: concluidas.map((a) => {
        const r = a.registro as PgrActionPlanItem;
        const conclusao = `${dataBR(r.completed_at) || 'PENDENTE — data'}\n${String(r.evidence || '').trim() || 'PENDENTE — evidência'}`;
        const afericao = r.status === 'EFICACIA_VERIFICADA'
          ? `${dataBR(r.effectiveness_checked_at) || 'PENDENTE — data'}: ${String(r.effectiveness_result || '').trim() || 'PENDENTE — resultado'}`
          : 'Não aferida até a emissão.';
        return [a.numero, a.medida, conclusao, afericao];
      }),
      styles: { fontSize: 6.2, cellPadding: 1.3, overflow: 'linebreak' }
    });
  }

  // ==================================================================
  // 6. MEDIDAS DO ITEM 31.3.5
  // ==================================================================
  novaPagina();
  secao('6. MEDIDAS DO ITEM 31.3.5 DA NR-31');
  paragrafo(
    'O PGRTR deve estabelecer medidas para cada alínea abaixo. O sistema não tem campo para ' +
    'registrá-las: cada uma sai como pendência nomeada até existir o registro do estabelecimento ' +
    '(o que é feito, onde, quem responde) ou a declaração fundamentada de não aplicabilidade, ' +
    'assinada por quem avaliou. Parágrafo genérico não é medida estabelecida.'
  );
  tabela({
    head: [['Alínea', 'Tema', 'Medida a estabelecer / registro']],
    body: MEDIDAS_31_3_5.map((m) => [
      `31.3.5, "${m.alinea}"`,
      m.tema,
      pendente('6', `Medida da alínea "${m.alinea}" do item 31.3.5 (${m.tema.toLowerCase()}) não registrada: ${m.exigencia}. Registre a medida deste estabelecimento ou declare a não aplicabilidade com fundamento.`)
    ]),
    columnStyles: { 0: { cellWidth: 20, fontStyle: 'bold' }, 1: { cellWidth: util * 0.24, fontStyle: 'bold' } },
    styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
  });

  // ==================================================================
  // 7. SAUDE OCUPACIONAL (31.3.6 a 31.3.12)
  // ==================================================================
  novaPagina();
  secao('7. SAÚDE OCUPACIONAL (itens 31.3.6 a 31.3.12)');
  paragrafo(
    'As ações de preservação da saúde ocupacional são planejadas a partir dos perigos ' +
    'identificados (item 31.3.6) — no trabalho rural elas vivem dentro do próprio PGRTR; não ' +
    'há PCMSO separado que cubra esta seção.'
  );
  duasColunas('7.1 Médico responsável e exames (itens 31.3.6 e 31.3.7)', [
    ['Médico responsável', medico.pendencia
      ? pendente('7', 'Médico responsável pela saúde ocupacional não atribuído a este cliente: atribua o papel em Configurações > Responsabilidade Técnica. Sem médico nomeado, exames complementares e condutas dos itens 31.3.7 a 31.3.11 não têm quem os defina.')
      : medico.linha],
    ...EXAMES_31_3_7.map((e) => [`Exame ${e.ocasiao.toLowerCase()}`, e.regra] as [string, string])
  ]);
  secao('7.2 Exames complementares a partir dos perigos (subitens 31.3.7.1 a 31.3.7.1.3)');
  const protocolosDoInventario = protocolos.filter(
    (p: any) => idsDeGhe.has(p?.ghe_id) || riscosDoCliente.some((r: any) => r?.id === p?.risk_id)
  );
  if (protocolosDoInventario.length > 0) {
    tabela({
      head: [['Exame complementar', 'Grupo / risco', 'Periodicidade', 'Ocasiões', 'Fundamento']],
      body: protocolosDoInventario.map((p: any) => {
        const ghe = gheDoCliente.find((g: any) => g?.id === p?.ghe_id);
        const risco = riscosDoCliente.find((r: any) => r?.id === p?.risk_id);
        return [
          p?.exam_name || p?.exam_code_table_27 || 'Exame sem nome',
          [ghe?.code || ghe?.name, risco?.agent_name].filter(Boolean).join(' · ') || 'não vinculado',
          p?.periodicity_months ? `${p.periodicity_months} meses` : 'não registrada',
          (p?.triggers || []).join(', ') || 'não registradas',
          p?.technical_justification?.trim() || p?.mandatory_by_standard || 'não registrado'
        ];
      }),
      styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak' }
    });
    paragrafo(
      'Exames complementares são obrigatórios quando houver exposição acima dos níveis de ação ' +
      'dos Anexos da NR-09 ou quando a classificação dos riscos assim indicar (subitem ' +
      '31.3.7.1.1); os dos Quadros 1 e 2 do Anexo I da NR-07 são semestrais (subitem 31.3.7.1.2). ' +
      'A definição por perigo é do médico responsável.',
      6.8
    );
  } else {
    paragrafo(
      pendente('7', 'Nenhum exame complementar vinculado aos perigos do inventário: defina, com o médico responsável, os exames por perigo e periodicidade (subitens 31.3.7.1 a 31.3.7.1.3; Anexos da NR-07) e cadastre os protocolos. Sem inventário classificado, esta definição também não pode ser feita.'),
      7
    );
  }
  duasColunas('7.3 ASO, primeiros socorros, remoção e condutas (itens 31.3.8 a 31.3.12)', [
    ['ASO (item 31.3.8)', 'Para cada exame clínico ocupacional deve ser emitido ASO em duas vias, com os perigos classificados neste PGRTR que necessitem de controle médico (ou a inexistência), exames e datas, apto/inapto, data, assinatura e CRM do médico. A primeira via fica à disposição da fiscalização; a segunda é entregue ao trabalhador mediante recibo (subitem 31.3.8.2). Registro de emissão dos ASO: não consta deste documento.'],
    ['Primeiros socorros (item 31.3.9)', estabelecimento?.emergency_resources?.trim()
      ? `Recursos cadastrados: ${estabelecimento.emergency_resources.trim()}. Pessoa treinada responsável pelo material, inclusive nas frentes com 10 ou mais trabalhadores (31.3.9.1): não registrada.`
      : pendente('7', 'Material de primeiros socorros e pessoa treinada não registrados (item 31.3.9; nas frentes com 10 ou mais trabalhadores, o material fica sob os cuidados da pessoa treinada, subitem 31.3.9.1). Cadastre o material, onde fica e quem é a pessoa treinada em cada frente.')],
    ['Remoção do acidentado (item 31.3.10)', pendente('7', 'Forma de remoção do acidentado em urgência, sem ônus ao trabalhador (item 31.3.10), não registrada: veículo, responsável e destino. O sistema não tem campo para isso.')],
    ['Unidade de saúde indicada (31.3.10.1)', pendente('7', 'Unidade de saúde de encaminhamento em acidente com animal peçonhento não indicada neste PGRTR, como manda o subitem 31.3.10.1 (unidade mais próxima ou local indicado no PGRTR): indique nome, endereço e telefone. O sistema não tem campo para isso — escreva na via assinada e cadastre quando o campo existir.')],
    ['CAT, afastamento e Previdência (item 31.3.11)', cats.length > 0
      ? `${cats.length} CAT registrada(s) para este cliente no sistema (seção 10.2). A conduta do item 31.3.11 — emitir CAT, afastar da exposição e encaminhar à Previdência, mediante orientação formal do médico — é decisão médica por caso, não rotina presumida.`
      : 'Nenhuma CAT registrada para este cliente no sistema. A conduta do item 31.3.11 (emitir CAT, afastar da exposição, encaminhar à Previdência, mediante orientação formal do médico) é decisão médica por caso.'],
    ['Vacinas e doenças endêmicas (item 31.3.12)', pendente('7', 'Acesso dos trabalhadores aos órgãos de saúde para prevenção de doenças endêmicas e vacina antitetânica e outras (item 31.3.12) sem registro: órgão de referência, campanhas e controle de vacinação não constam do sistema.')]
  ]);

  // ==================================================================
  // 8. VERIFICACAO TEMATICA (31.6 a 31.17)
  // ==================================================================
  novaPagina();
  secao('8. VERIFICAÇÃO TEMÁTICA DA NR-31 (itens 31.6 a 31.17)');
  paragrafo(
    'Tabela curta por tema, na numeração vigente. Evidência é o que o cadastro mostra ' +
    '(produtos químicos e máquinas cadastrados, por exemplo); tema sem evidência sai como ' +
    'pendência de verificação em campo ou não-aplicável fundamentado — nunca como conformidade ' +
    'presumida. A ausência de apontamento não significa conformidade.'
  );
  const epiCadastrados = riscosDoCliente.filter((r: any) => r?.epi_required);
  const evidenciaDoTema = (item: string): string => {
    switch (item) {
      case '31.6':
        return epiCadastrados.length > 0
          ? `${epiCadastrados.length} risco(s) do inventário com EPI exigido e cadastrado por risco (seção 4.1). Entrega, treinamento e fiscalização do uso (item 31.6) sem registro neste documento.`
          : pendente('8', 'Nenhum EPI cadastrado nos riscos do inventário: verifique as medidas de proteção pessoal do item 31.6 em campo ou declare a não aplicabilidade fundamentada.');
      case '31.7':
        return quimicos.length > 0
          ? `${quimicos.length} produto(s) químico(s) cadastrado(s): ${quimicos.map((q: any) => q?.name || 's/ nome').join('; ')}. Armazenamento, aplicação, reentrada, EPI, lavagem e descarte (item 31.7) dependem de verificação em campo, sem registro neste documento.`
          : pendente('8', 'Nenhum produto químico cadastrado: se há agrotóxicos, aditivos ou afins no estabelecimento, cadastre os produtos e verifique o item 31.7 em campo; se não há, declare a não aplicabilidade fundamentada.');
      case '31.8':
        return aeps.length > 0
          ? `Avaliação ergonômica registrada (${aeps.length} situação(ões), seção 4.2).`
          : pendente('8', 'Ergonomia (item 31.8) sem avaliação registrada: ver pendência da seção 4.2.');
      case '31.12':
        return maquinas.length > 0
          ? `${maquinas.length} máquina(s)/equipamento(s) cadastrado(s): ${maquinas.map((m: any) => m?.name || 's/ nome').join('; ')}. Proteções, tomada de força, manutenção e operadores (item 31.12) dependem de verificação em campo, sem registro neste documento.`
          : pendente('8', 'Nenhuma máquina ou implemento cadastrado: se há máquinas no estabelecimento, cadastre-as e verifique o item 31.12 em campo; se não há, declare a não aplicabilidade fundamentada.');
      default:
        return pendente('8', `Tema do item ${item} sem verificação registrada no sistema: verifique em campo e registre a evidência (data e quem verificou), ou declare a não aplicabilidade com fundamento.`);
    }
  };
  tabela({
    head: [['Item', 'Tema', 'Evidência do cadastro / pendência']],
    body: TEMAS_31_6_A_31_17.map((t) => [t.item, t.tema, evidenciaDoTema(t.item)]),
    columnStyles: { 0: { cellWidth: 16, fontStyle: 'bold' }, 1: { cellWidth: util * 0.3, fontStyle: 'bold' } },
    styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
  });

  // ==================================================================
  // 9. SESTR, CIPATR, CAPACITACAO E COMUNICACAO
  // ==================================================================
  novaPagina();
  secao('9. SESTR, CIPATR, CAPACITAÇÃO E COMUNICAÇÃO');
  const sestr = dimensionarSestr(empregados.length);
  const cipatr = dimensionarCipatr(empregados.length);
  duasColunas('9.1 SESTR (item 31.4) e CIPATR (item 31.5)', [
    ['Efetivo considerado', `${empregados.length} trabalhador(es) cadastrado(s)${recortePorUnidade ? ' neste estabelecimento' : ' no cliente, sem recorte por estabelecimento'}. O cadastro não distingue contrato por prazo determinado de indeterminado — e é o indeterminado que decide os subitens 31.4.6 e 31.5.2. O dimensionamento abaixo é sobre o efetivo cadastrado e deve ser confirmado com o vínculo real antes da assinatura.`],
    ['SESTR — dimensionamento', sestr.texto],
    ['SESTR — constituição', pendente('9', 'Constituição do SESTR sem registro no sistema (modalidade individual ou coletiva, profissionais, registro e carga horária — subitens 31.4.4, 31.4.12 e 31.4.19 a 31.4.21; ou, na dispensa do subitem 31.4.10, a capacitação do empregador ou preposto). Dimensionamento calculado não é serviço constituído.')],
    ['CIPATR — dimensionamento', cipatr.texto],
    ['CIPATR — constituição', cipatr.obrigatoria
      ? pendente('9', 'Constituição da CIPATR sem registro no sistema (atas de eleição e posse e calendário de reuniões no estabelecimento, subitem 31.5.8). Dimensionamento calculado não é comissão constituída.')
      : 'Sem obrigação neste efetivo; se o vínculo real mudar o enquadramento, a constituição passa a ser devida (subitem 31.5.2).']
  ]);
  secao('9.2 Capacitação (subitens 31.2.6.1 a 31.2.6.2.1)');
  if (matrizCapacitacao.length > 0) {
    tabela({
      head: [['Capacitação', 'Norma', 'Carga inicial', 'Periodicidade']],
      body: matrizCapacitacao.map((t: any) => [
        t?.name || 'Sem nome',
        [t?.norm, t?.norm_reference].filter(Boolean).join(' ') || 'não registrada',
        t?.initial_hours ? `${t.initial_hours} h` : 'não registrada',
        t?.periodic_months
          ? `${t.periodic_months} meses${t?.periodic_hours ? ` (${t.periodic_hours} h)` : ''}`
          : pendente('9', `Periodicidade da capacitação "${t?.name || 's/ nome'}" não definida: quando a NR não fixa, quem define é este PGRTR (subitem 31.2.6.2.1).`)
      ]),
      styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak' }
    });
    paragrafo(
      'Treinamento inicial antes de o trabalhador iniciar as funções (subitem 31.2.6.2); ' +
      'certificado com nome, conteúdo programático, carga horária, data, local, instrutores e ' +
      'assinatura do responsável técnico (subitem 31.2.6.1.1). Realização e certificados: sem ' +
      'registro neste documento.',
      6.8
    );
  } else {
    paragrafo(
      pendente('9', 'Matriz de capacitação vazia: nenhuma capacitação cadastrada para este cliente. Defina as capacitações exigidas pelas atividades e riscos, com periodicidade neste PGRTR quando a NR não a fixa (subitens 31.2.6.1 a 31.2.6.2.1).'),
      7
    );
  }
  secao('9.3 Comunicação e consulta aos trabalhadores (subitens 31.3.1.3 e 31.2.5, "b")');
  paragrafo(
    pendente('9', 'Comunicação aos trabalhadores sobre os riscos do inventário e as medidas do plano de ação (subitem 31.3.1.3) e consulta por meio da CIPATR (alínea "b" do subitem 31.2.5) sem registro no sistema: não constam data, meio e participantes. Registre a comunicação e a consulta, ou anexe a evidência a este PGRTR.'),
    7
  );

  // ==================================================================
  // 10. REVISAO, INVESTIGACAO, PENDENCIAS E ASSINATURAS
  // ==================================================================
  novaPagina();
  secao('10. REVISÃO, INVESTIGAÇÃO, PENDÊNCIAS E ASSINATURAS');
  secao('10.1 Revisão do PGRTR (subitem 31.3.4)');
  paragrafo(
    (proximaRevisao
      ? `Revisão periódica até ${formatDate(proximaRevisao)} — 3 anos da primeira emissão registrada ` +
        `(${formatDate(primeiraEmissaoRegistrada as string)}). `
      : pendente('10', 'Sem emissão registrada no cadastro de documentos, não há âncora para o prazo de revisão de 3 anos do subitem 31.3.4: registre a emissão e a data da última revisão da avaliação.') + ' ')
    + 'O PGRTR também é revisto quando ocorrerem inovações e modificações em tecnologias, ambientes, ' +
    'processos, condições, procedimentos e organização do trabalho, ou quando identificadas ' +
    'inadequações ou insuficiência na avaliação dos perigos e nas medidas de prevenção (subitem ' +
    '31.3.4). A data da última revisão da avaliação não está registrada no sistema; reemitir este ' +
    'PDF não é revisar o PGRTR e não reinicia o prazo.',
    7
  );
  if (revisao && revisao.historico.length > 0) {
    tabela({
      head: [['Rev.', 'Data da emissão registrada', 'Nota']],
      body: revisao.historico.map((h) => [
        rotuloDaRevisao(h.numero),
        formatDate(String(h.data).slice(0, 10)),
        h.descricao || ''
      ]),
      styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
    });
  }
  secao('10.2 Investigação e análise de acidentes e doenças (alínea "f" do subitem 31.3.3)');
  if (cats.length > 0) {
    tabela({
      head: [['CAT', 'Data do acidente', 'Tipo', 'Trabalhador', 'Afastamento']],
      body: cats.map((c: any) => [
        c?.cat_number || 'sem número',
        c?.accident_date ? formatDate(String(c.accident_date).slice(0, 10)) : 'não registrada',
        c?.accident_type || 'não registrado',
        c?.worker_name || c?.employee_name || 'não registrado',
        c?.days_away != null ? `${c.days_away} dia(s)` : 'não registrado'
      ]),
      styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak' }
    });
    paragrafo(
      pendente('10', 'Investigação e análise das causas dos acidentes e doenças acima (alínea "f" do subitem 31.3.3) sem registro no sistema: a CAT registra o evento, não a análise de causas nem as medidas decorrentes. Registre a investigação de cada caso.'),
      7
    );
  } else {
    paragrafo(
      pendente('10', 'Nenhuma CAT registrada para este cliente no sistema e nenhuma investigação de acidente ou doença do período registrada (alínea "f" do subitem 31.3.3): registre as análises realizadas ou a ausência de ocorrência com a fonte consultada. Ausência de registro não é ausência de acidente.'),
      7
    );
  }

  secao('10.3 Pendências');
  if (pendencias.length === 0) {
    paragrafo('Nenhuma pendência apurada na emissão.', 7.5);
  } else {
    paragrafo(
      `Este documento é MINUTA: ${pendencias.length} pendência(s) abaixo. Resolva-as e emita de ` +
      'novo antes de entregá-lo como PGRTR concluído.',
      7.5
    );
    tabela({
      head: [['Seção', 'Pendência']],
      body: pendencias.map((p) => [p.secao, p.texto]),
      columnStyles: { 0: { cellWidth: 16, fontStyle: 'bold', halign: 'center' } },
      styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
    });
  }

  secao('10.4 Assinaturas');
  paragrafo(
    `Emitido em ${formatDate(emissao)}. Ao assinar, o responsável técnico confirma que os critérios ` +
    'da seção 2 são os aplicados na avaliação e que o enquadramento deste estabelecimento na ' +
    'NR-31 foi conferido; o empregador rural ou equiparado responde por elaborar, implementar e ' +
    'custear o PGRTR (subitem 31.3.1).' +
    (minuta ? ' Documento em MINUTA, com as pendências da seção 10.3: a assinatura não o conclui.' : ''),
    7
  );
  const linhasAssinatura: Array<[string, string]> = [
    ['Responsável técnico pela elaboração', assinatura.linha],
    ['Médico responsável pela saúde ocupacional', medico.pendencia ? 'Não atribuído (pendência na seção 7.1)' : medico.linha],
    ['Empregador rural ou equiparado (responsável legal)', estabelecimento?.legal_representative?.trim() || 'Não cadastrado (pendência na seção 1.2)']
  ];
  tabela({
    head: [['Papel', 'Nome / registro', 'Assinatura e data']],
    body: linhasAssinatura.map(([papel, nome]) => [
      papel, nome, '________________________________________\nData: ____/____/________'
    ]),
    columnStyles: { 0: { cellWidth: util * 0.3, fontStyle: 'bold' }, 2: { cellWidth: util * 0.34 } },
    styles: { fontSize: 7, cellPadding: 3, overflow: 'linebreak' }
  });
  paragrafo(
    'Disponibilidade: este PGRTR, o inventário e o plano de ação devem estar acessíveis aos ' +
    'trabalhadores e à fiscalização no estabelecimento rural; a comunicação dos riscos e das ' +
    'medidas aos trabalhadores é a da seção 9.3 (subitem 31.3.1.3).',
    6.8
  );

  applyPageNumbers(doc);
  if (minuta) {
    const GState = (doc as any).GState;
    for (let p = 1; p <= doc.getNumberOfPages(); p++) {
      doc.setPage(p);
      doc.saveGraphicsState();
      if (GState) doc.setGState(new GState({ opacity: 0.12 }));
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(72);
      doc.setTextColor(180, 83, 9);
      doc.text('MINUTA', pageWidth / 2 - 48, pageHeight / 2 + 30, { angle: 45 });
      doc.restoreGraphicsState();
    }
  }
  return {
    doc,
    pendencias: pendencias.length,
    arquivo: `${minuta ? 'minuta-' : ''}pgrtr-nr31-${(client.trade_name || client.legal_name || 'rural').replace(/\s+/g, '_').toLowerCase()}.pdf`
  };
}

/**
 * PGRTR — Programa de Gerenciamento de Riscos no Trabalho Rural (NR-31,
 * item 31.3). Monta duas vezes quando precisa, como o PGR: as pendencias so
 * se conhecem no fim, e capa, cabecalho e marca d'agua dizem MINUTA desde a
 * primeira pagina. Com `retornarBytes`, devolve os bytes para a assinatura
 * A1 (mesmo fluxo do PGR, components/sst/AssinarPdfA1Modal.tsx).
 */
export function exportPGRTRDocumentPdf(
  dados: Parameters<typeof montarPgrtr>[0],
  opcoes?: { retornarBytes?: boolean }
): PdfGerado | void {
  let montado = montarPgrtr(dados);
  if (montado.pendencias > 0) montado = montarPgrtr(dados, montado.pendencias);
  if (opcoes?.retornarBytes) {
    return {
      bytes: new Uint8Array(montado.doc.output('arraybuffer')),
      arquivo: montado.arquivo
    };
  }
  montado.doc.save(montado.arquivo);
}

/**
 * Export full PCMSO (Programa de Controle Médico de Saúde Ocupacional - NR-07)
 */
/**
 * AVALIACAO ERGONOMICA PRELIMINAR (AEP) — documento proprio.
 *
 * POR QUE ELE EXISTE SEPARADO DO PGR
 *
 * A AEP ja saia nas secoes 5.3 e 7.4 do PGR, e continua saindo: o item 17.3.5
 * manda os resultados integrarem o inventario. Mas ela tambem e entregue
 * sozinha - ao cliente, ao sindicato, anexada a um processo - e recortar o PDF
 * do PGR nao e entrega.
 *
 * O QUE ESTE DOCUMENTO NAO FAZ
 *
 * Nao pontua e nao classifica por escala. O subitem 17.3.1.1 deixa a abordagem
 * a criterio de quem avalia - qualitativa, semiquantitativa, quantitativa ou
 * combinacao -, entao aqui se registra O QUE FOI FEITO e a que conclusao se
 * chegou, aspecto por aspecto. Nada e preenchido por padrao: aspecto sem
 * conclusao sai como PENDENTE, porque ausencia de conclusao e avaliacao que
 * ninguem fez.
 *
 * As regras do que falta sao as mesmas da aba de cadastro e da secao 7.5 do
 * PGR, porque vem do mesmo lugar: faltasDaAEP, em lib/nr17.ts.
 */
export function exportAEPDocumentPdf({
  client,
  organization,
  ergonomicAssessments = [],
  ghes = [],
  risks = [],
  jobs = [],
  units = [],
  technicalProfessionals = [],
  technicalResponsibilities = [],
  imagensDasEvidencias = {},
  revisao
}: {
  client: Client;
  organization: Organization;
  ergonomicAssessments?: any[];
  ghes?: any[];
  /**
   * Inventario de riscos. A AEP confere se cada fator psicossocial presente
   * esta nele (item 17.3.5 da NR-17) - sem o inventario, nao ha o que conferir.
   */
  risks?: any[];
  jobs?: any[];
  units?: any[];
  technicalProfessionals?: TechnicalProfessional[];
  technicalResponsibilities?: TechnicalResponsibility[];
  /**
   * Fotos ja baixadas, conferidas e reduzidas, por id da evidencia. Vem de
   * prepararImagensParaImpressao: o gerador e sincrono e o armazenamento nao.
   * Ausente = o documento imprime a legenda e diz que a imagem nao pode ser
   * baixada, em vez de omitir a foto em silencio.
   */
  imagensDasEvidencias?: Record<string, ImagemParaImpressao>;
  /** Revisao registrada no cadastro de documentos (lib/revisaoDocumento.ts). */
  revisao?: RevisaoRegistrada;
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const util = pageWidth - margin * 2;

  const emissao = dataDeHoje();
  const codigoDoDocumento = codigoDeEmissao('AEP', client, emissao, revisao);

  const unidadesDoCliente = (units || []).filter(
    (u: any) => u?.client_id === client.id && u?.status !== 'INACTIVE'
  );
  const estabelecimento = unidadesDoCliente[0] || null;

  const aeps = (ergonomicAssessments || []).filter(
    (a: any) => a?.client_id === client.id && a?.status !== 'INACTIVE'
  );
  const gheDoCliente = (ghes || []).filter((g: any) => !g?.client_id || g.client_id === client.id);
  const idsDeGheDaAep = new Set(gheDoCliente.map((g: any) => g?.id));
  const riscosDoClienteNaAep = (risks || []).filter(
    (r: any) => idsDeGheDaAep.has(r?.ghe_id) || r?.client_id === client.id
  );

  // Item 17.3.4: ME e EPP de graus 1 e 2, e o MEI, nao elaboram a AET. null
  // quando o porte nao foi informado - a dispensa nao se presume.
  const dispensaDeAET = dispensadaDeElaborarAET(
    client?.porte,
    (estabelecimento?.risk_degree ?? client?.risk_degree) as any
  );

  const pendencias: Array<{ onde: string; texto: string }> = [];
  const pendente = (onde: string, texto: string) => {
    pendencias.push({ onde, texto });
    return `PENDENTE — ${texto}`;
  };

  // Responsavel pela avaliacao ergonomica DESTE cliente. A NR-17 nao nomeia
  // conselho de classe, entao o sistema tambem nao exige um - mas exige saber
  // de quem e a assinatura.
  const assinaturaAEP = assinaturaDoCliente(
    'AEP_RESP', client, organization, emissao, technicalProfessionals, technicalResponsibilities
  );
  if (assinaturaAEP.pendencia) pendente('Responsabilidade técnica', assinaturaAEP.pendencia);

  const nomeDoCargo = (id: string) => (jobs || []).find((j: any) => j?.id === id)?.name || '';
  const nomeDoGhe = (id: string) => {
    const g = gheDoCliente.find((x: any) => x?.id === id);
    return g?.code || g?.name || '';
  };
  const alcanceDe = (a: any) => [
    ...(Array.isArray(a?.ghe_ids) ? a.ghe_ids.map(nomeDoGhe) : []),
    ...(Array.isArray(a?.job_ids) ? a.job_ids.map(nomeDoCargo) : [])
  ].filter(Boolean).join('; ');

  // ------------------------------------------------------------------
  // Auxiliares de desenho (o mesmo desenho do PGR)
  // ------------------------------------------------------------------
  let curY = 0;

  const novaPagina = () => {
    doc.addPage();
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 16, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('AEP — AVALIAÇÃO ERGONÔMICA PRELIMINAR', margin, 10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(
      `${client.trade_name || client.legal_name || ''} · ${codigoDoDocumento}`,
      pageWidth - margin, 10, { align: 'right' }
    );
    doc.setFillColor(13, 148, 136);
    doc.rect(0, 16, pageWidth, 1, 'F');
    doc.setTextColor(15, 23, 42);
    curY = 22;
  };

  const garantirEspaco = (mm: number) => {
    if (pageHeight - 18 - curY < mm) novaPagina();
  };

  const tabela = (opcoes: any) => {
    autoTable(doc, {
      startY: curY,
      margin: { left: margin, right: margin, top: 22 },
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 1.8, overflow: 'linebreak' },
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold' },
      ...opcoes
    });
    curY = (doc as any).lastAutoTable.finalY + 4;
  };

  const secao = (texto: string) => {
    garantirEspaco(24);
    tabela({
      head: [[{
        content: texto,
        styles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5, cellPadding: 2.4 }
      }]],
      body: []
    });
  };

  const paragrafo = (texto: string, tamanho = 7.2) => {
    garantirEspaco(14);
    tabela({
      body: [[{ content: texto, styles: { fontSize: tamanho, cellPadding: 2.2, fillColor: [248, 250, 252] } }]]
    });
  };

  const lista = (itens: string[]) => paragrafo(itens.map((t) => `• ${t}`).join('\n'));

  const duasColunas = (titulo: string, linhas: Array<[string, string]>) => {
    garantirEspaco(20);
    tabela({
      head: [[{ content: titulo, colSpan: 2, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }]],
      body: linhas.map(([a, b]) => [
        { content: a, styles: { fontStyle: 'bold', cellWidth: util * 0.34 } },
        { content: b }
      ])
    });
  };

  // ==================================================================
  // CAPA
  // ==================================================================
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 46, 'F');
  doc.setTextColor(148, 163, 184);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text('ELABORADO POR', margin, 13);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(organization.name || 'PREVSAFE SST', margin, 21);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  if (organization.document_number) {
    doc.text(`CNPJ ${organization.document_number}`, margin, 27);
  }
  doc.text(`Emitido em ${formatDate(emissao)}`, pageWidth - margin, 27, { align: 'right' });
  doc.setFillColor(13, 148, 136);
  doc.rect(0, 46, pageWidth, 3, 'F');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.text('AVALIAÇÃO ERGONÔMICA', pageWidth / 2, 78, { align: 'center' });
  doc.text('PRELIMINAR', pageWidth / 2, 90, { align: 'center' });
  doc.setFontSize(40);
  doc.setTextColor(13, 148, 136);
  doc.text('AEP', pageWidth / 2, 110, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Item 17.3 da NR-17 — registro obrigatório (subitem 17.3.1.2.1)', pageWidth / 2, 121, { align: 'center' });
  doc.text(NR17_NORMA_DE_REGENCIA, pageWidth / 2, 127, { align: 'center', maxWidth: util });

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(client.legal_name || client.trade_name || '', pageWidth / 2, 168, { align: 'center', maxWidth: util });
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(
    (client.trade_name && client.trade_name !== client.legal_name) ? client.trade_name : '',
    pageWidth / 2, 175, { align: 'center', maxWidth: util }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(clientDocumentLine(client), pageWidth / 2, 182, { align: 'center' });

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(pageWidth / 2 - 30, 192, pageWidth / 2 + 30, 192);

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(codigoDoDocumento, pageWidth / 2, 202, { align: 'center' });
  doc.text(
    aeps.length === 1
      ? '1 situação de trabalho avaliada'
      : `${aeps.length} situações de trabalho avaliadas`,
    pageWidth / 2, 208, { align: 'center' }
  );

  // ==================================================================
  // IDENTIFICACAO
  // ==================================================================
  novaPagina();
  duasColunas('ORGANIZAÇÃO E ESTABELECIMENTO', [
    ['Organização', client.legal_name || client.trade_name || NAO_INFORMADO],
    ['Estabelecimento', client.trade_name || client.legal_name || NAO_INFORMADO],
    ['Inscrição', clientDocumentLine(client)],
    ['Endereço', [client.address, client.city && `${client.city}/${client.state || ''}`]
      .filter(Boolean).join(' — ') || NAO_INFORMADO],
    ['CNAE principal', cnaeLine(client)],
    ['Grau de risco (NR-04, Anexo I)', riskDegreeLine(client)],
    ['Porte', String(client?.porte || '').trim()
      || pendente('Identificação', 'Porte da organização não informado: sem ele não se sabe se incide a dispensa de elaborar a AET do item 17.3.4 da NR-17 (CRM > Clientes & Unidades, ao editar o cliente).')]
  ]);

  duasColunas('IDENTIFICAÇÃO DO DOCUMENTO', [
    ['Código do documento', codigoDoDocumento],
    ['Revisão', textoDaRevisao(revisao)],
    ['Data de emissão', `${formatDate(emissao)} (data em que este PDF foi gerado; não é, por si, a data da avaliação)`],
    ['Situações avaliadas', String(aeps.length)],
    ['Responsável técnico', assinaturaAEP.linha],
    ['Integração com o PGR', 'Os resultados desta avaliação integram o inventário de riscos (item 17.3.5) e as medidas decorrentes entram no plano de ação (item 17.3.6) — seções 5.3 e 7.4 do PGR.']
  ]);

  // ==================================================================
  // 1. OBJETO, METODO E DECISOES (sem transcricao da norma: o criterio
  // entra em uma linha com o item; o corpo do documento e o resultado)
  // ==================================================================
  secao('1. OBJETO, MÉTODO E DECISÕES');
  paragrafo(
    'Avaliação ergonômica preliminar das situações de trabalho que demandam adaptação às '
    + 'características psicofisiológicas dos trabalhadores (NR-17, item 17.3.1), com registro '
    + 'obrigatório (subitem 17.3.1.2.1). Abordagem, métodos, oitiva dos empregados (item 17.3.8) '
    + 'e data constam por situação, na seção 2. Os resultados integram o inventário de riscos '
    + '(item 17.3.5) e as medidas, o plano de ação (item 17.3.6). Fatores de risco psicossociais '
    + 'relacionados ao trabalho são avaliados nesta AEP (NR-01, subitem 1.5.3.2.1), situação por '
    + 'situação — o recorte próprio é o relatório psicossocial, que remete a estes registros. '
    + 'A avaliação recai sobre as condições e a organização do trabalho, não sobre a saúde '
    + 'mental individual dos trabalhadores.'
  );
  paragrafo(
    dispensaDeAET === true
      ? `${NR17_FUNDAMENTO_DA_DISPENSA} Esta organização se enquadra na dispensa: a AET só é `
        + 'devida nas situações das alíneas "c" e "d" do item 17.3.2, decididas por situação na seção 2.'
      : dispensaDeAET === false
        ? 'Esta organização não se enquadra na dispensa do item 17.3.4 da NR-17: havendo '
          + 'qualquer gatilho do item 17.3.2, a AET é devida, decidida por situação na seção 2.'
        : pendente('Seção 1', motivoDaDispensaIndefinida(client)),
    6.8
  );

  // ==================================================================
  // 2. RESULTADOS — UMA SITUACAO POR PAGINA
  // ==================================================================
  novaPagina();
  secao('2. RESULTADOS POR SITUAÇÃO DE TRABALHO');

  const ordemDosAspectos = NR17_ASPECTOS.map((x) => x.chave);
  const algumaFoto = aeps.some(
    (a: any) => evidenciasParaImpressao(a?.photo_evidence, ordemDosAspectos).length > 0
  );
  if (algumaFoto) paragrafo(NOTA_SOBRE_AS_FOTOGRAFIAS, 6.6);

  if (aeps.length === 0) {
    // Nao cabe declaracao de inexistencia: o item 17.2.1 aplica a NR-17 a
    // todas as situacoes de trabalho, e o subitem 17.3.1.2.1 exige o registro.
    paragrafo(
      pendente(
        'Seção 2',
        'Nenhuma situação de trabalho avaliada (Engenharia SST > 13. Avaliação Ergonômica). O '
        + 'subitem 17.3.1.2.1 exige o registro da AEP, e o item 17.2.1 aplica a NR-17 a todas as '
        + 'situações de trabalho — não cabe declarar que não há o que avaliar.'
      ),
      7.2
    );
  }

  aeps.forEach((a: any, indice: number) => {
    if (indice > 0) novaPagina();
    const alcance = alcanceDe(a);
    const aspectos = a?.aspects || {};
    const medidas: string[] = Array.isArray(a?.prevention_measures) ? a.prevention_measures : [];
    const gatilhos: string[] = Array.isArray(a?.aet_triggers) ? a.aet_triggers : [];
    const obrigam = gatilhosQueObrigamAET(gatilhos, dispensaDeAET);

    const faltas = [
      ...faltasDaAEP(a, { dispensaDeAET, alcance }),
      ...faltasDeInventarioPsicossocial(a, riscosDoClienteNaAep, nomeDoGhe)
    ];
    if (faltas.length > 0) {
      // Uma pendencia por situacao, e nao uma por campo: a lista da secao 8
      // tem de caber numa pagina para ser lida.
      pendente(
        `2.${indice + 1} ${a?.situation_name || 'Situação sem nome'}`,
        `falta ${faltas.map((f) => f.longo).join('; ')}.`
      );
    }

    garantirEspaco(40);
    secao(`2.${indice + 1} ${a?.situation_name || 'Situação sem nome'}`);

    duasColunas('COMO A SITUAÇÃO FOI AVALIADA', [
      ['GHE e cargos alcançados', alcance || 'PENDENTE'],
      ['Trabalhadores na situação', a?.worker_count ? String(a.worker_count) : 'PENDENTE'],
      ['Abordagem (subitem 17.3.1.1)',
        a?.approach ? ABORDAGEM_POR_EXTENSO[a.approach as keyof typeof ABORDAGEM_POR_EXTENSO] : 'PENDENTE'],
      ['Métodos, técnicas e ferramentas', a?.methods?.trim() || 'PENDENTE'],
      ['Data da avaliação', a?.assessment_date?.trim() ? formatDate(a.assessment_date) : 'PENDENTE'],
      ['Realizada por', a?.assessor?.trim() || 'PENDENTE']
    ]);

    tabela({
      head: [['Aspecto', 'Item', 'Conclusão', 'O que se observou']],
      body: NR17_ASPECTOS.map((asp) => {
        const c = aspectos?.[asp.chave]?.conclusao;
        const obs = aspectos?.[asp.chave]?.observacao?.trim();
        return [
          asp.rotulo,
          asp.fonte,
          c ? CONCLUSAO_POR_EXTENSO[c as keyof typeof CONCLUSAO_POR_EXTENSO] : 'PENDENTE',
          obs || (c === 'INADEQUADO' ? 'PENDENTE' : '')
        ];
      }),
      columnStyles: {
        0: { cellWidth: util * 0.24, fontStyle: 'bold' },
        1: { cellWidth: util * 0.1, halign: 'center' },
        2: { cellWidth: util * 0.18 }
      },
      styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
    });

    const temInadequado = NR17_ASPECTOS.some(
      (asp) => aspectos?.[asp.chave]?.conclusao === 'INADEQUADO'
    );
    duasColunas('MEDIDAS DE PREVENÇÃO (subitem 17.4.3.1)', [
      ['Alternativas adotadas',
        medidas.length > 0
          ? medidas.map((m) => {
            const alt = NR17_ALTERNATIVAS_DE_PREVENCAO.find((x) => x.alinea === m);
            return `${m}) ${alt ? alt.texto : ''}`;
          }).join('\n')
          : (temInadequado ? 'PENDENTE' : 'Nenhum aspecto julgado inadequado nesta situação')],
      ['Como serão implementadas',
        a?.prevention_description?.trim() || (temInadequado ? 'PENDENTE' : '—')]
    ]);

    duasColunas('OITIVA DOS TRABALHADORES E AET', [
      ['Empregados ouvidos (item 17.3.8)',
        a?.workers_heard === 'SIM' ? 'Sim' : a?.workers_heard === 'NAO' ? 'Não' : 'PENDENTE'],
      ['Como foram ouvidos', a?.workers_heard_note?.trim() || '—'],
      ['Gatilhos do item 17.3.2 observados',
        gatilhos.length === 0
          ? 'Nenhum'
          : gatilhos.map((g) => {
            const gat = NR17_GATILHOS_DA_AET.find((x) => x.alinea === g);
            return `${g}) ${gat ? gat.texto : ''}`;
          }).join('\n')],
      ['AET',
        a?.aet_report_date?.trim()
          ? `Realizada em ${formatDate(a.aet_report_date)}`
            + (a?.aet_report_reference?.trim() ? ` — ${a.aet_report_reference.trim()}` : '')
          : obrigam.length > 0
            ? `PENDENTE — exigida pelas alíneas "${obrigam.join('", "')}" do item 17.3.2`
            : gatilhos.length > 0
              ? 'Não exigível: os gatilhos observados não obrigam, pela dispensa do item 17.3.4'
              : 'Não exigível nesta situação']
    ]);

    // ----------------------------------------------------------------
    // Etapas da AET registradas (item 17.3.3). A Fase 3 criou o registro
    // estruturado (ErgonomicAssessment.aet) e faltasDaAEP cobra etapa
    // faltante, mas o documento nao imprimia nenhuma - o registro existia
    // so na tela. Etapa vazia com AET devida sai PENDENTE nomeada, coerente
    // com faltasDaAEP; sem gatilho que obrigue e sem registro, a secao nao
    // aparece. O registro nao substitui o relatorio da AET, guardado por
    // 20 anos (item 17.3.7).
    // ----------------------------------------------------------------
    const etapasAET: Array<[string, string]> = [
      ['demand', 'Demanda'],
      ['activity_analysis', 'Análise da atividade/situação de trabalho'],
      ['methods', 'Métodos e técnicas empregados'],
      ['diagnosis', 'Diagnóstico'],
      ['recommendations', 'Recomendações'],
      ['validation', 'Validação/restituição com os trabalhadores'],
      ['responsible', 'Responsável pela AET']
    ];
    const temRegistroAET = etapasAET.some(
      ([chave]) => String(a?.aet?.[chave] || '').trim()
    );
    if (obrigam.length > 0 || temRegistroAET) {
      duasColunas(
        'ETAPAS DA AET REGISTRADAS (item 17.3.3)',
        etapasAET.map(([chave, rotulo]): [string, string] => [
          rotulo,
          String(a?.aet?.[chave] || '').trim()
            || (obrigam.length > 0
              ? `PENDENTE — etapa do item 17.3.3 sem registro (AET exigida pelas alíneas "${obrigam.join('", "')}" do item 17.3.2)`
              : 'Não registrada')
        ])
      );
      paragrafo(
        'Este é o registro estruturado das etapas da AET; ele não substitui o relatório da '
        + 'Análise Ergonômica do Trabalho, que fica à disposição na organização pelo prazo de '
        + '20 anos (item 17.3.7 da NR-17)'
        + (a?.aet_report_reference?.trim()
          ? ` — relatório identificado como: ${a.aet_report_reference.trim()}.`
          : '.'),
        6.8
      );
    }

    // ----------------------------------------------------------------
    // Fatores de risco psicossociais (subitem 1.5.3.2.1 da NR-01). As
    // linhas vem de lib/psicossocial.ts - as mesmas do relatorio.
    // ----------------------------------------------------------------
    duasColunas('FATORES DE RISCO PSICOSSOCIAIS — COMO FORAM AVALIADOS', linhasDoMetodo(a));
    tabela({
      head: [['Fator (Guia do MTE, 2025)', 'Conclusão', 'Caracterização e fontes', 'Inventário (item 17.3.5)']],
      body: linhasDosFatores(a, riscosDoClienteNaAep, nomeDoGhe),
      columnStyles: {
        0: { cellWidth: util * 0.27, fontStyle: 'bold' },
        1: { cellWidth: util * 0.13 },
        3: { cellWidth: util * 0.24 }
      },
      styles: { fontSize: 6.2, cellPadding: 1.4, overflow: 'linebreak' }
    });
    duasColunas('REQUISITOS DA NR-17 LIGADOS AOS FATORES PSICOSSOCIAIS', linhasDosRequisitos(a));

    if (a?.notes?.trim()) paragrafo(`Observações: ${a.notes.trim()}`, 6.8);

    // ----------------------------------------------------------------
    // Registro fotografico: so as fotos ATIVAS, por aspecto, com a da
    // situacao encontrada antes da de apos a medida. Cada uma leva a
    // legenda, quem e quando registrou, o hash do original e o resultado da
    // conferencia feita NESTA emissao.
    // ----------------------------------------------------------------
    const fotos = evidenciasParaImpressao(a?.photo_evidence, ordemDosAspectos);
    if (fotos.length > 0) {
      garantirEspaco(30);
      tabela({
        head: [[{
          content: `REGISTRO FOTOGRÁFICO (${fotos.length})`,
          styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 }
        }]],
        body: []
      });

      const larguraDaImagem = 78;
      const alturaMaximaDaImagem = 58;
      const xDoTexto = margin + larguraDaImagem + 4;
      const larguraDoTexto = util - larguraDaImagem - 4;

      fotos.forEach((foto) => {
        const imagem = imagensDasEvidencias?.[foto.id] || null;
        const rotuloDoAspecto = NR17_ASPECTOS.find((x) => x.chave === foto.aspecto);
        const linhas = legendaDeImpressao(
          foto,
          rotuloDoAspecto ? `${rotuloDoAspecto.rotulo} (${rotuloDoAspecto.fonte})` : 'aspecto não indicado',
          imagem
        );

        // Mede o texto antes de desenhar, para o bloco inteiro caber na pagina.
        const blocos = linhas.map((linha, n) => {
          const ehHash = linha.startsWith('SHA-256 do original: ');
          const ehIntegridade = n === linhas.length - 1;
          doc.setFont(ehHash ? 'courier' : 'helvetica', n === 0 || ehIntegridade ? 'bold' : 'normal');
          doc.setFontSize(ehHash ? 5.8 : 6.6);
          const partes: string[] = ehHash
            ? ['SHA-256 do original:', ...doc.splitTextToSize(linha.slice('SHA-256 do original: '.length), larguraDoTexto)]
            : doc.splitTextToSize(linha, larguraDoTexto);
          return { partes, ehHash, ehIntegridade, n };
        });
        const alturaDoTexto = blocos.reduce((t, b) => t + b.partes.length * 3 + 1, 0);

        const caixa = imagem?.dataUrl
          ? caixaDaImagem(imagem.larguraPx, imagem.alturaPx, larguraDaImagem, alturaMaximaDaImagem)
          : { largura: larguraDaImagem, altura: 24 };
        const alturaDoBloco = Math.max(caixa.altura, alturaDoTexto) + 5;
        garantirEspaco(alturaDoBloco + 2);

        const topo = curY;
        if (imagem?.dataUrl) {
          doc.addImage(imagem.dataUrl, imagem.formato, margin, topo, caixa.largura, caixa.altura);
          doc.setDrawColor(203, 213, 225);
          doc.rect(margin, topo, caixa.largura, caixa.altura);
        } else {
          doc.setFillColor(241, 245, 249);
          doc.rect(margin, topo, caixa.largura, caixa.altura, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(6.6);
          doc.setTextColor(100, 116, 139);
          doc.text('IMAGEM INDISPONÍVEL NESTA EMISSÃO', margin + caixa.largura / 2, topo + caixa.altura / 2,
            { align: 'center' });
        }

        let y = topo + 2.6;
        blocos.forEach((b) => {
          doc.setFont(b.ehHash ? 'courier' : 'helvetica', b.n === 0 || b.ehIntegridade ? 'bold' : 'normal');
          doc.setFontSize(b.ehHash ? 5.8 : 6.6);
          if (b.ehIntegridade) {
            if (imagem && imagem.hashConfere === true) doc.setTextColor(21, 128, 61);
            else if (imagem && imagem.hashConfere === false) doc.setTextColor(185, 28, 28);
            else doc.setTextColor(180, 83, 9);
          } else {
            doc.setTextColor(15, 23, 42);
          }
          b.partes.forEach((parte: string, k: number) => {
            // o rotulo do hash vai em helvetica; o hash, em courier
            if (b.ehHash && k === 0) {
              doc.setFont('helvetica', 'normal');
              doc.setFontSize(6.6);
            } else if (b.ehHash) {
              doc.setFont('courier', 'normal');
              doc.setFontSize(5.8);
            }
            doc.text(parte, xDoTexto, y);
            y += 3;
          });
          y += 1;
        });
        doc.setTextColor(15, 23, 42);
        curY = topo + alturaDoBloco;
      });
    }

    if (faltas.length > 0) {
      paragrafo(
        `O QUE FALTA NESTA SITUAÇÃO: ${faltas.map((f) => f.longo).join('; ')}.`,
        6.8
      );
    }
  });

  // ==================================================================
  // 8. PENDENCIAS
  // ==================================================================
  novaPagina();
  secao('3. PENDÊNCIAS');
  if (pendencias.length === 0) {
    paragrafo(
      'Nenhuma pendência: todas as situações avaliadas têm abordagem, métodos, autoria, data, '
      + 'conclusão em cada aspecto e em cada fator psicossocial, medidas de prevenção quando '
      + 'exigidas, registro da oitiva dos empregados e os fatores presentes no inventário.'
    );
  } else {
    paragrafo(
      'Enquanto houver pendência, este documento não atende integralmente ao item 17.3 da NR-17. '
      + 'Cada linha aponta o que falta e onde o dado é cadastrado.'
    );
    tabela({
      head: [['Onde', 'O que falta']],
      body: pendencias.map((p) => [p.onde, p.texto]),
      columnStyles: { 0: { cellWidth: util * 0.26, fontStyle: 'bold' } },
      styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
    });
  }

  // ==================================================================
  // 9. ENCERRAMENTO E ASSINATURAS
  // ==================================================================
  secao('4. ENCERRAMENTO E ASSINATURAS');
  paragrafo(
    'Este documento registra a avaliação ergonômica preliminar das situações de trabalho acima, '
    + 'nos termos do item 17.3 da NR-17. Seus resultados integram o inventário de riscos '
    + 'ocupacionais (item 17.3.5) e as medidas decorrentes são incluídas no plano de ação do PGR '
    + '(item 17.3.6). Documento emitido só em meio digital deve ser assinado com certificado '
    + 'ICP-Brasil (subitem 1.6.2 da NR-01).'
  );

  const identificacaoDoSignatario = (nome: string, cargo: string, data: string) =>
    `${nome}\nCargo / registro: ${cargo}\nData: ${data}`;

  // O quadro inteiro fica na mesma pagina: campo de assinatura cortado pela
  // quebra de pagina nao serve para assinar.
  garantirEspaco(ASSINATURA_ALTURA_MM * 3 + 16);
  tabela({
    head: [['Função', 'Nome, cargo e data', 'Assinatura (manual ou eletrônica)']],
    body: [
      ['Responsável técnico pela avaliação',
        identificacaoDoSignatario(
          assinaturaAEP.nome || LINHA_PARA_PREENCHER,
          assinaturaAEP.registro
            || organization?.technical_responsible_council?.trim()
            || LINHA_PARA_PREENCHER,
          formatDate(emissao)), ''],
      ['Responsável legal da organização',
        identificacaoDoSignatario(
          estabelecimento?.legal_representative?.trim() || LINHA_PARA_PREENCHER,
          LINHA_PARA_PREENCHER, LINHA_PARA_PREENCHER), ''],
      ['Ciência — CIPA ou representante dos trabalhadores',
        identificacaoDoSignatario(
          LINHA_PARA_PREENCHER, LINHA_PARA_PREENCHER, LINHA_PARA_PREENCHER), '']
    ],
    styles: { fontSize: 6.8, cellPadding: 2.4, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 40 },
      1: { cellWidth: util - 40 - ASSINATURA_LARGURA_MM },
      2: { cellWidth: ASSINATURA_LARGURA_MM, minCellHeight: ASSINATURA_ALTURA_MM }
    },
    didDrawCell: (dados: any) => {
      if (dados.section !== 'body' || dados.column.index !== 2) return;
      const linhaY = dados.cell.y + dados.cell.height - 7;
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.15);
      doc.line(dados.cell.x + 5, linhaY, dados.cell.x + dados.cell.width - 5, linhaY);
    }
  });

  // Rodape com a numeracao, depois de o total de paginas ser conhecido.
  const totalDePaginas = (doc as any).internal.getNumberOfPages();
  for (let p = 1; p <= totalDePaginas; p++) {
    doc.setPage(p);
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(`${codigoDoDocumento} · emitido em ${formatDate(emissao)}`, margin, pageHeight - 8);
    doc.text(`${p} / ${totalDePaginas}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
  }

  doc.save(`aep-nr17-${(client.trade_name || client.legal_name || 'cliente').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}

/**
 * Relatorio dos fatores de risco psicossociais relacionados ao trabalho.
 *
 * E um RECORTE da AEP (item 17.3 da NR-17) e do inventario e do plano de acao
 * do PGR (NR-01) - nao um documento com avaliacao propria. O Manual do GRO
 * (MTE, 2026) e explicito: a gestao desses fatores "nao e um programa
 * separado". Por isso cada linha daqui sai das mesmas funcoes que a AEP e o PGR
 * usam (lib/psicossocial.ts e lib/planoDeAcao.ts): os tres documentos nao
 * podem dizer coisas diferentes sobre o mesmo fator.
 */
export function exportPsychosocialReportPdf({
  client,
  organization,
  ergonomicAssessments = [],
  ghes = [],
  risks = [],
  employees = [],
  jobs = [],
  units = [],
  technicalProfessionals = [],
  technicalResponsibilities = [],
  pgrActionPlan = [],
  revisao
}: {
  client: Client;
  organization: Organization;
  ergonomicAssessments?: any[];
  ghes?: any[];
  risks?: any[];
  employees?: any[];
  jobs?: any[];
  units?: any[];
  technicalProfessionals?: TechnicalProfessional[];
  technicalResponsibilities?: TechnicalResponsibility[];
  /** Colecao pgrActionPlan: as acoes tem de ser as mesmas do PGR. */
  pgrActionPlan?: PgrActionPlanItem[];
  /** Revisao registrada no cadastro de documentos (lib/revisaoDocumento.ts). */
  revisao?: RevisaoRegistrada;
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const util = pageWidth - margin * 2;

  const emissao = dataDeHoje();
  const codigoDoDocumento = codigoDeEmissao('PSICO', client, emissao, revisao);

  const unidadesDoCliente = (units || []).filter(
    (u: any) => u?.client_id === client.id && u?.status !== 'INACTIVE'
  );
  const estabelecimento = unidadesDoCliente[0] || null;

  const aeps = (ergonomicAssessments || []).filter(
    (a: any) => a?.client_id === client.id && a?.status !== 'INACTIVE'
  );
  const gheDoCliente = (ghes || []).filter((g: any) => !g?.client_id || g.client_id === client.id);
  const idsDeGhe = new Set(gheDoCliente.map((g: any) => g?.id));
  // O mesmo recorte e a mesma ordem do PGR: e dessa ordem que sai o numero
  // R-... de cada acao.
  const riscosDoCliente = (risks || []).filter(
    (r: any) => idsDeGhe.has(r?.ghe_id) || r?.client_id === client.id
  );
  const expostosDoGhe = (gheId: string) =>
    (employees || []).filter((e: any) => trabalhadorNoGrupo(e, gheId)).length;
  // O mesmo efetivo do PGR (exportPGRDocumentPdf): sem ele a regra dos 20%
  // da secao 5.7 nao sobe a faixa, e o prazo daqui divergiria do de la.
  const efetivoDoCliente = (employees || []).length;

  const nomeDoGhe = (id: string) => {
    const g = gheDoCliente.find((x: any) => x?.id === id);
    return g?.code || g?.name || 'GHE não encontrado';
  };
  const nomeDoCargo = (id: string) => (jobs || []).find((j: any) => j?.id === id)?.name || '';
  const alcanceDe = (a: any) => [
    ...(Array.isArray(a?.ghe_ids) ? a.ghe_ids.map(nomeDoGhe) : []),
    ...(Array.isArray(a?.job_ids) ? a.job_ids.map(nomeDoCargo) : [])
  ].filter(Boolean).join('; ');

  const pendencias: Array<{ onde: string; texto: string }> = [];
  const pendente = (onde: string, texto: string) => {
    pendencias.push({ onde, texto });
    return `PENDENTE — ${texto}`;
  };

  // A avaliacao e da AEP: assina quem responde pela AEP deste cliente.
  const assinatura = assinaturaDoCliente(
    'AEP_RESP', client, organization, emissao, technicalProfessionals, technicalResponsibilities
  );
  if (assinatura.pendencia) pendente('Responsabilidade técnica', assinatura.pendencia);

  // ------------------------------------------------------------------
  // Auxiliares de desenho (o mesmo desenho da AEP)
  // ------------------------------------------------------------------
  let curY = 0;

  const novaPagina = () => {
    doc.addPage();
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 16, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('FATORES DE RISCO PSICOSSOCIAIS RELACIONADOS AO TRABALHO', margin, 10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(
      `${client.trade_name || client.legal_name || ''} · ${codigoDoDocumento}`,
      pageWidth - margin, 10, { align: 'right' }
    );
    doc.setFillColor(13, 148, 136);
    doc.rect(0, 16, pageWidth, 1, 'F');
    doc.setTextColor(15, 23, 42);
    curY = 22;
  };

  const garantirEspaco = (mm: number) => {
    if (pageHeight - 18 - curY < mm) novaPagina();
  };

  const tabela = (opcoes: any) => {
    autoTable(doc, {
      startY: curY,
      margin: { left: margin, right: margin, top: 22 },
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 1.8, overflow: 'linebreak' },
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold' },
      ...opcoes
    });
    curY = (doc as any).lastAutoTable.finalY + 4;
  };

  const secao = (texto: string) => {
    garantirEspaco(24);
    tabela({
      head: [[{
        content: texto,
        styles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5, cellPadding: 2.4 }
      }]],
      body: []
    });
  };

  const paragrafo = (texto: string, tamanho = 7.2) => {
    garantirEspaco(14);
    tabela({
      body: [[{ content: texto, styles: { fontSize: tamanho, cellPadding: 2.2, fillColor: [248, 250, 252] } }]]
    });
  };

  const lista = (itens: string[]) => paragrafo(itens.map((t) => `• ${t}`).join('\n'));

  const duasColunas = (titulo: string, linhas: Array<[string, string]>) => {
    garantirEspaco(20);
    tabela({
      head: [[{ content: titulo, colSpan: 2, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }]],
      body: linhas.map(([a, b]) => [
        { content: a, styles: { fontStyle: 'bold', cellWidth: util * 0.34 } },
        { content: b }
      ])
    });
  };

  // ==================================================================
  // CAPA
  // ==================================================================
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 46, 'F');
  doc.setTextColor(148, 163, 184);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text('ELABORADO POR', margin, 13);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(organization.name || 'PREVSAFE SST', margin, 21);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  if (organization.document_number) {
    doc.text(`CNPJ ${organization.document_number}`, margin, 27);
  }
  doc.text(`Emitido em ${formatDate(emissao)}`, pageWidth - margin, 27, { align: 'right' });
  doc.setFillColor(13, 148, 136);
  doc.rect(0, 46, pageWidth, 3, 'F');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('FATORES DE RISCO', pageWidth / 2, 78, { align: 'center' });
  doc.text('PSICOSSOCIAIS', pageWidth / 2, 89, { align: 'center' });
  doc.setFontSize(11);
  doc.setTextColor(13, 148, 136);
  doc.text('RELACIONADOS AO TRABALHO', pageWidth / 2, 99, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text('Recorte da AEP (NR-17, item 17.3) e do inventário e plano de ação do PGR (NR-01)', pageWidth / 2, 113, { align: 'center', maxWidth: util });
  doc.text(`Capítulo 1.5 da NR-01 em vigor desde ${VIGENCIA_DO_CAPITULO_1_5}`, pageWidth / 2, 119, { align: 'center' });

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(client.legal_name || client.trade_name || '', pageWidth / 2, 168, { align: 'center', maxWidth: util });
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(
    (client.trade_name && client.trade_name !== client.legal_name) ? client.trade_name : '',
    pageWidth / 2, 175, { align: 'center', maxWidth: util }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(clientDocumentLine(client), pageWidth / 2, 182, { align: 'center' });

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(pageWidth / 2 - 30, 192, pageWidth / 2 + 30, 192);
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(codigoDoDocumento, pageWidth / 2, 202, { align: 'center' });

  // ==================================================================
  // IDENTIFICACAO
  // ==================================================================
  novaPagina();
  duasColunas('ORGANIZAÇÃO', [
    ['Organização', client.legal_name || client.trade_name || NAO_INFORMADO],
    ['Inscrição', clientDocumentLine(client)],
    ['Endereço', [client.address, client.city && `${client.city}/${client.state || ''}`]
      .filter(Boolean).join(' — ') || NAO_INFORMADO]
  ]);
  duasColunas('IDENTIFICAÇÃO DO DOCUMENTO', [
    ['Código do documento', codigoDoDocumento],
    ['Revisão', textoDaRevisao(revisao)],
    ['Data de emissão', `${formatDate(emissao)} (data em que este PDF foi gerado)`],
    ['Situações de trabalho avaliadas', String(aeps.length)],
    ['Responsável técnico pela avaliação', assinatura.linha],
    ['Natureza', 'Recorte da AEP e do PGR. Não traz avaliação nem conclusão própria.']
  ]);

  // ==================================================================
  // 1. NATUREZA E BASE (enxuto: definicao e "o que nao e" vivem na AEP;
  // aqui fica a remissao, sem duplicar o texto)
  // ==================================================================
  secao('1. NATUREZA DESTE RELATÓRIO E BASE NORMATIVA');
  paragrafo(
    'Recorte de conferência: reúne o que a AEP (NR-17, item 17.3) registrou sobre os fatores '
    + 'de risco psicossociais relacionados ao trabalho e o que o PGR inventariou e planejou a '
    + 'partir disso (NR-01, subitens 1.5.3.1.4, 1.5.3.2.1 e 1.5.4.4; capítulo 1.5 na redação da '
    + `Portaria MTE nº 1.419/2024, em vigor desde ${VIGENCIA_DO_CAPITULO_1_5}). Não traz avaliação `
    + 'nem conclusão própria, não é laudo de saúde mental e não usa dado individual: o fator '
    + 'avaliado é o da organização do trabalho. Definição e listagem de referência constam da AEP.'
  );

  secao('2. RESULTADOS POR SITUAÇÃO DE TRABALHO');
  if (aeps.length === 0) {
    paragrafo(
      pendente(
        'Seção 2',
        'Nenhuma avaliação ergonômica preliminar registrada (Engenharia SST > 13. Avaliação '
        + 'Ergonômica). Os fatores psicossociais são avaliados na AEP, obrigatória em todas as '
        + 'situações de trabalho (item 17.2.1 da NR-17).'
      )
    );
  }

  aeps.forEach((a: any, indice: number) => {
    if (indice > 0) novaPagina();
    const rotulo = `3.${indice + 1} ${a?.situation_name || 'Situação sem nome'}`;
    secao(rotulo);

    duasColunas('SITUAÇÃO DE TRABALHO', [
      ['GHE e cargos alcançados', alcanceDe(a) || 'PENDENTE'],
      ['Trabalhadores na situação', a?.worker_count ? String(a.worker_count) : 'PENDENTE'],
      ['Data da avaliação', a?.assessment_date?.trim() ? formatDate(a.assessment_date) : 'PENDENTE'],
      ['Realizada por', a?.assessor?.trim() || 'PENDENTE']
    ]);
    duasColunas('COMO OS FATORES FORAM AVALIADOS', linhasDoMetodo(a));
    tabela({
      head: [['Fator (Guia do MTE, 2025)', 'Conclusão', 'Caracterização e fontes', 'Inventário (item 17.3.5)']],
      body: linhasDosFatores(a, riscosDoCliente, nomeDoGhe),
      columnStyles: {
        0: { cellWidth: util * 0.27, fontStyle: 'bold' },
        1: { cellWidth: util * 0.13 },
        3: { cellWidth: util * 0.24 }
      },
      styles: { fontSize: 6.2, cellPadding: 1.4, overflow: 'linebreak' }
    });
    duasColunas('REQUISITOS DA NR-17 LIGADOS AOS FATORES PSICOSSOCIAIS', linhasDosRequisitos(a));

    // Aqui so o que falta para a avaliacao PSICOSSOCIAL: o resto da AEP sai
    // no documento da AEP.
    const faltas = [
      ...(a?.workers_heard === 'SIM' ? [] : [{
        longo: 'oitiva dos empregados (item 17.3.8 da NR-17), sem a qual a avaliação psicossocial '
          + 'não é válida (Manual do GRO, item 17.2)'
      }]),
      ...faltasPsicossociais(a),
      ...faltasDeInventarioPsicossocial(a, riscosDoCliente, nomeDoGhe)
    ];
    if (faltas.length > 0) {
      pendente(rotulo, `falta ${faltas.map((f) => f.longo).join('; ')}.`);
      paragrafo(`O QUE FALTA NESTA SITUAÇÃO: ${faltas.map((f) => f.longo).join('; ')}.`, 6.8);
    }
  });

  riscosPsicossociaisSemAEP(riscosDoCliente, aeps).forEach((r: any) => {
    pendente('Inventário', `O inventário mantém "${r?.agent_name}", e a AEP de origem não está mais ativa: reavalie o risco (subitem 1.5.4.4.6 da NR-01).`);
  });

  // ==================================================================
  // 4. INVENTARIO E PLANO DE ACAO
  // ==================================================================
  novaPagina();
  secao('3. INVENTÁRIO E PLANO DE AÇÃO');
  paragrafo(
    'Os números, a classificação e as ações abaixo são os do inventário e do plano de ação do '
    + 'PGR, gerados pela mesma regra. Compõe o plano somente a ação aceita, com responsável e '
    + 'prazo; a sugestão aparece marcada, com a faixa de prazo da classificação, e entra nas '
    + 'pendências até ser aceita. Para fatores psicossociais, a medida é na organização do '
    + 'trabalho e definida com os trabalhadores: o Guia do MTE manda preferir mudanças nas '
    + 'condições de trabalho a intervenções individuais ou comportamentais.',
    6.8
  );

  // A lista inteira do cliente, com as MESMAS opcoes do PGR, e o filtro
  // depois: o numero R-... e a regra dos 20% dependem do inventario e do
  // efetivo inteiros.
  const acoes = acoesDoPlano(riscosDoCliente, gheDoCliente, expostosDoGhe, { acoes: pgrActionPlan, efetivo: efetivoDoCliente, hoje: emissao })
    .filter((x) => ehRiscoPsicossocial(x.risco) && x.risco?.status !== 'INACTIVE');
  const avaliacaoIncompleta = aeps.length === 0 || aeps.some((a: any) => faltasPsicossociais(a).length > 0);
  const AMBAR = { textColor: [180, 83, 9] as [number, number, number], fontStyle: 'bold' as const };

  if (acoes.length === 0) {
    paragrafo(
      avaliacaoIncompleta
        ? 'Nenhum fator psicossocial no inventário até aqui — e a avaliação ainda está incompleta (seção 4). Este quadro não afirma ausência de risco.'
        : 'Nenhum fator psicossocial foi constatado como presente nas situações avaliadas: não há risco psicossocial a inventariar.',
      7
    );
  } else {
    tabela({
      head: [['Nº', 'Risco · GHE', 'Nível (S × P)', 'Exp.', 'Medida · hierarquia · tipo', 'Prazo']],
      body: acoes.map((x) => {
        const marca = x.aceita
          ? ''
          : x.registro ? 'Sugestão não aceita: ' : 'Ação não definida — sugestão do sistema: ';
        // Sugestao nao tem prazo: so a faixa, de onde o prazo sai no aceite.
        const faixa = x.prazoDaFaixa
          ? `${x.prazoDaFaixa.rotulo}${x.prazoDaFaixa.elevado ? ', elevada pelo nº de expostos' : ''}`
          : 'depende da classificação';
        const prazo = x.aceita
          ? (dataBR(x.prazo) ? `${dataBR(x.prazo)}\n${x.status}` : { content: 'PENDENTE', styles: AMBAR })
          : { content: `a definir (faixa: ${faixa})`, styles: AMBAR };
        return [
          x.numero,
          `${x.risco?.agent_name || ''}\n${x.gheNome}`,
          x.classificado
            ? `${x.classificado.rotulo} (S${x.classificado.severidade} × P${x.classificado.probabilidade})`
            : pendente('Seção 3', `"${x.risco?.agent_name}" sem severidade e probabilidade no inventário.`),
          String(x.expostos),
          `${marca}${x.medida}\n${x.hierarquia} · ${x.tipo}`,
          prazo
        ];
      }),
      columnStyles: {
        0: { cellWidth: 20 },
        1: { cellWidth: util * 0.22 },
        2: { cellWidth: util * 0.13 },
        3: { cellWidth: 9, halign: 'center' },
        5: { cellWidth: util * 0.17 }
      },
      styles: { fontSize: 6.2, cellPadding: 1.4, overflow: 'linebreak' }
    });

    // As mesmas pendencias do plano que o PGR aponta, no recorte: o relatorio
    // nao pode dar por resolvido o que o PGR da por pendente.
    const semAceite = acoes.filter((x) => !x.aceita);
    if (semAceite.length > 0) {
      pendente(
        'Seção 3',
        `Ações do plano sem aceite: ${semAceite.map((x) => x.numero).join(', ')}. Cada uma precisa ` +
        'de medida aceita, com responsável, prazo, forma de acompanhamento e de aferição de ' +
        'resultados (subitens 1.5.5.2.1 e 1.5.5.2.2 da NR-01).'
      );
    }
    acoes
      .filter((x) => x.aceita && x.faltas.length > 0)
      .forEach((x) => pendente('Seção 3', `Ação ${x.numero}: ${x.faltas.join('; ')}.`));
  }

  // ==================================================================
  // 5. PENDENCIAS
  // ==================================================================
  secao('4. PENDÊNCIAS');
  if (pendencias.length === 0) {
    paragrafo(
      'Nenhuma pendência: em todas as situações os empregados foram ouvidos, a estratégia está '
      + 'registrada, cada fator tem conclusão, os presentes estão caracterizados e no inventário, e os '
      + 'itens 17.4.4 e 17.4.7 da NR-17 foram avaliados.'
    );
  } else {
    paragrafo(
      'Enquanto houver pendência da avaliação (seção 2), ela não atende integralmente ao subitem '
      + '1.5.3.2.1 da NR-01; as do plano de ação (seção 3) são as mesmas que o PGR aponta (subitens '
      + '1.5.5.2.1 e 1.5.5.2.2). Cada linha aponta o que falta e onde.'
    );
    tabela({
      head: [['Onde', 'O que falta']],
      body: pendencias.map((p) => [p.onde, p.texto]),
      columnStyles: { 0: { cellWidth: util * 0.26, fontStyle: 'bold' } },
      styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
    });
  }

  // ==================================================================
  // 6. ASSINATURAS
  // ==================================================================
  secao('5. ENCERRAMENTO E ASSINATURAS');
  paragrafo(
    'Este relatório reproduz registros da AEP e do PGR da organização e não os substitui. '
    + 'Documento emitido só em meio digital deve ser assinado com certificado ICP-Brasil (subitem '
    + '1.6.2 da NR-01).'
  );

  const identificacaoDoSignatario = (nome: string, cargo: string, data: string) =>
    `${nome}\nCargo / registro: ${cargo}\nData: ${data}`;

  garantirEspaco(ASSINATURA_ALTURA_MM * 3 + 16);
  tabela({
    head: [['Função', 'Nome, cargo e data', 'Assinatura (manual ou eletrônica)']],
    body: [
      ['Responsável técnico pela avaliação',
        identificacaoDoSignatario(
          assinatura.nome || LINHA_PARA_PREENCHER,
          assinatura.registro || LINHA_PARA_PREENCHER,
          formatDate(emissao)), ''],
      ['Responsável legal da organização',
        identificacaoDoSignatario(
          estabelecimento?.legal_representative?.trim() || LINHA_PARA_PREENCHER,
          LINHA_PARA_PREENCHER, LINHA_PARA_PREENCHER), ''],
      ['Ciência — CIPA ou representante dos trabalhadores',
        identificacaoDoSignatario(
          LINHA_PARA_PREENCHER, LINHA_PARA_PREENCHER, LINHA_PARA_PREENCHER), '']
    ],
    styles: { fontSize: 6.8, cellPadding: 2.4, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 40 },
      1: { cellWidth: util - 40 - ASSINATURA_LARGURA_MM },
      2: { cellWidth: ASSINATURA_LARGURA_MM, minCellHeight: ASSINATURA_ALTURA_MM }
    },
    didDrawCell: (dados: any) => {
      if (dados.section !== 'body' || dados.column.index !== 2) return;
      const linhaY = dados.cell.y + dados.cell.height - 7;
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.15);
      doc.line(dados.cell.x + 5, linhaY, dados.cell.x + dados.cell.width - 5, linhaY);
    }
  });

  const totalDePaginas = (doc as any).internal.getNumberOfPages();
  for (let p = 1; p <= totalDePaginas; p++) {
    doc.setPage(p);
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(`${codigoDoDocumento} · emitido em ${formatDate(emissao)}`, margin, pageHeight - 8);
    doc.text(`${p} / ${totalDePaginas}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
  }

  doc.save(`fatores-psicossociais-${(client.trade_name || client.legal_name || 'cliente').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}

/**
 * PCMSO — Programa de Controle Medico de Saude Ocupacional (NR-07).
 *
 * Mesmo padrao do PGR: conteudo fixo em lib/pcmsoModelo.ts (a NR-07 sai de
 * lib/nr07Texto.ts, transcrita do PDF oficial por programa), regras e
 * pendencias em lib/pcmso.ts, e este gerador so desenha. O que falta sai
 * IMPRESSO como pendencia, com o item da norma - nunca preenchido por padrao.
 *
 * O que este documento NAO faz: nao prescreve exame que o medico responsavel
 * nao escolheu (os protocolos-modelo do sistema ficam de fora), nao traz nome,
 * CPF ou diagnostico de empregado (o relatorio analitico e agregado), e nao
 * afirma prazo de validade que a NR-07 nao fixa.
 */
export function exportPCMSODocumentPdf({
  client,
  organization,
  examProtocols = [],
  ghes = [],
  risks = [],
  employees = [],
  units = [],
  sectors = [],
  jobs = [],
  catRecords = [],
  trainingRequirements = [],
  technicalProfessionals = [],
  technicalResponsibilities = [],
  examResults = null,
  revisao
}: {
  client: Client;
  organization: Organization;
  /**
   * Registros de examResults, para a alinea "c" do relatorio analitico. null
   * quando quem emite nao tem o papel Saude: a alinea sai como restrita.
   */
  examResults?: any[] | null;
  examProtocols?: any[];
  ghes?: any[];
  /** Inventario de riscos do PGR: o PCMSO e elaborado a partir dele (7.5.1). */
  risks?: any[];
  employees?: any[];
  units?: any[];
  sectors?: any[];
  jobs?: any[];
  /** CAT emitidas: alimentam as alineas "d" e "e" do relatorio analitico. */
  catRecords?: any[];
  /** Matriz de treinamentos: indica as atividades criticas (7.5.3). */
  trainingRequirements?: any[];
  technicalProfessionals?: TechnicalProfessional[];
  technicalResponsibilities?: TechnicalResponsibility[];
  /** Revisao registrada no cadastro de documentos (lib/revisaoDocumento.ts). */
  revisao?: RevisaoRegistrada;
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const util = pageWidth - margin * 2;

  const emissao = dataDeHoje();
  const codigoDoDocumento = codigoDeEmissao('PCMSO', client, emissao, revisao);

  const unidadesDoCliente = (units || []).filter(
    (u: any) => u?.client_id === client.id && u?.status !== 'INACTIVE'
  );
  const estabelecimento = unidadesDoCliente[0] || null;
  // Uma fonte so: o grau do cadastro do cliente, o mesmo que a secao 1.1
  // imprime e que as regras de lib/pcmso.ts usam.
  const grauDeRisco = client?.risk_degree as any;

  const pendencias: Array<{ onde: string; texto: string }> = [];
  const pendente = (onde: string, texto: string) => {
    pendencias.push({ onde, texto });
    return `PENDENTE — ${texto}`;
  };

  // Item 7.4.1 "c": o medico responsavel e indicado POR CLIENTE.
  const coordenador = assinaturaDoCliente(
    'PCMSO_COORD', client, organization, emissao, technicalProfessionals, technicalResponsibilities
  );
  // So o medico ATRIBUIDO a este cliente e o responsavel. O "responsavel geral
  // da organizacao" que assinaturaDoCliente devolve na falta de atribuicao nao
  // e indicacao do empregador (7.4.1 "c"): no PCMSO ele nao aparece como tal.
  const nomeDoCoordenador = coordenador.origem === 'ATRIBUICAO' ? coordenador.nome : '';
  // Sem medico responsavel indicado (7.4.1 "c") o documento e MINUTA: sai
  // marcado em toda pagina, sem termo e sem data de assinatura preenchida.
  const minuta = !nomeDoCoordenador;
  const profissionalCoordenador = responsaveisDoCliente(
    technicalResponsibilities || [], technicalProfessionals || [], client.id, 'PCMSO_COORD', emissao
  )[0];
  const elaboradores = responsaveisDoCliente(
    technicalResponsibilities || [], technicalProfessionals || [], client.id, 'PCMSO_ELABORADOR', emissao
  );
  const examinadores = responsaveisDoCliente(
    technicalResponsibilities || [], technicalProfessionals || [], client.id, 'MEDICO_EXAMINADOR', emissao
  );
  const responsavelPgr = assinaturaDoCliente(
    'PGR_RESP', client, organization, emissao, technicalProfessionals, technicalResponsibilities
  );

  const gheDoCliente = (ghes || []).filter((g: any) => !g?.client_id || g.client_id === client.id);
  const colaboradoresDoCliente = (employees || []).filter((e: any) => e?.client_id === client.id);

  const montado = montarPcmso({
    cliente: client,
    ghes: gheDoCliente,
    riscos: risks,
    protocolos: examProtocols,
    colaboradores: colaboradoresDoCliente,
    treinamentos: trainingRequirements,
    cargos: jobs,
    pendenciaDoCoordenador: coordenador.origem === 'ATRIBUICAO' ? (coordenador.pendencia || null) : (coordenador.pendencia || 'nenhum médico atribuído a este cliente'),
    coordenadorSemRqe: Boolean(profissionalCoordenador) && !String(profissionalCoordenador?.rqe || '').trim(),
    semResponsavelPeloPgr: responsavelPgr.origem !== 'ATRIBUICAO',
    hoje: emissao
  });
  const atividades = montado.atividades;
  const dispensa = montado.dispensa;
  montado.faltas.forEach((f) => pendencias.push({ onde: `Seção ${f.secao}`, texto: `falta ${f.longo.replace(/\.+$/, '')}.` }));

  const nomeDoGhe = (id: string) => {
    const g = gheDoCliente.find((x: any) => x?.id === id);
    return g?.code || g?.name || 'GHE não encontrado';
  };
  const nomeDoExame = (codigo: string) => consultarProcedimento(codigo)?.nome || `código ${codigo}`;
  const ondeDe = (c: any) => {
    const setor = (sectors || []).find((s: any) => s?.id === c?.sector_id)?.name || c?.sector_name;
    const funcao = (jobs || []).find((j: any) => j?.id === c?.job_id)?.name || c?.job_title;
    return [setor, funcao].filter((x) => String(x || '').trim()).join(' / ') || gruposDoTrabalhador(c).map(nomeDoGhe).join('; ');
  };

  // ------------------------------------------------------------------
  // Auxiliares de desenho (o mesmo desenho do PGR e da AEP)
  // ------------------------------------------------------------------
  let curY = 0;

  const novaPagina = () => {
    doc.addPage();
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 16, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text(minuta ? 'MINUTA DE PCMSO — SEM MÉDICO RESPONSÁVEL INDICADO' : 'PCMSO — PROGRAMA DE CONTROLE MÉDICO DE SAÚDE OCUPACIONAL', margin, 10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(
      `${client.trade_name || client.legal_name || ''} · ${codigoDoDocumento}`,
      pageWidth - margin, 10, { align: 'right' }
    );
    doc.setFillColor(8, 145, 178);
    doc.rect(0, 16, pageWidth, 1, 'F');
    doc.setTextColor(15, 23, 42);
    curY = 22;
  };

  const garantirEspaco = (mm: number) => {
    if (pageHeight - 18 - curY < mm) novaPagina();
  };

  const tabela = (opcoes: any) => {
    autoTable(doc, {
      startY: curY,
      margin: { left: margin, right: margin, top: 22 },
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 1.8, overflow: 'linebreak' },
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold' },
      ...opcoes
    });
    curY = (doc as any).lastAutoTable.finalY + 4;
  };

  const secao = (texto: string) => {
    garantirEspaco(24);
    tabela({
      head: [[{
        content: texto,
        styles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8.5, cellPadding: 2.4 }
      }]],
      body: []
    });
  };

  const paragrafo = (texto: string, tamanho = 7.2) => {
    garantirEspaco(14);
    tabela({
      body: [[{ content: texto, styles: { fontSize: tamanho, cellPadding: 2.2, fillColor: [248, 250, 252] } }]]
    });
  };

  const lista = (itens: string[], tamanho = 7.2) => paragrafo(itens.map((t) => `• ${t}`).join('\n'), tamanho);

  const duasColunas = (titulo: string, linhas: Array<[string, string]>) => {
    garantirEspaco(20);
    tabela({
      head: [[{ content: titulo, colSpan: 2, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }]],
      body: linhas.map(([a, b]) => [
        { content: a, styles: { fontStyle: 'bold', cellWidth: util * 0.34 } },
        { content: b }
      ])
    });
  };

  // ==================================================================
  // CAPA
  // ==================================================================
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 46, 'F');
  doc.setTextColor(148, 163, 184);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  // A consultoria EMITE o documento; quem elabora e responde pelo PCMSO e o
  // medico (7.4.1 "c"), que vem identificado abaixo.
  doc.text(minuta ? 'MINUTA EMITIDA POR' : 'EMITIDO POR', margin, 13);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(organization.name || 'PREVSAFE SST', margin, 21);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  if (organization.document_number) doc.text(`CNPJ ${organization.document_number}`, margin, 27);
  doc.text(`Emitido em ${formatDate(emissao)}`, pageWidth - margin, 27, { align: 'right' });
  doc.setFillColor(8, 145, 178);
  doc.rect(0, 46, pageWidth, 3, 'F');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('PROGRAMA DE CONTROLE MÉDICO', pageWidth / 2, 76, { align: 'center' });
  doc.text('DE SAÚDE OCUPACIONAL', pageWidth / 2, 86, { align: 'center' });
  doc.setFontSize(40);
  doc.setTextColor(8, 145, 178);
  doc.text('PCMSO', pageWidth / 2, 106, { align: 'center' });

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(doc.splitTextToSize(PCMSO_NORMA_DE_REGENCIA, util - 20), pageWidth / 2, 118, { align: 'center' });
  doc.text('Elaborado considerando os riscos identificados e classificados pelo PGR (subitem 7.5.1)', pageWidth / 2, 132, { align: 'center', maxWidth: util });

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(client.legal_name || client.trade_name || '', pageWidth / 2, 168, { align: 'center', maxWidth: util });
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(
    (client.trade_name && client.trade_name !== client.legal_name) ? client.trade_name : '',
    pageWidth / 2, 175, { align: 'center', maxWidth: util }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(clientDocumentLine(client), pageWidth / 2, 182, { align: 'center' });
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(pageWidth / 2 - 30, 192, pageWidth / 2 + 30, 192);
  doc.text(codigoDoDocumento, pageWidth / 2, 202, { align: 'center' });
  doc.text(
    minuta
      ? 'Médico responsável pelo PCMSO: PENDENTE (subitem 7.4.1, "c")'
      : `Médico responsável pelo PCMSO: ${coordenador.linha || nomeDoCoordenador}`,
    pageWidth / 2, 208, { align: 'center', maxWidth: util }
  );
  if (minuta) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(180, 83, 9);
    doc.text(
      doc.splitTextToSize('MINUTA — sem médico responsável indicado pelo empregador, este documento não vale como PCMSO.', util - 20),
      pageWidth / 2, 220, { align: 'center' }
    );
  }

  // ==================================================================
  // CONTROLE DE REVISOES E TERMO
  // ==================================================================
  novaPagina();
  secao('CONTROLE DE REVISÕES');
  tabela({
    head: [['Revisão', 'Data', 'Descrição', 'Responsável']],
    body: [
      ...(revisao?.historico || []).map((anterior) => [
        rotuloDaRevisao(anterior.numero),
        formatDate(anterior.data.slice(0, 10)),
        anterior.descricao || 'Emissão registrada no cadastro de documentos',
        LINHA_PARA_PREENCHER
      ]),
      minuta
        ? ['Minuta', formatDate(emissao), 'Minuta: aguarda a indicação do médico responsável (subitem 7.4.1, "c")', LINHA_PARA_PREENCHER]
        : [revisao ? rotuloDaRevisao(revisao.numero) : LINHA_PARA_PREENCHER, formatDate(emissao),
            revisao
              ? 'Emissão registrada no cadastro de documentos'
              : 'Emissão gerada pelo sistema — confira o histórico de emissões e numere a revisão antes de entregar',
            nomeDoCoordenador]
    ],
    styles: { fontSize: 7, cellPadding: 1.8 }
  });
  paragrafo(
    revisao
      ? 'A numeração acima vem do cadastro de documentos do sistema, onde esta emissão foi ' +
        'registrada. A data é a de emissão deste PDF, não a de elaboração do programa.'
      : 'O sistema não controla a numeração de revisões nem registra as emissões anteriores deste ' +
        'PCMSO: a data acima é a de emissão deste PDF, não a de elaboração do programa.',
    6.8
  );
  paragrafo(PCMSO_SOBRE_A_REVISAO, 6.8);

  secao('TERMO DE RESPONSABILIDADE');
  if (minuta) paragrafo(
    'Sem médico responsável indicado, não há termo de responsabilidade: este documento é minuta. '
    + 'Ele só pode valer como PCMSO depois que o empregador indicar o médico (subitem 7.4.1, "c"), as '
    + 'pendências da seção 11.1 forem resolvidas e o médico o revisar e assinar.'
  );
  else paragrafo(
    'O médico responsável pelo PCMSO declara que este programa foi elaborado considerando os riscos '
    + 'ocupacionais identificados e classificados no inventário do PGR da organização (subitem 7.5.1) e '
    + 'que os demais médicos que realizarem os exames ocupacionais dos empregados devem conhecê-lo e '
    + 'atendê-lo (alínea "d" do subitem 7.5.4). A organização declara ciência de que lhe compete '
    + 'garantir a elaboração e efetiva implantação do PCMSO, custeá-lo sem ônus para o empregado e '
    + 'indicar o médico responsável (subitem 7.4.1). As assinaturas estão na seção 12.'
  );

  // ==================================================================
  // 1. IDENTIFICACAO
  // ==================================================================
  secao('1. IDENTIFICAÇÃO DA ORGANIZAÇÃO E DOS RESPONSÁVEIS');
  duasColunas('1.1 ORGANIZAÇÃO E ESTABELECIMENTO', [
    ['Razão social', client.legal_name || client.trade_name || NAO_INFORMADO],
    ['CNPJ ou CAEPF', clientDocumentLine(client)],
    ['Estabelecimento', estabelecimento?.name || client.trade_name || client.legal_name || NAO_INFORMADO],
    ['Endereço', [estabelecimento?.address || client.address, (estabelecimento?.city || client.city) && `${estabelecimento?.city || client.city}/${estabelecimento?.state || client.state || ''}`]
      .filter(Boolean).join(' — ') || NAO_INFORMADO],
    ['CNAE principal', cnaeLine(client)],
    ['Grau de risco (NR-04, Anexo I)', riskDegreeLine(client)],
    ['Porte', String(client?.porte || '').trim() || NAO_INFORMADO],
    ['Empregados ativos', String(montado.empregadosAtivos)]
  ]);

  if (dispensa.texto) {
    paragrafo(dispensa.texto, 6.8);
    lista(PCMSO_MEI_ME_EPP, 6.4);
    if (montado.grupos.some((g) => g.identificados.length > 0)) {
      paragrafo(
        'Atenção: pelo subitem 7.7.2 a organização informa ao médico que a função "não apresenta riscos ocupacionais". '
        + 'O inventário registra risco de outra natureza (seção 4.2), e essa informação precisa ser conciliada com ele antes de ser prestada.',
        6.6
      );
    }
  }

  duasColunas('1.2 RESPONSÁVEIS', [
    ['Médico responsável pelo PCMSO (subitem 7.4.1, "c")', coordenador.origem === 'ATRIBUICAO'
      ? `${coordenador.linha}${profissionalCoordenador && !String(profissionalCoordenador?.rqe || '').trim() ? '\nRQE: PENDENTE — veja a seção 11' : ''}`
      : 'PENDENTE — veja a seção 11'],
    ['Médico(s) que elaborou(aram) o PCMSO', elaboradores.length > 0 ? elaboradores.map(linhaDeAssinatura).join('\n') : 'Nenhum médico elaborador atribuído a este cliente além do responsável'],
    ['Médicos examinadores (emitentes do ASO)', examinadores.length > 0 ? examinadores.map(linhaDeAssinatura).join('\n') : 'Não atribuídos neste cliente: a organização garante que todo médico que examinar os empregados conheça e atenda este PCMSO (subitem 7.5.4, "d")'],
    ['Responsável pelo PGR', responsavelPgr.origem === 'ATRIBUICAO' ? responsavelPgr.linha : 'PENDENTE — veja a seção 11']
  ]);

  secao('1.3 Abrangência');
  tabela({
    head: [['GHE', 'Empregados ativos', 'Riscos identificados no PGR', 'Exame clínico periódico (subitem 7.5.8)']],
    body: montado.grupos.length > 0
      ? montado.grupos.map((g) => [g.nome, String(g.empregados), String(g.identificados.length),
        `no máximo a cada ${g.periodicidade.meses} meses`
          + (dispensa.possivel && g.periodicidade.meses === 12 ? ' (a cada 24, se confirmada a dispensa: subitem 7.7.1)' : '')])
      : [[{ content: 'PENDENTE — nenhum GHE cadastrado. Veja a seção 11.', colSpan: 4, styles: { textColor: [180, 83, 9], fontStyle: 'bold' } }]],
    styles: { fontSize: 6.8, cellPadding: 1.6, overflow: 'linebreak' }
  });

  // ==================================================================
  // 2. OBJETIVO, DIRETRIZES, BASE LEGAL E VEDACOES
  // ==================================================================
  novaPagina();
  secao('2. OBJETIVO, CAMPO DE APLICAÇÃO, DIRETRIZES E BASE LEGAL');
  secao('2.1 Objetivo (subitem 7.1.1)');
  paragrafo(PCMSO_OBJETIVO);
  secao('2.2 Campo de aplicação e harmonização (subitens 7.2.1 e 7.3.1)');
  paragrafo(`${PCMSO_CAMPO_DE_APLICACAO}\n${PCMSO_HARMONIZACAO}`);
  secao('2.3 Diretrizes (subitens 7.3.2, 7.3.2.1 e 7.3.2.2)');
  lista(PCMSO_DIRETRIZES, 6.8);
  paragrafo(`O PCMSO deve incluir ações de:\n${PCMSO_ACOES_DE_VIGILANCIA.join('\n')}`, 6.8);
  paragrafo(PCMSO_SEM_CARATER_DE_SELECAO, 7.2);
  paragrafo('Neste programa: nenhum exame se presta a selecionar, admitir ou recusar candidato por condição de saúde que não seja a aptidão para a função.', 6.8);

  secao('2.4 Base legal e normativa');
  tabela({
    head: [['Norma', 'Dispositivo', 'O que determina']],
    body: PCMSO_BASE_LEGAL.map((l) => [...l]),
    columnStyles: { 0: { cellWidth: util * 0.2, fontStyle: 'bold' }, 1: { cellWidth: util * 0.16 } },
    styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak' }
  });

  secao('2.5 Vedações: o que este PCMSO não prevê nem autoriza');
  tabela({
    head: [['Vedação', 'Texto da norma', 'Fonte']],
    body: PCMSO_VEDACOES.map((l) => [...l]),
    columnStyles: { 0: { cellWidth: util * 0.24, fontStyle: 'bold' }, 2: { cellWidth: util * 0.2 } },
    styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak' }
  });
  paragrafo(PCMSO_NOTA_HIV_POS_EXPOSICAO, 6.6);

  // ==================================================================
  // 3. RESPONSABILIDADES
  // ==================================================================
  secao('3. RESPONSABILIDADES');
  tabela({
    head: [['Quem', 'O que a norma atribui', 'Fonte']],
    body: [...PCMSO_RESPONSABILIDADES.map(([q, t, i]) => [q, t, `NR-07, ${i}`]), ...PCMSO_RESPONSABILIDADES_CFM.map((l) => [...l])],
    columnStyles: { 0: { cellWidth: util * 0.2, fontStyle: 'bold' }, 2: { cellWidth: util * 0.18 } },
    styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak' }
  });

  // ==================================================================
  // 4. INTEGRACAO COM O PGR
  // ==================================================================
  novaPagina();
  secao('4. INTEGRAÇÃO COM O PGR E RISCOS OCUPACIONAIS');
  secao('4.1 Base do programa');
  const datasDoInventario = montado.grupos.flatMap((g) => g.riscos)
    .map((r: any) => String(r?.updated_at || r?.created_at || '').slice(0, 10))
    .filter(Boolean)
    .sort();
  const ultimaDoInventario = datasDoInventario[datasDoInventario.length - 1];
  paragrafo(
    `${itemDaNr07('7.5.1')}\n${itemDaNr07('7.5.5')}\n`
    + `Inventário considerado nesta emissão: ${montado.grupos.reduce((t, g) => t + g.identificados.length, 0)} risco(s) identificado(s) em ${montado.grupos.length} GHE, `
    + (ultimaDoInventario ? `com última alteração registrada em ${formatDate(ultimaDoInventario)}` : 'sem data de alteração registrada no inventário')
    + `; PGR sob a responsabilidade de ${responsavelPgr.origem === 'ATRIBUICAO' ? responsavelPgr.nome : 'responsável PENDENTE (seção 11)'}. `
    + 'Toda alteração do inventário do PGR exige rever este programa.',
    6.8
  );

  secao('4.2 Riscos e possíveis agravos à saúde por GHE (alínea "a" do subitem 7.5.4)');
  if (montado.grupos.length === 0) paragrafo(pendente('4.2', 'nenhum GHE cadastrado com inventário de riscos (subitem 7.5.1).'));
  montado.grupos.forEach((g) => {
    garantirEspaco(30);
    tabela({
      head: [
        [{ content: `${g.nome} · ${g.empregados} empregado(s)`, colSpan: 4, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' } }],
        ['Perigo / fator de risco (PGR)', 'Classificação no PGR', 'Possíveis agravos à saúde', 'Anexo da NR-07']
      ],
      body: g.riscos.length === 0
        ? [[{ content: 'PENDENTE — GHE sem inventário de riscos no PGR (subitem 7.5.1).', colSpan: 4, styles: { textColor: [180, 83, 9], fontStyle: 'bold' } }]]
        : g.riscos.map((r: any) => {
          // O registro de que NAO ha risco nao se classifica nem tem agravo.
          if (ehAusenciaDeRisco(r)) {
            return [r?.agent_name || 'Ausência de risco ocupacional', 'Ausência de risco registrada no PGR', '—', '—'];
          }
          const c = classificarRisco(r?.severity, r?.probability);
          const anexos = [
            ...(agentesDoAnexoI([r]).length > 0 ? ['Anexo I (confirmar pelo CAS)'] : []),
            ...g.anexos.filter((a) => a.riscos.includes(r?.agent_name)).map((a) => `Anexo ${a.anexo}`)
          ].join(', ');
          return [
            `${r?.agent_name || 'Risco sem nome'}\n${String(r?.risk_category || '').trim() || 'categoria não informada'}`,
            c ? `${c.rotulo} (S${c.severidade} × P${c.probabilidade})` : 'PENDENTE — sem classificação',
            String(r?.health_effects || '').trim() || 'PENDENTE',
            anexos || '—'
          ];
        }),
      columnStyles: { 0: { cellWidth: util * 0.3 }, 1: { cellWidth: util * 0.18 }, 3: { cellWidth: util * 0.12 } },
      styles: { fontSize: 6.4, cellPadding: 1.4, overflow: 'linebreak' }
    });
  });

  // ==================================================================
  // 5. PLANEJAMENTO DOS EXAMES
  // ==================================================================
  novaPagina();
  secao('5. PLANEJAMENTO DOS EXAMES (alínea "b" do subitem 7.5.4)');
  secao('5.1 Exames obrigatórios e prazos (subitens 7.5.6 a 7.5.11)');
  paragrafo(`${itemDaNr07('7.5.6')}\n${itemDaNr07('7.5.7')}`, 6.8);
  tabela({
    head: [['Exame', 'Prazo e periodicidade (texto da NR-07)', 'Item']],
    body: PCMSO_EXAMES_E_PRAZOS.map((l) => [...l]),
    columnStyles: { 0: { cellWidth: util * 0.17, fontStyle: 'bold' }, 2: { cellWidth: util * 0.12 } },
    styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
  });
  const prazoDemissional = prazoDeDispensaDoDemissional(grauDeRisco);
  paragrafo(
    prazoDemissional
      ? `Nesta organização (grau de risco ${Number(grauDeRisco)}), o exame clínico demissional pode ser dispensado se o exame clínico ocupacional mais recente tiver sido realizado há menos de ${prazoDemissional} dias (subitem 7.5.11).`
      : pendente('5.1', 'grau de risco da organização, sem o qual não se sabe o prazo de dispensa do exame demissional (subitem 7.5.11).'),
    6.8
  );
  {
    // A dispensa do 7.5.11 e do exame CLINICO. Os complementares dos Anexos
    // tem regra propria na demissao.
    const anexosNaEmpresa = new Set(montado.grupos.flatMap((g) => g.anexos.map((a) => a.anexo)));
    const naDemissao: string[] = [];
    if (anexosNaEmpresa.has('II')) naDemissao.push(`${fonte('nr07-anexoII-4.1').texto}\n${fonte('nr07-anexoII-4.1.1').texto} (NR-07, Anexo II)`);
    if (anexosNaEmpresa.has('III')) naDemissao.push('Radiografia de tórax na demissão, conforme o último exame, nos prazos do Quadro 1 do Anexo III (transcrito na seção 5.4).');
    if (montado.grupos.some((g) => g.riscos.some(ehAsbesto))) naDemissao.push(`${fonte('nr15-anexo12-18').texto.split(' 18.1.')[0]} (NR-15, Anexo 12, item 18)`);
    if (naDemissao.length > 0) {
      paragrafo('A dispensa do subitem 7.5.11 alcança o exame clínico. Os exames complementares dos Anexos seguem a regra própria na demissão:', 6.8);
      lista(naDemissao, 6.4);
    }
  }

  secao('5.2 Periodicidade do exame clínico por GHE (subitem 7.5.8, II)');
  tabela({
    head: [['GHE', 'Regra aplicável', 'Na matriz de exames']],
    body: montado.grupos.map((g) => {
      const clinicos = g.protocolos.filter(ehAvaliacaoClinica);
      return [
        g.nome,
        g.periodicidade.motivo,
        clinicos.length === 0
          ? 'PENDENTE — sem protocolo de exame clínico'
          : clinicos.map((p: any) => `${p.periodicity_months ? `${p.periodicity_months} meses` : 'periodicidade não definida'}`).join('; ')
      ];
    }),
    columnStyles: { 0: { cellWidth: util * 0.2, fontStyle: 'bold' }, 2: { cellWidth: util * 0.22 } },
    styles: { fontSize: 6.6, cellPadding: 1.6, overflow: 'linebreak' }
  });
  paragrafo('Portadores de doenças crônicas que aumentem a susceptibilidade aos riscos ocupacionais seguem a periodicidade dos expostos: a cada ano ou a intervalos menores, a critério do médico responsável (subitem 7.5.8, II, "a").', 6.6);

  secao('5.3 Matriz de exames por GHE');
  if (montado.modelosNaoAdotados > 0) {
    paragrafo(`${montado.modelosNaoAdotados} protocolo(s)-modelo do sistema não integram este programa: só entram os exames cadastrados para este cliente.`, 6.6);
  }
  montado.grupos.forEach((g) => {
    garantirEspaco(30);
    tabela({
      head: [
        [{ content: g.nome, colSpan: 5, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' } }],
        ['Exame (Tabela 27 do eSocial)', 'Ocasiões', 'Periodicidade', 'Fundamento e justificativa', 'Preparo']
      ],
      body: g.protocolos.length === 0
        ? [[{ content: 'PENDENTE — nenhum exame planejado para este GHE.', colSpan: 5, styles: { textColor: [180, 83, 9], fontStyle: 'bold' } }]]
        : g.protocolos.map((p: any) => [
          `${codigoDo(p)} — ${String(p?.exam_name || '').trim() || nomeDoExame(codigoDo(p))}`
            + (procedimentoVedado(codigoDo(p)) ? `\nVEDADO — ${procedimentoVedado(codigoDo(p))?.fonte}. Não integra o programa: veja a seção 11.` : ''),
          (Array.isArray(p?.triggers) && p.triggers.length > 0)
            ? p.triggers.map((t: string) => OCASIOES.find((o) => o.valor === t)?.sigla || t).join(', ')
            : 'PENDENTE',
          Array.isArray(p?.triggers) && p.triggers.includes('PERIODICO')
            ? (Number(p?.periodicity_months) > 0 ? `${p.periodicity_months} meses` : 'PENDENTE')
            : '—',
          [
            p?.mandatory_by_standard === 'CRITERIO_MEDICO' ? 'A critério do médico (subitem 7.5.18)' : (String(p?.mandatory_by_standard || '').trim() || 'PENDENTE'),
            String(p?.technical_justification || '').trim() || (p?.mandatory_by_standard === 'CRITERIO_MEDICO' ? 'PENDENTE — justificativa técnica' : '')
          ].filter(Boolean).join('\n'),
          String(p?.preparation_instructions || '').trim() || '—'
        ]),
      columnStyles: { 0: { cellWidth: util * 0.26 }, 1: { cellWidth: util * 0.12 }, 2: { cellWidth: util * 0.12 } },
      styles: { fontSize: 6.2, cellPadding: 1.4, overflow: 'linebreak' }
    });
  });
  paragrafo('Legenda das ocasiões: ADM admissional · PER periódico · RT retorno ao trabalho · MR mudança de risco · DEM demissional (subitem 7.5.6).', 6.4);

  secao('5.4 Exames exigidos pelos Anexos da NR-07, conforme o inventário');
  const comAnexo = montado.grupos.filter((g) => g.anexos.length > 0);
  if (comAnexo.length === 0) {
    paragrafo('Nenhum risco do inventário aciona os Anexos II a V da NR-07 pelos critérios que o sistema confere (ruído acima do nível de ação, poeiras minerais, condições hiperbáricas, substâncias cancerígenas e radiações ionizantes). A exposição a agentes químicos com indicador biológico (Anexo I) é avaliada pelo médico responsável.', 6.8);
  } else {
    tabela({
      head: [['GHE', 'Anexo', 'Riscos que o acionam', 'O que o Anexo exige']],
      body: comAnexo.flatMap((g) => g.anexos.map((a) => [g.nome, `Anexo ${a.anexo} — ${a.titulo}`, a.riscos.join('; '), a.exigencia])),
      columnStyles: { 0: { cellWidth: util * 0.14 }, 1: { cellWidth: util * 0.2 }, 2: { cellWidth: util * 0.2 } },
      styles: { fontSize: 6.2, cellPadding: 1.4, overflow: 'linebreak' }
    });
  }
  paragrafo(PCMSO_ANEXO_I_TEXTO, 6.6);
  const doAnexoI = montado.grupos.flatMap((g) => agentesDoAnexoI(g.riscos).map((a) => [g.nome, a.agente, `${a.substancia} (CAS ${a.cas || 'não informado no Quadro'})`, `Quadro ${a.quadro}`]));
  if (doAnexoI.length > 0) {
    paragrafo('Agentes do inventário cujo nome coincide com substância dos Quadros 1 ou 2 do Anexo I. O inventário não traz o número CAS: o médico responsável confirma a substância e prevê o indicador biológico na periodicidade do subitem 7.5.13.', 6.6);
    tabela({
      head: [['GHE', 'Agente no inventário', 'Substância do Anexo I', 'Quadro']],
      body: doAnexoI,
      columnStyles: { 3: { cellWidth: 16 } },
      styles: { fontSize: 6.2, cellPadding: 1.4, overflow: 'linebreak' }
    });
  }
  if (comAnexo.some((g) => g.anexos.some((a) => a.anexo === 'III'))) {
    paragrafo(`${fonte('nr07-anexoIII-1').texto}\n${fonte('nr07-anexoIII-3.1').texto}`, 6.4);
    garantirEspaco(30);
    // A Helvetica do PDF nao desenha o sinal "menor ou igual" (U+2264): o
    // jsPDF troca a celula inteira para 16 bits e ela sai ilegivel.
    const linhasDoQuadro = fonte('nr07-anexoIII-q1').texto.replace(/\u2264/g, 'até').split('\n').map((l) => l.split(' | '));
    tabela({
      head: [[{ content: fonte('nr07-anexoIII-q1-titulo').texto, colSpan: 2, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' } }],
        linhasDoQuadro[0]],
      body: linhasDoQuadro.slice(1),
      columnStyles: { 0: { cellWidth: util * 0.3 } },
      styles: { fontSize: 6.2, cellPadding: 1.4, overflow: 'linebreak' }
    });
    paragrafo(`${fonte('nr07-anexoIII-q1-notas').texto}\nNo Quadro, "até" corresponde ao sinal "menor ou igual" do texto oficial.`, 6);
    lista([`${fonte('nr07-anexoIII-2.15').texto} (NR-07, Anexo III)`, `${fonte('nr07-anexoIII-2.15.1').texto} (NR-07, Anexo III)`], 6.2);
  }
  const temAsbesto = montado.grupos.some((g) => g.riscos.some(ehAsbesto));
  if (temAsbesto) {
    lista([
      `${fonte('nr15-anexo12-18').texto} (NR-15, Anexo 12)`,
      `${fonte('nr07-anexoIII-3.5').texto} (NR-07, Anexo III)`,
      `${fonte('nr07-anexoIII-2.17').texto} (NR-07, Anexo III)`,
      `${fonte('nr07-anexoIII-2.17.1').texto} (NR-07, Anexo III)`,
      `${fonte('nr07-anexoIII-2.17.2').texto} (NR-07, Anexo III)`
    ], 6.4);
  }
  const doAnexoV = montado.grupos.filter((g) => g.anexos.some((a) => a.anexo === 'V'));
  if (doAnexoV.length > 0) {
    secao('5.4.1 Atividades e funções com exposição a cancerígenos e radiações ionizantes (Anexo V, item 3.1)');
    paragrafo(`${fonte('nr07-anexoV-3.1').texto}\n${fonte('nr07-anexoV-3.1.1').texto}`, 6.6);
    tabela({
      head: [['GHE', 'Funções (empregados ativos)', 'Exposição identificada e classificada no PGR']],
      body: doAnexoV.map((g) => {
        const funcoes = funcoesDoGhe(colaboradoresDoCliente, g.ghe.id, jobs);
        return [
          g.nome,
          funcoes.length > 0 ? funcoes.join('; ') : 'PENDENTE — nenhuma função cadastrada (veja a seção 11)',
          g.anexos.filter((a) => a.anexo === 'V').flatMap((a) => a.riscos).join('; ')
        ];
      }),
      columnStyles: { 0: { cellWidth: util * 0.2, fontStyle: 'bold' } },
      styles: { fontSize: 6.2, cellPadding: 1.4, overflow: 'linebreak' }
    });
    const riscosV = doAnexoV.flatMap((g) => g.riscos);
    lista([
      ...(riscosV.some(ehCancerigeno) ? [`${fonte('nr07-anexoV-4.1.1').texto} (NR-07, Anexo V)`] : []),
      ...(riscosV.some(ehRadiacaoIonizante)
        ? [`${fonte('nr07-anexoV-5.1.1').texto} (NR-07, Anexo V)`, `${fonte('nr07-anexoV-5.2').texto} (NR-07, Anexo V)`, `${fonte('nr07-anexoV-5.3').texto} (NR-07, Anexo V)`]
        : [])
    ], 6.4);
  }

  secao('5.5 Atividades críticas e aptidões específicas (subitens 7.5.3 e 7.5.19.2)');
  paragrafo(`${itemDaNr07('7.5.3')}\n${PCMSO_ASO_APTIDOES_ESPECIFICAS}`, 6.8);
  if (atividades.length === 0) {
    paragrafo('Nem a matriz de treinamentos nem o inventário de riscos deste cliente indicam atividade crítica com exigência de aptidão específica. Se houver, cadastre o treinamento ou o risco correspondente para que este programa a alcance.', 6.8);
  } else {
    tabela({
      head: [['Atividade', 'Alcance', 'Exigência da NR (texto literal)', 'Fonte']],
      body: atividades.map((a) => [a.rotulo, a.alcance || 'todo o cliente', a.texto, a.fonte]),
      columnStyles: { 0: { cellWidth: util * 0.16, fontStyle: 'bold' }, 1: { cellWidth: util * 0.16 }, 3: { cellWidth: util * 0.14 } },
      styles: { fontSize: 6.2, cellPadding: 1.4, overflow: 'linebreak' }
    });
  }

  secao('5.6 Regras dos exames complementares (subitens 7.5.7 e 7.5.12 a 7.5.18)');
  lista(PCMSO_REGRAS_DOS_COMPLEMENTARES, 6.4);

  secao('5.7 Imunização (alínea "l" do subitem 7.3.2)');
  lista(PCMSO_IMUNIZACAO, 6.6);

  const setoriais = montado.setoriais;
  if (setoriais.length > 0) {
    secao('5.8 Exigências de NR setorial');
    setoriais.forEach((e) => {
      paragrafo(`${e.nr} — ${e.titulo}. ${e.motivo}`, 6.8);
      lista(e.itens, 6.2);
      if (e.aRedigir.length > 0) {
        paragrafo(`Conteúdo que a ${e.nr} manda constar do PCMSO e que este documento não redige. Sai abaixo o que o médico registrou, atribuído a ele e com a data; o item sem registro completo fica na seção 11.1 como pendência.`, 6.4);
        // Impresso como foi registrado: o sistema nao completa, nao resume e
        // nao poe texto no lugar do que falta.
        tabela({
          head: [['Exigência da NR', 'Conteúdo registrado']],
          body: e.aRedigir.map((item) => {
            const r = montado.conteudosSetoriais[item.chave];
            if (!r) {
              return [item.texto, { content: 'PENDENTE — sem registro completo (seção 11.1).', styles: { textColor: [180, 83, 9], fontStyle: 'bold' } }];
            }
            return [item.texto, r.forma === 'ANEXO'
              ? `Documento anexo a este PCMSO: ${String(r.anexo_titulo).trim()}, de ${formatDate(r.data)}.\nArquivado em: ${String(r.anexo_local).trim()}.\nRedigido por ${String(r.autor).trim()}.`
              : `${String(r.texto).trim()}\n\nRedigido por ${String(r.autor).trim()} em ${formatDate(r.data)}.`];
          }),
          columnStyles: { 0: { cellWidth: util * 0.3, fontStyle: 'bold' } },
          styles: { fontSize: 6.4, cellPadding: 1.8, overflow: 'linebreak' }
        });
      }
      if (e.avisos.length > 0) lista(e.avisos, 6.2);
    });
    if (setoriais.some((e) => e.nr === 'NR-32')) {
      // Alinea "c" do subitem 32.2.3.1: identificacao NOMINAL dos expostos.
      // Exposicao, e nao dado de saude: nome, funcao, local e risco.
      const biologicos = new Map<string, string[]>();
      montado.grupos.forEach((g) => {
        const agentes = g.riscos.filter((r: any) => /^BIOL/i.test(String(r?.risk_category || ''))).map((r: any) => r?.agent_name || 'agente biológico');
        if (agentes.length > 0) biologicos.set(g.ghe.id, agentes);
      });
      // "Local em que desempenham suas atividades": o setor do cadastro.
      const setorDe = (c: any) =>
        (sectors || []).find((x: any) => x?.id === c?.sector_id)?.name || String(c?.sector_name || '').trim();
      const expostosAtivos = colaboradoresDoCliente
        .filter((c: any) => c?.status !== 'DISMISSED' && gruposDoTrabalhador(c).some((id) => biologicos.has(id)));
      const semSetor = expostosAtivos.filter((c: any) => !setorDe(c)).length;
      if (semSetor > 0) {
        pendencias.push({ onde: 'Seção 5.8.1', texto: `falta o setor (local) de ${semSetor} trabalhador(es) exposto(s) a risco biológico (NR-32, subitem 32.2.3.1, "c").` });
      }
      const expostos = expostosAtivos
        .map((c: any) => [
          c?.name || 'Nome não informado',
          (jobs || []).find((j: any) => j?.id === c?.job_id)?.name || c?.job_title || NAO_INFORMADO,
          setorDe(c) || 'PENDENTE — setor não cadastrado',
          [...new Set(gruposDoTrabalhador(c).flatMap((id) => biologicos.get(id) || []))].join('; ')
        ]);
      secao('5.8.1 Relação nominal dos expostos a risco biológico (NR-32, subitem 32.2.3.1, "c")');
      paragrafo('Exigida pela NR-32. Traz só a exposição — nome, função, local e risco —, sem nenhum dado de saúde.', 6.6);
      tabela({
        head: [['Trabalhador', 'Função', 'Local (setor)', 'Risco biológico']],
        body: expostos.length > 0
          ? expostos
          : [[{ content: pendente('5.8.1', 'nenhum empregado ativo em GHE com risco biológico no inventário: confirme o inventário de um serviço de saúde.'), colSpan: 4, styles: { textColor: [180, 83, 9] } }]],
        styles: { fontSize: 6.2, cellPadding: 1.4, overflow: 'linebreak' }
      });
    }
  }

  // ==================================================================
  // 6. CRITERIOS E CONDUTAS
  // ==================================================================
  novaPagina();
  secao('6. CRITÉRIOS DE INTERPRETAÇÃO E CONDUTAS (alínea "c" do subitem 7.5.4)');
  secao('6.1 Critérios de interpretação por exame');
  // O exame clinico entra quando o GHE tem risco identificado: o criterio diz o
  // que a anamnese e o exame fisico investigam diante dos agravos da 4.2.
  const criterios = montado.grupos.flatMap((g) => g.protocolos
    .map((p: any) => [g.nome, `${codigoDo(p)} — ${String(p?.exam_name || '').trim() || nomeDoExame(codigoDo(p))}`, criterioDoExame(p)]));
  tabela({
    head: [['GHE', 'Exame', 'Critério de interpretação e conduta']],
    body: criterios.length > 0
      ? criterios
      : [[{ content: 'Nenhum exame com critério a declarar.', colSpan: 3 }]],
    columnStyles: { 0: { cellWidth: util * 0.16 }, 1: { cellWidth: util * 0.3 } },
    styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak' }
  });
  secao('6.2 Condutas diante de achados');
  lista(PCMSO_CONDUTAS, 6.6);
  lista(PCMSO_CONDUTAS_LEGAIS, 6.6);

  // ==================================================================
  // 7. ASO
  // ==================================================================
  secao('7. ATESTADO DE SAÚDE OCUPACIONAL — ASO (subitem 7.5.19)');
  paragrafo(PCMSO_ASO_EMISSAO, 6.8);
  paragrafo(`O ASO deve conter no mínimo (subitem 7.5.19.1):\n${PCMSO_ASO_CONTEUDO.join('\n')}`, 6.8);
  paragrafo(`${PCMSO_ASO_APTIDOES_ESPECIFICAS}\n${PCMSO_ASO_RECIBO}`, 6.8);
  lista(PCMSO_ASO_CFM, 6.6);

  // ==================================================================
  // 8. PRONTUARIO, SIGILO E DADOS
  // ==================================================================
  novaPagina();
  secao('8. PRONTUÁRIO, SIGILO E PROTEÇÃO DE DADOS DE SAÚDE');
  lista(PCMSO_PRONTUARIO, 6.6);
  const riscosDoCliente = montado.grupos.flatMap((g) => g.riscos);
  if (riscosDoCliente.some(ehCancerigeno)) {
    paragrafo(`Há exposição a substância química cancerígena indicada no inventário (seção 5.4). ${fonte('nr07-anexoV-4.1').texto} (NR-07, Anexo V)`, 6.8);
  }
  if (riscosDoCliente.some(ehRadiacaoIonizante)) {
    paragrafo(`Há exposição a radiação ionizante indicada no inventário (seção 5.4). ${fonte('nr07-anexoV-5.4').texto} (NR-07, Anexo V)`, 6.8);
  }
  lista(PCMSO_PRONTUARIO_CFM, 6.4);
  lista(PCMSO_GUARDA_DO_PRONTUARIO, 6.4);
  lista(PCMSO_SIGILO, 6.4);

  // ==================================================================
  // 9. RELATORIO ANALITICO
  // ==================================================================
  novaPagina();
  secao('9. RELATÓRIO ANALÍTICO (subitens 7.5.4, "e", e 7.6.2 a 7.6.6)');
  paragrafo(`${PCMSO_RELATORIO_CAPUT}\n${PCMSO_RELATORIO_CONTEUDO.join('\n')}`, 6.6);
  lista(PCMSO_RELATORIO_REGRAS, 6.4);

  // Doze meses antes da emissao. somarMesesISO nao subtrai: a conta e feita
  // aqui, e Date ajusta 29/02 para 01/03.
  const periodo = (() => {
    const [a, m, d] = emissao.split('-').map(Number);
    return { inicio: new Date(Date.UTC(a - 1, m - 1, d)).toISOString().slice(0, 10), fim: emissao };
  })();
  const relatorio = relatorioAnalitico({
    colaboradores: colaboradoresDoCliente, cats: catRecords, periodo, ondeDe, nomeDoExame, resultados: examResults
  });
  // NR-36 (36.12.6 e 36.12.7) acrescenta conteudo ao relatorio: a forma
  // simplificada do 7.6.6 nao serve.
  const exigeRelatorioCompleto = setoriais.some((e) => e.relatorioCompleto);
  const simplificado = relatorioPodeSerSimplificado(grauDeRisco, montado.empregadosAtivos) && !exigeRelatorioCompleto;
  if (dispensa.possivel) {
    paragrafo(`${itemDaNr07('7.7.4')}\nConfirmada a dispensa do PCMSO (seção 1.1), o relatório analítico não é exigido; não confirmada, vale o que segue.`, 6.6);
  }
  paragrafo(
    `Período apurado pelo sistema: de ${formatDate(periodo.inicio)} a ${formatDate(periodo.fim)}, os 12 meses anteriores a esta emissão. O sistema não registra a data do relatório anterior: o médico responsável confere o período com ela. `
    + 'Os números são agregados: nenhum nome, CPF ou diagnóstico individual consta desta seção. '
    + (simplificado
      ? 'Esta organização se enquadra no subitem 7.6.6: o relatório pode trazer só as alíneas "a" e "b", e é assim que o sistema o apresenta. O médico responsável pode optar pelo relatório completo.'
      : `Critério de sigilo deste programa (Código de Ética Médica, art. 76): nas alíneas "c" e "d", setor ou função com menos de ${MINIMO_PARA_CATEGORIZAR} trabalhadores — na alínea "c", examinados no período — é somado aos demais pequenos; se a soma ficar abaixo de ${MINIMO_PARA_CATEGORIZAR}, a linha é omitida, assim como a linha com no máximo um resultado normal, em que quem foi examinado saberia o resultado dos demais. Resultado anormal é o alterado, o estável e o agravamento.`)
    + (exigeRelatorioCompleto ? ' A NR-36 acrescenta conteúdo ao relatório analítico (subitens 36.12.6 e 36.12.7, seção 5.8): a forma simplificada do subitem 7.6.6 não se aplica.' : ''),
    6.6
  );
  const linhasDoRelatorio: Array<[string, string]> = [
    ['a) Exames clínicos realizados', String(relatorio.examesClinicos)],
    ['b) Exames complementares, por tipo', relatorio.complementares.length > 0 ? relatorio.complementares.map((c) => `${c.codigo} ${c.nome}: ${c.quantidade}`).join('\n') : 'Nenhum registrado no período'],
    ['c) Resultados anormais, por exame e setor/função', relatorio.resultadosDisponiveis
      ? [
        // Nota fixa: contar as linhas omitidas revelaria que ha anormal num grupo pequeno.
        ...relatorio.anormais.map((a) => `${a.exame} — ${a.onde}: ${a.anormais} resultado(s) anormal(is) em ${a.total} exame(s)`),
        'Linhas que o critério de sigilo acima omite não são contadas nem indicadas.',
        ...(relatorio.semResultado > 0
          ? [`${relatorio.semResultado} exame(s) complementar(es) do período sem resultado lançado no prontuário ficam fora desta contagem.`]
          : [])
      ].join('\n')
      // Quem emite sem o papel Saude nao recebe os resultados: dizer "nenhum
      // anormal" afirmaria o que o documento nao apurou.
      : `${RESULTADO_RESTRITO}: esta via foi emitida por conta sem esse papel e não apura a alínea. O médico responsável (papel Saúde) emite a via com ela.`],
    ['d) Doenças relacionadas ao trabalho (casos novos com CAT no período), por setor/função', relatorio.doencasNovas.length > 0 ? relatorio.doencasNovas.map((d) => `${d.chave}: ${d.quantidade}`).join('\n') : 'Nenhuma CAT de doença no período'],
    ['e) CAT emitidas no período, por tipo', relatorio.catsPorTipo.length > 0 ? relatorio.catsPorTipo.map((c) => `${c.chave}: ${c.quantidade}`).join('\n') : 'Nenhuma CAT registrada no período'],
    ['f) Análise comparativa e discussão', 'A cargo do médico responsável pelo PCMSO, ao apresentar e discutir o relatório com os responsáveis por SST e com a CIPA (subitem 7.6.5). O sistema não a redige.']
  ];
  duasColunas('9.1 DADOS APURADOS', simplificado ? linhasDoRelatorio.slice(0, 2) : linhasDoRelatorio);
  if (relatorio.semCodigoValido > 0) {
    paragrafo(pendente('9', `${relatorio.semCodigoValido} exame(s) complementar(es) registrado(s) em ASO sem código válido da Tabela 27, fora da contagem por tipo (alínea "b" do subitem 7.6.2).`), 6.6);
  }
  if (!simplificado) {
    paragrafo('Prevalência das doenças relacionadas ao trabalho (alínea "d"): exige os prontuários, que estão sob a guarda do médico responsável (subitem 7.6.1). Ele a informa ao discutir o relatório; o sistema apura só os casos novos com CAT.', 6.4);
  }
  // O relatorio e do medico responsavel (7.6.2) e e apresentado e discutido
  // com os responsaveis por SST e com a CIPA, quando existente (7.6.5): tem
  // assinatura e data proprias, nao as da emissao do programa.
  garantirEspaco(ASSINATURA_ALTURA_MM * 2 + 12);
  tabela({
    head: [['Relatório analítico', 'Nome, registro e data', 'Assinatura (manual ou digital com certificado ICP-Brasil)']],
    body: [
      ['Elaborado pelo médico responsável pelo PCMSO (subitem 7.6.2)',
        `${minuta ? LINHA_PARA_PREENCHER : (coordenador.linha || nomeDoCoordenador)}\nData: ${LINHA_PARA_PREENCHER}`, ''],
      ['Apresentado e discutido com os responsáveis por SST e com a CIPA, quando existente (subitem 7.6.5)',
        `${LINHA_PARA_PREENCHER}\nData: ${LINHA_PARA_PREENCHER}`, '']
    ],
    styles: { fontSize: 6.6, cellPadding: 2.2, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 52 },
      1: { cellWidth: util - 52 - ASSINATURA_LARGURA_MM },
      2: { cellWidth: ASSINATURA_LARGURA_MM, minCellHeight: ASSINATURA_ALTURA_MM }
    }
  });

  // ==================================================================
  // 10. ESOCIAL
  // ==================================================================
  secao('10. ESOCIAL — EVENTO S-2220');
  lista(PCMSO_ESOCIAL, 6.6);

  // ==================================================================
  // 11. CHECKLIST E PENDENCIAS
  // ==================================================================
  novaPagina();
  secao('11. CHECKLIST DE CONFORMIDADE E PENDÊNCIAS');
  const secoesComPendencia = new Set(montado.faltas.map((f) => f.secao));
  // Pendencia que so o PDF apura (setor da relacao nominal) tambem conta.
  pendencias.forEach((p) => secoesComPendencia.add(p.onde.replace(/^Seção\s+/, '')));
  tabela({
    head: [['Requisito', 'Norma', 'Onde', 'Situação']],
    // Sem NR setorial, a linha dela nao tem onde apontar.
    body: PCMSO_CHECKLIST.filter((item) => item.onde !== '5.8' || setoriais.length > 0).map((item) => {
      const pend = item.secoes.some((s) => secoesComPendencia.has(s));
      const situacao = pend ? 'pendente' : (item.secoes.length === 0 ? 'atestar' : 'conferido');
      return [item.requisito, item.norma, item.onde, {
        content: PCMSO_CHECKLIST_SITUACOES[situacao],
        styles: {
          textColor: situacao === 'pendente' ? [180, 83, 9] : situacao === 'conferido' ? [21, 128, 61] : [51, 65, 85],
          fontStyle: 'bold'
        }
      }];
    }),
    columnStyles: { 1: { cellWidth: util * 0.17 }, 2: { cellWidth: util * 0.1 }, 3: { cellWidth: util * 0.15 } },
    styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak' }
  });
  paragrafo(PCMSO_CHECKLIST_LEGENDA, 6.4);
  lista(PCMSO_ADVERTENCIAS, 6.4);

  secao(`11.1 Pendências deste PCMSO (${pendencias.length})`);
  if (pendencias.length === 0) {
    paragrafo('Nenhuma pendência no cadastro. A conformidade se confirma pela implantação: exames feitos nos prazos, ASO entregues, prontuários guardados e relatório analítico discutido.');
  } else {
    paragrafo('Enquanto houver pendência, este documento não atende integralmente à NR-07. Cada linha aponta o que falta e onde.', 6.8);
    tabela({
      head: [['Onde', 'O que falta']],
      body: pendencias.map((p) => [p.onde, p.texto]),
      columnStyles: { 0: { cellWidth: util * 0.2, fontStyle: 'bold' } },
      styles: { fontSize: 6.4, cellPadding: 1.5, overflow: 'linebreak' }
    });
  }

  // O que nenhum cadastro comprova. O medico atesta ao assinar; a fiscalizacao
  // confere na implantacao.
  secao('11.2 Itens a atestar pelo médico responsável');
  lista([
    'O conteúdo técnico deste programa — agravos, exames, periodicidades e critérios — corresponde aos riscos do PGR (subitens 7.5.1 e 7.5.4).',
    `Registro do médico como responsável por este PCMSO no CRM do estado em que atua (Resolução CFM nº 2.376/2024, art. 3º, transcrito na seção 3).`,
    'Os médicos que realizam os exames foram orientados sobre os riscos e as condutas deste programa (Anexo V, item 3.1.1, quando houver exposição a cancerígeno ou radiação ionizante; Resolução CFM nº 2.323/2022, art. 5º, § 1º).',
    ...(montado.grupos.some((g) => agentesDoAnexoI(g.riscos).length > 0)
      ? ['Agentes do inventário com nome de substância do Anexo I (seção 5.4): substância confirmada pelo número CAS e indicador biológico decidido.']
      : []),
    ...setoriais.flatMap((e) => e.atestar)
  ], 6.4);
  paragrafo('As obrigações da organização não estão nesta lista: ela as declara na seção 12.', 6.4);

  // ==================================================================
  // 12. ASSINATURAS
  // ==================================================================
  secao('12. ENCERRAMENTO E ASSINATURAS');
  paragrafo(`${fonte('nr01-1.6.2').texto} (NR-01, subitem 1.6.2)`, 6.8);
  if (minuta) paragrafo('Minuta: as assinaturas abaixo só se colhem depois que o médico responsável for indicado e revisar o documento.', 6.8);
  paragrafo(
    `Declaração da organização. Ao assinar, o responsável legal declara que a organização se obriga a:\n${[
      ...PCMSO_DECLARACAO_DA_ORGANIZACAO,
      ...setoriais.flatMap((e) => e.organizacao.map((x) => `${x};`))
    ].map((x) => `• ${x}`).join('\n')}`,
    6.6
  );
  const identificacao = (nome: string, cargo: string, data: string) => `${nome}\nRegistro / cargo: ${cargo}\nData: ${data}`;
  garantirEspaco(ASSINATURA_ALTURA_MM * 3 + 16);
  tabela({
    head: [['Função', 'Nome, registro e data', 'Assinatura (manual ou digital com certificado ICP-Brasil)']],
    body: [
      // A data e a da assinatura, nao a da emissao: fica em branco.
      ['Médico responsável pelo PCMSO', identificacao(
        nomeDoCoordenador || LINHA_PARA_PREENCHER,
        nomeDoCoordenador ? (coordenador.registro || LINHA_PARA_PREENCHER) : LINHA_PARA_PREENCHER,
        LINHA_PARA_PREENCHER), ''],
      ['Responsável legal da organização (declaração acima)', identificacao(
        estabelecimento?.legal_representative?.trim() || LINHA_PARA_PREENCHER, LINHA_PARA_PREENCHER, LINHA_PARA_PREENCHER), '']
    ],
    styles: { fontSize: 6.8, cellPadding: 2.4, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 44 },
      1: { cellWidth: util - 44 - ASSINATURA_LARGURA_MM },
      2: { cellWidth: ASSINATURA_LARGURA_MM, minCellHeight: ASSINATURA_ALTURA_MM }
    },
    didDrawCell: (dados: any) => {
      if (dados.section !== 'body' || dados.column.index !== 2) return;
      const linhaY = dados.cell.y + dados.cell.height - 7;
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.15);
      doc.line(dados.cell.x + 5, linhaY, dados.cell.x + dados.cell.width - 5, linhaY);
    }
  });

  const totalDePaginas = (doc as any).internal.getNumberOfPages();
  for (let p = 1; p <= totalDePaginas; p++) {
    doc.setPage(p);
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(`${minuta ? 'MINUTA · ' : ''}${codigoDoDocumento} · emitido em ${formatDate(emissao)}`, margin, pageHeight - 8);
    doc.text(`${p} / ${totalDePaginas}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
    if (minuta) {
      // Marca d'agua translucida sobre o conteudo, em toda pagina.
      const GState = (doc as any).GState;
      doc.saveGraphicsState();
      if (GState) doc.setGState(new GState({ opacity: 0.12 }));
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(72);
      doc.setTextColor(180, 83, 9);
      doc.text('MINUTA', pageWidth / 2 - 48, pageHeight / 2 + 30, { angle: 45 });
      doc.restoreGraphicsState();
    }
  }

  doc.save(`pcmso-nr07-${(client.trade_name || client.legal_name || 'cliente').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}

/**
 * LTCAT - Laudo Tecnico das Condicoes Ambientais do Trabalho.
 *
 * ELEMENTOS DO ART. 276 DA IN PRES/INSS 128/2022 (auditoria 28/12/2026)
 *
 * A versao anterior gerava cabecalho, uma tabela GHE x agente e a prancha,
 * intitulada "LTCAT - INSS" mesmo sem responsavel atribuido ou com o
 * inventario vazio, e sem assinatura nem data ao final. Faltavam o carater
 * coletivo, a caracterizacao do ambiente e das atividades, fontes
 * geradoras, via e periodicidade de exposicao, metodologia, medidas de
 * controle e a conclusao fundamentada - justamente o que o INSS confere
 * para aceitar o laudo como lastro do S-2240 e do PPP.
 *
 * Agora: agente so entra na conclusao se tiver codigo valido da Tabela 24
 * (Anexo IV do Decreto 3.048/1999) - filtrar so por categoria deixava
 * agente fora do Anexo IV sair como "nocivo". Fisico/quimico/biologico sem
 * codigo valido vira pendencia nomeada, nao conclusao. Com pendencia, o
 * documento sai como MINUTA, no titulo e em faixa, como o PGR e o PCMSO.
 */
export function exportLTCATDocumentPdf({
  client,
  organization,
  risks = [],
  ghes = [],
  employees = [],
  technicalProfessionals = [],
  technicalResponsibilities = [],
  retornarBytes = false
}: {
  client: Client;
  organization: Organization;
  risks: any[];
  ghes: any[];
  employees: Employee[];
  technicalProfessionals?: TechnicalProfessional[];
  technicalResponsibilities?: TechnicalResponsibility[];
  retornarBytes?: boolean;
}): PdfGerado | void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const emissao = dataDeHoje();
  const assinatura = assinaturaDoCliente(
    'LTCAT_RESP', client, organization, emissao, technicalProfessionals, technicalResponsibilities
  );

  // ---- Triagem dos agentes: Anexo IV ou pendencia, nunca conclusao torta.
  const pendencias: string[] = [];
  if (assinatura.pendencia) pendencias.push(assinatura.pendencia);
  if (!assinatura.registro) {
    pendencias.push(
      'Responsável técnico sem registro profissional (CREA/CRM) cadastrado. O LTCAT deve ser ' +
      'elaborado por médico do trabalho ou engenheiro de segurança do trabalho ' +
      '(Lei 8.213/91, art. 58, § 1º).'
    );
  }

  const semAcento = (t: string) =>
    String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const ehFisQuiBio = (r: any) =>
    ['FISICO', 'QUIMICO', 'BIOLOGICO'].some((c) => semAcento(r?.risk_category).startsWith(c));

  interface AgenteLtcat { ghe: any; risco: any; codigo: string; nomeOficial: string }
  const agentes: AgenteLtcat[] = [];
  ghes.forEach((ghe: any) => {
    risks
      .filter((r: any) => r.ghe_id === ghe.id && r.status !== 'INACTIVE')
      .forEach((r: any) => {
        if (ehFatorErgonomico(r) || ehRiscoDeAcidente(r)) return;
        const agente = consultarAgente(r.risk_code_table_24);
        if (agente && agente.codigo !== CODIGO_AUSENCIA_DE_RISCO) {
          agentes.push({ ghe, risco: r, codigo: agente.codigo, nomeOficial: agente.nome });
        } else if (ehFisQuiBio(r)) {
          pendencias.push(
            `O risco "${r.agent_name || 'sem nome'}" (${ghe.code || ghe.name || 'GHE'}) é ` +
            `${String(r.risk_category || '').toLowerCase()} e não tem código válido da Tabela 24. ` +
            'Ele ficou fora da conclusão: confirme se o agente consta do Anexo IV do Decreto ' +
            '3.048/1999 e informe o código no inventário, ou registre por que não consta.'
          );
        }
      });
  });
  if (agentes.length === 0) {
    pendencias.push(
      'Nenhum agente nocivo do Anexo IV caracterizado. Este documento não conclui pela ' +
      'existência nem pela inexistência de exposição e não deve embasar o S-2240 nem o PPP ' +
      'até o inventário ser concluído.'
    );
  }
  if (agentes.length > 0) {
    // Art. 276, XII: a data da REALIZACAO da avaliacao ambiental. O cadastro
    // nao tem esse campo; emissao nao substitui coleta (quebra o vinculo com
    // PPP/S-2240 e o art. 279). Pendencia dura: LTCAT sai minuta ate existir.
    pendencias.push(
      'Data da avaliação ambiental não registrada (IN PRES/INSS 128/2022, art. 276, XII): ' +
      'o cadastro não guarda a data da coleta, e a data de emissão não a substitui.'
    );
    pendencias.push(
      'Metodologia estruturada incompleta: equipamento (modelo/nº de série), calibração, ' +
      'estratégia de amostragem e avaliador da coleta não são campos do cadastro (art. 276, VIII).'
    );
  }
  agentes.forEach(({ ghe, risco: r }) => {
    const onde = `"${r.agent_name}" (${ghe.code || ghe.name || 'GHE'})`;
    if (!r.generating_source?.trim()) pendencias.push(`Fonte geradora não registrada para ${onde}.`);
    if (!r.propagation_path?.trim()) pendencias.push(`Via de exposição não registrada para ${onde}.`);
    if (!r.operational_situation?.length) {
      pendencias.push(`Periodicidade/tempo de exposição não registrados para ${onde} (art. 276, VII).`);
    }
    if (r.evaluation_type === 'QUANTITATIVA' && !r.measurement_methodology?.trim()) {
      pendencias.push(`Metodologia de medição não registrada para ${onde}.`);
    }
    if (r.epc_implemented && r.epc_effective) {
      pendencias.push(`Eficácia do EPC apenas declarada no cadastro, sem evidência anexada, para ${onde} (Lei 8.213/91, art. 58, § 2º).`);
    }
    if ((r.epis || []).some((e: any) => e?.is_effective)) {
      pendencias.push(`Eficácia de EPI apenas declarada no cadastro, sem evidência anexada, para ${onde} (Lei 8.213/91, art. 58, § 2º).`);
    }
    if (!r.ltcat_technical_conclusion?.trim()) {
      pendencias.push(`Conclusão técnica não registrada para ${onde}: o laudo não conclui por conta própria.`);
    }
    if (r.special_retirement_applies && !r.gfip_code) {
      pendencias.push(`Aposentadoria especial indicada sem código GFIP para ${onde}: enquadramento incompleto.`);
    }
  });

  const minuta = pendencias.length > 0;

  // ---- Cabecalho
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(organization.name || 'PREVSAFE SST', margin, 12);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(
    minuta
      ? 'MINUTA DE LTCAT — COM PENDÊNCIAS (SEÇÃO 5)'
      : 'LAUDO TÉCNICO DAS CONDIÇÕES AMBIENTAIS DO TRABALHO (LTCAT)',
    margin, 18
  );
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('LEGISLAÇÃO PREVIDENCIÁRIA', pageWidth - margin, 12, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Emissão: ${formatDate(emissao)}`, pageWidth - margin, 18, { align: 'right' });
  doc.setFillColor(168, 85, 247);
  doc.rect(0, 28, pageWidth, 2, 'F');

  let y = 34;
  if (minuta) {
    doc.setFillColor(254, 243, 199);
    doc.roundedRect(margin, y, pageWidth - margin * 2, 12, 2, 2, 'F');
    doc.setTextColor(146, 64, 14);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `MINUTA — ${pendencias.length} pendência(s) na seção 5. Não assine nem entregue como LTCAT concluído.`,
      pageWidth / 2, y + 7.5, { align: 'center' }
    );
    y += 16;
  }

  const secao = (titulo: string, corpo: any[][]) => {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'grid',
      head: [[{
        content: titulo, colSpan: 2,
        styles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 }
      }]],
      body: corpo,
      styles: { fontSize: 7.2, cellPadding: 2 },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 42 } }
    });
    y = (doc as any).lastAutoTable.finalY + 6;
  };
  const falta = (texto: string) => `NÃO INFORMADO — ${texto}`;

  // ---- 1. Identificacao (art. 276: empresa, carater, responsavel, data)
  secao('1. IDENTIFICAÇÃO', [
    ['Empresa', client.legal_name || client.trade_name || falta('razão social')],
    ['Inscrição', clientDocumentLine(client)],
    ['Endereço', [client.address, client.neighborhood, client.city, client.state]
      .filter(Boolean).join(', ') || falta('endereço do estabelecimento')],
    ['Caráter do laudo', 'Coletivo, por Grupo Homogêneo de Exposição (GHE) conforme agrupamento registrado; homogeneidade de setor/funções não conferida pelo sistema'],
    ['Responsável técnico', assinatura.linha],
    ['Data da avaliação ambiental', falta('data da coleta — art. 276, XII (ver pendências)')],
    ['Data de emissão', formatDate(emissao)]
  ]);

  // ---- 2. Caracterizacao dos ambientes e atividades, por GHE
  const ghesComAgente = [...new Map(agentes.map((a) => [a.ghe.id, a.ghe])).values()];
  secao('2. CARACTERIZAÇÃO DOS AMBIENTES E DAS ATIVIDADES', ghesComAgente.length > 0
    ? ghesComAgente.flatMap((ghe: any) => [
        [`${ghe.code || 'GHE'} — ${ghe.name || ''}`, ghe.environment_description?.trim() || falta('descrição do ambiente de trabalho')],
        ['Setor(es) / funções', (ghe.sector_ids?.length || ghe.job_ids?.length)
          ? `${ghe.sector_ids?.length || 0} setor(es) e ${ghe.job_ids?.length || 0} função(ões) vinculados ao GHE no cadastro (nomes no cadastro de setores/cargos)`
          : falta('setor e funções do grupo — art. 276, III')],
        ['Atividades', ghe.description?.trim() || falta('descrição das atividades do grupo')],
        ['Jornada', ghe.work_schedule_description?.trim() || falta('jornada e turnos')],
        ['Trabalhadores expostos', ghe.total_exposed_workers
          ? String(ghe.total_exposed_workers)
          : falta('número de trabalhadores do grupo')]
      ])
    : [['Ambientes', 'Nenhum GHE com agente do Anexo IV caracterizado (ver pendências).']]);

  // ---- 3. Agentes: fonte, via/periodicidade, metodologia, controles
  secao('3. AGENTES NOCIVOS — AVALIAÇÃO E MEDIDAS DE CONTROLE', agentes.length > 0
    ? agentes.flatMap(({ ghe, risco: r, codigo, nomeOficial }) => {
        const epis = (r.epis || []).filter((e: any) => e?.ca_number?.trim());
        return [
          [`${codigo} — ${nomeOficial}`,
            `${ghe.code || ''} ${ghe.name || ''} · nome no inventário: ${r.agent_name || 'não identificado'}`],
          ['Fonte geradora', r.generating_source?.trim() || falta('fonte geradora')],
          ['Via e periodicidade', [
            r.propagation_path?.trim(),
            descreverSituacao(r.operational_situation, r.operational_situation_note)
          ].filter(Boolean).join(' · ') || falta('via e periodicidade de exposição')],
          ['Avaliação', r.evaluation_type === 'QUANTITATIVA'
            ? [
                r.measured_value ? `Resultado: ${r.measured_value} ${r.measurement_unit || ''}`.trim() : falta('valor medido'),
                r.action_level ? `Nível de ação: ${r.action_level}` : '',
                r.tolerance_limit ? `Limite de tolerância: ${r.tolerance_limit}` : '',
                r.measurement_methodology?.trim()
                  ? `Metodologia/equipamento: ${r.measurement_methodology.trim()}`
                  : falta('metodologia e equipamento de medição')
              ].filter(Boolean).join('\n')
            : 'Qualitativa — sem medição registrada'],
          ['Medidas de controle (EPC)', r.epc_implemented
            ? `${r.epc_description?.trim() || 'EPC implantado, sem descrição'}${r.epc_effective ? ' (eficácia declarada no cadastro, sem evidência anexada)' : ' (eficácia não aferida)'}`
            : 'Nenhum EPC registrado para este agente'],
          ['EPI', r.epi_required
            ? (epis.length > 0
                ? epis.map((e: any) =>
                    `${e.epi_name || 'EPI'} (CA ${e.ca_number}) — ${e.is_effective ? 'eficácia declarada no cadastro, sem evidência anexada' : 'eficácia não comprovada'}`
                  ).join('\n')
                : falta('EPI exigido sem CA registrado'))
            : 'EPI não exigido para este agente'],
          ['Conclusão do avaliador', r.ltcat_technical_conclusion?.trim()
            || falta('conclusão técnica fundamentada do responsável')]
        ];
      })
    : [['Agentes', 'Nenhum agente do Anexo IV caracterizado (ver pendências).']]);

  // ---- 4. Conclusao de enquadramento
  const linhasConclusao = agentes.map(({ ghe, risco: r, codigo, nomeOficial }) => [
    ghe.code?.trim() || 'SEM CÓDIGO',
    ghe.name?.trim() || 'GHE sem identificação',
    `${nomeOficial} (${codigo})`,
    r.measured_value ? `${r.measured_value} ${r.measurement_unit || ''}`.trim() : 'Qualitativa',
    !r.ltcat_technical_conclusion?.trim()
      ? 'PENDENTE DE CONCLUSÃO DO RESPONSÁVEL'
      : r.special_retirement_applies
        ? (r.gfip_code
            ? `SIM — Código GFIP ${r.gfip_code}`
            : 'SIM, MAS CÓDIGO GFIP NÃO CLASSIFICADO — enquadramento incompleto')
        : 'NÃO ENSEJA APOSENTADORIA ESPECIAL',
    r.epi_required
      ? (r.epis?.some((e: any) => e?.is_effective) ? 'EPI com eficácia declarada, sem evidência' : 'EPI exigido, eficácia não confirmada')
      : 'EPI não exigido'
  ]);
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[{
      content: '4. CONCLUSÃO — ENQUADRAMENTO PREVIDENCIÁRIO POR AGENTE', colSpan: 6,
      styles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 }
    }], ['GHE', 'Setor / Posto', 'Agente nocivo (Tabela 24)', 'Intensidade / Concentração', 'Aposentadoria especial', 'EPI']],
    body: linhasConclusao.length > 0 ? linhasConclusao : [[{
      content: 'Sem agentes caracterizados: nenhuma conclusão de enquadramento é emitida.',
      colSpan: 6, styles: { textColor: [180, 83, 9], fontStyle: 'bold' }
    }]],
    styles: { fontSize: 6.8, cellPadding: 2 },
    headStyles: { fillColor: [126, 34, 206], textColor: [255, 255, 255], fontStyle: 'bold' }
  });
  y = (doc as any).lastAutoTable.finalY + 6;

  // ---- 5. Pendencias (prancha grafica removida na Modelos-3: nao pedida pela IN)
  secao('5. PENDÊNCIAS', pendencias.length > 0
    ? pendencias.map((p, i) => [`${i + 1}`, p])
    : [['—', 'Nenhuma pendência registrada na emissão.']]);

  // ---- 6. Assinatura e data
  if (y + 42 > pageHeight - 16) { doc.addPage(); y = 24; }
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('6. RESPONSABILIDADE TÉCNICA', margin, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    minuta
      ? 'Minuta gerada pelo sistema a partir do inventário de riscos. Só vira LTCAT após sanadas ' +
        'as pendências da seção 5 e assinado pelo responsável técnico.'
      : 'Laudo elaborado a partir da avaliação das condições ambientais registradas no inventário ' +
        'de riscos do estabelecimento.',
    margin, y, { maxWidth: pageWidth - margin * 2 }
  );
  y += 16;
  doc.setDrawColor(15, 23, 42);
  doc.line(margin, y, margin + 80, y);
  doc.setFontSize(8.5);
  doc.text(assinatura.nome || 'Responsável técnico não informado', margin, y + 5);
  doc.text(assinatura.linha, margin, y + 10);
  doc.text(`Data: ${formatDate(emissao)}`, margin + 95, y + 5);

  applyPageNumbers(doc);
  const arquivoLtcat = `${minuta ? 'minuta-' : ''}ltcat-${(client.trade_name || client.legal_name || 'empresa').replace(/\s+/g, '_').toLowerCase()}.pdf`;
  if (retornarBytes) {
    return { bytes: new Uint8Array(doc.output('arraybuffer')), arquivo: arquivoLtcat };
  }
  doc.save(arquivoLtcat);
}

/**
 * Blocos finais dos laudos NR-15/NR-16: pendencias, conclusao em tres
 * estados (lib/laudoDados.ts) e assinatura datada. Modelos-3: sem
 * titulo "pericial" sem pericia registrada, sem subtitulo/amparo
 * boilerplate, com minuta em faixa e bloco de assinatura.
 */
function renderBlocosLaudo(
  doc: jsPDF,
  corpo: CorpoLaudo,
  opts: {
    margin: number; startY: number; corTitulo: [number, number, number];
    assinatura: { nome?: string; linha: string }; emissao: string;
  }
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const larguraUtil = pageWidth - opts.margin * 2;
  let curY = opts.startY;

  const quebrarSePreciso = (alturaNecessaria: number) => {
    if (curY + alturaNecessaria > pageHeight - 20) {
      doc.addPage();
      curY = 20;
    }
  };
  const escreverParagrafo = (texto: string, tamanho: number, estilo: 'normal' | 'bold' | 'italic') => {
    doc.setFont('helvetica', estilo);
    doc.setFontSize(tamanho);
    for (const linha of doc.splitTextToSize(texto, larguraUtil)) {
      quebrarSePreciso(5);
      doc.text(linha, opts.margin, curY);
      curY += tamanho * 0.5 + 0.7;
    }
    curY += 1.5;
  };

  if (corpo.pendencias.length > 0) {
    quebrarSePreciso(16);
    doc.setTextColor(180, 83, 9);
    escreverParagrafo('PENDÊNCIAS', 8.5, 'bold');
    doc.setTextColor(120, 53, 15);
    corpo.pendencias.forEach((pend) => escreverParagrafo(`• ${pend}`, 7.5, 'normal'));
    curY += 2;
  }

  quebrarSePreciso(16);
  doc.setTextColor(opts.corTitulo[0], opts.corTitulo[1], opts.corTitulo[2]);
  escreverParagrafo('CONCLUSÃO', 9, 'bold');
  doc.setTextColor(15, 23, 42);
  corpo.conclusao.forEach((par) => escreverParagrafo(par, 8, 'normal'));

  quebrarSePreciso(30);
  curY += 8;
  doc.setDrawColor(15, 23, 42);
  doc.line(opts.margin, curY, opts.margin + 80, curY);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(opts.assinatura.nome || 'Responsável técnico não informado', opts.margin, curY + 5);
  doc.text(opts.assinatura.linha, opts.margin, curY + 10);
  doc.text(`Data de emissão: ${formatDate(opts.emissao)}`, opts.margin + 95, curY + 5);
  return curY + 14;
}

interface LaudoPdfArgs {
  client: Client;
  organization: Organization;
  risks: any[];
  ghes: any[];
  employees: Employee[];
  technicalProfessionals?: TechnicalProfessional[];
  technicalResponsibilities?: TechnicalResponsibility[];
  retornarBytes?: boolean;
}

function exportLaudoPdf(
  args: LaudoPdfArgs,
  cfg: {
    papel: 'LAUDO_INSALUBRIDADE' | 'LAUDO_PERICULOSIDADE';
    titulo: string;
    cabecalhoDireito: string;
    cor: [number, number, number];
    corCabecalhoTabela: [number, number, number];
    secaoTabela: string;
    colunas: string[];
    corpo: CorpoLaudo;
    arquivoBase: string;
  }
): PdfGerado | void {
  const { client, organization, technicalProfessionals = [], technicalResponsibilities = [] } = args;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const emissao = dataDeHoje();
  const assinatura = assinaturaDoCliente(
    cfg.papel, client, organization, emissao, technicalProfessionals, technicalResponsibilities
  );
  const minuta = cfg.corpo.minuta;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(organization.name || 'PREVSAFE SST', margin, 12);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(minuta ? `MINUTA — ${cfg.titulo}` : cfg.titulo, margin, 18);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(cfg.cabecalhoDireito, pageWidth - margin, 12, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Emissão: ${formatDate(emissao)}`, pageWidth - margin, 18, { align: 'right' });
  doc.setFillColor(cfg.cor[0], cfg.cor[1], cfg.cor[2]);
  doc.rect(0, 28, pageWidth, 2, 'F');

  let y = 34;
  if (minuta) {
    doc.setFillColor(254, 243, 199);
    doc.roundedRect(margin, y, pageWidth - margin * 2, 12, 2, 2, 'F');
    doc.setTextColor(146, 64, 14);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.text(
      'MINUTA — conclusões inconclusivas estão nomeadas como tal. Não assine nem entregue como laudo concluído.',
      pageWidth / 2, y + 7.5, { align: 'center' }
    );
    y += 16;
  }

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[{
      content: '1. IDENTIFICAÇÃO', colSpan: 4,
      styles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 }
    }]],
    body: [
      [
        { content: 'Empresa:', styles: { fontStyle: 'bold', cellWidth: 30 } },
        { content: client.legal_name || client.trade_name || 'NÃO INFORMADO' },
        { content: 'Inscrição:', styles: { fontStyle: 'bold', cellWidth: 30 } },
        { content: clientDocumentLine(client) }
      ],
      [
        { content: 'Responsável técnico:', styles: { fontStyle: 'bold' } },
        { content: assinatura.linha },
        { content: 'Data da inspeção/avaliação:', styles: { fontStyle: 'bold' } },
        { content: 'NÃO INFORMADA — não registrada no cadastro (ver pendências)' }
      ]
    ],
    styles: { fontSize: 7.2, cellPadding: 2 }
  });

  autoTable(doc, {
    startY: (doc as any).lastAutoTable.finalY + 6,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[{
      content: cfg.secaoTabela, colSpan: 5,
      styles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 }
    }], cfg.colunas],
    body: cfg.corpo.linhas.length > 0 ? cfg.corpo.linhas : [[{
      content: 'Nenhum agente enquadrável consta do inventário registrado. Veja pendências e conclusão.',
      colSpan: 5, styles: { textColor: [180, 83, 9], fontStyle: 'bold' }
    }]],
    styles: { fontSize: 6.8, cellPadding: 2.2, overflow: 'linebreak' },
    headStyles: { fillColor: cfg.corCabecalhoTabela, textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 28 }, 2: { cellWidth: 32 }, 3: { cellWidth: 38 } }
  });

  renderBlocosLaudo(doc, cfg.corpo, {
    margin,
    startY: (doc as any).lastAutoTable.finalY + 8,
    corTitulo: cfg.cor,
    assinatura,
    emissao
  });

  applyPageNumbers(doc);
  const arquivo = `${minuta ? 'minuta-' : ''}${cfg.arquivoBase}-${(client.trade_name || client.legal_name || 'empresa').replace(/\s+/g, '_').toLowerCase()}.pdf`;
  if (args.retornarBytes) {
    return { bytes: new Uint8Array(doc.output('arraybuffer')), arquivo };
  }
  doc.save(arquivo);
}

export function exportInsalubridadeLaudoPdf(args: LaudoPdfArgs): PdfGerado | void {
  return exportLaudoPdf(args, {
    papel: 'LAUDO_INSALUBRIDADE',
    titulo: 'LAUDO DE INSALUBRIDADE (NR-15)',
    cabecalhoDireito: 'CLT, ARTS. 189 A 192',
    cor: [245, 158, 11],
    corCabecalhoTabela: [217, 119, 6],
    secaoTabela: '2. AGENTES POR ANEXO DA NR-15 — PROVA E CONCLUSÃO POR AGENTE',
    colunas: ['GHE / Posto', 'Agente avaliado', 'Anexo NR-15 registrado', 'Avaliação / Limite de tolerância', 'Conclusão'],
    corpo: montarCorpoInsalubridade(args.risks || [], args.ghes || []),
    arquivoBase: 'laudo-insalubridade-nr15'
  });
}

export function exportPericulosidadeLaudoPdf(args: LaudoPdfArgs): PdfGerado | void {
  return exportLaudoPdf(args, {
    papel: 'LAUDO_PERICULOSIDADE',
    titulo: 'LAUDO DE PERICULOSIDADE (NR-16)',
    cabecalhoDireito: 'CLT, ART. 193',
    cor: [239, 68, 68],
    corCabecalhoTabela: [220, 38, 38],
    secaoTabela: '2. ATIVIDADES E OPERAÇÕES POR ANEXO DA NR-16 — CONCLUSÃO POR ITEM',
    colunas: ['GHE / Posto', 'Agente / Operação', 'Anexo NR-16 registrado', 'Fonte geradora / Local', 'Conclusão'],
    corpo: montarCorpoPericulosidade(args.risks || [], args.ghes || []),
    arquivoBase: 'laudo-periculosidade-nr16'
  });
}

/**
 * Exporta o contrato em PDF, com a minuta gravada no proprio contrato.
 *
 * O botao "Download" era um alert. Este exportador fecha o fluxo: proposta
 * aceita -> contrato gerado -> documento para enviar ao cliente.
 *
 * O texto impresso e SEMPRE `contract.terms`, o mesmo que esta na tela. Se
 * fosse remontado aqui, o PDF poderia divergir do que foi revisado e aprovado -
 * e o documento assinado tem que ser o documento lido.
 */
export function exportContractPdf({
  contract,
  client,
  organization,
  proposal,
  technicalProfessionals = [],
  technicalResponsibilities = []
}: {
  contract: Contract;
  client?: Client | null;
  organization: Organization;
  proposal?: Proposal | null;
  technicalProfessionals?: TechnicalProfessional[];
  technicalResponsibilities?: TechnicalResponsibility[];
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const larguraUtil = pageWidth - margin * 2;

  const assinado = contract.status === 'ACTIVE' || contract.status === 'SIGNED';
  const nomeCliente = client?.legal_name || client?.trade_name || 'Contratante';

  // ----- Cabecalho -----
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(organization.name || organization.legal_name || 'PREVSAFE SST', margin, 12);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE SST', margin, 18);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(contract.contract_number, pageWidth - margin, 12, { align: 'right' });
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(assinado ? 'ASSINADO' : 'AGUARDANDO ASSINATURA', pageWidth - margin, 18, { align: 'right' });
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 28, pageWidth, 2, 'F');

  // ----- Identificacao -----
  autoTable(doc, {
    startY: 36,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[
      { content: 'IDENTIFICAÇÃO DAS PARTES E DO INSTRUMENTO', colSpan: 4, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }
    ]],
    body: [
      [
        { content: 'CONTRATADA:', styles: { fontStyle: 'bold', cellWidth: 28 } },
        { content: organization.legal_name || organization.name || '-' },
        { content: 'CNPJ:', styles: { fontStyle: 'bold', cellWidth: 20 } },
        { content: organization.document_number || '-' }
      ],
      [
        { content: 'CONTRATANTE:', styles: { fontStyle: 'bold' } },
        { content: nomeCliente },
        { content: 'CNPJ:', styles: { fontStyle: 'bold' } },
        { content: client?.document_number || '-' }
      ],
      [
        { content: 'CNAE / Grau:', styles: { fontStyle: 'bold' } },
        {
          // Sem inventar: cliente sem CNAE ou sem grau aparece como pendente, e
          // nao com um valor plausivel que ninguem conferiu.
          content: `${client?.main_cnae || 'CNAE não informado'} — ${
            client?.risk_degree ? `Grau de Risco ${client.risk_degree} (NR-04)` : 'grau de risco não classificado'
          }`
        },
        { content: 'Vigência:', styles: { fontStyle: 'bold' } },
        { content: `${formatDate(contract.start_date)} a ${formatDate(contract.end_date)}` }
      ],
      [
        { content: 'Objeto:', styles: { fontStyle: 'bold' } },
        { content: contract.title || '-' },
        { content: 'Valor:', styles: { fontStyle: 'bold' } },
        { content: formatCurrency(contract.total_value || 0) }
      ],
      [
        { content: 'Proposta:', styles: { fontStyle: 'bold' } },
        { content: proposal ? `${proposal.proposal_number} — aceita em ${proposal.approved_at ? dataDoRegistro(proposal.approved_at) : 'data não registrada'}` : 'Contrato sem proposta vinculada' },
        { content: 'Resp. Técnico:', styles: { fontStyle: 'bold' } },
        // O contrato cobre varios servicos ao mesmo tempo, entao nao tem UM
        // papel proprio: lista quem responde por este cliente e por que papel.
        // Antes imprimia o responsavel geral da consultoria, igual em todo
        // contrato de todo cliente.
        { content: linhaDeResponsaveis(
          technicalResponsibilities, technicalProfessionals,
          String(client?.id || ''), dataDeHoje()
        ) || technicalResponsibleLine(organization) }
      ]
    ],
    styles: { fontSize: 7.5, cellPadding: 2 },
    columnStyles: { 1: { cellWidth: 62 }, 3: { cellWidth: 'auto' } }
  });

  let curY = (doc as any).lastAutoTable.finalY + 6;

  // ----- Servicos contratados -----
  const itens = proposal?.items || [];
  if (itens.length > 0) {
    autoTable(doc, {
      startY: curY,
      margin: { left: margin, right: margin },
      theme: 'grid',
      head: [[
        { content: 'SERVIÇOS CONTRATADOS', colSpan: 4, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }
      ], ['Serviço', 'Qtd.', 'Valor unitário', 'Total']],
      body: itens.map(it => [
        it.service_name || '-',
        String(it.quantity ?? 1),
        formatCurrency(it.unit_price || 0),
        formatCurrency(it.total || 0)
      ]),
      foot: [['', '', 'TOTAL', formatCurrency(contract.total_value || 0)]],
      styles: { fontSize: 7.5, cellPadding: 2 },
      headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold' },
      footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
      columnStyles: { 1: { halign: 'center', cellWidth: 14 }, 2: { halign: 'right', cellWidth: 30 }, 3: { halign: 'right', cellWidth: 30 } }
    });
    curY = (doc as any).lastAutoTable.finalY + 6;
  }

  // ----- Minuta -----
  const minuta = (contract.terms || '').trim();

  doc.addPage();
  curY = 20;

  if (!minuta) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(180, 83, 9);
    doc.text(
      doc.splitTextToSize(
        'Este contrato nao possui cláusulas registradas. Abra o contrato no sistema, ' +
        'clique em Editar e gere a minuta padrão antes de enviar para assinatura.',
        larguraUtil
      ),
      margin,
      curY
    );
    curY += 16;
  } else {
    doc.setTextColor(15, 23, 42);

    for (const linha of minuta.split('\n')) {
      const texto = linha.trimEnd();

      // Titulo do contrato e cabecalhos de clausula em negrito, com respiro.
      const ehTitulo = /^CONTRATO DE /.test(texto);
      const ehClausula = /^CLÁUSULA /.test(texto);
      const ehRodape = /^MINUTA PADRÃO/.test(texto);

      if (texto === '---') {
        curY += 2;
        doc.setDrawColor(226, 232, 240);
        doc.line(margin, curY, pageWidth - margin, curY);
        curY += 4;
        continue;
      }

      if (texto === '') {
        curY += 3;
        continue;
      }

      if (ehTitulo) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
      } else if (ehClausula) {
        // Titulo de clausula sozinho no pe da pagina fica orfao do proprio
        // texto. Exige espaco para o titulo e pelo menos tres linhas de corpo.
        if (curY > pageHeight - 45) {
          doc.addPage();
          curY = 20;
        }
        curY += 2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
      } else if (ehRodape) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
      }

      const pedacos = doc.splitTextToSize(texto, larguraUtil);
      const alturaLinha = ehTitulo ? 6 : 4.4;

      for (const pedaco of pedacos) {
        // Quebra de pagina antes de escrever, nunca depois: escrever primeiro
        // deixaria a ultima linha fora da area util.
        if (curY > pageHeight - 24) {
          doc.addPage();
          curY = 20;
        }
        doc.text(pedaco, margin, curY);
        curY += alturaLinha;
      }

      if (ehTitulo || ehClausula) curY += 1;
      doc.setTextColor(15, 23, 42);
    }
  }

  // ----- Assinaturas -----
  if (curY > pageHeight - 70) {
    doc.addPage();
    curY = 20;
  } else {
    curY += 10;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('ASSINATURAS', margin, curY);
  curY += 6;

  const assinaturas = contract.signatures || [];

  if (assinado && assinaturas.length > 0) {
    autoTable(doc, {
      startY: curY,
      margin: { left: margin, right: margin },
      theme: 'grid',
      // Dois hashes, identificados separadamente: o do contrato (o que estava
      // escrito no momento da assinatura) e o da assinatura (quem assinou,
      // quando e sobre qual documento). Eram a mesma coluna generica antes.
      head: [['Signatário', 'Documento', 'Data e hora', 'SHA-256 do contrato assinado', 'SHA-256 da assinatura']],
      body: assinaturas.map(a => [
        `${a.signer_name || '-'}\n${a.signer_email || ''}`,
        a.signer_document || '-',
        a.signed_at ? dataHoraDoRegistro(a.signed_at) : '-',
        formatHashParaImpressao(a.document_hash),
        formatHashParaImpressao(a.signature_hash)
      ]),
      styles: { fontSize: 6, cellPadding: 1.8, overflow: 'linebreak' },
      headStyles: { fillColor: [5, 150, 105], textColor: [255, 255, 255], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 30 },
        1: { cellWidth: 21 },
        2: { cellWidth: 21 },
        3: { cellWidth: 45, font: 'courier' },
        4: { cellWidth: 45, font: 'courier' }
      }
    });
    curY = (doc as any).lastAutoTable.finalY + 5;

    // O texto antigo invocava a MP 2.200-2/2001 e dizia que "a integridade do
    // documento e verificavel pelo hash acima" - naquele momento o hash era
    // Math.random(). O hash agora e SHA-256 de verdade, e a declaracao vem de
    // lib/documentoHash.ts, que descreve exatamente o que ele prova: assinatura
    // eletronica simples, sem ICP-Brasil e sem carimbo do tempo.
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    const declaracao = doc.splitTextToSize(DECLARACAO_DE_INTEGRIDADE, larguraUtil);
    for (const linha of declaracao) {
      if (curY > pageHeight - 18) {
        doc.addPage();
        curY = 20;
      }
      doc.text(linha, margin, curY);
      curY += 3.4;
    }
  } else {
    // Contrato ainda nao assinado: linhas para assinatura fisica, sem simular
    // uma assinatura eletronica que nao existe.
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Documento ainda não assinado no sistema.', margin, curY);
    curY += 14;

    const larguraLinha = (larguraUtil - 10) / 2;
    doc.setDrawColor(100, 116, 139);
    doc.line(margin, curY, margin + larguraLinha, curY);
    doc.line(margin + larguraLinha + 10, curY, pageWidth - margin, curY);
    curY += 4;

    doc.setFontSize(7);
    doc.setTextColor(15, 23, 42);
    doc.text(organization.legal_name || organization.name || 'CONTRATADA', margin, curY);
    doc.text(nomeCliente, margin + larguraLinha + 10, curY);
    curY += 3.5;
    doc.setTextColor(100, 116, 139);
    doc.text('CONTRATADA', margin, curY);
    doc.text('CONTRATANTE', margin + larguraLinha + 10, curY);
  }

  applyPageNumbers(doc);

  const nomeArquivo = `contrato-${contract.contract_number}-${(client?.trade_name || client?.legal_name || 'cliente')
    .replace(/\s+/g, '_')
    .toLowerCase()}.pdf`;
  doc.save(nomeArquivo);
}

/**
 * Hash em blocos de 16 caracteres, uma linha por bloco.
 *
 * Sessenta e quatro caracteres sem espaco nao quebram em celula de tabela: o
 * jsPDF-autotable trata como uma palavra so e estoura a largura da pagina. Em
 * blocos, cabe e ainda fica conferivel a olho contra a tela do /validar.
 */
function formatHashParaImpressao(hash?: string): string {
  const limpo = (hash || '').trim();
  if (!limpo) return 'não registrado';
  return (limpo.match(/.{1,16}/g) || [limpo]).join('\n');
}

// O quadro de assinaturas usa dataHoraDoRegistro (lib/datas.ts): a hora de
// Brasilia, e nao a do relogio de quem gera o PDF.

/**
 * ASO - Atestado de Saude Ocupacional (NR-07, item 7.5.19.1).
 *
 * Auditoria 28/12/2026, Fase 3: o sistema registrava exames e resultado,
 * mas o ASO em si nao saia - so relatorio de lista. Este gerador emite o
 * atestado a partir do registro existente, com as alineas "a" a "i":
 * empregador, trabalhador, funcao, riscos, procedimentos com datas,
 * medico examinador, definicao apto/inapto, data/assinatura e coordenador
 * do PCMSO quando houver.
 *
 * Sem resultado informado pelo medico, sai MINUTA - nunca APTO padrao
 * (o formulario ja nao nasce APTO desde o PR #46; aqui a trava e a mesma).
 * Resultado de exame NAO entra no ASO: e vedado informa-lo no atestado
 * (Resolucao CFM 2.323/2022, art. 6o, V); saem procedimento e data, so.
 */
export function exportASODocumentPdf({
  client,
  organization,
  employee,
  aso,
  risks = [],
  technicalProfessionals = [],
  technicalResponsibilities = []
}: {
  client: Client;
  organization: Organization;
  employee: Employee;
  aso: any;
  risks?: any[];
  technicalProfessionals?: TechnicalProfessional[];
  technicalResponsibilities?: TechnicalResponsibility[];
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const emissao = dataDeHoje();
  const coordenador = assinaturaDoCliente(
    'PCMSO_COORD', client, organization, aso?.exam_date || emissao,
    technicalProfessionals, technicalResponsibilities
  );

  const pendencias: string[] = [];
  const resultado = String(aso?.result || '').trim().toUpperCase();
  if (resultado !== 'APTO' && resultado !== 'INAPTO') {
    pendencias.push('Definição apto/inapto não informada pelo médico examinador (NR-07, 7.5.19.1, "e").');
  }
  if (!aso?.physician_name?.trim() || !aso?.physician_crm?.trim()) {
    pendencias.push('Médico examinador sem nome/CRM registrados (NR-07, 7.5.19.1, "g").');
  }
  if (!aso?.exam_date) pendencias.push('Data do exame não registrada (NR-07, 7.5.19.1, "h").');
  if (!aso?.exams?.length) {
    pendencias.push('Procedimentos médicos realizados não registrados neste ASO (NR-07, 7.5.19.1, "f").');
  }
  if (!employee?.cpf?.trim()) pendencias.push('CPF do trabalhador não cadastrado (NR-07, 7.5.19.1, "b").');
  const minuta = pendencias.length > 0;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(organization.name || 'PREVSAFE SST', margin, 12);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(minuta ? 'MINUTA DE ASO — COM PENDÊNCIAS' : 'ATESTADO DE SAÚDE OCUPACIONAL (ASO)', margin, 18);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(String(aso?.aso_type || 'EXAME OCUPACIONAL').replace(/_/g, ' '), pageWidth - margin, 12, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text(`Emissão: ${formatDate(emissao)}`, pageWidth - margin, 18, { align: 'right' });
  doc.setFillColor(20, 184, 166);
  doc.rect(0, 28, pageWidth, 2, 'F');

  let y = 36;
  const secao = (titulo: string, corpo: any[][]) => {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'grid',
      head: [[{ content: titulo, colSpan: 2, styles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }]],
      body: corpo,
      styles: { fontSize: 8, cellPadding: 2.2 },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 44 } }
    });
    y = (doc as any).lastAutoTable.finalY + 6;
  };
  const falta = (t: string) => `NÃO INFORMADO — ${t}`;

  secao('IDENTIFICAÇÃO', [
    ['Empregador', `${client.legal_name || client.trade_name || falta('razão social')} — ${clientDocumentLine(client)}`],
    ['Trabalhador', employee.name || falta('nome')],
    ['CPF / Matrícula', `${employee.cpf || falta('CPF')} / ${employee.registration_number || falta('matrícula')}`],
    ['Função', [employee.job_title, employee.cbo ? `CBO ${employee.cbo}` : '', employee.sector_name]
      .filter(Boolean).join(' · ') || falta('função do trabalhador')],
    ['Tipo de exame', String(aso?.aso_type || falta('tipo')).replace(/_/g, ' ')],
    ['Data do exame', aso?.exam_date ? formatDate(aso.exam_date) : falta('data')],
    ['Riscos ocupacionais', risks.length > 0
      ? risks.map((r: any) => r.agent_name).filter(Boolean).join('; ')
      : 'Nenhum risco registrado no inventário para o grupo do trabalhador — confirme antes de assinar']
  ]);

  secao('PROCEDIMENTOS MÉDICOS REALIZADOS (sem resultados — CFM 2.323/2022, art. 6º, V)',
    aso?.exams?.length
      ? aso.exams.map((e: any) => [
          e.exam_name || e.exam_code_table_27 || 'Procedimento',
          `Data: ${e.exam_date ? formatDate(e.exam_date) : falta('data do procedimento')}`
        ])
      : [['Procedimentos', falta('nenhum procedimento registrado')]]);

  // Definicao: o coracao do ASO, em destaque - e so apto ou inapto.
  doc.setFillColor(resultado === 'APTO' ? 220 : resultado === 'INAPTO' ? 254 : 254,
    resultado === 'APTO' ? 252 : 226, resultado === 'APTO' ? 231 : 226);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 16, 2, 2, 'F');
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(
    resultado === 'APTO' || resultado === 'INAPTO'
      ? `DEFINIÇÃO: ${resultado} PARA A FUNÇÃO`
      : 'DEFINIÇÃO: NÃO INFORMADA PELO MÉDICO EXAMINADOR',
    pageWidth / 2, y + 10, { align: 'center' }
  );
  y += 22;

  if (minuta) {
    secao('PENDÊNCIAS — MINUTA, NÃO ENTREGUE COMO ASO',
      pendencias.map((p, i) => [`${i + 1}`, p]));
  }

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    'Atesto que o trabalhador acima identificado foi submetido ao exame ocupacional indicado, ' +
    'nos termos da NR-07. Uma via deve ser entregue ao trabalhador (item 7.5.19.2).',
    margin, y, { maxWidth: pageWidth - margin * 2 }
  );
  y += 18;
  doc.setDrawColor(15, 23, 42);
  doc.line(margin, y, margin + 80, y);
  doc.text(aso?.physician_name || 'Médico examinador não informado', margin, y + 5);
  doc.text(
    aso?.physician_crm ? `CRM ${aso.physician_crm}${aso.physician_uf ? `/${aso.physician_uf}` : ''}` : falta('CRM'),
    margin, y + 10
  );
  doc.text(`Data: ${aso?.exam_date ? formatDate(aso.exam_date) : formatDate(emissao)}`, margin + 95, y + 5);
  if (coordenador.origem !== 'NENHUM' && coordenador.nome) {
    y += 22;
    doc.line(margin, y, margin + 80, y);
    doc.text(coordenador.nome, margin, y + 5);
    doc.text(`Médico coordenador do PCMSO — ${coordenador.linha}`, margin, y + 10);
  }

  applyPageNumbers(doc);
  doc.save(`${minuta ? 'minuta-' : ''}aso-${(employee.name || 'trabalhador').replace(/\s+/g, '_').toLowerCase()}-${aso?.exam_date || emissao}.pdf`);
}

/**
 * PPP em papel, periodo anterior a 01/01/2023 - Anexo XVII da
 * IN PRES/INSS 128/2022 (redacao da IN 133/2022), campos 1 a 18.
 *
 * MODELOS-3: antes era um resumo em 3 secoes que fechava com
 * declaracao "sob as penas da lei" sobre o inventario ATUAL. Agora
 * reproduz o formulario campo a campo; o que o cadastro nao guarda
 * (periodos historicos, CAT, regime de revezamento, BR/PDH, 15.9
 * completo, responsavel por periodo, representante legal) sai como
 * NAO INFORMADO + pendencia, e a declaracao final NAO imprime
 * enquanto nao houver confirmacao registrada de conferencia contra
 * os LTCATs da epoca - campo que ainda nao existe no sistema. Logo,
 * hoje o PPP sempre sai MINUTA DE CONFERENCIA, declarado no titulo.
 */
export function exportPPPPapelPdf({
  client,
  organization,
  employee,
  risks = [],
  ghes = [],
  technicalProfessionals = [],
  technicalResponsibilities = [],
  retornarBytes = false
}: {
  client: Client;
  organization: Organization;
  employee: Employee;
  risks?: any[];
  ghes?: any[];
  technicalProfessionals?: TechnicalProfessional[];
  technicalResponsibilities?: TechnicalResponsibility[];
  retornarBytes?: boolean;
}): PdfGerado | void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const emissao = dataDeHoje();
  const assinatura = assinaturaDoCliente(
    'LTCAT_RESP', client, organization, emissao, technicalProfessionals, technicalResponsibilities
  );
  const falta = (t: string) => `NÃO INFORMADO — ${t}`;

  const pendencias: string[] = [
    'Conferência contra os LTCATs do período anterior a 01/01/2023 não registrada: ' +
    'os registros ambientais abaixo vêm do inventário atual. Sem confirmação registrada ' +
    '(quem conferiu, quando, contra quais LTCATs), este documento é minuta de conferência ' +
    'e a declaração de fidelidade não é impressa.'
  ];
  if (assinatura.pendencia) pendencias.push(assinatura.pendencia);
  if (!employee?.cpf?.trim()) pendencias.push('Campo 6 (CPF do trabalhador) não cadastrado.');
  if (!employee?.admission_date) pendencias.push('Campo 10 (data de admissão) não cadastrado.');
  pendencias.push(
    'Campos sem cadastro: 5 (BR/PDH), 11 (regime de revezamento), 12 (CAT registrada), ' +
    '13/14 por período (lotação, atribuição e profissiografia históricos), 15.1 (período por agente), ' +
    '16 por período (responsável pelos registros ambientais da época) e 18 (representante legal).'
  );

  const semAcento = (t: string) =>
    String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const agentes: Array<{ risco: any; codigo: string; nomeOficial: string }> = [];
  risks.filter((r: any) => r.status !== 'INACTIVE').forEach((r: any) => {
    if (ehFatorErgonomico(r) || ehRiscoDeAcidente(r)) return;
    const agente = consultarAgente(r.risk_code_table_24);
    if (agente && agente.codigo !== CODIGO_AUSENCIA_DE_RISCO) {
      agentes.push({ risco: r, codigo: agente.codigo, nomeOficial: agente.nome });
    } else if (['FISICO', 'QUIMICO', 'BIOLOGICO'].some((c) => semAcento(r.risk_category).startsWith(c))) {
      pendencias.push(
        `Risco "${r.agent_name || 'sem nome'}" sem código válido da Tabela 24 ficou fora do campo 15: ` +
        'confirmar o enquadramento no Anexo IV do Decreto 3.048/1999.'
      );
    }
  });
  agentes.forEach(({ risco: r, nomeOficial }) => {
    if ((r.epis || []).some((e: any) => e?.is_effective)) {
      pendencias.push(
        `Campo 15.7/15.9 (${nomeOficial}): eficácia de EPI apenas declarada no cadastro; ` +
        'requisitos do 15.9 sem evidência (validade do CA não é campo do cadastro).'
      );
    }
  });
  const minuta = true; // sem confirmacao de conferencia registrada, sempre minuta

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(organization.name || 'PREVSAFE SST', margin, 12);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('MINUTA DE CONFERÊNCIA — PPP (PAPEL, PRÉ-2023) — ANEXO XVII DA IN PRES/INSS 128/2022', margin, 18);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('PERFIL PROFISSIOGRÁFICO PREVIDENCIÁRIO', pageWidth - margin, 12, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Emissão: ${formatDate(emissao)}`, pageWidth - margin, 18, { align: 'right' });
  doc.setFillColor(168, 85, 247);
  doc.rect(0, 28, pageWidth, 2, 'F');

  let y = 34;
  doc.setFillColor(254, 243, 199);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 12, 2, 2, 'F');
  doc.setTextColor(146, 64, 14);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text(
    'MINUTA DE CONFERÊNCIA — não assine nem entregue como PPP. Ver pendências ao final.',
    pageWidth / 2, y + 7.5, { align: 'center' }
  );
  y += 16;

  const secao = (titulo: string, corpo: any[][]) => {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'grid',
      head: [[{ content: titulo, colSpan: 2, styles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }]],
      body: corpo,
      styles: { fontSize: 7.5, cellPadding: 2 },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 52 } }
    });
    y = (doc as any).lastAutoTable.finalY + 6;
  };

  secao('DADOS ADMINISTRATIVOS (CAMPOS 1 A 14)', [
    ['1 — CNPJ/CEI/CAEPF/CNO', clientDocumentLine(client)],
    ['2 — Nome empresarial', client.legal_name || client.trade_name || falta('razão social')],
    ['3 — CNAE', [client.main_cnae, client.cnae_description].filter(Boolean).join(' — ') || falta('CNAE')],
    ['4 — Nome do trabalhador', employee.name || falta('nome')],
    ['5 — BR/PDH', falta('beneficiário reabilitado / pessoa com deficiência habilitada — sem campo')],
    ['6 — CPF', employee.cpf || falta('CPF')],
    ['7 — Data de nascimento', employee.birth_date ? formatDate(employee.birth_date) : falta('data de nascimento')],
    ['8 — Sexo', employee.gender || falta('sexo')],
    ['9 — Matrícula no eSocial', employee.registration_number || falta('matrícula')],
    ['10 — Data de admissão', employee.admission_date ? formatDate(employee.admission_date) : falta('data de admissão')],
    ['11 — Regime de revezamento', falta('sem campo no cadastro')],
    ['12 — CAT registrada', falta('sem vínculo de CAT por trabalhador/período no cadastro')],
    ['13 — Lotação e atribuição', falta('período histórico não registrado') +
      ` (atual: setor ${employee.sector_name || 'não informado'}, cargo/função ${[employee.job_title, employee.role_title].filter(Boolean).join(' / ') || 'não informado'}, CBO ${employee.cbo || 'não informado'}; código GFIP por período não registrado)`],
    ['14 — Profissiografia', falta('descrição das atividades por período não registrada')]
  ]);

  const simNaoDeclarado = (v: any) => v ? 'S (declarado no cadastro, sem evidência)' : 'N';
  secao('REGISTROS AMBIENTAIS — 15. EXPOSIÇÃO A FATORES DE RISCOS', agentes.length > 0
    ? agentes.flatMap(({ risco: r, codigo, nomeOficial }) => {
        const ghe = ghes.find((g: any) => g.id === r.ghe_id);
        const epis = (r.epis || []).filter((e: any) => e?.ca_number?.trim());
        const linhas: any[][] = [
          [`15.3 — Fator de risco`, `${nomeOficial} (${codigo})${ghe ? ` · ${ghe.code || ''} ${ghe.name || ''}`.trimEnd() : ''} · nome no inventário atual: ${r.agent_name || 'não identificado'}`],
          ['15.1 — Período', falta('período de exposição não registrado (não deduzido da admissão)')],
          ['15.2 — Tipo', r.risk_category || falta('tipo do fator')],
          ['15.4 — Intensidade/concentração', r.measured_value
            ? `${r.measured_value} ${r.measurement_unit || ''}`.trim()
            : 'Avaliação qualitativa — sem medição registrada'],
          ['15.5 — Técnica utilizada', r.measurement_methodology?.trim() || falta('técnica de avaliação')],
          ['15.6 — EPC eficaz (S/N)', r.epc_implemented ? simNaoDeclarado(r.epc_effective) : 'N (nenhum EPC registrado)']
        ];
        if (r.epi_required && epis.length > 0) {
          epis.forEach((e: any) => {
            linhas.push(['15.7 — EPI eficaz (S/N)', `${e.epi_name || 'EPI'}: ${simNaoDeclarado(e.is_effective)}`]);
            linhas.push(['15.8 — CA do EPI', e.ca_number]);
            linhas.push(['15.9 — Requisitos NR-06/NR-01',
              `Medida de proteção: ${simNaoDeclarado(e.complies_with_nr06)} · ` +
              `Condição de funcionamento/uso ininterrupto: ${simNaoDeclarado(e.uninterrupted_use)} · ` +
              `Prazo de validade do CA: ${falta('sem campo')} · ` +
              `Periodicidade da troca: ${simNaoDeclarado(e.periodic_replacement)} · ` +
              `Higienização: ${simNaoDeclarado(e.hygienic_conditions)}`]);
          });
        } else {
          linhas.push(['15.7/15.8/15.9 — EPI', r.epi_required ? falta('EPI exigido sem CA registrado') : 'EPI não exigido para este agente']);
        }
        return linhas;
      })
    : [['15 — Fatores de risco', 'Nenhum agente do Anexo IV no inventário atual. Exposição no período anterior a 2023, se houve, consta dos LTCATs da época — ver pendências.']]);

  secao('16. RESPONSÁVEL PELOS REGISTROS AMBIENTAIS', [
    ['16.1 — Período', falta('período do responsável não registrado')],
    ['16.2 — CPF', falta('CPF do responsável não cadastrado')],
    ['16.3 — Registro conselho de classe', assinatura.registro || falta('registro do responsável atual')],
    ['16.4 — Nome do profissional', assinatura.nome || falta('nome do responsável atual') +
      ' (responsável atual do LTCAT; o da época pode ser outro)']
  ]);

  secao('RESPONSÁVEIS PELAS INFORMAÇÕES', [
    ['17 — Data de emissão do PPP', formatDate(emissao)],
    ['18.1 — CPF do representante legal', falta('sem campo no cadastro')],
    ['18.2 — Nome do representante legal', falta('sem campo no cadastro')]
  ]);

  secao('PENDÊNCIAS DA MINUTA DE CONFERÊNCIA', pendencias.map((p, i) => [`${i + 1}`, p]));

  if (y + 34 > doc.internal.pageSize.getHeight() - 16) { doc.addPage(); y = 24; }
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    'A declaração de fidelidade dos registros só é impressa após a conferência contra os ' +
    'LTCATs do período ser registrada (quem conferiu e quando). Nesta minuta, ela não consta.',
    margin, y, { maxWidth: pageWidth - margin * 2 }
  );
  y += 16;
  doc.setDrawColor(15, 23, 42);
  doc.line(margin, y, margin + 80, y);
  doc.text('Representante legal da empresa (campo 18 — não informado)', margin, y + 5);
  doc.text(`Data: ${formatDate(emissao)}`, margin + 95, y + 5);

  applyPageNumbers(doc);
  const arquivo = `minuta-ppp-pre2023-${(employee.name || 'trabalhador').replace(/\s+/g, '_').toLowerCase()}.pdf`;
  if (retornarBytes) {
    return { bytes: new Uint8Array(doc.output('arraybuffer')), arquivo };
  }
  doc.save(arquivo);
}

/**
 * Espelho do registro da CAT / evento S-2210.
 *
 * Nao e o formulario oficial da CAT nem prova de transmissao: e o espelho
 * do que esta registrado no sistema, intitulado como tal, com o prazo do
 * art. 22 da Lei 8.213/91 (1o dia util seguinte; imediato em obito) e as
 * copias do § 1o como registradas ou pendentes - nunca presumidas. O
 * identificador oficial e o recibo/protocolo do S-2210; numero interno
 * nao se apresenta como numero da CAT.
 */
export function exportCatEspelhoPdf(
  cat: SSTCATRecord,
  organization: Organization,
  client?: Client,
  opcoes?: { retornarBytes?: boolean }
): PdfGerado | void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const prazo = prazoS2210(cat.accident_date, dataDeHoje(), !!cat.death_occurred);
  const transmitida = cat.status === 'TRANSMITTED';
  const copias: Array<[string, string | undefined]> = [
    ['INSS (envio da comunicação)', cat.copies_delivered?.inss || (transmitida ? cat.receipt_number : undefined)],
    ['Acidentado ou dependentes', cat.copies_delivered?.worker],
    ['Sindicato da categoria', cat.copies_delivered?.union],
    ['Empresa', cat.copies_delivered?.company]
  ];
  const pendencias = [
    ...(!transmitida ? ['Comunicação ainda não transmitida: o prazo do art. 22 da Lei 8.213/91 corre da data do acidente.'] : []),
    ...(transmitida && !cat.receipt_number && !cat.protocol_number
      ? ['Transmitida sem recibo/protocolo do S-2210 registrado — sem ele não há identificador oficial.'] : []),
    ...copias.filter(([, d]) => !d).map(([r]) => `Cópia não registrada: ${r} (art. 22, § 1º, Lei 8.213/91).`)
  ];

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(organization.name || 'PREVSAFE SST', margin, 10);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('ESPELHO DO REGISTRO DA CAT / EVENTO S-2210 — NÃO É O FORMULÁRIO OFICIAL', margin, 16);
  doc.setFillColor(190, 18, 60);
  doc.rect(0, 24, pageWidth, 1.5, 'F');

  const linha = (a: string, b: string): [any, any] => [
    { content: a, styles: { fontStyle: 'bold', cellWidth: 52 } },
    { content: b || 'Não registrado' }
  ];
  autoTable(doc, {
    startY: 28,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[{ content: 'IDENTIFICAÇÃO E PRAZO (Lei 8.213/91, art. 22)', colSpan: 2, styles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }]],
    body: [
      linha('Empregador', client?.legal_name || client?.trade_name || 'PENDENTE — empregador não informado'),
      linha('Trabalhador', `${cat.worker_name || cat.employee_name || ''} (CPF ${cat.worker_cpf || 'não registrado'}) — ${cat.worker_role || ''}`),
      linha('Tipo de CAT / acidente', `${cat.cat_type} / ${cat.accident_type}`),
      linha('Data e hora do acidente', `${formatDate(cat.accident_date)}${cat.accident_time ? ` às ${cat.accident_time}` : ''}`),
      linha('Prazo legal', prazo ? `${prazo.descricao} (limite ${prazo.dataLimite})` : 'Não calculado — data do acidente não registrada'),
      linha('Situação no sistema', transmitida ? 'Transmitida' : `Não transmitida (${cat.status})`),
      linha('Recibo/protocolo S-2210', cat.receipt_number || cat.protocol_number || 'Sem número oficial até a transmissão'),
      linha('Local', cat.location_description || cat.accident_location || ''),
      linha('Parte do corpo / agente', `${cat.body_part_name || cat.affected_body_part || ''} / ${cat.causative_agent_name || cat.causative_agent || ''}`),
      linha('Atestado (médico/CID)', `${cat.medical_name || ''}${cat.medical_crm ? ` — CRM ${cat.medical_crm}${cat.medical_uf ? '/' + cat.medical_uf : ''}` : ''} · CID-10 ${cat.cid_10 || 'não registrado'} · afastamento ${cat.days_away ?? 0} dia(s)`)
    ],
    styles: { fontSize: 7.5, cellPadding: 2.2 }
  });
  let y = (doc as any).lastAutoTable.finalY + 4;
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[{ content: 'CÓPIAS (art. 22, § 1º) — REGISTRADAS OU PENDENTES', colSpan: 2, styles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }]],
    body: copias.map(([r, d]) => linha(r, d ? `Registrada: ${d}` : 'PENDENTE — entrega não registrada')),
    styles: { fontSize: 7.5, cellPadding: 2.2 }
  });
  y = (doc as any).lastAutoTable.finalY + 4;
  if (pendencias.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'grid',
      head: [[{ content: 'PENDÊNCIAS', styles: { fillColor: [180, 83, 9], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 } }]],
      body: [[{ content: pendencias.map((p) => `• ${p}`).join('\n') }]],
      styles: { fontSize: 7.5, cellPadding: 2.5, fillColor: [255, 251, 235], textColor: [120, 53, 15] }
    });
  }
  applyPageNumbers(doc);
  const arquivo = `espelho-cat-s2210-${(cat.worker_name || 'trabalhador').replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}.pdf`;
  if (opcoes?.retornarBytes) {
    return { bytes: new Uint8Array(doc.output('arraybuffer')), arquivo };
  }
  doc.save(arquivo);
}
