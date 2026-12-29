'use client';

import React, { useState } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { SSTExamProtocol, Employee } from '@/types';
import { ListaB } from '@/components/sst/ListaB';
import { dataDeHoje } from '@/lib/datas';
import { exameSugeridosParaAso, sugerirTipoDeProcedimento } from '@/lib/esocialDados';
import { novoId } from '@/lib/datas';
import type { EmployeeExamRecord, ResultadoDeExame } from '@/types';
import {
  exameParaOCadastro,
  montarResultadosDoAso,
  RESULTADO_RESTRITO,
  RESULTADOS_DE_EXAME,
  ROTULO_DO_RESULTADO
} from '@/lib/resultadosDeExame';
import { SeletorTabela27 } from './SeletorTabela27';
import { consultarProcedimento, codigoExisteNaTabela27 } from '@/lib/tabela27';
import {
  ehProtocoloModelo,
  protocolosDoCliente,
  validadeSugeridaDoAso
} from '@/lib/protocolosDeExame';
import { 
  Stethoscope, 
  Plus, 
  Trash2, 
  Edit3, 
  Search, 
  CheckCircle2, 
  HeartPulse, 
  Activity, 
  FileCheck2,
  Clock,
  Building2,
  Info,
  Copy,
  CalendarClock
} from 'lucide-react';
import { PcmsoPendencias } from './PcmsoResumo';
import { PcmsoConteudoSetorial } from './PcmsoConteudoSetorial';
import { procedimentoVedado, PROCEDIMENTOS_QUE_EXIGEM_JUSTIFICATIVA, exigenciasSetoriais } from '@/lib/pcmso';
import { SIGLA_DO_TIPO, triggersCanonicos } from '@/lib/catalogoDeExames';
import { exportASODocumentPdf, exportPPPPapelPdf } from '@/lib/pdfExportService';

interface ExamPCMSOTabProps {
  selectedClientId: string;
}

const todayISO = () => dataDeHoje();

/**
 * Linha do formulario. Resultado e observacao existem so aqui e, ao salvar,
 * vao para examResults (papel Saude); no cadastro do funcionario o exame entra
 * por exameParaOCadastro, sem eles.
 */
type ExameNoFormulario = EmployeeExamRecord & { result?: ResultadoDeExame | ''; observation?: string };

export const ExamPCMSOTab: React.FC<ExamPCMSOTabProps> = ({ selectedClientId }) => {
  const {
    organization,
    clients,
    environmentalRisks,
    trainingRequirements,
    hierarchyJobs,
    examProtocols,
    examCatalog,
    ghes,
    employees,
    addExamProtocol,
    updateExamProtocol,
    deleteExamProtocol,
    addEmployeeAso,
    generateS2220FromEmployeeAso,
    acessoAResultadosDeExame,
    salvarResultadosDoAso,
    currentProfile
  } = usePrevSafe();

  const [activeSubTab, setActiveSubTab] = useState<'PROTOCOLS' | 'APPLICATIONS' | 'SETORIAIS'>('PROTOCOLS');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Protocol Modal
  const [isProtocolModalOpen, setIsProtocolModalOpen] = useState(false);
  const [editingProtocol, setEditingProtocol] = useState<SSTExamProtocol | null>(null);
  const [protocolForm, setProtocolForm] = useState<{
    ghe_id: string;
    exam_name: string;
    exam_code_table_27: string;
    periodicity_months: number;
    triggers: Array<'ADMISSIONAL' | 'PERIODICO' | 'RETORNO_TRABALHO' | 'MUDANCA_RISCO' | 'DEMISSIONAL'>;
    mandatory_by_standard: 'NR-07' | 'NR-11' | 'NR-15' | 'NR-35' | 'NR-33' | 'NR-10' | 'CRITERIO_MEDICO';
    preparation_instructions: string;
    technical_justification: string;
    interpretation_criteria: string;
  }>({
    ghe_id: '',
    exam_name: '',
    exam_code_table_27: '',
    periodicity_months: 12,
    triggers: ['ADMISSIONAL', 'PERIODICO', 'DEMISSIONAL'],
    mandatory_by_standard: 'NR-07',
    preparation_instructions: '',
    technical_justification: '',
    interpretation_criteria: ''
  });

  /** Item do catalogo de exames (075) escolhido para pre-preencher o protocolo novo. */
  const [catalogoEscolhidoId, setCatalogoEscolhidoId] = useState('');
  const [avisoDoCatalogo, setAvisoDoCatalogo] = useState<string | null>(null);

  // Apply ASO Modal
  const [isAsoModalOpen, setIsAsoModalOpen] = useState(false);
  /** De onde veio a validade sugerida, para a tela poder dizer. */
  const [validadeSugerida, setValidadeSugerida] = useState<
    { data: string; meses: number; origem: string } | null
  >(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(employees[0]?.id || '');
  const [asoForm, setAsoForm] = useState<{
    aso_type: 'ADMISSIONAL' | 'PERIODICO' | 'RETORNO_TRABALHO' | 'MUDANCA_RISCO' | 'DEMISSIONAL';
    issue_date: string;
    validity_date: string;
    doctor_name: string;
    doctor_crm: string;
    doctor_crm_state: string;
    // '' = ainda nao lancado. Nascer 'APTO' declarava aptidao que nenhum
    // medico tinha atestado (auditoria 28/12/2026).
    result: '' | 'APTO' | 'INAPTO' | 'APTO_COM_RESTRICAO';
    restrictions_description: string;
  }>({
    aso_type: 'PERIODICO',
    issue_date: todayISO(),
    // Vazio de proposito: quem define o prazo e a matriz (a menor
    // periodicidade que alcanca o trabalhador) ou, na falta dela, o medico
    // coordenador. O "um ano" que ficava aqui era um numero sem origem.
    validity_date: '',
    doctor_name: '',
    doctor_crm: '',
    doctor_crm_state: '',
    result: '',
    restrictions_description: ''
  });

  /**
   * Exames REALIZADOS neste ASO, com o resultado que o medico anotou.
   *
   * O sistema so tinha o protocolo do PCMSO - o planejamento de quais exames o
   * GHE exige. Nao havia onde lancar o que foi de fato realizado, e por isso o
   * S-2220 saia sem a lista de procedimentos, que o eSocial exige.
   */
  const [examesDoAso, setExamesDoAso] = useState<ExameNoFormulario[]>([]);

  const [generatedS2220Success, setGeneratedS2220Success] = useState<string | null>(null);

  // O filtro esta em lib/protocolosDeExame.ts, junto do card do painel: os
  // dois contavam coisas diferentes e mostravam numeros que discordavam.
  const clientExams = protocolosDoCliente(examProtocols, ghes, selectedClientId);

  const clientEmployees = employees.filter(emp => !selectedClientId || emp.client_id === selectedClientId);

  // Conteudo das NR setoriais (NR-32, NR-36, NR-38): a sub-aba so existe quando
  // o CNAE do cliente indica NR que acrescenta conteudo ao PCMSO. Trocar para um
  // cliente sem ela volta a matriz de exames.
  const itensSetoriais = exigenciasSetoriais(clients.find((c) => c.id === selectedClientId)?.main_cnae)
    .reduce((n, e) => n + e.aRedigir.length, 0);
  const subAba = activeSubTab === 'SETORIAIS' && itensSetoriais === 0 ? 'PROTOCOLS' : activeSubTab;

  // O select de GHE listava TODOS os GHEs, de todos os clientes: dava para
  // vincular um protocolo de exame ao GHE de outra empresa.
  const clientGhes = ghes.filter(g => !selectedClientId || g.client_id === selectedClientId);

  const filteredProtocols = clientExams.filter(p => 
    p.exam_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.exam_code_table_27.includes(searchTerm) ||
    (p.preparation_instructions && p.preparation_instructions.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  /**
   * Copia um protocolo modelo para o cliente selecionado.
   *
   * Abre o mesmo modal, ja preenchido, com o GHE em branco: e o GHE que falta
   * no modelo, e escolhe-lo e o que transforma o modelo em protocolo deste
   * cliente. Nada e gravado ate o usuario salvar.
   */
  const copiarModeloParaCliente = (protocol: SSTExamProtocol) => {
    setEditingProtocol(null);
    setProtocolForm({
      ghe_id: '',
      exam_name: protocol.exam_name,
      exam_code_table_27: protocol.exam_code_table_27,
      periodicity_months: protocol.periodicity_months,
      triggers: protocol.triggers,
      mandatory_by_standard: protocol.mandatory_by_standard,
      preparation_instructions: protocol.preparation_instructions || '',
      technical_justification: protocol.technical_justification || '',
      interpretation_criteria: protocol.interpretation_criteria || ''
    });
    setIsProtocolModalOpen(true);
  };

  const handleOpenProtocolModal = (protocol?: SSTExamProtocol) => {
    if (protocol) {
      setEditingProtocol(protocol);
      setProtocolForm({
        ghe_id: protocol.ghe_id,
        exam_name: protocol.exam_name,
        exam_code_table_27: protocol.exam_code_table_27,
        periodicity_months: protocol.periodicity_months || 12,
        triggers: protocol.triggers || ['PERIODICO'],
        mandatory_by_standard: protocol.mandatory_by_standard || 'NR-07',
        preparation_instructions: protocol.preparation_instructions || '',
        technical_justification: protocol.technical_justification || '',
        interpretation_criteria: protocol.interpretation_criteria || ''
      });
    } else {
      setEditingProtocol(null);
      setProtocolForm({
        // Era ghes[0], o primeiro GHE de qualquer cliente.
        ghe_id: clientGhes[0]?.id || '',
        exam_name: '',
        exam_code_table_27: '',
        periodicity_months: 12,
        triggers: ['ADMISSIONAL', 'PERIODICO', 'DEMISSIONAL'],
        mandatory_by_standard: 'NR-07',
        preparation_instructions: '',
        technical_justification: '',
        interpretation_criteria: ''
      });
    }
    setCatalogoEscolhidoId('');
    setAvisoDoCatalogo(null);
    setIsProtocolModalOpen(true);
  };

  /**
   * Pre-preenche o protocolo NOVO a partir de um padrao do catalogo de
   * exames (075): copia codigo/nome/periodicidade/norma/preparo/justificativa
   * e os tipos (triggers). Os tipos nao sao editaveis neste modal hoje, entao
   * os do catalogo sao os que serao gravados - eles aparecem no formulario
   * para conferencia. Editar o catalogo depois nao altera este protocolo:
   * e copia (snapshot), como o catalogo de riscos no inventario.
   * Periodicidade "conforme o PCMSO" (null) nao vira numero inventado: o
   * campo mantem o valor atual e o aviso pede a definicao para este GHE.
   */
  const preencherDoCatalogo = (itemId: string) => {
    setCatalogoEscolhidoId(itemId);
    const item = examCatalog.find((i) => i.id === itemId && i.status !== 'INACTIVE');
    if (!item) {
      setAvisoDoCatalogo(null);
      return;
    }
    const avisos: string[] = [];
    if (!item.exam_code_table_27) {
      avisos.push('Este padrão não tem código da Tabela 27: escolha o procedimento abaixo para o protocolo poder ser salvo.');
    }
    if (!item.periodicity_months) {
      avisos.push('No catálogo a periodicidade é "conforme o PCMSO": defina a periodicidade deste protocolo no campo abaixo.');
    }
    setAvisoDoCatalogo(avisos.length > 0 ? avisos.join(' ') : null);
    setProtocolForm((atual) => ({
      ...atual,
      exam_name: item.name,
      exam_code_table_27: item.exam_code_table_27 ?? '',
      periodicity_months: item.periodicity_months ?? atual.periodicity_months,
      triggers: triggersCanonicos(item.triggers).length > 0 ? triggersCanonicos(item.triggers) : atual.triggers,
      mandatory_by_standard: item.mandatory_by_standard ?? atual.mandatory_by_standard,
      preparation_instructions: item.preparation_instructions ?? '',
      technical_justification: item.technical_justification ?? '',
    }));
  };

  const handleSaveProtocol = (e: React.FormEvent) => {
    e.preventDefault();

    // Antes esta funcao dava `return` em silencio: o usuario clicava em salvar,
    // nada acontecia e nenhuma mensagem aparecia.
    if (!protocolForm.exam_code_table_27) {
      alert('Escolha o exame na Tabela 27 do eSocial.');
      return;
    }
    if (!codigoExisteNaTabela27(protocolForm.exam_code_table_27)) {
      alert(
        `O código ${protocolForm.exam_code_table_27} não consta na Tabela 27. ` +
        'Escolha o procedimento na lista — o eSocial recusa código inexistente.'
      );
      return;
    }

    if (!protocolForm.ghe_id) {
      alert(
        'Selecione o GHE. Se este cliente ainda não tem nenhum, crie-o na aba ' +
        '"2. GHE & Inventário de Riscos".'
      );
      return;
    }

    // Teste de HIV e de gravidez nao entram em exame ocupacional, qualquer que
    // seja a justificativa (lib/pcmso.ts, PROCEDIMENTOS_VEDADOS).
    const vedado = procedimentoVedado(protocolForm.exam_code_table_27);
    if (vedado) {
      alert(`Este exame não pode integrar o PCMSO: ${vedado.motivo} é vedado em exame ocupacional (${vedado.fonte}).`);
      return;
    }
    const especial = PROCEDIMENTOS_QUE_EXIGEM_JUSTIFICATIVA[protocolForm.exam_code_table_27];
    if (especial && !protocolForm.technical_justification.trim()) {
      alert(
        `Este exame exige justificativa técnica: ${especial.motivo} (${especial.fonte}). `
        + 'Só cabe relacionado aos riscos classificados no PGR (subitem 7.5.18 da NR-07).'
      );
      return;
    }

    // Subitem 7.5.18 da NR-07: exame a criterio do medico so se relacionado aos
    // riscos classificados no PGR e "tecnicamente justificado no PCMSO".
    if (protocolForm.mandatory_by_standard === 'CRITERIO_MEDICO' && !protocolForm.technical_justification.trim()) {
      alert(
        'Exame a critério do médico precisa de justificativa técnica: o subitem 7.5.18 da NR-07 '
        + 'exige que ele esteja relacionado aos riscos classificados no PGR e tecnicamente '
        + 'justificado no PCMSO.'
      );
      return;
    }

    const selectedGhe = ghes.find(g => g.id === protocolForm.ghe_id);

    if (editingProtocol) {
      updateExamProtocol(editingProtocol.id, {
        ...protocolForm,
        technical_justification: protocolForm.technical_justification.trim() || undefined,
        interpretation_criteria: protocolForm.interpretation_criteria.trim() || undefined,
        client_id: selectedGhe?.client_id || selectedClientId || ''
      });
    } else {
      addExamProtocol({
        client_id: selectedGhe?.client_id || selectedClientId || '',
        ghe_id: protocolForm.ghe_id || ghes[0]?.id || '',
        exam_name: protocolForm.exam_name,
        exam_code_table_27: protocolForm.exam_code_table_27,
        periodicity_months: protocolForm.periodicity_months,
        triggers: protocolForm.triggers,
        mandatory_by_standard: protocolForm.mandatory_by_standard,
        preparation_instructions: protocolForm.preparation_instructions,
        technical_justification: protocolForm.technical_justification.trim() || undefined,
        interpretation_criteria: protocolForm.interpretation_criteria.trim() || undefined,
        status: 'ACTIVE'
      });
    }
    setIsProtocolModalOpen(false);
  };

  /**
   * Carrega as linhas sugeridas pelo protocolo do PCMSO do GHE do colaborador.
   *
   * O protocolo diz o que DEVERIA ter sido feito. Data e resultado saem em
   * branco de proposito: e o que o planejamento nao sabe, e preenche-los seria
   * declarar ao eSocial exame que ninguem realizou.
   */
  const carregarExamesSugeridos = (
    employeeId: string,
    tipo: typeof asoForm.aso_type,
    dataDoExame?: string
  ) => {
    const emp = employees.find(x => x.id === employeeId);
    if (!emp) {
      setExamesDoAso([]);
      setValidadeSugerida(null);
      return;
    }

    // A validade vem da MENOR periodicidade entre os exames que alcancam este
    // trabalhador: quem tem audiometria semestral volta em seis meses, senao
    // ela vence sozinha no meio do caminho. Sem periodicidade na matriz, o
    // campo fica vazio e quem preenche e o medico.
    const sugestao = validadeSugeridaDoAso(
      dataDoExame || asoForm.issue_date, examProtocols, emp
    );
    setValidadeSugerida(sugestao);
    setAsoForm(f => ({ ...f, validity_date: sugestao?.data || '' }));

    const sugeridos = exameSugeridosParaAso(emp, examProtocols, tipo);
    setExamesDoAso(
      sugeridos.map(su => ({
        ...su,
        id: novoId('exm'),
        exam_date: '',
        result: '' as any,
      }))
    );
  };

  const adicionarExameAvulso = () => {
    setExamesDoAso(prev => [
      ...prev,
      {
        id: novoId('exm'),
        exam_code_table_27: '',
        exam_name: '',
        exam_date: asoForm.issue_date,
        procedure_type: 'OUTRO',
        result: '' as any,
      },
    ]);
  };

  const alterarExame = (id: string, campo: keyof ExameNoFormulario, valor: string) => {
    setExamesDoAso(prev =>
      prev.map(ex => {
        if (ex.id !== id) return ex;
        const atualizado = { ...ex, [campo]: valor } as ExameNoFormulario;
        // Ao digitar o nome de um exame avulso, sugere o tipo de procedimento.
        if (campo === 'exam_name' && !ex.protocol_id) {
          atualizado.procedure_type = sugerirTipoDeProcedimento(valor);
        }
        return atualizado;
      })
    );
  };

  /** Grava codigo e nome juntos: os dois vem da Tabela 27, nunca digitados. */
  const escolherProcedimento = (id: string, codigo: string, nome: string) => {
    const vedado = procedimentoVedado(codigo);
    if (vedado) {
      alert(`Este exame não pode constar do ASO: ${vedado.motivo} é vedado em exame ocupacional (${vedado.fonte}).`);
      return;
    }
    setExamesDoAso(prev =>
      prev.map(ex =>
        ex.id === id
          ? { ...ex, exam_code_table_27: codigo, exam_name: nome, procedure_type: sugerirTipoDeProcedimento(nome) }
          : ex
      )
    );
  };

  const removerExame = (id: string) => {
    setExamesDoAso(prev => prev.filter(ex => ex.id !== id));
  };

  const handleApplyAso = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployeeId) return;

    // Um ASO sem exame nao e um ASO, e o S-2220 exige a lista de procedimentos
    // realizados. Antes o ASO era gravado sem nada disso e o evento nascia
    // incompleto.
    if (examesDoAso.length === 0) {
      alert(
        'Registre ao menos um exame realizado. O S-2220 exige a lista de procedimentos ' +
        '(Tabela 27). O resultado de cada exame fica no prontuário e não vai ao eSocial.'
      );
      return;
    }
    const semCodigoValido = examesDoAso.filter(ex => !codigoExisteNaTabela27(ex.exam_code_table_27));
    if (semCodigoValido.length > 0) {
      alert(
        `${semCodigoValido.length} exame(s) sem código válido da Tabela 27. ` +
        'Escolha o procedimento na lista — o eSocial recusa código inexistente.'
      );
      return;
    }

    // Quem tem o papel Saude lanca o resultado junto; os demais registram o ASO
    // (o documento administrativo) e o resultado fica para a Saude.
    const incompletos = examesDoAso.filter(ex =>
      !ex.exam_name || !ex.exam_date || (acessoAResultadosDeExame && !ex.result)
    );
    if (incompletos.length > 0) {
      alert(
        acessoAResultadosDeExame
          ? `${incompletos.length} exame(s) sem nome, data ou resultado. Preencha os três campos, ` +
            'ou remova a linha do exame que não foi realizado.'
          : `${incompletos.length} exame(s) sem nome ou data. Preencha os dois campos, ` +
            'ou remova a linha do exame que não foi realizado.'
      );
      return;
    }
    if (!asoForm.result) {
      alert('Informe o resultado de aptidão do ASO (apto ou inapto). Ele não nasce preenchido: quem declara é o médico examinador.');
      return;
    }
    if (acessoAResultadosDeExame && asoForm.result === 'APTO_COM_RESTRICAO' && !asoForm.restrictions_description.trim()) {
      alert('Descreva a restrição. Ela fica no prontuário (papel Saúde) e não sai no ASO nem no cadastro do funcionário.');
      return;
    }

    const asoId = novoId('aso');
    const colaborador = employees.find(x => x.id === selectedEmployeeId);

    // No cadastro: apto ou inapto e os exames sem resultado (NR-07, 7.5.19.1).
    const asoCriado = addEmployeeAso(selectedEmployeeId, {
      id: asoId,
      aso_type: asoForm.aso_type,
      exam_date: asoForm.issue_date,
      valid_until: asoForm.validity_date,
      physician_name: asoForm.doctor_name,
      physician_crm: asoForm.doctor_crm,
      physician_uf: asoForm.doctor_crm_state,
      result: asoForm.result === 'INAPTO' ? 'INAPTO' : 'APTO',
      exams: examesDoAso.map(exameParaOCadastro)
    });

    // Em examResults: o que so a Saude le.
    if (acessoAResultadosDeExame && colaborador) {
      const gravacao = salvarResultadosDoAso(
        montarResultadosDoAso({
          organizationId: colaborador.organization_id,
          clientId: colaborador.client_id,
          employeeId: colaborador.id,
          asoId,
          conclusao: asoForm.result,
          restricao: asoForm.restrictions_description,
          exames: examesDoAso.map(ex => ({
            exam_id: ex.id,
            exam_code_table_27: ex.exam_code_table_27,
            result: ex.result,
            observation: ex.observation
          })),
          autor: currentProfile.full_name
        }),
        asoCriado
      );
      if (!gravacao.ok) alert(`O ASO foi registrado, mas os resultados não: ${gravacao.motivo}`);
    }
    
    // Passa o ASO recem-criado: `employees` ainda tem o estado anterior aqui,
    // entao buscar pelo id encontraria o ASO ANTERIOR do trabalhador - ou
    // nenhum, no primeiro ASO. O id ia como `aso-${Date.now()}`, que tambem
    // nunca casava com o id real.
    const evt = generateS2220FromEmployeeAso(selectedEmployeeId, asoId, asoCriado);
    if (evt) {
      setGeneratedS2220Success(
        `ASO registrado com ${examesDoAso.length} exame(s). Evento S-2220 (${evt.event_number}) ` +
        'criado como rascunho — valide antes de transmitir.'
      );
      setTimeout(() => setGeneratedS2220Success(null), 6000);
    }

    setExamesDoAso([]);
    setIsAsoModalOpen(false);
  };

  return (
    <div className="space-y-6" id="exam-pcmso-tab-container">
      {/* Pendencias do PCMSO: a mesma conta do PDF (lib/pcmso.ts) */}
      {selectedClientId && (
        <PcmsoPendencias
          client={clients.find((c) => c.id === selectedClientId)}
          ghes={ghes}
          risks={environmentalRisks}
          examProtocols={examProtocols}
          employees={employees}
          trainingRequirements={trainingRequirements}
          jobs={hierarchyJobs}
        />
      )}

      {/* Top Banner Alert */}
      {generatedS2220Success && (
        <div className="p-4 bg-teal-500/10 border border-teal-500/30 rounded-xl flex items-center justify-between text-xs text-teal-800 animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-teal-700" />
            <span className="font-semibold">{generatedS2220Success}</span>
          </div>
          <span className="bg-marca-escura text-white text-[11px] font-bold px-2 py-1 rounded">S-2220 Criado</span>
        </div>
      )}

      {/* Sub Tabs and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-superficie p-4 rounded-xl border border-borda">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="subtab-protocols-btn"
            onClick={() => setActiveSubTab('PROTOCOLS')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${
              subAba === 'PROTOCOLS'
                ? 'bg-marca-escura text-white shadow-sm'
                : 'text-tinta-2 hover:text-tinta hover:bg-superficie-2'
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            Matriz de Exames PCMSO ({clientExams.length})
          </button>
          <button
            type="button"
            id="subtab-applications-btn"
            onClick={() => setActiveSubTab('APPLICATIONS')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${
              subAba === 'APPLICATIONS'
                ? 'bg-marca-escura text-white shadow-sm'
                : 'text-tinta-2 hover:text-tinta hover:bg-superficie-2'
            }`}
          >
            <HeartPulse className="w-4 h-4" />
            Aplicação de ASOs & Monitoramento eSocial ({clientEmployees.length})
          </button>
          {/* O rotulo e o fim do caminho que a pendencia do PDF cita
              (TELA_DO_CONTEUDO_SETORIAL, em lib/pcmso.ts). */}
          {itensSetoriais > 0 && (
            <button
              type="button"
              id="subtab-setoriais-btn"
              onClick={() => setActiveSubTab('SETORIAIS')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${
                subAba === 'SETORIAIS'
                  ? 'bg-marca-escura text-white shadow-sm'
                  : 'text-tinta-2 hover:text-tinta hover:bg-superficie-2'
              }`}
            >
              <FileCheck2 className="w-4 h-4" />
              Conteúdo das NR setoriais ({itensSetoriais})
            </button>
          )}
        </div>

        {subAba !== 'SETORIAIS' && (
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-tinta-2 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              id="exam-search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar exame ou código Tabela 27..."
              className="bg-fundo border border-borda rounded-lg pl-9 pr-3 py-1.5 text-xs text-tinta placeholder-tinta-3 focus:outline-none focus:border-teal-500"
            />
          </div>

          {subAba === 'PROTOCOLS' ? (
            <button
              type="button"
              id="add-protocol-btn"
              onClick={() => handleOpenProtocolModal()}
              className="bg-marca-escura text-white px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm hover:opacity-90"
            >
              <Plus className="w-4 h-4" />
              Novo Protocolo de Exame
            </button>
          ) : (
            <button
              type="button"
              id="apply-aso-btn"
              onClick={() => {
                carregarExamesSugeridos(selectedEmployeeId, asoForm.aso_type, asoForm.issue_date);
                setIsAsoModalOpen(true);
              }}
              className="bg-marca-escura text-white px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm hover:opacity-90"
            >
              <Plus className="w-4 h-4" />
              Emitir ASO & Gerar S-2220
            </button>
          )}
        </div>
        )}
      </div>

      {subAba === 'SETORIAIS' && (
        <PcmsoConteudoSetorial selectedClientId={selectedClientId} />
      )}

      {/* Info Card explaining PCMSO & S-2220 Flow */}
      {subAba !== 'SETORIAIS' && (
      <div className="bg-superficie border border-borda rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
        <div className="text-xs text-tinta space-y-1">
          <p className="font-semibold text-tinta">
            Regra Técnica NR-07 & Evento eSocial S-2220 (Monitoramento da Saúde do Trabalhador):
          </p>
          <p className="text-tinta-2">
            Os exames definidos para cada GHE determinam os protocolos ocupacionais do PCMSO. Cada ASO emitido (Admissional, Periódico, Demissional, Retorno ao Trabalho ou Mudança de Riscos Ocupacionais) gera automaticamente o evento XML S-2220 com o médico coordenador/examinador, CRM, data e parecer de aptidão.
          </p>
        </div>
      </div>
      )}

      {/* Protocols View */}
      {subAba === 'PROTOCOLS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" id="protocols-grid">
          {filteredProtocols.map((protocol) => {
            const ghe = ghes.find(g => g.id === protocol.ghe_id);
            const ehModelo = ehProtocoloModelo(protocol);

            return (
              <div 
                key={protocol.id} 
                id={`protocol-card-${protocol.id}`}
                className="bg-superficie border border-borda rounded-xl p-4 space-y-3 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 bg-teal-500/10 border border-teal-500/30 text-teal-800 text-[11px] font-mono font-bold rounded">
                      Cód. Tab 27: {protocol.exam_code_table_27}
                    </span>
                    {/* Codigo fora da Tabela 27 fica VISIVEL na lista: foi assim
                        que os seis protocolos modelo carregaram codigos de
                        agentes quimicos no lugar de exames sem ninguem notar. */}
                    {!codigoExisteNaTabela27(protocol.exam_code_table_27) && (
                      <span
                        className="px-2 py-0.5 bg-rose-500/15 text-rose-800 text-[11px] rounded font-bold border border-rose-500/30"
                        title="Este código não consta na Tabela 27 do eSocial. Edite o protocolo e escolha o procedimento correto."
                      >
                        código inválido
                      </span>
                    )}
                    <span className="px-2 py-0.5 bg-superficie-2 text-tinta text-[11px] rounded font-semibold">
                      {protocol.mandatory_by_standard}
                    </span>
                  </div>

                  <h4 className="font-bold text-tinta text-sm mt-2">{protocol.exam_name}</h4>
                  {(() => {
                    // Quando o nome cadastrado diverge da denominacao oficial,
                    // mostra a oficial: e ela que vale perante o governo.
                    const oficial = consultarProcedimento(protocol.exam_code_table_27);
                    if (!oficial || oficial.nome === protocol.exam_name) return null;
                    return (
                      <p className="text-[11px] text-amber-700 mt-0.5">
                        Denominação oficial: {oficial.nome}
                      </p>
                    );
                  })()}
                  
                  <div className="flex items-center gap-1.5 text-xs text-tinta-2 mt-1">
                    <Building2 className="w-3.5 h-3.5 text-tinta-2" />
                    <span>GHE: <strong className="text-tinta">{ghe?.name || (ehModelo ? 'nenhum — é modelo' : 'GHE Geral')}</strong></span>
                  </div>

                  {/* Um modelo aparece em TODO cliente. Sem dizer isso, quem
                      olha a lista acha que o PCMSO deste cliente ja esta
                      cadastrado quando nao ha nada cadastrado. */}
                  {ehModelo && (
                    <p className="text-[11px] text-amber-800 bg-amber-500/10 border border-amber-500/30 rounded p-2 mt-2">
                      <strong>Modelo do sistema.</strong> Aparece em todos os clientes e não é o PCMSO
                      deste. Copie para este cliente e escolha o GHE.
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-borda text-xs">
                  <div className="flex justify-between items-center text-tinta-2">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-tinta-2" />
                      Periodicidade:
                    </span>
                    <strong className="text-tinta">A cada {protocol.periodicity_months} meses</strong>
                  </div>

                  <div className="flex flex-wrap gap-1 mt-1">
                    {protocol.triggers?.map((t, idx) => (
                      <span key={idx} className="px-1.5 py-0.5 bg-fundo text-tinta-2 text-[11px] rounded font-mono">
                        {t}
                      </span>
                    ))}
                  </div>

                  {protocol.preparation_instructions && (
                    <p className="text-[11px] text-tinta-2 bg-fundo p-2 rounded border border-borda">
                      <strong>Instruções:</strong> {protocol.preparation_instructions}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-1 pt-2 border-t border-borda">
                  {ehModelo && selectedClientId && (
                    <button
                      type="button"
                      onClick={() => copiarModeloParaCliente(protocol)}
                      className="px-2 py-1 text-[11px] font-bold text-amber-800 hover:text-amber-800 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded transition-colors flex items-center gap-1"
                      title="Cria um protocolo deste cliente a partir do modelo. Escolha o GHE no formulário."
                    >
                      <Copy className="w-3 h-3" />
                      Copiar para este cliente
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleOpenProtocolModal(protocol)}
                    className="p-1.5 text-tinta-2 hover:text-teal-700 hover:bg-superficie-2 rounded transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteExamProtocol(protocol.id)}
                    className="p-1.5 text-tinta-2 hover:text-rose-700 hover:bg-superficie-2 rounded transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Applications (ASO / S-2220) View */}
      {subAba === 'APPLICATIONS' && (
        <ListaB
          registros={clientEmployees}
          idDaLista="aso-applications-table"
          chave={(emp) => emp.id}
          idDoCartao={(emp) => `emp-aso-row-${emp.id}`}
          titulo={(emp) => emp.name}
          subtitulo={(emp) => `CPF ${emp.cpf} · matrícula ${emp.registration_number} · ${emp.job_title}`}
          etiqueta={(emp) => ({ texto: `ASO ${emp.current_aso_status || 'VALID'}`, tom: 'ok' })}
          campos={[
            {
              rotulo: 'Último ASO',
              valor: (emp) => {
                const lastAso = emp.aso_history?.[0];
                return (
                  <span className="font-mono">
                    {lastAso?.exam_date || emp.last_aso_date || emp.admission_date}
                  </span>
                );
              },
            },
            {
              rotulo: 'Vencimento',
              valor: (emp) => {
                const lastAso = emp.aso_history?.[0];
                const venc = lastAso?.valid_until || emp.next_aso_date;
                return venc
                  ? <span className="font-mono">{venc}</span>
                  : <span className="text-tinta-3">—</span>;
              },
            },
            {
              rotulo: 'Médico emitente',
              valor: (emp) => {
                const lastAso = emp.aso_history?.[0];
                if (!lastAso?.physician_name) {
                  return <span className="text-amber-800">Médico não informado</span>;
                }
                return `${lastAso.physician_name}${lastAso.physician_crm ? ` (CRM ${lastAso.physician_crm})` : ''}`;
              },
            },
          ]}
          acoes={[
            {
              // ASO em si (NR-07, 7.5.19.1): sai do ultimo registro; sem
              // resultado do medico, o gerador emite MINUTA, nunca APTO.
              rotulo: 'Emitir ASO (PDF)',
              icone: FileCheck2,
              aoClicar: (emp) => {
                const cliente = clients.find((c) => c.id === selectedClientId);
                const ultimoAso = emp.aso_history?.[0];
                if (!cliente || !ultimoAso) {
                  alert('Sem ASO registrado para este trabalhador: registre o exame antes de emitir o atestado.');
                  return;
                }
                const grupos = emp.ghe_ids?.length ? emp.ghe_ids : (emp.ghe_id ? [emp.ghe_id] : []);
                exportASODocumentPdf({
                  client: cliente,
                  organization,
                  employee: emp,
                  aso: ultimoAso,
                  risks: environmentalRisks.filter((r) => grupos.includes(r.ghe_id) && r.status !== 'INACTIVE')
                });
              },
            },
            {
              // PPP papel cobre so o periodo anterior a 01/01/2023; dai em
              // diante e eletronico, via S-2240.
              rotulo: 'PPP pré-2023 (PDF)',
              icone: FileCheck2,
              aoClicar: (emp) => {
                const cliente = clients.find((c) => c.id === selectedClientId);
                if (!cliente) return;
                const grupos = emp.ghe_ids?.length ? emp.ghe_ids : (emp.ghe_id ? [emp.ghe_id] : []);
                exportPPPPapelPdf({
                  client: cliente,
                  organization,
                  employee: emp,
                  risks: environmentalRisks.filter((r) => grupos.includes(r.ghe_id)),
                  ghes
                });
              },
            },
            {
              rotulo: 'Novo ASO S-2220',
              icone: Stethoscope,
              aoClicar: (emp) => {
                setSelectedEmployeeId(emp.id);
                carregarExamesSugeridos(emp.id, asoForm.aso_type, asoForm.issue_date);
                setIsAsoModalOpen(true);
              },
            },
          ]}
          vazio="Nenhum trabalhador vinculado a este cliente."
        />
      )}

      {/* Protocol Modal */}
      {isProtocolModalOpen && (
        <div className="fixed inset-0 bg-fundo backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-superficie border border-borda rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-sm animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-borda pb-3">
              <h3 className="text-base font-bold text-tinta flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-teal-700" />
                {editingProtocol ? 'Editar Protocolo de Exame PCMSO' : 'Novo Protocolo de Exame Ocupacional'}
              </h3>
              <button 
                type="button" 
                onClick={() => setIsProtocolModalOpen(false)}
                className="text-tinta-2 hover:text-tinta text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProtocol} className="space-y-4 text-xs">
              {!editingProtocol && examCatalog.some((i) => i.status !== 'INACTIVE') && (
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">
                    Preencher a partir do catálogo de exames (075)
                  </label>
                  <select
                    value={catalogoEscolhidoId}
                    onChange={(e) => preencherDoCatalogo(e.target.value)}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                  >
                    <option value="">Não usar o catálogo (preencher manualmente)</option>
                    {examCatalog
                      .filter((i) => i.status !== 'INACTIVE')
                      .slice()
                      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.exam_code_table_27 ? `${item.exam_code_table_27} · ` : ''}{item.name}
                          {item.periodicity_months ? ` · a cada ${item.periodicity_months} meses` : ' · conforme o PCMSO'}
                        </option>
                      ))}
                  </select>
                  {avisoDoCatalogo && (
                    <p className="mt-1 text-[11px] text-amber-700">{avisoDoCatalogo}</p>
                  )}
                </div>
              )}
              <div>
                <label className="block text-tinta-2 font-semibold mb-1">GHE / Grupo de Exposição Aplicável</label>
                {clientGhes.length === 0 ? (
                  /* Sem GHE nao ha onde aplicar o exame. Antes o select ficava
                     vazio e o botao de salvar nao respondia - sem dizer por
                     que, nem onde resolver. */
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-700 space-y-1">
                    <p className="font-bold text-amber-700">Este cliente ainda não tem GHE.</p>
                    <p>
                      O protocolo de exame é vinculado a um Grupo Homogêneo de Exposição. Crie o GHE
                      na aba <strong>2. GHE &amp; Inventário de Riscos</strong>, no botão
                      &quot;Novo GHE&quot;, e volte aqui.
                    </p>
                  </div>
                ) : (
                  <select
                    value={protocolForm.ghe_id}
                    onChange={(e) => setProtocolForm({ ...protocolForm, ghe_id: e.target.value })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                  >
                    {clientGhes.map(g => (
                      <option key={g.id} value={g.id}>{g.name} ({g.code})</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Nome e codigo eram dois campos livres, digitados a mao. Agora
                  sao um so: o exame e ESCOLHIDO da Tabela 27 e o codigo vem
                  junto com a denominacao oficial. */}
              <div>
                <label className="block text-tinta-2 font-semibold mb-1">
                  Exame (Tabela 27 do eSocial)
                </label>
                <SeletorTabela27
                  codigo={protocolForm.exam_code_table_27}
                  onSelecionar={(p) =>
                    setProtocolForm({
                      ...protocolForm,
                      exam_code_table_27: p.codigo,
                      exam_name: p.nome,
                    })
                  }
                  onLimpar={() =>
                    setProtocolForm({ ...protocolForm, exam_code_table_27: '', exam_name: '' })
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Periodicidade (Meses)</label>
                  <input
                    type="number"
                    required
                    value={protocolForm.periodicity_months}
                    onChange={(e) => setProtocolForm({ ...protocolForm, periodicity_months: Number(e.target.value) })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Norma Regulamentadora</label>
                  <select
                    value={protocolForm.mandatory_by_standard}
                    onChange={(e) => setProtocolForm({ ...protocolForm, mandatory_by_standard: e.target.value as any })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                  >
                    <option value="NR-07">NR-07 (exame clínico e Anexos I a V)</option>
                    <option value="NR-35">NR-35 (aptidão para trabalho em altura, 35.4.4)</option>
                    <option value="NR-33">NR-33 (aptidão para espaço confinado, 33.5.19)</option>
                    <option value="NR-10">NR-10 (exame para intervir em instalações elétricas)</option>
                    <option value="NR-11">NR-11 (revalidação do cartão de operador, 11.1.6.1)</option>
                    <option value="NR-15">NR-15 (Anexos 6, 12 e 13-A)</option>
                    <option value="CRITERIO_MEDICO">A critério do médico (subitem 7.5.18: exige justificativa)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">Tipos deste protocolo</label>
                <p className="text-[11px] text-tinta-2">
                  {triggersCanonicos(protocolForm.triggers).length > 0
                    ? triggersCanonicos(protocolForm.triggers).map((t) => SIGLA_DO_TIPO[t]).join(' · ')
                    : 'Nenhum tipo definido'}
                  {' '}(ADM admissional, PER periódico, RET retorno ao trabalho, MRO mudança de
                  risco, DEM demissional). Os tipos vêm do padrão escolhido ou do protocolo
                  copiado; este formulário não os edita — para mudar o padrão, use o catálogo de
                  exames (075) antes de criar o protocolo.
                </p>
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">Instruções de Preparo / Orientações</label>
                <textarea
                  rows={2}
                  value={protocolForm.preparation_instructions}
                  onChange={(e) => setProtocolForm({ ...protocolForm, preparation_instructions: e.target.value })}
                  placeholder="Ex.: Repouso auditivo prévio de 14h, jejum de 8h..."
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">
                  Justificativa técnica{' '}
                  <span className="text-tinta-2 font-normal">
                    {protocolForm.mandatory_by_standard === 'CRITERIO_MEDICO'
                      ? '(obrigatória: subitem 7.5.18 da NR-07)'
                      : '(o risco do PGR ou o item da norma que exige o exame)'}
                  </span>
                </label>
                <textarea
                  rows={2}
                  value={protocolForm.technical_justification}
                  onChange={(e) => setProtocolForm({ ...protocolForm, technical_justification: e.target.value })}
                  placeholder="Ex.: Ruído contínuo acima do nível de ação no GHE (Anexo II da NR-07, item 2)"
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">
                  Critério de interpretação e conduta{' '}
                  <span className="text-tinta-2 font-normal">(alínea &quot;c&quot; do subitem 7.5.4)</span>
                </label>
                <textarea
                  rows={2}
                  value={protocolForm.interpretation_criteria}
                  onChange={(e) => setProtocolForm({ ...protocolForm, interpretation_criteria: e.target.value })}
                  placeholder="Para exames dos Anexos da NR-07, o critério é o do Anexo. Para os demais: o que é alteração e o que se faz diante dela"
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-borda">
                <button
                  type="button"
                  onClick={() => setIsProtocolModalOpen(false)}
                  className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta font-semibold rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-marca-escura text-white px-4 py-2 font-bold rounded-lg shadow-sm hover:opacity-90"
                >
                  Salvar Protocolo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ASO Application Modal */}
      {isAsoModalOpen && (
        <div className="fixed inset-0 bg-fundo backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-superficie border border-borda rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-sm animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-borda pb-3">
              <h3 className="text-base font-bold text-tinta flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-teal-700" />
                Emissão de ASO & Geração de Evento S-2220
              </h3>
              <button 
                type="button" 
                onClick={() => setIsAsoModalOpen(false)}
                className="text-tinta-2 hover:text-tinta text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleApplyAso} className="space-y-4 text-xs">
              <div>
                <label className="block text-tinta-2 font-semibold mb-1">Colaborador / Trabalhador</label>
                <select
                  value={selectedEmployeeId}
                  onChange={(e) => {
                    setSelectedEmployeeId(e.target.value);
                    // O protocolo do PCMSO e por GHE: trocar de colaborador
                    // pode mudar quais exames sao devidos.
                    carregarExamesSugeridos(e.target.value, asoForm.aso_type);
                  }}
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500 font-semibold"
                >
                  {clientEmployees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.name} (CPF: {emp.cpf})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Tipo de ASO (eSocial)</label>
                  <select
                    value={asoForm.aso_type}
                    onChange={(e) => {
                      const tipo = e.target.value as typeof asoForm.aso_type;
                      setAsoForm({ ...asoForm, aso_type: tipo });
                      // Cada tipo de ASO dispara um conjunto de exames
                      // diferente (o `triggers` do protocolo).
                      carregarExamesSugeridos(selectedEmployeeId, tipo);
                    }}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                  >
                    <option value="ADMISSIONAL">1 - Admissional</option>
                    <option value="PERIODICO">2 - Periódico</option>
                    <option value="RETORNO_TRABALHO">3 - Retorno ao Trabalho</option>
                    <option value="MUDANCA_RISCO">4 - Mudança de Riscos Ocupacionais</option>
                    <option value="DEMISSIONAL">5 - Demissional</option>
                  </select>
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Resultado da Aptidão</label>
                  <select
                    value={asoForm.result}
                    onChange={(e) => setAsoForm({ ...asoForm, result: e.target.value as any })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500 font-bold text-teal-700"
                  >
                    <option value="">Selecione o resultado</option>
                    <option value="APTO">1 - APTO</option>
                    <option value="INAPTO">2 - INAPTO</option>
                    {/* A existencia da restricao ja e dado de saude: so a Saude a registra. */}
                    {acessoAResultadosDeExame && (
                      <option value="APTO_COM_RESTRICAO">3 - Apto com Restrições (prontuário)</option>
                    )}
                  </select>
                </div>
              </div>

              {acessoAResultadosDeExame && asoForm.result === 'APTO_COM_RESTRICAO' && (
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">
                    Restrição <span className="text-tinta-2 font-normal">(prontuário: o ASO e o cadastro dizem só &quot;Apto&quot;)</span>
                  </label>
                  <textarea
                    rows={2}
                    value={asoForm.restrictions_description}
                    onChange={(e) => setAsoForm({ ...asoForm, restrictions_description: e.target.value })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Data de Realização do ASO</label>
                  <input
                    type="date"
                    required
                    value={asoForm.issue_date}
                    onChange={(e) => {
                      const data = e.target.value;
                      // Mudou a data do exame, muda o vencimento junto.
                      const sugestao = validadeSugeridaDoAso(
                        data, examProtocols, employees.find(x => x.id === selectedEmployeeId)
                      );
                      setValidadeSugerida(sugestao);
                      setAsoForm({
                        ...asoForm,
                        issue_date: data,
                        validity_date: sugestao?.data || asoForm.validity_date
                      });
                    }}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta"
                  />
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Data de Validade</label>
                  <input
                    type="date"
                    required
                    value={asoForm.validity_date}
                    onChange={(e) => setAsoForm({ ...asoForm, validity_date: e.target.value })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta"
                  />
                  {validadeSugerida ? (
                    <p className="text-[11px] text-teal-700 mt-1 flex items-start gap-1">
                      <CalendarClock className="w-3 h-3 mt-0.5 shrink-0" />
                      <span>
                        {validadeSugerida.meses} meses pela matriz ({validadeSugerida.origem}).
                        O médico coordenador pode alterar.
                      </span>
                    </p>
                  ) : (
                    <p className="text-[11px] text-amber-700 mt-1 flex items-start gap-1">
                      <Info className="w-3 h-3 mt-0.5 shrink-0" />
                      <span>
                        A matriz não define periodicidade de exame periódico para este
                        trabalhador: informe a validade definida pelo médico coordenador.
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 bg-fundo p-3 rounded-lg border border-borda">
                <div className="col-span-2">
                  <label className="block text-tinta-2 font-semibold mb-1">Médico Examinador / Emitente</label>
                  <input
                    type="text"
                    required
                    value={asoForm.doctor_name}
                    onChange={(e) => setAsoForm({ ...asoForm, doctor_name: e.target.value })}
                    className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-tinta-2 font-semibold mb-1">CRM / UF</label>
                  <div className="flex gap-1">
                    <input
                      type="text"
                      required
                      placeholder="189204"
                      value={asoForm.doctor_crm}
                      onChange={(e) => setAsoForm({ ...asoForm, doctor_crm: e.target.value })}
                      className="w-2/3 bg-superficie border border-borda rounded-lg px-2 py-2 text-tinta font-mono"
                    />
                    <input
                      type="text"
                      required
                      maxLength={2}
                      placeholder="SP"
                      value={asoForm.doctor_crm_state}
                      onChange={(e) => setAsoForm({ ...asoForm, doctor_crm_state: e.target.value.toUpperCase() })}
                      className="w-1/3 bg-superficie border border-borda rounded-lg px-1 py-2 text-tinta font-mono text-center"
                    />
                  </div>
                </div>
              </div>

              {/* Exames realizados — a lista que o S-2220 exige (Tabela 27) */}
              <div className="bg-fundo rounded-lg border border-borda p-3 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-tinta flex items-center gap-1.5">
                      <FileCheck2 className="w-3.5 h-3.5 text-teal-700" />
                      Exames realizados ({examesDoAso.length})
                    </h4>
                    <p className="text-[11px] text-tinta-2 mt-0.5">
                      As linhas vêm do protocolo do PCMSO do GHE — o que <em>deveria</em> ser feito.
                      Data e resultado são de quem realizou. Remova o que não foi feito.
                      {!acessoAResultadosDeExame && ' O resultado de cada exame é lançado pelo papel Saúde.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={adicionarExameAvulso}
                    className="px-2.5 py-1.5 bg-superficie-2 hover:bg-superficie-3 text-tinta text-[11px] font-semibold rounded-lg flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3 h-3" /> Exame avulso
                  </button>
                </div>

                {examesDoAso.length === 0 ? (
                  <p className="text-[11px] text-amber-700 py-2">
                    Nenhum exame lançado. O S-2220 exige ao menos um procedimento realizado —
                    cadastre o protocolo do PCMSO deste GHE ou adicione um exame avulso.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {examesDoAso.map(ex => (
                      <div
                        key={ex.id}
                        className="grid grid-cols-12 gap-1.5 items-center bg-superficie rounded-lg p-2 border border-borda"
                      >
                        {/* Um seletor no lugar de dois campos livres: o codigo
                            vem da Tabela 27 com o nome oficial junto. */}
                        <div className="col-span-5">
                          <SeletorTabela27
                            compacto
                            codigo={ex.exam_code_table_27}
                            placeholder="Busque o exame na Tabela 27..."
                            onSelecionar={p => escolherProcedimento(ex.id, p.codigo, p.nome)}
                          />
                        </div>
                        <input
                          type="date"
                          value={ex.exam_date}
                          onChange={e => alterarExame(ex.id, 'exam_date', e.target.value)}
                          className={`col-span-2 bg-fundo border rounded px-1.5 py-1.5 text-tinta text-[11px] ${
                            ex.exam_date ? 'border-borda' : 'border-amber-600/70'
                          }`}
                        />
                        <select
                          value={ex.procedure_type}
                          onChange={e => alterarExame(ex.id, 'procedure_type', e.target.value)}
                          className="col-span-2 bg-fundo border border-borda rounded px-1.5 py-1.5 text-tinta text-[11px]"
                        >
                          <option value="CLINICO">Clínico</option>
                          <option value="AUDIOMETRIA">Audiometria</option>
                          <option value="ESPIROMETRIA">Espirometria</option>
                          <option value="RX_TORAX_OIT">RX Tórax OIT</option>
                          <option value="HEMOGRAMA">Hemograma</option>
                          <option value="GLICEMIA">Glicemia</option>
                          <option value="ACUIDADE_VISUAL">Acuidade Visual</option>
                          <option value="OUTRO">Outro</option>
                        </select>
                        {acessoAResultadosDeExame ? (
                          <select
                            value={ex.result || ''}
                            onChange={e => alterarExame(ex.id, 'result', e.target.value)}
                            className={`col-span-2 bg-fundo border rounded px-1.5 py-1.5 text-[11px] ${
                              ex.result ? 'border-borda text-tinta' : 'border-amber-600/70 text-amber-700'
                            }`}
                          >
                            <option value="">Resultado…</option>
                            {RESULTADOS_DE_EXAME.map(r => (
                              <option key={r} value={r}>{ROTULO_DO_RESULTADO[r]}</option>
                            ))}
                          </select>
                        ) : (
                          // Restrito, e nao vazio: um campo em branco pareceria "sem resultado".
                          <span className="col-span-2 text-[11px] leading-tight text-tinta-2 italic" title={RESULTADO_RESTRITO}>
                            {RESULTADO_RESTRITO}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removerExame(ex.id)}
                          title="Remover — exame não realizado"
                          className="col-span-1 flex justify-center text-tinta-2 hover:text-rose-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        {acessoAResultadosDeExame && (ex.result === 'ALTERADO' || ex.result === 'AGRAVAMENTO') && (
                          <input
                            type="text"
                            placeholder="Observação do achado (prontuário; não vai ao eSocial)"
                            value={ex.observation || ''}
                            onChange={e => alterarExame(ex.id, 'observation', e.target.value)}
                            className="col-span-12 bg-fundo border border-borda rounded px-2 py-1.5 text-tinta text-[11px] mt-0.5"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-borda">
                <button
                  type="button"
                  onClick={() => setIsAsoModalOpen(false)}
                  className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta font-semibold rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-marca-escura text-white px-4 py-2 font-bold rounded-lg shadow-sm hover:opacity-90"
                >
                  Emitir ASO & Criar S-2220
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
