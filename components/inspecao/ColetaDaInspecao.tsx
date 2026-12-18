'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleSlash,
  ClipboardList,
  FileText,
  Lock,
  MapPin,
  Plus,
  Signpost,
  Trash2,
  Unlock,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import type {
  UF,
  AreaInspecionada,
  FotoDaInspecao,
  InspecaoDeCampo,
  ItemInspecionado,
  OrgaoFiscalizador,
  PatamarDaMulta,
  SituacaoDoItem,
  TabelaDeMultas,
} from '@/types/inspecao';
import type { Client, ClientUnit } from '@/types';
import {
  ROTULO_DO_PATAMAR,
  UFS,
  congelarTabela,
  contextoDaArea,
  contextoDaInspecao,
  orgaosDaInspecao,
  descreverValorDaRegra,
  rotuloDoOrgao,
  siglaDoOrgao,
  ufsDosBombeiros,
  emReais,
  estimarItem,
  pendenciasParaConcluir,
  progressoDaArea,
  regraPorCodigo,
  resumirInspecao,
  tabelaDaInspecao,
  tabelasPublicadas,
} from '@/lib/inspecao/multas';
import { guardarFoto, idDoDispositivo, prepararFoto, apagarFoto, MAX_FOTOS_POR_ITEM } from '@/lib/inspecao/fotosOffline';
import { imagemDaPlaca, placaPorCodigo } from '@/lib/inspecao/placas';
import { EscolherPlacasModal } from '@/components/inspecao/EscolherPlacas';
import { removeEvidencePhoto } from '@/lib/supabaseSync';
import { novoId } from '@/lib/datas';
import { obterLocalizacao, descreverPrecisao } from '@/lib/geolocalizacao';
import {
  CampoTexto,
  CLASSE_BOTAO_PRIMARIO,
  CLASSE_BOTAO_SECUNDARIO,
  CLASSE_CAMPO,
  CLASSE_CARTAO,
  CLASSE_ROTULO,
  FotoMiniatura,
  Modal,
  ROTULO_DA_SITUACAO,
  lerNumero,
  useOnline,
} from '@/components/inspecao/comum';

type Aba = 'CHECKLIST' | 'DADOS' | 'RESUMO';

const COR_DO_ORGAO: Record<OrgaoFiscalizador, string> = {
  MTE: 'bg-slate-100 text-slate-700 border-slate-200',
  CBM: 'bg-red-50 text-red-700 border-red-200',
  ANP: 'bg-orange-50 text-orange-700 border-orange-200',
  MAPA_ADAB: 'bg-green-50 text-green-700 border-green-200',
  AMBIENTAL: 'bg-teal-50 text-teal-700 border-teal-200',
  VISA: 'bg-violet-50 text-violet-700 border-violet-200',
  ANM: 'bg-stone-100 text-stone-700 border-stone-300',
};

const COR_DA_GRAVIDADE: Record<string, string> = {
  BAIXA: 'text-slate-600',
  MEDIA: 'text-amber-700',
  ALTA: 'text-orange-700',
  CRITICA: 'text-red-700',
};

export interface PropsDaColeta {
  inspecao: InspecaoDeCampo;
  atualizar: (alterar: (i: InspecaoDeCampo) => InspecaoDeCampo) => void;
  aoVoltar: () => void;
  aoGerarRelatorio: (inspecao: InspecaoDeCampo) => void;
  gerandoRelatorio: boolean;
  tabelas: TabelaDeMultas[];
  clientes: Client[];
  unidades: ClientUnit[];
  fotosPendentes: number;
}

export function ColetaDaInspecao({
  inspecao,
  atualizar,
  aoVoltar,
  aoGerarRelatorio,
  gerandoRelatorio,
  tabelas,
  clientes,
  unidades,
  fotosPendentes,
}: PropsDaColeta) {
  const online = useOnline();
  const [aba, setAba] = useState<Aba>('CHECKLIST');
  const [areaId, setAreaId] = useState<string>(inspecao.areas[0]?.id || '');
  const [aberto, setAberto] = useState<string | null>(null);
  // A foto ampliada carrega o contexto todo, nao so a url, porque e dali que
  // ela e excluida agora. Antes o excluir era um X de 20px no canto da
  // miniatura de 80px: pequeno demais para o dedo e, se aumentado, grande
  // demais para nao ser tocado sem querer. Aqui o alvo cabe e o toque
  // acidental some, porque e preciso abrir a foto primeiro.
  const [fotoAmpliada, setFotoAmpliada] = useState<
    { url: string; areaId: string; itemId: string; foto: FotoDaInspecao } | null
  >(null);
  const [novoAvulso, setNovoAvulso] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const bloqueada = inspecao.situacao === 'CONCLUIDA';
  const tabela = tabelaDaInspecao(inspecao, tabelas);
  const resumo = useMemo(() => resumirInspecao(inspecao, tabela), [inspecao, tabela]);
  const area = inspecao.areas.find((a) => a.id === areaId) || inspecao.areas[0];
  const cliente = clientes.find((c) => c.id === inspecao.client_id);
  const unidade = unidades.find((u) => u.id === inspecao.unit_id);
  const contexto = contextoDaInspecao(inspecao, tabela);
  const uf = inspecao.uf;
  // A tabela cobre o Corpo de Bombeiros desta UF?
  const ufsCbm = ufsDosBombeiros(tabela);
  const temItemCbm = inspecao.areas.some((a) => !a.nao_se_aplica && a.itens.some((i) => i.orgao === 'CBM'));
  const cbmSemRegra = temItemCbm && Boolean(uf) && !ufsCbm.includes(uf as UF);

  const agora = () => new Date().toISOString();

  const alterarArea = (id: string, mudar: (a: AreaInspecionada) => AreaInspecionada) =>
    atualizar((i) => ({ ...i, areas: i.areas.map((a) => (a.id === id ? mudar(a) : a)), updated_at: agora() }));

  const alterarItem = (areaDoItem: string, itemId: string, mudar: Partial<ItemInspecionado> | ((it: ItemInspecionado) => ItemInspecionado)) =>
    alterarArea(areaDoItem, (a) => ({
      ...a,
      itens: a.itens.map((it) => {
        if (it.id !== itemId) return it;
        return typeof mudar === 'function' ? mudar(it) : { ...it, ...mudar };
      }),
    }));

  const marcar = (it: ItemInspecionado, situacao: SituacaoDoItem) => {
    if (bloqueada) return;
    const nova = it.situacao === situacao ? 'NAO_AVALIADO' : situacao;
    alterarItem(area.id, it.id, { situacao: nova, avaliado_em: nova === 'NAO_AVALIADO' ? undefined : agora() });
    if (nova === 'NAO_CONFORME') setAberto(it.id);
    else if (aberto === it.id) setAberto(null);
  };

  // A tela rola dentro de um conteiner do layout, nao na janela: por isso
  // scrollIntoView no elemento, e nao window.scrollTo.
  const topoDaArea = useRef<HTMLDivElement | null>(null);
  const rolarPara = (alvo: () => HTMLElement | null) => {
    if (typeof window === 'undefined') return;
    window.setTimeout(() => alvo()?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };
  const irParaArea = (id: string, itemId?: string) => {
    setAreaId(id);
    setAberto(itemId || null);
    rolarPara(() => (itemId ? document.getElementById(`item-${itemId}`) : topoDaArea.current));
  };

  const proximaArea = () => {
    const idx = inspecao.areas.findIndex((a) => a.id === area.id);
    const prox = inspecao.areas[idx + 1];
    if (prox) irParaArea(prox.id);
    else setAba('RESUMO');
  };

  const [placaAberta, setPlacaAberta] = useState<{ areaId: string; itemId: string; codigo: string } | null>(null);
  const [escolhendoPlacas, setEscolhendoPlacas] = useState<{ areaId: string; itemId: string } | null>(null);

  // ----- fotos -----
  const entradaDeFoto = useRef<HTMLInputElement | null>(null);
  const alvoDaFoto = useRef<{ areaId: string; itemId: string } | null>(null);

  const pedirFoto = (itemId: string) => {
    alvoDaFoto.current = { areaId: area.id, itemId };
    entradaDeFoto.current?.click();
  };

  const receberFotos = async (arquivos: FileList | null) => {
    const alvo = alvoDaFoto.current;
    if (!arquivos || !alvo) return;
    const itemAlvo = inspecao.areas.find((a) => a.id === alvo.areaId)?.itens.find((i) => i.id === alvo.itemId);
    const vagas = Math.max(0, MAX_FOTOS_POR_ITEM - (itemAlvo?.fotos || []).length);
    const imagens = Array.from(arquivos).filter((a) => a.type.startsWith('image/'));
    if (imagens.length > vagas) {
      setAviso(`Cada item aceita até ${MAX_FOTOS_POR_ITEM} fotos. ${vagas === 0 ? 'Nenhuma foto foi incluída.' : `Só as ${vagas} primeira(s) foram incluídas.`}`);
    }
    for (const arquivo of imagens.slice(0, vagas)) {
      if (!arquivo.type.startsWith('image/')) continue;
      try {
        const id = novoId('foto');
        const preparada = await prepararFoto(arquivo);
        const { sha256 } = await guardarFoto(id, inspecao.id, preparada);
        const foto: FotoDaInspecao = {
          id,
          pendente_envio: true,
          legenda: '',
          tirada_em: agora(),
          mime: preparada.type || 'image/jpeg',
          sha256,
          dispositivo: idDoDispositivo(),
        };
        alterarItem(alvo.areaId, alvo.itemId, (it) => ({ ...it, fotos: [...(it.fotos || []), foto] }));
      } catch (e: any) {
        setAviso(`A foto não foi guardada: ${e?.message || 'erro ao gravar no aparelho'}. Libere espaço e tente de novo.`);
      }
    }
    if (entradaDeFoto.current) entradaDeFoto.current.value = '';
  };

  const removerFoto = async (areaDoItem: string, itemId: string, foto: FotoDaInspecao) => {
    if (bloqueada) return;
    if (!confirm('Excluir esta foto da inspeção?')) return;
    alterarItem(areaDoItem, itemId, (it) => ({ ...it, fotos: (it.fotos || []).filter((f) => f.id !== foto.id) }));
    await apagarFoto(foto.id);
    if (foto.storage_path) await removeEvidencePhoto(foto.storage_path);
  };

  // ----- conclusao -----
  const pendencias = pendenciasParaConcluir(inspecao, tabela);

  const concluir = () => {
    if (pendencias.length > 0 || !tabela) return;
    if (!confirm(`Concluir a inspeção? Os valores ficam fixados pela tabela ${tabela.nome} (versão ${tabela.versao}). Para editar depois, é preciso reabrir.`)) return;
    const tabelaCheia = tabelas.find((t) => t.id === tabela.id);
    atualizar((i) => ({
      ...i,
      situacao: 'CONCLUIDA',
      concluida_em: agora(),
      tabela_congelada: tabelaCheia ? congelarTabela(tabelaCheia) : i.tabela_congelada,
      updated_at: agora(),
    }));
  };

  const reabrir = () => {
    if (!confirm('Reabrir a inspeção? Enquanto estiver aberta, a estimativa volta a usar a tabela vigente na data da inspeção.')) return;
    atualizar((i) => ({ ...i, situacao: 'EM_CAMPO', tabela_congelada: undefined, concluida_em: undefined, updated_at: agora() }));
  };

  const [obtendoGps, setObtendoGps] = useState(false);
  const registrarLocal = async () => {
    setObtendoGps(true);
    const r = await obterLocalizacao();
    setObtendoGps(false);
    if (r.localizacao) {
      const loc = r.localizacao;
      atualizar((i) => ({
        ...i,
        localizacao: { latitude: loc.latitude, longitude: loc.longitude, precisaoMetros: loc.precisaoMetros, obtidaEm: loc.obtidaEm },
        updated_at: agora(),
      }));
    } else {
      setAviso(r.mensagem);
    }
  };

  return (
    <div className="space-y-4 pb-24">
      <input
        ref={entradaDeFoto}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={(e) => receberFotos(e.target.files)}
      />

      {/* Cabecalho */}
      <div className={`${CLASSE_CARTAO} p-4 space-y-3`}>
        <div className="flex items-start gap-3">
          <button type="button" onClick={aoVoltar} className="p-2 rounded-lg hover:bg-superficie-2 text-tinta-2" aria-label="Voltar para a lista">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-tinta truncate">{inspecao.titulo}</h2>
            <p className="text-xs text-tinta-2 truncate">
              {cliente?.trade_name || cliente?.legal_name || 'Cliente não informado'}
              {unidade ? ` · ${unidade.name}` : ''} · {inspecao.data_inspecao.split('-').reverse().join('/')}
            </p>
          </div>
          <span
            className={`text-[11px] font-bold px-2 py-1 rounded-full border flex items-center gap-1 shrink-0 ${
              online ? 'bg-marca-suave text-marca-escura border-marca-borda' : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            {online ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {online ? 'Online' : 'Sem sinal'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-superficie-2 rounded-xl p-2">
            <p className="text-[11px] text-tinta-2 font-semibold uppercase">Avaliados</p>
            <p className="text-sm font-bold text-tinta">
              {resumo.avaliados}/{resumo.totalDeItens}
            </p>
          </div>
          <div className="bg-superficie-2 rounded-xl p-2">
            <p className="text-[11px] text-tinta-2 font-semibold uppercase">Não conformes</p>
            <p className="text-sm font-bold text-red-700">{resumo.naoConformes}</p>
          </div>
          <div className="bg-superficie-2 rounded-xl p-2">
            <p className="text-[11px] text-tinta-2 font-semibold uppercase">Multa estimada</p>
            <p className="text-sm font-bold text-tinta">{emReais(resumo.valorTotal)}</p>
          </div>
        </div>

        {fotosPendentes > 0 && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            {fotosPendentes} foto(s) guardada(s) só neste aparelho. Elas sobem sozinhas quando houver conexão — não limpe os dados do navegador antes disso.
          </p>
        )}
        {bloqueada && (
          <p className="text-xs text-marca-escura bg-marca-suave border border-marca-borda rounded-lg px-3 py-2 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" /> Concluída em {new Date(inspecao.concluida_em || '').toLocaleString('pt-BR')}. Valores fixados pela tabela versão{' '}
            {inspecao.tabela_congelada?.versao}.
          </p>
        )}
        {!uf && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Informe a UF do estabelecimento na aba Dados: a multa do Corpo de Bombeiros depende da lei de cada estado.
          </p>
        )}
        {cbmSemRegra && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            A tabela de multas não tem regras do Corpo de Bombeiros de {uf}
            {ufsCbm.length ? ` (tem: ${ufsCbm.join(', ')})` : ''}. Esses itens ficam sem estimativa até a regra da UF ser cadastrada em Tabelas de
            multas — ou informe o valor arbitrado.
          </p>
        )}
        {!tabela && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            Nenhuma tabela de multas publicada cobre a data desta inspeção. A estimativa fica zerada até haver uma.
          </p>
        )}
        {aviso && (
          <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-start justify-between gap-2">
            <span>{aviso}</span>
            <button type="button" className="font-bold" onClick={() => setAviso(null)}>
              OK
            </button>
          </div>
        )}

        <div className="flex gap-1 bg-superficie-2 p-1 rounded-xl">
          {(
            [
              ['CHECKLIST', 'Checklist'],
              ['DADOS', 'Dados'],
              ['RESUMO', 'Resumo e relatório'],
            ] as Array<[Aba, string]>
          ).map(([id, rotulo]) => (
            <button
              key={id}
              type="button"
              onClick={() => setAba(id)}
              className={`flex-1 text-xs font-bold py-2 rounded-lg ${aba === id ? 'bg-superficie text-tinta shadow-sm' : 'text-tinta-2'}`}
            >
              {rotulo}
            </button>
          ))}
        </div>
      </div>

      {aba === 'CHECKLIST' && area && (
        <>
          {/* Areas */}
          <div ref={topoDaArea} className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scroll-mt-4">
            {inspecao.areas.map((a) => {
              const p = progressoDaArea(a);
              const completa = p.avaliados === p.total;
              const ativa = a.id === area.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => irParaArea(a.id)}
                  className={`shrink-0 text-left rounded-xl border px-3 py-2 min-w-[9.5rem] ${
                    ativa ? 'bg-petroleo text-white border-petroleo' : 'bg-superficie border-borda text-tinta'
                  }`}
                >
                  <span className="block text-xs font-bold truncate">{a.nome}</span>
                  <span className={`block text-[11px] ${ativa ? 'text-white/80' : 'text-tinta-2'}` /* contraste-ok: branco sobre o bg-petroleo do botao pai, 12,26 */}>
                    {a.nao_se_aplica ? 'Não se aplica' : `${p.avaliados}/${p.total}`}
                    {p.naoConformes > 0 && ` · ${p.naoConformes} NC`}
                    {completa && !a.nao_se_aplica && ' ✓'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className={`${CLASSE_CARTAO} p-4 space-y-3`}>
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <h3 className="text-sm font-bold text-tinta">{area.nome}</h3>
                {area.descricao && <p className="text-xs text-tinta-2">{area.descricao}</p>}
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-tinta-2">
                <input
                  type="checkbox"
                  disabled={bloqueada}
                  checked={Boolean(area.nao_se_aplica)}
                  onChange={(e) => alterarArea(area.id, (a) => ({ ...a, nao_se_aplica: e.target.checked }))}
                />
                Esta área não existe no estabelecimento
              </label>
            </div>
            {!area.nao_se_aplica && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <CampoTexto
                  rotulo="Empregados expostos nesta área"
                  tipo="number"
                  valor={area.empregados_expostos}
                  placeholder={`Quadro geral: ${inspecao.empregados_padrao}`}
                  aoSalvar={(v) => {
                    const n = lerNumero(v);
                    alterarArea(area.id, (a) => ({ ...a, empregados_expostos: n === undefined || n < 1 ? undefined : Math.round(n) }));
                  }}
                />
                <p className="text-[11px] text-tinta-2 pb-2">
                  Usado nas multas por empregado desta área. Em branco, vale o quadro geral ({inspecao.empregados_padrao}). Um item pode ter número próprio.
                </p>
              </div>
            )}
            <CampoTexto
              multilinha
              linhas={2}
              valor={area.observacao}
              placeholder="Observações da área (opcional)"
              aoSalvar={(v) => alterarArea(area.id, (a) => ({ ...a, observacao: v }))}
            />
          </div>

          {!area.nao_se_aplica && (
            <div className="space-y-3">
              {area.itens.map((it, indice) => {
                const regra = regraPorCodigo(tabela, it.codigo_regra, uf);
                const estimativa = estimarItem(it, regra, contextoDaArea(contexto, area));
                const expandido = aberto === it.id;
                const qtdFotos = (it.fotos || []).length;
                const placasDoItem = it.placas || [];
                return (
                  <div
                    key={it.id}
                    id={`item-${it.id}`}
                    className={`${CLASSE_CARTAO} p-4 space-y-3 scroll-mt-4 ${
                      it.situacao === 'NAO_CONFORME' ? 'border-red-300 bg-red-50/40' : it.situacao === 'CONFORME' ? 'border-marca-borda' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span className="text-[11px] font-bold text-tinta-3 mt-0.5 w-6 shrink-0">{indice + 1}.</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-tinta font-semibold leading-snug">{it.requisito}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded border ${COR_DO_ORGAO[it.orgao] || ''}`}>{siglaDoOrgao(it.orgao, uf)}</span>
                          <span className="text-[11px] text-tinta-2">{it.referencia}</span>
                          {it.ementa && <span className="text-[11px] text-tinta-3">· ementa {it.ementa}</span>}
                          <span className={`text-[11px] font-semibold ${COR_DA_GRAVIDADE[it.gravidade]}`}>· {it.gravidade.toLowerCase()}</span>
                          {it.avulso && <span className="text-[11px] font-bold text-purple-700">· avulso</span>}
                        </div>
                        {it.orgao === 'CBM' && regra && (
                          <p className="text-[11px] text-tinta-3 mt-0.5">
                            {regra.base_legal} · {descreverValorDaRegra(regra)}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setAberto(expandido ? null : it.id)}
                        className="p-1 text-tinta-2"
                        aria-label={expandido ? 'Recolher detalhes' : 'Abrir detalhes'}
                      >
                        {expandido ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <BotaoSituacao ativo={it.situacao === 'CONFORME'} desabilitado={bloqueada} cor="verde" onClick={() => marcar(it, 'CONFORME')}>
                        <CheckCircle2 className="w-4 h-4" /> Conforme
                      </BotaoSituacao>
                      <BotaoSituacao ativo={it.situacao === 'NAO_CONFORME'} desabilitado={bloqueada} cor="vermelho" onClick={() => marcar(it, 'NAO_CONFORME')}>
                        <XCircle className="w-4 h-4" /> Não conforme
                      </BotaoSituacao>
                      <BotaoSituacao ativo={it.situacao === 'NAO_SE_APLICA'} desabilitado={bloqueada} cor="cinza" onClick={() => marcar(it, 'NAO_SE_APLICA')}>
                        <CircleSlash className="w-4 h-4" /> N/A
                      </BotaoSituacao>
                    </div>

                    {it.situacao === 'NAO_CONFORME' && (
                      <div className="flex items-center justify-between gap-2 text-xs bg-superficie rounded-lg border border-red-200 px-3 py-2">
                        <span className="text-tinta-2 truncate">{estimativa.memoria || 'Sem estimativa'}</span>
                        <span className={`font-bold shrink-0 ${estimativa.semRegra ? 'text-amber-700' : 'text-red-700'}`}>
                          {estimativa.semRegra ? 'Sem regra' : emReais(estimativa.valor)}
                        </span>
                      </div>
                    )}

                    {placasDoItem.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-[11px] font-semibold text-tinta-2 flex items-center gap-1">
                          <Signpost className="w-3.5 h-3.5" /> Sinalização exigida {it.situacao === 'NAO_CONFORME' ? '(a instalar)' : '(confira no local)'}
                        </p>
                        <div className="flex gap-1.5 flex-wrap">
                          {placasDoItem.map((codigo) => {
                            const placa = placaPorCodigo(codigo);
                            return (
                              <button
                                key={codigo}
                                type="button"
                                onClick={() => setPlacaAberta({ areaId: area.id, itemId: it.id, codigo })}
                                className="flex items-center gap-1.5 rounded-lg border border-borda bg-superficie pl-1 pr-2 py-1 text-left max-w-[15rem]"
                                title={placa?.titulo || codigo}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={imagemDaPlaca(codigo)} alt="" className="w-7 h-7 object-contain shrink-0" loading="lazy" />
                                <span className="min-w-0">
                                  <span className="block text-[11px] font-bold text-tinta">{codigo}</span>
                                  <span className="block text-[11px] text-tinta-2 truncate">{placa?.titulo || 'Placa fora do catálogo'}</span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {(it.fotos || []).length > 0 && (
                      <div className="flex gap-2 flex-wrap">
                        {it.fotos.map((f) => (
                          <div key={f.id} className="relative">
                            <FotoMiniatura
                              foto={f}
                              aoClicar={(url) =>
                                setFotoAmpliada({ url, areaId: area.id, itemId: it.id, foto: f })
                              }
                            />
                            {f.pendente_envio && (
                              <span className="absolute bottom-1 left-1 text-[11px] font-bold bg-amber-700 text-white rounded px-1">pendente</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {(expandido || it.situacao === 'NAO_CONFORME') && (
                      <div className="space-y-3 border-t border-borda pt-3">
                        <div className="flex gap-2 flex-wrap">
                          <button
                            type="button"
                            disabled={bloqueada || qtdFotos >= MAX_FOTOS_POR_ITEM}
                            onClick={() => pedirFoto(it.id)}
                            className={CLASSE_BOTAO_SECUNDARIO}
                            title={qtdFotos >= MAX_FOTOS_POR_ITEM ? `Limite de ${MAX_FOTOS_POR_ITEM} fotos por item` : undefined}
                          >
                            <Camera className="w-4 h-4" /> Foto ({qtdFotos}/{MAX_FOTOS_POR_ITEM})
                          </button>
                          {!bloqueada && (
                            <button type="button" onClick={() => setEscolhendoPlacas({ areaId: area.id, itemId: it.id })} className={CLASSE_BOTAO_SECUNDARIO}>
                              <Signpost className="w-4 h-4" /> Placas
                            </button>
                          )}
                        </div>
                        <CampoTexto
                          multilinha
                          linhas={2}
                          rotulo="Evidência / observação"
                          valor={it.observacao}
                          placeholder="O que foi encontrado, onde, quantos trabalhadores…"
                          aoSalvar={(v) => alterarItem(area.id, it.id, { observacao: v })}
                        />
                        {it.situacao === 'NAO_CONFORME' && (
                          <DetalhesDaNaoConformidade
                            item={it}
                            tipo={regra?.tipo}
                            fatorReincidencia={regra?.fator_reincidencia || 1}
                            valorReincidencia={regra?.valor_reincidencia}
                            unidade={regra?.unidade}
                            empregadosDoEstabelecimento={inspecao.empregados_padrao}
                            empregadosPadrao={contextoDaArea(contexto, area).empregadosPadrao}
                            patamarPadrao={inspecao.patamar_padrao}
                            bloqueada={bloqueada}
                            alterar={(mudanca) => alterarItem(area.id, it.id, mudanca)}
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {!bloqueada && (
                <button type="button" onClick={() => setNovoAvulso(true)} className={`${CLASSE_BOTAO_SECUNDARIO} w-full`}>
                  <Plus className="w-4 h-4" /> Incluir item fora do modelo nesta área
                </button>
              )}
            </div>
          )}

          <button type="button" onClick={proximaArea} className={`${CLASSE_BOTAO_PRIMARIO} w-full`}>
            {inspecao.areas.findIndex((a) => a.id === area.id) < inspecao.areas.length - 1 ? 'Próxima área' : 'Ir para o resumo'}
          </button>
        </>
      )}

      {aba === 'DADOS' && (
        <div className={`${CLASSE_CARTAO} p-4 space-y-4`}>
          <CampoTexto rotulo="Título da inspeção" valor={inspecao.titulo} aoSalvar={(v) => atualizar((i) => ({ ...i, titulo: v || i.titulo, updated_at: agora() }))} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className={CLASSE_ROTULO}>Data da inspeção</span>
              <input
                type="date"
                disabled={bloqueada}
                value={inspecao.data_inspecao}
                onChange={(e) => e.target.value && atualizar((i) => ({ ...i, data_inspecao: e.target.value, updated_at: agora() }))}
                className={CLASSE_CAMPO}
              />
            </label>
            <label className="block">
              <span className={CLASSE_ROTULO}>Unidade / estabelecimento</span>
              <select
                disabled={bloqueada}
                value={inspecao.unit_id || ''}
                onChange={(e) => atualizar((i) => ({ ...i, unit_id: e.target.value || undefined, updated_at: agora() }))}
                className={CLASSE_CAMPO}
              >
                <option value="">— Empresa inteira —</option>
                {unidades
                  .filter((u) => u.client_id === inspecao.client_id)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="block">
              <span className={CLASSE_ROTULO}>UF do estabelecimento (regras do Corpo de Bombeiros)</span>
              <select
                disabled={bloqueada}
                value={inspecao.uf || ''}
                onChange={(e) => atualizar((i) => ({ ...i, uf: (e.target.value || undefined) as UF | undefined, updated_at: agora() }))}
                className={CLASSE_CAMPO}
              >
                <option value="">— Selecione —</option>
                {UFS.map((u) => (
                  <option key={u.uf} value={u.uf}>
                    {u.uf} — {u.nome}
                    {ufsDosBombeiros(tabela).includes(u.uf) ? '' : ' (sem regra de bombeiros na tabela)'}
                  </option>
                ))}
              </select>
            </label>
            <CampoTexto
              rotulo="Área construída (m²) — usada quando a multa varia pela área"
              tipo="number"
              valor={inspecao.area_construida_m2}
              placeholder="Ex.: 850"
              aoSalvar={(v) => {
                const n = lerNumero(v);
                if (!bloqueada) atualizar((i) => ({ ...i, area_construida_m2: n === undefined ? undefined : Math.max(0, n), updated_at: agora() }));
              }}
            />
            <CampoTexto rotulo="Inspetor" valor={inspecao.inspetor_nome} aoSalvar={(v) => atualizar((i) => ({ ...i, inspetor_nome: v, updated_at: agora() }))} />
            <CampoTexto
              rotulo="Registro profissional do inspetor"
              valor={inspecao.inspetor_registro}
              placeholder="Ex.: MTE 0023487/BA"
              aoSalvar={(v) => atualizar((i) => ({ ...i, inspetor_registro: v, updated_at: agora() }))}
            />
            <CampoTexto
              rotulo="Acompanhante da empresa"
              valor={inspecao.acompanhante_nome}
              aoSalvar={(v) => atualizar((i) => ({ ...i, acompanhante_nome: v, updated_at: agora() }))}
            />
            <CampoTexto
              rotulo="Cargo do acompanhante"
              valor={inspecao.acompanhante_cargo}
              aoSalvar={(v) => atualizar((i) => ({ ...i, acompanhante_cargo: v, updated_at: agora() }))}
            />
          </div>

          <div className="border-t border-borda pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CampoTexto
              rotulo="Empregados expostos por item (padrão)"
              tipo="number"
              valor={inspecao.empregados_padrao}
              aoSalvar={(v) => {
                const n = Math.max(1, Math.round(lerNumero(v) || 1));
                if (!bloqueada) atualizar((i) => ({ ...i, empregados_padrao: n, updated_at: agora() }));
              }}
            />
            <label className="block">
              <span className={CLASSE_ROTULO}>Patamar padrão nas faixas de multa</span>
              <select
                disabled={bloqueada}
                value={inspecao.patamar_padrao}
                onChange={(e) => atualizar((i) => ({ ...i, patamar_padrao: e.target.value as PatamarDaMulta, updated_at: agora() }))}
                className={CLASSE_CAMPO}
              >
                {(Object.keys(ROTULO_DO_PATAMAR) as PatamarDaMulta[]).map((p) => (
                  <option key={p} value={p}>
                    {ROTULO_DO_PATAMAR[p]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className={CLASSE_ROTULO}>Tabela de multas</span>
              <select
                disabled={bloqueada}
                value={inspecao.tabela_escolhida_id || ''}
                onChange={(e) => atualizar((i) => ({ ...i, tabela_escolhida_id: e.target.value || undefined, updated_at: agora() }))}
                className={CLASSE_CAMPO}
              >
                <option value="">Automática — a vigente na data da inspeção</option>
                {tabelasPublicadas(tabelas).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome} · versão {t.versao} (desde {t.vigencia_inicio.split('-').reverse().join('/')})
                  </option>
                ))}
              </select>
              <span className="text-[11px] text-tinta-2 mt-1 block">
                Em uso: {tabela ? `${tabela.nome}, versão ${tabela.versao}` : 'nenhuma'}
              </span>
            </label>
          </div>

          <div className="border-t border-borda pt-4 space-y-2">
            <span className={CLASSE_ROTULO}>Localização da vistoria</span>
            <div className="flex items-center gap-3 flex-wrap">
              <button type="button" disabled={obtendoGps || bloqueada} onClick={registrarLocal} className={CLASSE_BOTAO_SECUNDARIO}>
                <MapPin className="w-4 h-4" /> {obtendoGps ? 'Obtendo…' : inspecao.localizacao ? 'Registrar de novo' : 'Registrar GPS'}
              </button>
              {inspecao.localizacao && (
                <span className="text-xs text-tinta-2">
                  {inspecao.localizacao.latitude.toFixed(6)}, {inspecao.localizacao.longitude.toFixed(6)} · {descreverPrecisao(inspecao.localizacao.precisaoMetros)}
                </span>
              )}
            </div>
          </div>

          <CampoTexto
            multilinha
            rotulo="Observações gerais"
            valor={inspecao.observacoes_gerais}
            aoSalvar={(v) => atualizar((i) => ({ ...i, observacoes_gerais: v, updated_at: agora() }))}
          />
          <CampoTexto
            multilinha
            linhas={4}
            rotulo="Conclusão do inspetor (vai para o relatório)"
            valor={inspecao.conclusao}
            aoSalvar={(v) => atualizar((i) => ({ ...i, conclusao: v, updated_at: agora() }))}
          />
        </div>
      )}

      {aba === 'RESUMO' && (
        <div className="space-y-4">
          <div className={`${CLASSE_CARTAO} p-4 space-y-3`}>
            <h3 className="text-sm font-bold text-tinta flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-teal-700" /> Exposição estimada por órgão
            </h3>
            <div className="divide-y divide-borda">
              {orgaosDaInspecao(inspecao).map((o) => (
                <div key={o} className="flex items-center justify-between py-2 text-sm">
                  <span className="text-tinta">{rotuloDoOrgao(o, uf)}</span>
                  <span className="text-right">
                    <span className="font-bold text-tinta">{emReais(resumo.porOrgao[o].valor)}</span>
                    <span className="block text-[11px] text-tinta-2">{resumo.porOrgao[o].naoConformes} não conforme(s)</span>
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between py-2 text-sm">
                <span className="font-bold text-tinta">Total</span>
                <span className="text-right">
                  <span className="font-bold text-red-700">{emReais(resumo.valorTotal)}</span>
                  <span className="block text-[11px] text-tinta-2">com reduções por pagamento antecipado: {emReais(resumo.valorComDesconto)}</span>
                </span>
              </div>
            </div>
          </div>

          <div className={`${CLASSE_CARTAO} p-4 space-y-2`}>
            <h3 className="text-sm font-bold text-tinta">Não conformidades (maior multa primeiro)</h3>
            {resumo.itensNaoConformes.length === 0 ? (
              <p className="text-xs text-tinta-2">Nenhum item marcado como não conforme.</p>
            ) : (
              <ul className="divide-y divide-borda">
                {resumo.itensNaoConformes.map((nc) => (
                  <li key={nc.item.id} className="py-2 flex items-start justify-between gap-3">
                    <button
                      type="button"
                      className="text-left min-w-0"
                      onClick={() => {
                        setAba('CHECKLIST');
                        irParaArea(nc.areaId, nc.item.id);
                      }}
                    >
                      <span className="block text-sm text-tinta font-semibold">{nc.item.requisito}</span>
                      <span className="block text-[11px] text-tinta-2">
                        {nc.areaNome} · {siglaDoOrgao(nc.item.orgao, uf)} · {nc.item.referencia} · {(nc.item.fotos || []).length} foto(s)
                      </span>
                    </button>
                    <span className={`text-sm font-bold shrink-0 ${nc.estimativa.semRegra ? 'text-amber-700' : 'text-red-700'}`}>
                      {nc.estimativa.semRegra ? 'Sem regra' : emReais(nc.estimativa.valor)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {resumo.naoConformesSemFoto > 0 && (
              <p className="text-xs text-amber-700 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> {resumo.naoConformesSemFoto} não conformidade(s) sem foto. O relatório fica mais forte com evidência.
              </p>
            )}
          </div>

          <div className={`${CLASSE_CARTAO} p-4 space-y-3`}>
            {!bloqueada && pendencias.length > 0 && (
              <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 space-y-1">
                <p className="font-bold">Para concluir:</p>
                <ul className="list-disc pl-4">
                  {pendencias.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {bloqueada ? (
                <button type="button" onClick={reabrir} className={CLASSE_BOTAO_SECUNDARIO}>
                  <Unlock className="w-4 h-4" /> Reabrir para edição
                </button>
              ) : (
                <button type="button" onClick={concluir} disabled={pendencias.length > 0} className={CLASSE_BOTAO_PRIMARIO}>
                  <Lock className="w-4 h-4" /> Concluir e fixar valores
                </button>
              )}
              <button type="button" onClick={() => aoGerarRelatorio(inspecao)} disabled={gerandoRelatorio} className={bloqueada ? CLASSE_BOTAO_PRIMARIO : CLASSE_BOTAO_SECUNDARIO}>
                <FileText className="w-4 h-4" /> {gerandoRelatorio ? 'Gerando PDF…' : bloqueada ? 'Gerar relatório (PDF)' : 'Prévia do relatório (PDF)'}
              </button>
            </div>
            {!bloqueada && (
              <p className="text-[11px] text-tinta-2">
                A prévia sai marcada como minuta. O relatório final é o da inspeção concluída, com a tabela de multas fixada.
              </p>
            )}
          </div>
        </div>
      )}

      {fotoAmpliada && (
        <Modal titulo="Foto" aoFechar={() => setFotoAmpliada(null)} largura="60rem">
          <div className="space-y-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={fotoAmpliada.url} alt="Foto ampliada" className="w-full h-auto rounded-lg" />
            {!bloqueada && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={async () => {
                    const alvo = fotoAmpliada;
                    setFotoAmpliada(null);
                    await removerFoto(alvo.areaId, alvo.itemId, alvo.foto);
                  }}
                  className="flex items-center gap-2 px-4 py-3 rounded-lg border-2 border-rose-200 text-rose-700 text-[13px] font-bold hover:bg-rose-50 hover:border-rose-300 transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                  Excluir esta foto
                </button>
              </div>
            )}
          </div>
        </Modal>
      )}

      {placaAberta && (() => {
        const placa = placaPorCodigo(placaAberta.codigo);
        return (
          <Modal titulo={`Placa ${placaAberta.codigo}`} aoFechar={() => setPlacaAberta(null)} largura="26rem">
            <div className="space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imagemDaPlaca(placaAberta.codigo)} alt={placa?.titulo || placaAberta.codigo} className="w-full max-w-[16rem] mx-auto h-auto" />
              <div className="text-sm text-tinta">
                <p className="font-bold">{placa?.titulo || 'Placa fora do catálogo'}</p>
                {placa && (
                  <p className="text-xs text-tinta-2">
                    {placa.categoria} · tamanho recomendado {placa.tamanho}
                  </p>
                )}
              </div>
              <p className="text-[11px] text-tinta-2">
                A imagem é ilustrativa, do projeto de sinalização. Vale a placa instalada no local, com o mesmo pictograma e a mesma mensagem.
              </p>
              {!bloqueada && (
                <button
                  type="button"
                  className={`${CLASSE_BOTAO_SECUNDARIO} w-full text-red-700`}
                  onClick={() => {
                    const { areaId: aId, itemId, codigo } = placaAberta;
                    alterarItem(aId, itemId, (it) => ({ ...it, placas: (it.placas || []).filter((c) => c !== codigo) }));
                    setPlacaAberta(null);
                  }}
                >
                  <Trash2 className="w-4 h-4" /> Tirar esta placa do item
                </button>
              )}
            </div>
          </Modal>
        );
      })()}

      {escolhendoPlacas && (() => {
        const itemAlvo = inspecao.areas.find((a) => a.id === escolhendoPlacas.areaId)?.itens.find((i) => i.id === escolhendoPlacas.itemId);
        if (!itemAlvo) return null;
        return (
          <EscolherPlacasModal
            selecionadas={itemAlvo.placas || []}
            aoFechar={() => setEscolhendoPlacas(null)}
            aoSalvar={(codigos) => {
              alterarItem(escolhendoPlacas.areaId, escolhendoPlacas.itemId, { placas: codigos });
              setEscolhendoPlacas(null);
            }}
          />
        );
      })()}

      {novoAvulso && (
        <ItemAvulsoModal
          tabela={tabela}
          uf={uf}
          aoFechar={() => setNovoAvulso(false)}
          aoIncluir={(item) => {
            alterarArea(area.id, (a) => ({ ...a, itens: [...a.itens, item] }));
            setNovoAvulso(false);
            setAberto(item.id);
          }}
        />
      )}
    </div>
  );
}

function BotaoSituacao({
  ativo,
  desabilitado,
  cor,
  onClick,
  children,
}: {
  ativo: boolean;
  desabilitado: boolean;
  cor: 'verde' | 'vermelho' | 'cinza';
  onClick: () => void;
  children: React.ReactNode;
}) {
  const ativoCor =
    cor === 'verde' ? 'bg-marca-escura text-white border-marca-escura' : cor === 'vermelho' ? 'bg-red-600 text-white border-red-600' : 'bg-slate-700 text-white border-slate-700';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={desabilitado}
      aria-pressed={ativo}
      className={`min-h-[44px] text-xs font-bold rounded-lg border flex items-center justify-center gap-1 px-1 ${
        ativo ? ativoCor : 'bg-superficie-2 text-tinta-2 border-borda'
      } disabled:opacity-70`}
    >
      {children}
    </button>
  );
}

function DetalhesDaNaoConformidade({
  item,
  tipo,
  fatorReincidencia,
  valorReincidencia,
  unidade,
  empregadosDoEstabelecimento,
  empregadosPadrao,
  patamarPadrao,
  bloqueada,
  alterar,
}: {
  item: ItemInspecionado;
  tipo?: string;
  fatorReincidencia: number;
  valorReincidencia?: number;
  unidade?: string;
  empregadosDoEstabelecimento: number;
  empregadosPadrao: number;
  patamarPadrao: PatamarDaMulta;
  bloqueada: boolean;
  alterar: (m: Partial<ItemInspecionado>) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {tipo === 'POR_EMPREGADO' && (
        <CampoTexto
          rotulo={`Empregados expostos (padrão: ${empregadosPadrao})`}
          tipo="number"
          valor={item.empregados_expostos}
          aoSalvar={(v) => {
            const n = lerNumero(v);
            alterar({ empregados_expostos: n === undefined ? undefined : Math.max(1, Math.round(n)) });
          }}
        />
      )}
      {tipo === 'POR_AREA' && (
        <p className="text-[11px] text-tinta-2 sm:col-span-2">
          A multa desta UF varia pela área construída: informe a área na aba Dados.
        </p>
      )}
      {tipo === 'FAIXA_POR_EMPREGADOS' && (
        <p className="text-[11px] text-tinta-2 sm:col-span-2">
          NR-28: a faixa da multa sai do número de empregados do estabelecimento ({empregadosDoEstabelecimento}, aba Dados), não dos expostos. O
          patamar escolhe o valor dentro da faixa.
        </p>
      )}
      {(tipo === 'FAIXA' || tipo === 'FAIXA_POR_EMPREGADOS') && (
        <label className="block">
          <span className={CLASSE_ROTULO}>Patamar da multa</span>
          <select
            disabled={bloqueada}
            value={item.patamar || ''}
            onChange={(e) => alterar({ patamar: (e.target.value || undefined) as PatamarDaMulta | undefined })}
            className={CLASSE_CAMPO}
          >
            <option value="">Padrão da inspeção ({ROTULO_DO_PATAMAR[patamarPadrao].toLowerCase()})</option>
            {(Object.keys(ROTULO_DO_PATAMAR) as PatamarDaMulta[]).map((p) => (
              <option key={p} value={p}>
                {ROTULO_DO_PATAMAR[p]}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="flex items-center gap-2 text-xs font-semibold text-tinta-2 sm:pt-6">
        <input type="checkbox" disabled={bloqueada} checked={Boolean(item.reincidente)} onChange={(e) => alterar({ reincidente: e.target.checked })} />
        Reincidente{' '}
        {tipo === 'FAIXA_POR_EMPREGADOS' && valorReincidencia
          ? `(valor máximo: ${valorReincidencia.toLocaleString('pt-BR')} ${unidade || 'R$'})`
          : fatorReincidencia > 1
            ? `(multa × ${fatorReincidencia})`
            : '(a regra não agrava o valor)'}
      </label>
      <CampoTexto
        rotulo="Valor arbitrado (R$), se já houver auto"
        valor={item.valor_arbitrado !== undefined ? String(item.valor_arbitrado).replace('.', ',') : ''}
        placeholder="Deixe em branco para estimar"
        aoSalvar={(v) => alterar({ valor_arbitrado: lerNumero(v) })}
      />
      <div className="sm:col-span-2">
        <CampoTexto
          multilinha
          linhas={2}
          rotulo="Ação corretiva"
          valor={item.acao_corretiva ?? item.acao_sugerida}
          aoSalvar={(v) => alterar({ acao_corretiva: v })}
        />
      </div>
      <CampoTexto rotulo="Prazo" tipo="date" valor={item.prazo} aoSalvar={(v) => alterar({ prazo: v || undefined })} />
      <CampoTexto rotulo="Responsável" valor={item.responsavel} aoSalvar={(v) => alterar({ responsavel: v })} />
    </div>
  );
}

function ItemAvulsoModal({
  tabela,
  uf,
  aoFechar,
  aoIncluir,
}: {
  tabela: { regras: TabelaDeMultas['regras'] } | null;
  uf?: string;
  aoFechar: () => void;
  aoIncluir: (item: ItemInspecionado) => void;
}) {
  // Uma opcao por codigo: a regra da UF da inspecao, ou a nacional.
  const regras = (tabela?.regras || []).filter((r) => !r.uf || r.uf === uf);
  const [requisito, setRequisito] = useState('');
  const [referencia, setReferencia] = useState('');
  const [codigo, setCodigo] = useState(regras[0]?.codigo || '');
  const [acao, setAcao] = useState('');
  const regra = regras.find((r) => r.codigo === codigo);

  return (
    <Modal titulo="Incluir item fora do modelo" aoFechar={aoFechar}>
      <div className="space-y-3">
        <label className="block">
          <span className={CLASSE_ROTULO}>Requisito verificado</span>
          <textarea value={requisito} onChange={(e) => setRequisito(e.target.value)} rows={2} className={CLASSE_CAMPO} />
        </label>
        <label className="block">
          <span className={CLASSE_ROTULO}>Item da norma ou artigo</span>
          <input value={referencia} onChange={(e) => setReferencia(e.target.value)} className={CLASSE_CAMPO} placeholder="Ex.: 31.12.20" />
        </label>
        <label className="block">
          <span className={CLASSE_ROTULO}>Regra de multa</span>
          <select value={codigo} onChange={(e) => setCodigo(e.target.value)} className={CLASSE_CAMPO}>
            {regras.map((r) => (
              <option key={r.codigo} value={r.codigo}>
                {siglaDoOrgao(r.orgao, r.uf)} · {r.descricao}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={CLASSE_ROTULO}>Ação corretiva sugerida</span>
          <input value={acao} onChange={(e) => setAcao(e.target.value)} className={CLASSE_CAMPO} />
        </label>
        <button
          type="button"
          disabled={!requisito.trim() || !regra}
          className={`${CLASSE_BOTAO_PRIMARIO} w-full`}
          onClick={() =>
            regra &&
            aoIncluir({
              id: novoId('avulso'),
              requisito: requisito.trim(),
              referencia: referencia.trim() || regra.base_legal,
              orgao: regra.orgao,
              codigo_regra: regra.codigo,
              acao_sugerida: acao.trim(),
              gravidade: 'MEDIA',
              situacao: 'NAO_AVALIADO',
              fotos: [],
              avulso: true,
            })
          }
        >
          Incluir
        </button>
      </div>
    </Modal>
  );
}

