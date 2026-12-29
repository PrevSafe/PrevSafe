'use client';

import { ehGrupoDeCargo, gruposDoCargo, proximoCodigo } from '@/lib/ghesDoCargo';
import React, { useDeferredValue, useMemo, useState } from 'react';
import { TrilhoLimiar } from '@/components/ui/TrilhoLimiar';
import { travessiaDoRisco } from '@/lib/limiar';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { SSTGroupHomogeneousExposure, SSTEnvironmentalRisk, RiskCategoryType, OccupationalRiskCatalogItem } from '@/types';
import {
  GRUPOS_DO_SELETOR,
  LIMITE_DO_SELETOR,
  buscarNoSeletor,
  indiceDoSeletor,
  type GrupoDoSeletor
} from '@/lib/catalogoDeRiscos';
import { SeletorTabela27 } from './SeletorTabela27';
import { SeletorTabela24 } from './SeletorTabela24';
import {
  CODIGO_AUSENCIA_DE_RISCO,
  consultarAgente,
  formatoDoCodigoTabela24
} from '@/lib/tabela24';
import { consultarProcedimento, codigoExisteNaTabela27 } from '@/lib/tabela27';
import { classificarRisco } from '@/lib/classificacaoDeRisco';
import { acaoAceita, estaAtrasada } from '@/lib/planoDeAcao';
import { dataDeHoje } from '@/lib/datas';
import { ehRiscoPsicossocial } from '@/lib/psicossocial';
import {
  PGR_SEVERIDADE,
  PGR_SEVERIDADE_CABECALHO,
  PGR_PROBABILIDADE_REGRAS,
  PGR_PROBABILIDADE_REFERENCIAS,
  PGR_PROBABILIDADE_FISICO_QUIMICO,
  PGR_PROBABILIDADE_BIOLOGICO,
  PGR_PROBABILIDADE_ACIDENTE,
  PGR_PROBABILIDADE_ERGONOMICO
} from '@/lib/pgrModelo';
import {
  SITUACOES_OPERACIONAIS,
  normalizarSituacoes,
  type SituacaoOperacional
} from '@/lib/situacaoOperacional';
import { 
  ShieldAlert, 
  Plus, 
  Trash2, 
  Edit3, 
  Search, 
  AlertTriangle, 
  CheckCircle2, 
  Activity, 
  Zap, 
  Eye, 
  FileCode2, 
  HardHat, 
  Sparkles,
  Layers,
  ChevronRight,
  Info,
  ArrowUpRight,
  Stethoscope,
  Building2,
  Briefcase,
  CheckSquare,
  Square,
  Sliders,
  Filter,
  X
} from 'lucide-react';

interface GHERiskInventoryTabProps {
  selectedClientId: string;
}

// ---------------------------------------------------------------------------
// Escalas de severidade e probabilidade do MODELO de PGR (secoes 5.4 e 5.5)
//
// As linhas vem de lib/pgrModelo.ts, as mesmas que o PDF imprime; os
// cabecalhos das colunas repetem os das tabelas do PDF. O formulario nao
// tinha os dois campos: risco novo nunca salvava, e ao editar o risco sem
// classificacao ganhava S3 x P3 - um "Medio" que ninguem avaliou.
// ---------------------------------------------------------------------------

type GrupoDaEscala = 'FISICO_QUIMICO' | 'BIOLOGICO' | 'ACIDENTE' | 'ERGONOMICO';

const semAcento = (s: string) =>
  String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

/** Qual tabela de probabilidade vale para o tipo de perigo. null: o modelo nao gradua. */
function grupoDaEscala(categoria: string, psicossocial: boolean): GrupoDaEscala | null {
  if (psicossocial) return 'ERGONOMICO';
  const c = semAcento(categoria);
  if (c.startsWith('FISIC') || c.startsWith('QUIMIC')) return 'FISICO_QUIMICO';
  if (c.startsWith('BIOLOG')) return 'BIOLOGICO';
  if (c.startsWith('ACIDENT')) return 'ACIDENTE';
  if (c.startsWith('ERGONOM')) return 'ERGONOMICO';
  return null;
}

const ESCALA_DE_PROBABILIDADE: Record<GrupoDaEscala, { titulo: string; colunas: string[]; linhas: string[][] }> = {
  FISICO_QUIMICO: {
    titulo: 'Agentes físicos e químicos (NA = nível de ação; LEO = limite de exposição)',
    colunas: ['Critério quantitativo', 'Critério qualitativo (item 9.4.1 da NR-09)'],
    linhas: PGR_PROBABILIDADE_FISICO_QUIMICO
  },
  BIOLOGICO: {
    titulo: 'Agentes biológicos',
    colunas: ['Critério'],
    linhas: PGR_PROBABILIDADE_BIOLOGICO
  },
  ACIDENTE: {
    titulo: 'Acidentes (exposição ao perigo + eficácia, subitem 1.5.4.4.5.4)',
    colunas: ['Exposição', 'Medidas existentes'],
    linhas: PGR_PROBABILIDADE_ACIDENTE
  },
  ERGONOMICO: {
    titulo: 'Fatores ergonômicos e psicossociais (exigências = duração x intensidade + eficácia, subitem 1.5.4.4.5.3)',
    colunas: ['Duração da exigência', 'Intensidade', 'Medidas existentes'],
    linhas: PGR_PROBABILIDADE_ERGONOMICO
  }
};

/** Coluna da tabela de severidade (secao 5.4) para o tipo de perigo. */
const COLUNA_DA_SEVERIDADE: Record<GrupoDaEscala, { indice: number; rotulo: string }> = {
  FISICO_QUIMICO: { indice: 3, rotulo: 'Físicos, químicos e biológicos' },
  BIOLOGICO: { indice: 3, rotulo: 'Físicos, químicos e biológicos' },
  ACIDENTE: { indice: 2, rotulo: 'Acidentes' },
  ERGONOMICO: { indice: 4, rotulo: 'Ergonômicos e psicossociais' }
};

/** 1 a 5, ou 0 (nao classificado). Nunca um valor "medio" no lugar do que falta. */
const gradacao = (v: unknown): number => {
  const n = Number(v);
  return n === 1 || n === 2 || n === 3 || n === 4 || n === 5 ? n : 0;
};

/** Os codigos 02, 03 e 04 do select de GFIP desta tela sao os que ensejam aposentadoria especial. */
const GFIP_QUE_ENSEJA = ['02', '03', '04'];

export const GHERiskInventoryTab: React.FC<GHERiskInventoryTabProps> = ({ selectedClientId }) => {
  const {
    ghes,
    environmentalRisks,
    hierarchySectors,
    hierarchyJobs,
    employees,
    occupationalRisksCatalog = [],
    addGhe,
    updateGhe,
    deleteGhe,
    addEnvironmentalRisk,
    updateEnvironmentalRisk,
    deleteEnvironmentalRisk,
    generateS2240FromGhe,
    applyRisksToTargets,
    applyExamsToTargets,
    createJobInventories,
    units,
    pgrActionPlan = []
  } = usePrevSafe();

  const hoje = dataDeHoje();

  /**
   * A situacao do risco no plano de acao do PGR (lib/planoDeAcao.ts). Risco
   * sem acao aceita sai no PGR como pendencia; o selo avisa aqui, onde o
   * risco e cadastrado, em vez de so no documento.
   */
  const situacaoNoPlano = (riskId: string) => {
    const doRisco = pgrActionPlan.filter((a) => a?.risk_id === riskId && a.status !== 'DESCARTADA');
    const aceitas = doRisco.filter(acaoAceita);
    return {
      total: doRisco.length,
      aceitas: aceitas.length,
      sugeridas: doRisco.filter((a) => a.status === 'SUGERIDA').length,
      atrasadas: aceitas.filter((a) => estaAtrasada(a, hoje)).length
    };
  };

  const clientGhes = ghes.filter(g => !selectedClientId || g.client_id === selectedClientId);
  // As listas de cargos mostravam `hierarchyJobs` inteiro: davam para marcar o
  // "Recepcionista" de OUTRA empresa, identico ao deste cliente. E o mesmo
  // defeito que ja tinha sido corrigido no select de GHE desta tela.
  const clientJobs = hierarchyJobs.filter(
    j => (!selectedClientId || j.client_id === selectedClientId) && j.status !== 'INACTIVE'
  );
  const clientSectors = hierarchySectors.filter(
    sec => (!selectedClientId || sec.client_id === selectedClientId) && sec.status !== 'INACTIVE'
  );
  const [selectedGheId, setSelectedGheId] = useState<string>(clientGhes[0]?.id || '');
  const [searchTerm, setSearchTerm] = useState('');
  // As duas formas de montar o inventario convivem: por GHE e por cargo.
  const [formaDoInventario, setFormaDoInventario] = useState<'TODOS' | 'GHE' | 'CARGO'>('TODOS');
  const gruposExibidos = clientGhes.filter(
    g => formaDoInventario === 'TODOS' || ehGrupoDeCargo(g) === (formaDoInventario === 'CARGO')
  );
  const nomesDosCargosDoGrupo = (g: SSTGroupHomogeneousExposure) =>
    (g.job_ids || []).map(id => hierarchyJobs.find(j => j.id === id)?.name).filter(Boolean).join(', ');
  const [isCargoModalOpen, setIsCargoModalOpen] = useState(false);
  const [cargosParaInventario, setCargosParaInventario] = useState<string[]>([]);

  const abrirInventarioPorCargo = () => {
    if (!selectedClientId) {
      alert('Selecione o cliente no topo da tela antes de abrir o inventário por cargo.');
      return;
    }
    setCargosParaInventario([]);
    setIsCargoModalOpen(true);
  };

  const criarInventariosPorCargo = () => {
    if (cargosParaInventario.length === 0) {
      alert('Marque ao menos um cargo.');
      return;
    }
    const ids = createJobInventories(selectedClientId, cargosParaInventario);
    if (ids[0]) setSelectedGheId(ids[0]);
    setFormaDoInventario('TODOS');
    setIsCargoModalOpen(false);
  };
  const [filterCategory, setFilterCategory] = useState<string>('ALL');

  // Search & Apply from Global Catalog Modal State
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogGroupFilter, setCatalogGroupFilter] = useState<GrupoDoSeletor | 'ALL'>('ALL');
  const [selectedCatalogRiskIds, setSelectedCatalogRiskIds] = useState<string[]>([]);

  // O catalogo tem perto de mil itens. O indice (so os ativos, com nome e
  // codigo ja sem acento) se monta uma vez por catalogo, e nao a cada tecla;
  // a busca roda sobre o valor adiado, entao a digitacao nao espera a lista; e
  // so os primeiros LIMITE_DO_SELETOR itens sao desenhados - desenhar todos
  // era o que travava o modal.
  const indiceDoCatalogo = useMemo(() => indiceDoSeletor(occupationalRisksCatalog), [occupationalRisksCatalog]);
  const buscaNoCatalogo = useDeferredValue(catalogSearch);
  const achadosNoCatalogo = useMemo(
    () => buscarNoSeletor(indiceDoCatalogo, buscaNoCatalogo, catalogGroupFilter),
    [indiceDoCatalogo, buscaNoCatalogo, catalogGroupFilter]
  );
  const exibidosDoCatalogo = achadosNoCatalogo.slice(0, LIMITE_DO_SELETOR);
  const buscaPendente = buscaNoCatalogo !== catalogSearch;
  const ativosPorGrupo = useMemo(() => {
    const contagem = new Map<GrupoDoSeletor, number>();
    indiceDoCatalogo.forEach((e) => {
      if (e.grupo) contagem.set(e.grupo, (contagem.get(e.grupo) || 0) + 1);
    });
    return contagem;
  }, [indiceDoCatalogo]);
  // Os marcados continuam marcados quando a busca muda e eles saem da lista:
  // ficam a vista aqui, com o nome, para poder desmarcar.
  const marcadosNoCatalogo = useMemo(() => {
    const porId = new Map(indiceDoCatalogo.map((e) => [e.item.id, e.item]));
    return selectedCatalogRiskIds
      .map((id) => porId.get(id))
      .filter((item): item is OccupationalRiskCatalogItem => !!item);
  }, [indiceDoCatalogo, selectedCatalogRiskIds]);
  const [catalogTargetMode, setCatalogTargetMode] = useState<'CURRENT_GHE' | 'MULTI_GHE' | 'JOB' | 'SECTOR_TREE'>('CURRENT_GHE');
  const [catalogSelectedGheIds, setCatalogSelectedGheIds] = useState<string[]>([]);
  const [catalogSelectedJobIds, setCatalogSelectedJobIds] = useState<string[]>([]);
  const [catalogSelectedSectorIds, setCatalogSelectedSectorIds] = useState<string[]>([]);
  const [catalogIncludeExams, setCatalogIncludeExams] = useState(true);
  const [catalogFeedback, setCatalogFeedback] = useState<{ count: number; examsCount: number; message: string } | null>(null);

  // Apply Multi-Target Exam Protocol Modal State
  const [isMultiExamModalOpen, setIsMultiExamModalOpen] = useState(false);
  const [multiExamForm, setMultiExamForm] = useState<{
    exam_name: string;
    exam_code_table_27: string;
    periodicity_months: number;
    triggers: Array<'ADMISSIONAL' | 'PERIODICO' | 'RETORNO_TRABALHO' | 'MUDANCA_RISCO' | 'DEMISSIONAL'>;
    mandatory_by_standard: 'NR-07' | 'NR-11' | 'NR-15' | 'NR-35' | 'NR-33' | 'NR-10' | 'CRITERIO_MEDICO';
    preparation_instructions: string;
    target_mode: 'ALL_GHES' | 'MULTI_GHE' | 'CURRENT_GHE' | 'JOB' | 'SECTOR_TREE';
    target_ghe_ids: string[];
    target_job_ids: string[];
    target_sector_ids: string[];
  }>({
    // O mesmo estado vazio de handleOpenMultiExamModal. Aqui ainda morava
    // "Audiometria" com o codigo 0295 (avaliacao clinica) e uma instrucao de
    // preparo que nenhum medico escreveu.
    exam_name: '',
    exam_code_table_27: '',
    periodicity_months: 12,
    triggers: ['ADMISSIONAL', 'PERIODICO', 'DEMISSIONAL'],
    mandatory_by_standard: 'NR-07',
    preparation_instructions: '',
    target_mode: 'MULTI_GHE',
    target_ghe_ids: [],
    target_job_ids: [],
    target_sector_ids: []
  });
  const [multiExamFeedback, setMultiExamFeedback] = useState<string | null>(null);

  // GHE Modal
  const [isGheModalOpen, setIsGheModalOpen] = useState(false);
  const [editingGhe, setEditingGhe] = useState<SSTGroupHomogeneousExposure | null>(null);
  const [gheForm, setGheForm] = useState<{
    code: string;
    name: string;
    description: string;
    sector_ids: string[];
    job_ids: string[];
    work_schedule_description: string;
    environment_description: string;
  }>({
    code: '',
    name: '',
    description: '',
    sector_ids: [],
    job_ids: [],
    // Jornada e ambiente vinham escritos ("44h semanais", "galpao industrial
    // fechado... exaustao mecanica") e iam para o PGR e o LTCAT como descricao
    // do local. So quem foi la descreve.
    work_schedule_description: '',
    environment_description: ''
  });

  // Risk Modal
  const [isRiskModalOpen, setIsRiskModalOpen] = useState(false);
  const [editingRisk, setEditingRisk] = useState<SSTEnvironmentalRisk | null>(null);
  const [riskForm, setRiskForm] = useState<{
    risk_category: RiskCategoryType;
    agent_name: string;
    risk_code_table_24: string;
    generating_source: string;
    propagation_path: string;
    operational_situation: SituacaoOperacional[];
    operational_situation_note: string;
    health_effects: string;
    evaluation_type: 'QUALITATIVA' | 'QUANTITATIVA';
    measurement_unit: string;
    measured_value: string;
    tolerance_limit: string;
    action_level: string;
    measurement_methodology: string;
    /** Data da avaliacao (AAAA-MM-DD); '' = nao informada. Alimenta o PGR. */
    evaluation_date: string;
    /** Quem avaliou; '' = nao informado. Alimenta o PGR. */
    evaluated_by: string;
    /** 1 a 5; 0 = ainda nao classificado. */
    severity: number;
    probability: number;
    /** Por que esta severidade; '' = nao justificada. Alimenta o PGR. */
    severity_justification: string;
    /** Por que esta probabilidade; '' = nao justificada. Alimenta o PGR. */
    probability_justification: string;
    epc_implemented: boolean;
    epc_description: string;
    /** Medida administrativa existente; '' = nao informada. Alimenta o PGR. */
    administrative_measures: string;
    /** Por que nao se aplica; '' = nao informado. Alimenta o PGR. */
    administrative_measures_na_reason: string;
    epi_required: boolean;
    ca_number_input: string;
    epi_name_input: string;
    special_retirement_applies: boolean;
    /** '' = nao informado: '00' afirmaria "sem exposicao a agente nocivo". */
    gfip_code: '' | '00' | '01' | '02' | '03' | '04';
    ltcat_technical_conclusion: string;
    insalubridade_applies: boolean;
    insalubridade_degree: '' | '10%' | '20%' | '40%';
    periculosidade_applies: boolean;
  }>({
    // Segunda copia do mesmo risco pre-preenchido, aqui no estado inicial.
    // Ver o comentario em handleOpenRiskModal: o inventario e a base do PGR,
    // do LTCAT, do PPP e do enquadramento de insalubridade, e nenhuma linha
    // dele pode nascer preenchida por padrao.
    risk_category: 'FÍSICO',
    agent_name: '',
    risk_code_table_24: '',
    generating_source: '',
    propagation_path: '',
    operational_situation: [],
    operational_situation_note: '',
    health_effects: '',
    evaluation_type: 'QUALITATIVA',
    measurement_unit: '',
    measured_value: '',
    tolerance_limit: '',
    action_level: '',
    measurement_methodology: '',
    evaluation_date: '',
    evaluated_by: '',
    severity: 0,
    probability: 0,
    severity_justification: '',
    probability_justification: '',
    epc_implemented: false,
    epc_description: '',
    administrative_measures: '',
    administrative_measures_na_reason: '',
    epi_required: false,
    ca_number_input: '',
    epi_name_input: '',
    special_retirement_applies: false,
    gfip_code: '',
    ltcat_technical_conclusion: '',
    insalubridade_applies: false,
    insalubridade_degree: '',
    periculosidade_applies: false
  });

  const [generatedS2240Success, setGeneratedS2240Success] = useState<string | null>(null);
  // O motivo de NAO ter gerado. Antes o clique nao produzia nada.
  const [generatedS2240Erro, setGeneratedS2240Erro] = useState<string | null>(null);

  // A eficacia aferida pelo plano de acao so continua valendo para o MESMO
  // EPC, ainda implantado. Uma regra so para o salvar e para o texto de
  // leitura do formulario: os dois tem de dizer a mesma coisa.
  const eficaciaDoEpcPreservada =
    !!editingRisk
    && !!editingRisk.epc_effective
    && !!editingRisk.epc_implemented
    && riskForm.epc_implemented
    && (riskForm.epc_description || '').trim() === (editingRisk.epc_description || '').trim();

  const activeGhe = clientGhes.find(g => g.id === selectedGheId) || clientGhes[0];
  const gheRisks = environmentalRisks.filter(r => r.ghe_id === activeGhe?.id);
  
  const filteredRisks = gheRisks.filter(r => {
    if (filterCategory !== 'ALL' && r.risk_category !== filterCategory) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return r.agent_name.toLowerCase().includes(q) || 
             r.risk_code_table_24.includes(q) ||
             r.generating_source.toLowerCase().includes(q);
    }
    return true;
  });

  // Setores do cliente com os seus cargos; cargo sem setor vai por ultimo.
  const cargosPorSetor = [
    ...clientSectors.map(setor => ({ setor, cargos: clientJobs.filter(j => j.sector_id === setor.id) })),
    { setor: null, cargos: clientJobs.filter(j => !clientSectors.some(s => s.id === j.sector_id)) }
  ].filter(s => s.setor || s.cargos.length > 0);

  // Marcar o setor marca os cargos dele; da para desmarcar um a um.
  const alternarSetorDoGhe = (setorId: string) => setGheForm(prev => {
    const doSetor = clientJobs.filter(j => j.sector_id === setorId).map(j => j.id);
    const marcado = prev.sector_ids.includes(setorId);
    return {
      ...prev,
      sector_ids: marcado ? prev.sector_ids.filter(id => id !== setorId) : [...prev.sector_ids, setorId],
      job_ids: marcado
        ? prev.job_ids.filter(id => !doSetor.includes(id))
        : [...new Set([...prev.job_ids, ...doSetor])]
    };
  });

  const alternarCargoDoGhe = (jobId: string, setorId: string) => setGheForm(prev => {
    if (prev.job_ids.includes(jobId)) return { ...prev, job_ids: prev.job_ids.filter(id => id !== jobId) };
    return {
      ...prev,
      job_ids: [...prev.job_ids, jobId],
      sector_ids: setorId ? [...new Set([...prev.sector_ids, setorId])] : prev.sector_ids
    };
  });

  const handleOpenGheModal = (ghe?: SSTGroupHomogeneousExposure) => {
    if (ghe) {
      setEditingGhe(ghe);
      setGheForm({
        code: ghe.code,
        name: ghe.name,
        description: ghe.description || '',
        sector_ids: ghe.sector_ids || [],
        job_ids: ghe.job_ids || [],
        // Era `|| '44h semanais'`: GHE sem jornada ganhava uma ao ser editado.
        work_schedule_description: ghe.work_schedule_description || '',
        environment_description: ghe.environment_description || ''
      });
    } else {
      setEditingGhe(null);
      setGheForm({
        code: proximoCodigo(ghes, selectedClientId, 'GHE'),
        name: '',
        description: '',
        sector_ids: [],
        // Nascia com os dois primeiros cargos da lista inteira ja
        // marcados - de qualquer cliente. Vinculo de cargo a GHE define quem
        // recebe risco e exame: nao se marca por conta propria.
        job_ids: [],
        // Nascia com jornada de 44h e "galpao industrial fechado... iluminacao
        // adequada conforme NR-17": uma conformidade declarada sem avaliacao.
        work_schedule_description: '',
        environment_description: ''
      });
    }
    setIsGheModalOpen(true);
  };

  const handleSaveGhe = (e: React.FormEvent) => {
    e.preventDefault();

    // Antes dava `return` em silencio: o usuario clicava em salvar, o modal
    // ficava aberto, nada acontecia e nenhuma mensagem aparecia.
    if (!gheForm.name.trim()) {
      alert('Informe o nome do GHE (ex.: "Produção — Soldagem").');
      return;
    }
    if (!gheForm.code.trim()) {
      alert('Informe o código do GHE (ex.: "GHE-01").');
      return;
    }

    if (editingGhe) {
      updateGhe(editingGhe.id, gheForm);
      setIsGheModalOpen(false);
      return;
    }

    // Sem cliente selecionado o GHE nascia com client_id vazio e sumia de
    // todos os filtros por cliente - inclusive o da tela de exames, que e onde
    // ele precisa aparecer.
    if (!selectedClientId) {
      alert('Selecione o cliente no topo da tela antes de criar o GHE.');
      return;
    }

    const unidadeDoCliente = units.find(u => u.client_id === selectedClientId);

    const created = addGhe({
      client_id: selectedClientId,
      // Era 'unit-01' fixo, um id que pode nao existir para este cliente.
      client_unit_id: unidadeDoCliente?.id || '',
      ...gheForm,
      // Era `|| 5`, e depois o efetivo INTEIRO do cliente: um GHE recem-criado
      // nao tem ninguem vinculado. Os expostos se contam pelos trabalhadores
      // com este ghe_id, como no PGR (expostosDoGhe); aqui nasce com zero.
      total_exposed_workers: 0
    });
    setSelectedGheId(created.id);
    setIsGheModalOpen(false);
  };

  const handleOpenRiskModal = (risk?: SSTEnvironmentalRisk) => {
    if (risk) {
      setEditingRisk(risk);
      setRiskForm({
        risk_category: risk.risk_category,
        agent_name: risk.agent_name,
        risk_code_table_24: risk.risk_code_table_24,
        generating_source: risk.generating_source,
        // Era `|| 'Aérea'`: risco sem via de propagacao ganhava uma ao ser editado.
        propagation_path: risk.propagation_path || '',
        operational_situation: normalizarSituacoes(risk.operational_situation),
        operational_situation_note: risk.operational_situation_note || '',
        health_effects: risk.health_effects || '',
        evaluation_type: risk.evaluation_type,
        measurement_unit: risk.measurement_unit || '',
        measured_value: risk.measured_value || '',
        tolerance_limit: risk.tolerance_limit || '',
        action_level: risk.action_level || '',
        measurement_methodology: risk.measurement_methodology || '',
        // So a data (AAAA-MM-DD) para o input type=date; sem valor, vazio.
        evaluation_date: (risk.evaluation_date || '').slice(0, 10),
        evaluated_by: risk.evaluated_by || '',
        // Era `|| 3`: o risco sem classificacao virava S3 x P3, "Medio", ao
        // abrir para editar - e salvava assim. Sem S ou P o campo fica vazio e
        // o salvar exige a classificacao.
        severity: gradacao(risk.severity),
        probability: gradacao(risk.probability),
        severity_justification: risk.severity_justification || '',
        probability_justification: risk.probability_justification || '',
        epc_implemented: risk.epc_implemented,
        epc_description: risk.epc_description || '',
        administrative_measures: risk.administrative_measures || '',
        administrative_measures_na_reason: risk.administrative_measures_na_reason || '',
        epi_required: risk.epi_required,
        ca_number_input: risk.epis?.[0]?.ca_number || '',
        epi_name_input: risk.epis?.[0]?.epi_name || '',
        special_retirement_applies: risk.special_retirement_applies,
        // `|| '00'` afirmava "sem exposicao a agente nocivo"; `|| '20%'`, o
        // grau de insalubridade. Sem valor gravado, fica sem valor.
        gfip_code: risk.gfip_code || '',
        ltcat_technical_conclusion: risk.ltcat_technical_conclusion || '',
        insalubridade_applies: risk.insalubridade_applies,
        insalubridade_degree: risk.insalubridade_degree || '',
        periculosidade_applies: risk.periculosidade_applies
      });
    } else {
      setEditingRisk(null);
      // O formulario de NOVO RISCO abria com um risco inteiro ja preenchido:
      // ruido continuo de 84,5 dB(A) medido com dosimetro NHO-01, limite de
      // tolerancia, nivel de acao, enclausuramento acustico de compressores e
      // o EPI CA 14235. Quem clicasse em salvar sem trocar campo nenhum
      // gravava, no inventario de riscos daquele cliente, uma medicao que
      // ninguem fez - e o inventario e a base do PGR, do LTCAT, do PPP e do
      // enquadramento de insalubridade. Nasce vazio.
      setRiskForm({
        risk_category: 'FÍSICO',
        agent_name: '',
        risk_code_table_24: '',
        generating_source: '',
        propagation_path: '',
        operational_situation: [],
        operational_situation_note: '',
        health_effects: '',
        evaluation_type: 'QUALITATIVA',
        measurement_unit: '',
        measured_value: '',
        tolerance_limit: '',
        action_level: '',
        measurement_methodology: '',
        evaluation_date: '',
        evaluated_by: '',
        // 0 = ainda nao classificado. Com 3 e 3 o risco ja nascia "MEDIO",
        // uma classificacao que nenhum profissional tinha feito.
        severity: 0,
        probability: 0,
        severity_justification: '',
        probability_justification: '',
        epc_implemented: false,
        epc_description: '',
        administrative_measures: '',
        administrative_measures_na_reason: '',
        epi_required: false,
        ca_number_input: '',
        epi_name_input: '',
        special_retirement_applies: false,
        // '00' afirmava "sem exposicao a agente nocivo" antes de qualquer avaliacao.
        gfip_code: '',
        ltcat_technical_conclusion: '',
        insalubridade_applies: false,
        insalubridade_degree: '',
        periculosidade_applies: false
      });
    }
    setIsRiskModalOpen(true);
  };

  const handleSaveRisk = (e: React.FormEvent) => {
    e.preventDefault();

    // Dava `return` em silencio: o modal ficava aberto e nada acontecia.
    if (!activeGhe) {
      alert('Selecione o GHE antes de cadastrar o risco.');
      return;
    }
    if (!riskForm.agent_name.trim()) {
      alert('Informe o perigo / agente de risco.');
      return;
    }
    // A Tabela 24 so vale para os agentes do Anexo IV do Decreto 3.048/1999.
    // Risco ergonomico e de acidente entram no inventario do PGR e NAO tem
    // codigo - por isso o campo deixou de ser obrigatorio.
    //
    // VAZIO E A RESPOSTA CERTA para o risco sem agente do Anexo IV. O codigo
    // 09.01.001 (ausencia de agente nocivo) NAO e o codigo desse risco: ele
    // declara, no S-2240, que o TRABALHADOR nao esta exposto a nenhum agente
    // da tabela, e o leiaute proibe informa-lo junto de outro agente. Quem o
    // gera e a montagem do evento (lib/esocialDados.ts), uma unica vez,
    // quando nenhum risco do colaborador tem codigo. Grava-lo num risco
    // ergonomico faria o evento declarar ausencia e exposicao ao mesmo tempo.
    // Excecao: o registro cuja categoria e a propria ausencia de risco.
    const codigoTabela24 = formatoDoCodigoTabela24(riskForm.risk_code_table_24).codigo;
    if (riskForm.risk_code_table_24.trim() && !consultarAgente(codigoTabela24)) {
      alert(
        `O código "${riskForm.risk_code_table_24.trim()}" não consta na Tabela 24 do eSocial.\n\n` +
        'Escolha o agente pelo seletor, ou deixe o campo vazio se este risco não ' +
        'enseja aposentadoria especial (é o caso de riscos ergonômicos, de ' +
        'acidente, frio e radiação não-ionizante).'
      );
      return;
    }
    if (
      codigoTabela24 === CODIGO_AUSENCIA_DE_RISCO &&
      riskForm.risk_category !== 'AUSÊNCIA_RISCO'
    ) {
      alert(
        'O código 09.01.001 não vai neste risco.\n\n' +
        'Ele declara a ausência de agente nocivo do trabalhador no evento ' +
        'S-2240, e o sistema o gera sozinho quando nenhum risco do ' +
        'colaborador tem agente do Anexo IV do Decreto 3.048/1999.\n\n' +
        'Para um risco sem enquadramento na Tabela 24, deixe o campo vazio.'
      );
      return;
    }
    // Alinea "b" do subitem 1.5.7.3.2: o inventario tem de dizer em que
    // situacao o perigo existe. O mesmo perigo tem probabilidade diferente na
    // operacao e na manutencao, e a nao rotineira costuma ser a pior.
    if (riskForm.operational_situation.length === 0) {
      alert(
        'Informe a situação operacional do risco.\n\n' +
        'Rotineira (R), não rotineira (NR — manutenção, limpeza, setup, parada) ' +
        'ou emergência (E). É a alínea "b" do subitem 1.5.7.3.2 da NR-01 e sem ' +
        'ela o registro do inventário fica incompleto no PGR.'
      );
      return;
    }
    if (!riskForm.severity || !riskForm.probability) {
      alert(
        'Classifique a severidade e a probabilidade.\n\n' +
        'A classificação do risco (severidade x probabilidade) define a ordem ' +
        'de prioridade do Plano de Ação e não pode ser atribuída pelo sistema.'
      );
      return;
    }

    // A classificacao vem da matriz do modelo de PGR (secao 5.6), nao de uma
    // formula desta tela. Havia duas formulas no sistema e elas divergiam:
    // score 20 saia "ALTO" aqui e "CRITICO" no catalogo de riscos, quando no
    // modelo 20 e MUITO ALTO - nivel em que a atividade nao se inicia ou e
    // interrompida ate a reducao do risco.
    const classificacao = classificarRisco(riskForm.severity, riskForm.probability);
    if (!classificacao) {
      alert('Não foi possível classificar o risco: confira a severidade e a probabilidade.');
      return;
    }
    const risk_level = classificacao.nivel;

    // EPI. Ao EDITAR, a lista era refeita do zero com o primeiro EPI e as
    // cinco condicoes em false: os demais EPIs do risco (o catalogo grava
    // varios) sumiam, e EPI do catalogo sem CA era apagado a cada correcao de
    // outro campo. Agora o mesmo EPI fica como estava; EPI novo, ou com outro
    // CA, entra com as condicoes nao verificadas.
    const caDoForm = riskForm.ca_number_input.trim();
    const nomeDoForm = riskForm.epi_name_input.trim();
    const episAnteriores = editingRisk?.epis || [];
    const primeiroAnterior = episAnteriores[0];
    const mesmoEpi =
      !!primeiroAnterior
      && (primeiroAnterior.ca_number || '').trim() === caDoForm
      && (primeiroAnterior.epi_name || '').trim() === nomeDoForm;
    const mesmoCa = !!primeiroAnterior && !!caDoForm && (primeiroAnterior.ca_number || '').trim() === caDoForm;
    // EPI novo so se grava com CA (a regra que ja existia). Antes ele sumia em
    // silencio e o risco ficava "EPI exigido" sem EPI nenhum.
    if (riskForm.epi_required && !caDoForm && !mesmoEpi) {
      alert('Informe o número do C.A. do EPI exigido, ou desmarque "EPI exigido".');
      return;
    }

    const epis = !riskForm.epi_required
      ? []
      : mesmoEpi
        ? episAnteriores
        : mesmoCa
          // Mesmo CA, nome corrigido: e o mesmo EPI, e o que foi verificado nele vale.
          ? [{ ...primeiroAnterior, epi_name: nomeDoForm }, ...episAnteriores.slice(1)]
          : caDoForm ? [
      {
        ca_number: caDoForm,
        epi_name: nomeDoForm,
        // AS CINCO CONDICOES VINHAM `true`, SEM CAMPO NENHUM NA TELA.
        //
        // Sao elas que decidem se a exposicao conta para APOSENTADORIA
        // ESPECIAL: havendo EPI comprovadamente eficaz, o periodo deixa de
        // contar. Afirma-las sem que ninguem tivesse verificado o uso
        // ininterrupto, a troca periodica e as condicoes de higienizacao
        // retirava o direito do trabalhador por preenchimento automatico.
        //
        // Comecam false: o responsavel tecnico declara cada uma quando
        // verificar. Falso aqui significa "nao verificado", e a exposicao
        // continua contando - que e o lado seguro do erro.
        is_effective: false,
        complies_with_nr06: false,
        uninterrupted_use: false,
        periodic_replacement: false,
        hygienic_conditions: false
      },
      ...episAnteriores.slice(1)
    ] : [];

    // O select de GFIP desta tela diz quais codigos ensejam aposentadoria
    // especial (02, 03 e 04). O campo special_retirement_applies nao tinha
    // entrada no formulario e ficava false em todo risco manual, mesmo com
    // GFIP 04 - o card dizia "Sem Aposentadoria" e o LTCAT nao o listava.
    // Sem GFIP informado, fica o que estava.
    const aposentadoriaEspecial = riskForm.gfip_code
      ? GFIP_QUE_ENSEJA.includes(riskForm.gfip_code)
      : riskForm.special_retirement_applies;

    const riskPayload = {
      client_id: activeGhe.client_id,
      // 'unit-01' e um id que pode nao existir para este cliente.
      client_unit_id: activeGhe.client_unit_id || '',
      ghe_id: activeGhe.id,
      risk_category: riskForm.risk_category,
      // Normalizado NN.NN.NNN, ou vazio: vazio e "sem agente do Anexo IV".
      risk_code_table_24: codigoTabela24,
      agent_name: riskForm.agent_name,
      generating_source: riskForm.generating_source,
      propagation_path: riskForm.propagation_path,
      operational_situation: riskForm.operational_situation,
      operational_situation_note: riskForm.operational_situation_note.trim() || undefined,
      health_effects: riskForm.health_effects,
      evaluation_type: riskForm.evaluation_type,
      measured_value: riskForm.measured_value || undefined,
      measurement_unit: riskForm.measurement_unit || undefined,
      tolerance_limit: riskForm.tolerance_limit || undefined,
      action_level: riskForm.action_level || undefined,
      measurement_methodology: riskForm.measurement_methodology || undefined,
      evaluation_date: riskForm.evaluation_date || undefined,
      evaluated_by: riskForm.evaluated_by.trim() || undefined,
      probability: classificacao.probabilidade,
      severity: classificacao.severidade,
      risk_level,
      severity_justification: riskForm.severity_justification.trim() || undefined,
      probability_justification: riskForm.probability_justification.trim() || undefined,
      epc_implemented: riskForm.epc_implemented,
      epc_description: riskForm.epc_description || undefined,
      administrative_measures: riskForm.administrative_measures.trim() || undefined,
      administrative_measures_na_reason: riskForm.administrative_measures_na_reason.trim() || undefined,
      // Implantado e eficaz sao coisas diferentes: a NR-01 exige o
      // acompanhamento da EFICACIA das medidas (subitem 1.5.5.3). Copiar um
      // no outro dava por aferida uma eficacia que ninguem mediu.
      //
      // A eficacia e registrada pelo plano de acao: e a afericao gravada la
      // que marca o EPC como eficaz (lib/planoDeAcao.ts, efeitoNoRisco). Este
      // formulario gravava false sempre, inclusive ao EDITAR, e apagava a
      // eficacia aferida a cada correcao de outro campo. Fica a anterior
      // enquanto o EPC continuar implantado e for o mesmo; EPC novo, trocado
      // ou retirado volta a "nao verificado".
      epc_effective: eficaciaDoEpcPreservada,
      epi_required: riskForm.epi_required,
      epis,
      special_retirement_applies: aposentadoriaEspecial,
      gfip_code: riskForm.gfip_code || undefined,
      ltcat_technical_conclusion: riskForm.ltcat_technical_conclusion,
      insalubridade_applies: riskForm.insalubridade_applies,
      insalubridade_degree: riskForm.insalubridade_degree || undefined,
      periculosidade_applies: riskForm.periculosidade_applies,
      status: 'ACTIVE' as const
    };

    if (editingRisk) {
      updateEnvironmentalRisk(editingRisk.id, riskPayload);
    } else {
      addEnvironmentalRisk(riskPayload);
    }
    setIsRiskModalOpen(false);
  };

  const handleOpenCatalogModal = () => {
    setSelectedCatalogRiskIds([]);
    setCatalogSearch('');
    setCatalogGroupFilter('ALL');
    setCatalogTargetMode('CURRENT_GHE');
    setCatalogSelectedGheIds(activeGhe ? [activeGhe.id] : clientGhes.map(g => g.id));
    setCatalogSelectedJobIds([]);
    setCatalogSelectedSectorIds([]);
    setCatalogFeedback(null);
    setIsCatalogModalOpen(true);
  };

  const handleExecuteCatalogApply = () => {
    if (selectedCatalogRiskIds.length === 0) return;

    let targetGheIdsToUse = catalogSelectedGheIds;
    if (catalogTargetMode === 'CURRENT_GHE' && activeGhe) {
      targetGheIdsToUse = [activeGhe.id];
    }

    const res = applyRisksToTargets({
      client_id: selectedClientId || activeGhe?.client_id,
      risk_catalog_ids: selectedCatalogRiskIds,
      target_mode: (catalogTargetMode === 'CURRENT_GHE' || catalogTargetMode === 'MULTI_GHE') ? 'GHE' : catalogTargetMode,
      target_ghe_ids: targetGheIdsToUse,
      target_job_ids: catalogSelectedJobIds,
      target_sector_ids: catalogSelectedSectorIds,
      include_suggested_exams: catalogIncludeExams
    });

    // Aplicou: a selecao se desfaz, e o botao espera uma nova escolha.
    if (res.created_risks_count + res.created_exams_count > 0) setSelectedCatalogRiskIds([]);

    setCatalogFeedback({
      count: res.created_risks_count + res.created_exams_count,
      examsCount: res.created_exams_count,
      message: res.message
    });
  };

  const handleOpenMultiExamModal = () => {
    // Vinha pre-preenchido com "Audiometria Tonal Ocupacional" e codigo 0295,
    // que e Avaliacao clinica ocupacional. Quem nao trocasse aplicava
    // audiometria com o codigo da consulta clinica.
    setMultiExamForm({
      exam_name: '',
      exam_code_table_27: '',
      periodicity_months: 12,
      triggers: ['ADMISSIONAL', 'PERIODICO', 'DEMISSIONAL'],
      mandatory_by_standard: 'NR-07',
      preparation_instructions: '',
      target_mode: 'MULTI_GHE',
      target_ghe_ids: clientGhes.map(g => g.id),
      target_job_ids: [],
      target_sector_ids: []
    });
    setMultiExamFeedback(null);
    setIsMultiExamModalOpen(true);
  };

  const handleExecuteMultiExamApply = (e: React.FormEvent) => {
    e.preventDefault();

    // Tambem dava `return` em silencio.
    if (!multiExamForm.exam_code_table_27) {
      alert('Escolha o exame na Tabela 27 do eSocial.');
      return;
    }
    if (!codigoExisteNaTabela27(multiExamForm.exam_code_table_27)) {
      alert(
        `O código ${multiExamForm.exam_code_table_27} não consta na Tabela 27. ` +
        'Escolha o procedimento na lista.'
      );
      return;
    }
    if (clientGhes.length === 0 && multiExamForm.target_mode !== 'JOB') {
      alert(
        'Este cliente ainda não tem nenhum GHE. Crie o GHE primeiro, no botão "Novo GHE" ' +
        'desta mesma tela — o exame é aplicado a um GHE.'
      );
      return;
    }

    const res = applyExamsToTargets({
      client_id: selectedClientId || activeGhe?.client_id,
      exam_catalog_items: [{
        exam_name: multiExamForm.exam_name,
        exam_code_table_27: multiExamForm.exam_code_table_27,
        periodicity_months: multiExamForm.periodicity_months,
        triggers: multiExamForm.triggers,
        mandatory_by_standard: multiExamForm.mandatory_by_standard,
        preparation_instructions: multiExamForm.preparation_instructions
      }],
      // Cada destino manda so a sua lista. Iam as duas juntas, e a de GHE abre
      // com todos marcados: "por cargo" aplicava o exame ao cliente inteiro.
      target_ghe_ids: multiExamForm.target_mode === 'JOB'
        ? []
        : multiExamForm.target_mode === 'CURRENT_GHE'
          ? (activeGhe ? [activeGhe.id] : [])
          : (multiExamForm.target_mode === 'ALL_GHES' ? clientGhes.map(g => g.id) : multiExamForm.target_ghe_ids),
      target_job_ids: multiExamForm.target_mode === 'JOB' ? multiExamForm.target_job_ids : []
    });

    setMultiExamFeedback(res.message);
  };

  const handleGenerateS2240 = () => {
    if (!activeGhe) return;
    // Sem evento, o botao nao fazia NADA: nem gerava, nem dizia por que.
    setGeneratedS2240Erro(null);
    const { evento, motivo } = generateS2240FromGhe(activeGhe.id);
    if (evento) {
      setGeneratedS2240Success(
        `Evento S-2240 (${evento.event_number}) gerado para ${activeGhe.name}, com a exposição de `
        + `${evento.worker_name}. Campos conferidos; não validado contra o XSD, não assinado e não transmitido.`
      );
      setTimeout(() => setGeneratedS2240Success(null), 6000);
    } else {
      setGeneratedS2240Erro(motivo);
    }
  };

  return (
    <div className="space-y-6" id="ghe-risk-inventory-tab-container">
      {/* Top Banner Alert for S-2240 */}
      {generatedS2240Success && (
        <div className="p-4 bg-marca-suave border border-marca-borda rounded-xl flex items-center justify-between text-xs text-marca-escura animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-marca-escura" />
            <span className="font-semibold">{generatedS2240Success}</span>
          </div>
          <span className="text-[11px] bg-marca text-slate-950 font-bold px-2 py-1 rounded">S-2240 Gerado</span>
        </div>
      )}

      {generatedS2240Erro && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start justify-between gap-3 text-xs text-amber-800 animate-in fade-in">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
            <span className="font-semibold">{generatedS2240Erro}</span>
          </div>
          <button
            type="button"
            onClick={() => setGeneratedS2240Erro(null)}
            className="text-amber-700 hover:text-amber-800 font-bold shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Main Split Layout: Left GHE List, Right Risk Inventory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: GHE Selector and Management (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-superficie border border-borda rounded-xl p-4 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-tinta text-sm flex items-center gap-2">
                  <Layers className="w-4 h-4 text-teal-700" />
                  Grupos de Exposição ({clientGhes.length})
                </h3>
                <p className="text-[11px] text-tinta-2">Inventário por GHE, por cargo, ou os dois</p>
              </div>
              <button
                type="button"
                id="create-ghe-btn"
                onClick={() => handleOpenGheModal()}
                className="bg-marca-escura text-white px-2.5 py-1.5 font-bold text-xs rounded-lg transition-all flex items-center gap-1 shadow-sm hover:opacity-90"
              >
                <Plus className="w-3.5 h-3.5" />
                Novo GHE
              </button>
            </div>

            <button
              type="button"
              id="create-job-inventory-btn"
              onClick={abrirInventarioPorCargo}
              className="w-full px-2.5 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta border border-borda font-bold text-xs rounded-lg flex items-center justify-center gap-1.5"
            >
              <Briefcase className="w-3.5 h-3.5 text-teal-700" />
              Novo inventário por cargo
            </button>

            <div className="grid grid-cols-3 gap-1 p-1 bg-fundo border border-borda rounded-lg" role="group" aria-label="Forma do inventário">
              {([['TODOS', 'Todos'], ['GHE', 'Por GHE'], ['CARGO', 'Por cargo']] as const).map(([valor, rotulo]) => (
                <button
                  key={valor}
                  type="button"
                  aria-pressed={formaDoInventario === valor}
                  onClick={() => setFormaDoInventario(valor)}
                  className={`px-2 py-1.5 rounded text-[11px] font-semibold ${
                    formaDoInventario === valor ? 'bg-marca-escura text-white' : 'text-tinta-2 hover:text-tinta'
                  }`}
                >
                  {rotulo}
                </button>
              ))}
            </div>

            {/* Quick Bulk Actions for GHE / Jobs */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                id="sidebar-btn-search-catalog"
                onClick={handleOpenCatalogModal}
                className="px-2 py-2 bg-teal-50 hover:bg-teal-50 text-teal-700 border border-teal-700/60 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                title="Buscar no catálogo global da Tabela 24 do eSocial e aplicar em lote"
              >
                <Search className="w-3.5 h-3.5 text-teal-700" />
                <span>Buscar Riscos</span>
              </button>
              <button
                type="button"
                id="sidebar-btn-multi-exam"
                onClick={handleOpenMultiExamModal}
                className="px-2 py-2 bg-teal-50 hover:bg-teal-50 text-teal-700 border border-teal-700/60 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                title="Aplicar exames clínicos e complementares a múltiplos GHEs ou cargos"
              >
                <Stethoscope className="w-3.5 h-3.5 text-teal-700" />
                <span>Aplicar Exame</span>
              </button>
            </div>

            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {gruposExibidos.length === 0 && (
                <p className="text-xs text-tinta-2 text-center py-4">Nenhum grupo nesta visão.</p>
              )}
              {gruposExibidos.map((ghe) => {
                const isSelected = ghe.id === activeGhe?.id;
                const riskCount = environmentalRisks.filter(r => r.ghe_id === ghe.id).length;

                return (
                  <div
                    key={ghe.id}
                    id={`ghe-card-${ghe.id}`}
                    onClick={() => setSelectedGheId(ghe.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-teal-700/10 border-teal-500/40 text-tinta shadow-md'
                        : 'bg-fundo border-borda text-tinta hover:border-borda hover:bg-superficie-2'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded ${
                            isSelected ? 'bg-marca-escura text-white' : 'bg-superficie-2 text-tinta'
                          }`}>
                            {ghe.code}
                          </span>
                          <span className="font-bold text-xs">{ghe.name}</span>
                        </div>
                        {/* Sem descricao, dizia "Ambiente fabril com riscos fisicos e
                            quimicos mapeados" - de qualquer GHE, mapeado ou nao. */}
                        <p className="text-[11px] text-tinta-2 line-clamp-2">
                          {ghe.description || <span className="italic text-tinta-2">Sem descrição</span>}
                        </p>
                        <p className="text-[11px] text-tinta-2">
                          {ehGrupoDeCargo(ghe) ? (
                            <strong className="text-teal-700">Inventário por cargo</strong>
                          ) : (
                            <>Cargos: {nomesDosCargosDoGrupo(ghe) || <span className="text-amber-800 font-semibold">nenhum vinculado</span>}</>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleOpenGheModal(ghe); }}
                          className="p-1 text-tinta-2 hover:text-teal-700 rounded"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); deleteGhe(ghe.id); }}
                          className="p-1 text-tinta-2 hover:text-rose-700 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-tinta-2 mt-2 pt-2 border-t border-borda">
                      <span>Riscos caracterizados: <strong className="text-teal-700">{riskCount}</strong></span>
                      <span className="flex items-center gap-1">
                        Ver Inventário <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side: Active GHE Detailed Risk Inventory (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          {activeGhe ? (
            <div className="bg-superficie border border-borda rounded-xl p-5 shadow-sm space-y-5">
              {/* Header GHE Details */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-borda">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="bg-marca-escura text-white px-2 py-0.5 font-bold text-xs font-mono rounded whitespace-nowrap">
                      {activeGhe.code}
                    </span>
                    <h3 className="font-bold text-base text-tinta">{activeGhe.name}</h3>
                  </div>
                  <p className="text-xs text-tinta-2 mt-1">{activeGhe.description}</p>
                  <p className="text-xs text-tinta-2 mt-1">
                    <strong>{ehGrupoDeCargo(activeGhe) ? 'Só o cargo:' : 'Cargos do GHE:'}</strong>{' '}
                    {nomesDosCargosDoGrupo(activeGhe) || 'nenhum vinculado — edite o GHE para vincular'}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    id="btn-search-catalog-header"
                    onClick={handleOpenCatalogModal}
                    className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm"
                    title="Buscar no catálogo oficial de riscos (Tabela 24) e aplicar"
                  >
                    <Search className="w-4 h-4" />
                    Buscar no Catálogo
                  </button>
                  <button
                    type="button"
                    id="btn-multi-exam-header"
                    onClick={handleOpenMultiExamModal}
                    className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm"
                    title="Aplicar exames a este ou múltiplos GHEs/Cargos"
                  >
                    <Stethoscope className="w-4 h-4" />
                    Aplicar Exame
                  </button>
                  <button
                    type="button"
                    id="gen-s2240-btn"
                    onClick={handleGenerateS2240}
                    className="px-3 py-1.5 bg-marca-escura hover:opacity-90 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm"
                  >
                    <FileCode2 className="w-4 h-4" />
                    Gerar S-2240
                  </button>
                  <button
                    type="button"
                    id="add-risk-btn"
                    onClick={() => handleOpenRiskModal()}
                    className="bg-marca-escura text-white px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm hover:opacity-90"
                  >
                    <Plus className="w-4 h-4" />
                    Caracterizar Manual
                  </button>
                </div>
              </div>

              {/* Filters & Search */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1">
                  {['ALL', 'FÍSICO', 'QUÍMICO', 'BIOLÓGICO', 'ERGONÔMICO', 'ACIDENTES'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFilterCategory(cat)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                        filterCategory === cat
                          ? 'bg-marca-escura text-white'
                          : 'bg-fundo text-tinta-2 hover:text-tinta border border-borda'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-tinta-2 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar agente, código ou fonte..."
                    className="w-full bg-fundo border border-borda rounded-lg pl-9 pr-3 py-1.5 text-xs text-tinta placeholder-tinta-3 focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              {/* Modelo B em qualquer largura: cartao, alvo grande, tipo
                  pesado. A tabela densa que ficava aqui a partir de `lg`
                  saiu -- o sistema inteiro passa a falar uma lingua so.
                  Ela esta no historico, se a densidade fizer falta. */}
              <div className="space-y-3" id="risk-inventory-list">
                {filteredRisks.length === 0 ? (
                  <div className="text-center py-10 bg-fundo rounded-xl border border-borda p-6 space-y-2">
                    <ShieldAlert className="w-8 h-8 text-tinta-2 mx-auto" />
                    <p className="text-sm font-semibold text-tinta">Nenhum risco ambiental caracterizado neste inventário</p>
                    <p className="text-xs text-tinta-2">Clique em &ldquo;Caracterizar Risco&rdquo; para adicionar ruído, calor, produtos químicos ou agentes de acidentes.</p>
                  </div>
                ) : (
                  filteredRisks.map((risk) => (
                    <div
                      key={risk.id}
                      id={`risk-card-${risk.id}`}
                      className="bg-fundo border-2 border-borda hover:border-borda-forte rounded-xl p-4 space-y-3 transition-all"
                    >
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            {/* Ergonomico e acidente nao tem codigo na Tabela 24: o selo
                                saia "Tabela 24:" vazio. */}
                            {risk.risk_code_table_24 && (
                              <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/30 text-amber-800 text-[11px] font-bold font-mono rounded">
                                Tabela 24: {risk.risk_code_table_24}
                              </span>
                            )}
                            <span className="px-2 py-0.5 bg-superficie-2 text-tinta text-[11px] font-semibold rounded">
                              {risk.risk_category}
                            </span>
                            <span className="text-[15px] font-bold text-tinta leading-tight">{risk.agent_name}</span>
                          </div>
                          <p className="text-xs text-tinta-2">
                            <strong>Fonte Geradora:</strong> {risk.generating_source}
                          </p>
                          {(() => {
                            const plano = situacaoNoPlano(risk.id);
                            return (
                              <div className="flex items-center gap-1.5 flex-wrap pt-0.5" title="Situação do risco no plano de ação do PGR (aba 2.1)">
                                {plano.total === 0 ? (
                                  <span className="px-1.5 py-0.5 bg-amber-500/10 border border-amber-500/30 text-amber-800 text-[11px] font-semibold rounded">
                                    sem ação no plano
                                  </span>
                                ) : (
                                  <>
                                    {plano.aceitas > 0 && (
                                      <span className="px-1.5 py-0.5 bg-marca-suave border border-marca-borda text-marca-escura text-[11px] font-semibold rounded">
                                        {plano.aceitas} ação(ões) aceita(s)
                                      </span>
                                    )}
                                    {plano.sugeridas > 0 && (
                                      <span className="px-1.5 py-0.5 bg-teal-500/10 border border-teal-500/30 text-teal-800 text-[11px] font-semibold rounded">
                                        {plano.sugeridas} sugestão(ões)
                                      </span>
                                    )}
                                    {plano.atrasadas > 0 && (
                                      <span className="px-1.5 py-0.5 bg-rose-500/10 border border-rose-500/30 text-rose-700 text-[11px] font-semibold rounded">
                                        {plano.atrasadas} atrasada(s)
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                            );
                          })()}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenRiskModal(risk)}
                            className="p-3.5 text-tinta-2 hover:text-teal-700 hover:bg-superficie-2 rounded transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteEnvironmentalRisk(risk.id)}
                            className="p-3.5 text-tinta-2 hover:text-rose-700 hover:bg-superficie-2 rounded transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Metrics & Controls Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-borda text-xs">
                        {(() => {
                          // Trilho da travessia: so aparece quando ha numero
                          // de verdade nos dois lados. O limite e texto livre
                          // ("85.0 dB(A) para 8h"), entao quando nao da para
                          // extrair numero a celula fica como sempre foi --
                          // melhor sem trilho que com um limite suposto.
                          const t = travessiaDoRisco(risk);
                          return (
                            <div className="bg-superficie p-2 rounded border border-borda">
                              <span className="text-[11px] text-tinta-2 block font-semibold">Avaliação</span>
                              <span className="font-bold text-tinta">{risk.evaluation_type}</span>
                              {risk.measured_value && (
                                <span className="text-[11px] text-teal-700 block font-mono">
                                  {risk.measured_value} {risk.measurement_unit}
                                </span>
                              )}
                              {t && (
                                <TrilhoLimiar
                                  travessia={t}
                                  unidade={risk.measurement_unit}
                                  textoLimite={risk.tolerance_limit}
                                  className="mt-2"
                                />
                              )}
                            </div>
                          );
                        })()}

                        {(() => {
                          // A classificacao sai da matriz do modelo, e nao do
                          // risk_level gravado: sem S ou P, "nao classificado".
                          const c = classificarRisco(risk.severity, risk.probability);
                          return (
                            <div className="bg-superficie p-2 rounded border border-borda">
                              <span className="text-[11px] text-tinta-2 block font-semibold">Matriz de Risco</span>
                              {c ? (
                                <>
                                  <span className="font-bold text-amber-700">{c.rotulo}</span>
                                  <span className="text-[11px] text-tinta-2 block">
                                    S{c.severidade} × P{c.probabilidade} = {c.score}
                                  </span>
                                </>
                              ) : (
                                <span className="font-bold text-amber-700 block text-[11px]">não classificado</span>
                              )}
                            </div>
                          );
                        })()}

                        <div className="bg-superficie p-2 rounded border border-borda">
                          <span className="text-[11px] text-tinta-2 block font-semibold">EPI / EPC</span>
                          <span className="text-tinta block text-[11px]">
                            {/* `|| 'Sim'` saia como "CA Sim". */}
                            {risk.epi_required
                              ? `EPI: CA ${risk.epis?.[0]?.ca_number || 'não informado'}`
                              : 'EPI: Não'}
                          </span>
                          <span className="text-[11px] text-tinta-2 block">
                            {/* "Ativo" nao dizia se a eficacia foi aferida. */}
                            EPC: {risk.epc_implemented
                              ? (risk.epc_effective ? 'implantado, eficaz (aferido)' : 'implantado')
                              : 'Não'}
                          </span>
                        </div>

                        <div className="bg-superficie p-2 rounded border border-borda">
                          <span className="text-[11px] text-tinta-2 block font-semibold">LTCAT / GFIP</span>
                          {/* `|| '00'` dizia "sem exposicao" de risco sem codigo informado,
                              e "Sem Aposentadoria" saia para todo risco sem o campo. */}
                          <span className="font-mono text-tinta block text-[11px]">
                            GFIP: {risk.gfip_code || <span className="font-sans text-amber-700">não informado</span>}
                          </span>
                          <span className="text-[11px] block font-semibold">
                            {risk.special_retirement_applies || GFIP_QUE_ENSEJA.includes(risk.gfip_code || '')
                              ? <span className="text-rose-700">Aposentadoria especial</span>
                              : risk.gfip_code
                                ? <span className="text-marca-escura">Sem aposentadoria especial</span>
                                : <span className="text-amber-700">enquadramento não informado</span>}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="bg-superficie border border-borda rounded-xl p-8 text-center text-tinta-2">
              Selecione ou crie um GHE para visualizar e gerenciar seu inventário de riscos.
            </div>
          )}
        </div>
      </div>

      {/* GHE Modal */}
      {isGheModalOpen && (
        <div className="fixed inset-0 bg-fundo backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-superficie border border-borda rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-sm animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-borda pb-3">
              <h3 className="text-base font-bold text-tinta flex items-center gap-2">
                <Layers className="w-5 h-5 text-teal-700" />
                {editingGhe ? (ehGrupoDeCargo(editingGhe) ? 'Editar Inventário do Cargo' : 'Editar Grupo de Exposição (GHE)') : 'Cadastrar Novo GHE'}
              </h3>
              <button 
                type="button" 
                onClick={() => setIsGheModalOpen(false)}
                className="text-tinta-2 hover:text-tinta text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveGhe} className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-tinta-2 font-semibold mb-1">Código GHE</label>
                  <input
                    type="text"
                    required
                    placeholder="GHE-01"
                    value={gheForm.code}
                    onChange={(e) => setGheForm({ ...gheForm, code: e.target.value })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta font-mono focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-tinta-2 font-semibold mb-1">{ehGrupoDeCargo(editingGhe) ? 'Setor / Cargo' : 'Nome do GHE'}</label>
                  <input
                    type="text"
                    required
                    readOnly={ehGrupoDeCargo(editingGhe)}
                    placeholder="GHE 01 - Soldadores e Mecânicos"
                    value={gheForm.name}
                    onChange={(e) => setGheForm({ ...gheForm, name: e.target.value })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              {!ehGrupoDeCargo(editingGhe) && (
                <fieldset className="space-y-2" id="ghe-cargos">
                  <legend className="block text-tinta-2 font-semibold mb-1">
                    Setores e cargos do GHE ({gheForm.job_ids.length} cargo(s))
                  </legend>
                  <div className="max-h-56 overflow-y-auto border border-borda rounded-lg divide-y divide-borda">
                    {cargosPorSetor.length === 0 && (
                      <p className="p-3 text-tinta-2">Nenhum setor ou cargo cadastrado para este cliente (Hierarquia).</p>
                    )}
                    {cargosPorSetor.map(({ setor, cargos }) => (
                      <div key={setor?.id || 'sem-setor'} className="p-2 space-y-1">
                        {setor ? (
                          <label className="flex items-center gap-2 font-bold text-tinta cursor-pointer">
                            <input type="checkbox" checked={gheForm.sector_ids.includes(setor.id)} onChange={() => alternarSetorDoGhe(setor.id)} />
                            {setor.name}
                          </label>
                        ) : <span className="font-bold text-tinta">Sem setor</span>}
                        {cargos.map(job => {
                          const outros = gruposDoCargo(ghes, job.client_id, job.id).filter(g => g.id !== editingGhe?.id);
                          return (
                            <label key={job.id} className="flex items-start gap-2 pl-6 py-0.5 text-tinta cursor-pointer">
                              <input type="checkbox" className="mt-0.5" checked={gheForm.job_ids.includes(job.id)} onChange={() => alternarCargoDoGhe(job.id, job.sector_id)} />
                              <span>
                                {job.name}
                                {outros.length > 0 && <span className="text-tinta-2"> — também em {outros.map(g => g.code).join(', ')}</span>}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-tinta-2">
                    Um cargo pode estar em mais de um grupo: o trabalhador soma os riscos e exames de todos.
                    Quem já ocupa o cargo entra no grupo ao salvar.
                  </p>
                </fieldset>
              )}

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">Descrição do Grupo e Atividades</label>
                <textarea
                  rows={2}
                  value={gheForm.description}
                  onChange={(e) => setGheForm({ ...gheForm, description: e.target.value })}
                  placeholder="Descreva as tarefas e postos de trabalho..."
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">Descrição do Ambiente Físico (PGR/LTCAT)</label>
                <textarea
                  rows={2}
                  value={gheForm.environment_description}
                  onChange={(e) => setGheForm({ ...gheForm, environment_description: e.target.value })}
                  placeholder="Estrutura, piso, ventilação, iluminação..."
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">Jornada de Trabalho e Escala</label>
                <input
                  type="text"
                  value={gheForm.work_schedule_description}
                  onChange={(e) => setGheForm({ ...gheForm, work_schedule_description: e.target.value })}
                  placeholder="Ex.: 44h semanais, 07:00 às 17:00, 1h de intervalo"
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-borda">
                <button
                  type="button"
                  onClick={() => setIsGheModalOpen(false)}
                  className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta font-semibold rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-marca-escura text-white px-4 py-2 font-bold rounded-lg shadow-sm hover:opacity-90"
                >
                  Salvar GHE
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inventário por cargo */}
      {isCargoModalOpen && (
        <div className="fixed inset-0 bg-fundo backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="titulo-inventario-cargo" className="bg-superficie border border-borda rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-sm max-h-[90vh] overflow-y-auto text-xs">
            <h3 id="titulo-inventario-cargo" className="text-base font-bold text-tinta flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-teal-700" />
              Novo inventário por cargo
            </h3>
            <p className="text-tinta-2">
              Para cargos com riscos diferentes dos demais do setor. Cada cargo marcado ganha um inventário só dele.
            </p>
            <div className="max-h-72 overflow-y-auto border border-borda rounded-lg divide-y divide-borda">
              {clientJobs.length === 0 && <p className="p-3 text-tinta-2">Nenhum cargo cadastrado para este cliente (Hierarquia).</p>}
              {cargosPorSetor.filter(s => s.cargos.length > 0).map(({ setor, cargos }) => (
                <div key={setor?.id || 'sem-setor'} className="p-2 space-y-1">
                  <span className="font-bold text-tinta">{setor?.name || 'Sem setor'}</span>
                  {cargos.map(job => {
                    const grupos = gruposDoCargo(ghes, job.client_id, job.id);
                    const jaTem = grupos.some(ehGrupoDeCargo);
                    return (
                      <label key={job.id} className={`flex items-start gap-2 pl-4 py-0.5 ${jaTem ? 'text-tinta-2' : 'text-tinta cursor-pointer'}`}>
                        <input
                          type="checkbox"
                          className="mt-0.5"
                          disabled={jaTem}
                          checked={jaTem || cargosParaInventario.includes(job.id)}
                          onChange={() => setCargosParaInventario(prev => (
                            prev.includes(job.id) ? prev.filter(id => id !== job.id) : [...prev, job.id]
                          ))}
                        />
                        <span>
                          {job.name}
                          {grupos.length > 0 && (
                            <span className="text-tinta-2"> — {jaTem ? 'já tem inventário próprio' : `também em ${grupos.map(g => g.code).join(', ')}`}</span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-borda">
              <button type="button" onClick={() => setIsCargoModalOpen(false)} className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta font-semibold rounded-lg">
                Cancelar
              </button>
              <button type="button" onClick={criarInventariosPorCargo} className="bg-marca-escura text-white px-4 py-2 font-bold rounded-lg shadow-sm hover:opacity-90">
                Criar inventário
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Risk Characterization Modal */}
      {isRiskModalOpen && (
        <div className="fixed inset-0 bg-fundo backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-superficie border border-borda rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-sm animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-borda pb-3">
              <h3 className="text-base font-bold text-tinta flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-teal-700" />
                {editingRisk ? 'Editar Caracterização do Risco' : 'Caracterizar Novo Fator de Risco (PGR / S-2240)'}
              </h3>
              <button 
                type="button" 
                onClick={() => setIsRiskModalOpen(false)}
                className="text-tinta-2 hover:text-tinta text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveRisk} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Categoria do Risco</label>
                  <select
                    value={riskForm.risk_category}
                    onChange={(e) => setRiskForm({ ...riskForm, risk_category: e.target.value as any })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500 font-bold"
                  >
                    <option value="FÍSICO">Físico</option>
                    <option value="QUÍMICO">Químico</option>
                    <option value="BIOLÓGICO">Biológico</option>
                    <option value="ERGONÔMICO">Ergonômico</option>
                    <option value="ACIDENTES">Acidentes / Mecânicos</option>
                    <option value="AUSÊNCIA_RISCO">Ausência de Risco</option>
                  </select>
                </div>

                <div>
                  {/* Opcional de proposito: a Tabela 24 so lista os agentes do
                      Anexo IV do Decreto 3.048/1999 (aposentadoria especial).
                      Risco ergonomico, de acidente, frio e radiacao
                      nao-ionizante entram no inventario pela NR-01 sem codigo
                      nenhum - o `required` que havia aqui obrigava a inventar
                      um, e o placeholder 01.01.001 e arsenio. O 09.01.001
                      tambem nao e a saida: ele e gerado no S-2240, nao gravado
                      no risco (ver handleSaveRisk). */}
                  <label className="block text-tinta-2 font-semibold mb-1">
                    Código Tabela 24 eSocial{' '}
                    <span className="font-normal">(opcional — só agentes do Anexo IV)</span>
                  </label>
                  <SeletorTabela24
                    codigo={riskForm.risk_code_table_24}
                    onSelecionar={(a) =>
                      setRiskForm({ ...riskForm, risk_code_table_24: a.codigo })
                    }
                    onLimpar={() => setRiskForm({ ...riskForm, risk_code_table_24: '' })}
                  />
                </div>

                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Nome do Agente Nocivo</label>
                  <input
                    type="text"
                    required
                    value={riskForm.agent_name}
                    onChange={(e) => setRiskForm({ ...riskForm, agent_name: e.target.value })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">Fonte Geradora do Risco</label>
                <input
                  type="text"
                  required
                  value={riskForm.generating_source}
                  onChange={(e) => setRiskForm({ ...riskForm, generating_source: e.target.value })}
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              {/* Situacao operacional — alinea "b" do subitem 1.5.7.3.2 */}
              <div className="p-3 bg-fundo rounded-xl border border-borda space-y-2">
                <div>
                  <h4 className="font-bold text-tinta text-xs">
                    Situação Operacional <span className="text-rose-700">*</span>
                  </h4>
                  <p className="text-[11px] text-tinta-2 mt-0.5">
                    Em que situações este perigo existe. Marque todas que se aplicam — a
                    probabilidade costuma ser diferente em cada uma (alínea &quot;b&quot; do
                    subitem 1.5.7.3.2 da NR-01).
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {SITUACOES_OPERACIONAIS.map((op) => {
                    const marcada = riskForm.operational_situation.includes(op.valor);
                    return (
                      <button
                        key={op.valor}
                        type="button"
                        title={op.ajuda}
                        onClick={() =>
                          setRiskForm({
                            ...riskForm,
                            operational_situation: marcada
                              ? riskForm.operational_situation.filter((v) => v !== op.valor)
                              : [...riskForm.operational_situation, op.valor]
                          })
                        }
                        className={`text-left px-3 py-2 rounded-lg border transition-colors ${
                          marcada
                            ? 'bg-teal-500/15 border-teal-500/50 text-teal-800'
                            : 'bg-superficie border-borda text-tinta-2 hover:border-borda'
                        }`}
                      >
                        <span className="block text-xs font-bold">
                          {op.sigla} — {op.rotulo}
                        </span>
                        <span className="block text-[11px] leading-tight mt-0.5 opacity-80">
                          {op.ajuda}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {(riskForm.operational_situation.includes('NAO_ROTINEIRA') ||
                  riskForm.operational_situation.includes('EMERGENCIA')) && (
                  <div>
                    <label className="block text-tinta-2 font-semibold mb-1 text-xs">
                      Qual a circunstância?
                    </label>
                    <input
                      type="text"
                      placeholder="Ex.: limpeza e ajuste; parada programada; abandono de área"
                      value={riskForm.operational_situation_note}
                      onChange={(e) =>
                        setRiskForm({ ...riskForm, operational_situation_note: e.target.value })
                      }
                      className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta text-xs focus:outline-none focus:border-teal-500"
                    />
                  </div>
                )}
              </div>

              {/* Quantification & Limits */}
              <div className="p-3 bg-fundo rounded-xl border border-borda space-y-3">
                <h4 className="font-bold text-tinta text-xs flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-teal-700" />
                  Avaliação e Métricas de Exposição
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-tinta-2 font-semibold mb-1">Tipo de Avaliação</label>
                    <select
                      value={riskForm.evaluation_type}
                      onChange={(e) => setRiskForm({ ...riskForm, evaluation_type: e.target.value as any })}
                      className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta"
                    >
                      <option value="QUALITATIVA">Qualitativa</option>
                      <option value="QUANTITATIVA">Quantitativa</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-tinta-2 font-semibold mb-1">Valor Medido</label>
                    <input
                      type="text"
                      placeholder="84.5"
                      value={riskForm.measured_value}
                      onChange={(e) => setRiskForm({ ...riskForm, measured_value: e.target.value })}
                      className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-tinta-2 font-semibold mb-1">Unidade de Medida</label>
                    <input
                      type="text"
                      placeholder="dB(A)"
                      value={riskForm.measurement_unit}
                      onChange={(e) => setRiskForm({ ...riskForm, measurement_unit: e.target.value })}
                      className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta"
                    />
                  </div>
                  <div>
                    <label className="block text-tinta-2 font-semibold mb-1">Limite Tolerância</label>
                    <input
                      type="text"
                      placeholder="85.0"
                      value={riskForm.tolerance_limit}
                      onChange={(e) => setRiskForm({ ...riskForm, tolerance_limit: e.target.value })}
                      className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-tinta-2 font-semibold mb-1">Data da avaliação</label>
                    <input
                      type="date"
                      value={riskForm.evaluation_date}
                      onChange={(e) => setRiskForm({ ...riskForm, evaluation_date: e.target.value })}
                      className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta"
                    />
                  </div>
                  <div>
                    <label className="block text-tinta-2 font-semibold mb-1">Avaliado por</label>
                    <input
                      type="text"
                      placeholder="Nome de quem avaliou este risco"
                      value={riskForm.evaluated_by}
                      onChange={(e) => setRiskForm({ ...riskForm, evaluated_by: e.target.value })}
                      className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-tinta-2">
                  Data e avaliador alimentam o PGR. Em branco, ficam como não informados: o sistema não preenche por você.
                </p>
              </div>

              {/* EPI and Control measures */}
              <div className="p-3 bg-fundo rounded-xl border border-borda space-y-3">
                <h4 className="font-bold text-tinta text-xs flex items-center gap-1.5">
                  <HardHat className="w-4 h-4 text-teal-700" />
                  Medidas de Proteção e EPIs (eSocial)
                </h4>
                {/* EPC: implantado e qual. A eficacia nao se marca aqui: quem a
                    sustenta e a afericao registrada no plano de acao. */}
                <div className="space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={riskForm.epc_implemented}
                      onChange={(e) => setRiskForm({ ...riskForm, epc_implemented: e.target.checked })}
                      className="rounded border-borda text-teal-700 focus:ring-teal-500"
                    />
                    <span className="text-tinta font-semibold">EPC implantado no local</span>
                  </label>
                  {riskForm.epc_implemented && (
                    <div>
                      <label className="block text-tinta-2 font-semibold mb-1">Descrição do EPC</label>
                      <input
                        type="text"
                        placeholder="Qual proteção coletiva existe no local"
                        value={riskForm.epc_description}
                        onChange={(e) => setRiskForm({ ...riskForm, epc_description: e.target.value })}
                        className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta"
                      />
                    </div>
                  )}
                  <p className={`text-[11px] ${eficaciaDoEpcPreservada ? 'text-marca-escura' : 'text-amber-700'}`}>
                    Eficácia do EPC:{' '}
                    {eficaciaDoEpcPreservada
                      ? 'verificada pelo plano de ação'
                      : 'não verificada — registre a aferição no plano de ação'}
                    {!eficaciaDoEpcPreservada && editingRisk?.epc_effective && (
                      <span className="text-tinta-2">
                        {' '}(o EPC foi alterado ou retirado: a aferição anterior não vale para ele)
                      </span>
                    )}
                  </p>
                </div>
                <div className="space-y-2 pt-2 border-t border-borda">
                  <div>
                    <label className="block text-tinta-2 font-semibold mb-1">Medida administrativa existente</label>
                    <textarea
                      rows={2}
                      placeholder="Ex.: rodízio de tarefas, pausas programadas, procedimento de trabalho, treinamento"
                      value={riskForm.administrative_measures}
                      onChange={(e) => setRiskForm({ ...riskForm, administrative_measures: e.target.value })}
                      className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-tinta-2 font-semibold mb-1">Medida administrativa não aplicável porque</label>
                    <textarea
                      rows={2}
                      placeholder="Se não há medida administrativa para este risco, diga o motivo"
                      value={riskForm.administrative_measures_na_reason}
                      onChange={(e) => setRiskForm({ ...riskForm, administrative_measures_na_reason: e.target.value })}
                      className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                    />
                  </div>
                  <p className="text-[11px] text-tinta-2">
                    Alimentam o PGR: ou a medida administrativa que existe, ou o motivo de ela não se aplicar. Em branco, ficam como não informados.
                  </p>
                </div>
                {/* "EPI exigido" nao tinha campo: so o risco vindo do catalogo
                    tinha EPI, e o CA digitado aqui era descartado em silencio. */}
                <div className="space-y-2 pt-2 border-t border-borda">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={riskForm.epi_required}
                      onChange={(e) => setRiskForm({ ...riskForm, epi_required: e.target.checked })}
                      className="rounded border-borda text-teal-700 focus:ring-teal-500"
                    />
                    <span className="text-tinta font-semibold">EPI exigido para este risco</span>
                  </label>
                  {riskForm.epi_required ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-tinta-2 font-semibold mb-1">
                            Nº do C.A. do EPI <span className="text-rose-700">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Número do certificado de aprovação"
                            value={riskForm.ca_number_input}
                            onChange={(e) => setRiskForm({ ...riskForm, ca_number_input: e.target.value })}
                            className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-tinta-2 font-semibold mb-1">Descrição do EPI</label>
                          <input
                            type="text"
                            placeholder="Ex.: protetor auditivo tipo plugue"
                            value={riskForm.epi_name_input}
                            onChange={(e) => setRiskForm({ ...riskForm, epi_name_input: e.target.value })}
                            className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta"
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-tinta-2">
                        As condições de eficácia do EPI (uso ininterrupto, troca periódica, higienização) começam como
                        não verificadas: o EPI não neutraliza a exposição até alguém declará-las.
                        {(editingRisk?.epis || []).length > 1 &&
                          ` Este risco tem mais ${(editingRisk?.epis || []).length - 1} EPI(s) registrado(s), que são mantidos.`}
                      </p>
                    </>
                  ) : (
                    (editingRisk?.epis || []).length > 0 && (
                      <p className="text-[11px] text-amber-700">
                        Desmarcado, os {(editingRisk?.epis || []).length} EPI(s) registrados neste risco saem ao salvar.
                      </p>
                    )
                  )}
                </div>
              </div>

              {/* Classificacao do risco: secoes 5.4 a 5.6 do modelo de PGR */}
              {(() => {
                const psicossocial = !!editingRisk && ehRiscoPsicossocial(editingRisk);
                const grupo = grupoDaEscala(riskForm.risk_category, psicossocial);
                const escala = grupo ? ESCALA_DE_PROBABILIDADE[grupo] : null;
                const colunaS = grupo ? COLUNA_DA_SEVERIDADE[grupo] : null;
                const linhaS = PGR_SEVERIDADE.find((l) => Number(l[0]) === riskForm.severity);
                const linhaP = escala?.linhas.find((l) => Number(l[0]) === riskForm.probability);
                const resultado = classificarRisco(riskForm.severity, riskForm.probability);
                // Fisico ou quimico: a opcao mostra o criterio do tipo de avaliacao do risco.
                const rotuloDaProbabilidade = (l: string[]) => {
                  if (grupo === 'FISICO_QUIMICO') return riskForm.evaluation_type === 'QUANTITATIVA' ? l[1] : l[2];
                  if (grupo === 'ERGONOMICO') return `${l[1]}; intensidade ${String(l[2]).toLowerCase()}`;
                  return l[1];
                };
                return (
                  <div className="p-3 bg-fundo rounded-xl border border-borda space-y-3">
                    <div>
                      <h4 className="font-bold text-tinta text-xs">
                        Classificação do Risco <span className="text-rose-700">*</span>
                      </h4>
                      <p className="text-[11px] text-tinta-2 mt-0.5">
                        Escalas do modelo de PGR (seções 5.4 e 5.5). A classificação define a prioridade e o prazo do
                        plano de ação: o sistema não a atribui.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="min-w-0">
                        <label className="block text-tinta-2 font-semibold mb-1">Severidade (S)</label>
                        <select
                          value={riskForm.severity}
                          onChange={(e) => setRiskForm({ ...riskForm, severity: Number(e.target.value) })}
                          className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta"
                        >
                          <option value={0}>Selecione</option>
                          {PGR_SEVERIDADE.map((l) => (
                            <option key={l[0]} value={Number(l[0])}>
                              S{l[0]} — {l[1]}
                            </option>
                          ))}
                        </select>
                        {linhaS ? (
                          <div className="text-[11px] text-tinta mt-1 space-y-0.5 break-words">
                            {colunaS ? (
                              <p>
                                <span className="text-tinta-2">{colunaS.rotulo}:</span> {linhaS[colunaS.indice]}
                              </p>
                            ) : (
                              <>
                                <p><span className="text-tinta-2">Acidentes:</span> {linhaS[2]}</p>
                                <p><span className="text-tinta-2">Físicos, químicos e biológicos:</span> {linhaS[3]}</p>
                                <p><span className="text-tinta-2">Ergonômicos e psicossociais:</span> {linhaS[4]}</p>
                              </>
                            )}
                          </div>
                        ) : (
                          <p className="text-[11px] text-tinta-2 mt-1">{PGR_SEVERIDADE_CABECALHO}</p>
                        )}
                      </div>

                      <div className="min-w-0">
                        <label className="block text-tinta-2 font-semibold mb-1">Probabilidade (P)</label>
                        <select
                          value={riskForm.probability}
                          onChange={(e) => setRiskForm({ ...riskForm, probability: Number(e.target.value) })}
                          className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta"
                        >
                          <option value={0}>Selecione</option>
                          {escala
                            ? escala.linhas.map((l) => (
                                <option key={l[0]} value={Number(l[0])}>
                                  P{l[0]} — {rotuloDaProbabilidade(l)}
                                </option>
                              ))
                            : [1, 2, 3, 4, 5].map((n) => (
                                <option key={n} value={n}>P{n}</option>
                              ))}
                        </select>
                        {escala ? (
                          <>
                            <p className="text-[11px] text-tinta-2 mt-1">Tabela: {escala.titulo}</p>
                            {linhaP && (
                              <div className="text-[11px] text-tinta mt-1 space-y-0.5 break-words">
                                {escala.colunas.map((col, i) => (
                                  <p key={col}>
                                    <span className="text-tinta-2">{col}:</span> {linhaP[i + 1]}
                                  </p>
                                ))}
                              </div>
                            )}
                          </>
                        ) : (
                          <p className="text-[11px] text-amber-700 mt-1">
                            O modelo não tem escala de probabilidade para esta categoria (seção 5.5). Escolha a
                            categoria do perigo para usar a tabela correspondente.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="min-w-0">
                        <label className="block text-tinta-2 font-semibold mb-1">Justificativa da severidade</label>
                        <textarea
                          rows={2}
                          placeholder="Por que esta severidade para este risco"
                          value={riskForm.severity_justification}
                          onChange={(e) => setRiskForm({ ...riskForm, severity_justification: e.target.value })}
                          className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="block text-tinta-2 font-semibold mb-1">Justificativa da probabilidade</label>
                        <textarea
                          rows={2}
                          placeholder="Por que esta probabilidade para este risco"
                          value={riskForm.probability_justification}
                          onChange={(e) => setRiskForm({ ...riskForm, probability_justification: e.target.value })}
                          className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-tinta-2">
                      As justificativas alimentam o PGR: são o fundamento da classificação. Em branco, ficam como não informadas.
                    </p>

                    <details className="text-[11px] text-tinta-2">
                      <summary className="cursor-pointer text-tinta font-semibold">
                        Regras comuns da probabilidade (seção 5.5)
                      </summary>
                      <ul className="mt-1 space-y-1 list-disc list-inside">
                        {PGR_PROBABILIDADE_REGRAS.map((r) => (
                          <li key={r} className="break-words">{r}</li>
                        ))}
                      </ul>
                      {grupo === 'FISICO_QUIMICO' && (
                        <p className="mt-1 break-words">{PGR_PROBABILIDADE_REFERENCIAS}</p>
                      )}
                    </details>

                    {resultado ? (
                      <div className="p-2.5 rounded-lg border border-teal-500/30 bg-teal-500/5 text-[11px] space-y-0.5">
                        <p className="text-tinta font-bold">
                          {resultado.rotulo} — S{resultado.severidade} × P{resultado.probabilidade} = {resultado.score}
                          <span className="text-tinta-2 font-normal"> · {resultado.classificacao}</span>
                        </p>
                        <p className="text-tinta"><span className="text-tinta-2">Prazo:</span> {resultado.prazo}</p>
                        <p className="text-tinta-2 break-words">{resultado.decisao}</p>
                      </div>
                    ) : (
                      <p className="text-[11px] text-amber-700">
                        Não classificado: escolha a severidade e a probabilidade (matriz da seção 5.6).
                      </p>
                    )}
                  </div>
                );
              })()}

              {/* Special Enquadramentos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Código GFIP (SEFIP / eSocial)</label>
                  <select
                    value={riskForm.gfip_code}
                    onChange={(e) => setRiskForm({ ...riskForm, gfip_code: e.target.value as any })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta font-mono"
                  >
                    <option value="">Não informado</option>
                    <option value="00">00 - Sem exposição a agente nocivo</option>
                    <option value="01">01 - Não enseja aposentadoria especial</option>
                    <option value="02">02 - Enseja aposentadoria especial (15 anos)</option>
                    <option value="03">03 - Enseja aposentadoria especial (20 anos)</option>
                    <option value="04">04 - Enseja aposentadoria especial (25 anos)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Conclusão Técnica LTCAT</label>
                  <input
                    type="text"
                    value={riskForm.ltcat_technical_conclusion}
                    onChange={(e) => setRiskForm({ ...riskForm, ltcat_technical_conclusion: e.target.value })}
                    placeholder="Conclusão da exposição..."
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-borda">
                <button
                  type="button"
                  onClick={() => setIsRiskModalOpen(false)}
                  className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta font-semibold rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-marca-escura text-white px-4 py-2 font-bold rounded-lg shadow-sm hover:opacity-90"
                >
                  Salvar Caracterização
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Search & Apply from Global Catalog (Tabela 24 eSocial) */}
      {isCatalogModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-fundo backdrop-blur-sm overflow-y-auto">
          <div className="bg-superficie border border-borda rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-sm overflow-hidden my-6">
            {/* Header */}
            <div className="px-6 py-4 border-b border-borda flex items-center justify-between bg-fundo">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-teal-500/10 border border-teal-500/20 rounded-lg text-teal-800">
                  <Search className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-tinta flex items-center gap-2">
                    Buscar Riscos no Catálogo Global (Tabela 24)
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-teal-500/20 text-teal-800 border border-teal-500/30">
                      eSocial & NRs
                    </span>
                  </h3>
                  <p className="text-xs text-tinta-2">
                    Selecione riscos padronizados para aplicar em lote ao GHE atual, múltiplos GHEs ou árvore de cargos.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCatalogModalOpen(false)}
                className="text-tinta-2 hover:text-tinta p-1 rounded-lg hover:bg-superficie-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs">
              {/* Search & Filter bar */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-8 relative">
                  <Search className="w-4 h-4 text-tinta-2 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Buscar por nome do agente (ex: ruído, acido sulfurico) ou código (ex: 01.18.001)"
                    className="w-full bg-fundo border border-borda rounded-lg pl-9 pr-3 py-2 text-xs text-tinta placeholder-tinta-3 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div className="md:col-span-4">
                  {/* O valor e a chave do grupo, e nao o texto gravado: a opcao
                      "ACIDENTE" nunca casava com o grupo "ACIDENTES", e grupo
                      gravado sem acento sumia de todo filtro. */}
                  <select
                    value={catalogGroupFilter}
                    onChange={(e) => setCatalogGroupFilter(e.target.value as GrupoDoSeletor | 'ALL')}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-xs text-tinta focus:outline-none focus:border-teal-500"
                  >
                    <option value="ALL">Todos os grupos ({indiceDoCatalogo.length})</option>
                    {GRUPOS_DO_SELETOR
                      .filter((g) => (ativosPorGrupo.get(g.chave) || 0) > 0 || g.chave === catalogGroupFilter)
                      .map((g) => (
                        <option key={g.chave} value={g.chave}>
                          {g.rotulo} ({ativosPorGrupo.get(g.chave) || 0})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Target Mode Selector */}
              <div className="p-4 bg-fundo border border-borda rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-tinta flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-teal-700" />
                    Onde aplicar os riscos selecionados?
                  </span>
                  <span className="text-[11px] text-tinta-2">
                    Empresa: <strong className="text-teal-700">{activeGhe?.name ? 'Empresa do GHE' : 'Cliente selecionado'}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setCatalogTargetMode('CURRENT_GHE')}
                    className={`p-2.5 rounded-lg border text-left transition-all ${
                      catalogTargetMode === 'CURRENT_GHE'
                        ? 'border-teal-500 bg-teal-500/10 text-teal-800 font-bold ring-1 ring-teal-500'
                        : 'border-borda text-tinta-2 hover:border-borda hover:text-tinta'
                    }`}
                  >
                    <span className="block font-semibold">GHE Atual</span>
                    <span className="text-[11px] text-tinta-2 truncate block">{activeGhe?.name || 'N/A'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCatalogTargetMode('MULTI_GHE');
                      if (catalogSelectedGheIds.length === 0) {
                        setCatalogSelectedGheIds(clientGhes.map(g => g.id));
                      }
                    }}
                    className={`p-2.5 rounded-lg border text-left transition-all ${
                      catalogTargetMode === 'MULTI_GHE'
                        ? 'border-teal-500 bg-teal-500/10 text-teal-800 font-bold ring-1 ring-teal-500'
                        : 'border-borda text-tinta-2 hover:border-borda hover:text-tinta'
                    }`}
                  >
                    <span className="block font-semibold">Vários GHEs</span>
                    <span className="text-[11px] text-tinta-2">{clientGhes.length} GHEs disponíveis</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCatalogTargetMode('JOB')}
                    className={`p-2.5 rounded-lg border text-left transition-all ${
                      catalogTargetMode === 'JOB'
                        ? 'border-teal-500 bg-teal-500/10 text-teal-800 font-bold ring-1 ring-teal-500'
                        : 'border-borda text-tinta-2 hover:border-borda hover:text-tinta'
                    }`}
                  >
                    <span className="block font-semibold">Cargo Específico</span>
                    <span className="text-[11px] text-tinta-2">Só os cargos marcados</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCatalogTargetMode('SECTOR_TREE')}
                    className={`p-2.5 rounded-lg border text-left transition-all ${
                      catalogTargetMode === 'SECTOR_TREE'
                        ? 'border-teal-500 bg-teal-500/10 text-teal-800 font-bold ring-1 ring-teal-500'
                        : 'border-borda text-tinta-2 hover:border-borda hover:text-tinta'
                    }`}
                  >
                    <span className="block font-semibold">Árvore de Setores</span>
                    <span className="text-[11px] text-tinta-2">Hierarquia completa</span>
                  </button>
                </div>

                {/* Sub-selectors depending on target mode */}
                {catalogTargetMode === 'MULTI_GHE' && (
                  <div className="space-y-1.5 pt-2 border-t border-borda">
                    <span className="text-[11px] text-tinta-2 block">Marque os GHEs que receberão os riscos:</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                      {clientGhes.map(g => {
                        const isChecked = catalogSelectedGheIds.includes(g.id);
                        return (
                          <label key={g.id} className="flex items-center gap-2 p-1.5 bg-superficie rounded border border-borda cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                if (isChecked) {
                                  setCatalogSelectedGheIds(prev => prev.filter(id => id !== g.id));
                                } else {
                                  setCatalogSelectedGheIds(prev => [...prev, g.id]);
                                }
                              }}
                              className="rounded border-borda text-teal-700 focus:ring-teal-500"
                            />
                            <span className="text-tinta font-semibold truncate">{g.name}</span>
                            <span className="text-tinta-2 font-mono text-[11px]">({g.code})</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {catalogTargetMode === 'JOB' && (
                  <div className="space-y-1.5 pt-2 border-t border-borda">
                    <span className="text-[11px] text-tinta-2 block">Só estes cargos recebem os riscos, no inventário próprio de cada um (criado se faltar):</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                      {clientJobs.map(job => {
                        const isChecked = catalogSelectedJobIds.includes(job.id);
                        return (
                          <label key={job.id} className="flex items-center gap-2 p-1.5 bg-superficie rounded border border-borda cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                if (isChecked) {
                                  setCatalogSelectedJobIds(prev => prev.filter(id => id !== job.id));
                                } else {
                                  setCatalogSelectedJobIds(prev => [...prev, job.id]);
                                }
                              }}
                              className="rounded border-borda text-teal-700 focus:ring-teal-500"
                            />
                            <span className="text-tinta font-semibold truncate">{job.name}</span>
                            <span className="text-tinta-2 text-[11px]">CBO: {job.cbo || 'N/A'}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {catalogTargetMode === 'SECTOR_TREE' && (
                  <div className="space-y-1.5 pt-2 border-t border-borda">
                    <span className="text-[11px] text-tinta-2 block">Marque os setores da árvore hierárquica:</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                      {clientSectors.map(sec => {
                        const isChecked = catalogSelectedSectorIds.includes(sec.id);
                        return (
                          <label key={sec.id} className="flex items-center gap-2 p-1.5 bg-superficie rounded border border-borda cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                if (isChecked) {
                                  setCatalogSelectedSectorIds(prev => prev.filter(id => id !== sec.id));
                                } else {
                                  setCatalogSelectedSectorIds(prev => [...prev, sec.id]);
                                }
                              }}
                              className="rounded border-borda text-teal-700 focus:ring-teal-500"
                            />
                            <span className="text-tinta font-semibold truncate">{sec.name}</span>
                            <span className="text-tinta-2 text-[11px]">({sec.code})</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* List of Catalog Risks to Pick */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <span className="font-bold text-tinta">
                    Selecione os agentes do catálogo ({selectedCatalogRiskIds.length} selecionado(s)):
                  </span>
                  {/* Alterna so os itens desenhados, e soma a selecao em vez de
                      troca-la. "Todos os visiveis" marcava a lista filtrada
                      inteira: com o catalogo grande, centenas de agentes que
                      ninguem viu iriam ao inventario. */}
                  <button
                    type="button"
                    disabled={exibidosDoCatalogo.length === 0}
                    onClick={() => {
                      const ids = exibidosDoCatalogo.map(r => r.id);
                      const todosMarcados = ids.every(id => selectedCatalogRiskIds.includes(id));
                      setSelectedCatalogRiskIds(prev => (todosMarcados
                        ? prev.filter(id => !ids.includes(id))
                        : [...prev, ...ids.filter(id => !prev.includes(id))]));
                    }}
                    className="text-[11px] text-teal-700 hover:text-teal-700 disabled:opacity-50 font-semibold"
                  >
                    Marcar ou desmarcar os {exibidosDoCatalogo.length} exibidos
                  </button>
                </div>

                {marcadosNoCatalogo.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                    {marcadosNoCatalogo.map(item => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedCatalogRiskIds(prev => prev.filter(id => id !== item.id))}
                        title="Desmarcar"
                        className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50 border border-teal-500/40 text-teal-700 hover:text-tinta text-[11px] font-semibold"
                      >
                        <span className="truncate max-w-[220px]">{item.name}</span>
                        <X className="w-3 h-3 flex-shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                <div
                  className={`space-y-2 max-h-64 overflow-y-auto border border-borda rounded-xl p-2 bg-fundo transition-opacity ${
                    buscaPendente ? 'opacity-60' : ''
                  }`}
                >
                  {exibidosDoCatalogo.length === 0 && (
                    <p className="p-3 text-[11px] text-tinta-2">
                      {indiceDoCatalogo.length === 0
                        ? 'Nenhum risco ativo no catálogo.'
                        : 'Nenhum risco ativo do catálogo com esse nome ou código neste grupo.'}
                    </p>
                  )}
                  {exibidosDoCatalogo.map(item => {
                    const checked = selectedCatalogRiskIds.includes(item.id);
                    // Item da listagem vem sem codigo, efeitos, exames e
                    // gradacao: o que falta nao aparece, em vez de um rotulo
                    // seguido de nada.
                    const codigo = (item.code_table_24 || '').trim();
                    const efeitos = (item.health_effects || '').trim();
                    const exames = Array.isArray(item.suggested_exams_pcmso) ? item.suggested_exams_pcmso : [];
                    const semGradacao = !classificarRisco(item.default_severity, item.default_probability);
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          if (checked) {
                            setSelectedCatalogRiskIds(prev => prev.filter(id => id !== item.id));
                          } else {
                            setSelectedCatalogRiskIds(prev => [...prev, item.id]);
                          }
                        }}
                        className={`p-3 rounded-lg border cursor-pointer transition-all flex items-start gap-3 ${
                          checked
                            ? 'bg-teal-50 border-teal-500/70 shadow-sm'
                            : 'bg-superficie border-borda hover:border-borda'
                        }`}
                      >
                        <div className="mt-0.5">
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-teal-700" />
                          ) : (
                            <Square className="w-4 h-4 text-tinta-2" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            {codigo && (
                              <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-superficie-2 text-amber-700 border border-borda">
                                {codigo}
                              </span>
                            )}
                            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-superficie-2 text-tinta">
                              {item.group}
                            </span>
                            <span className="text-tinta font-bold text-xs">
                              {item.name}
                            </span>
                          </div>

                          {efeitos && (
                            <p className="text-[11px] text-tinta-2 line-clamp-1">
                              <strong>Efeitos:</strong> {efeitos}
                            </p>
                          )}

                          <div className="flex items-center gap-2 flex-wrap text-[11px] text-tinta-2 pt-0.5">
                            {item.tolerance_limit_reference && (
                              <span className="bg-fundo px-1.5 py-0.5 rounded border border-borda">
                                LT: {item.tolerance_limit_reference}
                              </span>
                            )}
                            {item.action_level_reference && (
                              <span className="bg-fundo px-1.5 py-0.5 rounded border border-borda">
                                NA: {item.action_level_reference}
                              </span>
                            )}
                            {semGradacao && (
                              <span className="text-amber-700">
                                sem severidade e probabilidade: o risco entra não classificado
                              </span>
                            )}
                            {exames.length > 0 && (
                              <span className="text-teal-700 flex items-center gap-1">
                                <Stethoscope className="w-3 h-3" />
                                Exames PCMSO: {exames.map(e => e.exam_name).join(', ')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {achadosNoCatalogo.length > exibidosDoCatalogo.length && (
                  <p className="text-[11px] text-amber-700">
                    Mostrando {exibidosDoCatalogo.length} de {achadosNoCatalogo.length} riscos. Refine a busca pelo
                    nome ou pelo código, ou escolha um grupo, para ver os demais.
                  </p>
                )}
              </div>

              {/* Include PCMSO Exams checkbox */}
              <div className="p-3 bg-teal-50 border border-teal-800/60 rounded-xl flex items-center justify-between">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={catalogIncludeExams}
                    onChange={(e) => setCatalogIncludeExams(e.target.checked)}
                    className="rounded border-borda text-teal-700 focus:ring-teal-400"
                  />
                  <div>
                    <span className="font-bold text-teal-700 block text-xs">
                      Gerar automaticamente protocolos de exames PCMSO (Tabela 27)
                    </span>
                    <span className="text-[11px] text-teal-700">
                      Cria os protocolos de audiometria, exames complementares e radiológicos vinculados aos GHEs de destino.
                    </span>
                  </div>
                </label>
              </div>

            </div>

            {/* A mensagem de applyRisksToTargets diz o que foi aplicado, as
                sugestoes que entraram no plano de acao e o que ficou de fora.
                Ficava no fim do corpo rolavel, abaixo da lista do catalogo:
                quem clicava em aplicar nao a via. Fora da rolagem ela aparece
                inteira, e em ambar quando nada foi aplicado. */}
            {catalogFeedback && (
              <div
                className={`mx-4 sm:mx-6 my-3 shrink-0 p-3 rounded-xl border flex items-start gap-2 text-xs font-medium animate-in fade-in ${
                  catalogFeedback.count > 0
                    ? 'bg-marca-suave border-marca-borda text-marca-escura'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-800'
                }`}
              >
                {catalogFeedback.count > 0 ? (
                  <CheckCircle2 className="w-5 h-5 text-marca-escura flex-shrink-0" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0" />
                )}
                <span className="min-w-0 break-words whitespace-pre-line">{catalogFeedback.message}</span>
              </div>
            )}

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-borda flex items-center justify-between bg-fundo">
              <span className="text-xs text-tinta-2">
                {selectedCatalogRiskIds.length} risco(s) selecionado(s)
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCatalogModalOpen(false)}
                  className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta font-semibold rounded-lg text-xs"
                >
                  Fechar
                </button>
                <button
                  type="button"
                  onClick={handleExecuteCatalogApply}
                  disabled={selectedCatalogRiskIds.length === 0}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-lg text-xs shadow-md flex items-center gap-1.5"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  Aplicar Riscos em Lote
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Apply Exam to Multiple GHEs or Jobs */}
      {isMultiExamModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-fundo backdrop-blur-sm overflow-y-auto">
          <div className="bg-superficie border border-borda rounded-2xl w-full max-w-3xl flex flex-col shadow-sm overflow-hidden my-6">
            <div className="px-6 py-4 border-b border-borda flex items-center justify-between bg-fundo">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-teal-500/10 border border-teal-500/20 rounded-lg text-teal-800">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-tinta">
                    Aplicar Exame Ocupacional a Múltiplos GHEs ou Cargos
                  </h3>
                  <p className="text-xs text-tinta-2">
                    Vincule um exame clínico ou complementar (PCMSO / NR-07) a vários grupos de exposição ou cargos de uma vez.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMultiExamModalOpen(false)}
                className="text-tinta-2 hover:text-tinta p-1 rounded-lg hover:bg-superficie-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteMultiExamApply} className="p-6 space-y-4 text-xs overflow-y-auto max-h-[80vh]">
              {/* Presets */}
              <div>
                <label className="block text-tinta font-bold mb-1">
                  Exames Ocupacionais Frequentes (Tabela 27 do eSocial):
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {/* Os OITO atalhos tinham o código errado. Cada um apontava
                      para outro procedimento, ou para um agente químico:
                        0295 -> Avaliação clínica    (rotulado "Audiometria")
                        0296 -> Acuidade visual      (rotulado "Espirometria")
                        0297 -> Estereopsia          (rotulado "Acuidade Visual")
                        0005 -> 1,2-ciclo-hexanediol (rotulado "ECG")
                        0006 -> 1,2-dibromo-3-cloropropano (rotulado "EEG")
                        0298 -> Visão de cores       (rotulado "Raio-X OIT")
                        0501 -> Dietilditiofosfato   (rotulado "Psicossocial")
                        0294 -> Ênfase urogenital    (rotulado "Clínico Geral")
                      Conferidos contra lib/tabela27.ts. */}
                  {[
                    { name: 'Audiometria tonal ocupacional', code: '0281', standard: 'NR-07' as const, months: 12 },
                    { name: 'Prova de função pulmonar completa (ou espirometria)', code: '1057', standard: 'NR-07' as const, months: 12 },
                    { name: 'Avaliação da acuidade visual', code: '0296', standard: 'NR-35' as const, months: 12 },
                    { name: 'ECG (Eletrocardiograma) convencional de até 12 derivações', code: '0530', standard: 'NR-35' as const, months: 12 },
                    { name: 'EEG (Eletroencefalograma) de rotina', code: '0536', standard: 'NR-33' as const, months: 12 },
                    { name: 'Radiografia de tórax (PA) Padrão OIT (o mais recente), com dois leitores habilitados', code: '1078', standard: 'NR-15' as const, months: 12 },
                    { name: 'Avaliação psicossocial', code: '0300', standard: 'NR-35' as const, months: 12 },
                    { name: 'Avaliação clínica ocupacional (anamnese e exame físico)', code: '0295', standard: 'NR-07' as const, months: 12 }
                  ].map((preset) => (
                    <button
                      key={preset.code}
                      type="button"
                      onClick={() => setMultiExamForm({
                        ...multiExamForm,
                        exam_name: preset.name,
                        exam_code_table_27: preset.code,
                        mandatory_by_standard: preset.standard,
                        periodicity_months: preset.months
                      })}
                      className={`p-2 rounded-lg border text-left transition-all ${
                        multiExamForm.exam_code_table_27 === preset.code
                          ? 'border-teal-500 bg-teal-500/10 text-teal-800 font-bold'
                          : 'border-borda text-tinta-2 hover:border-borda hover:text-tinta'
                      }`}
                    >
                      <span className="block font-semibold truncate">{preset.name}</span>
                      <span className="text-[11px] text-tinta-2">Cód {preset.code} ({preset.standard})</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Nome e codigo eram dois campos livres. Agora sao um so, e o
                  codigo vem da Tabela 27 junto da denominacao oficial. */}
              <div>
                <label className="block text-tinta-2 font-semibold mb-1">
                  Exame a aplicar (Tabela 27 do eSocial) *
                </label>
                <SeletorTabela27
                  codigo={multiExamForm.exam_code_table_27}
                  onSelecionar={(p) =>
                    setMultiExamForm({
                      ...multiExamForm,
                      exam_code_table_27: p.codigo,
                      exam_name: p.nome
                    })
                  }
                  onLimpar={() =>
                    setMultiExamForm({ ...multiExamForm, exam_code_table_27: '', exam_name: '' })
                  }
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Periodicidade (Meses)</label>
                  <select
                    value={multiExamForm.periodicity_months}
                    onChange={(e) => setMultiExamForm({ ...multiExamForm, periodicity_months: Number(e.target.value) })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta"
                  >
                    <option value={6}>A cada 6 meses (Semestral)</option>
                    <option value={12}>A cada 12 meses (Anual)</option>
                    <option value={24}>A cada 24 meses (Bienal)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Exigência Regulamentar</label>
                  <select
                    value={multiExamForm.mandatory_by_standard}
                    onChange={(e) => setMultiExamForm({ ...multiExamForm, mandatory_by_standard: e.target.value as any })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta"
                  >
                    <option value="NR-07">NR-07 (PCMSO Padrão)</option>
                    <option value="NR-15">NR-15 (Atividades Insalubres)</option>
                    <option value="NR-35">NR-35 (Trabalho em Altura)</option>
                    <option value="NR-33">NR-33 (Espaço Confinado)</option>
                    <option value="NR-10">NR-10 (Instalações Elétricas)</option>
                    <option value="CRITERIO_MEDICO">Critério Médico Coordenador</option>
                  </select>
                </div>
              </div>

              {/* Target Mode Selector */}
              <div className="p-4 bg-fundo border border-borda rounded-xl space-y-3">
                <span className="font-bold text-tinta block">
                  Destino da Aplicação do Exame:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMultiExamForm({
                        ...multiExamForm,
                        target_mode: 'ALL_GHES',
                        target_ghe_ids: clientGhes.map(g => g.id)
                      });
                    }}
                    className={`p-2 rounded-lg border text-left transition-all ${
                      multiExamForm.target_mode === 'ALL_GHES'
                        ? 'border-teal-500 bg-teal-500/10 text-teal-800 font-bold'
                        : 'border-borda text-tinta-2 hover:text-tinta'
                    }`}
                  >
                    <span className="block font-semibold">Todos os GHEs</span>
                    <span className="text-[11px] text-tinta-2">{clientGhes.length} GHEs</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMultiExamForm({ ...multiExamForm, target_mode: 'MULTI_GHE' })}
                    className={`p-2 rounded-lg border text-left transition-all ${
                      multiExamForm.target_mode === 'MULTI_GHE'
                        ? 'border-teal-500 bg-teal-500/10 text-teal-800 font-bold'
                        : 'border-borda text-tinta-2 hover:text-tinta'
                    }`}
                  >
                    <span className="block font-semibold">GHEs Específicos</span>
                    <span className="text-[11px] text-tinta-2">Seleção múltipla</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMultiExamForm({ ...multiExamForm, target_mode: 'JOB' })}
                    className={`p-2 rounded-lg border text-left transition-all ${
                      multiExamForm.target_mode === 'JOB'
                        ? 'border-teal-500 bg-teal-500/10 text-teal-800 font-bold'
                        : 'border-borda text-tinta-2 hover:text-tinta'
                    }`}
                  >
                    <span className="block font-semibold">Cargos / Funções</span>
                    <span className="text-[11px] text-tinta-2">Por cargo da hierarquia</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMultiExamForm({ ...multiExamForm, target_mode: 'CURRENT_GHE' })}
                    className={`p-2 rounded-lg border text-left transition-all ${
                      multiExamForm.target_mode === 'CURRENT_GHE'
                        ? 'border-teal-500 bg-teal-500/10 text-teal-800 font-bold'
                        : 'border-borda text-tinta-2 hover:text-tinta'
                    }`}
                  >
                    <span className="block font-semibold">Apenas GHE Atual</span>
                    <span className="text-[11px] text-tinta-2">{activeGhe?.name || 'N/A'}</span>
                  </button>
                </div>

                {multiExamForm.target_mode === 'MULTI_GHE' && (
                  <div className="space-y-1.5 pt-2 border-t border-borda">
                    <span className="text-[11px] text-tinta-2 block">Marque os GHEs que receberão este exame:</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                      {clientGhes.map(g => {
                        const checked = multiExamForm.target_ghe_ids.includes(g.id);
                        return (
                          <label key={g.id} className="flex items-center gap-2 p-1.5 bg-superficie rounded border border-borda cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                if (checked) {
                                  setMultiExamForm({
                                    ...multiExamForm,
                                    target_ghe_ids: multiExamForm.target_ghe_ids.filter(id => id !== g.id)
                                  });
                                } else {
                                  setMultiExamForm({
                                    ...multiExamForm,
                                    target_ghe_ids: [...multiExamForm.target_ghe_ids, g.id]
                                  });
                                }
                              }}
                              className="rounded border-borda text-teal-700 focus:ring-teal-500"
                            />
                            <span className="text-tinta font-semibold truncate">{g.name}</span>
                            <span className="text-tinta-2 font-mono text-[11px]">({g.code})</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {multiExamForm.target_mode === 'JOB' && (
                  <div className="space-y-1.5 pt-2 border-t border-borda">
                    <span className="text-[11px] text-tinta-2 block">Só estes cargos recebem o exame, no inventário próprio de cada um (criado se faltar):</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                      {clientJobs.map(job => {
                        const checked = multiExamForm.target_job_ids.includes(job.id);
                        return (
                          <label key={job.id} className="flex items-center gap-2 p-1.5 bg-superficie rounded border border-borda cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                if (checked) {
                                  setMultiExamForm({
                                    ...multiExamForm,
                                    target_job_ids: multiExamForm.target_job_ids.filter(id => id !== job.id)
                                  });
                                } else {
                                  setMultiExamForm({
                                    ...multiExamForm,
                                    target_job_ids: [...multiExamForm.target_job_ids, job.id]
                                  });
                                }
                              }}
                              className="rounded border-borda text-teal-700 focus:ring-teal-500"
                            />
                            <span className="text-tinta font-semibold truncate">{job.name}</span>
                            <span className="text-tinta-2 text-[11px]">CBO: {job.cbo || 'N/A'}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Instructions */}
              <div>
                <label className="block text-tinta-2 font-semibold mb-1">Instruções de Preparo ao Trabalhador</label>
                <input
                  type="text"
                  value={multiExamForm.preparation_instructions}
                  onChange={(e) => setMultiExamForm({ ...multiExamForm, preparation_instructions: e.target.value })}
                  placeholder="Ex: Jejum de 8h, repouso acústico de 14h..."
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta"
                />
              </div>

              {/* Feedback */}
              {multiExamFeedback && (
                <div className="p-3 bg-marca-suave border border-marca-borda rounded-xl flex items-center gap-2 text-xs text-marca-escura font-medium">
                  <CheckCircle2 className="w-5 h-5 text-marca-escura flex-shrink-0" />
                  <span>{multiExamFeedback}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-borda">
                <button
                  type="button"
                  onClick={() => setIsMultiExamModalOpen(false)}
                  className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta font-semibold rounded-lg text-xs"
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg text-xs shadow-md flex items-center gap-1.5"
                >
                  <Stethoscope className="w-4 h-4" />
                  Confirmar Aplicação de Exame
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
