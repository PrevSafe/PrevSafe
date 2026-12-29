import type { Document } from '@/types';

/**
 * Revisao numerada (REVnn) a partir do cadastro de documentos.
 *
 * FECHAMENTO DA AUDITORIA 28/12/2026
 *
 * O cadastro Document/DocumentVersion existia, mas gerar o PDF do PGR, da
 * AEP, do PCMSO ou do relatorio psicossocial nao registrava emissao nenhuma:
 * os documentos saiam com codigo por data e a declaracao honesta de revisao
 * nao controlada (Fase 2). Agora a tela geradora registra a emissao nesse
 * cadastro e o PDF imprime a revisao real.
 *
 * A convencao: a versao 1 do cadastro e a REV00 (elaboracao inicial), a
 * versao 2 e a REV01, e assim por diante. E a mesma leitura do controle de
 * revisoes do PGR (subitem 1.5.7.3.3.1 da NR-01: historico mantido por 20
 * anos) - o numero nao e inventado na geracao, ele sai da contagem de
 * emissoes registradas do mesmo documento.
 *
 * LIMITES DECLARADOS:
 * - O cadastro nao tem campo de unidade (client_unit_id) nem tipos PGRTR, AEP /
 *   PSICOSSOCIAL no enum document_type. A identidade do documento e,
 *   portanto, cliente + tipo do cadastro + nome deterministico (que carrega
 *   o estabelecimento, quando o PGR e recortado por unidade). AEP e
 *   psicossocial entram como RELATORIO, distinguidos pelo nome.
 * - O PDF e gerado e baixado no navegador; o arquivo nao e enviado ao
 *   armazenamento. A versao registrada guarda nome do arquivo e a nota de
 *   que e registro de emissao - nao finge que o PDF esta arquivado aqui.
 * - Emissao gerada por outro caminho (sem passar pela tela geradora) nao
 *   entra no cadastro: o gerador, sem o parametro de revisao, continua
 *   imprimindo a declaracao de revisao nao controlada.
 */

export type TipoDocumentoTecnico = 'PGR' | 'PGRTR' | 'AEP' | 'PCMSO' | 'PSICOSSOCIAL';

/** Uma emissao anterior, para a tabela de controle de revisoes do PDF. */
export interface EmissaoAnterior {
  /** Numero da revisao: 0 = REV00. */
  numero: number;
  /** Data ISO da emissao registrada. */
  data: string;
  /** Nota registrada na emissao, quando houver. */
  descricao?: string;
}

/** O que a tela passa ao gerador depois de registrar a emissao. */
export interface RevisaoRegistrada {
  /** Numero desta revisao: 0 = REV00 (primeira emissao registrada). */
  numero: number;
  /** Emissoes anteriores do mesmo documento, da mais antiga a mais recente. */
  historico: EmissaoAnterior[];
}

export function rotuloDaRevisao(numero: number): string {
  return `REV${String(Math.max(0, Math.trunc(numero))).padStart(2, '0')}`;
}

const TITULO: Record<TipoDocumentoTecnico, string> = {
  PGR: 'PGR (NR-01)',
  PGRTR: 'PGRTR (NR-31)',
  AEP: 'AEP (NR-17)',
  PCMSO: 'PCMSO (NR-07)',
  PSICOSSOCIAL: 'Relatório de fatores psicossociais'
};

/** Tipo no enum do cadastro: PGRTR, AEP e psicossocial nao tem tipo proprio. */
export function tipoNoCadastro(tipo: TipoDocumentoTecnico): Document['document_type'] {
  if (tipo === 'PGR') return 'PGR';
  if (tipo === 'PCMSO') return 'PCMSO';
  return 'RELATÓRIO';
}

/**
 * Nome deterministico do documento no cadastro. E ele que amarra as
 * emissoes do mesmo documento (o cadastro nao tem chave por tipo+unidade):
 * mesmo cliente, mesmo tipo e mesmo estabelecimento = mesmo documento,
 * revisao seguinte. PGR sem recorte e PGR de uma unidade sao documentos
 * diferentes, e o nome diz isso.
 */
export function nomeDoDocumentoTecnico(
  tipo: TipoDocumentoTecnico,
  nomeDoCliente: string,
  nomeDaUnidade?: string
): string {
  const base = `${TITULO[tipo]} — ${nomeDoCliente.trim() || 'cliente não identificado'}`;
  return nomeDaUnidade?.trim() ? `${base} — ${nomeDaUnidade.trim()}` : base;
}

/** O documento ja registrado para esta identidade, se houver. */
export function documentoTecnicoExistente(
  documents: Document[],
  identidade: { clientId: string; tipo: TipoDocumentoTecnico; nome: string }
): Document | undefined {
  return (documents || []).find(
    (d) =>
      d.client_id === identidade.clientId &&
      d.document_type === tipoNoCadastro(identidade.tipo) &&
      d.name === identidade.nome
  );
}

/**
 * A revisao desta emissao e o historico, derivados do cadastro ANTES de
 * registrar: sem documento, e a REV00; com documento na versao n, a proxima
 * emissao e a versao n+1, ou seja, a REVnn de numero n.
 */
export function revisaoDaProximaEmissao(documento?: Document): RevisaoRegistrada {
  if (!documento) return { numero: 0, historico: [] };
  const historico = [...(documento.versions || [])]
    .sort((a, b) => a.version - b.version)
    .map((v) => ({
      numero: Math.max(0, v.version - 1),
      data: v.created_at,
      descricao: v.notes
    }));
  return { numero: Math.max(0, documento.current_version || 0), historico };
}

export interface RegistroDeEmissao {
  /** Revisao que o PDF deve imprimir. */
  revisao: RevisaoRegistrada;
  /** Nome do arquivo registrado na versao (o PDF baixado). */
  fileName: string;
}

/**
 * Registra a emissao no cadastro e devolve a revisao para o gerador.
 *
 * Recebe as funcoes do contexto (createNewDocument/addDocumentVersion) em
 * vez de importar o contexto: a regra fica testavel e a tela continua dona
 * do estado. A emissao nasce nao liberada ao cliente e em revisao: gerar o
 * PDF nao e aprovar nem entregar - quem aprova e o responsavel tecnico, e
 * minuta com pendencia nao pode nascer liberada.
 */
export function registrarEmissaoDeDocumentoTecnico(
  documents: Document[],
  cadastro: {
    createNewDocument: (data: {
      client_id: string;
      name: string;
      document_type: Document['document_type'];
      file_name: string;
      file_size: number;
      notes?: string;
      status?: Document['status'];
      is_client_released?: boolean;
    }) => Document;
    addDocumentVersion: (
      documentId: string,
      fileData: {
        file_name: string;
        mime_type: string;
        file_size: number;
        notes?: string;
        status?: Document['status'];
        is_client_released?: boolean;
      }
    ) => void;
  },
  emissao: {
    tipo: TipoDocumentoTecnico;
    clientId: string;
    nomeDoCliente: string;
    nomeDaUnidade?: string;
    /** Prefixo do arquivo baixado, ex.: 'pgr-nr01'. */
    prefixoDoArquivo: string;
  }
): RegistroDeEmissao {
  const nome = nomeDoDocumentoTecnico(emissao.tipo, emissao.nomeDoCliente, emissao.nomeDaUnidade);
  const existente = documentoTecnicoExistente(documents, {
    clientId: emissao.clientId,
    tipo: emissao.tipo,
    nome
  });
  const revisao = revisaoDaProximaEmissao(existente);
  const fileName = `${emissao.prefixoDoArquivo}-${rotuloDaRevisao(revisao.numero).toLowerCase()}.pdf`;
  const nota =
    `Emissão ${rotuloDaRevisao(revisao.numero)} gerada pela tela de documentos técnicos. ` +
    'Registro de emissão: o PDF foi baixado no navegador e não está arquivado neste cadastro.';

  if (existente) {
    cadastro.addDocumentVersion(existente.id, {
      file_name: fileName,
      mime_type: 'application/pdf',
      // O tamanho real so existe depois que o PDF e montado; 0 declara que
      // nao ha arquivo arquivado, em vez de inventar um tamanho.
      file_size: 0,
      notes: nota,
      status: 'IN_REVIEW',
      is_client_released: false
    });
  } else {
    cadastro.createNewDocument({
      client_id: emissao.clientId,
      name: nome,
      document_type: tipoNoCadastro(emissao.tipo),
      file_name: fileName,
      file_size: 0,
      notes: nota,
      status: 'IN_REVIEW',
      is_client_released: false
    });
  }
  return { revisao, fileName };
}
