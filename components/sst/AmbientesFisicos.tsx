'use client';

import React, { useState } from 'react';
import { ArchiveRestore, Ban, Info, Plus, RotateCcw, Warehouse } from 'lucide-react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { Botao, CabecalhoDePagina } from '@/components/ui/CabecalhoDePagina';
import { ListaB, acaoEditar, acaoExcluir } from './ListaB';
import {
  AmbienteResolvido,
  EscopoDeAmbiente,
  gerarCodigo,
  listarAmbientes,
  nomeRepetido,
  podeExcluir,
  podeRestaurar,
  setoresComAmbiente,
} from '@/lib/ambientesFisicos';

interface CadastroProps {
  clientId: string;
  /** Avisa quem abriu o cadastro que um tipo acabou de ser criado. */
  aoCriar?: (code: string, escopo: EscopoDeAmbiente) => void;
}

/** Lista e formulario. Usado na tela 095 e dentro do cadastro de setor. */
export const CadastroDeAmbientes: React.FC<CadastroProps> = ({ clientId, aoCriar }) => {
  const {
    clients = [],
    currentRole,
    hierarchySectors = [],
    physicalEnvironmentTypes = [],
    savePhysicalEnvironmentType,
    deletePhysicalEnvironmentType,
  } = usePrevSafe();

  const cliente = clients.find((c) => c.id === clientId);
  const nomeDoCliente = cliente?.trade_name || cliente?.legal_name || 'Empresa em uso';
  const podeEditar = currentRole === 'ADMIN';

  const [verPadrao, setVerPadrao] = useState(false);
  const escopo: EscopoDeAmbiente = verPadrao || !clientId ? null : clientId;

  const [formAberto, setFormAberto] = useState(false);
  const [editando, setEditando] = useState<AmbienteResolvido | null>(null);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [erro, setErro] = useState('');

  const tipos = listarAmbientes(physicalEnvironmentTypes, escopo);

  const fecharForm = () => {
    setFormAberto(false);
    setEditando(null);
    setErro('');
  };

  // Trocar de empresa na barra superior com o formulario aberto gravaria o
  // tipo de uma empresa na outra: o formulario fecha junto.
  const [clienteAnterior, setClienteAnterior] = useState(clientId);
  if (clienteAnterior !== clientId) {
    setClienteAnterior(clientId);
    fecharForm();
  }

  const abrirForm = (tipo?: AmbienteResolvido) => {
    setEditando(tipo || null);
    setNome(tipo?.name || '');
    setDescricao(tipo?.description || '');
    setErro('');
    setFormAberto(true);
  };

  const trocarEscopo = (padrao: boolean) => {
    setVerPadrao(padrao);
    fecharForm();
  };

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    const limpo = nome.trim().replace(/\s+/g, ' ');
    if (!limpo) {
      setErro('Informe o nome do tipo.');
      return;
    }
    if (nomeRepetido(tipos, limpo, editando?.code)) {
      setErro('Já existe um tipo com esse nome nesta lista.');
      return;
    }
    const code = editando?.code || gerarCodigo(physicalEnvironmentTypes, limpo);
    savePhysicalEnvironmentType({
      client_id: escopo,
      code,
      name: limpo,
      description: descricao.trim(),
      status: editando && !editando.ativo ? 'INACTIVE' : 'ACTIVE',
    });
    if (!editando) aoCriar?.(code, escopo);
    fecharForm();
  };

  const alternar = (t: AmbienteResolvido) => {
    if (t.ativo && tipos.filter((x) => x.ativo).length === 1) {
      alert('Mantenha ao menos um tipo ativo: o cadastro de setor precisa de uma opção.');
      return;
    }
    savePhysicalEnvironmentType({
      client_id: escopo,
      code: t.code,
      name: t.name,
      description: t.description,
      status: t.ativo ? 'INACTIVE' : 'ACTIVE',
    });
  };

  const remover = (t: AmbienteResolvido, pergunta: string) => {
    if (t.registro && confirm(pergunta)) {
      deletePhysicalEnvironmentType(t.registro.id);
      fecharForm();
    }
  };

  const etiquetaDe = (t: AmbienteResolvido) => {
    if (!t.ativo) return { texto: 'Inativo', tom: 'atencao' as const };
    if (escopo !== null && t.origem === 'CLIENTE') return { texto: 'Próprio da empresa', tom: 'ok' as const };
    if (podeRestaurar(t, escopo)) return { texto: 'Alterado aqui', tom: 'ok' as const };
    if (escopo !== null) return { texto: 'Padrão', tom: 'neutro' as const };
    return t.origem === 'SISTEMA' ? { texto: 'Do sistema', tom: 'neutro' as const } : null;
  };

  const aba = (ativa: boolean) =>
    `px-4 py-2.5 rounded-lg text-[13px] font-semibold transition-colors ${
      ativa ? 'bg-marca-escura text-white' : 'text-tinta-2 hover:bg-superficie-2 hover:text-tinta'
    }`;

  return (
    <div className="space-y-4" id="cadastro-ambientes-fisicos">
      <div className="bg-superficie border border-borda rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Qual cadastro">
          {clientId && (
            <button type="button" aria-pressed={escopo !== null} onClick={() => trocarEscopo(false)} className={aba(escopo !== null)}>
              {nomeDoCliente}
            </button>
          )}
          <button type="button" aria-pressed={escopo === null} onClick={() => trocarEscopo(true)} className={aba(escopo === null)}>
            Cadastro padrão
          </button>
        </div>
        {podeEditar && (
          <Botao variante="primario" icone={Plus} onClick={() => abrirForm()} id="novo-ambiente-btn">
            Novo tipo
          </Botao>
        )}
      </div>

      <p className="flex items-start gap-2 text-[13px] text-tinta-2">
        <Info className="w-4 h-4 mt-0.5 shrink-0 text-teal-700" />
        <span>
          {escopo === null
            ? 'Cadastro da empresa principal. O que for criado ou alterado aqui vale para todas as empresas clientes, menos onde a empresa tiver a própria versão.'
            : `Cadastro de ${nomeDoCliente}. Os tipos do padrão já vêm na lista; o que for criado, alterado ou inativado aqui vale só para esta empresa.`}
          {!podeEditar && ' Somente o administrador cadastra e edita.'}
        </span>
      </p>

      {formAberto && podeEditar && (
        <form onSubmit={salvar} className="bg-superficie border-2 border-marca-borda rounded-2xl p-5 space-y-4">
          <h3 className="text-[15px] font-bold text-tinta">
            {editando ? 'Editar tipo' : 'Novo tipo'}{' '}
            <span className="font-normal text-tinta-2">
              · {escopo === null ? 'cadastro padrão' : nomeDoCliente}
            </span>
          </h3>
          <div>
            <label htmlFor="ambiente-nome" className="block text-xs text-tinta-2 font-semibold mb-1">Nome</label>
            <input
              id="ambiente-nome"
              autoFocus
              maxLength={80}
              value={nome}
              onChange={(e) => { setNome(e.target.value); setErro(''); }}
              placeholder="Ex: Câmara fria"
              aria-invalid={Boolean(erro)}
              aria-describedby={erro ? 'ambiente-erro' : undefined}
              className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-sm text-tinta focus:outline-none focus:border-teal-500"
            />
            {erro && <p id="ambiente-erro" role="alert" className="text-xs text-rose-700 mt-1">{erro}</p>}
          </div>
          <div>
            <label htmlFor="ambiente-descricao" className="block text-xs text-tinta-2 font-semibold mb-1">
              Descrição (opcional)
            </label>
            <textarea
              id="ambiente-descricao"
              rows={2}
              maxLength={300}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Quando usar este tipo"
              className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-sm text-tinta focus:outline-none focus:border-teal-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Botao onClick={fecharForm}>Cancelar</Botao>
            <Botao type="submit" variante="primario">Salvar tipo</Botao>
          </div>
        </form>
      )}

      <ListaB
        registros={tipos}
        idDaLista="lista-ambientes-fisicos"
        chave={(t) => t.code}
        titulo={(t) => t.name}
        subtitulo={(t) => t.description || null}
        etiqueta={etiquetaDe}
        campos={[
          {
            rotulo: 'Setores que usam',
            valor: (t) => String(setoresComAmbiente(hierarchySectors, escopo, t.code)),
          },
        ]}
        acoes={podeEditar ? [
          acaoEditar<AmbienteResolvido>(abrirForm),
          { rotulo: 'Inativar', icone: Ban, aoClicar: alternar, visivel: (t) => t.ativo },
          { rotulo: 'Reativar', icone: ArchiveRestore, aoClicar: alternar, visivel: (t) => !t.ativo },
          {
            rotulo: escopo === null ? 'Voltar ao original' : 'Voltar ao padrão',
            icone: RotateCcw,
            aoClicar: (t) => remover(t, `Desfazer as alterações feitas em "${t.name}"?`),
            visivel: (t) => podeRestaurar(t, escopo),
          },
          {
            ...acaoExcluir<AmbienteResolvido>((t) => remover(t, `Excluir o tipo "${t.name}"?`)),
            visivel: (t) => podeExcluir(t, escopo, physicalEnvironmentTypes, hierarchySectors),
          },
        ] : []}
      />
    </div>
  );
};

/** Tela 095, no grupo Engenharia SST do menu. */
export const AmbientesFisicosView: React.FC = () => {
  const { activeClientId, clients = [] } = usePrevSafe();
  return (
    <div className="space-y-5">
      <CabecalhoDePagina
        eyebrow="Engenharia e higiene ocupacional"
        titulo="Tipos de ambiente físico"
        subtitulo="Opções do campo Tipo de Ambiente Físico no cadastro de setor. Saem na seção 6.2 do PGR."
      />
      <CadastroDeAmbientes clientId={activeClientId || clients[0]?.id || ''} />
    </div>
  );
};

/** O mesmo cadastro sobre o formulario de setor, sem perder o que foi digitado. */
export const AmbientesFisicosModal: React.FC<CadastroProps & { aoFechar: () => void }> = ({ aoFechar, ...cadastro }) => (
  <div
    className="fixed inset-0 bg-fundo z-[60] flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="titulo-ambientes-modal"
  >
    <div className="bg-superficie border border-borda rounded-2xl max-w-[48rem] w-full max-h-[90vh] flex flex-col shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-borda px-6 py-4">
        <h3 id="titulo-ambientes-modal" className="text-base font-bold text-tinta flex items-center gap-2">
          <Warehouse className="w-5 h-5 text-teal-700" />
          Tipos de ambiente físico
        </h3>
        <Botao onClick={aoFechar}>Voltar ao setor</Botao>
      </div>
      <div className="overflow-y-auto p-6">
        <CadastroDeAmbientes {...cadastro} />
      </div>
    </div>
  </div>
);
