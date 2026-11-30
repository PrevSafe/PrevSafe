'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ClipboardCheck, FileText, ListChecks, Lock, Plus, Scale, Search, Trash2, UploadCloud, WifiOff } from 'lucide-react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import type { InspecaoDeCampo, PatamarDaMulta, UF } from '@/types/inspecao';
import { UFS, areasDoModelo, emReais, normalizarUf, progressoDaArea, resumirInspecao, tabelaDaInspecao, tabelaVigenteEm, ufsDosBombeiros } from '@/lib/inspecao/multas';
import { apagarFoto, enviarFotosPendentes, idDoDispositivo, type FotoPendente } from '@/lib/inspecao/fotosOffline';
import { placasDasNaoConformidades, prepararFotosDaInspecao, prepararPlacas } from '@/lib/inspecao/fotosParaPdf';
import { gerarRelatorioDaInspecao, nomeDoArquivo } from '@/lib/inspecao/relatorioPdf';
import { dataDeHoje, novoId } from '@/lib/datas';
import { ColetaDaInspecao } from '@/components/inspecao/ColetaDaInspecao';
import { TabelasDeMultas } from '@/components/inspecao/TabelasDeMultas';
import { ModelosDeChecklist } from '@/components/inspecao/ModelosDeChecklist';
import { CLASSE_BOTAO_PRIMARIO, CLASSE_CAMPO, CLASSE_CARTAO, CLASSE_ROTULO, Modal, useOnline } from '@/components/inspecao/comum';
import { ROTULO_DO_RAMO, modeloSugerido, ramoPelaCnae } from '@/lib/inspecao/ramos';

type Aba = 'INSPECOES' | 'TABELAS' | 'MODELOS';

/** Fotos pendentes que estao neste aparelho. */
function pendentesDeste(inspecoes: InspecaoDeCampo[]): FotoPendente[] {
  const aparelho = idDoDispositivo();
  const lista: FotoPendente[] = [];
  for (const i of inspecoes) {
    for (const a of i.areas) {
      for (const it of a.itens) {
        for (const f of it.fotos || []) {
          if (f.pendente_envio && (!f.dispositivo || f.dispositivo === aparelho)) {
            lista.push({ inspecaoId: i.id, areaId: a.id, itemId: it.id, fotoId: f.id });
          }
        }
      }
    }
  }
  return lista;
}

export function InspecoesView() {
  const {
    fieldInspections,
    setFieldInspections,
    fineTables,
    setFineTables,
    inspectionTemplates,
    setInspectionTemplates,
    clients = [],
    units = [],
    currentProfile,
    currentRole,
    organization,
    syncOrganizationId,
    activeClientId,
  } = usePrevSafe();

  const online = useOnline();
  const [aba, setAba] = useState<Aba>('INSPECOES');
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const [novaAberta, setNovaAberta] = useState(false);
  const [busca, setBusca] = useState('');
  const [gerando, setGerando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const podeEditarTabelas = currentRole === 'ADMIN' || currentRole === 'GESTOR';
  const podeEditarModelos = podeEditarTabelas || currentRole === 'TÉCNICO';
  const organizationId = syncOrganizationId || organization?.id || '';

  const atualizar = useCallback(
    (id: string, alterar: (i: InspecaoDeCampo) => InspecaoDeCampo) =>
      setFieldInspections((lista) => lista.map((i) => (i.id === id ? alterar(i) : i))),
    [setFieldInspections]
  );

  // ----- envio das fotos tiradas sem sinal -----
  const pendentes = useMemo(() => pendentesDeste(fieldInspections), [fieldInspections]);
  const enviando = useRef(false);
  const enviarPendentes = useCallback(async () => {
    if (enviando.current || !syncOrganizationId || typeof navigator === 'undefined' || !navigator.onLine) return;
    const lista = pendentesDeste(fieldInspections);
    if (lista.length === 0) return;
    enviando.current = true;
    try {
      const resultados = await enviarFotosPendentes(syncOrganizationId, lista);
      const enviados = new Map(resultados.filter((r) => r.storagePath).map((r) => [r.fotoId, r.storagePath as string]));
      if (enviados.size > 0) {
        setFieldInspections((todas) =>
          todas.map((i) => ({
            ...i,
            areas: i.areas.map((a) => ({
              ...a,
              itens: a.itens.map((it) => ({
                ...it,
                fotos: (it.fotos || []).map((f) => (enviados.has(f.id) ? { ...f, storage_path: enviados.get(f.id), pendente_envio: false } : f)),
              })),
            })),
          }))
        );
      }
    } finally {
      enviando.current = false;
    }
  }, [fieldInspections, setFieldInspections, syncOrganizationId]);

  useEffect(() => {
    if (online && pendentes.length > 0) {
      const t = setTimeout(enviarPendentes, 1500);
      return () => clearTimeout(t);
    }
  }, [online, pendentes.length, enviarPendentes]);

  // ----- relatorio -----
  const gerarRelatorio = async (inspecao: InspecaoDeCampo) => {
    setGerando(true);
    setAviso(null);
    try {
      const fotos = await prepararFotosDaInspecao(inspecao);
      const placas = await prepararPlacas(placasDasNaoConformidades(inspecao));
      const tabela = tabelaDaInspecao(inspecao, fineTables);
      const cliente = clients.find((c) => c.id === inspecao.client_id) || null;
      const unidade = units.find((u) => u.id === inspecao.unit_id) || null;
      const doc = gerarRelatorioDaInspecao({ inspecao, tabela, cliente, unidade, organizacao: organization, fotos, placas });
      doc.save(nomeDoArquivo(inspecao, cliente));
      if (inspecao.situacao === 'CONCLUIDA') atualizar(inspecao.id, (i) => ({ ...i, relatorio_emitido_em: new Date().toISOString() }));
    } catch (e: any) {
      setAviso(`Não foi possível gerar o relatório: ${e?.message || 'erro desconhecido'}.`);
    } finally {
      setGerando(false);
    }
  };

  const aberta = fieldInspections.find((i) => i.id === abertaId);
  if (aberta) {
    return (
      <div className="max-w-[60rem] mx-auto">
        {aviso && <p className="mb-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{aviso}</p>}
        <ColetaDaInspecao
          inspecao={aberta}
          atualizar={(alterar) => atualizar(aberta.id, alterar)}
          aoVoltar={() => setAbertaId(null)}
          aoGerarRelatorio={gerarRelatorio}
          gerandoRelatorio={gerando}
          tabelas={fineTables}
          clientes={clients}
          unidades={units}
          fotosPendentes={pendentes.filter((p) => p.inspecaoId === aberta.id).length}
        />
      </div>
    );
  }

  const termo = busca.trim().toLowerCase();
  const lista = [...fieldInspections]
    .filter((i) => {
      if (!termo) return true;
      const c = clients.find((x) => x.id === i.client_id);
      return [i.titulo, c?.trade_name, c?.legal_name, i.inspetor_nome].some((s) => String(s || '').toLowerCase().includes(termo));
    })
    .sort((a, b) => b.data_inspecao.localeCompare(a.data_inspecao) || b.updated_at.localeCompare(a.updated_at));

  const excluir = async (i: InspecaoDeCampo) => {
    if (!confirm(`Excluir a inspeção "${i.titulo}"? As fotos ainda não enviadas deste aparelho também serão apagadas.`)) return;
    setFieldInspections((todas) => todas.filter((x) => x.id !== i.id));
    for (const a of i.areas) for (const it of a.itens) for (const f of it.fotos || []) if (f.pendente_envio) await apagarFoto(f.id);
  };

  return (
    <div className="space-y-4">
      <div className={`${CLASSE_CARTAO} p-5`}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-bold text-tinta flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-teal-700" /> Inspeções de campo & estimativa de multas
            </h2>
            <p className="text-xs text-tinta-2 mt-1 max-w-[50rem]">
              Checklist por área, com fotos, que funciona sem sinal no celular. Ao final, o relatório traz as não conformidades com evidência,
              a exposição estimada a multas por órgão (MTE, Corpo de Bombeiros, ANP, MAPA/ADAB e ambiental) e o plano de ação.
            </p>
          </div>
          {aba === 'INSPECOES' && (
            <button type="button" onClick={() => setNovaAberta(true)} className={CLASSE_BOTAO_PRIMARIO}>
              <Plus className="w-4 h-4" /> Nova inspeção
            </button>
          )}
        </div>
        <div className="flex gap-1 bg-superficie-2 p-1 rounded-xl mt-4 max-w-[36rem]">
          {(
            [
              ['INSPECOES', 'Inspeções', ClipboardCheck],
              ['TABELAS', 'Tabelas de multas', Scale],
              ['MODELOS', 'Modelos de checklist', ListChecks],
            ] as const
          ).map(([id, rotulo, Icone]) => (
            <button
              key={id}
              type="button"
              onClick={() => setAba(id)}
              className={`flex-1 text-xs font-bold py-2 rounded-lg flex items-center justify-center gap-1.5 ${
                aba === id ? 'bg-superficie text-tinta shadow-sm' : 'text-tinta-2'
              }`}
            >
              <Icone className="w-3.5 h-3.5" /> {rotulo}
            </button>
          ))}
        </div>
      </div>

      {aviso && <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{aviso}</p>}

      {aba === 'INSPECOES' && (
        <>
          {(!online || pendentes.length > 0) && (
            <div className="text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-3 py-2 flex items-center gap-2">
              {online ? <UploadCloud className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
              {online
                ? `Enviando ${pendentes.length} foto(s) tirada(s) sem sinal…`
                : `Sem conexão. Pode continuar a inspeção: tudo fica salvo neste aparelho${pendentes.length ? ` (${pendentes.length} foto(s) aguardando envio)` : ''}.`}
            </div>
          )}

          <div className="relative">
            <Search className="w-4 h-4 text-tinta-2 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por cliente, título ou inspetor" className={`${CLASSE_CAMPO} pl-9`} />
          </div>

          {lista.length === 0 ? (
            <div className={`${CLASSE_CARTAO} p-8 text-center`}>
              <ClipboardCheck className="w-8 h-8 text-tinta-2 mx-auto mb-3" />
              <p className="text-sm text-tinta-2">Nenhuma inspeção ainda. Toque em “Nova inspeção” para começar.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {lista.map((i) => {
                const c = clients.find((x) => x.id === i.client_id);
                const r = resumirInspecao(i, tabelaDaInspecao(i, fineTables));
                const prog = i.areas.reduce(
                  (acc, a) => {
                    const p = progressoDaArea(a);
                    return { av: acc.av + p.avaliados, tot: acc.tot + p.total };
                  },
                  { av: 0, tot: 0 }
                );
                return (
                  <div key={i.id} className={`${CLASSE_CARTAO} p-4 space-y-3`}>
                    <button type="button" onClick={() => setAbertaId(i.id)} className="block text-left w-full">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-tinta truncate">{i.titulo}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 flex items-center gap-1 ${
                            i.situacao === 'CONCLUIDA' ? 'bg-marca-suave text-marca-escura border-marca-borda' : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          {i.situacao === 'CONCLUIDA' && <Lock className="w-3 h-3" />}
                          {i.situacao === 'CONCLUIDA' ? 'Concluída' : 'Em campo'}
                        </span>
                      </span>
                      <span className="block text-xs text-tinta-2 truncate">
                        {c?.trade_name || c?.legal_name || 'Cliente'} · {i.data_inspecao.split('-').reverse().join('/')} · {i.inspetor_nome}
                      </span>
                      <span className="mt-2 block h-1.5 rounded-full bg-superficie-3 overflow-hidden">
                        <span className="block h-full bg-marca" style={{ width: `${prog.tot ? (prog.av / prog.tot) * 100 : 0}%` }} />
                      </span>
                      <span className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
                        <span className="text-tinta-2">
                          {prog.av}/{prog.tot} avaliados
                        </span>
                        <span className="text-red-700 font-semibold">{r.naoConformes} NC</span>
                        <span className="text-tinta font-bold text-right">{emReais(r.valorTotal)}</span>
                      </span>
                    </button>
                    <div className="flex gap-2 justify-end">
                      <button type="button" onClick={() => gerarRelatorio(i)} disabled={gerando} className="text-xs font-bold text-teal-700 flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" /> {i.situacao === 'CONCLUIDA' ? 'Relatório' : 'Prévia'}
                      </button>
                      <button type="button" onClick={() => excluir(i)} className="text-xs font-bold text-red-700 flex items-center gap-1">
                        <Trash2 className="w-3.5 h-3.5" /> Excluir
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {aba === 'TABELAS' && (
        <TabelasDeMultas
          tabelas={fineTables}
          setTabelas={setFineTables}
          modelos={inspectionTemplates}
          organizationId={organizationId}
          autor={currentProfile?.full_name || ''}
          podeEditar={podeEditarTabelas}
        />
      )}

      {aba === 'MODELOS' && (
        <ModelosDeChecklist
          modelos={inspectionTemplates}
          setModelos={setInspectionTemplates}
          tabelaVigente={tabelaVigenteEm(fineTables, dataDeHoje())}
          organizationId={organizationId}
          podeEditar={podeEditarModelos}
        />
      )}

      {novaAberta && (
        <NovaInspecao
          aoFechar={() => setNovaAberta(false)}
          aoCriar={(nova) => {
            setFieldInspections((todas) => [nova, ...todas]);
            setNovaAberta(false);
            setAbertaId(nova.id);
          }}
          clientes={clients}
          unidades={units}
          modelos={inspectionTemplates.filter((m) => m.ativo)}
          clientePadrao={activeClientId}
          organizationId={organizationId}
          inspetor={currentProfile?.full_name || ''}
          registro={currentProfile?.professional_register || ''}
          inspetorId={currentProfile?.id}
          temTabela={(data) => Boolean(tabelaVigenteEm(fineTables, data))}
          ufsComBombeiros={(data) => ufsDosBombeiros(tabelaVigenteEm(fineTables, data))}
        />
      )}
    </div>
  );
}

function NovaInspecao({
  aoFechar,
  aoCriar,
  clientes,
  unidades,
  modelos,
  clientePadrao,
  organizationId,
  inspetor,
  registro,
  inspetorId,
  temTabela,
  ufsComBombeiros,
}: {
  aoFechar: () => void;
  aoCriar: (i: InspecaoDeCampo) => void;
  clientes: ReturnType<typeof usePrevSafe>['clients'];
  unidades: ReturnType<typeof usePrevSafe>['units'];
  modelos: ReturnType<typeof usePrevSafe>['inspectionTemplates'];
  clientePadrao?: string;
  organizationId: string;
  inspetor: string;
  registro: string;
  inspetorId?: string;
  temTabela: (data: string) => boolean;
  ufsComBombeiros: (data: string) => UF[];
}) {
  const ativos = clientes.filter((c) => c.status !== 'INACTIVE');
  const [clienteId, setClienteId] = useState(ativos.some((c) => c.id === clientePadrao) ? clientePadrao || '' : ativos[0]?.id || '');
  const [unidadeId, setUnidadeId] = useState('');
  // Modelo escolhido a mao; vazio = o sugerido pela CNAE (ou o primeiro).
  const [modeloEscolhido, setModeloEscolhido] = useState('');
  const [data, setData] = useState(dataDeHoje());
  const [empregados, setEmpregados] = useState('');
  const [patamar, setPatamar] = useState<PatamarDaMulta>('MINIMO');
  // UF escolhida a mao; vazia = a do cadastro (unidade, senao cliente).
  const [ufEscolhida, setUfEscolhida] = useState<UF | ''>('');
  const [area, setArea] = useState('');

  const cliente = clientes.find((c) => c.id === clienteId);
  const unidadesDoCliente = unidades.filter((u) => u.client_id === clienteId);
  const unidade = unidadesDoCliente.find((u) => u.id === unidadeId);
  const sugestao = Math.max(1, unidade?.employee_count || cliente?.employee_count || 1);
  const cnae = unidade?.cnae || cliente?.main_cnae || '';
  const ramo = ramoPelaCnae(cnae);
  const sugerido = modeloSugerido(modelos, ramo);
  const modeloId = modeloEscolhido || sugerido?.id || modelos[0]?.id || '';
  const modelo = modelos.find((m) => m.id === modeloId);
  const ufDoCadastro = normalizarUf(unidade?.state) || normalizarUf(cliente?.state);
  const uf = (ufEscolhida || ufDoCadastro || '') as UF | '';
  const ufsCbm = ufsComBombeiros(data);

  const criar = () => {
    if (!cliente || !modelo) return;
    const agora = new Date().toISOString();
    const n = Math.max(1, Math.round(Number(empregados) || sugestao));
    aoCriar({
      id: novoId('inspecao'),
      organization_id: organizationId,
      client_id: cliente.id,
      unit_id: unidade?.id,
      titulo: `Inspeção ${modelo.norma_principal.length <= 12 ? modelo.norma_principal : modelo.ramo ? ROTULO_DO_RAMO[modelo.ramo].split(' (')[0] : modelo.nome} — ${cliente.trade_name || cliente.legal_name}${unidade ? ` (${unidade.name})` : ''}`,
      data_inspecao: data,
      modelo_id: modelo.id,
      modelo_nome: modelo.nome,
      modelo_versao: modelo.versao,
      norma_principal: modelo.norma_principal,
      ramo: modelo.ramo,
      inspetor_nome: inspetor,
      inspetor_registro: registro || undefined,
      inspetor_profile_id: inspetorId,
      uf: uf || undefined,
      area_construida_m2: Number(area) > 0 ? Number(area) : undefined,
      empregados_padrao: n,
      patamar_padrao: patamar,
      areas: areasDoModelo(modelo),
      localizacao: null,
      situacao: 'EM_CAMPO',
      created_at: agora,
      updated_at: agora,
    });
  };

  return (
    <Modal titulo="Nova inspeção" aoFechar={aoFechar}>
      {ativos.length === 0 ? (
        <p className="text-sm text-tinta-2">Cadastre o cliente em Clientes & Unidades antes de abrir uma inspeção.</p>
      ) : (
        <div className="space-y-3">
          <label className="block">
            <span className={CLASSE_ROTULO}>Cliente</span>
            <select value={clienteId} onChange={(e) => { setClienteId(e.target.value); setUnidadeId(''); }} className={CLASSE_CAMPO}>
              {ativos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.trade_name || c.legal_name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={CLASSE_ROTULO}>Estabelecimento</span>
            <select value={unidadeId} onChange={(e) => setUnidadeId(e.target.value)} className={CLASSE_CAMPO}>
              <option value="">— Empresa inteira —</option>
              {unidadesDoCliente.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={CLASSE_ROTULO}>Modelo de checklist</span>
            <select value={modeloId} onChange={(e) => setModeloEscolhido(e.target.value)} className={CLASSE_CAMPO}>
              {modelos.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome} ({m.areas.reduce((n, a) => n + a.itens.length, 0)} itens){m.id === sugerido?.id ? ' — sugerido' : ''}
                </option>
              ))}
            </select>
            <span className="block text-[11px] text-tinta-2 mt-1">
              {ramo
                ? `CNAE ${cnae} → ${ROTULO_DO_RAMO[ramo]}.${
                    !sugerido
                      ? ' Ainda não há modelo deste ramo: escolha o mais próximo.'
                      : sugerido.ramo !== ramo
                        ? ` Sem modelo próprio deste ramo: sugerido “${sugerido.nome}”.`
                        : ''
                  }`
                : `Sem CNAE no cadastro${sugerido ? ': sugerido o modelo Geral' : ''}. Se houver modelo do ramo do cliente, escolha-o.`}
              {modelo && sugerido && modelo.id !== sugerido.id ? ` O sugerido é “${sugerido.nome}”.` : ''}
            </span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className={CLASSE_ROTULO}>Data da inspeção</span>
              <input type="date" value={data} onChange={(e) => setData(e.target.value)} className={CLASSE_CAMPO} />
            </label>
            <label className="block">
              <span className={CLASSE_ROTULO}>Empregados do estabelecimento</span>
              <input
                inputMode="numeric"
                value={empregados}
                placeholder={`${sugestao} (cadastro do cliente)`}
                onChange={(e) => setEmpregados(e.target.value.replace(/\D/g, ''))}
                className={CLASSE_CAMPO}
              />
            </label>
            <label className="block">
              <span className={CLASSE_ROTULO}>UF do estabelecimento</span>
              <select value={uf} onChange={(e) => setUfEscolhida(e.target.value as UF | '')} className={CLASSE_CAMPO}>
                <option value="">— Selecione —</option>
                {UFS.map((u) => (
                  <option key={u.uf} value={u.uf}>
                    {u.uf} — {u.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={CLASSE_ROTULO}>Área construída (m², opcional)</span>
              <input inputMode="decimal" value={area} onChange={(e) => setArea(e.target.value.replace(/[^\d.]/g, ''))} placeholder="Ex.: 850" className={CLASSE_CAMPO} />
            </label>
            <p className="sm:col-span-2 text-[11px] text-tinta-2 -mt-1">
              A multa do Corpo de Bombeiros segue a lei do estado: não existe valor nacional.
              {uf && !ufsCbm.includes(uf as UF)
                ? ` A tabela vigente ainda não tem as regras de ${uf} (tem: ${ufsCbm.join(', ') || 'nenhuma'}); cadastre-as em Tabelas de multas ou use valor arbitrado.`
                : uf
                  ? ` Regras de ${uf} disponíveis na tabela vigente.`
                  : ''}
            </p>
            <label className="block sm:col-span-2">
              <span className={CLASSE_ROTULO}>Patamar padrão nas faixas de multa (NR-28, Corpo de Bombeiros, Vigilância Sanitária, ANM, ANP, MAPA, ambiental)</span>
              <select value={patamar} onChange={(e) => setPatamar(e.target.value as PatamarDaMulta)} className={CLASSE_CAMPO}>
                <option value="MINIMO">Mínimo — o mais comum sem antecedentes</option>
                <option value="BAIXO">Baixo — 10% da faixa</option>
                <option value="MEDIO">Médio — metade da faixa</option>
                <option value="MAXIMO">Máximo — pior caso</option>
              </select>
            </label>
          </div>
          <p className="text-[11px] text-tinta-2">
            MTE rural: a multa é por empregado exposto. Este número é o padrão, ajustável por área e por item no campo. MTE fora do meio rural
            (NR-28): este número define a faixa da multa no Anexo I.
          </p>
          {!temTabela(data) && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Nenhuma tabela de multas publicada cobre esta data. A inspeção pode ser feita, mas a estimativa só aparece com uma tabela vigente.
            </p>
          )}
          <button type="button" disabled={!cliente || !modelo || !uf} onClick={criar} className={`${CLASSE_BOTAO_PRIMARIO} w-full`}>
            Abrir checklist
          </button>
        </div>
      )}
    </Modal>
  );
}
