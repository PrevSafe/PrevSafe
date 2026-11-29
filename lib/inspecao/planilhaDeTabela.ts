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
import type { FaixaDeArea, Indexador, OrgaoFiscalizador, RegraDeMulta, TabelaDeMultas, TipoDeCalculo } from '@/types/inspecao';
import { ORGAOS, faixasDeEmpregadosParaTexto, normalizarUf, textoParaFaixasDeEmpregados } from '@/lib/inspecao/multas';

const COLUNAS: Array<keyof RegraDeMulta> = [
  'codigo',
  'uf',
  'orgao',
  'descricao',
  'base_legal',
  'tipo',
  'unidade',
  'valor_unitario',
  'valor_minimo',
  'valor_maximo',
  'teto',
  'faixas_area',
  'faixas_empregados',
  'valor_reincidencia',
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
  'valor_reincidencia',
  'fator_reincidencia',
  'desconto_percentual',
]);

const TIPOS: TipoDeCalculo[] = ['POR_EMPREGADO', 'FAIXA', 'FIXO', 'POR_AREA', 'FAIXA_POR_EMPREGADOS'];

/** "200=150; 930=400; *=2400" <-> faixas. */
function faixasParaTexto(faixas?: FaixaDeArea[]): string {
  return (faixas || []).map((f) => `${f.ate_m2 === null ? '*' : f.ate_m2}=${f.valor}`).join('; ');
}
function textoParaFaixas(texto: string): FaixaDeArea[] | undefined {
  const faixas = String(texto || '')
    .split(/;|\n/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      const [ate, valor] = x.split('=').map((y) => y.trim());
      return { ate_m2: ate === '*' ? null : paraNumero(ate) ?? null, valor: paraNumero(valor) ?? 0 };
    });
  return faixas.length ? faixas : undefined;
}
const chave = (codigo: string, uf?: string) => `${codigo}|${uf || ''}`;

export function exportarTabela(tabela: TabelaDeMultas): void {
  const linhas = tabela.regras.map((r) =>
    COLUNAS.map((c) =>
      c === 'faixas_area'
        ? faixasParaTexto(r.faixas_area)
        : c === 'faixas_empregados'
          ? faixasDeEmpregadosParaTexto(r.faixas_empregados)
          : r[c] === undefined
            ? ''
            : (r[c] as any)
    )
  );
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
    ['uf: deixe vazio para regra nacional; Corpo de Bombeiros exige a UF (uma linha por estado, mesmo código).'],
    ['unidade: vazio = reais; ou o código de uma unidade da aba Unidades (UFESP, UFEMG, UPF-RS...).'],
    ['faixas_area (tipo POR_AREA): "200=150; 930=400; *=2400" — até m² = valor; * = acima da última.'],
    ['faixas_empregados (tipo FAIXA_POR_EMPREGADOS, NR-28): "10=630-729; 25=730-830; *=1508-1646" — até N empregados = mínimo-máximo.'],
    ['valor_reincidencia: valor que substitui o cálculo na reincidência (NR-28: 6304 UFIR em segurança, 3782 em medicina).'],
    ['Aba Unidades: atualize o valor do ano de cada unidade fiscal.'],
  ]);
  const unidades = XLSX.utils.aoa_to_sheet([
    ['codigo', 'descricao', 'valor', 'fonte'],
    ...(tabela.indexadores || []).map((i) => [i.codigo, i.descricao, i.valor, i.fonte || '']),
  ]);
  unidades['!cols'] = [{ wch: 12 }, { wch: 45 }, { wch: 12 }, { wch: 45 }];
  const livro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(livro, folha, 'Regras');
  XLSX.utils.book_append_sheet(livro, unidades, 'Unidades');
  XLSX.utils.book_append_sheet(livro, info, 'Sobre');
  const nome = `tabela-multas-${tabela.versao}`.replace(/[^a-zA-Z0-9._-]/g, '-');
  XLSX.writeFile(livro, `${nome}.xlsx`);
}

export function paraNumero(valor: unknown): number | undefined {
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
  const porCodigo = new Map(regras.map((r) => [chave(r.codigo, r.uf), r]));
  const atualizadas: string[] = [];
  const novas: string[] = [];
  const ignoradas: string[] = [];

  linhas.forEach((bruta, i) => {
    const linha: Record<string, unknown> = {};
    Object.entries(bruta).forEach(([k, v]) => {
      linha[String(k).trim().toLowerCase()] = v;
    });
    const codigo = String(linha.codigo ?? '').trim();
    const uf = normalizarUf(linha.uf);
    if (!codigo) {
      if (Object.values(linha).some((v) => String(v ?? '').trim())) ignoradas.push(`linha ${i + 2}: sem código`);
      return;
    }

    const campos: Partial<RegraDeMulta> = {};
    for (const coluna of COLUNAS) {
      if (coluna === 'codigo' || coluna === 'uf') continue;
      const v = linha[coluna];
      if (v === undefined || v === null || String(v).trim() === '') continue;
      if (NUMERICAS.has(coluna)) {
        let n = paraNumero(v);
        if (n === undefined) continue;
        // "30" ou "30%" digitado como percentual inteiro
        if (coluna === 'desconto_percentual' && n >= 1) n = n / 100;
        (campos as any)[coluna] = n;
      } else if (coluna === 'faixas_area') {
        const f = textoParaFaixas(String(v));
        if (f) campos.faixas_area = f;
      } else if (coluna === 'faixas_empregados') {
        const f = textoParaFaixasDeEmpregados(String(v));
        if (f) campos.faixas_empregados = f;
      } else if (coluna === 'orgao') {
        const bruto = String(v).trim().toUpperCase().replace('/', '_');
        const o = (bruto === 'CBMBA' || bruto.startsWith('CBM') ? 'CBM' : bruto) as OrgaoFiscalizador;
        if (ORGAOS.includes(o)) campos.orgao = o;
      } else if (coluna === 'tipo') {
        const t = String(v).trim().toUpperCase() as TipoDeCalculo;
        if (TIPOS.includes(t)) campos.tipo = t;
      } else {
        (campos as any)[coluna] = String(v).trim();
      }
    }

    const rotulo = uf ? `${codigo} (${uf})` : codigo;
    const existente = porCodigo.get(chave(codigo, uf));
    if (existente) {
      if (Object.keys(campos).length === 0) return;
      Object.assign(existente, campos);
      atualizadas.push(rotulo);
      return;
    }
    if (!campos.orgao || !campos.tipo || !campos.base_legal) {
      ignoradas.push(`${rotulo}: regra nova precisa de orgao, tipo e base_legal`);
      return;
    }
    const nova: RegraDeMulta = {
      codigo,
      uf,
      orgao: campos.orgao,
      descricao: campos.descricao || codigo,
      base_legal: campos.base_legal,
      tipo: campos.tipo,
      fator_reincidencia: campos.fator_reincidencia ?? 1,
      ...campos,
    } as RegraDeMulta;
    regras.push(nova);
    porCodigo.set(chave(codigo, uf), nova);
    novas.push(rotulo);
  });

  return { regras, atualizadas, novas, ignoradas };
}

/** Atualiza as unidades fiscais pela aba "Unidades" (casa pelo codigo). */
export function aplicarUnidades(atuais: Indexador[], linhas: Array<Record<string, unknown>>): { indexadores: Indexador[]; alteradas: string[] } {
  const lista = atuais.map((i) => ({ ...i }));
  const alteradas: string[] = [];
  for (const bruta of linhas) {
    const linha: Record<string, unknown> = {};
    Object.entries(bruta).forEach(([k, v]) => (linha[String(k).trim().toLowerCase()] = v));
    const codigo = String(linha.codigo ?? '').trim().toUpperCase();
    const valor = paraNumero(linha.valor);
    if (!codigo || valor === undefined || valor <= 0) continue;
    const existente = lista.find((i) => i.codigo === codigo);
    const fonte = String(linha.fonte ?? '').trim() || undefined;
    const descricao = String(linha.descricao ?? '').trim() || codigo;
    if (existente) {
      if (existente.valor !== valor || (fonte && existente.fonte !== fonte)) {
        existente.valor = valor;
        if (fonte) existente.fonte = fonte;
        alteradas.push(codigo);
      }
    } else {
      lista.push({ codigo, descricao, valor, fonte });
      alteradas.push(codigo);
    }
  }
  return { indexadores: lista, alteradas };
}

/** Le as abas "Regras" (ou a primeira) e "Unidades" de um .xlsx ou .csv. */
export async function lerPlanilha(arquivo: File): Promise<{ regras: Array<Record<string, unknown>>; unidades: Array<Record<string, unknown>> }> {
  const dados = await arquivo.arrayBuffer();
  const livro = XLSX.read(dados, { type: 'array' });
  const nomeDaAba = livro.SheetNames.includes('Regras') ? 'Regras' : livro.SheetNames[0];
  const folha = livro.Sheets[nomeDaAba];
  const regras = folha ? XLSX.utils.sheet_to_json<Record<string, unknown>>(folha, { defval: '' }) : [];
  const folhaUn = livro.Sheets['Unidades'];
  const unidades = folhaUn ? XLSX.utils.sheet_to_json<Record<string, unknown>>(folhaUn, { defval: '' }) : [];
  return { regras, unidades };
}
