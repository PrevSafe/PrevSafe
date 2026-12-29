'use client';

/**
 * Exames aplicados (tela 160).
 *
 * POR QUE EXISTE
 * A Engenharia SST tem a aba "Aplicação de Exames" (220), mas ela mostra a
 * MATRIZ de protocolos do PCMSO (o planejamento) e a lista de trabalhadores
 * para emitir ASO. O exame de fato REALIZADO — gravado em
 * employee.aso_history[].exams, com o resultado clínico na coleção
 * examResults — não tinha tela de consulta: para ver, cadastrar ou corrigir
 * um exame aplicado era preciso abrir o dossiê de cada trabalhador, e mesmo
 * lá não havia edição.
 *
 * Esta tela é a consulta desse registro: uma linha por exame aplicado, com
 * busca e filtro por cliente e tipo de ASO, cadastro de exame novo (num ASO
 * existente ou num ASO novo) e alteração/exclusão do exame lançado.
 *
 * DADO DE SAÚDE
 * O resultado clínico continua onde sempre esteve: examResults, que a RLS só
 * entrega a ADMIN e SAUDE. A tela inteira só abre para esses papéis
 * (lib/programas.ts, item com roles) e, mesmo aberta, o resultado só aparece
 * com acessoAResultadosDeExame — sem ele, a linha diz que é restrito, nunca
 * "sem resultado". No cadastro do trabalhador o exame entra sem resultado
 * (exameParaOCadastro), como no fluxo de emissão de ASO.
 */

import React, { useMemo, useState } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import type {
  Employee,
  EmployeeASOHistory,
  EmployeeExamRecord,
  ResultadoDeExame,
} from '@/types';
import { SeletorTabela27 } from './SeletorTabela27';
import { codigoExisteNaTabela27, consultarProcedimento } from '@/lib/tabela27';
import {
  montarResultadosDoAso,
  resultadosDoAso,
  RESULTADO_RESTRITO,
  RESULTADOS_DE_EXAME,
  ROTULO_DO_RESULTADO,
} from '@/lib/resultadosDeExame';
import { sugerirTipoDeProcedimento } from '@/lib/esocialDados';
import { dataDeHoje, novoId } from '@/lib/datas';
import { Search, Plus, Edit3, Trash2, Stethoscope, Info } from 'lucide-react';

type TipoAso = EmployeeASOHistory['aso_type'];
type TipoProcedimento = EmployeeExamRecord['procedure_type'];

const ROTULO_TIPO_ASO: Record<TipoAso, string> = {
  ADMISSIONAL: 'Admissional',
  PERIODICO: 'Periódico',
  RETORNO_TRABALHO: 'Retorno ao trabalho',
  MUDANCA_RISCO: 'Mudança de risco',
  DEMISSIONAL: 'Demissional',
};

const ROTULO_PROCEDIMENTO: Record<TipoProcedimento, string> = {
  CLINICO: 'Clínico',
  AUDIOMETRIA: 'Audiometria',
  ESPIROMETRIA: 'Espirometria',
  RX_TORAX_OIT: 'RX tórax (OIT)',
  HEMOGRAMA: 'Hemograma',
  GLICEMIA: 'Glicemia',
  ACUIDADE_VISUAL: 'Acuidade visual',
  OUTRO: 'Outro',
};

interface LinhaExame {
  employee: Employee;
  aso: EmployeeASOHistory;
  exame: EmployeeExamRecord;
}

interface Formulario {
  employeeId: string;
  /** id do ASO existente, ou 'NOVO' para registrar um ASO novo junto. */
  asoId: string;
  // Campos do ASO novo (ignorados quando asoId é um ASO existente).
  asoType: TipoAso;
  asoDate: string;
  validUntil: string;
  physicianName: string;
  physicianCrm: string;
  physicianUf: string;
  asoResult: '' | 'APTO' | 'INAPTO';
  // Campos do exame.
  examCode: string;
  examName: string;
  examDate: string;
  procedureType: TipoProcedimento;
  result: ResultadoDeExame | '';
  observation: string;
}

const formularioVazio = (): Formulario => ({
  employeeId: '',
  asoId: 'NOVO',
  asoType: 'PERIODICO',
  asoDate: dataDeHoje(),
  validUntil: '',
  physicianName: '',
  physicianCrm: '',
  physicianUf: '',
  asoResult: '',
  examCode: '',
  examName: '',
  examDate: dataDeHoje(),
  procedureType: 'OUTRO',
  result: '',
  observation: '',
});

const classeInput =
  'w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-sm text-tinta placeholder-tinta-3 focus:outline-none focus:border-teal-500';
const classeRotulo = 'block text-xs font-semibold text-tinta-2 mb-1';

export const ExamesAplicadosView: React.FC = () => {
  const {
    organization,
    clients,
    employees,
    updateEmployee,
    addEmployeeAso,
    examResults,
    acessoAResultadosDeExame,
    salvarResultadosDoAso,
    currentProfile,
  } = usePrevSafe();

  const [busca, setBusca] = useState('');
  const [clienteFiltro, setClienteFiltro] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState<'' | TipoAso>('');
  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<LinhaExame | null>(null);
  const [form, setForm] = useState<Formulario>(formularioVazio);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const nomeDoCliente = (clientId: string) => {
    const cliente = clients.find((c) => c.id === clientId);
    return cliente ? cliente.trade_name || cliente.legal_name : 'Cliente não identificado';
  };

  const linhas = useMemo<LinhaExame[]>(() => {
    const todas: LinhaExame[] = [];
    employees.forEach((employee) => {
      (employee.aso_history || []).forEach((aso) => {
        (aso.exams || []).forEach((exame) => todas.push({ employee, aso, exame }));
      });
    });
    return todas.sort((a, b) => (b.exame.exam_date || '').localeCompare(a.exame.exam_date || ''));
  }, [employees]);

  /** ASOs registrados sem nenhum exame lançado: pendência visível, não silêncio. */
  const asosSemExames = useMemo(
    () =>
      employees.reduce(
        (total, e) => total + (e.aso_history || []).filter((a) => !(a.exams || []).length).length,
        0
      ),
    [employees]
  );

  const linhasFiltradas = linhas.filter(({ employee, aso, exame }) => {
    if (clienteFiltro && employee.client_id !== clienteFiltro) return false;
    if (tipoFiltro && aso.aso_type !== tipoFiltro) return false;
    const termo = busca.trim().toLowerCase();
    if (!termo) return true;
    return [employee.name, exame.exam_name, exame.exam_code_table_27, nomeDoCliente(employee.client_id)]
      .join(' ')
      .toLowerCase()
      .includes(termo);
  });

  const resultadoDaLinha = ({ employee, aso, exame }: LinhaExame) => {
    if (!acessoAResultadosDeExame) return null;
    const registro = resultadosDoAso(examResults, employee.id, aso.id);
    return registro?.results.find((r) => r.exam_id === exame.id) || null;
  };

  const trabalhadorDoForm = employees.find((e) => e.id === form.employeeId);
  const asosDoTrabalhador = trabalhadorDoForm?.aso_history || [];

  const abrirNovo = () => {
    setEditando(null);
    setForm(formularioVazio());
    setErro(null);
    setModalAberto(true);
  };

  const abrirEdicao = (linha: LinhaExame) => {
    const resultado = resultadoDaLinha(linha);
    setEditando(linha);
    setForm({
      ...formularioVazio(),
      employeeId: linha.employee.id,
      asoId: linha.aso.id,
      examCode: linha.exame.exam_code_table_27,
      examName: linha.exame.exam_name,
      examDate: linha.exame.exam_date,
      procedureType: linha.exame.procedure_type,
      result: resultado?.result || '',
      observation: resultado?.observation || '',
    });
    setErro(null);
    setModalAberto(true);
  };

  /**
   * Grava os resultados clínicos do ASO depois de mexer nos exames dele,
   * preservando o resultado dos demais exames e a conclusão já registrada.
   * Devolve o motivo quando não conseguiu — quem chama avisa, sem fingir que
   * gravou.
   */
  const gravarResultados = (
    employee: Employee,
    aso: EmployeeASOHistory,
    examesAtualizados: EmployeeExamRecord[],
    exameMexido: { id: string; result: ResultadoDeExame | ''; observation: string } | null,
    asoRecemCriado?: EmployeeASOHistory
  ): string | null => {
    const anterior = resultadosDoAso(examResults, employee.id, aso.id);
    const resultadoAnterior = new Map(
      (anterior?.results || []).map((r) => [r.exam_id, r])
    );
    const exames = examesAtualizados.map((exame) => {
      if (exameMexido && exame.id === exameMexido.id) {
        return {
          exam_id: exame.id,
          exam_code_table_27: exame.exam_code_table_27,
          result: exameMexido.result,
          observation: exameMexido.observation,
        };
      }
      const guardado = resultadoAnterior.get(exame.id);
      return {
        exam_id: exame.id,
        exam_code_table_27: exame.exam_code_table_27,
        result: guardado?.result || ('' as const),
        observation: guardado?.observation || '',
      };
    });
    // Sem resultado nenhum e sem registro anterior, não há o que gravar:
    // criar um registro vazio afirmaria uma avaliação que não houve.
    if (!anterior && !exames.some((e) => e.result)) return null;
    const registro = montarResultadosDoAso({
      organizationId: organization.id,
      clientId: employee.client_id,
      employeeId: employee.id,
      asoId: aso.id,
      conclusao: anterior?.aso_result || aso.result,
      restricao: anterior?.restrictions_notes,
      exames,
      autor: currentProfile.full_name,
      anterior,
    });
    const resposta = salvarResultadosDoAso(registro, asoRecemCriado);
    return resposta.ok ? null : resposta.motivo || 'Não foi possível gravar o resultado.';
  };

  const salvar = () => {
    setErro(null);
    const employee = trabalhadorDoForm;
    if (!employee) return setErro('Escolha o trabalhador.');
    if (!codigoExisteNaTabela27(form.examCode)) {
      return setErro('Escolha o exame na Tabela 27 do eSocial.');
    }
    if (!form.examDate) return setErro('Informe a data em que o exame foi realizado.');

    const exame: EmployeeExamRecord = {
      id: editando ? editando.exame.id : novoId('exame'),
      exam_code_table_27: form.examCode,
      exam_name: form.examName || consultarProcedimento(form.examCode)?.nome || '',
      exam_date: form.examDate,
      procedure_type: form.procedureType,
      ...(editando?.exame.protocol_id ? { protocol_id: editando.exame.protocol_id } : {}),
    };
    const mexido = { id: exame.id, result: form.result, observation: form.observation };

    if (!editando && form.asoId === 'NOVO') {
      if (!form.asoDate || !form.validUntil) {
        return setErro('Informe a data do ASO e a validade definida pelo médico.');
      }
      if (!form.physicianName.trim() || !form.physicianCrm.trim() || !form.physicianUf.trim()) {
        return setErro('Informe o médico examinador, o CRM e a UF.');
      }
      // Nascer APTO declararia aptidão que nenhum médico atestou.
      if (!form.asoResult) return setErro('Informe a conclusão do médico: apto ou inapto.');
      const novoAso = addEmployeeAso(employee.id, {
        aso_type: form.asoType,
        exam_date: form.asoDate,
        valid_until: form.validUntil,
        result: form.asoResult,
        physician_name: form.physicianName.trim(),
        physician_crm: form.physicianCrm.trim(),
        physician_uf: form.physicianUf.trim().toUpperCase(),
        exams: [exame],
      });
      const motivo = gravarResultados(employee, novoAso, [exame], mexido, novoAso);
      setAviso(
        motivo
          ? `Exame cadastrado, mas o resultado não foi gravado: ${motivo}`
          : `Exame de ${employee.name} cadastrado no ASO ${ROTULO_TIPO_ASO[form.asoType].toLowerCase()} de ${form.asoDate}.`
      );
      setModalAberto(false);
      return;
    }

    const aso = asosDoTrabalhador.find((a) => a.id === form.asoId);
    if (!aso) return setErro('Escolha o ASO ao qual este exame pertence.');
    const examesAtualizados = editando
      ? (aso.exams || []).map((e) => (e.id === exame.id ? exame : e))
      : [...(aso.exams || []), exame];
    updateEmployee(employee.id, {
      aso_history: (employee.aso_history || []).map((a) =>
        a.id === aso.id ? { ...a, exams: examesAtualizados } : a
      ),
    });
    const motivo = gravarResultados(employee, aso, examesAtualizados, mexido);
    setAviso(
      motivo
        ? `Exame salvo, mas o resultado não foi gravado: ${motivo}`
        : editando
          ? `Exame de ${employee.name} atualizado.`
          : `Exame de ${employee.name} cadastrado.`
    );
    setModalAberto(false);
  };

  const excluir = (linha: LinhaExame) => {
    const { employee, aso, exame } = linha;
    if (
      !window.confirm(
        `Excluir o exame "${exame.exam_name}" de ${employee.name} (ASO ${ROTULO_TIPO_ASO[aso.aso_type].toLowerCase()} de ${aso.exam_date})? O ASO continua registrado, sem este exame.`
      )
    ) {
      return;
    }
    const examesAtualizados = (aso.exams || []).filter((e) => e.id !== exame.id);
    updateEmployee(employee.id, {
      aso_history: (employee.aso_history || []).map((a) =>
        a.id === aso.id ? { ...a, exams: examesAtualizados } : a
      ),
    });
    const motivo = gravarResultados(employee, aso, examesAtualizados, null);
    setAviso(
      motivo
        ? `Exame excluído, mas o resultado guardado não foi atualizado: ${motivo}`
        : `Exame de ${employee.name} excluído.`
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-superficie p-4 rounded-xl border border-borda">
        <div>
          <h2 className="text-base font-bold text-tinta flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-teal-700" />
            Exames aplicados ({linhasFiltradas.length})
          </h2>
          <p className="text-xs text-tinta-2 mt-1">
            Exames de fato realizados, lançados nos ASOs dos trabalhadores. A matriz de
            protocolos do PCMSO (o planejamento) fica na Engenharia SST, aba Aplicação de
            Exames (220).
          </p>
        </div>
        <button
          type="button"
          onClick={abrirNovo}
          className="bg-marca-escura text-white px-3.5 py-2 text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm hover:opacity-90 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Novo exame aplicado
        </button>
      </div>

      {aviso && (
        <div className="p-3 bg-teal-500/10 border border-teal-500/30 rounded-xl text-xs text-teal-800">
          {aviso}
        </div>
      )}

      {asosSemExames > 0 && (
        <div className="bg-superficie border border-borda rounded-xl p-4 flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-xs text-tinta-2">
            <strong className="text-tinta">
              {asosSemExames} ASO(s) sem nenhum exame lançado.
            </strong>{' '}
            Eles não aparecem nesta lista. Use “Novo exame aplicado”, escolha o trabalhador
            e o ASO dele para lançar os exames realizados.
          </p>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 bg-superficie p-4 rounded-xl border border-borda">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-tinta-2 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por trabalhador, exame ou código Tabela 27..."
            className="w-full bg-fundo border border-borda rounded-lg pl-9 pr-3 py-2 text-sm text-tinta placeholder-tinta-3 focus:outline-none focus:border-teal-500"
          />
        </div>
        <select
          value={clienteFiltro}
          onChange={(e) => setClienteFiltro(e.target.value)}
          className="bg-fundo border border-borda rounded-lg px-3 py-2 text-sm text-tinta focus:outline-none focus:border-teal-500"
        >
          <option value="">Todos os clientes</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.trade_name || c.legal_name}
            </option>
          ))}
        </select>
        <select
          value={tipoFiltro}
          onChange={(e) => setTipoFiltro(e.target.value as '' | TipoAso)}
          className="bg-fundo border border-borda rounded-lg px-3 py-2 text-sm text-tinta focus:outline-none focus:border-teal-500"
        >
          <option value="">Todos os tipos de ASO</option>
          {(Object.keys(ROTULO_TIPO_ASO) as TipoAso[]).map((tipo) => (
            <option key={tipo} value={tipo}>
              {ROTULO_TIPO_ASO[tipo]}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-superficie border border-borda rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-tinta-2 border-b border-borda">
              <th className="px-4 py-3 font-semibold">Data do exame</th>
              <th className="px-4 py-3 font-semibold">Trabalhador</th>
              <th className="px-4 py-3 font-semibold">Exame</th>
              <th className="px-4 py-3 font-semibold">ASO</th>
              <th className="px-4 py-3 font-semibold">Resultado</th>
              <th className="px-4 py-3 font-semibold text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {linhasFiltradas.map((linha) => {
              const resultado = resultadoDaLinha(linha);
              const oficial = consultarProcedimento(linha.exame.exam_code_table_27);
              return (
                <tr
                  key={`${linha.employee.id}-${linha.aso.id}-${linha.exame.id}`}
                  className="border-b border-borda last:border-0"
                >
                  <td className="px-4 py-3 font-mono text-xs">{linha.exame.exam_date || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-tinta">{linha.employee.name}</div>
                    <div className="text-xs text-tinta-2">
                      {nomeDoCliente(linha.employee.client_id)} · {linha.employee.job_title}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-tinta">{linha.exame.exam_name}</div>
                    <div className="text-xs text-tinta-2">
                      Cód. Tab 27: {linha.exame.exam_code_table_27}
                      {!oficial && (
                        <span className="text-rose-700 font-semibold"> · código inválido</span>
                      )}{' '}
                      · {ROTULO_PROCEDIMENTO[linha.exame.procedure_type] || 'Outro'}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-tinta-2">
                    {ROTULO_TIPO_ASO[linha.aso.aso_type]} · {linha.aso.exam_date}
                    <div>{linha.aso.result === 'APTO' ? 'Apto' : 'Inapto'}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {!acessoAResultadosDeExame ? (
                      <span className="text-tinta-3">{RESULTADO_RESTRITO}</span>
                    ) : resultado ? (
                      <span className="text-tinta">
                        {ROTULO_DO_RESULTADO[resultado.result]}
                        {resultado.observation && (
                          <span className="block text-tinta-2">{resultado.observation}</span>
                        )}
                      </span>
                    ) : (
                      <span className="text-amber-800">Resultado não lançado</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => abrirEdicao(linha)}
                        className="p-1.5 text-tinta-2 hover:text-teal-700 hover:bg-superficie-2 rounded transition-colors"
                        title="Alterar exame"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => excluir(linha)}
                        className="p-1.5 text-tinta-2 hover:text-rose-700 hover:bg-superficie-2 rounded transition-colors"
                        title="Excluir exame"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {linhasFiltradas.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-tinta-2">
                  Nenhum exame aplicado encontrado com estes filtros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalAberto && (
        <div className="fixed inset-0 bg-fundo backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-superficie border border-borda rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-sm max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-tinta flex items-center gap-2 border-b border-borda pb-3">
              <Stethoscope className="w-5 h-5 text-teal-700" />
              {editando ? 'Alterar exame aplicado' : 'Novo exame aplicado'}
            </h3>

            {erro && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-xs text-rose-800">
                {erro}
              </div>
            )}

            <div>
              <label className={classeRotulo}>Trabalhador</label>
              <select
                value={form.employeeId}
                disabled={!!editando}
                onChange={(e) =>
                  setForm({ ...form, employeeId: e.target.value, asoId: 'NOVO' })
                }
                className={classeInput}
              >
                <option value="">Escolha o trabalhador...</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} — {nomeDoCliente(e.client_id)}
                  </option>
                ))}
              </select>
            </div>

            {!editando && (
              <div>
                <label className={classeRotulo}>ASO ao qual o exame pertence</label>
                <select
                  value={form.asoId}
                  onChange={(e) => setForm({ ...form, asoId: e.target.value })}
                  className={classeInput}
                >
                  <option value="NOVO">Registrar um ASO novo junto com o exame</option>
                  {asosDoTrabalhador.map((aso) => (
                    <option key={aso.id} value={aso.id}>
                      {ROTULO_TIPO_ASO[aso.aso_type]} de {aso.exam_date} (
                      {(aso.exams || []).length} exame(s) lançado(s))
                    </option>
                  ))}
                </select>
              </div>
            )}

            {!editando && form.asoId === 'NOVO' && (
              <div className="space-y-3 border border-borda rounded-xl p-3">
                <p className="text-xs font-semibold text-tinta">Dados do ASO novo</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={classeRotulo}>Tipo</label>
                    <select
                      value={form.asoType}
                      onChange={(e) => setForm({ ...form, asoType: e.target.value as TipoAso })}
                      className={classeInput}
                    >
                      {(Object.keys(ROTULO_TIPO_ASO) as TipoAso[]).map((tipo) => (
                        <option key={tipo} value={tipo}>
                          {ROTULO_TIPO_ASO[tipo]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={classeRotulo}>Conclusão do médico</label>
                    <select
                      value={form.asoResult}
                      onChange={(e) =>
                        setForm({ ...form, asoResult: e.target.value as Formulario['asoResult'] })
                      }
                      className={classeInput}
                    >
                      <option value="">Ainda não lançada</option>
                      <option value="APTO">Apto</option>
                      <option value="INAPTO">Inapto</option>
                    </select>
                  </div>
                  <div>
                    <label className={classeRotulo}>Data do ASO</label>
                    <input
                      type="date"
                      value={form.asoDate}
                      onChange={(e) => setForm({ ...form, asoDate: e.target.value })}
                      className={classeInput}
                    />
                  </div>
                  <div>
                    <label className={classeRotulo}>Validade</label>
                    <input
                      type="date"
                      value={form.validUntil}
                      onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                      className={classeInput}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className={classeRotulo}>Médico examinador</label>
                    <input
                      type="text"
                      value={form.physicianName}
                      onChange={(e) => setForm({ ...form, physicianName: e.target.value })}
                      className={classeInput}
                    />
                  </div>
                  <div>
                    <label className={classeRotulo}>CRM</label>
                    <input
                      type="text"
                      value={form.physicianCrm}
                      onChange={(e) => setForm({ ...form, physicianCrm: e.target.value })}
                      className={classeInput}
                    />
                  </div>
                  <div>
                    <label className={classeRotulo}>UF do CRM</label>
                    <input
                      type="text"
                      maxLength={2}
                      value={form.physicianUf}
                      onChange={(e) => setForm({ ...form, physicianUf: e.target.value })}
                      className={classeInput}
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className={classeRotulo}>Exame (Tabela 27 do eSocial)</label>
              <SeletorTabela27
                codigo={form.examCode}
                onSelecionar={(procedimento) =>
                  setForm({
                    ...form,
                    examCode: procedimento.codigo,
                    examName: procedimento.nome,
                    procedureType: sugerirTipoDeProcedimento(procedimento.nome),
                  })
                }
                onLimpar={() => setForm({ ...form, examCode: '', examName: '' })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={classeRotulo}>Data do exame</label>
                <input
                  type="date"
                  value={form.examDate}
                  onChange={(e) => setForm({ ...form, examDate: e.target.value })}
                  className={classeInput}
                />
              </div>
              <div>
                <label className={classeRotulo}>Tipo de procedimento</label>
                <select
                  value={form.procedureType}
                  onChange={(e) =>
                    setForm({ ...form, procedureType: e.target.value as TipoProcedimento })
                  }
                  className={classeInput}
                >
                  {(Object.keys(ROTULO_PROCEDIMENTO) as TipoProcedimento[]).map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {ROTULO_PROCEDIMENTO[tipo]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={classeRotulo}>Resultado</label>
                <select
                  value={form.result}
                  disabled={!acessoAResultadosDeExame}
                  onChange={(e) =>
                    setForm({ ...form, result: e.target.value as ResultadoDeExame | '' })
                  }
                  className={classeInput}
                >
                  <option value="">
                    {acessoAResultadosDeExame ? 'Ainda não lançado' : RESULTADO_RESTRITO}
                  </option>
                  {RESULTADOS_DE_EXAME.map((resultado) => (
                    <option key={resultado} value={resultado}>
                      {ROTULO_DO_RESULTADO[resultado]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={classeRotulo}>Observação do médico</label>
                <input
                  type="text"
                  value={form.observation}
                  disabled={!acessoAResultadosDeExame}
                  onChange={(e) => setForm({ ...form, observation: e.target.value })}
                  className={classeInput}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-borda">
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="px-4 py-2 text-sm font-semibold text-tinta-2 hover:text-tinta rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={salvar}
                className="bg-marca-escura text-white px-4 py-2 text-sm font-bold rounded-lg hover:opacity-90"
              >
                {editando ? 'Salvar alteração' : 'Cadastrar exame'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
