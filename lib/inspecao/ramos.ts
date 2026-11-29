/**
 * Ramo de atividade pela CNAE (divisao = 2 primeiros digitos, IBGE CNAE 2.3).
 * Serve para sugerir o modelo de checklist na abertura da inspecao; o
 * inspetor pode escolher outro.
 */
import type { ModeloDeChecklist, RamoDeAtividade } from '@/types/inspecao';

export const ROTULO_DO_RAMO: Record<RamoDeAtividade, string> = {
  RURAL: 'Rural (agricultura, pecuária, florestal, aquicultura)',
  INDUSTRIA: 'Indústria de transformação',
  COMERCIO: 'Comércio',
  CONSTRUCAO: 'Construção civil',
  MINERACAO: 'Mineração',
  SAUDE: 'Saúde (hospitais e clínicas)',
  SERVICOS: 'Serviços',
  GERAL: 'Geral (qualquer ramo)',
};

/** Divisao CNAE (01..99) a partir de "1099-6/99", "10.99-6-99", "1099699". */
export function divisaoDaCnae(cnae: string | null | undefined): number | null {
  const d = String(cnae || '').replace(/\D/g, '');
  if (d.length < 2) return null;
  const n = Number(d.slice(0, 2));
  return n >= 1 && n <= 99 ? n : null;
}

export function ramoPelaCnae(cnae: string | null | undefined): RamoDeAtividade | null {
  const div = divisaoDaCnae(cnae);
  if (div === null) return null;
  if (div <= 3) return 'RURAL';
  if (div >= 5 && div <= 9) return 'MINERACAO';
  if (div >= 10 && div <= 33) return 'INDUSTRIA';
  if (div >= 41 && div <= 43) return 'CONSTRUCAO';
  if (div >= 45 && div <= 47) return 'COMERCIO';
  if (div >= 86 && div <= 88) return 'SAUDE';
  return 'SERVICOS';
}

/** Modelo sugerido: o primeiro do ramo; senao um geral; senao nenhum. */
export function modeloSugerido<T extends Pick<ModeloDeChecklist, 'id' | 'ramo'>>(modelos: T[], ramo: RamoDeAtividade | null): T | undefined {
  if (!ramo) return undefined;
  return modelos.find((m) => m.ramo === ramo) || modelos.find((m) => m.ramo === 'GERAL');
}
