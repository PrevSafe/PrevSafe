'use client';

/**
 * Gestão do PGR (tela 175).
 *
 * Registros de GESTÃO do Programa de Gerenciamento de Riscos de cada cliente
 * (e, quando for o caso, de um estabelecimento dele): levantamento preliminar
 * de perigos, inspeções, integração com o PCMSO, análise de acidentes,
 * consulta e comunicação aos trabalhadores, revisão da avaliação de riscos e
 * guarda/disponibilidade dos documentos. É o que a NR-01 (item 1.5) exige
 * além do inventário e do plano de ação, que moram na Engenharia SST (100).
 *
 * A tela nasce VAZIA: nenhum registro é inventado no código. Registro
 * incompleto NÃO salva como rascunho: cada tipo exige o mínimo declarado em
 * `validar` (ou a dispensa/ausência fundamentada, quando o tipo prevê).
 * `evidence_ref` é opcional em todos: é a referência da ata, lista ou
 * documento que comprova o registro, onde ele estiver guardado.
 *
 * Unidade opcional: registro sem `client_unit_id` vale para o cliente
 * inteiro e aparece também quando um estabelecimento está selecionado.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { Botao, CabecalhoDePagina } from '@/components/ui/CabecalhoDePagina';
import type { PgrManagementRecord, PgrManagementRecordKind } from '@/types';
import {
  Archive,
  ClipboardCheck,
  Edit3,
  HeartPulse,
  History,
  Info,
  MessagesSquare,
  Plus,
  Power,
  PowerOff,
  SearchCheck,
  ShieldAlert,
  Trash2,
} from 'lucide-react';

interface PgrManagementRecordsViewProps {
  onNavigate?: (view: string) => void;
}

interface DescricaoDoTipo {
  kind: PgrManagementRecordKind;
  titulo: string;
  icone: React.ComponentType<{ className?: string }>;
  /** O que é, em uma frase. */
  explicacao: string;
  /** O que o PGR exige registrar, em uma frase. */
  exigencia: string;
  /** Rótulo do botão de cadastrar deste tipo. */
  novoRotulo: string;
}

const TIPOS: DescricaoDoTipo[] = [
  {
    kind: 'LEVANTAMENTO_PRELIMINAR',
    titulo: 'Levantamento preliminar de perigos',
    icone: SearchCheck,
    explicacao:
      'Antes da avaliação completa, a empresa levanta os perigos do ambiente para eliminar os que der e identificar os riscos evidentes que pedem medida imediata.',
    exigencia:
      'O PGR (NR-01, item 1.5.4) pede registrar quando foi feito, quem participou, o que foi eliminado e quais riscos evidentes foram tratados — ou a justificativa da dispensa, quando ela couber.',
    novoRotulo: 'Novo levantamento',
  },
  {
    kind: 'INSPECAO',
    titulo: 'Inspeções e acompanhamento',
    icone: ClipboardCheck,
    explicacao:
      'Visitas e verificações periódicas para conferir se as medidas de prevenção continuam funcionando e se surgiram perigos novos.',
    exigencia:
      'O PGR (NR-01, item 1.5.5) pede acompanhar as medidas de prevenção: registre a forma e o escopo da inspeção, a periodicidade, os responsáveis, a última realização e os achados.',
    novoRotulo: 'Nova inspeção',
  },
  {
    kind: 'INTEGRACAO_PCMSO',
    titulo: 'Integração com o PCMSO',
    icone: HeartPulse,
    explicacao:
      'O PGR e o PCMSO conversam: os riscos do inventário orientam os exames, e os dados de saúde dos trabalhadores voltam para revisar o PGR.',
    exigencia:
      'Registre a data do PCMSO vigente, o médico responsável e como os dados de saúde retornam ao PGR (NR-01, item 1.5.3, e NR-07), com a data desse retorno.',
    novoRotulo: 'Novo registro de integração',
  },
  {
    kind: 'ANALISE_ACIDENTE',
    titulo: 'Análise de acidentes e doenças',
    icone: ShieldAlert,
    explicacao:
      'Quando acontece um acidente ou surge uma doença relacionada ao trabalho, a empresa analisa as causas e define medidas para não repetir.',
    exigencia:
      'O PGR (NR-01, item 1.5.5) pede analisar acidentes e doenças do trabalho: registre o evento, as causas e as medidas resultantes — ou declare a ausência de eventos no período, com a fonte consultada.',
    novoRotulo: 'Nova análise',
  },
  {
    kind: 'CONSULTA_COMUNICACAO',
    titulo: 'Consulta e comunicação aos trabalhadores',
    icone: MessagesSquare,
    explicacao:
      'Os trabalhadores são ouvidos sobre os riscos do trabalho e informados dos riscos que correm e das medidas de prevenção.',
    exigencia:
      'O PGR (NR-01, item 1.5.3) pede mecanismo de consulta aos trabalhadores e comunicação dos riscos: registre o mecanismo, a data, os participantes, as manifestações e como foi comunicado.',
    novoRotulo: 'Nova consulta',
  },
  {
    kind: 'REVISAO_AVALIACAO',
    titulo: 'Revisão da avaliação de riscos',
    icone: History,
    explicacao:
      'A avaliação de riscos não é definitiva: ela é revista periodicamente e sempre que algo muda ou um evento mostra que o risco foi subestimado.',
    exigencia:
      'O PGR (NR-01, item 1.5.4) pede revisar a avaliação de riscos a cada dois anos e quando houver mudança, acidente ou indicação de inadequação: registre a data e o motivo da revisão.',
    novoRotulo: 'Nova revisão',
  },
  {
    kind: 'GUARDA',
    titulo: 'Guarda e disponibilidade dos documentos',
    icone: Archive,
    explicacao:
      'Inventário, plano de ação e demais documentos do PGR ficam guardados, acessíveis aos trabalhadores e à fiscalização, com histórico preservado.',
    exigencia:
      'O PGR (NR-01, item 1.5.7) pede manter os documentos disponíveis e o histórico das atualizações por no mínimo 20 anos: registre onde ficam, como são acessados e quem é o responsável pela guarda.',
    novoRotulo: 'Novo registro de guarda',
  },
];

const DESCRICAO: Record<PgrManagementRecordKind, DescricaoDoTipo> = Object.fromEntries(
  TIPOS.map((t) => [t.kind, t])
) as Record<PgrManagementRecordKind, DescricaoDoTipo>;

/** AAAA-MM-DD -> DD/MM/AAAA, sem passar por Date (fuso não desloca o dia). */
const dataBr = (valor?: string) => {
  if (!valor) return '';
  const [ano, mes, dia] = valor.slice(0, 10).split('-');
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : valor;
};

/** Linhas "rótulo: valor" do que o registro tem preenchido, para o cartão. */
const resumoDoRegistro = (r: PgrManagementRecord): Array<[string, string]> => {
  const linhas: Array<[string, string | undefined]> = [];
  const add = (rotulo: string, valor?: string) => linhas.push([rotulo, valor?.trim() || undefined]);
  switch (r.kind) {
    case 'LEVANTAMENTO_PRELIMINAR':
      add('Realizado em', dataBr(r.performed_at));
      add('Responsáveis', r.responsible_names);
      add('Perigos eliminados', r.description);
      add('Riscos evidentes e medidas', r.details);
      add('Dispensa justificada', r.waiver_justification);
      break;
    case 'INSPECAO':
      add('Forma e escopo', r.description);
      add('Periodicidade', r.periodicity);
      add('Responsáveis', r.responsible_names);
      add('Última realização', dataBr(r.performed_at));
      add('Achados', r.details);
      break;
    case 'INTEGRACAO_PCMSO':
      add('PCMSO de', dataBr(r.pcmso_date));
      add('Médico responsável', r.pcmso_physician_name);
      add('Retorno dos dados de saúde', r.health_data_feedback);
      add('Retorno em', dataBr(r.feedback_at));
      break;
    case 'ANALISE_ACIDENTE':
      if (r.absence_declared) {
        add(
          'Sem eventos no período',
          r.absence_period_start || r.absence_period_end
            ? `${dataBr(r.absence_period_start)} a ${dataBr(r.absence_period_end)}`
            : 'Declarado'
        );
        add('Fonte consultada', r.source_consulted);
      } else {
        add('Data do evento', dataBr(r.event_date));
        add('Descrição', r.description);
        add('Causas', r.causes);
        add('Medidas resultantes', r.resulting_measures);
      }
      break;
    case 'CONSULTA_COMUNICACAO':
      add('Mecanismo', r.mechanism);
      add('Realizada em', dataBr(r.performed_at));
      add('Participantes', r.participants);
      add('Manifestações dos trabalhadores', r.worker_manifestations);
      add('Comunicado em', dataBr(r.communication_date));
      add('Meio de comunicação', r.communication_means);
      break;
    case 'REVISAO_AVALIACAO':
      add('Revisada em', dataBr(r.reviewed_at));
      add('Motivo da revisão', r.review_trigger);
      add('O que mudou', r.details);
      break;
    case 'GUARDA':
      add('Local de guarda', r.storage_location);
      add('Como acessar', r.availability_means);
      add('Responsável pela guarda', r.custodian_name);
      add('Histórico de 20 anos', r.history_retention_ack ? 'Ciência registrada' : undefined);
      break;
  }
  add('Evidência', r.evidence_ref);
  return linhas.filter((l): l is [string, string] => Boolean(l[1]));
};

interface Formulario {
  kind: PgrManagementRecordKind;
  client_unit_id: string;
  performed_at: string;
  responsible_names: string;
  description: string;
  details: string;
  waiver_justification: string;
  periodicity: string;
  pcmso_date: string;
  pcmso_physician_name: string;
  health_data_feedback: string;
  feedback_at: string;
  event_date: string;
  causes: string;
  resulting_measures: string;
  absence_declared: boolean;
  absence_period_start: string;
  absence_period_end: string;
  source_consulted: string;
  mechanism: string;
  participants: string;
  worker_manifestations: string;
  communication_date: string;
  communication_means: string;
  reviewed_at: string;
  review_trigger: string;
  storage_location: string;
  availability_means: string;
  custodian_name: string;
  history_retention_ack: boolean;
  evidence_ref: string;
}

const formularioVazio = (kind: PgrManagementRecordKind, clientUnitId = ''): Formulario => ({
  kind,
  client_unit_id: clientUnitId,
  performed_at: '',
  responsible_names: '',
  description: '',
  details: '',
  waiver_justification: '',
  periodicity: '',
  pcmso_date: '',
  pcmso_physician_name: '',
  health_data_feedback: '',
  feedback_at: '',
  event_date: '',
  causes: '',
  resulting_measures: '',
  absence_declared: false,
  absence_period_start: '',
  absence_period_end: '',
  source_consulted: '',
  mechanism: '',
  participants: '',
  worker_manifestations: '',
  communication_date: '',
  communication_means: '',
  reviewed_at: '',
  review_trigger: '',
  storage_location: '',
  availability_means: '',
  custodian_name: '',
  history_retention_ack: false,
  evidence_ref: '',
});

const formularioDoRegistro = (r: PgrManagementRecord): Formulario => ({
  ...formularioVazio(r.kind, r.client_unit_id ?? ''),
  performed_at: r.performed_at?.slice(0, 10) ?? '',
  responsible_names: r.responsible_names ?? '',
  description: r.description ?? '',
  details: r.details ?? '',
  waiver_justification: r.waiver_justification ?? '',
  periodicity: r.periodicity ?? '',
  pcmso_date: r.pcmso_date?.slice(0, 10) ?? '',
  pcmso_physician_name: r.pcmso_physician_name ?? '',
  health_data_feedback: r.health_data_feedback ?? '',
  feedback_at: r.feedback_at?.slice(0, 10) ?? '',
  event_date: r.event_date?.slice(0, 10) ?? '',
  causes: r.causes ?? '',
  resulting_measures: r.resulting_measures ?? '',
  absence_declared: Boolean(r.absence_declared),
  absence_period_start: r.absence_period_start?.slice(0, 10) ?? '',
  absence_period_end: r.absence_period_end?.slice(0, 10) ?? '',
  source_consulted: r.source_consulted ?? '',
  mechanism: r.mechanism ?? '',
  participants: r.participants ?? '',
  worker_manifestations: r.worker_manifestations ?? '',
  communication_date: r.communication_date?.slice(0, 10) ?? '',
  communication_means: r.communication_means ?? '',
  reviewed_at: r.reviewed_at?.slice(0, 10) ?? '',
  review_trigger: r.review_trigger ?? '',
  storage_location: r.storage_location ?? '',
  availability_means: r.availability_means ?? '',
  custodian_name: r.custodian_name ?? '',
  history_retention_ack: Boolean(r.history_retention_ack),
  evidence_ref: r.evidence_ref ?? '',
});

/**
 * Mínimo de cada tipo. Registro incompleto não salva: ou o tipo está
 * preenchido no essencial, ou a dispensa/ausência está fundamentada.
 * Devolve a mensagem do primeiro problema, ou null se pode salvar.
 */
const validar = (f: Formulario): string | null => {
  const vazio = (v: string) => !v.trim();
  switch (f.kind) {
    case 'LEVANTAMENTO_PRELIMINAR':
      if (vazio(f.performed_at)) return 'Informe a data do levantamento (ou da decisão de dispensa).';
      if (vazio(f.responsible_names)) return 'Informe quem participou do levantamento.';
      if (vazio(f.description) && vazio(f.details) && vazio(f.waiver_justification))
        return 'Informe os perigos eliminados, os riscos evidentes e medidas, ou a justificativa da dispensa.';
      return null;
    case 'INSPECAO':
      if (vazio(f.description)) return 'Informe a forma e o escopo da inspeção.';
      if (vazio(f.periodicity)) return 'Informe a periodicidade da inspeção.';
      if (vazio(f.responsible_names)) return 'Informe os responsáveis pela inspeção.';
      return null;
    case 'INTEGRACAO_PCMSO':
      if (vazio(f.pcmso_date)) return 'Informe a data do PCMSO vigente.';
      if (vazio(f.pcmso_physician_name)) return 'Informe o médico responsável pelo PCMSO.';
      if (vazio(f.health_data_feedback))
        return 'Descreva o retorno dos dados agregados de saúde ao PGR (sem sigilo médico).';
      if (vazio(f.feedback_at))
        return 'Informe a data do retorno dos dados de saúde ao PGR.';
      return null;
    case 'ANALISE_ACIDENTE':
      if (f.absence_declared) {
        if (vazio(f.absence_period_start) || vazio(f.absence_period_end))
          return 'Informe o período sem eventos (início e fim).';
        if (f.absence_period_end < f.absence_period_start)
          return 'O fim do período sem eventos é anterior ao início.';
        if (vazio(f.source_consulted))
          return 'Informe a fonte consultada para declarar a ausência de eventos.';
        return null;
      }
      if (vazio(f.event_date)) return 'Informe a data do evento, ou declare a ausência de eventos no período.';
      if (vazio(f.description)) return 'Descreva o acidente ou a doença relacionada ao trabalho.';
      if (vazio(f.causes)) return 'Informe as causas apuradas.';
      if (vazio(f.resulting_measures)) return 'Informe as medidas resultantes da análise.';
      return null;
    case 'CONSULTA_COMUNICACAO':
      if (vazio(f.mechanism)) return 'Informe o mecanismo de consulta aos trabalhadores.';
      if (vazio(f.performed_at)) return 'Informe a data da consulta.';
      if (vazio(f.participants)) return 'Informe os participantes da consulta.';
      if (vazio(f.communication_date))
        return 'Informe a data da comunicação do inventário e do plano aos trabalhadores.';
      if (vazio(f.communication_means))
        return 'Informe o meio usado para comunicar os riscos aos trabalhadores.';
      return null;
    case 'REVISAO_AVALIACAO':
      if (vazio(f.reviewed_at)) return 'Informe a data da revisão da avaliação de riscos.';
      if (vazio(f.review_trigger)) return 'Informe o motivo da revisão.';
      return null;
    case 'GUARDA':
      if (vazio(f.storage_location)) return 'Informe onde os documentos do PGR ficam guardados.';
      if (vazio(f.availability_means))
        return 'Informe como trabalhadores e fiscalização acessam os documentos.';
      if (vazio(f.custodian_name)) return 'Informe o responsável pela guarda.';
      if (!f.history_retention_ack)
        return 'Confirme a ciência de manter o histórico das atualizações por no mínimo 20 anos.';
      return null;
  }
};

/** Só os campos do tipo escolhido vão para o registro; o resto fica de fora. */
const dadosDoFormulario = (f: Formulario) => {
  const texto = (v: string) => v.trim() || undefined;
  const comum = {
    kind: f.kind,
    client_unit_id: f.client_unit_id || undefined,
    evidence_ref: texto(f.evidence_ref),
  };
  switch (f.kind) {
    case 'LEVANTAMENTO_PRELIMINAR':
      return {
        ...comum,
        performed_at: texto(f.performed_at),
        responsible_names: texto(f.responsible_names),
        description: texto(f.description),
        details: texto(f.details),
        waiver_justification: texto(f.waiver_justification),
      };
    case 'INSPECAO':
      return {
        ...comum,
        description: texto(f.description),
        periodicity: texto(f.periodicity),
        responsible_names: texto(f.responsible_names),
        performed_at: texto(f.performed_at),
        details: texto(f.details),
      };
    case 'INTEGRACAO_PCMSO':
      return {
        ...comum,
        pcmso_date: texto(f.pcmso_date),
        pcmso_physician_name: texto(f.pcmso_physician_name),
        health_data_feedback: texto(f.health_data_feedback),
        feedback_at: texto(f.feedback_at),
      };
    case 'ANALISE_ACIDENTE':
      return f.absence_declared
        ? {
            ...comum,
            absence_declared: true,
            absence_period_start: texto(f.absence_period_start),
            absence_period_end: texto(f.absence_period_end),
            source_consulted: texto(f.source_consulted),
          }
        : {
            ...comum,
            absence_declared: false,
            event_date: texto(f.event_date),
            description: texto(f.description),
            causes: texto(f.causes),
            resulting_measures: texto(f.resulting_measures),
          };
    case 'CONSULTA_COMUNICACAO':
      return {
        ...comum,
        mechanism: texto(f.mechanism),
        performed_at: texto(f.performed_at),
        participants: texto(f.participants),
        worker_manifestations: texto(f.worker_manifestations),
        communication_date: texto(f.communication_date),
        communication_means: texto(f.communication_means),
      };
    case 'REVISAO_AVALIACAO':
      return {
        ...comum,
        reviewed_at: texto(f.reviewed_at),
        review_trigger: texto(f.review_trigger),
        details: texto(f.details),
      };
    case 'GUARDA':
      return {
        ...comum,
        storage_location: texto(f.storage_location),
        availability_means: texto(f.availability_means),
        custodian_name: texto(f.custodian_name),
        history_retention_ack: f.history_retention_ack,
      };
  }
};

const classeInput =
  'w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta placeholder-tinta-3 focus:outline-none focus:border-teal-500';
const classeRotulo = 'block text-tinta-2 font-semibold mb-1';

export const PgrManagementRecordsView: React.FC<PgrManagementRecordsViewProps> = () => {
  const {
    organization,
    clients,
    units,
    activeClientId,
    empresaPrincipal,
    pgrManagementRecords,
    addPgrManagementRecord,
    updatePgrManagementRecord,
    deletePgrManagementRecord,
  } = usePrevSafe();

  const [clienteId, setClienteId] = useState('');
  const [unidadeId, setUnidadeId] = useState('');
  const [situacaoFiltro, setSituacaoFiltro] = useState<'ACTIVE' | 'INACTIVE' | 'ALL'>('ACTIVE');

  const [formAberto, setFormAberto] = useState(false);
  const [editando, setEditando] = useState<PgrManagementRecord | null>(null);
  const [form, setForm] = useState<Formulario>(formularioVazio('LEVANTAMENTO_PRELIMINAR'));
  const [erroDoForm, setErroDoForm] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState<PgrManagementRecord | null>(null);

  // Empresa em uso por padrão (a ativa ou a principal), como nas outras telas;
  // o seletor continua livre para trocar de cliente.
  useEffect(() => {
    if (clienteId) return;
    const padrao = activeClientId || empresaPrincipal?.id || clients[0]?.id || '';
    if (padrao) setClienteId(padrao);
  }, [clienteId, activeClientId, empresaPrincipal, clients]);

  const cliente = clients.find((c) => c.id === clienteId);
  const unidadesDoCliente = useMemo(
    () => units.filter((u) => u.client_id === clienteId),
    [units, clienteId]
  );
  const nomeDaUnidade = (id?: string) =>
    id ? units.find((u) => u.id === id)?.name ?? 'Estabelecimento não identificado' : null;

  const registrosDoCliente = useMemo(
    () =>
      (pgrManagementRecords || []).filter(
        (r) =>
          r.client_id === clienteId &&
          // Sem unidade vale para o cliente inteiro: aparece em qualquer
          // estabelecimento selecionado.
          (!unidadeId || !r.client_unit_id || r.client_unit_id === unidadeId)
      ),
    [pgrManagementRecords, clienteId, unidadeId]
  );

  const visiveis = registrosDoCliente.filter((r) => {
    if (situacaoFiltro === 'ACTIVE' && r.status === 'INACTIVE') return false;
    if (situacaoFiltro === 'INACTIVE' && r.status !== 'INACTIVE') return false;
    return true;
  });

  const totais = {
    ativos: registrosDoCliente.filter((r) => r.status !== 'INACTIVE').length,
    inativos: registrosDoCliente.filter((r) => r.status === 'INACTIVE').length,
  };

  const abrirNovo = (kind: PgrManagementRecordKind) => {
    setEditando(null);
    setForm(formularioVazio(kind, unidadeId));
    setErroDoForm(null);
    setFormAberto(true);
  };

  const abrirEdicao = (registro: PgrManagementRecord) => {
    setEditando(registro);
    setForm(formularioDoRegistro(registro));
    setErroDoForm(null);
    setFormAberto(true);
  };

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clienteId) {
      setErroDoForm('Selecione o cliente antes de salvar.');
      return;
    }
    const problema = validar(form);
    if (problema) {
      setErroDoForm(problema);
      return;
    }
    const dados = dadosDoFormulario(form);
    if (editando) {
      updatePgrManagementRecord(editando.id, { ...dados, client_id: clienteId });
    } else {
      addPgrManagementRecord({
        ...dados,
        organization_id: organization.id,
        client_id: clienteId,
        status: 'ACTIVE',
      });
    }
    setFormAberto(false);
  };

  const campoTexto = (
    rotulo: string,
    chave: keyof Formulario,
    opcoes?: { placeholder?: string; obrigatorio?: boolean; ajuda?: string }
  ) => (
    <div>
      <label className={classeRotulo}>
        {rotulo}
        {opcoes?.obrigatorio ? ' *' : ' (opcional)'}
      </label>
      <input
        type="text"
        value={String(form[chave] ?? '')}
        onChange={(e) => setForm({ ...form, [chave]: e.target.value })}
        placeholder={opcoes?.placeholder}
        className={classeInput}
      />
      {opcoes?.ajuda && <p className="mt-1 text-[11px] text-tinta-2">{opcoes.ajuda}</p>}
    </div>
  );

  const campoArea = (
    rotulo: string,
    chave: keyof Formulario,
    opcoes?: { placeholder?: string; obrigatorio?: boolean; ajuda?: string }
  ) => (
    <div>
      <label className={classeRotulo}>
        {rotulo}
        {opcoes?.obrigatorio ? ' *' : ' (opcional)'}
      </label>
      <textarea
        rows={3}
        value={String(form[chave] ?? '')}
        onChange={(e) => setForm({ ...form, [chave]: e.target.value })}
        placeholder={opcoes?.placeholder}
        className={classeInput}
      />
      {opcoes?.ajuda && <p className="mt-1 text-[11px] text-tinta-2">{opcoes.ajuda}</p>}
    </div>
  );

  const campoData = (rotulo: string, chave: keyof Formulario, obrigatorio = false) => (
    <div>
      <label className={classeRotulo}>
        {rotulo}
        {obrigatorio ? ' *' : ' (opcional)'}
      </label>
      <input
        type="date"
        value={String(form[chave] ?? '')}
        onChange={(e) => setForm({ ...form, [chave]: e.target.value })}
        className={classeInput}
      />
    </div>
  );

  const camposDoTipo = () => {
    switch (form.kind) {
      case 'LEVANTAMENTO_PRELIMINAR':
        return (
          <>
            {campoData('Data do levantamento', 'performed_at', true)}
            {campoTexto('Quem participou', 'responsible_names', {
              obrigatorio: true,
              placeholder: 'Nomes e funções de quem fez o levantamento',
            })}
            {campoArea('Perigos eliminados', 'description', {
              placeholder: 'Perigos retirados ou neutralizados já no levantamento',
            })}
            {campoArea('Riscos evidentes e medidas adotadas', 'details', {
              placeholder: 'Riscos que não podiam esperar a avaliação completa e o que foi feito',
            })}
            {campoArea('Justificativa da dispensa', 'waiver_justification', {
              ajuda:
                'Só quando o levantamento for dispensado: explique o fundamento. Sem dispensa, preencha os perigos eliminados ou os riscos evidentes.',
            })}
          </>
        );
      case 'INSPECAO':
        return (
          <>
            {campoArea('Forma e escopo da inspeção', 'description', {
              obrigatorio: true,
              placeholder: 'O que é inspecionado, onde e como (checklist, visita técnica...)',
            })}
            {campoTexto('Periodicidade', 'periodicity', {
              obrigatorio: true,
              placeholder: 'Ex.: mensal, trimestral, semestral',
            })}
            {campoTexto('Responsáveis', 'responsible_names', {
              obrigatorio: true,
              placeholder: 'Nomes e funções de quem inspeciona',
            })}
            {campoData('Última realização', 'performed_at')}
            {campoArea('Achados da última inspeção', 'details', {
              placeholder: 'Não conformidades encontradas e providências',
            })}
          </>
        );
      case 'INTEGRACAO_PCMSO':
        return (
          <>
            {campoData('Data do PCMSO vigente', 'pcmso_date', true)}
            {campoTexto('Médico responsável pelo PCMSO', 'pcmso_physician_name', {
              obrigatorio: true,
              placeholder: 'Nome e CRM, como consta do PCMSO',
            })}
            {campoArea('Como os dados de saúde retornam ao PGR', 'health_data_feedback', {
              placeholder:
                'Ex.: relatório analítico do PCMSO discutido com a equipe do PGR; afastamentos comunicados...',
              ajuda: 'Se preencher, informe também a data do retorno.',
            })}
            {campoData('Data do retorno dos dados de saúde', 'feedback_at')}
          </>
        );
      case 'ANALISE_ACIDENTE':
        return (
          <>
            <label className="flex items-start gap-2 rounded-lg border border-borda bg-fundo p-3">
              <input
                type="checkbox"
                checked={form.absence_declared}
                onChange={(e) => setForm({ ...form, absence_declared: e.target.checked })}
                className="mt-0.5"
              />
              <span>
                <span className="font-semibold text-tinta">Declarar ausência de eventos</span>
                <span className="block text-[11px] text-tinta-2">
                  Marque quando não houve acidente nem doença relacionada ao trabalho no
                  período. A declaração precisa do período e da fonte consultada.
                </span>
              </span>
            </label>
            {form.absence_declared ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {campoData('Período sem eventos — início', 'absence_period_start', true)}
                  {campoData('Período sem eventos — fim', 'absence_period_end', true)}
                </div>
                {campoTexto('Fonte consultada', 'source_consulted', {
                  obrigatorio: true,
                  placeholder: 'Ex.: CATs emitidas, registros de afastamento, eSocial S-2210/S-2230',
                })}
              </>
            ) : (
              <>
                {campoData('Data do evento', 'event_date', true)}
                {campoArea('Descrição do acidente ou da doença', 'description', {
                  obrigatorio: true,
                })}
                {campoArea('Causas apuradas', 'causes', { obrigatorio: true })}
                {campoArea('Medidas resultantes', 'resulting_measures', {
                  obrigatorio: true,
                  placeholder: 'O que mudou no PGR, no plano de ação ou nos procedimentos',
                })}
              </>
            )}
          </>
        );
      case 'CONSULTA_COMUNICACAO':
        return (
          <>
            {campoTexto('Mecanismo de consulta', 'mechanism', {
              obrigatorio: true,
              placeholder: 'Ex.: CIPA, reunião de DDS, caixa de sugestões, representante dos trabalhadores',
            })}
            {campoData('Data da consulta', 'performed_at', true)}
            {campoArea('Participantes', 'participants', {
              obrigatorio: true,
              placeholder: 'Quem participou (nomes ou representação)',
            })}
            {campoArea('Manifestações dos trabalhadores', 'worker_manifestations', {
              placeholder: 'O que os trabalhadores apontaram sobre os riscos',
            })}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {campoData('Comunicação dos riscos em', 'communication_date')}
              {campoTexto('Meio de comunicação', 'communication_means', {
                placeholder: 'Ex.: ordens de serviço, DDS, quadro de avisos',
              })}
            </div>
          </>
        );
      case 'REVISAO_AVALIACAO':
        return (
          <>
            {campoData('Data da revisão', 'reviewed_at', true)}
            {campoTexto('Motivo da revisão', 'review_trigger', {
              obrigatorio: true,
              placeholder: 'Ex.: revisão bienal, mudança de processo, acidente, medida ineficaz',
            })}
            {campoArea('O que mudou na avaliação', 'details')}
          </>
        );
      case 'GUARDA':
        return (
          <>
            {campoTexto('Local de guarda', 'storage_location', {
              obrigatorio: true,
              placeholder: 'Onde ficam inventário, plano de ação e documentos do PGR',
            })}
            {campoArea('Como acessar os documentos', 'availability_means', {
              obrigatorio: true,
              placeholder: 'Como trabalhadores, representantes e fiscalização têm acesso',
            })}
            {campoTexto('Responsável pela guarda', 'custodian_name', {
              obrigatorio: true,
              placeholder: 'Nome e função',
            })}
            <label className="flex items-start gap-2 rounded-lg border border-borda bg-fundo p-3">
              <input
                type="checkbox"
                checked={form.history_retention_ack}
                onChange={(e) => setForm({ ...form, history_retention_ack: e.target.checked })}
                className="mt-0.5"
              />
              <span>
                <span className="font-semibold text-tinta">
                  Ciência da guarda do histórico por 20 anos *
                </span>
                <span className="block text-[11px] text-tinta-2">
                  O histórico das atualizações do PGR é mantido por no mínimo 20 anos
                  (NR-01, item 1.5.7).
                </span>
              </span>
            </label>
          </>
        );
    }
  };

  return (
    <div className="space-y-4">
      <CabecalhoDePagina
        eyebrow="175 · Engenharia SST · NR-01, item 1.5"
        titulo="Gestão do PGR"
        subtitulo={
          <>
            Os registros de gestão do PGR de cada cliente: levantamento preliminar, inspeções,
            integração com o PCMSO, análise de acidentes, consulta aos trabalhadores, revisão da
            avaliação e guarda dos documentos. O inventário de riscos e o plano de ação ficam na
            Engenharia SST (100).
            {cliente
              ? ` ${cliente.trade_name || cliente.legal_name}: ${totais.ativos} registro(s) ativo(s)${
                  totais.inativos > 0 ? `, ${totais.inativos} inativo(s)` : ''
                }.`
              : ''}
          </>
        }
      />

      <div className="rounded-xl border border-borda bg-superficie p-3 text-[11px] text-tinta-2 flex items-start gap-2">
        <Info className="w-3.5 h-3.5 shrink-0 mt-px" />
        <span>
          A tela nasce vazia, sem registro demonstrativo. Registro incompleto não salva como
          rascunho: cada tipo exige o mínimo (ou a dispensa/ausência fundamentada). Registro sem
          estabelecimento vale para o cliente inteiro.
        </span>
      </div>

      <div className="bg-superficie rounded-xl border border-borda shadow-sm p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={classeRotulo}>Cliente *</label>
            <select
              value={clienteId}
              onChange={(e) => {
                setClienteId(e.target.value);
                setUnidadeId('');
              }}
              className={classeInput}
            >
              <option value="">Selecione o cliente</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.trade_name || c.legal_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={classeRotulo}>Estabelecimento</label>
            <select
              value={unidadeId}
              onChange={(e) => setUnidadeId(e.target.value)}
              disabled={!clienteId}
              className={`${classeInput} disabled:opacity-50`}
            >
              <option value="">Todos (inclui os que valem para o cliente)</option>
              {unidadesDoCliente.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={classeRotulo}>Situação</label>
            <select
              value={situacaoFiltro}
              onChange={(e) => setSituacaoFiltro(e.target.value as typeof situacaoFiltro)}
              className={classeInput}
            >
              <option value="ACTIVE">Ativos</option>
              <option value="INACTIVE">Inativos</option>
              <option value="ALL">Todos</option>
            </select>
          </div>
        </div>
      </div>

      {clients.length === 0 ? (
        <div className="bg-superficie rounded-xl border border-borda shadow-sm p-8 text-center text-xs text-tinta-2">
          Nenhum cliente cadastrado ainda. Cadastre o cliente em Clientes e unidades (400) para
          registrar a gestão do PGR dele.
        </div>
      ) : !clienteId ? (
        <div className="bg-superficie rounded-xl border border-borda shadow-sm p-8 text-center text-xs text-tinta-2">
          Selecione o cliente para ver e cadastrar os registros de gestão do PGR.
        </div>
      ) : (
        TIPOS.map((tipo) => {
          const Icone = tipo.icone;
          const doTipo = visiveis
            .filter((r) => r.kind === tipo.kind)
            .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
          return (
            <section
              key={tipo.kind}
              className="bg-superficie rounded-xl border border-borda shadow-sm p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 max-w-[75ch]">
                  <h3 className="text-sm font-bold text-tinta flex items-center gap-2">
                    <Icone className="w-4 h-4 text-teal-700 shrink-0" />
                    {tipo.titulo}
                    <span className="text-[11px] font-semibold text-tinta-2">
                      ({doTipo.length})
                    </span>
                  </h3>
                  <p className="text-xs text-tinta-2 mt-1">{tipo.explicacao}</p>
                  <p className="text-[11px] text-tinta-2 mt-1">{tipo.exigencia}</p>
                </div>
                <Botao
                  id={`btn-add-pgr-${tipo.kind.toLowerCase()}`}
                  variante="primario"
                  icone={Plus}
                  onClick={() => abrirNovo(tipo.kind)}
                >
                  {tipo.novoRotulo}
                </Botao>
              </div>

              {doTipo.length === 0 ? (
                <p className="text-xs text-tinta-2 rounded-lg border border-dashed border-borda bg-fundo p-3">
                  Nenhum registro deste tipo
                  {situacaoFiltro === 'ACTIVE'
                    ? ' ativo'
                    : situacaoFiltro === 'INACTIVE'
                      ? ' inativo'
                      : ''}{' '}
                  para {cliente?.trade_name || cliente?.legal_name}
                  {unidadeId ? ` em ${nomeDaUnidade(unidadeId)}` : ''}.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {doTipo.map((registro) => {
                    const inativo = registro.status === 'INACTIVE';
                    const unidade = nomeDaUnidade(registro.client_unit_id);
                    return (
                      <div
                        key={registro.id}
                        className={`rounded-xl border border-borda bg-fundo p-4 space-y-2 ${inativo ? 'opacity-60' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[11px] font-semibold text-tinta-2">
                            {unidade ?? 'Vale para todo o cliente'}
                          </p>
                          {inativo && (
                            <span className="shrink-0 px-1.5 py-0.5 rounded bg-superficie-3 text-tinta-2 text-[10px] font-bold">
                              INATIVO
                            </span>
                          )}
                        </div>
                        <dl className="space-y-1">
                          {resumoDoRegistro(registro).map(([rotulo, valor]) => (
                            <div key={rotulo} className="text-[11px] text-tinta-2">
                              <dt className="inline font-semibold text-tinta">{rotulo}: </dt>
                              <dd className="inline">{valor}</dd>
                            </div>
                          ))}
                        </dl>
                        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-borda">
                          <button
                            type="button"
                            onClick={() => abrirEdicao(registro)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-superficie-2 hover:bg-superficie-3 text-[11px] font-semibold text-tinta"
                          >
                            <Edit3 className="w-3 h-3" /> Alterar
                          </button>
                          {inativo ? (
                            <button
                              type="button"
                              onClick={() =>
                                updatePgrManagementRecord(registro.id, { status: 'ACTIVE' })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-superficie-2 hover:bg-superficie-3 text-[11px] font-semibold text-tinta"
                            >
                              <Power className="w-3 h-3" /> Reativar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                updatePgrManagementRecord(registro.id, { status: 'INACTIVE' })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-superficie-2 hover:bg-superficie-3 text-[11px] font-semibold text-tinta"
                            >
                              <PowerOff className="w-3 h-3" /> Desativar
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setExcluindo(registro)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-superficie-2 hover:bg-rose-100 text-[11px] font-semibold text-rose-700"
                          >
                            <Trash2 className="w-3 h-3" /> Excluir
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })
      )}

      {formAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 overflow-y-auto">
          <div className="bg-superficie rounded-xl border border-borda shadow-sm w-full max-w-lg p-5 space-y-4 my-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-tinta">
                {editando ? 'Alterar registro' : DESCRICAO[form.kind].novoRotulo} —{' '}
                {DESCRICAO[form.kind].titulo}
              </h3>
              <button
                type="button"
                onClick={() => setFormAberto(false)}
                className="text-tinta-2 hover:text-tinta text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <form onSubmit={salvar} className="space-y-4 text-xs">
              <p className="text-[11px] text-tinta-2">{DESCRICAO[form.kind].exigencia}</p>

              {!editando && (
                <div>
                  <label className={classeRotulo}>Tipo de registro *</label>
                  <select
                    value={form.kind}
                    onChange={(e) =>
                      setForm(
                        formularioVazio(
                          e.target.value as PgrManagementRecordKind,
                          form.client_unit_id
                        )
                      )
                    }
                    className={classeInput}
                  >
                    {TIPOS.map((t) => (
                      <option key={t.kind} value={t.kind}>
                        {t.titulo}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className={classeRotulo}>Cliente</label>
                <input
                  type="text"
                  value={cliente ? cliente.trade_name || cliente.legal_name : ''}
                  disabled
                  className={`${classeInput} disabled:opacity-70`}
                />
              </div>

              <div>
                <label className={classeRotulo}>Estabelecimento (opcional)</label>
                <select
                  value={form.client_unit_id}
                  onChange={(e) => setForm({ ...form, client_unit_id: e.target.value })}
                  className={classeInput}
                >
                  <option value="">Vale para todo o cliente</option>
                  {unidadesDoCliente.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              {camposDoTipo()}

              {campoTexto('Evidência', 'evidence_ref', {
                placeholder: 'Ata, lista de presença ou documento que comprova, e onde está',
              })}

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
                  {editando ? 'Salvar alterações' : 'Cadastrar registro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {excluindo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-superficie rounded-xl border border-borda shadow-sm w-full max-w-md p-5 space-y-4">
            <h3 className="text-sm font-bold text-tinta">Excluir registro de gestão do PGR?</h3>
            <p className="text-xs text-tinta-2">
              O registro de {DESCRICAO[excluindo.kind].titulo.toLowerCase()} de{' '}
              {cliente?.trade_name || cliente?.legal_name}
              {nomeDaUnidade(excluindo.client_unit_id)
                ? ` (${nomeDaUnidade(excluindo.client_unit_id)})`
                : ''}{' '}
              sai da tela e deixa de constar da gestão do PGR. Se a ideia é só tirar da lista de
              ativos, desative em vez de excluir.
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
                  deletePgrManagementRecord(excluindo.id);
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
    </div>
  );
};
