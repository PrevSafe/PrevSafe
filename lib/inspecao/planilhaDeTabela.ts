/**
 * Tabela de multas em planilha: exportar para conferir ou editar fora do
 * sistema, e importar a planilha de volta para dentro de um RASCUNHO.
 *
 * A importacao casa as linhas pelo codigo da regra. Linha de codigo existente
 * atualiza os campos que vierem preenchidos; codigo novo, com orgao, tipo e
 * base legal, vira regra nova. Nada e publicado sozinho: o rascunho passa
 * pela mesma conferencia de qualquer edicao.
 */
import * as XLSX from 'xlsx';
import type { OrgaoFiscalizador, RegraDeMulta, TabelaDeMultas, TipoDeCalculo } from '@/types/inspecao';
import { ORGAOS } from '@/lib/inspecao/multas';

const COLUNAS: Array<keyof RegraDeMulta> = [
  'codigo',
  'orgao',
  'descricao',
  'base_legal',
  'tipo',
  'valor_unitario',
  'valor_minimo',
  'valor_maximo',
  'teto',
  'fator_reincidencia',
  'desconto_percentual',
  'desconto_condicao',
  'outras_sancoes',
  'observacao',
];

const NUMERICAS = new Set<keyof RegraDeMulta>([
  'valor_unitario',
  'valor_minimo',
  'valor_maximo',
  'teto',
  'fator_reincidencia',
  'desconto_percentual',
]);

const TIPOS: TipoDeCalculo[] = ['POR_EMPREGADO', 'FAIXA', 'FIXO'];

export function exportarTabela(tabela: TabelaDeMultas): void {
  const linhas = tabela.regras.map((r) => COLUNAS.map((c) => (r[c] === undefined ? '' : (r[c] as any))));
  const folha = XLSX.utils.aoa_to_sheet([COLUNAS as string[], ...linhas]);
  folha['!cols'] = COLUNAS.map((c) => ({ wch: c === 'descricao' || c === 'outras_sancoes' || c === 'observacao' ? 50 : c === 'base_legal' ? 40 : 16 }));
  const info = XLSX.utils.aoa_to_sheet([
    ['Tabela', tabela.nome],
    ['Versão', tabela.versao],
    ['Vigência desde', tabela.vigencia_inicio],
    ['Ato normativo', tabela.ato_normativo],
    [],
    ['Como usar'],
    ['Altere os valores na aba Regras e importe a planilha num rascunho, na tela Tabelas de multas.'],
    ['Números: use ponto ou vírgula decimal. desconto_percentual em fração (0,5 = 50%).'],
    [`tipo: ${TIPOS.join(', ')}. orgao: ${ORGAOS.join(', ')}.`],
    ['Não mude a coluna codigo de uma regra existente: é ela que liga a regra aos itens do checklist.'],
  ]);
  const livro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(livro, folha, 'Regras');
  XLSX.utils.book_append_sheet(livro, info, 'Sobre');
  const nome = `tabela-multas-${tabela.versao}`.replace(/[^a-zA-Z0-9._-]/g, '-');
  XLSX.writeFile(livro, `${nome}.xlsx`);
}

function paraNumero(valor: unknown): number | undefined {
  if (valor === null || valor === undefined || valor === '') return undefined;
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : undefined;
  const texto = String(valor).trim().replace(/[R$\s%]/g, '');
  if (!texto) return undefined;
  const normal = texto.includes(',') ? texto.replace(/\./g, '').replace(',', '.') : texto;
  const n = Number(normal);
  return Number.isFinite(n) ? n : undefined;
}

export interface ResultadoDaImportacao {
  regras: RegraDeMulta[];
  atualizadas: string[];
  novas: string[];
  ignoradas: string[];
}

/** Aplica as linhas da planilha sobre as regras atuais do rascunho. */
export function aplicarLinhas(atuais: RegraDeMulta[], linhas: Array<Record<string, unknown>>): ResultadoDaImportacao {
  const regras = atuais.map((r) => ({ ...r }));
  const porCodigo = new Map(regras.map((r) => [r.codigo, r]));
  const atualizadas: string[] = [];
  const novas: string[] = [];
  const ignoradas: string[] = [];

  linhas.forEach((bruta, i) => {
    const linha: Record<string, unknown> = {};
    Object.entries(bruta).forEach(([k, v]) => {
      linha[String(k).trim().toLowerCase()] = v;
    });
    const codigo = String(linha.codigo ?? '').trim();
    if (!codigo) {
      if (Object.values(linha).some((v) => String(v ?? '').trim())) ignoradas.push(`linha ${i + 2}: sem código`);
      return;
    }

    const campos: Partial<RegraDeMulta> = {};
    for (const coluna of COLUNAS) {
      if (coluna === 'codigo') continue;
      const v = linha[coluna];
      if (v === undefined || v === null || String(v).trim() === '') continue;
      if (NUMERICAS.has(coluna)) {
        let n = paraNumero(v);
        if (n === undefined) continue;
        // "30" ou "30%" digitado como percentual inteiro
        if (coluna === 'desconto_percentual' && n >= 1) n = n / 100;
        (campos as any)[coluna] = n;
      } else if (coluna === 'orgao') {
        const o = String(v).trim().toUpperCase().replace('/', '_') as OrgaoFiscalizador;
        if (ORGAOS.includes(o)) campos.orgao = o;
      } else if (coluna === 'tipo') {
        const t = String(v).trim().toUpperCase() as TipoDeCalculo;
        if (TIPOS.includes(t)) campos.tipo = t;
      } else {
        (campos as any)[coluna] = String(v).trim();
      }
    }

    const existente = porCodigo.get(codigo);
    if (existente) {
      if (Object.keys(campos).length === 0) return;
      Object.assign(existente, campos);
      atualizadas.push(codigo);
      return;
    }
    if (!campos.orgao || !campos.tipo || !campos.base_legal) {
      ignoradas.push(`${codigo}: regra nova precisa de orgao, tipo e base_legal`);
      return;
    }
    const nova: RegraDeMulta = {
      codigo,
      orgao: campos.orgao,
      descricao: campos.descricao || codigo,
      base_legal: campos.base_legal,
      tipo: campos.tipo,
      fator_reincidencia: campos.fator_reincidencia ?? 1,
      ...campos,
    } as RegraDeMulta;
    regras.push(nova);
    porCodigo.set(codigo, nova);
    novas.push(codigo);
  });

  return { regras, atualizadas, novas, ignoradas };
}

/** Le a primeira aba (ou a aba "Regras") de um .xlsx ou .csv. */
export async function lerPlanilha(arquivo: File): Promise<Array<Record<string, unknown>>> {
  const dados = await arquivo.arrayBuffer();
  const livro = XLSX.read(dados, { type: 'array' });
  const nomeDaAba = livro.SheetNames.includes('Regras') ? 'Regras' : livro.SheetNames[0];
  const folha = livro.Sheets[nomeDaAba];
  if (!folha) return [];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(folha, { defval: '' });
}
