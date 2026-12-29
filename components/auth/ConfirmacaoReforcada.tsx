'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, KeyRound, Lock, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { contaTemTotpVerificado, verificarStepUp } from '@/lib/segurancaConta';

/**
 * Confirmacao reforcada (step-up) para acao destrutiva: digitar o texto de
 * confirmacao E provar de novo quem e - codigo do autenticador quando a
 * conta tem 2FA ativo, senha quando nao tem. So chama `onConfirmar` depois
 * das duas provas. A verificacao e do Supabase Auth; a imposicao no
 * servidor (RLS/rotas exigirem AAL2) e da Fase B - aqui a trava e da tela.
 */
export interface ConfirmacaoReforcadaProps {
  titulo: string;
  descricao: React.ReactNode;
  /** Texto exato que a pessoa precisa digitar (ex.: nome da organizacao). */
  textoParaDigitar: string;
  rotuloDoBotao: string;
  onCancelar: () => void;
  onConfirmar: () => void | Promise<void>;
}

export const ConfirmacaoReforcada: React.FC<ConfirmacaoReforcadaProps> = ({
  titulo,
  descricao,
  textoParaDigitar,
  rotuloDoBotao,
  onCancelar,
  onConfirmar,
}) => {
  const [digitado, setDigitado] = useState('');
  const [credencial, setCredencial] = useState('');
  const [usaCodigo, setUsaCodigo] = useState<boolean | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [verificando, setVerificando] = useState(false);

  useEffect(() => {
    let ativo = true;
    contaTemTotpVerificado().then((tem) => {
      if (ativo) setUsaCodigo(tem);
    });
    return () => {
      ativo = false;
    };
  }, []);

  const textoConfere = digitado.trim().toLowerCase() === textoParaDigitar.trim().toLowerCase();

  const confirmar = async () => {
    setErro(null);
    if (!textoConfere) {
      setErro(`Digite exatamente: ${textoParaDigitar}`);
      return;
    }
    setVerificando(true);
    const resultado = await verificarStepUp(credencial);
    if (!resultado.success) {
      setVerificando(false);
      setErro(resultado.message || 'Não foi possível confirmar sua identidade. A ação foi cancelada.');
      return;
    }
    try {
      await onConfirmar();
    } finally {
      setVerificando(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-tinta/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !verificando) onCancelar();
      }}
    >
      <div className="bg-superficie border border-borda rounded-3xl w-full max-w-md shadow-sm p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-700 flex-shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-tinta">{titulo}</h3>
            <div className="text-xs text-tinta-2 mt-1 leading-relaxed">{descricao}</div>
          </div>
          <button
            type="button"
            onClick={onCancelar}
            disabled={verificando}
            aria-label="Cancelar"
            className="-m-1.5 inline-flex h-9 w-9 items-center justify-center rounded-lg text-tinta-3 hover:bg-superficie-3 hover:text-tinta transition disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label htmlFor="confirmacao-texto" className="block text-[12px] font-semibold text-tinta mb-1.5">
            Para confirmar, digite: <span className="font-mono font-bold">{textoParaDigitar}</span>
          </label>
          <input
            id="confirmacao-texto"
            type="text"
            value={digitado}
            onChange={(e) => setDigitado(e.target.value)}
            autoComplete="off"
            className="w-full h-[42px] rounded-xl border border-borda bg-superficie px-3.5 text-[14px] text-tinta focus:outline-none focus:border-marca-escura focus:ring-[3px] focus:ring-marca-suave"
          />
        </div>

        <div>
          <label htmlFor="confirmacao-credencial" className="block text-[12px] font-semibold text-tinta mb-1.5">
            {usaCodigo === null
              ? 'Confirmando como provar sua identidade…'
              : usaCodigo
                ? 'Código do aplicativo autenticador (6 dígitos)'
                : 'Sua senha, de novo'}
          </label>
          <div className="relative">
            {usaCodigo ? (
              <ShieldCheck aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-[16px] h-[16px] text-tinta-3" />
            ) : (
              <Lock aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-[16px] h-[16px] text-tinta-3" />
            )}
            <input
              id="confirmacao-credencial"
              type={usaCodigo ? 'text' : 'password'}
              inputMode={usaCodigo ? 'numeric' : undefined}
              autoComplete={usaCodigo ? 'one-time-code' : 'current-password'}
              value={credencial}
              onChange={(e) => setCredencial(usaCodigo ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value)}
              placeholder={usaCodigo ? '000000' : '••••••••••'}
              disabled={usaCodigo === null}
              className="w-full h-[42px] rounded-xl border border-borda bg-superficie pl-10 pr-3.5 text-[16px] sm:text-[14px] text-tinta placeholder:text-tinta-3 focus:outline-none focus:border-marca-escura focus:ring-[3px] focus:ring-marca-suave disabled:opacity-50"
            />
          </div>
          <p className="text-[11px] text-tinta-2 mt-1.5 flex items-center gap-1">
            <KeyRound className="w-3 h-3" aria-hidden="true" />
            {usaCodigo
              ? 'Sua conta tem 2FA ativo: a confirmação é pelo código, não pela senha.'
              : 'Sua conta ainda não tem 2FA ativo: a confirmação é pela senha. Ative o autenticador em Usuários > Segurança.'}
          </p>
        </div>

        {erro && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[12.5px] text-rose-700">
            {erro}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancelar}
            disabled={verificando}
            className="px-4 py-2.5 rounded-xl bg-superficie-2 hover:bg-superficie-3 text-tinta text-xs font-semibold transition disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={confirmar}
            disabled={verificando || usaCodigo === null || !textoConfere || !credencial}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm transition disabled:opacity-50 flex items-center gap-1.5"
          >
            {verificando && <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            {verificando ? 'Confirmando…' : rotuloDoBotao}
          </button>
        </div>
      </div>
    </div>
  );
};
