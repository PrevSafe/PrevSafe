import type jsPDF from 'jspdf';
import { travessiaDoRisco, ESCALA_MAXIMA, type Travessia } from './limiar';

/**
 * Prancha de exposição — a "Cartografia do Limiar" dentro do documento.
 *
 * Uma página do PGR (ou do LTCAT) onde todo agente medido da empresa aparece
 * como uma coluna de marcas, e o limite de tolerância é uma linha horizontal
 * única atravessando todas elas. Como cada medição entra normalizada como
 * percentual do SEU limite, agentes de grandezas incomparáveis — ruído em
 * dB(A), benzeno em ppm, calor em °C — passam a ser lidos lado a lado: quem
 * passa da linha, passou.
 *
 * É a página que o cliente abre primeiro e entende sem ler. O inventário
 * detalhado continua logo depois, com todos os números.
 *
 * Nada aqui inventa limite: só entra na prancha o agente cuja medição E cujo
 * limite rendem número. Os demais são contados num rodapé honesto, dizendo
 * quantos ficaram de fora e por quê.
 */

export interface ColunaDaPrancha {
  rotulo: string;
  travessia: Travessia;
}

export interface ResultadoPrancha {
  /** Quantos agentes entraram no desenho. */
  desenhados: number;
  /** Agentes medidos que ficaram de fora por falta de limite numérico. */
  semLimite: number;
  /** Agentes do inventário sem medição nenhuma. */
  semMedicao: number;
  /** Altura ocupada, em mm, a partir do topo informado. */
  altura: number;
}

/** Até onde a prancha mostra colunas. Acima disso vira lista no rodapé. */
const MAX_COLUNAS = 14;

const CINZA: [number, number, number] = [150, 146, 136];
const TINTA: [number, number, number] = [32, 30, 26];
const DENTRO: [number, number, number] = [74, 107, 79];   // verde envelhecido
const ACIMA: [number, number, number] = [156, 74, 56];    // terracota

/**
 * Separa o inventário entre o que pode e o que não pode ser desenhado.
 * Exportada à parte porque a contagem é usada no texto da seção antes do
 * desenho, e porque assim ela pode ser testada sem um jsPDF na mão.
 */
export function prepararPrancha(riscos: Array<Record<string, unknown>>): {
  colunas: ColunaDaPrancha[];
  semLimite: number;
  semMedicao: number;
} {
  let semLimite = 0;
  let semMedicao = 0;
  const colunas: ColunaDaPrancha[] = [];

  for (const r of riscos) {
    const medido = (r.measured_value as string | undefined)?.trim();
    if (!medido) { semMedicao++; continue; }
    const t = travessiaDoRisco(r as { measured_value?: string; tolerance_limit?: string });
    if (!t) { semLimite++; continue; }
    colunas.push({
      rotulo: String(r.agent_name || r.risk_category || 'agente'),
      travessia: t,
    });
  }

  // Quem está mais perto da travessia primeiro: a página abre pelo que
  // exige decisão, e não pela ordem de cadastro.
  colunas.sort((a, b) => b.travessia.percentual - a.travessia.percentual);
  return { colunas, semLimite, semMedicao };
}

/**
 * Desenha a prancha no documento, a partir de `topo` (mm). Devolve o que foi
 * desenhado e a altura usada, para quem chamou saber onde continuar.
 */
export function desenharPranchaExposicao(
  doc: jsPDF,
  riscos: Array<Record<string, unknown>>,
  opcoes: { topo: number; margem: number; largura: number }
): ResultadoPrancha {
  const { topo, margem, largura } = opcoes;
  const { colunas, semLimite, semMedicao } = prepararPrancha(riscos);
  const mostradas = colunas.slice(0, MAX_COLUNAS);

  if (mostradas.length === 0) {
    doc.setFont('helvetica', 'italic').setFontSize(8).setTextColor(...CINZA);
    doc.text(
      'Sem agentes com medição e limite numéricos: a prancha de exposição não se aplica a este inventário.',
      margem, topo + 4, { maxWidth: largura }
    );
    return { desenhados: 0, semLimite, semMedicao, altura: 10 };
  }

  const CASAS = 15;                 // casas cobrem 0 a 150% do limite
  const NO_LIMITE = 10;             // a travessia cai entre a 10a e a 11a
  const alturaCampo = 50;           // mm
  const passo = alturaCampo / CASAS;
  const raio = Math.min(1.5, passo / 2.4);
  const base = topo + alturaCampo;
  // Com poucas colunas, dividir a largura toda deixava o campo ralo e os
  // nomes longe das suas marcas. O passo tem teto e o grupo fica centrado.
  const PASSO_MAX = 15;
  const faixa = Math.min(PASSO_MAX, largura / mostradas.length);
  const recuo = (largura - faixa * mostradas.length) / 2;
  const yTravessia = base - NO_LIMITE * passo;

  // Eixo e referências à esquerda
  doc.setDrawColor(...CINZA).setLineWidth(0.15);
  doc.line(margem - 2, topo, margem - 2, base);
  doc.setFont('helvetica', 'normal').setFontSize(5.4).setTextColor(...CINZA);
  [[0, '0'], [5, '50'], [10, '100'], [15, '150']].forEach(([casa, rot]) => {
    const y = base - (casa as number) * passo;
    doc.line(margem - 3.4, y, margem - 2, y);
    doc.text(String(rot), margem - 4.2, y + 0.8, { align: 'right' });
  });
  doc.setFontSize(5).text('% DO LIMITE', margem - 3.4, topo - 2.2, { align: 'left' });

  // Quanto o nome mais comprido desce abaixo do eixo. Reservar um recuo
  // fixo era chute: a 5,2 pt um nome de 30 caracteres ocupa cerca de 28 mm,
  // e a nota comecava em 27 -- colidiam no limite.
  doc.setFont('helvetica', 'normal').setFontSize(5.2);
  let descida = 0;
  const nomeDe = (r: string) => (r.length > 30 ? `${r.slice(0, 29)}…` : r);
  for (const c of mostradas) descida = Math.max(descida, doc.getTextWidth(nomeDe(c.rotulo)));

  // As colunas
  mostradas.forEach((c, i) => {
    const x = margem + recuo + faixa * (i + 0.5);
    const t = c.travessia;
    const altas = Math.max(1, Math.round((Math.min(t.percentual, ESCALA_MAXIMA) / ESCALA_MAXIMA) * CASAS));
    const cor = t.excedeu ? ACIMA : DENTRO;

    // Fio do instrumento, que se apaga para cima
    doc.setLineWidth(0.1);
    for (let s = 0; s < CASAS; s++) {
      const y1 = base - s * passo;
      const forca = 0.25 + 0.75 * (1 - s / CASAS);
      doc.setDrawColor(
        Math.round(255 - (255 - CINZA[0]) * forca),
        Math.round(255 - (255 - CINZA[1]) * forca),
        Math.round(255 - (255 - CINZA[2]) * forca)
      );
      doc.line(x, y1, x, y1 - passo);
    }

    for (let k = 0; k < altas; k++) {
      const y = base - k * passo - passo / 2;
      if (k >= NO_LIMITE) {
        doc.setDrawColor(...cor).setLineWidth(0.3);
        doc.circle(x, y, raio, 'S');            // oco: atravessou
      } else {
        doc.setFillColor(...cor);
        doc.circle(x, y, raio, 'F');            // cheio: dentro
      }
    }

    // Rótulo girado, para caber mesmo com nome longo
    const nome = nomeDe(c.rotulo);
    doc.setFont('helvetica', 'normal').setFontSize(5.2).setTextColor(...TINTA);
    // Vertical, lendo de baixo para cima, pendurado na propria coluna. A 45
    // graus os nomes se cruzavam: com passo de 15 mm, um nome de 24
    // caracteres a 5,4 pt ocupa 16 mm na horizontal e cobria o vizinho.
    // angle 270 + align left: o nome COMECA logo abaixo do eixo e desce.
    // Com angle 90 ele subia por cima das proprias marcas, e com ancora
    // fixa embaixo os nomes curtos ficavam flutuando longe do eixo.
    doc.text(nome, x - 1.7, base + 3.2, { angle: 270, align: 'left' });

    doc.setFont('helvetica', 'bold').setFontSize(5.4).setTextColor(...cor);
    const pct = `${t.percentual.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}%`;
    doc.text(pct, x, base - altas * passo - 1.4, { align: 'center' });
  });

  // A travessia: a única linha cheia da página
  doc.setDrawColor(...TINTA).setLineWidth(0.25);
  doc.setLineDashPattern([0.9, 0.7], 0);
  doc.line(margem - 2, yTravessia, margem + largura, yTravessia);
  doc.setLineDashPattern([], 0);
  doc.setFont('helvetica', 'bold').setFontSize(5.4).setTextColor(...TINTA);
  doc.text('LIMITE DE TOLERÂNCIA', margem + largura, yTravessia - 1.2, { align: 'right' });

  // Base do campo
  doc.setDrawColor(...TINTA).setLineWidth(0.3);
  doc.line(margem, base, margem + largura, base);

  // Rodapé honesto: o que não entrou, e por quê
  const notas: string[] = [];
  if (colunas.length > MAX_COLUNAS) {
    notas.push(`${colunas.length - MAX_COLUNAS} agente(s) de menor percentual fora da prancha, no inventário da seção seguinte`);
  }
  if (semLimite > 0) notas.push(`${semLimite} com medição mas sem limite numérico`);
  if (semMedicao > 0) notas.push(`${semMedicao} sem medição registrada`);

  let y = base + 3.2 + descida + 6;
  doc.setFont('helvetica', 'normal').setFontSize(6).setTextColor(...CINZA);
  doc.text(
    'Cada marca equivale a 10% do limite do próprio agente. Marca cheia abaixo da linha, ' +
    'marca aberta acima dela. Agentes de unidades diferentes ficam comparáveis porque cada ' +
    'medição entra como percentual do seu próprio limite.',
    margem, y, { maxWidth: largura }
  );
  y += 7;
  if (notas.length > 0) {
    doc.setFont('helvetica', 'italic').setFontSize(6);
    doc.text(`Fora do desenho: ${notas.join('; ')}.`, margem, y, { maxWidth: largura });
    y += 4;
  }

  doc.setTextColor(0, 0, 0);
  return { desenhados: mostradas.length, semLimite, semMedicao, altura: y - topo };
}
