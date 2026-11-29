/**
 * Modelos de checklist e tabelas de multas que acompanham o sistema.
 *
 * Ao carregar, entram os que faltarem (por id). Assim uma tabela nova que o
 * sistema venha a trazer chega tambem a quem ja usava o modulo, sem mexer no
 * que o usuario criou ou editou. Os padroes nao podem ser excluidos na tela -
 * so desativados (modelo) ou substituidos por versao mais nova (tabela) -,
 * entao nao ha risco de "ressuscitar" algo que o usuario apagou.
 */
import type { ModeloDeChecklist, TabelaDeMultas } from '@/types/inspecao';
import { modeloPadraoNr31 } from '@/lib/inspecao/modeloPadraoNr31';
import { tabelaPadrao } from '@/lib/inspecao/tabelaPadrao';

export const MODELOS_DO_SISTEMA: ModeloDeChecklist[] = [modeloPadraoNr31()];
export const TABELAS_DO_SISTEMA: TabelaDeMultas[] = [tabelaPadrao()];

function acrescentarFaltantes<T extends { id: string }>(lista: T[] | undefined, padroes: T[]): T[] | undefined {
  if (lista === undefined) return undefined;
  const ids = new Set(lista.map((x) => x?.id));
  const faltantes = padroes.filter((p) => !ids.has(p.id));
  if (faltantes.length === 0) return lista;
  return [...lista, ...JSON.parse(JSON.stringify(faltantes))];
}

export function modelosAoCarregar(lista: ModeloDeChecklist[] | undefined): ModeloDeChecklist[] | undefined {
  return acrescentarFaltantes(lista, MODELOS_DO_SISTEMA);
}

export function tabelasAoCarregar(lista: TabelaDeMultas[] | undefined): TabelaDeMultas[] | undefined {
  return acrescentarFaltantes(lista, TABELAS_DO_SISTEMA);
}
