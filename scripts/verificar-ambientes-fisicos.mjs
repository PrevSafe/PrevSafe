/**
 * Verificacao dos Tipos de Ambiente Fisico (lib/ambientesFisicos.ts).
 *
 *   node scripts/verificar-ambientes-fisicos.mjs
 *
 * Confere as tres camadas (sistema, padrao da empresa principal, empresa
 * cliente), o isolamento entre clientes e quem grava.
 * Saida: 0 tudo passou, 1 houve falha.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const ts = require('typescript');

function carregar(rel) {
  const js = ts.transpileModule(fs.readFileSync(path.join(RAIZ, rel), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const modulo = { exports: {} };
  new Function('module', 'exports', 'require', js)(modulo, modulo.exports, require);
  return modulo.exports;
}

const L = carregar('lib/ambientesFisicos.ts');
const A = carregar('lib/acessoPorPapel.ts');
let casos = 0;
let falhas = 0;
const check = (ok, texto) => {
  casos++;
  if (!ok) falhas++;
  console.log(`${ok ? 'ok   ' : 'FALHA'} ${texto}`);
};
const reg = (client_id, code, name, status = 'ACTIVE') => ({ id: `${client_id}-${code}`, client_id, code, name, status });
const achar = (regs, escopo, code) => L.listarAmbientes(regs, escopo).find((t) => t.code === code);

check(L.listarAmbientes([], 'a').length === 8, 'sem cadastro nenhum, os 8 tipos de sempre continuam');
check(L.nomeDoAmbiente([], 'a', 'ADMINISTRATIVO') === 'Administrativo (escritório)', 'setor antigo mostra o nome');
check(L.nomeDoAmbiente([], 'a', 'DESCONHECIDO') === 'DESCONHECIDO' && L.nomeDoAmbiente([], 'a', undefined) === '', 'código desconhecido não some');

const regs = [reg(null, 'CAMARA_FRIA', 'Câmara fria'), reg('a', 'ESTUFA', 'Estufa'), reg('a', 'LABORATORIO', 'Lab. de solos'), reg('b', 'CAMARA_FRIA', 'Câmara fria', 'INACTIVE')];
check(achar(regs, 'a', 'CAMARA_FRIA')?.origem === 'PADRAO' && achar(regs, 'c', 'CAMARA_FRIA')?.ativo, 'tipo do padrão aparece nos clientes');
check(!achar(regs, 'b', 'ESTUFA') && !achar(regs, null, 'ESTUFA'), 'tipo de um cliente não aparece em outro nem no padrão');
check(achar(regs, 'a', 'LABORATORIO').name === 'Lab. de solos' && achar(regs, 'b', 'LABORATORIO').name === 'Laboratório', 'renomear em um cliente não muda o outro');
check(!achar(regs, 'b', 'CAMARA_FRIA').ativo && achar(regs, 'a', 'CAMARA_FRIA').ativo, 'inativar em um cliente não muda o outro');

check(!L.opcoesDeAmbiente(regs, 'b').some((o) => o.code === 'CAMARA_FRIA'), 'inativo sai das novas escolhas');
check(L.opcoesDeAmbiente(regs, 'b', 'CAMARA_FRIA').some((o) => o.rotulo === 'Câmara fria (inativo)'), 'inativo em uso continua no setor');
check(L.ambienteInicial([reg('a', 'OPERACIONAL_FECHADO', 'x', 'INACTIVE')], 'a') === 'OPERACIONAL_ABERTO', 'setor novo não nasce com tipo inativo');

check(L.gerarCodigo(regs, 'Estufa') === 'ESTUFA_2', 'código único entre todas as empresas');
check(L.nomeRepetido(L.listarAmbientes(regs, 'a'), ' camara  FRIA'), 'nome repetido é reconhecido sem acento nem caixa');

const setores = [{ client_id: 'a', environment_type: 'ESTUFA' }];
check(!L.podeExcluir(achar(regs, 'a', 'ESTUFA'), 'a', regs, setores), 'tipo em uso não pode ser excluído');
check(L.podeExcluir(achar(regs, 'a', 'ESTUFA'), 'a', regs, []), 'tipo próprio sem uso pode ser excluído');
check(!L.podeExcluir(achar(regs, 'a', 'LABORATORIO'), 'a', regs, []) && L.podeRestaurar(achar(regs, 'a', 'LABORATORIO'), 'a'), 'tipo herdado volta ao padrão, não é excluído');
check(!L.podeExcluir(achar(regs, null, 'CAMARA_FRIA'), null, regs, []), 'padrão personalizado por um cliente não pode ser excluído');

for (const papel of ['GESTOR', 'TÉCNICO', 'SAUDE', 'CLIENTE_ADMIN']) {
  check(A.modoDeGravacao({ papel, clienteId: 'a' }, L.COLECAO_DE_AMBIENTES) === 'NADA', `${papel} não grava`);
}
check(A.modoDeGravacao({ papel: 'ADMIN', clienteId: null }, L.COLECAO_DE_AMBIENTES) === 'TUDO', 'ADMIN grava');

console.log(`\n${casos - falhas}/${casos} casos passaram.`);
process.exit(falhas ? 1 : 0);
