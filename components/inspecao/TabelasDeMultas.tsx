'use client';

import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, BadgeCheck, CopyPlus, Download, FileUp, Plus, Scale, Send, Trash2 } from 'lucide-react';
import type { ModeloDeChecklist, OrgaoFiscalizador, RegraDeMulta, TabelaDeMultas, TipoDeCalculo } from '@/types/inspecao';
import {
  ORGAOS,
  SIGLA_DO_ORGAO,
  codigosSemRegra,
  diferencasEntreVersoes,
  emReais,
  fimDaVigencia,
  problemasDaTabela,
  tabelaVigenteEm,
  tabelasPublicadas,
} from '@/lib/inspecao/multas';
import { aplicarLinhas, exportarTabela, lerPlanilha } from '@/lib/inspecao/planilhaDeTabela';
import { dataDeHoje, novoId } from '@/lib/datas';
import {
  CampoTexto,
  CLASSE_BOTAO_PRIMARIO,
  CLASSE_BOTAO_SECUNDARIO,
  CLASSE_CAMPO,
  CLASSE_CARTAO,
  CLASSE_ROTULO,
  Modal,
  lerNumero,
} from '@/components/inspecao/comum';

const ROTULO_DO_TIPO: Record<TipoDeCalculo, string> = {
  POR_EMPREGADO: 'Por empregado',
  FAIXA: 'Faixa (mín.–máx.)',
  FIXO: 'Valor fixo',
};

function dataBR(iso?: string | null) {
  return iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—';
}

function valorDaRegra(r: RegraDeMulta) {
  if (r.tipo === 'FAIXA') {
    return r.valor_minimo === r.valor_maximo ? emReais(r.valor_minimo) : `${emReais(r.valor_minimo)} a ${emReais(r.valor_maximo)}`;
  }
  return r.tipo === 'POR_EMPREGADO' ? `${emReais(r.valor_unitario)} / empregado` : emReais(r.valor_unitario);
}

export function TabelasDeMultas({
  tabelas,
  setTabelas,
  modelos,
  organizationId,
  autor,
  podeEditar,
}: {
  tabelas: TabelaDeMultas[];
  setTabelas: React.Dispatch<React.SetStateAction<TabelaDeMultas[]>>;
  modelos: ModeloDeChecklist[];
  organizationId: string;
  autor: string;
  podeEditar: boolean;
}) {
  const hoje = dataDeHoje();
  const vigente = tabelaVigenteEm(tabelas, hoje);
  const [selecionadaId, setSelecionadaId] = useState<string>(vigente?.id || tabelas[0]?.id || '');
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [regraEditada, setRegraEditada] = useState<RegraDeMulta | null>(null);
  const [regraNova, setRegraNova] = useState(false);
  const entradaDePlanilha = useRef<HTMLInputElement | null>(null);

  const ordenadas = useMemo(() => {
    const rascunhos = tabelas.filter((t) => t.situacao === 'RASCUNHO').sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    return [...rascunhos, ...tabelasPublicadas(tabelas)];
  }, [tabelas]);

  const selecionada = tabelas.find((t) => t.id === selecionadaId) || ordenadas[0];
  const rascunho = selecionada?.situacao === 'RASCUNHO';
  const editavel = rascunho && podeEditar;
  const agora = () => new Date().toISOString();

  const alterar = (mudar: (t: TabelaDeMultas) => TabelaDeMultas) => {
    if (!selecionada || !editavel) return;
    setTabelas((lista) => lista.map((t) => (t.id === selecionada.id ? { ...mudar(t), updated_at: agora() } : t)));
  };

  const situacaoDe = (t: TabelaDeMultas): { rotulo: string; classe: string } => {
    if (t.situacao === 'RASCUNHO') return { rotulo: 'Rascunho', classe: 'bg-amber-50 text-amber-700 border-amber-200' };
    if (vigente?.id === t.id) return { rotulo: 'Vigente hoje', classe: 'bg-marca-suave text-marca-escura border-marca-borda' };
    if (t.vigencia_inicio > hoje) return { rotulo: 'Futura', classe: 'bg-blue-50 text-blue-700 border-blue-200' };
    return { rotulo: 'Anterior', classe: 'bg-slate-100 text-slate-600 border-slate-200' };
  };

  const criarVersao = (base: TabelaDeMultas) => {
    const nova: TabelaDeMultas = {
      ...JSON.parse(JSON.stringify(base)),
      id: novoId('tabela-multas'),
      organization_id: organizationId,
      versao: `${base.versao}-rev`,
      vigencia_inicio: hoje,
      situacao: 'RASCUNHO',
      origem: 'USUARIO',
      derivada_de: base.id,
      notas_da_versao: '',
      publicada_em: undefined,
      publicada_por: undefined,
      created_at: agora(),
      updated_at: agora(),
    };
    setTabelas((lista) => [nova, ...lista]);
    setSelecionadaId(nova.id);
    setMensagem('Rascunho criado. Altere os valores, informe o ato normativo e a data de início da vigência, e publique.');
  };

  const problemas = selecionada ? problemasDaTabela(selecionada) : [];
  const semRegra = selecionada ? codigosSemRegra(selecionada, modelos) : [];
  const comparadaCom = selecionada?.derivada_de ? tabelas.find((t) => t.id === selecionada.derivada_de) || vigente : vigente;
  const diferencas = selecionada && rascunho ? diferencasEntreVersoes(comparadaCom || null, selecionada) : [];

  const publicar = () => {
    if (!selecionada || problemas.length > 0) return;
    const conflito = tabelasPublicadas(tabelas).find((t) => t.vigencia_inicio === selecionada.vigencia_inicio);
    const texto =
      `Publicar a versão ${selecionada.versao}, válida a partir de ${dataBR(selecionada.vigencia_inicio)}?\n\n` +
      'Depois de publicada, a tabela não pode mais ser editada. Inspeções em campo com data a partir desse dia passam a usá-la; ' +
      'inspeções já concluídas continuam com a tabela que fixaram.' +
      (conflito ? `\n\nAtenção: a versão ${conflito.versao} começa no mesmo dia. A mais recente publicada prevalece.` : '');
    if (!confirm(texto)) return;
    setTabelas((lista) =>
      lista.map((t) =>
        t.id === selecionada.id ? { ...t, situacao: 'PUBLICADA', publicada_em: agora(), publicada_por: autor, updated_at: agora() } : t
      )
    );
    setMensagem(`Versão ${selecionada.versao} publicada.`);
  };

  const excluirRascunho = () => {
    if (!selecionada || !rascunho) return;
    if (!confirm('Excluir este rascunho?')) return;
    setTabelas((lista) => lista.filter((t) => t.id !== selecionada.id));
    setSelecionadaId(vigente?.id || '');
  };

  const importar = async (arquivo: File | undefined) => {
    if (!arquivo || !selecionada || !editavel) return;
    try {
      const linhas = await lerPlanilha(arquivo);
      const r = aplicarLinhas(selecionada.regras, linhas);
      alterar((t) => ({ ...t, regras: r.regras }));
      setMensagem(
        `Planilha importada: ${r.atualizadas.length} regra(s) atualizada(s), ${r.novas.length} nova(s).` +
          (r.ignoradas.length ? ` Ignoradas: ${r.ignoradas.join('; ')}.` : '')
      );
    } catch (e: any) {
      setMensagem(`Não foi possível ler a planilha: ${e?.message || 'formato inválido'}.`);
    } finally {
      if (entradaDePlanilha.current) entradaDePlanilha.current.value = '';
    }
  };

  const salvarRegra = (regra: RegraDeMulta, original?: string) => {
    alterar((t) => {
      const existe = t.regras.some((r) => r.codigo === (original ?? regra.codigo));
      return {
        ...t,
        regras: existe ? t.regras.map((r) => (r.codigo === (original ?? regra.codigo) ? regra : r)) : [...t.regras, regra],
      };
    });
    setRegraEditada(null);
    setRegraNova(false);
  };

  return (
    <div className="space-y-4">
      <div className={`${CLASSE_CARTAO} p-5`}>
        <h3 className="text-base font-bold text-tinta flex items-center gap-2">
          <Scale className="w-5 h-5 text-teal-700" /> Tabelas de multas
        </h3>
        <p className="text-xs text-tinta-2 mt-1 max-w-[52rem]">
          Os itens do checklist apontam para regras pelo código; o valor vem daqui. Quando uma portaria, lei ou decreto mudar os valores, crie uma
          nova versão a partir da vigente, ajuste os valores (na tela ou por planilha), informe o ato normativo e a data em que passa a valer, e
          publique. Cada inspeção usa a tabela vigente na sua data e, ao ser concluída, guarda uma cópia dela — relatórios antigos não mudam.
        </p>
      </div>

      {mensagem && (
        <div className="text-xs text-tinta bg-marca-suave border border-marca-borda rounded-lg px-3 py-2 flex items-start justify-between gap-2">
          <span>{mensagem}</span>
          <button type="button" className="font-bold" onClick={() => setMensagem(null)}>
            OK
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[18rem_1fr] gap-4">
        <div className={`${CLASSE_CARTAO} p-3 space-y-2 h-fit`}>
          {ordenadas.map((t) => {
            const s = situacaoDe(t);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelecionadaId(t.id)}
                className={`w-full text-left rounded-xl border px-3 py-2 ${t.id === selecionada?.id ? 'border-petroleo bg-superficie-2' : 'border-borda'}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-tinta">Versão {t.versao}</span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${s.classe}`}>{s.rotulo}</span>
                </span>
                <span className="block text-[11px] text-tinta-2">
                  desde {dataBR(t.vigencia_inicio)}
                  {t.situacao === 'PUBLICADA' && fimDaVigencia(tabelas, t) ? ` até ${dataBR(fimDaVigencia(tabelas, t))}` : ''}
                </span>
              </button>
            );
          })}
        </div>

        {selecionada && (
          <div className="space-y-4 min-w-0">
            <div className={`${CLASSE_CARTAO} p-4 space-y-3`}>
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <p className="text-sm font-bold text-tinta">{selecionada.nome}</p>
                  <p className="text-xs text-tinta-2">
                    Versão {selecionada.versao} · {selecionada.regras.length} regras ·{' '}
                    {selecionada.situacao === 'PUBLICADA'
                      ? `publicada em ${dataBR(selecionada.publicada_em)}${selecionada.publicada_por ? ` por ${selecionada.publicada_por}` : ''}`
                      : 'rascunho, ainda não usado em cálculo'}
                  </p>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {selecionada.situacao === 'PUBLICADA' && podeEditar && (
                    <button type="button" onClick={() => criarVersao(selecionada)} className={CLASSE_BOTAO_PRIMARIO}>
                      <CopyPlus className="w-4 h-4" /> Nova versão a partir desta
                    </button>
                  )}
                  <button type="button" onClick={() => exportarTabela(selecionada)} className={CLASSE_BOTAO_SECUNDARIO}>
                    <Download className="w-4 h-4" /> Planilha
                  </button>
                  {editavel && (
                    <>
                      <input
                        ref={entradaDePlanilha}
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        className="hidden"
                        onChange={(e) => importar(e.target.files?.[0])}
                      />
                      <button type="button" onClick={() => entradaDePlanilha.current?.click()} className={CLASSE_BOTAO_SECUNDARIO}>
                        <FileUp className="w-4 h-4" /> Importar planilha
                      </button>
                    </>
                  )}
                </div>
              </div>

              {editavel ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <CampoTexto rotulo="Nome" valor={selecionada.nome} aoSalvar={(v) => alterar((t) => ({ ...t, nome: v }))} />
                  <CampoTexto rotulo="Rótulo da versão" valor={selecionada.versao} aoSalvar={(v) => alterar((t) => ({ ...t, versao: v.trim() }))} />
                  <label className="block">
                    <span className={CLASSE_ROTULO}>Vale a partir de</span>
                    <input
                      type="date"
                      value={selecionada.vigencia_inicio}
                      onChange={(e) => alterar((t) => ({ ...t, vigencia_inicio: e.target.value }))}
                      className={CLASSE_CAMPO}
                    />
                  </label>
                  <CampoTexto rotulo="Link da fonte oficial (opcional)" valor={selecionada.fonte_url} aoSalvar={(v) => alterar((t) => ({ ...t, fonte_url: v.trim() || undefined }))} />
                  <div className="sm:col-span-2">
                    <CampoTexto
                      multilinha
                      linhas={2}
                      rotulo="Ato normativo que fixa os valores"
                      valor={selecionada.ato_normativo}
                      placeholder="Ex.: Portaria MTE nº 1.234/2027, Anexo I"
                      aoSalvar={(v) => alterar((t) => ({ ...t, ato_normativo: v }))}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <CampoTexto
                      multilinha
                      linhas={2}
                      rotulo="Notas da versão (o que mudou)"
                      valor={selecionada.notas_da_versao}
                      aoSalvar={(v) => alterar((t) => ({ ...t, notas_da_versao: v }))}
                    />
                  </div>
                </div>
              ) : (
                <div className="text-xs text-tinta-2 space-y-1">
                  <p>
                    <span className="font-semibold text-tinta">Ato normativo:</span> {selecionada.ato_normativo}
                  </p>
                  {selecionada.notas_da_versao && (
                    <p>
                      <span className="font-semibold text-tinta">Notas:</span> {selecionada.notas_da_versao}
                    </p>
                  )}
                  {selecionada.fonte_url && (
                    <p>
                      <a href={selecionada.fonte_url} target="_blank" rel="noreferrer" className="underline">
                        Fonte oficial
                      </a>
                    </p>
                  )}
                </div>
              )}
            </div>

            {rascunho && (
              <div className={`${CLASSE_CARTAO} p-4 space-y-3`}>
                {diferencas.length > 0 && (
                  <div className="text-xs space-y-1">
                    <p className="font-bold text-tinta">Mudanças em relação à versão {comparadaCom?.versao}:</p>
                    <ul className="list-disc pl-4 text-tinta-2">
                      {diferencas.map((d, i) => (
                        <li key={`${d.codigo}-${i}`}>
                          <span className="font-semibold text-tinta">{d.codigo}</span>: {d.mudanca}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {problemas.length > 0 && (
                  <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    <p className="font-bold">Antes de publicar:</p>
                    <ul className="list-disc pl-4">
                      {problemas.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {podeEditar && (
                  <div className="flex gap-2 flex-wrap">
                    <button type="button" onClick={publicar} disabled={problemas.length > 0} className={CLASSE_BOTAO_PRIMARIO}>
                      <Send className="w-4 h-4" /> Publicar versão
                    </button>
                    <button type="button" onClick={excluirRascunho} className={CLASSE_BOTAO_SECUNDARIO}>
                      <Trash2 className="w-4 h-4" /> Excluir rascunho
                    </button>
                  </div>
                )}
              </div>
            )}

            {semRegra.length > 0 && (
              <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Códigos usados nos modelos de checklist que não existem nesta tabela: {semRegra.join(', ')}. Esses itens ficam sem estimativa.
                </span>
              </div>
            )}

            <div className={`${CLASSE_CARTAO} overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-superficie-2 text-tinta-2">
                    <tr>
                      <th className="text-left px-3 py-2 font-semibold">Órgão</th>
                      <th className="text-left px-3 py-2 font-semibold">Regra</th>
                      <th className="text-left px-3 py-2 font-semibold">Valor</th>
                      <th className="text-left px-3 py-2 font-semibold">Reincid.</th>
                      <th className="text-left px-3 py-2 font-semibold">Redução</th>
                      {editavel && <th className="px-3 py-2" />}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borda">
                    {selecionada.regras.map((r) => (
                      <tr key={r.codigo} className="align-top">
                        <td className="px-3 py-2 font-bold text-tinta whitespace-nowrap">{SIGLA_DO_ORGAO[r.orgao]}</td>
                        <td className="px-3 py-2 min-w-[16rem]">
                          <span className="block font-semibold text-tinta">{r.descricao}</span>
                          <span className="block text-tinta-2">
                            {r.codigo} · {r.base_legal}
                          </span>
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-tinta">
                          {valorDaRegra(r)}
                          <span className="block text-tinta-2">{ROTULO_DO_TIPO[r.tipo]}</span>
                        </td>
                        <td className="px-3 py-2 text-tinta">×{r.fator_reincidencia || 1}</td>
                        <td className="px-3 py-2 text-tinta">{r.desconto_percentual ? `${Math.round(r.desconto_percentual * 100)}%` : '—'}</td>
                        {editavel && (
                          <td className="px-3 py-2 whitespace-nowrap">
                            <button type="button" className="text-teal-700 font-bold mr-3" onClick={() => setRegraEditada(r)}>
                              Editar
                            </button>
                            <button
                              type="button"
                              className="text-red-700 font-bold"
                              onClick={() => confirm(`Remover a regra ${r.codigo}?`) && alterar((t) => ({ ...t, regras: t.regras.filter((x) => x.codigo !== r.codigo) }))}
                            >
                              Remover
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {editavel && (
                <div className="p-3 border-t border-borda">
                  <button type="button" onClick={() => setRegraNova(true)} className={CLASSE_BOTAO_SECUNDARIO}>
                    <Plus className="w-4 h-4" /> Nova regra
                  </button>
                </div>
              )}
            </div>

            {selecionada.situacao === 'PUBLICADA' && (
              <p className="text-[11px] text-tinta-2 flex items-center gap-1.5">
                <BadgeCheck className="w-3.5 h-3.5" /> Versão publicada: não pode ser editada. Para mudar valores, crie uma nova versão.
              </p>
            )}
          </div>
        )}
      </div>

      {(regraEditada || regraNova) && (
        <EditorDeRegra
          regra={regraEditada}
          codigosExistentes={(selecionada?.regras || []).map((r) => r.codigo)}
          aoFechar={() => {
            setRegraEditada(null);
            setRegraNova(false);
          }}
          aoSalvar={salvarRegra}
        />
      )}
    </div>
  );
}

function EditorDeRegra({
  regra,
  codigosExistentes,
  aoFechar,
  aoSalvar,
}: {
  regra: RegraDeMulta | null;
  codigosExistentes: string[];
  aoFechar: () => void;
  aoSalvar: (r: RegraDeMulta, codigoOriginal?: string) => void;
}) {
  const [f, setF] = useState<RegraDeMulta>(
    regra || {
      codigo: '',
      orgao: 'MTE',
      descricao: '',
      base_legal: '',
      tipo: 'FAIXA',
      fator_reincidencia: 1,
    }
  );
  const num = (v: number | undefined) => (v === undefined ? '' : String(v).replace('.', ','));
  const codigoRepetido = !regra && codigosExistentes.includes(f.codigo.trim());

  return (
    <Modal titulo={regra ? `Editar regra ${regra.codigo}` : 'Nova regra'} aoFechar={aoFechar}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block">
          <span className={CLASSE_ROTULO}>Código (liga a regra aos itens)</span>
          <input
            value={f.codigo}
            disabled={Boolean(regra)}
            onChange={(e) => setF({ ...f, codigo: e.target.value.toUpperCase().replace(/\s+/g, '-') })}
            className={CLASSE_CAMPO}
            placeholder="Ex.: CBMBA-ART12-II"
          />
          {codigoRepetido && <span className="text-[11px] text-red-700">Código já existe nesta tabela.</span>}
        </label>
        <label className="block">
          <span className={CLASSE_ROTULO}>Órgão</span>
          <select value={f.orgao} onChange={(e) => setF({ ...f, orgao: e.target.value as OrgaoFiscalizador })} className={CLASSE_CAMPO}>
            {ORGAOS.map((o) => (
              <option key={o} value={o}>
                {SIGLA_DO_ORGAO[o]}
              </option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className={CLASSE_ROTULO}>Descrição</span>
          <input value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} className={CLASSE_CAMPO} />
        </label>
        <label className="block sm:col-span-2">
          <span className={CLASSE_ROTULO}>Base legal</span>
          <input value={f.base_legal} onChange={(e) => setF({ ...f, base_legal: e.target.value })} className={CLASSE_CAMPO} />
        </label>
        <label className="block">
          <span className={CLASSE_ROTULO}>Cálculo</span>
          <select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value as TipoDeCalculo })} className={CLASSE_CAMPO}>
            {(Object.keys(ROTULO_DO_TIPO) as TipoDeCalculo[]).map((t) => (
              <option key={t} value={t}>
                {ROTULO_DO_TIPO[t]}
              </option>
            ))}
          </select>
        </label>
        {f.tipo === 'FAIXA' ? (
          <>
            <label className="block">
              <span className={CLASSE_ROTULO}>Mínimo (R$)</span>
              <input defaultValue={num(f.valor_minimo)} onBlur={(e) => setF({ ...f, valor_minimo: lerNumero(e.target.value) })} className={CLASSE_CAMPO} />
            </label>
            <label className="block">
              <span className={CLASSE_ROTULO}>Máximo (R$)</span>
              <input defaultValue={num(f.valor_maximo)} onBlur={(e) => setF({ ...f, valor_maximo: lerNumero(e.target.value) })} className={CLASSE_CAMPO} />
            </label>
          </>
        ) : (
          <label className="block">
            <span className={CLASSE_ROTULO}>{f.tipo === 'POR_EMPREGADO' ? 'Valor por empregado (R$)' : 'Valor (R$)'}</span>
            <input defaultValue={num(f.valor_unitario)} onBlur={(e) => setF({ ...f, valor_unitario: lerNumero(e.target.value) })} className={CLASSE_CAMPO} />
          </label>
        )}
        <label className="block">
          <span className={CLASSE_ROTULO}>Teto por auto (R$, opcional)</span>
          <input defaultValue={num(f.teto)} onBlur={(e) => setF({ ...f, teto: lerNumero(e.target.value) })} className={CLASSE_CAMPO} />
        </label>
        <label className="block">
          <span className={CLASSE_ROTULO}>Fator na reincidência</span>
          <input
            defaultValue={num(f.fator_reincidencia)}
            onBlur={(e) => setF({ ...f, fator_reincidencia: lerNumero(e.target.value) ?? 1 })}
            className={CLASSE_CAMPO}
          />
        </label>
        <label className="block">
          <span className={CLASSE_ROTULO}>Redução por pagamento antecipado (%)</span>
          <input
            defaultValue={f.desconto_percentual ? String(Math.round(f.desconto_percentual * 100)) : ''}
            onBlur={(e) => {
              const n = lerNumero(e.target.value);
              setF({ ...f, desconto_percentual: n === undefined ? undefined : n / 100 });
            }}
            className={CLASSE_CAMPO}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className={CLASSE_ROTULO}>Condição da redução</span>
          <input value={f.desconto_condicao || ''} onChange={(e) => setF({ ...f, desconto_condicao: e.target.value || undefined })} className={CLASSE_CAMPO} />
        </label>
        <label className="block sm:col-span-2">
          <span className={CLASSE_ROTULO}>Outras sanções (interdição, suspensão, crime)</span>
          <textarea value={f.outras_sancoes || ''} rows={2} onChange={(e) => setF({ ...f, outras_sancoes: e.target.value || undefined })} className={CLASSE_CAMPO} />
        </label>
        <label className="block sm:col-span-2">
          <span className={CLASSE_ROTULO}>Observação</span>
          <textarea value={f.observacao || ''} rows={2} onChange={(e) => setF({ ...f, observacao: e.target.value || undefined })} className={CLASSE_CAMPO} />
        </label>
      </div>
      <button
        type="button"
        disabled={!f.codigo.trim() || codigoRepetido}
        className={`${CLASSE_BOTAO_PRIMARIO} w-full`}
        onClick={() => aoSalvar({ ...f, codigo: f.codigo.trim() }, regra?.codigo)}
      >
        Salvar regra
      </button>
    </Modal>
  );
}
