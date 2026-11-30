/**
 * Verificacao do motor de multas da inspecao de campo.
 *
 *   node scripts/verificar-inspecao-multas.mjs
 *
 * O que este teste persegue:
 *
 *   1. So item NAO CONFORME gera estimativa; area "nao se aplica" sai inteira.
 *   2. POR_EMPREGADO multiplica pelo numero de expostos (ou o padrao da
 *      inspecao); FAIXA respeita o patamar; FIXO e fixo; reincidencia usa o
 *      fator da regra; valor arbitrado substitui o calculo.
 *   3. A tabela vigente e a PUBLICADA mais recente que ja comecou a valer na
 *      data da inspecao. Rascunho nunca entra.
 *   4. Inspecao concluida usa a tabela congelada: publicar versao nova depois
 *      nao muda o valor.
 *   5. Todo codigo de regra usado no modelo padrao existe na tabela padrao, e
 *      a tabela padrao passa na conferencia de publicacao.
 *   6. Corpo de Bombeiros e estadual: vale a regra da UF da inspecao; UF sem
 *      regra fica "sem regra" (nunca a lei de outro estado); unidade fiscal
 *      (UFESP, Ufemg, UPF-RS) e convertida; MG calcula pela area.
 *   7. Expostos por area: o numero da area vale para os itens dela; o do
 *      item vence o da area; area em branco usa o quadro geral.
 *   8. Toda placa citada no modelo existe no catalogo e tem imagem.
 *   9. NR-28 (fora do meio rural): faixa pelo numero de empregados do
 *      estabelecimento, grau/tipo pela regra, UFIR convertida, reincidencia
 *      no valor maximo; expostos por area nao mudam a faixa.
 *  10. Ramo pela CNAE e modelo da industria coerente com a tabela.
 *  11. Varejo de alimentos: Vigilancia Sanitaria (Lei 6.437/1977) e modelo.
 *  12. Restaurantes e varejo diverso: ramos, sugestao e coerencia.
 *  13. Construcao civil: CNAE 41-43, NR-18 e coerencia do modelo.
 *  14. Mineracao: CNAE 05-09, NR-22, ANM e coerencia do modelo.
 *  15. Saude: CNAE 86-88, NR-32, Vigilancia Sanitaria e coerencia do modelo.
 *  16. Modelo Geral: sugerido para servicos e para cliente sem CNAE (nunca o rural).
 *  17. Posto de combustivel: NR-20 e Anexo IV (benzeno), ANP e licenca ambiental.
 *  18. Transporte e logistica, hotelaria e educacao.
 *
 * Saida: 0 tudo passou, 1 houve falha, 2 INCONCLUSIVO.
 */
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')),
  '..'
);
const TMP = path.join(RAIZ, '.tmp-inspecao-multas-verificacao');

function inconclusivo(motivo, detalhe) {
  console.log('\nINCONCLUSIVO — a verificação não pôde ser executada.');
  console.log(`motivo: ${motivo}`);
  if (detalhe) console.log(String(detalhe).split('\n').slice(0, 20).join('\n'));
  process.exit(2);
}

fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });
fs.writeFileSync(
  path.join(TMP, 'tsconfig.json'),
  JSON.stringify({
    compilerOptions: {
      outDir: TMP,
      rootDir: RAIZ,
      module: 'commonjs',
      target: 'es2020',
      moduleResolution: 'node',
      esModuleInterop: true,
      skipLibCheck: true,
      baseUrl: RAIZ,
      paths: { '@/*': ['./*'] },
    },
    files: [
      path.join(RAIZ, 'lib/inspecao/multas.ts'),
      path.join(RAIZ, 'lib/inspecao/padroes.ts'),
      path.join(RAIZ, 'lib/inspecao/placas.ts'),
      path.join(RAIZ, 'lib/inspecao/ramos.ts'),
    ],
  })
);

try {
  execFileSync('npx', ['tsc', '-p', path.join(TMP, 'tsconfig.json')], { stdio: 'pipe', shell: true, cwd: RAIZ });
} catch (e) {
  inconclusivo('npx tsc falhou', e.stdout?.toString() || e.message);
}

const DIR = path.join(TMP, 'lib', 'inspecao');
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.js'))) {
  const alvo = path.join(DIR, f);
  fs.writeFileSync(alvo, fs.readFileSync(alvo, 'utf8').replace(/require\("@\/lib\/inspecao\/([^"]+)"\)/g, 'require("./$1")'));
}
fs.writeFileSync(path.join(TMP, 'package.json'), JSON.stringify({ type: 'commonjs' }));
process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));

const require_ = createRequire(path.join(RAIZ, 'scripts', 'x.cjs'));
let m, padroes, placas, ramos;
try {
  m = require_(path.join(DIR, 'multas.js'));
  padroes = require_(path.join(DIR, 'padroes.js'));
  placas = require_(path.join(DIR, 'placas.js'));
  ramos = require_(path.join(DIR, 'ramos.js'));
} catch (e) {
  inconclusivo('não foi possível carregar os módulos compilados', e.message);
}

let falhas = 0;
let total = 0;
function confere(descricao, condicao, detalhe) {
  total += 1;
  if (condicao) {
    console.log(`  ok   ${descricao}`);
  } else {
    falhas += 1;
    console.log(`  FALHA ${descricao}${detalhe !== undefined ? ` — obtido: ${JSON.stringify(detalhe)}` : ''}`);
  }
}

const tabela = padroes.TABELAS_DO_SISTEMA[0];
const modelo = padroes.MODELOS_DO_SISTEMA[0];
const regra = (c, uf = 'BA') => m.regraPorCodigo(tabela, c, uf);
const ctx = { empregadosPadrao: 10, patamarPadrao: 'MINIMO', uf: 'BA', indexadores: tabela.indexadores };

console.log('\n1. Cálculo por item');
confere('conforme não gera multa', m.estimarItem({ situacao: 'CONFORME', codigo_regra: 'MTE-RURAL-ART18' }, regra('MTE-RURAL-ART18'), ctx).valor === 0);
{
  const e = m.estimarItem({ situacao: 'NAO_CONFORME', codigo_regra: 'MTE-RURAL-ART18' }, regra('MTE-RURAL-ART18'), ctx);
  confere('MTE: 10 empregados (padrão) × R$ 392,89 = R$ 3.928,90', e.valor === 3928.9, e.valor);
  confere('MTE: redução de 50% = R$ 1.964,45', e.valorComDesconto === 1964.45, e.valorComDesconto);
}
{
  const e = m.estimarItem({ situacao: 'NAO_CONFORME', codigo_regra: 'MTE-RURAL-ART18', empregados_expostos: 3 }, regra('MTE-RURAL-ART18'), ctx);
  confere('MTE: 3 expostos informados no item = R$ 1.178,67', e.valor === 1178.67, e.valor);
}
{
  const e = m.estimarItem({ situacao: 'NAO_CONFORME', codigo_regra: 'MAPA-ART55', patamar: 'BAIXO' }, regra('MAPA-ART55'), ctx);
  confere('MAPA: patamar baixo = 2.000 + 10% de 1.998.000 = R$ 201.800', e.valor === 201800, e.valor);
}
{
  const e = m.estimarItem({ situacao: 'NAO_CONFORME', codigo_regra: 'CBM-SEM-LICENCA', reincidente: true }, regra('CBM-SEM-LICENCA'), ctx);
  confere('CBM-BA: mínimo em dobro na reincidência = R$ 1.437,14', e.valor === 1437.14, e.valor);
}
{
  const e = m.estimarItem({ situacao: 'NAO_CONFORME', codigo_regra: 'ANP-ART3-I', reincidente: true }, regra('ANP-ART3-I'), ctx);
  confere('ANP: reincidência não dobra (fator 1) = R$ 50.000', e.valor === 50000, e.valor);
  confere('ANP: redução de 30% = R$ 35.000', e.valorComDesconto === 35000, e.valorComDesconto);
}
{
  const e = m.estimarItem({ situacao: 'NAO_CONFORME', codigo_regra: 'CBM-LICENCA-VENCIDA', patamar: 'MAXIMO' }, regra('CBM-LICENCA-VENCIDA'), ctx);
  confere('CBM-BA licença vencida: fixo R$ 718,57 em qualquer patamar', e.valor === 718.57, e.valor);
}
{
  const e = m.estimarItem({ situacao: 'NAO_CONFORME', codigo_regra: 'MAPA-ART55', valor_arbitrado: 12345, reincidente: true }, regra('MAPA-ART55'), ctx);
  confere('valor arbitrado substitui o cálculo e não é multiplicado', e.valor === 12345, e.valor);
}
{
  const e = m.estimarItem({ situacao: 'NAO_CONFORME', codigo_regra: 'NAO-EXISTE' }, undefined, ctx);
  confere('regra ausente da tabela é sinalizada', e.semRegra === true && e.valor === 0, e);
}
{
  const r = { ...regra('MTE-RURAL-ART18'), teto: 1000 };
  const e = m.estimarItem({ situacao: 'NAO_CONFORME', codigo_regra: 'MTE-RURAL-ART18' }, r, ctx);
  confere('teto da regra limita o valor', e.valor === 1000, e.valor);
}

console.log('\n2. Resumo da inspeção');
{
  const areas = m.areasDoModelo(modelo);
  areas[0].itens[0].situacao = 'NAO_CONFORME';
  areas[0].itens[1].situacao = 'CONFORME';
  areas[1].nao_se_aplica = true;
  areas[1].itens[0].situacao = 'NAO_CONFORME';
  const orgaos = areas.find((a) => a.id === 'area-14-licencas-outros-orgaos');
  orgaos.itens[0].situacao = 'NAO_CONFORME';
  const r = m.resumirInspecao({ areas, empregados_padrao: 10, patamar_padrao: 'MINIMO', uf: 'BA' }, tabela);
  confere('área "não se aplica" não conta', r.naoConformes === 2, r.naoConformes);
  confere('total = MTE 3.928,90 + CBMBA 718,57 = 4.647,47', r.valorTotal === 4647.47, r.valorTotal);
  confere('por órgão: MTE 3.928,90', r.porOrgao.MTE.valor === 3928.9, r.porOrgao.MTE);
  confere('por órgão: CBM 718,57', r.porOrgao.CBM.valor === 718.57, r.porOrgao.CBM);
  confere('% de conformidade = 1/3', Math.abs(r.percentualDeConformidade - 1 / 3) < 1e-9, r.percentualDeConformidade);
  confere('itens ordenados do maior valor', r.itensNaoConformes[0].estimativa.valor >= r.itensNaoConformes[1].estimativa.valor);
  confere('NC sem foto contados', r.naoConformesSemFoto === 2, r.naoConformesSemFoto);
}

console.log('\n3. Vigência das tabelas');
{
  const v2027 = { ...JSON.parse(JSON.stringify(tabela)), id: 't2027', versao: '2027.1', vigencia_inicio: '2027-01-15', publicada_em: '2027-01-10' };
  v2027.regras.find((r) => r.codigo === 'MTE-RURAL-ART18').valor_unitario = 420;
  const rascunho = { ...JSON.parse(JSON.stringify(tabela)), id: 'tR', situacao: 'RASCUNHO', vigencia_inicio: '2026-06-01' };
  const tabelas = [tabela, v2027, rascunho];
  confere('em 2026-12-01 vale a 2026.1', m.tabelaVigenteEm(tabelas, '2026-12-01')?.id === tabela.id);
  confere('em 2027-01-15 vale a 2027.1', m.tabelaVigenteEm(tabelas, '2027-01-15')?.id === 't2027');
  confere('rascunho nunca é vigente', m.tabelaVigenteEm(tabelas, '2026-07-01')?.id === tabela.id);
  confere('antes de qualquer vigência: nenhuma', m.tabelaVigenteEm(tabelas, '2025-12-31') === null);
  confere('fim da vigência da 2026.1 = 2027-01-14', m.fimDaVigencia(tabelas, tabela) === '2027-01-14', m.fimDaVigencia(tabelas, tabela));

  const areas = m.areasDoModelo(modelo);
  areas[0].itens[0].situacao = 'NAO_CONFORME';
  const concluida = {
    situacao: 'CONCLUIDA', data_inspecao: '2026-12-01', areas, empregados_padrao: 1, patamar_padrao: 'MINIMO', uf: 'BA',
    tabela_congelada: m.congelarTabela(tabela),
  };
  const emCampo2027 = { ...concluida, situacao: 'EM_CAMPO', data_inspecao: '2027-02-01', tabela_congelada: undefined };
  const t1 = m.tabelaDaInspecao(concluida, tabelas);
  const t2 = m.tabelaDaInspecao(emCampo2027, tabelas);
  confere('concluída usa a congelada (R$ 392,89)', m.resumirInspecao(concluida, t1).valorTotal === 392.89);
  confere('em campo em 2027 usa a nova (R$ 420)', m.resumirInspecao(emCampo2027, t2).valorTotal === 420);
  const dif = m.diferencasEntreVersoes(tabela, v2027);
  confere('diferença de versões aponta a mudança do MTE', dif.length === 1 && dif[0].codigo === 'MTE-RURAL-ART18', dif);
}

console.log('\n4. Corpo de Bombeiros por UF');
{
  const nc = (codigo, extra = {}) => ({ situacao: 'NAO_CONFORME', codigo_regra: codigo, orgao: 'CBM', ...extra });
  const c = (uf, extra = {}) => ({ ...ctx, uf, ...extra });
  const mg = m.estimarItem(nc('CBM-MEDIDAS-AUSENTES'), m.regraPorCodigo(tabela, 'CBM-MEDIDAS-AUSENTES', 'MG'), c('MG', { areaM2: 850 }));
  confere('MG, 850 m²: 400 Ufemg × R$ 5,7899 = R$ 2.315,96', mg.valor === 2315.96, mg);
  const mgGrande = m.estimarItem(nc('CBM-MEDIDAS-AUSENTES'), m.regraPorCodigo(tabela, 'CBM-MEDIDAS-AUSENTES', 'MG'), c('MG', { areaM2: 6000 }));
  confere('MG, 6.000 m²: 2.400 Ufemg = R$ 13.895,76', mgGrande.valor === 13895.76, mgGrande.valor);
  const mgSemArea = m.estimarItem(nc('CBM-MEDIDAS-AUSENTES'), m.regraPorCodigo(tabela, 'CBM-MEDIDAS-AUSENTES', 'MG'), c('MG'));
  confere('MG sem área: menor faixa, 150 Ufemg = R$ 868,49', mgSemArea.valor === 868.49, mgSemArea.valor);
  const sp = m.estimarItem(nc('CBM-SEM-LICENCA'), m.regraPorCodigo(tabela, 'CBM-SEM-LICENCA', 'SP'), c('SP'));
  confere('SP mínimo: 10 UFESP × R$ 38,42 = R$ 384,20', sp.valor === 384.2, sp.valor);
  const spR = m.estimarItem(nc('CBM-SEM-LICENCA', { reincidente: true }), m.regraPorCodigo(tabela, 'CBM-SEM-LICENCA', 'SP'), c('SP'));
  confere('SP reincidência em dobro = R$ 768,40', spR.valor === 768.4, spR.valor);
  const rs = m.estimarItem(nc('CBM-SEM-LICENCA'), m.regraPorCodigo(tabela, 'CBM-SEM-LICENCA', 'RS'), c('RS'));
  confere('RS média: 110 UPF-RS × R$ 28,3264 = R$ 3.115,90', rs.valor === 3115.9, rs.valor);
  confere('RS desconto de 60% = R$ 1.246,36', rs.valorComDesconto === 1246.36, rs.valorComDesconto);
  const pe = m.regraPorCodigo(tabela, 'CBM-SEM-LICENCA', 'PE');
  confere('PE sem regra cadastrada: nenhuma regra de outro estado é usada', pe === undefined, pe?.uf);
  const peEst = m.estimarItem(nc('CBM-SEM-LICENCA'), pe, c('PE'));
  confere('PE: item fica "sem regra" com aviso da UF', peEst.semRegra && /PE/.test(peEst.memoria), peEst.memoria);
  const semUf = m.estimarItem(nc('CBM-SEM-LICENCA'), m.regraPorCodigo(tabela, 'CBM-SEM-LICENCA', null), c(null));
  confere('sem UF: pede a UF', semUf.semRegra && /UF/.test(semUf.memoria), semUf.memoria);
  const semIndexador = m.estimarItem(nc('CBM-SEM-LICENCA'), m.regraPorCodigo(tabela, 'CBM-SEM-LICENCA', 'SP'), c('SP', { indexadores: [] }));
  confere('unidade fiscal sem valor na tabela: não inventa conversão', semIndexador.semRegra, semIndexador.memoria);
  confere('UFs com Corpo de Bombeiros: BA, MG, RS, SP', m.ufsDosBombeiros(tabela).join(',') === 'BA,MG,RS,SP', m.ufsDosBombeiros(tabela));
  const nova = JSON.parse(JSON.stringify(tabela));
  nova.indexadores.find((i) => i.codigo === 'UFESP').valor = 40;
  const spNovo = m.estimarItem(nc('CBM-SEM-LICENCA'), m.regraPorCodigo(nova, 'CBM-SEM-LICENCA', 'SP'), c('SP', { indexadores: nova.indexadores }));
  confere('atualizar só a UFESP recalcula SP (10 × 40 = R$ 400)', spNovo.valor === 400, spNovo.valor);
  confere('diferença de versões mostra a unidade fiscal alterada', m.diferencasEntreVersoes(tabela, nova).some((d) => d.codigo === 'UFESP'));
  const ruim = JSON.parse(JSON.stringify(tabela));
  ruim.regras.push({ codigo: 'CBM-X', orgao: 'CBM', descricao: 'x', base_legal: 'x', tipo: 'FIXO', valor_unitario: 1, fator_reincidencia: 1 });
  confere('conferência exige UF em regra do Corpo de Bombeiros', m.problemasDaTabela(ruim).some((p) => /UF/.test(p)));
  const resumoMg = m.resumirInspecao(
    { areas: [{ id: 'a', nome: 'A', itens: [{ ...nc('CBM-MEDIDAS-AUSENTES'), id: 'i', requisito: 'r', referencia: 'x', acao_sugerida: '', gravidade: 'ALTA', fotos: [] }] }],
      empregados_padrao: 1, patamar_padrao: 'MINIMO', uf: 'MG', area_construida_m2: 850 }, tabela);
  confere('resumo usa UF e área da inspeção (MG 850 m² = R$ 2.315,96)', resumoMg.valorTotal === 2315.96, resumoMg.valorTotal);
}

console.log('\n5. Padrões do sistema');
confere('tabela padrão passa na conferência de publicação', m.problemasDaTabela(tabela).length === 0, m.problemasDaTabela(tabela));
confere('todo código do modelo padrão existe na tabela', m.codigosSemRegra(tabela, [modelo]).length === 0, m.codigosSemRegra(tabela, [modelo]));
{
  const ids = modelo.areas.flatMap((a) => a.itens.map((i) => i.id));
  confere('ids de item do modelo são únicos', new Set(ids).size === ids.length);
  confere('modelo tem 90 itens em 14 áreas', ids.length === 90 && modelo.areas.length === 14, [ids.length, modelo.areas.length]);
}
{
  const ruim = { ...tabela, vigencia_inicio: '', regras: [...tabela.regras, { ...tabela.regras[1] }] };
  const p = m.problemasDaTabela(ruim);
  confere('conferência acusa vigência vazia e código repetido', p.some((x) => /vigência/.test(x)) && p.some((x) => /repetido/.test(x)), p);
}
{
  const lista = padroes.tabelasAoCarregar([]);
  confere('carregar repõe a tabela do sistema que falta', lista.length === 1 && lista[0].id === tabela.id);
  const propria = [{ ...tabela, id: 'minha' }];
  confere('carregar não mexe nas do usuário', padroes.tabelasAoCarregar(propria).length === 2);
  const antiga = [{ ...JSON.parse(JSON.stringify(tabela)), regras: [] }];
  confere('tabela do sistema gravada desatualizada é trocada pela do código', padroes.tabelasAoCarregar(antiga)[0].regras.length === tabela.regras.length);
  const desligado = [{ ...JSON.parse(JSON.stringify(modelo)), ativo: false, areas: [] }];
  const mods = padroes.modelosAoCarregar(desligado);
  confere('modelo do sistema atualizado preserva o "desligado"', mods[0].ativo === false && mods[0].areas.length === 14);
  const velha = [{ id: 'x', situacao: 'EM_CAMPO', areas: [{ id: 'a', itens: [{ id: 'i', orgao: 'CBMBA', codigo_regra: 'CBMBA-ART12-VI' }] }] }];
  const migrada = padroes.inspecoesAoCarregar(velha)[0];
  confere('inspeção antiga migra CBMBA para CBM-SEM-LICENCA na BA',
    migrada.uf === 'BA' && migrada.areas[0].itens[0].orgao === 'CBM' && migrada.areas[0].itens[0].codigo_regra === 'CBM-SEM-LICENCA');
}

console.log('\n7. Expostos por área');
{
  const nc = (id, extra = {}) => ({ id, situacao: 'NAO_CONFORME', orgao: 'MTE', codigo_regra: 'MTE-RURAL-ART18', fotos: [], ...extra });
  const areas = [
    { id: 'a1', nome: 'Oficina', empregados_expostos: 4, itens: [nc('i1'), nc('i2', { empregados_expostos: 2 })] },
    { id: 'a2', nome: 'Escritório', itens: [nc('i3')] },
  ];
  const r = m.resumirInspecao({ areas, empregados_padrao: 120, patamar_padrao: 'MINIMO', uf: 'BA' }, tabela);
  const v = Object.fromEntries(r.itensNaoConformes.map((x) => [x.item.id, x.estimativa.valor]));
  confere('área com 4 expostos: 4 × R$ 392,89 = R$ 1.571,56', v.i1 === 1571.56, v.i1);
  confere('item com 2 expostos vence a área: R$ 785,78', v.i2 === 785.78, v.i2);
  confere('área em branco usa o quadro geral (120): R$ 47.146,80', v.i3 === 47146.8, v.i3);
  const c = m.contextoDaArea(ctx, { empregados_expostos: 0 });
  confere('área com 0 ou vazio não zera a multa (mantém o padrão)', c.empregadosPadrao === ctx.empregadosPadrao, c.empregadosPadrao);
}

console.log('\n8. Placas de sinalização');
{
  const citadas = [...new Set(modelo.areas.flatMap((a) => a.itens.flatMap((i) => i.placas || [])))];
  const fora = citadas.filter((c) => !placas.placaPorCodigo(c));
  confere('toda placa citada no modelo está no catálogo', fora.length === 0, fora);
  const semImagem = placas.PLACAS.filter((p) => !fs.existsSync(path.join(RAIZ, 'public', placas.imagemDaPlaca(p.codigo))));
  confere('toda placa do catálogo tem imagem em public/placas', semImagem.length === 0, semImagem.map((p) => p.codigo));
  const codigos = placas.PLACAS.map((p) => p.codigo);
  confere('códigos do catálogo são únicos', new Set(codigos).size === codigos.length);
  const comPlaca = modelo.areas.flatMap((a) => a.itens).find((i) => (i.placas || []).length > 0);
  const aberta = [{ id: 'y', situacao: 'EM_CAMPO', uf: 'MG', areas: [{ id: 'a', itens: [{ ...comPlaca, placas: undefined, situacao: 'NAO_AVALIADO', fotos: [] }] }] }];
  const carregada = padroes.inspecoesAoCarregar(aberta)[0];
  confere('inspeção aberta antiga recebe as placas do modelo (sem trocar a UF)',
    JSON.stringify(carregada.areas[0].itens[0].placas) === JSON.stringify(comPlaca.placas) && carregada.uf === 'MG');
  const tirou = [{ ...aberta[0], areas: [{ id: 'a', itens: [{ ...aberta[0].areas[0].itens[0], placas: [] }] }] }];
  confere('placas tiradas em campo não voltam ao recarregar', padroes.inspecoesAoCarregar(tirou)[0].areas[0].itens[0].placas.length === 0);
  confere('modelo usa placas em pelo menos 50 itens', modelo.areas.flatMap((a) => a.itens).filter((i) => (i.placas || []).length > 0).length >= 50);
}

console.log('\n9. NR-28 fora do meio rural');
{
  const regra = (c) => m.regraPorCodigo(tabela, c, 'BA');
  const nc = (extra = {}) => ({ situacao: 'NAO_CONFORME', orgao: 'MTE', ...extra });
  const c120 = { ...ctx, empregadosPadrao: 120, empregadosDoEstabelecimento: 120 };
  const s3 = m.estimarItem(nc(), regra('MTE-NR28-S3'), c120);
  confere('120 empregados, I3 S, mínimo: 3.303 UFIR × 1,0641 = R$ 3.514,72', s3.valor === 3514.72, s3);
  confere('memória cita a faixa 101 a 250', /101 a 250/.test(s3.memoria), s3.memoria);
  const s3max = m.estimarItem(nc({ patamar: 'MAXIMO' }), regra('MTE-NR28-S3'), c120);
  confere('patamar máximo: 3.718 UFIR = R$ 3.956,32', s3max.valor === 3956.32, s3max.valor);
  const reinc = m.estimarItem(nc({ reincidente: true }), regra('MTE-NR28-S3'), c120);
  confere('reincidência: valor do art. 201 (6.304 UFIR = R$ 6.708,09)', reinc.valor === 6708.09, reinc);
  const reincM = m.estimarItem(nc({ reincidente: true }), regra('MTE-NR28-M2'), c120);
  confere('reincidência em medicina: 3.782 UFIR = R$ 4.024,43', reincM.valor === 4024.43, reincM.valor);
  const c1000 = { ...ctx, empregadosDoEstabelecimento: 1000 };
  const c1001 = { ...ctx, empregadosDoEstabelecimento: 1001 };
  const v1000 = m.estimarItem(nc(), regra('MTE-NR28-S4'), c1000).valor;
  const v1001 = m.estimarItem(nc(), regra('MTE-NR28-S4'), c1001).valor;
  confere('1000 empregados ainda na faixa 501-1000 (5.491 UFIR = R$ 5.842,97)', v1000 === 5842.97, v1000);
  confere('1001 empregados na faixa "mais de 1000" (6.034 UFIR = R$ 6.420,78)', v1001 === 6420.78, v1001);
  const area = m.contextoDaArea(c120, { empregados_expostos: 3 });
  confere('expostos da área não mudam a faixa da NR-28', m.estimarItem(nc(), regra('MTE-NR28-S3'), area).valor === 3514.72);
  confere('8 regras NR-28 (S1..S4, M1..M4) na tabela', ['S', 'M'].every((t) => [1, 2, 3, 4].every((g) => regra(`MTE-NR28-${t}${g}`))));
  const ufir = tabela.indexadores.find((i) => i.codigo === 'UFIR');
  confere('UFIR cadastrada a R$ 1,0641', ufir && ufir.valor === 1.0641);
  const r = regra('MTE-NR28-S1');
  const volta = m.textoParaFaixasDeEmpregados(m.faixasDeEmpregadosParaTexto(r.faixas_empregados));
  confere('faixas de empregados vão e voltam pelo texto da planilha', JSON.stringify(volta) === JSON.stringify(r.faixas_empregados), volta);
  const ruim = { ...tabela, regras: [{ ...r, faixas_empregados: r.faixas_empregados.slice(0, 3) }] };
  confere('conferência acusa faixa final de empregados ausente', m.problemasDaTabela(ruim).some((p) => /mais de/.test(p)));
  const insp = { empregados_padrao: 40, patamar_padrao: 'MINIMO', uf: 'SP' };
  confere('contexto da inspeção usa o quadro geral como empregados do estabelecimento', m.contextoDaInspecao(insp, tabela).empregadosDoEstabelecimento === 40);
}

console.log('\n10. Ramos e modelo da indústria');
{
  const casos = { '1099-6/99': 'INDUSTRIA', '0115-6/00': 'RURAL', '4711-3/02': 'COMERCIO_ALIMENTOS', '4781-4/00': 'COMERCIO', '5611-2/01': 'ALIMENTACAO', '8610-1/01': 'SAUDE', '4120-4/00': 'CONSTRUCAO', '0710-3/01': 'MINERACAO', '6201-5/01': 'SERVICOS' };
  const errados = Object.entries(casos).filter(([c, r]) => ramos.ramoPelaCnae(c) !== r);
  confere('ramo pela divisão da CNAE', errados.length === 0, errados);
  confere('CNAE vazia não sugere ramo', ramos.ramoPelaCnae('') === null);
  const ind = padroes.MODELOS_DO_SISTEMA.find((x) => x.ramo === 'INDUSTRIA');
  confere('modelo da indústria no sistema', Boolean(ind));
  confere('sugere o modelo da indústria para CNAE 1099', ramos.modeloSugerido(padroes.MODELOS_DO_SISTEMA, ramos.ramoPelaCnae('1099-6/99'))?.id === ind.id);
  confere('sugere o NR-31 para CNAE rural', ramos.modeloSugerido(padroes.MODELOS_DO_SISTEMA, 'RURAL')?.id === modelo.id);
  const itens = ind.areas.flatMap((a) => a.itens);
  const semRegra = m.codigosSemRegra(tabela, [ind]);
  confere('todo item da indústria tem regra na tabela', semRegra.length === 0, semRegra);
  const ids = itens.map((i) => i.id);
  confere('ids dos itens únicos entre os modelos', new Set([...ids, ...modelo.areas.flatMap((a) => a.itens.map((i) => i.id))]).size === ids.length + modelo.areas.flatMap((a) => a.itens).length);
  confere('ementas no formato 000000-0', itens.filter((i) => i.ementa).every((i) => /^\d{6}-\d$/.test(i.ementa)), itens.filter((i) => i.ementa && !/^\d{6}-\d$/.test(i.ementa)).map((i) => i.id));
  confere('item MTE sem ementa vem marcado a conferir', itens.filter((i) => i.orgao === 'MTE' && !i.ementa).every((i) => i.ementa_a_conferir));
  const fora = itens.flatMap((i) => i.placas || []).filter((c) => !placas.placaPorCodigo(c));
  confere('placas da indústria estão no catálogo', fora.length === 0, fora);
  const insp = { situacao: 'EM_CAMPO', areas: m.areasDoModelo(ind).map((a) => ({ ...a, itens: a.itens.map((i) => ({ ...i, situacao: 'NAO_CONFORME' })) })), empregados_padrao: 60, patamar_padrao: 'MINIMO', uf: 'BA' };
  const resumo = m.resumirInspecao(insp, tabela);
  confere('inspeção da indústria toda não conforme: nenhum item sem regra (UF BA)', resumo.itensSemRegra.length === 0, resumo.itensSemRegra.map((x) => x.item.id));
  confere('estimativa total positiva', resumo.valorTotal > 0, resumo.valorTotal);
}

console.log('\n11. Varejo de alimentos e Vigilância Sanitária');
{
  const regra = (c) => m.regraPorCodigo(tabela, c, 'BA');
  const leve = m.estimarItem({ situacao: 'NAO_CONFORME', orgao: 'VISA' }, regra('VISA-LEVE'), ctx);
  confere('VISA leve, patamar mínimo: R$ 2.000,00', leve.valor === 2000, leve);
  const grave = m.estimarItem({ situacao: 'NAO_CONFORME', orgao: 'VISA', patamar: 'MAXIMO' }, regra('VISA-GRAVE'), ctx);
  confere('VISA grave, patamar máximo: R$ 200.000,00', grave.valor === 200000, grave.valor);
  const reinc = m.estimarItem({ situacao: 'NAO_CONFORME', orgao: 'VISA', reincidente: true }, regra('VISA-LEVE'), ctx);
  confere('VISA reincidência em dobro: R$ 4.000,00', reinc.valor === 4000, reinc.valor);
  confere('gravíssima vai até R$ 1.500.000', regra('VISA-GRAVISSIMA').valor_maximo === 1500000);
  const varejo = padroes.MODELOS_DO_SISTEMA.find((x) => x.ramo === 'COMERCIO_ALIMENTOS');
  confere('modelo do varejo de alimentos no sistema', Boolean(varejo));
  confere('CNAE 4711-3/02 (supermercado) sugere o varejo', ramos.modeloSugerido(padroes.MODELOS_DO_SISTEMA, ramos.ramoPelaCnae('4711-3/02'))?.id === varejo.id);
  confere('CNAE 4721-1/02 (padaria) sugere o varejo', ramos.modeloSugerido(padroes.MODELOS_DO_SISTEMA, ramos.ramoPelaCnae('4721-1/02'))?.id === varejo.id);
  const itens = varejo.areas.flatMap((a) => a.itens);
  const todosIds = padroes.MODELOS_DO_SISTEMA.flatMap((x) => x.areas.flatMap((a) => a.itens.map((i) => i.id)));
  confere('ids únicos entre os três modelos', new Set(todosIds).size === todosIds.length);
  confere('todo item do varejo tem regra na tabela', m.codigosSemRegra(tabela, [varejo]).length === 0, m.codigosSemRegra(tabela, [varejo]));
  confere('itens VISA usam o órgão VISA', itens.filter((i) => i.codigo_regra.startsWith('VISA')).every((i) => i.orgao === 'VISA'));
  confere('placas do varejo estão no catálogo', itens.flatMap((i) => i.placas || []).every((c) => placas.placaPorCodigo(c)));
  const insp = { situacao: 'EM_CAMPO', areas: m.areasDoModelo(varejo).map((a) => ({ ...a, itens: a.itens.map((i) => ({ ...i, situacao: 'NAO_CONFORME' })) })), empregados_padrao: 35, patamar_padrao: 'MINIMO', uf: 'BA' };
  const r = m.resumirInspecao(insp, tabela);
  confere('varejo todo não conforme: nenhum item sem regra (UF BA)', r.itensSemRegra.length === 0);
  confere('resumo do varejo mostra VISA, MTE e CBM (sem ANP, MAPA, ambiental)', JSON.stringify(m.orgaosDaInspecao(insp)) === JSON.stringify(['MTE', 'CBM', 'VISA']), m.orgaosDaInspecao(insp));
  confere('VISA somada no resumo (10 itens × R$ 2.000)', r.porOrgao.VISA.valor === 20000, r.porOrgao.VISA);
}

console.log('\n12. Restaurantes e varejo diverso');
{
  const M = padroes.MODELOS_DO_SISTEMA;
  const res = M.find((x) => x.ramo === 'ALIMENTACAO');
  const vg = M.find((x) => x.ramo === 'COMERCIO');
  confere('modelos de restaurantes e de varejo diverso no sistema', Boolean(res && vg));
  confere('CNAE 5611-2/01 (restaurante) sugere restaurantes', ramos.modeloSugerido(M, ramos.ramoPelaCnae('5611-2/01'))?.id === res.id);
  confere('CNAE 5620-1/04 (fornecimento de alimentos) sugere restaurantes', ramos.modeloSugerido(M, ramos.ramoPelaCnae('5620-1/04'))?.id === res.id);
  confere('CNAE 4781-4/00 (vestuário) sugere varejo diverso', ramos.modeloSugerido(M, ramos.ramoPelaCnae('4781-4/00'))?.id === vg.id);
  confere('CNAE 4744-0/99 (materiais de construção) sugere varejo diverso', ramos.modeloSugerido(M, ramos.ramoPelaCnae('4744-0/99'))?.id === vg.id);
  confere('CNAE 4722-9/01 (açougue) continua no varejo de alimentos', ramos.ramoPelaCnae('4722-9/01') === 'COMERCIO_ALIMENTOS');
  const semAlim = M.filter((x) => x.ramo !== 'ALIMENTACAO');
  confere('sem modelo de restaurante, cai no varejo de alimentos', ramos.modeloSugerido(semAlim, 'ALIMENTACAO')?.ramo === 'COMERCIO_ALIMENTOS');
  const ids = M.flatMap((x) => x.areas.flatMap((a) => a.itens.map((i) => i.id)));
  confere('ids únicos entre os cinco modelos', new Set(ids).size === ids.length, ids.length);
  for (const mod of [res, vg]) {
    const itens = mod.areas.flatMap((a) => a.itens);
    confere(`${mod.nome}: toda regra existe na tabela`, m.codigosSemRegra(tabela, [mod]).length === 0, m.codigosSemRegra(tabela, [mod]));
    confere(`${mod.nome}: placas no catálogo`, itens.flatMap((i) => i.placas || []).every((c) => placas.placaPorCodigo(c)));
    const insp = { situacao: 'EM_CAMPO', areas: m.areasDoModelo(mod).map((a) => ({ ...a, itens: a.itens.map((i) => ({ ...i, situacao: 'NAO_CONFORME' })) })), empregados_padrao: 12, patamar_padrao: 'MINIMO', uf: 'SP' };
    const r = m.resumirInspecao(insp, tabela);
    confere(`${mod.nome}: tudo não conforme sem item sem regra (UF SP)`, r.itensSemRegra.length === 0, r.itensSemRegra.map((x) => x.item.id));
  }
}

console.log('\n13. Construção civil');
{
  const M = padroes.MODELOS_DO_SISTEMA;
  const con = M.find((x) => x.ramo === 'CONSTRUCAO');
  confere('modelo da construção civil no sistema', Boolean(con));
  for (const c of ['4120-4/00', '4211-1/01', '4399-1/03']) {
    confere(`CNAE ${c} sugere a construção civil`, ramos.modeloSugerido(M, ramos.ramoPelaCnae(c))?.id === con.id);
  }
  const itens = con.areas.flatMap((a) => a.itens);
  const ids = M.flatMap((x) => x.areas.flatMap((a) => a.itens.map((i) => i.id)));
  confere('ids únicos entre os modelos', new Set(ids).size === ids.length);
  confere('construção: toda regra existe na tabela', m.codigosSemRegra(tabela, [con]).length === 0, m.codigosSemRegra(tabela, [con]));
  confere('construção: placas no catálogo', itens.flatMap((i) => i.placas || []).every((c) => placas.placaPorCodigo(c)));
  confere('construção: ementas NR-18 no formato 3181xx-x', itens.filter((i) => /^NR-18/.test(i.referencia) && i.ementa).every((i) => /^318\d{3}-\d$/.test(i.ementa)));
  confere('construção: ao menos 40 itens', itens.length >= 40, itens.length);
  const insp = { situacao: 'EM_CAMPO', areas: m.areasDoModelo(con).map((a) => ({ ...a, itens: a.itens.map((i) => ({ ...i, situacao: 'NAO_CONFORME' })) })), empregados_padrao: 80, patamar_padrao: 'MINIMO', uf: 'MG', area_construida_m2: 1200 };
  const r = m.resumirInspecao(insp, tabela);
  confere('construção toda não conforme: nenhum item sem regra (UF MG)', r.itensSemRegra.length === 0, r.itensSemRegra.map((x) => x.item.id));
  const nr18 = r.itensNaoConformes.find((x) => x.item.id === 'con-014');
  confere('escavação (I3 S, 80 empregados): 2.899 UFIR = R$ 3.084,83', nr18.estimativa.valor === 3084.83, nr18.estimativa.valor);
}

console.log('\n14. Mineração e ANM');
{
  const M = padroes.MODELOS_DO_SISTEMA;
  const min = M.find((x) => x.ramo === 'MINERACAO');
  confere('modelo da mineração no sistema', Boolean(min));
  for (const c of ['0710-3/01', '0810-0/06', '0899-1/99']) {
    confere(`CNAE ${c} sugere a mineração`, ramos.modeloSugerido(M, ramos.ramoPelaCnae(c))?.id === min.id);
  }
  const anm = m.regraPorCodigo(tabela, 'ANM-INFRACAO', 'MG');
  confere('regra ANM nacional: R$ 2 mil a R$ 1 bilhão, dobro na reincidência', anm && anm.valor_minimo === 2000 && anm.valor_maximo === 1e9 && anm.fator_reincidencia === 2);
  const v = m.estimarItem({ situacao: 'NAO_CONFORME', orgao: 'ANM', reincidente: true }, anm, ctx);
  confere('ANM mínimo reincidente: R$ 4.000', v.valor === 4000, v.valor);
  const itens = min.areas.flatMap((a) => a.itens);
  const ids = M.flatMap((x) => x.areas.flatMap((a) => a.itens.map((i) => i.id)));
  confere('ids únicos com a mineração', new Set(ids).size === ids.length);
  confere('mineração: toda regra existe na tabela', m.codigosSemRegra(tabela, [min]).length === 0, m.codigosSemRegra(tabela, [min]));
  confere('mineração: placas no catálogo', itens.flatMap((i) => i.placas || []).every((c) => placas.placaPorCodigo(c)), itens.flatMap((i) => i.placas || []).filter((c) => !placas.placaPorCodigo(c)));
  confere('mineração: ementas NR-22 no formato 322xxx-x', itens.filter((i) => /^NR-22/.test(i.referencia) && i.ementa).every((i) => /^322\d{3}-\d$/.test(i.ementa)));
  confere('códigos do catálogo de placas únicos', new Set(placas.PLACAS.map((p) => p.codigo)).size === placas.PLACAS.length);
  const insp = { situacao: 'EM_CAMPO', areas: m.areasDoModelo(min).map((a) => ({ ...a, itens: a.itens.map((i) => ({ ...i, situacao: 'NAO_CONFORME' })) })), empregados_padrao: 300, patamar_padrao: 'MINIMO', uf: 'MG', area_construida_m2: 600 };
  const r = m.resumirInspecao(insp, tabela);
  confere('mineração toda não conforme: nenhum item sem regra (UF MG)', r.itensSemRegra.length === 0, r.itensSemRegra.map((x) => x.item.id));
  confere('resumo da mineração inclui ANM e não inclui VISA', JSON.stringify(m.orgaosDaInspecao(insp)) === JSON.stringify(['MTE', 'CBM', 'ANM']), m.orgaosDaInspecao(insp));
  const blaster = r.itensNaoConformes.find((x) => x.item.id === 'min-014');
  confere('explosivo sem blaster (I4 S, 300 empregados): 4.949 UFIR = R$ 5.266,23', blaster.estimativa.valor === 5266.23, blaster.estimativa.valor);
}

console.log('\n15. Serviços de saúde');
{
  const M = padroes.MODELOS_DO_SISTEMA;
  const sau = M.find((x) => x.ramo === 'SAUDE');
  confere('modelo da saúde no sistema', Boolean(sau));
  for (const c of ['8610-1/01', '8630-5/03', '8640-2/02', '8711-5/02']) {
    confere(`CNAE ${c} sugere a saúde`, ramos.modeloSugerido(M, ramos.ramoPelaCnae(c))?.id === sau.id);
  }
  const itens = sau.areas.flatMap((a) => a.itens);
  const ids = M.flatMap((x) => x.areas.flatMap((a) => a.itens.map((i) => i.id)));
  confere('ids únicos com a saúde', new Set(ids).size === ids.length);
  confere('saúde: toda regra existe na tabela', m.codigosSemRegra(tabela, [sau]).length === 0, m.codigosSemRegra(tabela, [sau]));
  confere('saúde: placas no catálogo', itens.flatMap((i) => i.placas || []).every((c) => placas.placaPorCodigo(c)), itens.flatMap((i) => i.placas || []).filter((c) => !placas.placaPorCodigo(c)));
  confere('saúde: ementas NR-32 no formato 132xxx-x', itens.filter((i) => /^NR-32/.test(i.referencia) && i.ementa).every((i) => /^132\d{3}-\d$/.test(i.ementa)));
  confere('códigos do catálogo de placas únicos (saúde)', new Set(placas.PLACAS.map((p) => p.codigo)).size === placas.PLACAS.length);
  const insp = { situacao: 'EM_CAMPO', areas: m.areasDoModelo(sau).map((a) => ({ ...a, itens: a.itens.map((i) => ({ ...i, situacao: 'NAO_CONFORME' })) })), empregados_padrao: 450, patamar_padrao: 'MINIMO', uf: 'RS', area_construida_m2: 8000 };
  const r = m.resumirInspecao(insp, tabela);
  confere('saúde toda não conforme: nenhum item sem regra (UF RS)', r.itensSemRegra.length === 0, r.itensSemRegra.map((x) => x.item.id));
  confere('resumo da saúde: MTE, CBM e VISA', JSON.stringify(m.orgaosDaInspecao(insp)) === JSON.stringify(['MTE', 'CBM', 'VISA']), m.orgaosDaInspecao(insp));
  const reencape = r.itensNaoConformes.find((x) => x.item.id === 'sau-014');
  confere('reencape de agulha (I4 S, 450 empregados): 4.949 UFIR = R$ 5.266,23', reencape.estimativa.valor === 5266.23, reencape.estimativa.valor);
}

console.log('\n16. Modelo Geral');
{
  const M = padroes.MODELOS_DO_SISTEMA;
  const ger = M.find((x) => x.ramo === 'GERAL');
  const rural = M.find((x) => x.ramo === 'RURAL');
  confere('modelo Geral no sistema', Boolean(ger));
  confere('cliente sem CNAE: sugere o Geral', ramos.modeloSugerido(M, ramos.ramoPelaCnae(''))?.id === ger.id);
  for (const c of ['6201-5/01', '6920-6/01', '7020-4/00', '9602-5/01', '8011-1/01', '8220-2/00', '6422-1/00']) {
    const s = ramos.modeloSugerido(M, ramos.ramoPelaCnae(c));
    confere(`CNAE ${c} sugere o Geral (não o rural)`, s?.id === ger.id && s?.id !== rural.id, s?.nome);
  }
  confere('CNAE rural continua no NR-31', ramos.modeloSugerido(M, ramos.ramoPelaCnae('0115-6/00'))?.id === rural.id);
  const itens = ger.areas.flatMap((a) => a.itens);
  const ids = M.flatMap((x) => x.areas.flatMap((a) => a.itens.map((i) => i.id)));
  confere('ids únicos com o Geral', new Set(ids).size === ids.length);
  confere('Geral: toda regra existe na tabela', m.codigosSemRegra(tabela, [ger]).length === 0, m.codigosSemRegra(tabela, [ger]));
  confere('Geral: placas no catálogo', itens.flatMap((i) => i.placas || []).every((c) => placas.placaPorCodigo(c)));
  const insp = { situacao: 'EM_CAMPO', areas: m.areasDoModelo(ger).map((a) => ({ ...a, itens: a.itens.map((i) => ({ ...i, situacao: 'NAO_CONFORME' })) })), empregados_padrao: 25, patamar_padrao: 'MINIMO', uf: 'SP' };
  confere('Geral todo não conforme: nenhum item sem regra (UF SP)', m.resumirInspecao(insp, tabela).itensSemRegra.length === 0);
  confere('todos os ramos com modelo, exceto Serviços (coberto pelo Geral)', ['RURAL', 'INDUSTRIA', 'COMERCIO', 'COMERCIO_ALIMENTOS', 'ALIMENTACAO', 'CONSTRUCAO', 'MINERACAO', 'SAUDE', 'POSTO_COMBUSTIVEL', 'TRANSPORTE', 'HOTELARIA', 'EDUCACAO', 'GERAL'].every((r) => M.some((x) => x.ramo === r)));
}

console.log('\n17. Posto de combustível');
{
  const M = padroes.MODELOS_DO_SISTEMA;
  const pos = M.find((x) => x.ramo === 'POSTO_COMBUSTIVEL');
  confere('modelo do posto no sistema', Boolean(pos));
  for (const c of ['4731-8/00', '4732-6/00', '47.31-8-00']) {
    confere(`CNAE ${c} → posto de combustível`, ramos.ramoPelaCnae(c) === 'POSTO_COMBUSTIVEL' && ramos.modeloSugerido(M, ramos.ramoPelaCnae(c))?.id === pos.id);
  }
  confere('CNAE 4744-0/99 (material de construção) continua comércio', ramos.ramoPelaCnae('4744-0/99') === 'COMERCIO');
  confere('CNAE 4721-1/02 (padaria) continua varejo de alimentos', ramos.ramoPelaCnae('4721-1/02') === 'COMERCIO_ALIMENTOS');
  const itens = pos.areas.flatMap((a) => a.itens);
  const ids = M.flatMap((x) => x.areas.flatMap((a) => a.itens.map((i) => i.id)));
  confere('ids únicos com o posto', new Set(ids).size === ids.length);
  confere('posto: toda regra existe na tabela', m.codigosSemRegra(tabela, [pos]).length === 0, m.codigosSemRegra(tabela, [pos]));
  confere('posto: placas no catálogo', itens.flatMap((i) => i.placas || []).every((c) => placas.placaPorCodigo(c)), itens.flatMap((i) => i.placas || []).filter((c) => !placas.placaPorCodigo(c)));
  confere('códigos do catálogo de placas únicos (posto)', new Set(placas.PLACAS.map((p) => p.codigo)).size === placas.PLACAS.length);
  confere('posto: ementas NR-20 no formato 220xxx-x', itens.filter((i) => /^NR-20/.test(i.referencia) && i.ementa).every((i) => /^220\d{3}-\d$/.test(i.ementa)));
  const porId = (id) => itens.find((i) => i.id === id);
  confere('hemograma semestral: 220311-1, tipo M grau 3', porId('pos-003').ementa === '220311-1' && porId('pos-003').codigo_regra === 'MTE-NR28-M3');
  confere('aviso do benzeno: 220332-4, grau 1 (baixa), placa AL-23', porId('pos-023').codigo_regra === 'MTE-NR28-S1' && porId('pos-023').gravidade === 'BAIXA' && porId('pos-023').placas.includes('AL-23'));
  confere('flanela proibida: 220323-5 com placa PR-13', porId('pos-022').ementa === '220323-5' && porId('pos-022').placas.includes('PR-13'));
  confere('itens ANP com órgão ANP e ambientais com órgão AMBIENTAL', itens.filter((i) => i.codigo_regra.startsWith('ANP')).every((i) => i.orgao === 'ANP') && itens.filter((i) => i.codigo_regra.startsWith('AMB')).every((i) => i.orgao === 'AMBIENTAL'));
  confere('itens ANP e ambientais sem marca de ementa a conferir', itens.filter((i) => i.orgao !== 'MTE').every((i) => !i.ementa_a_conferir));
  const insp = { situacao: 'EM_CAMPO', areas: m.areasDoModelo(pos).map((a) => ({ ...a, itens: a.itens.map((i) => ({ ...i, situacao: 'NAO_CONFORME' })) })), empregados_padrao: 14, patamar_padrao: 'MINIMO', uf: 'BA', area_construida_m2: 600 };
  const r = m.resumirInspecao(insp, tabela);
  confere('posto todo não conforme: nenhum item sem regra (UF BA)', r.itensSemRegra.length === 0, r.itensSemRegra.map((x) => x.item.id));
  confere('resumo do posto: MTE, CBM, ANP e Ambiental', JSON.stringify(m.orgaosDaInspecao(insp)) === JSON.stringify(['MTE', 'CBM', 'ANP', 'AMBIENTAL']), m.orgaosDaInspecao(insp));
  const descarga = r.itensNaoConformes.find((x) => x.item.id === 'pos-046');
  confere('descarga insegura (ANP art. 3º, VIII), patamar mínimo: R$ 20.000', descarga.estimativa.valor === 20000, descarga.estimativa.valor);
  const semAutorizacao = r.itensNaoConformes.find((x) => x.item.id === 'pos-050');
  confere('sem autorização da ANP, patamar mínimo: R$ 50.000', semAutorizacao.estimativa.valor === 50000, semAutorizacao.estimativa.valor);
  const regraXv = tabela.regras.find((x) => x.codigo === 'ANP-ART3-XV');
  confere('ANP art. 3º, XV: R$ 5.000 a R$ 50.000, desconto de 30%', regraXv.valor_minimo === 5000 && regraXv.valor_maximo === 50000 && regraXv.desconto_percentual === 0.3);
  const regraLic = tabela.regras.find((x) => x.codigo === 'AMB-DEC6514-ART66');
  confere('sem licença ambiental (Dec. 6.514, art. 66): R$ 500 a R$ 10 milhões', regraLic.valor_minimo === 500 && regraLic.valor_maximo === 10000000);
}

console.log('\n18. Transporte e logística, hotelaria e educação');
{
  const M = padroes.MODELOS_DO_SISTEMA;
  const casos = [
    ['TRANSPORTE', ['4930-2/02', '4911-6/00', '5211-7/99', '5250-8/05', '5320-2/02', '4921-3/01']],
    ['HOTELARIA', ['5510-8/01', '5590-6/99']],
    ['EDUCACAO', ['8513-9/00', '8511-2/00', '8531-7/00', '8599-6/04']],
  ];
  const ids = M.flatMap((x) => x.areas.flatMap((a) => a.itens.map((i) => i.id)));
  confere('ids únicos com os três modelos novos', new Set(ids).size === ids.length);
  confere('códigos do catálogo de placas únicos (transporte/escola)', new Set(placas.PLACAS.map((p) => p.codigo)).size === placas.PLACAS.length);
  for (const [ramo, cnaes] of casos) {
    const mod = M.find((x) => x.ramo === ramo);
    confere(`modelo ${ramo} no sistema`, Boolean(mod));
    for (const c of cnaes) confere(`CNAE ${c} → ${ramo}`, ramos.ramoPelaCnae(c) === ramo && ramos.modeloSugerido(M, ramos.ramoPelaCnae(c))?.id === mod.id);
    const itens = mod.areas.flatMap((a) => a.itens);
    confere(`${ramo}: toda regra existe na tabela`, m.codigosSemRegra(tabela, [mod]).length === 0, m.codigosSemRegra(tabela, [mod]));
    confere(`${ramo}: placas no catálogo`, itens.flatMap((i) => i.placas || []).every((c) => placas.placaPorCodigo(c)), itens.flatMap((i) => i.placas || []).filter((c) => !placas.placaPorCodigo(c)));
    confere(`${ramo}: item de fatores psicossociais (NR-1, 1.5.3.1.4 — 101137-5)`, itens.some((i) => i.ementa === '101137-5' && i.codigo_regra === 'MTE-NR28-S3'));
    const insp = { situacao: 'EM_CAMPO', areas: m.areasDoModelo(mod).map((a) => ({ ...a, itens: a.itens.map((i) => ({ ...i, situacao: 'NAO_CONFORME' })) })), empregados_padrao: 40, patamar_padrao: 'MINIMO', uf: 'BA', area_construida_m2: 2000 };
    confere(`${ramo} todo não conforme: nenhum item sem regra (UF BA)`, m.resumirInspecao(insp, tabela).itensSemRegra.length === 0, m.resumirInspecao(insp, tabela).itensSemRegra.map((x) => x.item.id));
  }
  const tra = M.find((x) => x.ramo === 'TRANSPORTE').areas.flatMap((a) => a.itens);
  const porId = (lista, id) => lista.find((i) => i.id === id);
  confere('empilhadeira a combustão em local fechado: 111127-2 (I4 S)', porId(tra, 'tra-022').ementa === '111127-2' && porId(tra, 'tra-022').codigo_regra === 'MTE-NR28-S4');
  confere('buzina e alarme de ré: 111046-2 (I2 S)', porId(tra, 'tra-021').codigo_regra === 'MTE-NR28-S2');
  confere('porta-paletes: 111058-6 com placa ID-07', porId(tra, 'tra-030').ementa === '111058-6' && porId(tra, 'tra-030').placas.includes('ID-07'));
  confere('doca com placa AL-24', porId(tra, 'tra-011').placas.includes('AL-24'));
  const hot = M.find((x) => x.ramo === 'HOTELARIA').areas.flatMap((a) => a.itens);
  confere('hotel reaproveita a cozinha do restaurante (coifa = CBM)', porId(hot, 'hot-r003').orgao === 'CBM');
  confere('hotel: caldeiras da NR-13 presentes', hot.some((i) => /^NR-13/.test(i.referencia)));
  const esc = M.find((x) => x.ramo === 'EDUCACAO').areas.flatMap((a) => a.itens);
  confere('escola: laboratório com placa OB-19', porId(esc, 'esc-020').placas.includes('OB-19'));
  confere('escola: brigada e abandono (CBM)', porId(esc, 'esc-040').orgao === 'CBM');
}

console.log(`\n${total - falhas}/${total} verificações passaram.`);
process.exit(falhas === 0 ? 0 : 1);
