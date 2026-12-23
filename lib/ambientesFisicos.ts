import type { PhysicalEnvironmentType } from '@/types';

/**
 * Tipos de Ambiente Fisico do setor (secao 6.2 do PGR).
 *
 * Tres camadas, da mais geral para a mais especifica:
 *
 *   1. SISTEMA  os oito tipos que ja vinham fixos no formulario;
 *   2. PADRAO   o cadastro da empresa principal (client_id null);
 *   3. CLIENTE  o cadastro de cada empresa cliente (client_id preenchido).
 *
 * A camada de baixo vence quando o codigo e o mesmo. O cliente herda o padrao
 * sem copia: tipo novo no padrao aparece em todos, e o que um cliente renomeia
 * ou inativa vale so para ele.
 *
 * O setor grava apenas o `code`. Renomear um tipo nao toca em setor nenhum, e
 * os setores anteriores a este cadastro continuam validos.
 */

export const COLECAO_DE_AMBIENTES = 'physicalEnvironmentTypes';

export const AMBIENTE_INICIAL = 'OPERACIONAL_FECHADO';

export const AMBIENTES_DO_SISTEMA: ReadonlyArray<{ code: string; name: string }> = [
  { code: 'OPERACIONAL_FECHADO', name: 'Operacional fechado (galpão / oficina)' },
  { code: 'OPERACIONAL_ABERTO', name: 'Operacional aberto (pátio / externo)' },
  { code: 'ADMINISTRATIVO', name: 'Administrativo (escritório)' },
  { code: 'CANTEIRO_OBRA', name: 'Canteiro de obras' },
  { code: 'LABORATORIO', name: 'Laboratório' },
  { code: 'ESPACO_CONFINADO', name: 'Espaço confinado (NR-33)' },
  { code: 'VEICULO_TRANSPORTE', name: 'Veículo / transporte' },
  { code: 'OUTROS', name: 'Outros ambientes' },
];

/** null = cadastro padrao, da empresa principal. */
export type EscopoDeAmbiente = string | null;

export interface AmbienteResolvido {
  code: string;
  name: string;
  description: string;
  ativo: boolean;
  /** Camada em que o tipo nasceu. */
  origem: 'SISTEMA' | 'PADRAO' | 'CLIENTE';
  /** Registro gravado neste escopo, se houver. */
  registro?: PhysicalEnvironmentType;
}

interface SetorComAmbiente {
  client_id: string;
  environment_type?: string;
}

const escopoDe = (r: PhysicalEnvironmentType): EscopoDeAmbiente => r.client_id || null;

export function listarAmbientes(
  registros: PhysicalEnvironmentType[],
  escopo: EscopoDeAmbiente
): AmbienteResolvido[] {
  const porCodigo = new Map<string, AmbienteResolvido>();
  for (const t of AMBIENTES_DO_SISTEMA) {
    porCodigo.set(t.code, { ...t, description: '', ativo: true, origem: 'SISTEMA' });
  }

  const aplicar = (camada: EscopoDeAmbiente) => {
    for (const r of registros) {
      if (escopoDe(r) !== camada) continue;
      porCodigo.set(r.code, {
        code: r.code,
        name: r.name,
        description: r.description || '',
        ativo: r.status !== 'INACTIVE',
        origem: porCodigo.get(r.code)?.origem ?? (camada === null ? 'PADRAO' : 'CLIENTE'),
        registro: camada === escopo ? r : undefined,
      });
    }
  };
  aplicar(null);
  if (escopo !== null) aplicar(escopo);

  return [...porCodigo.values()];
}

/** Nome para tela e documento. Codigo desconhecido sai como esta, nunca some. */
export function nomeDoAmbiente(
  registros: PhysicalEnvironmentType[],
  escopo: EscopoDeAmbiente,
  code?: string
): string {
  if (!code) return '';
  return listarAmbientes(registros, escopo).find((t) => t.code === code)?.name || code;
}

/** Opcoes do campo: os ativos, mais o que o setor ja usa, ainda que inativo. */
export function opcoesDeAmbiente(
  registros: PhysicalEnvironmentType[],
  escopo: EscopoDeAmbiente,
  emUso?: string
): Array<{ code: string; rotulo: string }> {
  const todos = listarAmbientes(registros, escopo);
  const opcoes = todos
    .filter((t) => t.ativo || t.code === emUso)
    .map((t) => ({ code: t.code, rotulo: t.ativo ? t.name : `${t.name} (inativo)` }));
  if (emUso && !todos.some((t) => t.code === emUso)) opcoes.push({ code: emUso, rotulo: emUso });
  return opcoes;
}

/** Tipo que um setor novo recebe: o de sempre, ou o primeiro ativo. */
export function ambienteInicial(registros: PhysicalEnvironmentType[], escopo: EscopoDeAmbiente): string {
  const ativos = listarAmbientes(registros, escopo).filter((t) => t.ativo);
  return (ativos.find((t) => t.code === AMBIENTE_INICIAL) || ativos[0])?.code || '';
}

const semAcento = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const comparavel = (texto: string) => semAcento(texto).trim().replace(/\s+/g, ' ').toLowerCase();

export function nomeRepetido(lista: AmbienteResolvido[], nome: string, ignorarCode?: string): boolean {
  return lista.some((t) => t.code !== ignorarCode && comparavel(t.name) === comparavel(nome));
}

/**
 * Codigo do tipo novo. Unico entre TODOS os escopos: um tipo criado por um
 * cliente nao pode receber o codigo de um tipo do padrao, senao um passaria a
 * sobrescrever o outro.
 */
export function gerarCodigo(registros: PhysicalEnvironmentType[], nome: string): string {
  const usados = new Set([...AMBIENTES_DO_SISTEMA.map((t) => t.code), ...registros.map((r) => r.code)]);
  const base =
    semAcento(nome).toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'AMBIENTE';
  let code = base;
  for (let n = 2; usados.has(code); n++) code = `${base}_${n}`;
  return code;
}

/** Setores que usam o tipo: os do cliente, ou os de todos no cadastro padrao. */
export function setoresComAmbiente(
  setores: SetorComAmbiente[],
  escopo: EscopoDeAmbiente,
  code: string
): number {
  return setores.filter((s) => s.environment_type === code && (escopo === null || s.client_id === escopo)).length;
}

/**
 * So se exclui tipo criado neste escopo e sem uso. O que ja esta em setor e
 * inativado, para o historico continuar legivel. No padrao, a personalizacao
 * de um cliente tambem conta como uso.
 */
export function podeExcluir(
  tipo: AmbienteResolvido,
  escopo: EscopoDeAmbiente,
  registros: PhysicalEnvironmentType[],
  setores: SetorComAmbiente[]
): boolean {
  if (!tipo.registro) return false;
  if (tipo.origem !== (escopo === null ? 'PADRAO' : 'CLIENTE')) return false;
  if (setoresComAmbiente(setores, escopo, tipo.code) > 0) return false;
  return escopo !== null || !registros.some((r) => r.client_id && r.code === tipo.code);
}

/** Tipo herdado que foi alterado neste escopo: pode voltar ao que herdava. */
export function podeRestaurar(tipo: AmbienteResolvido, escopo: EscopoDeAmbiente): boolean {
  return Boolean(tipo.registro) && tipo.origem !== (escopo === null ? 'PADRAO' : 'CLIENTE');
}
