'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, CopyPlus, ListChecks, Plus, Signpost, Trash2 } from 'lucide-react';
import type { AreaDoModelo, GravidadeDoItem, ItemDoModelo, ModeloDeChecklist, RamoDeAtividade, TabelaDeMultas } from '@/types/inspecao';
import { SIGLA_DO_ORGAO, codigosSemRegra } from '@/lib/inspecao/multas';
import { novoId } from '@/lib/datas';
import { imagemDaPlaca, placaPorCodigo } from '@/lib/inspecao/placas';
import { ROTULO_DO_RAMO } from '@/lib/inspecao/ramos';
import { EscolherPlacasModal } from '@/components/inspecao/EscolherPlacas';
import { CampoTexto, CLASSE_BOTAO_PRIMARIO, CLASSE_BOTAO_SECUNDARIO, CLASSE_CAMPO, CLASSE_CARTAO, CLASSE_ROTULO, Modal } from '@/components/inspecao/comum';

const GRAVIDADES: GravidadeDoItem[] = ['BAIXA', 'MEDIA', 'ALTA', 'CRITICA'];

export function ModelosDeChecklist({
  modelos,
  setModelos,
  tabelaVigente,
  organizationId,
  podeEditar,
}: {
  modelos: ModeloDeChecklist[];
  setModelos: React.Dispatch<React.SetStateAction<ModeloDeChecklist[]>>;
  tabelaVigente: TabelaDeMultas | null;
  organizationId: string;
  podeEditar: boolean;
}) {
  const [selecionadoId, setSelecionadoId] = useState(modelos[0]?.id || '');
  const [areaAberta, setAreaAberta] = useState<string | null>(null);
  const [itemEditado, setItemEditado] = useState<{ areaId: string; item: ItemDoModelo | null } | null>(null);
  const modelo = modelos.find((m) => m.id === selecionadoId) || modelos[0];
  const editavel = podeEditar && modelo?.origem === 'USUARIO';
  const agora = () => new Date().toISOString();

  const alterar = (mudar: (m: ModeloDeChecklist) => ModeloDeChecklist) => {
    if (!modelo) return;
    setModelos((lista) => lista.map((m) => (m.id === modelo.id ? { ...mudar(m), updated_at: agora() } : m)));
  };
  const alterarArea = (areaId: string, mudar: (a: AreaDoModelo) => AreaDoModelo) =>
    alterar((m) => ({ ...m, areas: m.areas.map((a) => (a.id === areaId ? mudar(a) : a)) }));

  const duplicar = () => {
    if (!modelo) return;
    const copia: ModeloDeChecklist = {
      ...JSON.parse(JSON.stringify(modelo)),
      id: novoId('modelo'),
      organization_id: organizationId,
      nome: `${modelo.nome} (cópia)`,
      versao: '1',
      origem: 'USUARIO',
      ativo: true,
      created_at: agora(),
      updated_at: agora(),
    };
    setModelos((lista) => [...lista, copia]);
    setSelecionadoId(copia.id);
  };

  const semRegra = modelo && tabelaVigente ? codigosSemRegra(tabelaVigente, [{ ...modelo, ativo: true }]) : [];

  return (
    <div className="space-y-4">
      <div className={`${CLASSE_CARTAO} p-5`}>
        <h3 className="text-base font-bold text-tinta flex items-center gap-2">
          <ListChecks className="w-5 h-5 text-teal-700" /> Modelos de checklist
        </h3>
        <p className="text-xs text-tinta-2 mt-1 max-w-[52rem]">
          Cada inspeção copia o modelo no momento em que é aberta: mudar o modelo depois não altera inspeções em andamento. O modelo do sistema
          não é editável — duplique-o para adaptar à realidade do cliente.
        </p>
      </div>

      <div className="flex gap-2 flex-wrap">
        {modelos.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setSelecionadoId(m.id)}
            className={`rounded-xl border px-3 py-2 text-left ${m.id === modelo?.id ? 'border-petroleo bg-superficie-2' : 'border-borda bg-superficie'}`}
          >
            <span className="block text-sm font-bold text-tinta">{m.nome}</span>
            <span className="block text-[11px] text-tinta-2">
              {m.origem === 'PADRAO_DO_SISTEMA' ? 'Do sistema' : 'Personalizado'}
              {m.ramo ? ` · ${ROTULO_DO_RAMO[m.ramo].split(' (')[0]}` : ''} · {m.areas.reduce((n, a) => n + a.itens.length, 0)} itens
              {!m.ativo && ' · inativo'}
            </span>
          </button>
        ))}
      </div>

      {modelo && (
        <div className={`${CLASSE_CARTAO} p-4 space-y-3`}>
          <div className="flex items-start justify-between gap-3 flex-wrap">
            {editavel ? (
              <div className="flex-1 min-w-[16rem] grid grid-cols-1 sm:grid-cols-2 gap-3">
                <CampoTexto rotulo="Nome do modelo" valor={modelo.nome} aoSalvar={(v) => alterar((m) => ({ ...m, nome: v || m.nome }))} />
                <label className="block">
                  <span className={CLASSE_ROTULO}>Ramo (sugere o modelo pela CNAE do cliente)</span>
                  <select
                    value={modelo.ramo || ''}
                    onChange={(e) => alterar((m) => ({ ...m, ramo: (e.target.value || undefined) as RamoDeAtividade | undefined }))}
                    className={CLASSE_CAMPO}
                  >
                    <option value="">— Sem ramo —</option>
                    {(Object.keys(ROTULO_DO_RAMO) as RamoDeAtividade[]).map((r) => (
                      <option key={r} value={r}>
                        {ROTULO_DO_RAMO[r]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            ) : (
              <div>
                <p className="text-sm font-bold text-tinta">{modelo.nome}</p>
                {modelo.descricao && <p className="text-xs text-tinta-2">{modelo.descricao}</p>}
              </div>
            )}
            <div className="flex gap-2 flex-wrap items-center">
              {podeEditar && (
                <label className="flex items-center gap-2 text-xs font-semibold text-tinta-2">
                  <input type="checkbox" checked={modelo.ativo} onChange={(e) => alterar((m) => ({ ...m, ativo: e.target.checked }))} />
                  Disponível para novas inspeções
                </label>
              )}
              {podeEditar && (
                <button type="button" onClick={duplicar} className={CLASSE_BOTAO_SECUNDARIO}>
                  <CopyPlus className="w-4 h-4" /> Duplicar
                </button>
              )}
              {editavel && (
                <button
                  type="button"
                  className={CLASSE_BOTAO_SECUNDARIO}
                  onClick={() => {
                    if (!confirm('Excluir este modelo? Inspeções já abertas com ele não são afetadas.')) return;
                    setModelos((lista) => lista.filter((m) => m.id !== modelo.id));
                    setSelecionadoId(modelos[0]?.id || '');
                  }}
                >
                  <Trash2 className="w-4 h-4" /> Excluir
                </button>
              )}
            </div>
          </div>

          {semRegra.length > 0 && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Códigos de regra sem correspondência na tabela vigente: {semRegra.join(', ')}.
            </p>
          )}

          <div className="divide-y divide-borda border border-borda rounded-xl">
            {modelo.areas.map((area) => {
              const aberta = areaAberta === area.id;
              return (
                <div key={area.id}>
                  <button type="button" onClick={() => setAreaAberta(aberta ? null : area.id)} className="w-full flex items-center justify-between px-3 py-2 text-left">
                    <span className="text-sm font-semibold text-tinta">
                      {area.nome} <span className="text-[11px] text-tinta-2 font-normal">· {area.itens.length} itens</span>
                    </span>
                    {aberta ? <ChevronUp className="w-4 h-4 text-tinta-2" /> : <ChevronDown className="w-4 h-4 text-tinta-2" />}
                  </button>
                  {aberta && (
                    <div className="px-3 pb-3 space-y-2">
                      {editavel && (
                        <div className="flex gap-2 items-end">
                          <div className="flex-1">
                            <CampoTexto rotulo="Nome da área" valor={area.nome} aoSalvar={(v) => alterarArea(area.id, (a) => ({ ...a, nome: v || a.nome }))} />
                          </div>
                          <button
                            type="button"
                            className={CLASSE_BOTAO_SECUNDARIO}
                            onClick={() => confirm(`Remover a área ${area.nome} e seus itens?`) && alterar((m) => ({ ...m, areas: m.areas.filter((a) => a.id !== area.id) }))}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                      <ul className="space-y-1">
                        {area.itens.map((it) => (
                          <li key={it.id} className="text-xs flex items-start justify-between gap-2 bg-superficie-2 rounded-lg px-2 py-1.5">
                            <span className="min-w-0">
                              <span className="block text-tinta font-semibold">{it.requisito}</span>
                              <span className="block text-tinta-2">
                                {SIGLA_DO_ORGAO[it.orgao]} · {it.referencia} · {it.codigo_regra}
                                {it.ementa ? ` · ementa ${it.ementa}${it.ementa_a_conferir ? ' (a conferir)' : ''}` : it.ementa_a_conferir ? ' · ementa a conferir' : ''}
                              </span>
                            </span>
                            {editavel && (
                              <span className="flex gap-2 shrink-0">
                                <button type="button" className="text-teal-700 font-bold" onClick={() => setItemEditado({ areaId: area.id, item: it })}>
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  className="text-red-700 font-bold"
                                  onClick={() => alterarArea(area.id, (a) => ({ ...a, itens: a.itens.filter((x) => x.id !== it.id) }))}
                                >
                                  Remover
                                </button>
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                      {editavel && (
                        <button type="button" className={CLASSE_BOTAO_SECUNDARIO} onClick={() => setItemEditado({ areaId: area.id, item: null })}>
                          <Plus className="w-4 h-4" /> Novo item
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {editavel && (
            <button
              type="button"
              className={CLASSE_BOTAO_SECUNDARIO}
              onClick={() => {
                const nova: AreaDoModelo = { id: novoId('area'), nome: 'Nova área', itens: [] };
                alterar((m) => ({ ...m, areas: [...m.areas, nova] }));
                setAreaAberta(nova.id);
              }}
            >
              <Plus className="w-4 h-4" /> Nova área
            </button>
          )}
        </div>
      )}

      {itemEditado && (
        <EditorDeItem
          item={itemEditado.item}
          tabela={tabelaVigente}
          aoFechar={() => setItemEditado(null)}
          aoSalvar={(item) => {
            alterarArea(itemEditado.areaId, (a) => ({
              ...a,
              itens: a.itens.some((x) => x.id === item.id) ? a.itens.map((x) => (x.id === item.id ? item : x)) : [...a.itens, item],
            }));
            setItemEditado(null);
          }}
        />
      )}
    </div>
  );
}

function EditorDeItem({
  item,
  tabela,
  aoFechar,
  aoSalvar,
}: {
  item: ItemDoModelo | null;
  tabela: TabelaDeMultas | null;
  aoFechar: () => void;
  aoSalvar: (item: ItemDoModelo) => void;
}) {
  // Uma opcao por codigo: regras estaduais (Corpo de Bombeiros) repetem o codigo em cada UF.
  const regras = (tabela?.regras || []).filter((r, i, todas) => todas.findIndex((x) => x.codigo === r.codigo) === i);
  const [f, setF] = useState<ItemDoModelo>(
    item || {
      id: novoId('item'),
      requisito: '',
      referencia: '',
      orgao: regras[0]?.orgao || 'MTE',
      codigo_regra: regras[0]?.codigo || '',
      acao_sugerida: '',
      gravidade: 'MEDIA',
    }
  );
  const [escolhendo, setEscolhendo] = useState(false);
  return (
    <>
    <Modal titulo={item ? 'Editar item' : 'Novo item'} aoFechar={aoFechar}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block sm:col-span-2">
          <span className={CLASSE_ROTULO}>Requisito verificado</span>
          <textarea rows={2} value={f.requisito} onChange={(e) => setF({ ...f, requisito: e.target.value })} className={CLASSE_CAMPO} />
        </label>
        <label className="block">
          <span className={CLASSE_ROTULO}>Item da norma / artigo</span>
          <input value={f.referencia} onChange={(e) => setF({ ...f, referencia: e.target.value })} className={CLASSE_CAMPO} />
        </label>
        <label className="block">
          <span className={CLASSE_ROTULO}>Código de ementa (NR-28)</span>
          <input value={f.ementa || ''} onChange={(e) => setF({ ...f, ementa: e.target.value || undefined, ementa_a_conferir: undefined })} className={CLASSE_CAMPO} />
        </label>
        <label className="block sm:col-span-2">
          <span className={CLASSE_ROTULO}>Regra de multa</span>
          <select
            value={f.codigo_regra}
            onChange={(e) => {
              const r = regras.find((x) => x.codigo === e.target.value);
              setF({ ...f, codigo_regra: e.target.value, orgao: r?.orgao || f.orgao });
            }}
            className={CLASSE_CAMPO}
          >
            {!regras.some((r) => r.codigo === f.codigo_regra) && <option value={f.codigo_regra}>{f.codigo_regra || '—'} (não está na tabela vigente)</option>}
            {regras.map((r) => (
              <option key={r.codigo} value={r.codigo}>
                {SIGLA_DO_ORGAO[r.orgao]} · {r.descricao}{r.uf ? ' (regra estadual: vale a da UF da inspeção)' : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={CLASSE_ROTULO}>Gravidade</span>
          <select value={f.gravidade} onChange={(e) => setF({ ...f, gravidade: e.target.value as GravidadeDoItem })} className={CLASSE_CAMPO}>
            {GRAVIDADES.map((g) => (
              <option key={g} value={g}>
                {g.charAt(0) + g.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className={CLASSE_ROTULO}>Ação corretiva sugerida</span>
          <input value={f.acao_sugerida} onChange={(e) => setF({ ...f, acao_sugerida: e.target.value })} className={CLASSE_CAMPO} />
        </label>
        <div className="sm:col-span-2 space-y-1.5">
          <span className={CLASSE_ROTULO}>Sinalização exigida (placas)</span>
          <div className="flex gap-1.5 flex-wrap items-center">
            {(f.placas || []).map((codigo) => (
              <span key={codigo} className="flex items-center gap-1 rounded-lg border border-borda bg-superficie pl-1 pr-1.5 py-0.5 text-[11px]" title={placaPorCodigo(codigo)?.titulo}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imagemDaPlaca(codigo)} alt="" className="w-5 h-5 object-contain" />
                <span className="font-bold">{codigo}</span>
                <button type="button" aria-label={`Tirar ${codigo}`} className="text-red-700" onClick={() => setF({ ...f, placas: (f.placas || []).filter((c) => c !== codigo) })}>
                  ×
                </button>
              </span>
            ))}
            <button type="button" onClick={() => setEscolhendo(true)} className={CLASSE_BOTAO_SECUNDARIO}>
              <Signpost className="w-4 h-4" /> Escolher placas
            </button>
          </div>
        </div>
      </div>
      <button type="button" disabled={!f.requisito.trim()} className={`${CLASSE_BOTAO_PRIMARIO} w-full`} onClick={() => aoSalvar({ ...f, requisito: f.requisito.trim() })}>
        Salvar item
      </button>
    </Modal>
    {escolhendo && (
      <EscolherPlacasModal
        selecionadas={f.placas || []}
        aoFechar={() => setEscolhendo(false)}
        aoSalvar={(codigos) => {
          setF({ ...f, placas: codigos.length ? codigos : undefined });
          setEscolhendo(false);
        }}
      />
    )}
    </>
  );
}
