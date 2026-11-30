/**
 * Ramo de atividade pela CNAE (divisao = 2 primeiros digitos, IBGE CNAE 2.3).
 * Serve para sugerir o modelo de checklist na abertura da inspecao; o
 * inspetor pode escolher outro.
 */
import type { ModeloDeChecklist, RamoDeAtividade } from '@/types/inspecao';

export const ROTULO_DO_RAMO: Record<RamoDeAtividade, string> = {
  RURAL: 'Rural (agricultura, pecuária, florestal, aquicultura)',
  INDUSTRIA: 'Indústria de transformação',
  COMERCIO: 'Comércio varejista (diversos)',
  COMERCIO_ALIMENTOS: 'Varejo de alimentos (supermercado, padaria, açougue)',
  ALIMENTACAO: 'Alimentação (restaurantes, lanchonetes, bares)',
  CONSTRUCAO: 'Construção civil',
  MINERACAO: 'Mineração',
  SAUDE: 'Saúde (hospitais e clínicas)',
  POSTO_COMBUSTIVEL: 'Posto de combustível',
  TRANSPORTE: 'Transporte e logística',
  HOTELARIA: 'Hotelaria e hospedagem',
  EDUCACAO: 'Educação (escolas, creches, cursos)',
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
  if (div === 47) {
    // Classes 47.1x (hiper/super/minimercados) e 47.2x (padaria, acougue,
    // bebidas, hortifruti, outros alimentos).
    const grupo = Number(String(cnae || '').replace(/\D/g, '').slice(0, 3));
    if (grupo === 471 || grupo === 472) return 'COMERCIO_ALIMENTOS';
    // Grupo 47.3: combustiveis (4731-8) e lubrificantes (4732-6) no varejo.
    if (grupo === 473) return 'POSTO_COMBUSTIVEL';
  }
  if (div >= 45 && div <= 47) return 'COMERCIO';
  if (div >= 49 && div <= 53) return 'TRANSPORTE';
  if (div === 55) return 'HOTELARIA';
  if (div === 56) return 'ALIMENTACAO';
  if (div === 85) return 'EDUCACAO';
  if (div >= 86 && div <= 88) return 'SAUDE';
  return 'SERVICOS';
}

/** Ramo mais proximo quando ainda nao ha modelo do ramo exato. */
const RAMO_ALTERNATIVO: Partial<Record<RamoDeAtividade, RamoDeAtividade>> = {
  COMERCIO_ALIMENTOS: 'COMERCIO',
  ALIMENTACAO: 'COMERCIO_ALIMENTOS',
  POSTO_COMBUSTIVEL: 'COMERCIO',
};

/**
 * Modelo sugerido: o do ramo; senao o do ramo mais proximo; senao o Geral.
 * Sem CNAE (ramo null) tambem sugere o Geral, nunca um modelo de outro ramo.
 */
export function modeloSugerido<T extends Pick<ModeloDeChecklist, 'id' | 'ramo'>>(modelos: T[], ramo: RamoDeAtividade | null): T | undefined {
  if (!ramo) return modelos.find((m) => m.ramo === 'GERAL');
  const alternativo = RAMO_ALTERNATIVO[ramo];
  return (
    modelos.find((m) => m.ramo === ramo) ||
    (alternativo ? modelos.find((m) => m.ramo === alternativo) : undefined) ||
    modelos.find((m) => m.ramo === 'GERAL')
  );
}
