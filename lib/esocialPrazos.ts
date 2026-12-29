/**
 * Prazos legais de envio dos eventos SST do eSocial.
 *
 * O QUE FALTAVA
 *
 * O "Monitor de Prazos SST eSocial" so olhava vencimento de ASO e de ordem de
 * servico. Nenhum prazo de ENVIO era calculado: um S-2210 de acidente de
 * segunda-feira podia ficar em rascunho ate sexta sem nenhum alerta, e o
 * prazo legal e o primeiro dia util seguinte (auditoria 28/12/2026).
 *
 * AS REGRAS (MOS S-1.3, capitulos de cada evento)
 *
 * - S-2210 (CAT): ate o primeiro dia util seguinte ao da ocorrencia; em caso
 *   de obito, de imediato. E o mesmo prazo do art. 22 da Lei 8.213/1991.
 * - S-2220 (monitoramento da saude): ate o dia 15 do mes seguinte ao do exame
 *   (ASO). Se o dia 15 nao for dia util, o prazo se antecipa para o dia util
 *   imediatamente anterior - regra geral de prazo do eSocial.
 * - S-2240 (condicoes ambientais): ate o dia 15 do mes seguinte ao do inicio
 *   da condicao (admissao, inicio da obrigatoriedade ou mudanca da condicao),
 *   com a mesma antecipacao quando o dia 15 nao e dia util.
 *
 * LIMITACAO DECLARADA
 *
 * "Dia util" aqui e segunda a sexta. Feriado nacional, estadual ou municipal
 * NAO e considerado, porque o sistema nao tem calendario de feriados por
 * estabelecimento - inventar um feriado errado deslocaria o prazo para depois
 * do legal. Na pratica: quando o prazo calculado cai logo depois de um
 * feriado, o prazo real pode ser um dia antes. O alerta erra para o lado de
 * avisar cedo, nunca de avisar tarde alem do fim de semana.
 *
 * Funcoes puras, datas ISO (AAAA-MM-DD), sem relogio interno: quem chama diz
 * qual e "hoje". Assim o calculo e testavel e o banner nao muda de resultado
 * conforme o fuso de quem abre a tela.
 */

export type TipoEventoSST = 'S-2210' | 'S-2220' | 'S-2240';

export type SituacaoDoPrazo = 'NO_PRAZO' | 'VENCE_EM_BREVE' | 'VENCIDO' | 'IMEDIATO';

export interface PrazoDoEvento {
  tipo: TipoEventoSST;
  /** Data do fato que disparou a obrigacao (acidente, exame, inicio da condicao). */
  dataDoFato: string;
  /** Ultimo dia para transmitir, ISO. No obito, e o proprio dia do fato. */
  dataLimite: string;
  /** Dias corridos de hoje ate o limite. Negativo = vencido ha tantos dias. */
  diasRestantes: number;
  situacao: SituacaoDoPrazo;
  /** Frase pronta para a tela, com a regra que gerou o prazo. */
  descricao: string;
}

/** Dias de antecedencia para o prazo entrar como "vence em breve". */
export const DIAS_DE_ANTECEDENCIA = 5;

function analisarISO(data: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((data || '').trim());
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(d.getTime()) ? null : d;
}

function paraISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function ehDiaUtil(d: Date): boolean {
  const dia = d.getUTCDay();
  return dia >= 1 && dia <= 5; // segunda a sexta; feriado nao considerado
}

function somarDias(d: Date, dias: number): Date {
  const copia = new Date(d);
  copia.setUTCDate(copia.getUTCDate() + dias);
  return copia;
}

/** Primeiro dia util ESTRITAMENTE depois da data (o "dia util seguinte"). */
export function proximoDiaUtil(dataISO: string): string | null {
  const d = analisarISO(dataISO);
  if (!d) return null;
  let candidato = somarDias(d, 1);
  while (!ehDiaUtil(candidato)) candidato = somarDias(candidato, 1);
  return paraISO(candidato);
}

/**
 * Dia 15 do mes seguinte, antecipado para o dia util anterior quando o 15
 * cai em sabado ou domingo.
 */
export function dia15DoMesSeguinte(dataISO: string): string | null {
  const d = analisarISO(dataISO);
  if (!d) return null;
  let limite = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 15));
  while (!ehDiaUtil(limite)) limite = somarDias(limite, -1);
  return paraISO(limite);
}

function diasEntre(deISO: string, ateISO: string): number {
  const de = analisarISO(deISO);
  const ate = analisarISO(ateISO);
  if (!de || !ate) return 0;
  return Math.round((ate.getTime() - de.getTime()) / 86_400_000);
}

function montar(
  tipo: TipoEventoSST,
  dataDoFato: string,
  dataLimite: string,
  hojeISO: string,
  regra: string,
  imediato = false
): PrazoDoEvento {
  const diasRestantes = diasEntre(hojeISO, dataLimite);
  const situacao: SituacaoDoPrazo = imediato && diasRestantes >= 0
    ? 'IMEDIATO'
    : diasRestantes < 0
      ? 'VENCIDO'
      : diasRestantes <= DIAS_DE_ANTECEDENCIA
        ? 'VENCE_EM_BREVE'
        : 'NO_PRAZO';
  return {
    tipo,
    dataDoFato,
    dataLimite,
    diasRestantes,
    situacao,
    descricao:
      situacao === 'IMEDIATO'
        ? `${tipo}: envio imediato (${regra}).`
        : situacao === 'VENCIDO'
          ? `${tipo}: prazo vencido ha ${Math.abs(diasRestantes)} dia(s) - era ${dataLimite} (${regra}).`
          : `${tipo}: transmitir ate ${dataLimite} (${regra}).`,
  };
}

/**
 * S-2210: primeiro dia util seguinte ao acidente; obito, de imediato
 * (MOS S-1.3, S-2210, prazo de envio; Lei 8.213/1991, art. 22).
 */
export function prazoS2210(
  dataDoAcidenteISO: string,
  hojeISO: string,
  houveObito = false
): PrazoDoEvento | null {
  if (!analisarISO(dataDoAcidenteISO)) return null;
  if (houveObito) {
    return montar('S-2210', dataDoAcidenteISO, dataDoAcidenteISO, hojeISO,
      'obito: comunicacao imediata', true);
  }
  const limite = proximoDiaUtil(dataDoAcidenteISO);
  if (!limite) return null;
  return montar('S-2210', dataDoAcidenteISO, limite, hojeISO,
    'primeiro dia util seguinte ao acidente');
}

/**
 * S-2220: dia 15 do mes seguinte ao exame/ASO
 * (MOS S-1.3, S-2220, prazo de envio).
 */
export function prazoS2220(dataDoExameISO: string, hojeISO: string): PrazoDoEvento | null {
  const limite = dia15DoMesSeguinte(dataDoExameISO);
  if (!limite) return null;
  return montar('S-2220', dataDoExameISO, limite, hojeISO,
    'dia 15 do mes seguinte ao exame');
}

/**
 * S-2240: dia 15 do mes seguinte ao inicio da condicao ambiental
 * (MOS S-1.3, S-2240, prazo de envio).
 */
export function prazoS2240(dataInicioCondicaoISO: string, hojeISO: string): PrazoDoEvento | null {
  const limite = dia15DoMesSeguinte(dataInicioCondicaoISO);
  if (!limite) return null;
  return montar('S-2240', dataInicioCondicaoISO, limite, hojeISO,
    'dia 15 do mes seguinte ao inicio da condicao');
}

/**
 * Prazo de um evento ja registrado no sistema, pela data do fato que o
 * proprio evento carrega. Devolve null para tipo sem prazo aqui (S-3000,
 * S-2230) ou data do fato ausente - sem data nao se inventa prazo.
 */
export function prazoDoEvento(
  evento: {
    event_type: string;
    cat_data?: { accident_date?: string; death_occurred?: boolean } | null;
    aso_data?: { exam_date?: string } | null;
    ambient_data?: { start_date?: string } | null;
  },
  hojeISO: string
): PrazoDoEvento | null {
  switch (evento.event_type) {
    case 'S-2210':
      return evento.cat_data?.accident_date
        ? prazoS2210(evento.cat_data.accident_date, hojeISO, !!evento.cat_data.death_occurred)
        : null;
    case 'S-2220':
      return evento.aso_data?.exam_date
        ? prazoS2220(evento.aso_data.exam_date, hojeISO)
        : null;
    case 'S-2240':
      return evento.ambient_data?.start_date
        ? prazoS2240(evento.ambient_data.start_date, hojeISO)
        : null;
    default:
      return null;
  }
}

/** Evento ainda nao transmitido com sucesso nem excluido: o prazo corre. */
export function eventoAguardandoTransmissao(status: string): boolean {
  return status !== 'SUCCESS' && status !== 'EXCLUDED';
}
