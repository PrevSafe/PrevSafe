/**
 * Limiar — a travessia como linguagem visual.
 *
 * A ideia, vinda da "Cartografia do Limiar": o limite de tolerância deixa de
 * ser um número que a pessoa tem que guardar de cabeça e passa a ser uma
 * posição fixa na tela. Toda medição é normalizada como percentual do seu
 * próprio limite, então duas linhas quaisquer podem ser comparadas entre si
 * sem ler número nenhum: a que cruza a linha, cruzou.
 *
 * Regra que não se negocia: nada aqui inventa limite. O risco guarda o
 * limite de tolerância como TEXTO LIVRE ("85.0 dB(A) para 8h (NR-15 Anexo
 * 1)") e não tem ligação com o catálogo, que guarda o número. Quando não dá
 * para extrair um número confiável, estas funções devolvem null e a tela
 * mostra o texto como sempre mostrou -- nunca um trilho com um limite
 * suposto, que seria pior que trilho nenhum.
 */

/** Teto da escala, em percentual do limite. Acima disso a barra satura. */
export const ESCALA_MAXIMA = 150;

/** Onde o limite fica no trilho: sempre 100% de 150%, ou seja, dois terços. */
export const POSICAO_LIMITE = (100 / ESCALA_MAXIMA) * 100; // 66,666…%

/**
 * Primeiro número de um texto, aceitando vírgula decimal e separador de
 * milhar. "85.0 dB(A) para 8h" → 85. "1.200,5 mg/m³" → 1200.5.
 * "Não aplicável" → null. "Ver Anexo 11" → null (o 11 não é o limite:
 * exige-se que o número venha antes de qualquer letra que não seja unidade).
 */
export function primeiroNumero(texto?: string | null): number | null {
  if (!texto) return null;
  const t = String(texto).trim();

  // Pega a corrida inteira de digitos e separadores, e SO DEPOIS decide o que
  // cada separador significa. Tentar decidir dentro da expressao regular foi
  // justamente o erro: uma alternativa que casava "1" em "1.8" truncava o
  // decimal, e 1,8 ppm contra limite 1,0 ppm aparecia como 100% em vez de
  // 180% -- uma medicao acima do limite se passando por dentro dele.
  const m = t.match(/^[<>≤≥~=\s]*(\d[\d.,]*)/);
  if (!m) return null;
  let bruto = m[1].replace(/[.,]+$/, '');                 // "85." -> "85"

  const temPonto = bruto.includes('.');
  const temVirgula = bruto.includes(',');
  if (temPonto && temVirgula) {
    // Convencao pt-BR: ponto separa milhar, virgula separa decimal.
    bruto = bruto.replace(/\./g, '').replace(',', '.');    // 1.200,5 -> 1200.5
  } else if (temVirgula) {
    bruto = bruto.replace(',', '.');                       // 85,0 -> 85.0
  } else if (temPonto) {
    // Ponto sozinho e milhar so quando separa grupos de exatamente tres
    // digitos ("1.200"). Em qualquer outro caso e decimal ("1.8", "26.4").
    if (/^\d{1,3}(\.\d{3})+$/.test(bruto)) bruto = bruto.replace(/\./g, '');
  }

  const n = Number(bruto);
  return Number.isFinite(n) ? n : null;
}

export interface Travessia {
  /** Medição em percentual do limite. 87 dB sobre LT 85 → 102,35. */
  percentual: number;
  /** Posição da barra no trilho, 0 a 100, já saturada no teto da escala. */
  posicao: number;
  /** Passou do limite. */
  excedeu: boolean;
  /** Bateu no teto da escala: a barra satura e a tela avisa. */
  saturou: boolean;
  medido: number;
  limite: number;
}

/**
 * Calcula a travessia a partir dos dois números. Devolve null quando algum
 * deles falta ou quando o limite é zero ou negativo (a listagem de riscos
 * grava 0 para "não há valor fixo", e dividir por isso daria infinito).
 */
export function calcularTravessia(
  medido?: number | null,
  limite?: number | null
): Travessia | null {
  if (medido == null || limite == null) return null;
  if (!Number.isFinite(medido) || !Number.isFinite(limite)) return null;
  if (limite <= 0 || medido < 0) return null;

  const percentual = (medido / limite) * 100;
  const saturou = percentual > ESCALA_MAXIMA;
  const posicao = (Math.min(percentual, ESCALA_MAXIMA) / ESCALA_MAXIMA) * 100;
  return { percentual, posicao, excedeu: percentual > 100, saturou, medido, limite };
}

/**
 * A travessia de um risco do inventário, lendo os campos como eles existem
 * hoje: medição e limite em texto. Null quando qualquer um dos dois não
 * tiver número — e aí a tela não desenha trilho.
 */
export function travessiaDoRisco(risco: {
  measured_value?: string | null;
  tolerance_limit?: string | null;
}): Travessia | null {
  return calcularTravessia(
    primeiroNumero(risco.measured_value),
    primeiroNumero(risco.tolerance_limit)
  );
}

/**
 * A mesma travessia para prazos, onde a leitura se inverte: aqui o que
 * importa é quanto FALTA, e pouco é que é ruim. O prazo é normalizado
 * contra a janela em que ele deveria estar sendo tratado, então a linha
 * marca o ponto em que vira pendência.
 */
export function travessiaDePrazo(diasRestantes: number, janelaDias: number): Travessia | null {
  const t = calcularTravessia(Math.max(0, diasRestantes), janelaDias);
  if (!t) return null;
  // Em prazo, "excedeu" quer dizer vencido ou dentro da janela de alerta.
  return { ...t, excedeu: diasRestantes <= janelaDias };
}
