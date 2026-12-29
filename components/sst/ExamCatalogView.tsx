'use client';

/**
 * Catálogo de exames (tela 075).
 *
 * Cadastro-mestre dos PADRÕES de exame da equipe: periodicidade e tipos
 * (ADM, DEM, RET, PER, MRO). Fica na seção Engenharia SST, sem papéis
 * próprios — como o catálogo de riscos (070) — porque é configuração
 * técnica, não resultado clínico (esse é a tela 160, ADMIN/SAUDE).
 *
 * O catálogo nasce VAZIO: nenhum exame é inventado no código. Item entra
 * pelo cadastro manual ou pelo botão "Importar exames já usados", que copia
 * o que já existe nos protocolos da matriz (aba 220, inclusive modelos) e
 * nos exames sugeridos do catálogo de riscos, deduplicando por código da
 * Tabela 27 (sem código, por nome). Nada é apagado nem alterado na origem.
 *
 * Relação com a matriz: ao criar um protocolo, o padrão é copiado
 * (snapshot). Editar o catálogo depois NÃO altera protocolos já criados.
 */

import React, { useMemo, useState } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { Botao, CabecalhoDePagina } from '@/components/ui/CabecalhoDePagina';
import type { ExamCatalogItem, ExamMandatoryStandard, ExamTrigger } from '@/types';
import { SeletorTabela27 } from './SeletorTabela27';
import { codigoExisteNaTabela27, consultarProcedimento } from '@/lib/tabela27';
import { PROCEDIMENTOS_QUE_EXIGEM_JUSTIFICATIVA, PROCEDIMENTOS_VEDADOS, procedimentoVedado } from '@/lib/pcmso';
import {
  planejarImportacaoDeExames,
  rotuloDaPeriodicidade,
  SIGLA_DO_TIPO,
  TIPOS_DE_EXAME,
  triggersCanonicos,
  type PlanoDeImportacaoDeExames,
} from '@/lib/catalogoDeExames';
import {
  CalendarClock,
  Download,
  Edit3,
  Info,
  Plus,
  Power,
  PowerOff,
  Search,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';

interface ExamCatalogViewProps {
  onNavigate?: (view: string) => void;
}

const TAMANHO_DA_PAGINA = 50;

const ROTULO_DA_ORIGEM: Record<string, string> = {
  MANUAL: 'Cadastrado aqui',
  IMPORTADO_PROTOCOLO: 'Importado da matriz (220)',
  IMPORTADO_CATALOGO_RISCOS: 'Importado do catálogo de riscos (070)',
};

const NORMAS: Array<{ valor: ExamMandatoryStandard; rotulo: string }> = [
  { valor: 'NR-07', rotulo: 'NR-07 (exame clínico e Anexos I a V)' },
  { valor: 'NR-35', rotulo: 'NR-35 (aptidão para trabalho em altura, 35.4.4)' },
  { valor: 'NR-33', rotulo: 'NR-33 (aptidão para espaço confinado, 33.5.19)' },
  { valor: 'NR-10', rotulo: 'NR-10 (exame para intervir em instalações elétricas)' },
  { valor: 'NR-11', rotulo: 'NR-11 (revalidação do cartão de operador, 11.1.6.1)' },
  { valor: 'NR-15', rotulo: 'NR-15 (Anexos 6, 12 e 13-A)' },
  { valor: 'CRITERIO_MEDICO', rotulo: 'A critério do médico (subitem 7.5.18: exige justificativa)' },
];

/** Busca sem acento, multi-termo, como no catálogo de riscos. */
const paraBusca = (t: unknown) =>
  String(t ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

interface FormularioDoExame {
  name: string;
  exam_code_table_27: string;
  /** 'PCMSO' grava null; 'FIXA' grava valor x unidade, em meses. */
  periodicidadeModo: 'PCMSO' | 'FIXA';
  periodicidadeValor: string;
  periodicidadeUnidade: 'MESES' | 'ANOS';
  triggers: ExamTrigger[];
  mandatory_by_standard: '' | ExamMandatoryStandard;
  preparation_instructions: string;
  technical_justification: string;
}

const FORMULARIO_VAZIO: FormularioDoExame = {
  name: '',
  exam_code_table_27: '',
  // Sem periodicidade inventada: nasce "conforme o PCMSO" (null) e só vira
  // número se a equipe escolher periodicidade fixa e digitar o valor.
  periodicidadeModo: 'PCMSO',
  periodicidadeValor: '',
  periodicidadeUnidade: 'MESES',
  triggers: [],
  mandatory_by_standard: '',
  preparation_instructions: '',
  technical_justification: '',
};

export const ExamCatalogView: React.FC<ExamCatalogViewProps> = () => {
  const {
    examCatalog,
    examProtocols,
    occupationalRisksCatalog,
    addExamCatalogItem,
    updateExamCatalogItem,
    deleteExamCatalogItem,
    importExamCatalogItems,
  } = usePrevSafe();

  const [busca, setBusca] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState<ExamTrigger | 'ALL'>('ALL');
  const [situacaoFiltro, setSituacaoFiltro] = useState<'ACTIVE' | 'INACTIVE' | 'ALL'>('ACTIVE');
  const [visiveis, setVisiveis] = useState(TAMANHO_DA_PAGINA);

  const [formAberto, setFormAberto] = useState(false);
  const [editando, setEditando] = useState<ExamCatalogItem | null>(null);
  const [form, setForm] = useState<FormularioDoExame>(FORMULARIO_VAZIO);
  const [erroDoForm, setErroDoForm] = useState<string | null>(null);

  const [excluindo, setExcluindo] = useState<ExamCatalogItem | null>(null);
  const [planoDeImportacao, setPlanoDeImportacao] = useState<PlanoDeImportacaoDeExames | null>(null);
  const [relatorioDaImportacao, setRelatorioDaImportacao] = useState<string | null>(null);

  const totais = useMemo(
    () => ({
      ativos: examCatalog.filter((i) => i.status !== 'INACTIVE').length,
      inativos: examCatalog.filter((i) => i.status === 'INACTIVE').length,
    }),
    [examCatalog]
  );

  const filtrados = useMemo(() => {
    const termos = paraBusca(busca).split(/\s+/).filter(Boolean);
    return examCatalog
      .filter((item) => {
        if (situacaoFiltro === 'ACTIVE' && item.status === 'INACTIVE') return false;
        if (situacaoFiltro === 'INACTIVE' && item.status !== 'INACTIVE') return false;
        if (tipoFiltro !== 'ALL' && !triggersCanonicos(item.triggers).includes(tipoFiltro)) return false;
        if (termos.length === 0) return true;
        const oficial = item.exam_code_table_27
          ? consultarProcedimento(item.exam_code_table_27)?.nome ?? ''
          : '';
        const texto = paraBusca(
          [
            item.name,
            item.exam_code_table_27 ?? '',
            oficial,
            item.mandatory_by_standard ?? '',
            item.preparation_instructions ?? '',
            item.technical_justification ?? '',
            triggersCanonicos(item.triggers).map((t) => SIGLA_DO_TIPO[t]).join(' '),
          ].join(' ')
        );
        return termos.every((termo) => texto.includes(termo));
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [examCatalog, busca, tipoFiltro, situacaoFiltro]);

  const abrirNovo = () => {
    setEditando(null);
    setForm(FORMULARIO_VAZIO);
    setErroDoForm(null);
    setFormAberto(true);
  };

  const abrirEdicao = (item: ExamCatalogItem) => {
    setEditando(item);
    setForm({
      name: item.name,
      exam_code_table_27: item.exam_code_table_27 ?? '',
      periodicidadeModo: item.periodicity_months ? 'FIXA' : 'PCMSO',
      periodicidadeValor: item.periodicity_months ? String(item.periodicity_months) : '',
      periodicidadeUnidade: 'MESES',
      triggers: triggersCanonicos(item.triggers),
      mandatory_by_standard: item.mandatory_by_standard ?? '',
      preparation_instructions: item.preparation_instructions ?? '',
      technical_justification: item.technical_justification ?? '',
    });
    setErroDoForm(null);
    setFormAberto(true);
  };

  const alternarTipo = (valor: ExamTrigger) =>
    setForm((atual) => ({
      ...atual,
      triggers: atual.triggers.includes(valor)
        ? atual.triggers.filter((t) => t !== valor)
        : triggersCanonicos([...atual.triggers, valor]),
    }));

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    const nome = form.name.trim();
    if (!nome) {
      setErroDoForm('Informe o nome do exame.');
      return;
    }
    const codigo = form.exam_code_table_27.trim();
    if (codigo && !codigoExisteNaTabela27(codigo)) {
      setErroDoForm(
        `O código ${codigo} não consta na Tabela 27. Escolha o procedimento na lista ou deixe o código vazio.`
      );
      return;
    }
    // Mesmo veto da matriz: HIV e gravidez não integram exame ocupacional,
    // nem como padrão de catálogo (lib/pcmso.ts).
    const vedado = codigo ? procedimentoVedado(codigo) : null;
    if (vedado) {
      setErroDoForm(
        `Este exame não pode entrar no catálogo: ${vedado.motivo} é vedado em exame ocupacional (${vedado.fonte}).`
      );
      return;
    }
    if (form.triggers.length === 0) {
      setErroDoForm('Marque ao menos um tipo (ADM, DEM, RET, PER ou MRO).');
      return;
    }
    let periodicidade: number | null = null;
    if (form.periodicidadeModo === 'FIXA') {
      const valor = Number(form.periodicidadeValor.replace(',', '.'));
      if (!Number.isFinite(valor) || valor <= 0) {
        setErroDoForm('Informe a periodicidade (número maior que zero) ou escolha "Conforme o PCMSO".');
        return;
      }
      periodicidade = Math.round(form.periodicidadeUnidade === 'ANOS' ? valor * 12 : valor);
      if (periodicidade <= 0) {
        setErroDoForm('A periodicidade precisa ser de pelo menos 1 mês.');
        return;
      }
    }
    const justificativa = form.technical_justification.trim();
    const especial = codigo ? PROCEDIMENTOS_QUE_EXIGEM_JUSTIFICATIVA[codigo] : undefined;
    if (especial && !justificativa) {
      setErroDoForm(
        `Este exame exige justificativa técnica: ${especial.motivo} (${especial.fonte}). Só cabe relacionado aos riscos classificados no PGR (subitem 7.5.18 da NR-07).`
      );
      return;
    }
    if (form.mandatory_by_standard === 'CRITERIO_MEDICO' && !justificativa) {
      setErroDoForm(
        'Exame a critério do médico precisa de justificativa técnica (subitem 7.5.18 da NR-07).'
      );
      return;
    }
    // Código repetido entre ativos: avisa e deixa decidir, como no catálogo
    // de riscos. O mesmo código pode ser padrão de dois nomes (ex.: ênfases
    // diferentes), mas não por acidente.
    if (codigo) {
      const repetido = examCatalog.find(
        (i) =>
          i.id !== editando?.id &&
          i.status !== 'INACTIVE' &&
          (i.exam_code_table_27 ?? '') === codigo
      );
      if (
        repetido &&
        !window.confirm(
          `O código ${codigo} já está no exame ativo "${repetido.name}". Salvar mesmo assim, com o código repetido?`
        )
      ) {
        return;
      }
    }

    const dados = {
      name: nome,
      exam_code_table_27: codigo || undefined,
      periodicity_months: periodicidade,
      triggers: triggersCanonicos(form.triggers),
      mandatory_by_standard: form.mandatory_by_standard || undefined,
      preparation_instructions: form.preparation_instructions.trim() || undefined,
      technical_justification: justificativa || undefined,
    };
    if (editando) {
      updateExamCatalogItem(editando.id, dados);
    } else {
      addExamCatalogItem({ ...dados, status: 'ACTIVE', origin: 'MANUAL' });
    }
    setFormAberto(false);
  };

  const abrirImportacao = () => {
    setRelatorioDaImportacao(null);
    setPlanoDeImportacao(
      planejarImportacaoDeExames({
        catalogo: examCatalog,
        protocolos: examProtocols,
        catalogoDeRiscos: occupationalRisksCatalog,
        codigosVedados: Object.keys(PROCEDIMENTOS_VEDADOS),
      })
    );
  };

  const confirmarImportacao = () => {
    if (!planoDeImportacao) return;
    const criados = importExamCatalogItems(planoDeImportacao.novos);
    const p = planoDeImportacao.pulados;
    const pulados = p.jaNoCatalogo + p.duplicadosNaOrigem + p.inativos + p.semNome + p.vedados;
    setRelatorioDaImportacao(
      `Importação concluída: ${criados.length} exame(s) criado(s) no catálogo e ${pulados} pulado(s) ` +
        `(${p.jaNoCatalogo} já no catálogo, ${p.duplicadosNaOrigem} repetidos na origem, ` +
        `${p.inativos} de protocolo/risco desativado, ${p.semNome} sem nome, ${p.vedados} vedados). ` +
        'Nada foi apagado nem alterado na matriz ou no catálogo de riscos.'
    );
    setPlanoDeImportacao(null);
  };

  const oficialDoCodigo = form.exam_code_table_27
    ? consultarProcedimento(form.exam_code_table_27)
    : null;

  return (
    <div className="space-y-4">
      <CabecalhoDePagina
        eyebrow="075 · Engenharia SST · Tabela 27 do eSocial e NR-07"
        titulo="Catálogo de exames"
        subtitulo={
          <>
            Padrões de exame da equipe: periodicidade e tipos (ADM, DEM, RET, PER, MRO) para
            pré-preencher novos protocolos da matriz do PCMSO (220). Editar aqui não altera
            protocolos já criados.
            {`  ${totais.ativos} ativos${totais.inativos > 0 ? `, ${totais.inativos} inativos` : ''}.`}
          </>
        }
        acoes={
          <>
            <Botao id="btn-add-exam-catalog" variante="primario" icone={Plus} onClick={abrirNovo}>
              Novo exame
            </Botao>
            <Botao
              id="btn-import-exam-catalog"
              icone={Download}
              onClick={abrirImportacao}
              title="Criar itens a partir dos protocolos da matriz e dos exames sugeridos do catálogo de riscos"
            >
              Importar exames já usados
            </Botao>
          </>
        }
      />

      <div className="rounded-xl border border-borda bg-superficie p-3 text-[11px] text-tinta-2 flex items-start gap-2">
        <Info className="w-3.5 h-3.5 shrink-0 mt-px" />
        <span>
          O catálogo nasce vazio, sem exame inventado. RET é o retorno ao trabalho
          (RETORNO_TRABALHO, tpExameOcup 2) e MRO é a mudança de risco ocupacional
          (MUDANCA_RISCO, tpExameOcup 3); o resto do sistema abrevia os mesmos tipos como RT e MR.
        </span>
      </div>

      {relatorioDaImportacao && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-800 flex items-start justify-between gap-3">
          <span>{relatorioDaImportacao}</span>
          <button type="button" onClick={() => setRelatorioDaImportacao(null)} className="shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="bg-superficie rounded-xl border border-borda shadow-sm p-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-tinta-2 pointer-events-none" />
          <input
            type="text"
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setVisiveis(TAMANHO_DA_PAGINA);
            }}
            placeholder="Buscar por nome, código da Tabela 27, norma ou tipo (ADM, PER...)"
            className="w-full bg-fundo border border-borda rounded-lg pl-8 pr-2.5 py-2 text-xs text-tinta placeholder-tinta-3 focus:outline-none focus:border-teal-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTipoFiltro('ALL')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              tipoFiltro === 'ALL'
                ? 'bg-marca-escura text-white border-marca-escura'
                : 'bg-fundo text-tinta-2 border-borda'
            }`}
          >
            Todos os tipos
          </button>
          {TIPOS_DE_EXAME.map((tipo) => (
            <button
              key={tipo.valor}
              type="button"
              title={`${tipo.rotulo} (${tipo.valor}, tpExameOcup ${tipo.tpExameOcup})`}
              onClick={() => setTipoFiltro(tipoFiltro === tipo.valor ? 'ALL' : tipo.valor)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                tipoFiltro === tipo.valor
                  ? 'bg-marca-escura text-white border-marca-escura'
                  : 'bg-fundo text-tinta-2 border-borda'
              }`}
            >
              {tipo.sigla}
            </button>
          ))}
          <select
            value={situacaoFiltro}
            onChange={(e) => setSituacaoFiltro(e.target.value as typeof situacaoFiltro)}
            className="ml-auto bg-fundo border border-borda rounded-lg px-2.5 py-1.5 text-[11px] text-tinta focus:outline-none focus:border-teal-500"
          >
            <option value="ACTIVE">Ativos</option>
            <option value="INACTIVE">Inativos</option>
            <option value="ALL">Todos</option>
          </select>
        </div>
      </div>

      {examCatalog.length === 0 ? (
        <div className="bg-superficie rounded-xl border border-borda shadow-sm p-8 text-center space-y-3">
          <Stethoscope className="w-8 h-8 mx-auto text-tinta-2" />
          <p className="text-sm font-bold text-tinta">Nenhum exame no catálogo ainda</p>
          <p className="text-xs text-tinta-2 max-w-md mx-auto">
            Cadastre o primeiro padrão ou importe os exames que já existem nos protocolos da
            matriz (220) e nas sugestões do catálogo de riscos (070). A importação mostra antes
            quantos serão criados e quantos serão pulados.
          </p>
          <div className="flex justify-center gap-2">
            <Botao variante="primario" icone={Plus} onClick={abrirNovo}>
              Novo exame
            </Botao>
            <Botao icone={Download} onClick={abrirImportacao}>
              Importar exames já usados
            </Botao>
          </div>
        </div>
      ) : filtrados.length === 0 ? (
        <div className="bg-superficie rounded-xl border border-borda shadow-sm p-8 text-center text-xs text-tinta-2">
          Nenhum exame passa pela busca e pelos filtros.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {filtrados.slice(0, visiveis).map((item) => {
              const inativo = item.status === 'INACTIVE';
              const oficial = item.exam_code_table_27
                ? consultarProcedimento(item.exam_code_table_27)
                : null;
              return (
                <div
                  key={item.id}
                  className={`bg-superficie rounded-xl border border-borda shadow-sm p-4 space-y-2 ${inativo ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-tinta">{item.name}</p>
                    {inativo && (
                      <span className="shrink-0 px-1.5 py-0.5 rounded bg-superficie-3 text-tinta-2 text-[10px] font-bold">
                        INATIVO
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-tinta-2">
                    {item.exam_code_table_27 ? (
                      <>
                        <span className="font-mono text-teal-700">{item.exam_code_table_27}</span>
                        {oficial && oficial.nome !== item.name ? ` · ${oficial.nome}` : ' · Tabela 27'}
                      </>
                    ) : (
                      'Sem código da Tabela 27'
                    )}
                  </p>
                  <p className="text-[11px] text-tinta-2 flex items-center gap-1">
                    <CalendarClock className="w-3.5 h-3.5" />
                    {rotuloDaPeriodicidade(item.periodicity_months)}
                    {item.periodicity_months ? ` (${item.periodicity_months} meses)` : ''}
                    {item.mandatory_by_standard ? ` · ${item.mandatory_by_standard}` : ''}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {triggersCanonicos(item.triggers).length === 0 ? (
                      <span className="text-[11px] text-tinta-2">Sem tipos definidos</span>
                    ) : (
                      triggersCanonicos(item.triggers).map((t) => (
                        <span
                          key={t}
                          className="px-1.5 py-0.5 rounded bg-superficie-2 border border-borda text-[10px] font-bold text-tinta-2"
                        >
                          {SIGLA_DO_TIPO[t]}
                        </span>
                      ))
                    )}
                  </div>
                  {item.preparation_instructions && (
                    <p className="text-[11px] text-tinta-2 line-clamp-2">
                      Preparo: {item.preparation_instructions}
                    </p>
                  )}
                  {item.technical_justification && (
                    <p className="text-[11px] text-tinta-2 line-clamp-2">
                      Justificativa: {item.technical_justification}
                    </p>
                  )}
                  <p className="text-[10px] text-tinta-3">
                    {ROTULO_DA_ORIGEM[item.origin ?? 'MANUAL'] ?? 'Cadastrado aqui'}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-borda">
                    <button
                      type="button"
                      onClick={() => abrirEdicao(item)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-superficie-2 hover:bg-superficie-3 text-[11px] font-semibold text-tinta"
                    >
                      <Edit3 className="w-3 h-3" /> Alterar
                    </button>
                    {inativo ? (
                      <button
                        type="button"
                        onClick={() => updateExamCatalogItem(item.id, { status: 'ACTIVE' })}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-superficie-2 hover:bg-superficie-3 text-[11px] font-semibold text-tinta"
                      >
                        <Power className="w-3 h-3" /> Reativar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateExamCatalogItem(item.id, { status: 'INACTIVE' })}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-superficie-2 hover:bg-superficie-3 text-[11px] font-semibold text-tinta"
                      >
                        <PowerOff className="w-3 h-3" /> Desativar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setExcluindo(item)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-superficie-2 hover:bg-rose-100 text-[11px] font-semibold text-rose-700"
                    >
                      <Trash2 className="w-3 h-3" /> Excluir
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {filtrados.length > visiveis && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setVisiveis((v) => v + TAMANHO_DA_PAGINA)}
                className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta text-xs font-semibold rounded-lg"
              >
                Mostrar mais ({filtrados.length - visiveis} restantes)
              </button>
            </div>
          )}
        </>
      )}

      {formAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="bg-superficie rounded-xl border border-borda shadow-sm w-full max-w-lg p-5 space-y-4 my-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-tinta">
                {editando ? 'Alterar exame do catálogo' : 'Novo exame no catálogo'}
              </h3>
              <button type="button" onClick={() => setFormAberto(false)} className="text-tinta-2 hover:text-tinta text-sm font-bold">
                ✕
              </button>
            </div>
            <form onSubmit={salvar} className="space-y-4 text-xs">
              <div>
                <label className="block text-tinta-2 font-semibold mb-1">Nome do exame *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Nome de exibição do padrão"
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">
                  Código da Tabela 27 do eSocial (opcional)
                </label>
                <SeletorTabela27
                  codigo={form.exam_code_table_27}
                  onSelecionar={(p) =>
                    setForm((atual) => ({
                      ...atual,
                      exam_code_table_27: p.codigo,
                      // O nome oficial preenche o nome só se estiver vazio:
                      // o nome de exibição é da equipe e pode ser ajustado.
                      name: atual.name.trim() ? atual.name : p.nome,
                    }))
                  }
                  onLimpar={() => setForm({ ...form, exam_code_table_27: '' })}
                  placeholder="Busque por nome ou código, ou deixe vazio..."
                />
                {oficialDoCodigo && oficialDoCodigo.nome !== form.name.trim() && (
                  <p className="mt-1 text-[11px] text-tinta-2">
                    Nome oficial: {oficialDoCodigo.nome}.{' '}
                    <button
                      type="button"
                      className="underline font-semibold"
                      onClick={() => setForm({ ...form, name: oficialDoCodigo.nome })}
                    >
                      Usar o nome oficial
                    </button>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">Periodicidade</label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="radio"
                      checked={form.periodicidadeModo === 'PCMSO'}
                      onChange={() => setForm({ ...form, periodicidadeModo: 'PCMSO' })}
                    />
                    Conforme o PCMSO (sem fixa)
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <input
                      type="radio"
                      checked={form.periodicidadeModo === 'FIXA'}
                      onChange={() => setForm({ ...form, periodicidadeModo: 'FIXA' })}
                    />
                    Fixa:
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    disabled={form.periodicidadeModo !== 'FIXA'}
                    value={form.periodicidadeValor}
                    onChange={(e) => setForm({ ...form, periodicidadeValor: e.target.value })}
                    className="w-20 bg-fundo border border-borda rounded-lg px-2.5 py-1.5 text-tinta disabled:opacity-50 focus:outline-none focus:border-teal-500"
                  />
                  <select
                    disabled={form.periodicidadeModo !== 'FIXA'}
                    value={form.periodicidadeUnidade}
                    onChange={(e) =>
                      setForm({ ...form, periodicidadeUnidade: e.target.value as 'MESES' | 'ANOS' })
                    }
                    className="bg-fundo border border-borda rounded-lg px-2.5 py-1.5 text-tinta disabled:opacity-50 focus:outline-none focus:border-teal-500"
                  >
                    <option value="MESES">meses</option>
                    <option value="ANOS">anos</option>
                  </select>
                </div>
                <p className="mt-1 text-[11px] text-tinta-2">
                  Gravada em meses. Sem periodicidade fixa, quem define é o PCMSO de cada cliente.
                </p>
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">
                  Tipos de exame * (ADM, DEM, RET, PER, MRO)
                </label>
                <div className="flex flex-wrap gap-2">
                  {TIPOS_DE_EXAME.map((tipo) => {
                    const marcado = form.triggers.includes(tipo.valor);
                    return (
                      <button
                        key={tipo.valor}
                        type="button"
                        title={`${tipo.rotulo} (${tipo.valor}, tpExameOcup ${tipo.tpExameOcup})`}
                        onClick={() => alternarTipo(tipo.valor)}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold ${
                          marcado
                            ? 'bg-marca-escura text-white border-marca-escura'
                            : 'bg-fundo text-tinta-2 border-borda'
                        }`}
                      >
                        {tipo.sigla} · {tipo.rotulo}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">
                  Norma que fundamenta (opcional)
                </label>
                <select
                  value={form.mandatory_by_standard}
                  onChange={(e) =>
                    setForm({ ...form, mandatory_by_standard: e.target.value as '' | ExamMandatoryStandard })
                  }
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                >
                  <option value="">Não informada</option>
                  {NORMAS.map((norma) => (
                    <option key={norma.valor} value={norma.valor}>
                      {norma.rotulo}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">
                  Instruções de preparo (opcional)
                </label>
                <textarea
                  rows={2}
                  value={form.preparation_instructions}
                  onChange={(e) => setForm({ ...form, preparation_instructions: e.target.value })}
                  placeholder="Ex.: Repouso auditivo prévio de 14h, jejum de 8h..."
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">
                  Justificativa técnica (opcional
                  {form.mandatory_by_standard === 'CRITERIO_MEDICO'
                    ? ', obrigatória a critério do médico: subitem 7.5.18 da NR-07'
                    : ''}
                  )
                </label>
                <textarea
                  rows={2}
                  value={form.technical_justification}
                  onChange={(e) => setForm({ ...form, technical_justification: e.target.value })}
                  placeholder="Ex.: Ruído contínuo acima do nível de ação (Anexo II da NR-07, item 2)"
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              {erroDoForm && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-[11px] text-rose-700">
                  {erroDoForm}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-borda">
                <button
                  type="button"
                  onClick={() => setFormAberto(false)}
                  className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta font-semibold rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-marca-escura text-white px-4 py-2 font-bold rounded-lg shadow-sm hover:opacity-90"
                >
                  {editando ? 'Salvar alterações' : 'Cadastrar exame'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {excluindo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-superficie rounded-xl border border-borda shadow-sm w-full max-w-md p-5 space-y-4">
            <h3 className="text-sm font-bold text-tinta">Excluir exame do catálogo?</h3>
            <p className="text-xs text-tinta-2">
              &quot;{excluindo.name}&quot; sai do catálogo. Protocolos já criados na matriz (220)
              não mudam: eles guardam a cópia do padrão. Se a ideia é só tirar das escolhas,
              desative em vez de excluir.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setExcluindo(null)}
                className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta text-xs font-semibold rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteExamCatalogItem(excluindo.id);
                  setExcluindo(null);
                }}
                className="px-4 py-2 bg-rose-700 text-white text-xs font-bold rounded-lg hover:opacity-90"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {planoDeImportacao && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="bg-superficie rounded-xl border border-borda shadow-sm w-full max-w-lg p-5 space-y-4 my-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-tinta">Importar exames já usados</h3>
              <button
                type="button"
                onClick={() => setPlanoDeImportacao(null)}
                className="text-tinta-2 hover:text-tinta text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-tinta-2">
              Fontes: protocolos da matriz do PCMSO (220, inclusive os modelos) e exames sugeridos
              do catálogo de riscos (070). Dedupe por código da Tabela 27 (sem código, por nome);
              periodicidade, tipos e norma vêm da primeira ocorrência. Nada é apagado nem alterado
              nas origens.
            </p>
            <div className="rounded-lg border border-borda bg-fundo p-3 text-xs text-tinta space-y-1">
              <p>
                <strong>{planoDeImportacao.novos.length}</strong> exame(s) serão criados de{' '}
                {planoDeImportacao.candidatos} candidato(s).
              </p>
              <p className="text-tinta-2">
                Pulados: {planoDeImportacao.pulados.jaNoCatalogo} já no catálogo,{' '}
                {planoDeImportacao.pulados.duplicadosNaOrigem} repetidos na origem,{' '}
                {planoDeImportacao.pulados.inativos} de protocolo/risco desativado,{' '}
                {planoDeImportacao.pulados.semNome} sem nome,{' '}
                {planoDeImportacao.pulados.vedados} vedados em exame ocupacional.
              </p>
            </div>
            {planoDeImportacao.novos.length > 0 && (
              <ul className="max-h-48 overflow-y-auto text-[11px] text-tinta-2 space-y-1">
                {planoDeImportacao.novos.slice(0, 30).map((item, i) => (
                  <li key={`${item.exam_code_table_27 ?? item.name}-${i}`}>
                    {item.exam_code_table_27 ? (
                      <span className="font-mono text-teal-700">{item.exam_code_table_27}</span>
                    ) : (
                      <span>sem código</span>
                    )}{' '}
                    · {item.name} · {rotuloDaPeriodicidade(item.periodicity_months)}
                    {item.triggers.length > 0
                      ? ` · ${item.triggers.map((t) => SIGLA_DO_TIPO[t]).join('/')}`
                      : ''}
                  </li>
                ))}
                {planoDeImportacao.novos.length > 30 && (
                  <li>… e mais {planoDeImportacao.novos.length - 30}.</li>
                )}
              </ul>
            )}
            <div className="flex justify-end gap-2 pt-3 border-t border-borda">
              <button
                type="button"
                onClick={() => setPlanoDeImportacao(null)}
                className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta text-xs font-semibold rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={planoDeImportacao.novos.length === 0}
                onClick={confirmarImportacao}
                className="bg-marca-escura text-white px-4 py-2 text-xs font-bold rounded-lg shadow-sm hover:opacity-90 disabled:opacity-50"
              >
                Criar {planoDeImportacao.novos.length} exame(s)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
