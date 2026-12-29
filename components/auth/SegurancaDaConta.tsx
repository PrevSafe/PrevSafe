'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, KeyRound, RefreshCw, ShieldCheck, Smartphone, Trash2 } from 'lucide-react';
import {
  FatorTotp,
  fatorVerificado,
  iniciarCadastroTotp,
  listarFatoresTotp,
  removerFatorTotp,
  verificarCodigoTotp,
} from '@/lib/segurancaConta';

/**
 * Seguranca da MINHA conta: 2FA TOTP real (Supabase Auth), opt-in.
 *
 * Substitui a flag decorativa `two_factor_enabled` do cadastro: o estado
 * exibido aqui vem de `auth.mfa.listFactors()`, nao de checkbox. Sem fator
 * verificado, o login continua so com senha - ativar e escolha da pessoa,
 * e ninguem fica trancado fora por nao ter ativado.
 */
export const SegurancaDaConta: React.FC = () => {
  const [fatores, setFatores] = useState<FatorTotp[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  // Cadastro em andamento
  const [cadastro, setCadastro] = useState<{ factorId: string; qrCode?: string; secret?: string } | null>(null);
  const [codigo, setCodigo] = useState('');
  // Remocao aguardando codigo
  const [removendoId, setRemovendoId] = useState<string | null>(null);
  const [codigoRemocao, setCodigoRemocao] = useState('');

  const recarregar = useCallback(async () => {
    const resultado = await listarFatoresTotp();
    if (resultado.success) {
      setFatores(resultado.fatores);
    } else {
      setFatores([]);
      setErro(resultado.message || 'Não foi possível consultar o 2FA desta conta.');
    }
  }, []);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  const verificado = fatores ? fatorVerificado(fatores) : undefined;

  const comecarCadastro = async () => {
    setErro(null);
    setAviso(null);
    setOcupado(true);
    const resultado = await iniciarCadastroTotp('Aplicativo autenticador');
    setOcupado(false);
    if (!resultado.success || !resultado.factorId) {
      setErro(resultado.message || 'Não foi possível iniciar o cadastro.');
      return;
    }
    setCodigo('');
    setCadastro({ factorId: resultado.factorId, qrCode: resultado.qrCode, secret: resultado.secret });
  };

  const confirmarCadastro = async () => {
    if (!cadastro) return;
    setErro(null);
    setOcupado(true);
    const resultado = await verificarCodigoTotp(cadastro.factorId, codigo);
    setOcupado(false);
    if (!resultado.success) {
      setErro(resultado.message || 'Código não aceito.');
      return;
    }
    setCadastro(null);
    setCodigo('');
    setAviso(
      '2FA ativado nesta conta. A partir do próximo login, o sistema pede o código do autenticador depois da senha.'
    );
    await recarregar();
  };

  const cancelarCadastro = async () => {
    if (cadastro) await removerFatorTotp(cadastro.factorId);
    setCadastro(null);
    setCodigo('');
    await recarregar();
  };

  const remover = async (fator: FatorTotp) => {
    setErro(null);
    setAviso(null);
    setOcupado(true);
    // Remover fator verificado exige sessao AAL2: prova o codigo antes.
    if (fator.status === 'verified') {
      const prova = await verificarCodigoTotp(fator.id, codigoRemocao);
      if (!prova.success) {
        setOcupado(false);
        setErro(prova.message || 'Código não aceito. O autenticador continua ativo.');
        return;
      }
    }
    const resultado = await removerFatorTotp(fator.id);
    setOcupado(false);
    if (!resultado.success) {
      setErro(resultado.message || 'Não foi possível remover o autenticador.');
      return;
    }
    setRemovendoId(null);
    setCodigoRemocao('');
    setAviso('Autenticador removido. Esta conta voltou a entrar só com senha.');
    await recarregar();
  };

  return (
    <div className="bg-superficie border border-borda rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-800 flex-shrink-0">
          <Smartphone className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-tinta">Minha conta: verificação em duas etapas (2FA)</h2>
          <p className="text-xs text-tinta-2 mt-1 leading-relaxed">
            Com o 2FA ativo, entrar exige a senha <strong>e</strong> um código de 6 dígitos do aplicativo
            autenticador (Google Authenticator, Microsoft Authenticator, 1Password etc.). Vale só para a
            sua conta: cada pessoa ativa o seu. Sem ativar, o login continua como hoje, só com senha.
          </p>
        </div>
      </div>

      {erro && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[12.5px] text-rose-700">
          {erro}
        </div>
      )}
      {aviso && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl border border-marca-borda bg-marca-suave px-3.5 py-3 text-[12.5px] text-marca-escura">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-px" />
          <span>{aviso}</span>
        </div>
      )}

      {fatores === null ? (
        <p className="text-xs text-tinta-2 flex items-center gap-2">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> Consultando o 2FA desta conta…
        </p>
      ) : cadastro ? (
        <div className="space-y-4">
          <ol className="text-xs text-tinta-2 space-y-1.5 list-decimal list-inside leading-relaxed">
            <li>Abra o aplicativo autenticador no celular e escolha adicionar conta por QR code.</li>
            <li>Escaneie o código abaixo (ou digite o segredo manualmente).</li>
            <li>Digite aqui o código de 6 dígitos que o aplicativo mostrar e confirme.</li>
          </ol>
          <div className="flex flex-wrap items-start gap-4">
            {cadastro.qrCode && (
              // QR gerado pelo Supabase Auth (SVG em data URI). Nao e imagem de
              // rede: next/image nao otimiza data URI e so atrapalharia.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cadastro.qrCode}
                alt="QR code para cadastrar o aplicativo autenticador"
                className="w-44 h-44 rounded-2xl border border-borda bg-white p-2"
              />
            )}
            <div className="space-y-2 min-w-[220px] flex-1">
              {cadastro.secret && (
                <div>
                  <div className="text-[11px] font-semibold text-tinta-2">Segredo para digitar manualmente</div>
                  <div className="font-mono text-[12px] text-tinta break-all select-all bg-fundo border border-borda rounded-xl px-3 py-2">
                    {cadastro.secret}
                  </div>
                </div>
              )}
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11.5px] text-amber-800 leading-relaxed">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-px" />
                <span>
                  Guarde este segredo (ou uma foto do QR) em lugar seguro, fora do celular. O Supabase não
                  gera códigos de recuperação: se perder o autenticador e o segredo, a saída é remover o
                  fator pelo painel do Supabase. Cadastrar um segundo autenticador também protege.
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label htmlFor="codigo-cadastro-2fa" className="block text-[12px] font-semibold text-tinta mb-1.5">
                Código do autenticador
              </label>
              <input
                id="codigo-cadastro-2fa"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-36 h-[42px] rounded-xl border border-borda bg-superficie px-3.5 text-[16px] tracking-[0.3em] text-tinta placeholder:text-tinta-3 focus:outline-none focus:border-marca-escura focus:ring-[3px] focus:ring-marca-suave"
              />
            </div>
            <button
              type="button"
              onClick={confirmarCadastro}
              disabled={ocupado || codigo.length !== 6}
              className="h-[42px] px-4 rounded-xl bg-marca-escura text-white text-xs font-bold hover:brightness-110 transition disabled:opacity-50 flex items-center gap-1.5"
            >
              {ocupado && <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
              Confirmar e ativar
            </button>
            <button
              type="button"
              onClick={cancelarCadastro}
              disabled={ocupado}
              className="h-[42px] px-4 rounded-xl bg-superficie-2 hover:bg-superficie-3 text-tinta text-xs font-semibold transition disabled:opacity-50"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {verificado ? (
              <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-marca-suave text-marca-escura border border-marca-borda flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> 2FA ativo nesta conta
              </span>
            ) : (
              <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" /> 2FA não ativado nesta conta
              </span>
            )}
            <button
              type="button"
              onClick={comecarCadastro}
              disabled={ocupado}
              className="h-9 px-4 rounded-xl bg-marca-escura text-white text-xs font-bold hover:brightness-110 transition disabled:opacity-50 flex items-center gap-1.5"
            >
              {ocupado && <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
              {verificado ? 'Cadastrar outro autenticador' : 'Ativar 2FA com aplicativo autenticador'}
            </button>
          </div>

          {fatores.length > 0 && (
            <ul className="divide-y divide-borda border border-borda rounded-2xl overflow-hidden">
              {fatores.map((fator) => (
                <li key={fator.id} className="px-4 py-3 flex flex-wrap items-center gap-3">
                  <Smartphone className="w-4 h-4 text-tinta-3" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-tinta">{fator.friendlyName || 'Aplicativo autenticador'}</div>
                    <div className="text-[11px] text-tinta-2">
                      {fator.status === 'verified' ? 'Verificado — pedido no login' : 'Cadastro não concluído — não é pedido no login'}
                    </div>
                  </div>
                  {removendoId === fator.id ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {fator.status === 'verified' && (
                        <input
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          value={codigoRemocao}
                          onChange={(e) => setCodigoRemocao(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="Código atual"
                          aria-label="Código atual do autenticador para confirmar a remoção"
                          className="w-32 h-9 rounded-xl border border-borda bg-superficie px-3 text-[14px] text-tinta placeholder:text-tinta-3 focus:outline-none focus:border-marca-escura"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => remover(fator)}
                        disabled={ocupado || (fator.status === 'verified' && codigoRemocao.length !== 6)}
                        className="h-9 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition disabled:opacity-50"
                      >
                        Remover de vez
                      </button>
                      <button
                        type="button"
                        onClick={() => setRemovendoId(null)}
                        disabled={ocupado}
                        className="h-9 px-3 rounded-xl bg-superficie-2 hover:bg-superficie-3 text-tinta text-xs font-semibold transition disabled:opacity-50"
                      >
                        Voltar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setRemovendoId(fator.id);
                        setCodigoRemocao('');
                      }}
                      className="h-9 px-3 rounded-xl text-rose-700 hover:bg-rose-50 text-xs font-semibold transition flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remover
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="text-[11px] text-tinta-2 leading-relaxed">
            O estado acima é lido do Supabase Auth, não do cadastro de usuários. A ativação depende do MFA
            estar habilitado no painel do Supabase (Authentication &gt; MFA); se não estiver, o cadastro
            avisa em vez de fingir que ativou.
          </p>
        </div>
      )}
    </div>
  );
};
