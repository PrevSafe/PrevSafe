/**
 * Relatorio da inspecao de campo, em PDF (jsPDF + autotable).
 *
 * Estrutura:
 *   capa; sumario;
 *   1 identificacao; 2 resumo executivo (exposicao por orgao e por area);
 *   3 nao conformidades, com evidencia fotografica e memoria de calculo;
 *   4 plano de acao; 5 sinalizacao a instalar (placas dos itens nao
 *   conformes); 6 resultado completo por area; 7 metodologia, base legal e
 *   tabela de multas usada; 8 conclusao, limitacoes e assinaturas.
 *
 * Inspecao nao concluida sai marcada como MINUTA em todas as paginas: os
 * valores ainda podem mudar (tabela nao fixada, itens nao avaliados).
 */
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Client, ClientUnit, Organization } from '@/types';
import type { InspecaoDeCampo, TabelaCongelada, TabelaDeMultas } from '@/types/inspecao';
import { paraWinAnsi } from '@/lib/propostaPdf';
import {
  ROTULO_DO_PATAMAR,
  UFS,
  descreverValorDaRegra,
  emReais,
  faixaDeEmpregados,
  orgaosDaInspecao,
  rotuloDaFaixaDeEmpregados,
  rotuloDoOrgao,
  siglaDoOrgao,
  resumirInspecao,
} from '@/lib/inspecao/multas';
import type { FotoParaPdf } from '@/lib/inspecao/fotosParaPdf';
import { placaPorCodigo } from '@/lib/inspecao/placas';

const t = (v: unknown) => paraWinAnsi(v ?? '');

const PETROLEO: [number, number, number] = [14, 58, 70];
const MARCA: [number, number, number] = [47, 178, 74];
const TINTA_2: [number, number, number] = [77, 97, 104];
const VERMELHO: [number, number, number] = [185, 28, 28];
const FUNDO: [number, number, number] = [242, 244, 245];
const BORDA: [number, number, number] = [223, 229, 232];

const LARGURA = 210;
const ALTURA = 297;
const MARGEM = 16;
const UTIL = LARGURA - 2 * MARGEM;
const TOPO = 26;
const RODAPE = ALTURA - 18;

const ROTULO_SITUACAO: Record<string, string> = {
  NAO_AVALIADO: 'Não avaliado',
  CONFORME: 'Conforme',
  NAO_CONFORME: 'Não conforme',
  NAO_SE_APLICA: 'Não se aplica',
};

function dataBR(iso?: string | null): string {
  if (!iso) return '—';
  const d = iso.slice(0, 10).split('-');
  return d.length === 3 ? `${d[2]}/${d[1]}/${d[0]}` : iso;
}

function dataHoraBR(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('pt-BR', { timeZone: 'America/Bahia' });
}

function documentoDe(c?: Client | null, u?: ClientUnit | null): string {
  const partes: string[] = [];
  if (u?.document_number) partes.push(`${u.document_type || 'Inscrição'} ${u.document_number}`);
  else if (c?.document_number) partes.push(`${c.document_type || 'CNPJ'} ${c.document_number}`);
  if (c?.caepf) partes.push(`CAEPF ${c.caepf}`);
  return partes.join(' · ') || '—';
}

function enderecoDe(c?: Client | null, u?: ClientUnit | null): string {
  const base = u || c;
  if (!base) return '—';
  return [base.address, (base as any).neighborhood, base.city && base.state ? `${base.city}/${base.state}` : base.city].filter(Boolean).join(', ') || '—';
}

export interface DadosDoRelatorio {
  inspecao: InspecaoDeCampo;
  tabela: TabelaCongelada | TabelaDeMultas | null;
  cliente?: Client | null;
  unidade?: ClientUnit | null;
  organizacao?: Organization | null;
  fotos: Record<string, FotoParaPdf>;
  /** Imagens ilustrativas das placas, por codigo (opcional). */
  placas?: Record<string, FotoParaPdf>;
}

export function gerarRelatorioDaInspecao({ inspecao, tabela, cliente, unidade, organizacao, fotos, placas = {} }: DadosDoRelatorio): jsPDF {
  const minuta = inspecao.situacao !== 'CONCLUIDA';
  const resumo = resumirInspecao(inspecao, tabela);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const secoes: Array<{ titulo: string; pagina: number }> = [];
  const nomeOrg = t(organizacao?.name || 'PrevSafe — Gestão em SST');
  const nomeCliente = t(cliente?.trade_name || cliente?.legal_name || 'Cliente');

  let y = TOPO;

  const novaPagina = () => {
    doc.addPage();
    y = TOPO;
  };
  const garantir = (altura: number) => {
    if (y + altura > RODAPE) novaPagina();
  };
  const texto = (conteudo: string, opcoes: { tamanho?: number; negrito?: boolean; cor?: [number, number, number]; recuo?: number; espaco?: number } = {}) => {
    const { tamanho = 9.5, negrito = false, cor = PETROLEO, recuo = 0, espaco = 1.5 } = opcoes;
    doc.setFont('helvetica', negrito ? 'bold' : 'normal');
    doc.setFontSize(tamanho);
    doc.setTextColor(...cor);
    const linhas = doc.splitTextToSize(t(conteudo), UTIL - recuo) as string[];
    const alturaLinha = tamanho * 0.42;
    for (const linha of linhas) {
      garantir(alturaLinha);
      doc.text(linha, MARGEM + recuo, y + alturaLinha * 0.8);
      y += alturaLinha;
    }
    y += espaco;
  };
  const secao = (titulo: string) => {
    novaPagina();
    secoes.push({ titulo, pagina: doc.getNumberOfPages() });
    doc.setFillColor(...MARCA);
    doc.rect(MARGEM, y, 3, 9, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...PETROLEO);
    doc.text(t(titulo), MARGEM + 6, y + 6.5);
    y += 15;
  };
  const subtitulo = (titulo: string) => {
    // titulo nao fica sozinho no pe da pagina: leva junto o comeco da tabela
    garantir(30);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...PETROLEO);
    doc.text(t(titulo), MARGEM, y + 4);
    y += 8;
  };
  const tabelaPdf = (head: string[], body: Array<Array<string | number>>, extra: Record<string, any> = {}) => {
    autoTable(doc, {
      startY: y,
      head: [head.map(t)],
      body: body.map((linha) => linha.map((c) => t(c))),
      theme: 'grid',
      margin: { left: MARGEM, right: MARGEM, top: TOPO, bottom: ALTURA - RODAPE + 2 },
      styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.8, textColor: PETROLEO, lineColor: BORDA, lineWidth: 0.2, overflow: 'linebreak' },
      headStyles: { fillColor: PETROLEO, textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [247, 249, 250] },
      rowPageBreak: 'avoid',
      showHead: 'everyPage',
      ...extra,
    });
    y = ((doc as any).lastAutoTable?.finalY ?? y) + 6;
  };

  // ------------------------------------------------------------------ capa
  doc.setFillColor(...PETROLEO);
  doc.rect(0, 0, LARGURA, 120, 'F');
  doc.setFillColor(...MARCA);
  doc.rect(0, 120, LARGURA, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(nomeOrg.toUpperCase(), MARGEM, 24);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  if (organizacao?.document_number) doc.text(t(`CNPJ ${organizacao.document_number}`), MARGEM, 30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  const tituloCapa = doc.splitTextToSize(t('Relatório de Inspeção de Segurança e Saúde no Trabalho'), UTIL) as string[];
  doc.text(tituloCapa, MARGEM, 62);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text(t('Checklist por área, evidências fotográficas e estimativa de exposição a multas'), MARGEM, 62 + tituloCapa.length * 10 + 4);

  y = 140;
  const linhaCapa = (rotulo: string, valor: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...TINTA_2);
    doc.text(t(rotulo), MARGEM, y);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...PETROLEO);
    const linhas = doc.splitTextToSize(t(valor), UTIL) as string[];
    doc.text(linhas, MARGEM, y + 5.5);
    y += 6 + linhas.length * 5 + 4;
  };
  linhaCapa('Empresa inspecionada', cliente?.legal_name || cliente?.trade_name || '—');
  if (unidade) linhaCapa('Estabelecimento', unidade.name);
  linhaCapa('Endereço', enderecoDe(cliente, unidade));
  linhaCapa('Data da inspeção', dataBR(inspecao.data_inspecao));
  linhaCapa('Responsável pela inspeção', [inspecao.inspetor_nome, inspecao.inspetor_registro].filter(Boolean).join(' — '));

  // destaque da exposicao
  doc.setFillColor(...FUNDO);
  doc.roundedRect(MARGEM, 238, UTIL, 26, 2, 2, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...TINTA_2);
  doc.text(t('Exposição estimada a multas'), MARGEM + 5, 246);
  doc.text(t('Não conformidades'), MARGEM + 95, 246);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...VERMELHO);
  doc.text(t(emReais(resumo.valorTotal)), MARGEM + 5, 256);
  doc.setTextColor(...PETROLEO);
  doc.text(String(resumo.naoConformes), MARGEM + 95, 256);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...TINTA_2);
  doc.text(t(`${resumo.avaliados} de ${resumo.totalDeItens} itens avaliados`), MARGEM + 95, 261);

  if (minuta) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...VERMELHO);
    doc.text(t('MINUTA — inspeção não concluída; valores sujeitos a alteração'), MARGEM, 274);
  }

  // ------------------------------------------------------------- sumario
  doc.addPage(); // preenchido no fim, quando as paginas forem conhecidas
  const paginaDoSumario = doc.getNumberOfPages();

  // ------------------------------------------------------- 1 identificacao
  secao('1. Identificação');
  tabelaPdf(
    ['Campo', 'Informação'],
    [
      ['Razão social', cliente?.legal_name || '—'],
      ['Nome fantasia', cliente?.trade_name || '—'],
      ['Inscrição', documentoDe(cliente, unidade)],
      ['Estabelecimento', unidade?.name || 'Empresa inteira'],
      ['Endereço', enderecoDe(cliente, unidade)],
      ['UF (legislação estadual aplicada)', inspecao.uf ? `${inspecao.uf} — ${UFS.find((u) => u.uf === inspecao.uf)?.nome || ''}` : 'Não informada'],
      ['Área construída', inspecao.area_construida_m2 ? `${inspecao.area_construida_m2.toLocaleString('pt-BR')} m²` : 'Não informada'],
      ['CNAE / grau de risco', [unidade?.cnae || cliente?.main_cnae, (unidade?.risk_degree || cliente?.risk_degree) ? `grau ${unidade?.risk_degree || cliente?.risk_degree}` : ''].filter(Boolean).join(' — ') || '—'],
      ['Data da inspeção', dataBR(inspecao.data_inspecao)],
      ['Inspetor', [inspecao.inspetor_nome, inspecao.inspetor_registro].filter(Boolean).join(' — ') || '—'],
      ['Acompanhante da empresa', [inspecao.acompanhante_nome, inspecao.acompanhante_cargo].filter(Boolean).join(' — ') || '—'],
      ['Modelo de checklist', `${inspecao.modelo_nome} (versão ${inspecao.modelo_versao})`],
      [
        'Localização (GPS)',
        inspecao.localizacao
          ? `${inspecao.localizacao.latitude.toFixed(6)}, ${inspecao.localizacao.longitude.toFixed(6)} (± ${Math.round(inspecao.localizacao.precisaoMetros)} m)`
          : 'Não registrada',
      ],
      ['Situação', minuta ? 'Em campo (minuta)' : `Concluída em ${dataHoraBR(inspecao.concluida_em)}`],
    ],
    { columnStyles: { 0: { cellWidth: 52, fontStyle: 'bold' } } }
  );

  // --------------------------------------------------- 2 resumo executivo
  secao('2. Resumo executivo');
  const kpis: Array<[string, string]> = [
    ['Itens avaliados', `${resumo.avaliados}/${resumo.totalDeItens}`],
    ['Conformidade', resumo.percentualDeConformidade === null ? '—' : `${Math.round(resumo.percentualDeConformidade * 100)}%`],
    ['Não conformidades', String(resumo.naoConformes)],
    ['Exposição estimada', emReais(resumo.valorTotal)],
  ];
  const larguraKpi = (UTIL - 9) / 4;
  kpis.forEach(([rotulo, valor], i) => {
    const x = MARGEM + i * (larguraKpi + 3);
    doc.setFillColor(...FUNDO);
    doc.roundedRect(x, y, larguraKpi, 17, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...TINTA_2);
    doc.text(t(rotulo), x + 3, y + 5.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(i === 3 ? 10.5 : 13);
    doc.setTextColor(...(i === 3 || i === 2 ? VERMELHO : PETROLEO));
    doc.text(t(valor), x + 3, y + 13);
  });
  y += 23;

  texto(
    `Foram verificados ${resumo.totalDeItens} requisitos em ${inspecao.areas.filter((a) => !a.nao_se_aplica).length} áreas. ` +
      `${resumo.naoConformes} não conformidade(s) foram encontradas, com exposição estimada de ${emReais(resumo.valorTotal)}` +
      (resumo.valorComDesconto < resumo.valorTotal
        ? `, ou ${emReais(resumo.valorComDesconto)} com as reduções legais por pagamento antecipado e renúncia ao recurso.`
        : '.'),
    { espaco: 4 }
  );

  subtitulo('Exposição por órgão fiscalizador');
  tabelaPdf(
    ['Órgão', 'Não conformes', 'Estimativa', 'Com reduções'],
    [
      ...orgaosDaInspecao(inspecao).map((o) => [rotuloDoOrgao(o, inspecao.uf), resumo.porOrgao[o].naoConformes, emReais(resumo.porOrgao[o].valor), emReais(resumo.porOrgao[o].valorComDesconto)]),
      ['Total', resumo.naoConformes, emReais(resumo.valorTotal), emReais(resumo.valorComDesconto)],
    ],
    {
      columnStyles: { 1: { halign: 'center' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
      didParseCell: (d: any) => {
        if (d.section === 'body' && d.row.index === orgaosDaInspecao(inspecao).length) d.cell.styles.fontStyle = 'bold';
      },
    }
  );

  subtitulo('Resultado por área');
  tabelaPdf(
    ['Área', 'Avaliados', 'Conformes', 'Não conformes', 'Estimativa'],
    resumo.porArea.map((a) => [a.nome, a.naoAplicavel ? 'Não se aplica' : `${a.avaliados}/${a.total}`, a.naoAplicavel ? '—' : a.conformes, a.naoAplicavel ? '—' : a.naoConformes, a.naoAplicavel ? '—' : emReais(a.valor)]),
    { columnStyles: { 1: { halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' }, 4: { halign: 'right' } } }
  );

  if (resumo.itensNaoConformes.length > 0) {
    subtitulo('Maiores exposições');
    tabelaPdf(
      ['#', 'Requisito', 'Órgão', 'Estimativa'],
      resumo.itensNaoConformes.slice(0, 5).map((nc, i) => [i + 1, nc.item.requisito, siglaDoOrgao(nc.item.orgao, inspecao.uf), nc.estimativa.semRegra ? 'Sem regra' : emReais(nc.estimativa.valor)]),
      { columnStyles: { 0: { cellWidth: 8 }, 2: { cellWidth: 24 }, 3: { halign: 'right', cellWidth: 32 } } }
    );
  }

  // ------------------------------------------------ 3 nao conformidades
  secao('3. Não conformidades encontradas');
  if (resumo.itensNaoConformes.length === 0) {
    texto('Nenhum item foi marcado como não conforme nesta inspeção.');
  }
  let numeroDaFoto = 0;
  resumo.itensNaoConformes.forEach((nc, indice) => {
    const it = nc.item;
    const linhasRequisito = doc.splitTextToSize(t(it.requisito), UTIL - 8).length;
    garantir(30 + linhasRequisito * 5);

    // cabecalho do bloco
    doc.setFillColor(...VERMELHO);
    doc.rect(MARGEM, y, 1.6, 8 + linhasRequisito * 4.6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...VERMELHO);
    doc.text(t(`NC ${String(indice + 1).padStart(2, '0')} · ${nc.areaNome} · ${siglaDoOrgao(it.orgao, inspecao.uf)} · gravidade ${it.gravidade.toLowerCase()}`), MARGEM + 4, y + 3.5);
    doc.setFontSize(10.5);
    doc.setTextColor(...PETROLEO);
    const reqLinhas = doc.splitTextToSize(t(it.requisito), UTIL - 8) as string[];
    doc.text(reqLinhas, MARGEM + 4, y + 8.5);
    y += 8 + reqLinhas.length * 4.6 + 2;

    const campos: Array<[string, string]> = [
      ['Referência', [it.referencia, it.ementa ? `ementa ${it.ementa}${it.ementa_a_conferir ? ' (conferir no Anexo II da NR-28)' : ''}` : it.ementa_a_conferir ? 'ementa a conferir no Anexo II da NR-28' : ''].filter(Boolean).join(' — ')],
      ['Evidência', it.observacao || 'Sem observação registrada.'],
      ['Ação corretiva', it.acao_corretiva ?? it.acao_sugerida ?? '—'],
      ['Prazo / responsável', [it.prazo ? dataBR(it.prazo) : 'a definir', it.responsavel || 'a definir'].join(' / ')],
      [
        'Estimativa',
        nc.estimativa.semRegra
          ? `Regra ${it.codigo_regra} não encontrada na tabela de multas.`
          : `${emReais(nc.estimativa.valor)} — ${nc.estimativa.memoria}${nc.regra ? `. Base legal: ${nc.regra.base_legal}` : ''}`,
      ],
    ];
    if (nc.regra?.outras_sancoes) campos.push(['Outras sanções', nc.regra.outras_sancoes]);
    if ((it.placas || []).length > 0) {
      campos.push([
        'Sinalização a instalar',
        (it.placas || []).map((c) => `${c} ${placaPorCodigo(c)?.titulo || ''}`.trim()).join('; ') + ' (ver seção 5)',
      ]);
    }
    autoTable(doc, {
      startY: y,
      body: campos.map(([a, b]) => [t(a), t(b)]),
      theme: 'plain',
      margin: { left: MARGEM + 4, right: MARGEM, top: TOPO, bottom: ALTURA - RODAPE + 2 },
      styles: { font: 'helvetica', fontSize: 8.3, cellPadding: { top: 0.8, bottom: 0.8, left: 0, right: 2 }, textColor: PETROLEO },
      columnStyles: { 0: { cellWidth: 34, fontStyle: 'bold', textColor: TINTA_2 } },
    });
    y = ((doc as any).lastAutoTable?.finalY ?? y) + 3;

    // fotos, tres por linha
    const lista = (it.fotos || []).filter((f) => fotos[f.id]);
    const ausentes = (it.fotos || []).length - lista.length;
    const larguraFoto = (UTIL - 4 - 8) / 3;
    const alturaMax = 46;
    for (let i = 0; i < lista.length; i += 3) {
      const linha = lista.slice(i, i + 3);
      const alturas = linha.map((f) => {
        const p = fotos[f.id];
        return Math.min(alturaMax, larguraFoto * (p.alturaPx / Math.max(1, p.larguraPx)));
      });
      const alturaLinha = Math.max(...alturas) + 9;
      garantir(alturaLinha);
      linha.forEach((f, j) => {
        const p = fotos[f.id];
        const razao = p.alturaPx / Math.max(1, p.larguraPx);
        let w = larguraFoto;
        let h = w * razao;
        if (h > alturaMax) {
          h = alturaMax;
          w = h / razao;
        }
        const x = MARGEM + 4 + j * (larguraFoto + 4);
        doc.addImage(p.dataUrl, 'JPEG', x, y, w, h);
        numeroDaFoto += 1;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(...TINTA_2);
        const legenda = `Foto ${numeroDaFoto} · ${dataHoraBR(f.tirada_em)}${f.legenda ? ` · ${f.legenda}` : ''}${p.integra === false ? ' · ARQUIVO ALTERADO APÓS A CAPTURA' : ''}`;
        doc.text(doc.splitTextToSize(t(legenda), larguraFoto) as string[], x, y + h + 3);
      });
      y += alturaLinha;
    }
    if (ausentes > 0) texto(`${ausentes} foto(s) deste item não estavam disponíveis neste aparelho na emissão.`, { tamanho: 7.5, cor: TINTA_2, recuo: 4 });
    if ((it.fotos || []).length === 0) texto('Sem registro fotográfico.', { tamanho: 7.5, cor: TINTA_2, recuo: 4 });

    doc.setDrawColor(...BORDA);
    doc.line(MARGEM, y, LARGURA - MARGEM, y);
    y += 5;
  });

  // ----------------------------------------------------- 4 plano de acao
  secao('4. Plano de ação');
  if (resumo.itensNaoConformes.length === 0) {
    texto('Sem ações: nenhuma não conformidade registrada.');
  } else {
    const peso: Record<string, number> = { CRITICA: 0, ALTA: 1, MEDIA: 2, BAIXA: 3 };
    const acoes = [...resumo.itensNaoConformes].sort(
      (a, b) => peso[a.item.gravidade] - peso[b.item.gravidade] || b.estimativa.valor - a.estimativa.valor
    );
    tabelaPdf(
      ['Prioridade', 'O que fazer', 'Onde', 'Prazo', 'Responsável', 'Multa evitada'],
      acoes.map((nc) => [
        nc.item.gravidade.charAt(0) + nc.item.gravidade.slice(1).toLowerCase(),
        nc.item.acao_corretiva ?? nc.item.acao_sugerida ?? '—',
        nc.areaNome,
        nc.item.prazo ? dataBR(nc.item.prazo) : 'a definir',
        nc.item.responsavel || 'a definir',
        nc.estimativa.semRegra ? '—' : emReais(nc.estimativa.valor),
      ]),
      { columnStyles: { 0: { cellWidth: 20 }, 3: { cellWidth: 20 }, 5: { halign: 'right', cellWidth: 28 } } }
    );
  }

  // ------------------------------------------- 5 sinalizacao a instalar
  secao('5. Sinalização a instalar');
  {
    // placa -> areas e quantidade de itens nao conformes que a exigem
    const porPlaca = new Map<string, { areas: string[]; itens: number }>();
    for (const nc of resumo.itensNaoConformes) {
      for (const codigo of nc.item.placas || []) {
        const atual = porPlaca.get(codigo) || { areas: [], itens: 0 };
        atual.itens += 1;
        if (!atual.areas.includes(nc.areaNome)) atual.areas.push(nc.areaNome);
        porPlaca.set(codigo, atual);
      }
    }
    if (porPlaca.size === 0) {
      texto('Nenhuma não conformidade exige placa de sinalização do catálogo.');
    } else {
      texto(
        'Placas exigidas pelos itens não conformes. A quantidade mínima é uma por área listada; confirme no local o número de pontos (acessos, máquinas, depósitos). As imagens são ilustrativas: vale a placa instalada com o mesmo pictograma e a mesma mensagem (NR-26).',
        { tamanho: 8.5, cor: TINTA_2, espaco: 3 }
      );
      const linhas = Array.from(porPlaca.entries()).sort(([a], [b]) => a.localeCompare(b));
      const LADO = 16;
      autoTable(doc, {
        startY: y,
        head: [['', 'Código', 'Placa', 'Tamanho', 'Qtd. mín.', 'Onde'].map(t)],
        body: linhas.map(([codigo, info]) => {
          const placa = placaPorCodigo(codigo);
          return ['', codigo, t(placa?.titulo || 'Placa fora do catálogo'), t(placa?.tamanho || '—'), String(info.areas.length), t(info.areas.join('; '))];
        }),
        theme: 'grid',
        margin: { left: MARGEM, right: MARGEM, top: TOPO, bottom: ALTURA - RODAPE + 2 },
        styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.8, textColor: PETROLEO, lineColor: BORDA, lineWidth: 0.2, valign: 'middle', overflow: 'linebreak' },
        headStyles: { fillColor: PETROLEO, textColor: [255, 255, 255], fontStyle: 'bold' },
        columnStyles: { 0: { cellWidth: LADO + 3, minCellHeight: LADO + 3 }, 1: { cellWidth: 16, fontStyle: 'bold' }, 3: { cellWidth: 20 }, 4: { cellWidth: 16, halign: 'center' } },
        rowPageBreak: 'avoid',
        showHead: 'everyPage',
        didDrawCell: (d: any) => {
          if (d.section !== 'body' || d.column.index !== 0) return;
          const codigo = linhas[d.row.index]?.[0];
          const img = codigo ? placas[codigo] : undefined;
          if (!img) return;
          const razao = img.alturaPx / Math.max(1, img.larguraPx);
          let w = LADO;
          let h = w * razao;
          if (h > LADO) {
            h = LADO;
            w = h / razao;
          }
          doc.addImage(img.dataUrl, 'JPEG', d.cell.x + (d.cell.width - w) / 2, d.cell.y + (d.cell.height - h) / 2, w, h);
        },
      });
      y = ((doc as any).lastAutoTable?.finalY ?? y) + 6;
    }
  }

  // --------------------------------------------- 6 resultado por area
  secao('6. Resultado completo do checklist');
  inspecao.areas.forEach((area) => {
    subtitulo(area.empregados_expostos && !area.nao_se_aplica ? `${area.nome} — ${area.empregados_expostos} empregado(s) expostos` : area.nome);
    if (area.nao_se_aplica) {
      texto('Área inexistente no estabelecimento — não se aplica.', { cor: TINTA_2 });
      return;
    }
    if (area.observacao) texto(area.observacao, { tamanho: 8.5, cor: TINTA_2 });
    tabelaPdf(
      ['#', 'Requisito', 'Referência', 'Situação'],
      area.itens.map((it, i) => [i + 1, it.requisito + (it.observacao && it.situacao !== 'NAO_CONFORME' ? `\nObs.: ${it.observacao}` : ''), it.referencia, ROTULO_SITUACAO[it.situacao]]),
      {
        columnStyles: { 0: { cellWidth: 8 }, 2: { cellWidth: 32 }, 3: { cellWidth: 26 } },
        didParseCell: (d: any) => {
          if (d.section !== 'body' || d.column.index !== 3) return;
          const v = String(d.cell.raw || '');
          if (v === 'Não conforme') d.cell.styles.textColor = VERMELHO;
          if (v === 'Conforme') d.cell.styles.textColor = [27, 122, 49];
          if (v === 'Não avaliado') d.cell.styles.textColor = [180, 83, 9];
        },
      }
    );
  });

  // ------------------------------------------ 6 metodologia e base legal
  secao('7. Metodologia, base legal e tabela de multas');
  const rural = (inspecao.norma_principal || 'NR-31') === 'NR-31';
  const tiposUsados = new Set(resumo.itensNaoConformes.map((nc) => nc.regra?.tipo).filter(Boolean));
  texto(
    (rural
      ? 'A inspeção foi feita em campo, área por área, com checklist baseado na NR-31 (segurança e saúde no trabalho na agricultura, pecuária, ' +
        'silvicultura, exploração florestal e aquicultura) e nas exigências do Corpo de Bombeiros Militar do estado, da ANP, do MAPA e da defesa agropecuária estadual e do órgão ambiental. '
      : `A inspeção foi feita em campo, área por área, com o checklist "${inspecao.modelo_nome}", baseado nas Normas Regulamentadoras aplicáveis ` +
        `(${inspecao.norma_principal}) e nas exigências do Corpo de Bombeiros Militar do estado. `) +
      'Cada requisito foi classificado como conforme, não conforme ou não aplicável, com registro fotográfico das evidências.'
  );
  const partes: string[] = ['A estimativa de multa de cada não conformidade aplica a regra do órgão competente'];
  if (tiposUsados.has('POR_EMPREGADO') || rural) {
    partes.push(
      'no MTE, para atividade rural, o valor por empregado em situação irregular (Lei 5.889/1973, art. 18) multiplicado pelos empregados expostos ' +
        '(o número informado no item; sem ele, o da área; sem este, o quadro geral)'
    );
  }
  if (tiposUsados.has('FAIXA_POR_EMPREGADOS')) {
    partes.push(
      `no MTE, fora do meio rural, o quadro de gradação do Anexo I da NR-28: a faixa vem do número de empregados do estabelecimento (${inspecao.empregados_padrao}), ` +
        'do grau da infração (I1 a I4) e do tipo (segurança ou medicina) que o Anexo II atribui ao item, com o valor convertido em reais pela UFIR; ' +
        'na reincidência, embaraço ou fraude, o valor máximo do art. 201, parágrafo único, da CLT (NR-28, 28.3.1.1)'
    );
  }
  if (resumo.itensNaoConformes.some((nc) => nc.item.orgao === 'VISA')) {
    partes.push(
      'na Vigilância Sanitária, a faixa da Lei 6.437/1977 (art. 2º, § 1º) pela classe da infração (leve, grave ou gravíssima, conforme atenuantes e agravantes), ' +
        'em dobro na reincidência; onde houver código sanitário estadual ou municipal, valem os valores dele'
    );
  }
  if (resumo.itensNaoConformes.some((nc) => nc.item.orgao === 'ANM')) {
    partes.push(
      'na ANM, a faixa do Decreto 9.406/2018, art. 53 (R$ 2 mil a R$ 1 bilhão, em dobro na reincidência), cujo valor real sai da dosimetria da Resolução ANM 122/2022 ' +
        '(porte do empreendimento e nível de gravidade); a estimativa usa o patamar escolhido e deve ser substituída pelo valor arbitrado quando houver cálculo'
    );
  }
  if (!rural && resumo.itensNaoConformes.some((nc) => nc.item.orgao === 'ANP')) {
    partes.push(
      'na ANP, a faixa da Lei 9.847/1999, art. 3º, pelo inciso da infração, com redução de 30% se o autuado renunciar ao recurso (art. 4º, § 3º); ' +
        'a reincidência não dobra a multa, mas a segunda reincidência leva à suspensão da atividade (art. 8º)'
    );
  }
  if (!rural && resumo.itensNaoConformes.some((nc) => nc.item.orgao === 'AMBIENTAL')) {
    partes.push('no órgão ambiental, a faixa do Decreto 6.514/2008 pelo artigo da infração (licença: art. 66; lançamento de óleo ou resíduos: art. 62)');
  }
  partes.push(`nos demais órgãos, a faixa legal. Nas faixas, o valor é posicionado pelo patamar escolhido (${Object.values(ROTULO_DO_PATAMAR).join('; ').toLowerCase()})`);
  texto(
    partes.join('; ') +
      '. Na reincidência aplica-se o previsto na regra. Valor arbitrado, quando informado, substitui o cálculo. As multas do Corpo de Bombeiros seguem a lei do estado do estabelecimento ' +
      `(${inspecao.uf || 'UF não informada'}); valores em unidade fiscal são convertidos pelo valor da unidade no ano.`,
    { espaco: 4 }
  );
  if (tabela) {
    subtitulo(`Tabela usada: ${tabela.nome} — versão ${tabela.versao}`);
    texto(
      `Vigente desde ${dataBR(tabela.vigencia_inicio)}. Atos normativos: ${tabela.ato_normativo}.` +
        ('congelada_em' in tabela && tabela.congelada_em ? ` Valores fixados na conclusão da inspeção, em ${dataHoraBR(tabela.congelada_em)}.` : ' Tabela ainda não fixada (inspeção em campo).'),
      { tamanho: 8.5, cor: TINTA_2 }
    );
    const usadas = new Set(resumo.itensNaoConformes.map((nc) => nc.item.codigo_regra));
    const regras = (tabela.regras || []).filter((r) => usadas.has(r.codigo) && (!r.uf || r.uf === inspecao.uf));
    if (regras.length > 0) {
      tabelaPdf(
        ['Regra aplicada', 'Base legal', 'Valor', 'Reincid.', 'Redução'],
        regras.map((r) => [
          r.uf ? `${r.descricao} (${r.uf})` : r.descricao,
          r.base_legal,
          r.tipo === 'FAIXA_POR_EMPREGADOS'
            ? (() => {
                const f = faixaDeEmpregados(r.faixas_empregados, Math.max(1, inspecao.empregados_padrao || 1));
                return f
                  ? `${rotuloDaFaixaDeEmpregados(r.faixas_empregados, f)} empregados: ${f.minimo.toLocaleString('pt-BR')} a ${f.maximo.toLocaleString('pt-BR')} ${r.unidade || 'R$'}`
                  : descreverValorDaRegra(r);
              })()
            : descreverValorDaRegra(r),
          r.tipo === 'FAIXA_POR_EMPREGADOS' && r.valor_reincidencia
            ? `${r.valor_reincidencia.toLocaleString('pt-BR')} ${r.unidade || 'R$'}`
            : `×${r.fator_reincidencia || 1}`,
          r.desconto_percentual ? `${Math.round(r.desconto_percentual * 100)}%${r.desconto_condicao ? ` — ${r.desconto_condicao}` : ''}` : '—',
        ]),
        { columnStyles: { 2: { cellWidth: 32 }, 3: { cellWidth: 18, halign: 'center' } } }
      );
    }
    const unidadesUsadas = new Set(regras.map((r) => r.unidade).filter(Boolean));
    const indexadores = (tabela.indexadores || []).filter((i) => unidadesUsadas.has(i.codigo));
    if (indexadores.length > 0) {
      tabelaPdf(
        ['Unidade fiscal', 'Valor usado', 'Fonte'],
        indexadores.map((i) => [`${i.codigo} — ${i.descricao}`, `R$ ${i.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`, i.fonte || '—']),
        { columnStyles: { 1: { halign: 'right', cellWidth: 28 } } }
      );
    }
  } else {
    texto('Não havia tabela de multas publicada para a data da inspeção: as estimativas estão zeradas.', { cor: VERMELHO });
  }

  // --------------------------------------------- 7 conclusao e assinatura
  secao('8. Conclusão e limitações');
  texto(
    inspecao.conclusao ||
      (resumo.naoConformes === 0
        ? 'Nos itens verificados não foram encontradas não conformidades.'
        : `Foram encontradas ${resumo.naoConformes} não conformidades, que devem ser tratadas conforme o plano de ação, com prioridade para as de gravidade crítica e alta.`),
    { espaco: 4 }
  );
  if (inspecao.observacoes_gerais) {
    subtitulo('Observações gerais');
    texto(inspecao.observacoes_gerais, { espaco: 4 });
  }
  subtitulo('Limitações');
  texto(
    'Os valores são estimativas para gestão de risco, não previsão do auto de infração. O valor real depende do agente fiscal, do número de empregados ' +
      'relacionados no auto, da gradação pela gravidade, da condição econômica do infrator, dos antecedentes e das circunstâncias do caso. ' +
      'Itens não avaliados e áreas não visitadas não estão cobertos. Este relatório não substitui parecer jurídico.',
    { tamanho: 8.5, cor: TINTA_2, espaco: 14 }
  );

  garantir(40);
  const assinatura = (x: number, nome: string, papel: string) => {
    doc.setDrawColor(...PETROLEO);
    doc.line(x, y + 18, x + 75, y + 18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...PETROLEO);
    doc.text(t(nome || ' '), x, y + 23);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...TINTA_2);
    doc.text(t(papel), x, y + 27);
  };
  assinatura(MARGEM, inspecao.inspetor_nome, ['Responsável pela inspeção', inspecao.inspetor_registro].filter(Boolean).join(' — '));
  assinatura(MARGEM + 95, inspecao.acompanhante_nome || '', ['Acompanhante da empresa', inspecao.acompanhante_cargo].filter(Boolean).join(' — '));
  y += 32;

  // ------------------------------------------------------------- sumario
  doc.setPage(paginaDoSumario);
  y = TOPO;
  doc.setFillColor(...MARCA);
  doc.rect(MARGEM, y, 3, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...PETROLEO);
  doc.text(t('Sumário'), MARGEM + 6, y + 6.5);
  y += 18;
  secoes.forEach((s) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(...PETROLEO);
    doc.text(t(s.titulo), MARGEM, y);
    doc.text(String(s.pagina), LARGURA - MARGEM, y, { align: 'right' });
    doc.setDrawColor(...BORDA);
    doc.setLineDashPattern([0.6, 0.8], 0);
    doc.line(MARGEM + doc.getTextWidth(t(s.titulo)) + 2, y - 1, LARGURA - MARGEM - 8, y - 1);
    doc.setLineDashPattern([], 0);
    y += 9;
  });

  // ------------------------------------------------ cabecalho e rodape
  const total = doc.getNumberOfPages();
  for (let p = 2; p <= total; p += 1) {
    doc.setPage(p);
    doc.setFillColor(...PETROLEO);
    doc.rect(0, 0, LARGURA, 14, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text(nomeOrg, MARGEM, 8.8);
    doc.setFont('helvetica', 'normal');
    doc.text(t(`${nomeCliente} · inspeção de ${dataBR(inspecao.data_inspecao)}`), LARGURA - MARGEM, 8.8, { align: 'right' });

    doc.setDrawColor(...BORDA);
    doc.line(MARGEM, ALTURA - 12, LARGURA - MARGEM, ALTURA - 12);
    doc.setFontSize(7);
    doc.setTextColor(...TINTA_2);
    doc.text(t(`Gerado pelo PrevSafe em ${dataHoraBR(new Date().toISOString())}${minuta ? ' · MINUTA — valores sujeitos a alteração' : ''}`), MARGEM, ALTURA - 7);
    doc.text(`${p} / ${total}`, LARGURA - MARGEM, ALTURA - 7, { align: 'right' });
  }

  return doc;
}

export function nomeDoArquivo(inspecao: InspecaoDeCampo, cliente?: Client | null): string {
  const base = `relatorio-inspecao-${cliente?.trade_name || cliente?.legal_name || 'cliente'}-${inspecao.data_inspecao}`;
  return (
    base
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') + (inspecao.situacao === 'CONCLUIDA' ? '' : '-minuta') + '.pdf'
  );
}
