/**
 * Modelos de checklist e tabelas de multas que acompanham o sistema.
 *
 * Ao carregar, entram os que faltarem (por id), e os do sistema ja gravados
 * sao trocados pela versao do codigo: o usuario nao edita um padrao do
 * sistema (tabela publicada e imutavel; modelo do sistema so liga/desliga),
 * entao a copia gravada so pode estar desatualizada. Do modelo, preserva-se o
 * "ativo". O que o usuario criou fica como esta.
 */
import type { InspecaoDeCampo, ModeloDeChecklist, TabelaDeMultas } from '@/types/inspecao';
import { modeloPadraoNr31 } from '@/lib/inspecao/modeloPadraoNr31';
import { modeloIndustria } from '@/lib/inspecao/modeloIndustria';
import { modeloVarejoAlimentos } from '@/lib/inspecao/modeloVarejoAlimentos';
import { modeloAlimentacao } from '@/lib/inspecao/modeloAlimentacao';
import { modeloVarejoGeral } from '@/lib/inspecao/modeloVarejoGeral';
import { modeloConstrucao } from '@/lib/inspecao/modeloConstrucao';
import { modeloMineracao } from '@/lib/inspecao/modeloMineracao';
import { modeloSaude } from '@/lib/inspecao/modeloSaude';
import { modeloPostoCombustivel } from '@/lib/inspecao/modeloPostoCombustivel';
import { modeloTransporte } from '@/lib/inspecao/modeloTransporte';
import { modeloHotelaria } from '@/lib/inspecao/modeloHotelaria';
import { modeloEducacao } from '@/lib/inspecao/modeloEducacao';
import { modeloGeral } from '@/lib/inspecao/modeloGeral';
import { tabelaPadrao } from '@/lib/inspecao/tabelaPadrao';

export const MODELOS_DO_SISTEMA: ModeloDeChecklist[] = [
  modeloPadraoNr31(),
  modeloIndustria(),
  modeloVarejoAlimentos(),
  modeloAlimentacao(),
  modeloVarejoGeral(),
  modeloConstrucao(),
  modeloMineracao(),
  modeloSaude(),
  modeloPostoCombustivel(),
  modeloTransporte(),
  modeloHotelaria(),
  modeloEducacao(),
  modeloGeral(),
];
export const TABELAS_DO_SISTEMA: TabelaDeMultas[] = [tabelaPadrao()];

function sincronizarPadroes<T extends { id: string; origem: string }>(
  lista: T[] | undefined,
  padroes: T[],
  preservar: (gravado: T, padrao: T) => T = (_g, p) => p
): T[] | undefined {
  if (lista === undefined) return undefined;
  const porId = new Map(padroes.map((p) => [p.id, p]));
  let mudou = false;
  const atualizada = lista.map((x) => {
    const padrao = porId.get(x?.id);
    if (!padrao || x.origem !== 'PADRAO_DO_SISTEMA') return x;
    const novo = preservar(x, JSON.parse(JSON.stringify(padrao)));
    if (JSON.stringify(novo) === JSON.stringify(x)) return x;
    mudou = true;
    return novo;
  });
  const ids = new Set(lista.map((x) => x?.id));
  const faltantes = padroes.filter((p) => !ids.has(p.id));
  if (!mudou && faltantes.length === 0) return lista;
  return [...atualizada, ...JSON.parse(JSON.stringify(faltantes))];
}

export function modelosAoCarregar(lista: ModeloDeChecklist[] | undefined): ModeloDeChecklist[] | undefined {
  return sincronizarPadroes(lista, MODELOS_DO_SISTEMA, (gravado, padrao) => ({ ...padrao, ativo: gravado.ativo !== false }));
}

export function tabelasAoCarregar(lista: TabelaDeMultas[] | undefined): TabelaDeMultas[] | undefined {
  return sincronizarPadroes(lista, TABELAS_DO_SISTEMA);
}

/** Codigos antigos do Corpo de Bombeiros (so BA) -> codigos por UF. */
const CODIGOS_ANTIGOS: Record<string, string> = {
  'CBMBA-ART12-I': 'CBM-MEDIDAS-AUSENTES',
  'CBMBA-ART12-VI': 'CBM-SEM-LICENCA',
  'CBMBA-ART12-VII': 'CBM-LICENCA-VENCIDA',
  'CBMBA-ART12-MANUT': 'CBM-SEM-MANUTENCAO',
};

/**
 * Inspecoes gravadas antes das regras por UF: o orgao era 'CBMBA' e a UF
 * nao existia (era sempre Bahia). Nao toca em inspecao concluida: ela usa a
 * tabela congelada, com os codigos antigos.
 */
export function inspecoesAoCarregar(lista: InspecaoDeCampo[] | undefined): InspecaoDeCampo[] | undefined {
  if (lista === undefined) return undefined;
  // Placas do modelo do sistema por id de item: inspecao aberta antes da
  // versao com sinalizacao recebe as placas que o item nunca teve.
  const placasDoModelo = new Map<string, string[]>();
  for (const m of MODELOS_DO_SISTEMA) for (const a of m.areas) for (const it of a.itens) if (it.placas?.length) placasDoModelo.set(it.id, it.placas);
  return lista.map((i) => {
    if (i.situacao === 'CONCLUIDA') return i;
    let mudou = false;
    let migrouCbm = false;
    const areas = (i.areas || []).map((a) => ({
      ...a,
      itens: (a.itens || []).map((it) => {
        let novo = it;
        if ((it.orgao as string) === 'CBMBA') {
          migrouCbm = true;
          novo = { ...novo, orgao: 'CBM' as const, codigo_regra: CODIGOS_ANTIGOS[it.codigo_regra] || it.codigo_regra };
        }
        if (novo.placas === undefined && !novo.avulso && placasDoModelo.has(novo.id)) {
          novo = { ...novo, placas: [...(placasDoModelo.get(novo.id) as string[])] };
        }
        if (novo !== it) mudou = true;
        return novo;
      }),
    }));
    if (!mudou) return i;
    return { ...i, areas, uf: i.uf || (migrouCbm ? 'BA' : i.uf) };
  });
}
