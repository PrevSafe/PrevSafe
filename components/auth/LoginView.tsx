'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { getSupabaseClient } from '@/lib/supabase';
import { INATIVIDADE_MINUTOS } from '@/lib/sessaoInativa';
import {
  ArrowLeft,
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Smartphone,
  FileText,
  RefreshCw,
  HelpCircle,
  Clock,
  X,
} from 'lucide-react';

interface LoginViewProps {
  onSuccess?: () => void;
  onNavigateHelp?: () => void;
}

/**
 * Tela de entrada.
 *
 * Revisada em 13/12/2026 (etapa 1 do plano de interface). O que mudou foi
 * apresentacao e acessibilidade; a autenticacao continua a mesma, pelo
 * Supabase Auth, e a recuperacao de senha tambem.
 *
 * 1. O CNPJ da organizacao saiu daqui. A tela mostrava o documento da
 *    empresa ANTES de qualquer login: num SaaS multiempresa isso passa a
 *    ideia de sistema de uma empresa so, e expoe o CNPJ a qualquer visitante.
 *    O nome da empresa aparece depois de autenticado, na casca do sistema.
 *
 * 2. A coluna da esquerda deixou de ser uma lista de recursos em cards. Quem
 *    entra varias vezes por dia relia a mesma propaganda; agora sao tres
 *    linhas de beneficio e os selos. O espaco ganho foi para o formulario.
 *
 * 3. O jargao interno saiu do texto do cliente: "bloqueio regulatorio RN009"
 *    e "SLA RN004" sao codigos internos nossos, nao vocabulario de quem
 *    contrata a consultoria. Virou "prazos com alerta" e "pendencias do
 *    cliente".
 *
 * 4. O checkbox "Lembrar credenciais neste dispositivo" foi REMOVIDO, e nao
 *    corrigido: ele nunca chegou a ser usado pelo login -- o estado existia e
 *    ia para o `checked`, sem efeito nenhum (a sessao ja persiste pelo
 *    `persistSession` do cliente Supabase). Uma caixa marcada por padrao que
 *    nao faz o que promete e pior do que nao ter caixa.
 *
 * 5. Acessibilidade: entradas de 16px no celular (abaixo disso o iOS da zoom
 *    ao focar o campo), piso de 11px no texto de apoio, um unico anel de foco
 *    em todos os campos, `autocomplete` correto para o gerenciador de senhas,
 *    rotulos ligados ao campo por `htmlFor`/`id` e erro anunciado por
 *    `role="alert"`.
 */
export const LoginView: React.FC<LoginViewProps> = ({ onSuccess, onNavigateHelp }) => {
  const { login, encerradaPorInatividade, mfaPendente, verificarCodigoMfa, cancelarMfa } = usePrevSafe();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [codigoMfa, setCodigoMfa] = useState('');
  const [isVerificandoMfa, setIsVerificandoMfa] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const campoEmail = useRef<HTMLInputElement>(null);

  // Password recovery (Supabase sends a reset link to the user's e-mail)
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [recoverySent, setRecoverySent] = useState(false);
  const [isSendingRecovery, setIsSendingRecovery] = useState(false);

  // O foco comeca no e-mail, e nao no primeiro elemento focavel da pagina.
  useEffect(() => {
    campoEmail.current?.focus();
  }, []);

  const fecharRecuperacao = () => {
    setShowRecoveryModal(false);
    setRecoveryError(null);
    setRecoverySent(false);
    setIsSendingRecovery(false);
  };

  // Escape fecha a recuperacao de senha, como qualquer dialogo.
  useEffect(() => {
    if (!showRecoveryModal) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fecharRecuperacao();
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [showRecoveryModal]);

  const abrirRecuperacao = () => {
    // Aproveita o e-mail ja digitado: quem errou a senha normalmente ja
    // preencheu o campo antes de clicar em "esqueci".
    setRecoveryEmail((atual) => atual || email);
    setShowRecoveryModal(true);
  };

  const handleRecoverySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);

    const target = recoveryEmail.trim().toLowerCase();
    if (!target) {
      setRecoveryError('Informe o e-mail cadastrado.');
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setRecoveryError('Serviço de autenticação indisponível no momento.');
      return;
    }

    setIsSendingRecovery(true);
    const { error } = await supabase.auth.resetPasswordForEmail(target, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });
    setIsSendingRecovery(false);

    if (error) {
      setRecoveryError(
        /rate limit|too many/i.test(error.message)
          ? 'Muitas solicitações em pouco tempo. Aguarde alguns minutos e tente novamente.'
          : 'Não foi possível enviar o link agora. Tente novamente em instantes.'
      );
      return;
    }

    // Resposta genérica de propósito: não revela se o e-mail existe na base
    setRecoverySent(true);
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email.trim()) {
      setErrorMessage('Informe seu e-mail de acesso.');
      return;
    }

    if (!password) {
      setErrorMessage('Informe sua senha.');
      return;
    }

    setIsLoading(true);
    const res = await login(email.trim(), password);
    setIsLoading(false);

    if (res.mfaRequired) {
      // Senha aceita, falta o codigo do autenticador: o formulario troca
      // para a prova do 2FA (mfaPendente no contexto).
      setCodigoMfa('');
      setErrorMessage(null);
      return;
    }

    if (res.success) {
      setSuccessMessage('Login efetuado. Abrindo o sistema…');
      if (onSuccess) onSuccess();
    } else {
      setErrorMessage(res.message || 'E-mail ou senha incorretos.');
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsVerificandoMfa(true);
    const res = await verificarCodigoMfa(codigoMfa);
    setIsVerificandoMfa(false);
    if (res.success) {
      setSuccessMessage('Código aceito. Abrindo o sistema…');
      if (onSuccess) onSuccess();
    } else {
      setErrorMessage(res.message || 'Código não aceito. Tente o código atual do autenticador.');
    }
  };

  /* Campo com rotulo ligado, icone a esquerda e anel de foco unico. O anel
   * fica em `focus-within` do container porque o icone e absoluto: com o anel
   * so no input ele seria cortado no canto do icone. */
  const molduraDoCampo =
    'relative rounded-xl border border-borda bg-superficie transition ' +
    'focus-within:border-marca-escura focus-within:ring-[3px] focus-within:ring-marca-suave';

  return (
    <div className="min-h-screen w-full bg-fundo font-texto text-tinta">
      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[1.05fr_1fr]">
        {/* ---------------------------------------------------------------
            Coluna da marca. Some no celular: ali o usuario quer o formulario,
            nao um painel de vendas que o obriga a rolar a tela. */}
        <aside className="hidden lg:flex relative flex-col justify-between overflow-hidden bg-petroleo text-white p-12">
          {/* Dois brilhos, sem imagem: a marca nao depende de asset. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-32 -bottom-44 h-[520px] w-[520px] rounded-full"
            style={{ background: 'radial-gradient(circle at 30% 30%, rgba(47,178,74,.32), rgba(47,178,74,0) 62%)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-28 -top-32 h-[420px] w-[420px] rounded-full"
            style={{ background: 'radial-gradient(circle at 60% 60%, rgba(0,96,100,.55), rgba(0,96,100,0) 65%)' }}
          />

          <div className="relative">
            {/* Quem chega aqui pelo site precisa de um caminho de volta. Antes
                nao havia nenhum: a unica saida era o botao de voltar do
                navegador, ou digitar o endereco de novo. */}
            <Link
              href="/"
              className="inline-flex items-center gap-2 -ml-2 mb-8 px-2 py-3 rounded-lg text-[13px] font-semibold text-[#BCD3D8] hover:text-white hover:bg-white/10 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar ao site
            </Link>

            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-xl bg-white/10 border border-white/20 grid place-items-center">
                <ShieldCheck className="w-6 h-6 text-marca-clara" />
              </span>
              <div>
                <div className="font-titulo text-[19px] font-extrabold tracking-tight">PrevSafe</div>
                <div className="text-[11px] tracking-[0.04em] text-[#A9C6CC]">
                  Segurança &amp; Medicina do Trabalho
                </div>
              </div>
            </div>

            <h1 className="font-titulo mt-10 text-[34px] leading-[1.18] font-extrabold max-w-[15ch]">
              Gestão de SST que fecha o ciclo até o{' '}
              <span className="text-marca-clara">eSocial</span>.
            </h1>
            <p className="mt-4 text-[14px] leading-relaxed text-[#BCD3D8] max-w-[38ch]">
              Da ordem de serviço ao evento: um único ambiente para operar, documentar e provar
              conformidade.
            </p>

            <ul className="mt-9 space-y-4 max-w-[40ch]">
              <li className="flex items-start gap-3">
                <Clock className="w-[18px] h-[18px] mt-0.5 flex-shrink-0 text-marca-clara" />
                <div>
                  <div className="text-[13px] font-semibold text-white">Prazos e SLA sob controle</div>
                  <div className="text-[12px] text-[#A9C6CC]">
                    Avisos de vencimento na antecedência que você definir, com pausa enquanto o
                    cliente não responde.
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <FileText className="w-[18px] h-[18px] mt-0.5 flex-shrink-0 text-marca-clara" />
                <div>
                  <div className="text-[13px] font-semibold text-white">
                    Eventos eSocial S-2210 a S-2240
                  </div>
                  <div className="text-[12px] text-[#A9C6CC]">
                    XML no leiaute S-1.3 com os campos conferidos antes de exportar.
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Smartphone className="w-[18px] h-[18px] mt-0.5 flex-shrink-0 text-marca-clara" />
                <div>
                  <div className="text-[13px] font-semibold text-white">Campo funciona offline</div>
                  <div className="text-[12px] text-[#A9C6CC]">
                    Vistorias, medições e fotos sobem quando a rede volta.
                  </div>
                </div>
              </li>
            </ul>
          </div>

          <div className="relative flex flex-wrap gap-x-6 gap-y-2 text-[11px] text-[#9FBEC4]">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-[15px] h-[15px] text-marca-clara" /> Sessão encerra por inatividade
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-[15px] h-[15px] text-marca-clara" /> 2FA por aplicativo autenticador
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-[15px] h-[15px] text-marca-clara" /> Entradas e saídas registradas
            </span>
          </div>
        </aside>

        {/* ---------------------------------------------------------------
            Formulario */}
        <main className="flex items-center justify-center p-5 sm:p-8 lg:p-12">
          <div className="w-full max-w-[412px]">
            {/* No celular a coluna da esquerda nao existe, entao o caminho de
                volta precisa aparecer aqui. */}
            <Link
              href="/"
              className="lg:hidden inline-flex items-center gap-2 -ml-2 mb-5 px-2 py-3 rounded-lg text-[13px] font-semibold text-tinta-2 hover:text-tinta hover:bg-fundo transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar ao site
            </Link>

            {/* No celular a marca aparece em uma linha, no lugar da coluna. */}
            <div className="lg:hidden flex items-center gap-2.5 mb-7">
              <span className="w-10 h-10 rounded-xl bg-petroleo grid place-items-center">
                <ShieldCheck className="w-5 h-5 text-marca-clara" />
              </span>
              <div>
                <div className="font-titulo text-[16px] font-extrabold">PrevSafe</div>
                <div className="text-[11px] text-tinta-3">Segurança &amp; Medicina do Trabalho</div>
              </div>
            </div>

            <div className="mb-6">
              <div className="text-[11px] font-bold uppercase tracking-[0.11em] text-tinta-3">
                Acesso ao sistema
              </div>
              <h2 className="font-titulo text-[26px] font-extrabold mt-1.5">Entrar na sua conta</h2>
              <p className="text-[13px] text-tinta-2 mt-1.5">
                Use o e-mail corporativo cadastrado pela sua empresa.
              </p>
            </div>

            {/* Avisos. `role="alert"` no erro para o leitor de tela anunciar. */}
            {encerradaPorInatividade && !errorMessage && !successMessage && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[12.5px] text-amber-800"
              >
                <Clock className="w-4 h-4 flex-shrink-0 mt-px" />
                <span>
                  A sessão foi encerrada após {INATIVIDADE_MINUTOS} minutos sem atividade. Entre
                  novamente para continuar de onde parou.
                </span>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[12.5px] text-rose-700"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-px" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-marca-borda bg-marca-suave px-3.5 py-3 text-[12.5px] text-marca-escura"
              >
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-px" />
                <span>{successMessage}</span>
              </div>
            )}

            {mfaPendente ? (
              <form onSubmit={handleMfaSubmit} className="space-y-4">
                <div className="rounded-xl border border-marca-borda bg-marca-suave px-3.5 py-3 text-[12.5px] text-marca-escura">
                  Senha aceita. Sua conta tem verificação em duas etapas: digite o código de 6 dígitos do
                  aplicativo autenticador para entrar.
                </div>
                <div>
                  <label htmlFor="prevsafe-codigo-mfa" className="block text-[12px] font-semibold text-tinta mb-1.5">
                    Código do autenticador
                  </label>
                  <div className={molduraDoCampo}>
                    <ShieldCheck
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-[17px] h-[17px] text-tinta-3"
                    />
                    <input
                      id="prevsafe-codigo-mfa"
                      type="text"
                      required
                      autoFocus
                      value={codigoMfa}
                      onChange={(e) => setCodigoMfa(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      autoComplete="one-time-code"
                      inputMode="numeric"
                      className="w-full h-[46px] bg-transparent pl-11 pr-3.5 text-[18px] tracking-[0.35em] text-tinta placeholder:text-tinta-3 rounded-xl focus:outline-none"
                    />
                  </div>
                  <p className="text-[11.5px] text-tinta-2 mt-2 leading-relaxed">
                    Perdeu o autenticador? Não há código de recuperação: a remoção do fator é feita pelo
                    painel do Supabase por quem administra o projeto.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={isVerificandoMfa || codigoMfa.length !== 6}
                  className="w-full h-[46px] rounded-xl bg-marca-escura text-white text-[14px] font-bold shadow-sm transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-escura focus-visible:ring-offset-2 focus-visible:ring-offset-fundo disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isVerificandoMfa ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                      Conferindo…
                    </>
                  ) : (
                    'Confirmar código e entrar'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    cancelarMfa();
                    setCodigoMfa('');
                    setPassword('');
                  }}
                  className="w-full h-[42px] rounded-xl text-[13px] font-semibold text-tinta-2 hover:text-tinta transition"
                >
                  Cancelar e voltar ao login
                </button>
              </form>
            ) : (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4" noValidate={false}>
              <div>
                <label htmlFor="prevsafe-email" className="block text-[12px] font-semibold text-tinta mb-1.5">
                  E-mail corporativo
                </label>
                <div className={molduraDoCampo}>
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-[17px] h-[17px] text-tinta-3"
                  />
                  <input
                    id="prevsafe-email"
                    ref={campoEmail}
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nome@empresa.com.br"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    inputMode="email"
                    className="w-full h-[46px] bg-transparent pl-11 pr-3.5 text-[16px] sm:text-[14px] text-tinta placeholder:text-tinta-3 rounded-xl focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="prevsafe-senha" className="block text-[12px] font-semibold text-tinta mb-1.5">
                  Senha
                </label>
                <div className={molduraDoCampo}>
                  <Lock
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-[17px] h-[17px] text-tinta-3"
                  />
                  <input
                    id="prevsafe-senha"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••"
                    autoComplete="current-password"
                    className="w-full h-[46px] bg-transparent pl-11 pr-12 text-[16px] sm:text-[14px] text-tinta placeholder:text-tinta-3 rounded-xl focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    aria-pressed={showPassword}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-lg text-tinta-3 hover:bg-superficie-3 hover:text-tinta transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-escura"
                  >
                    {showPassword ? <EyeOff className="w-[17px] h-[17px]" /> : <Eye className="w-[17px] h-[17px]" />}
                  </button>
                </div>
              </div>

              {/* "Esqueci minha senha" saiu de dentro do rotulo (ficava entre o
                  rotulo e o campo, no caminho do olho) e ocupa a linha propria,
                  alinhado a direita, onde e o lugar comum. */}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={abrirRecuperacao}
                  className="-my-2 inline-flex min-h-[36px] items-center px-1 text-[12px] font-semibold text-marca-escura hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-escura focus-visible:ring-offset-2"
                >
                  Esqueci minha senha
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-[46px] rounded-xl bg-marca-escura text-white text-[14px] font-bold shadow-sm transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-escura focus-visible:ring-offset-2 focus-visible:ring-offset-fundo disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Entrando…
                  </>
                ) : (
                  <>
                    Entrar
                    <span aria-hidden="true">→</span>
                  </>
                )}
              </button>
            </form>
            )}

            <div className="my-6 flex items-center gap-3">
              <span className="h-px flex-1 bg-borda" />
              <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-tinta-3">ou</span>
              <span className="h-px flex-1 bg-borda" />
            </div>

            {onNavigateHelp && (
              <button
                type="button"
                onClick={onNavigateHelp}
                className="w-full h-[46px] rounded-xl border border-borda bg-superficie text-[13px] font-semibold text-tinta transition hover:bg-superficie-2 hover:border-borda-forte focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-escura focus-visible:ring-offset-2 flex items-center justify-center gap-2"
              >
                <HelpCircle className="w-4 h-4 text-tinta-3" aria-hidden="true" />
                Central de ajuda e tutoriais
              </button>
            )}

            <div className="mt-6 pt-4 border-t border-borda flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-tinta-2">
              <span>Problemas no acesso? Fale com o suporte da sua consultoria.</span>
              <span className="text-tinta-3">v1.0 · SST</span>
            </div>
          </div>
        </main>
      </div>

      {/* ---------------------------------------------------------------
          Recuperacao de senha */}
      {showRecoveryModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-tinta/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-recuperacao"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) fecharRecuperacao();
          }}
        >
          <div className="bg-superficie border border-borda rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-lg">
            <div className="flex items-start gap-3 pb-4 border-b border-borda">
              <div className="w-10 h-10 rounded-xl bg-marca-suave text-marca-escura grid place-items-center flex-shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 id="titulo-recuperacao" className="font-titulo text-[16px] font-bold">
                  Recuperar acesso
                </h3>
                <p className="text-[12px] text-tinta-2 mt-0.5">
                  Enviamos um link de redefinição para o seu e-mail.
                </p>
              </div>
              <button
                type="button"
                onClick={fecharRecuperacao}
                aria-label="Fechar"
                className="-m-1.5 inline-flex h-9 w-9 items-center justify-center rounded-lg text-tinta-3 hover:bg-superficie-3 hover:text-tinta transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {recoverySent ? (
              <div className="mt-4 space-y-4">
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl border border-marca-borda bg-marca-suave px-3.5 py-3 text-[12.5px] text-marca-escura"
                >
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-px" />
                  <span>
                    Se existir uma conta com esse e-mail, o link chega em instantes. Confira também
                    a caixa de spam — o link vale por 1 hora.
                  </span>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={fecharRecuperacao}
                    className="h-10 px-4 rounded-xl text-[13px] font-bold text-white bg-marca-escura hover:brightness-110 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-escura focus-visible:ring-offset-2"
                  >
                    Entendi
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRecoverySubmit} className="mt-4 space-y-4">
                <p className="text-[12.5px] text-tinta-2">
                  Informe o e-mail cadastrado e enviaremos um link para você criar uma nova senha.
                </p>

                {recoveryError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[12.5px] text-rose-700"
                  >
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-px" />
                    <span>{recoveryError}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="prevsafe-recuperacao" className="block text-[12px] font-semibold text-tinta mb-1.5">
                    E-mail cadastrado
                  </label>
                  <div className={molduraDoCampo}>
                    <Mail
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-[17px] h-[17px] text-tinta-3"
                    />
                    <input
                      id="prevsafe-recuperacao"
                      type="email"
                      required
                      value={recoveryEmail}
                      onChange={(e) => setRecoveryEmail(e.target.value)}
                      placeholder="nome@empresa.com.br"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      inputMode="email"
                      className="w-full h-[46px] bg-transparent pl-11 pr-3.5 text-[16px] sm:text-[14px] text-tinta placeholder:text-tinta-3 rounded-xl focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={fecharRecuperacao}
                    className="h-10 px-3.5 rounded-xl text-[13px] font-semibold text-tinta-2 hover:text-tinta bg-superficie-2 hover:bg-superficie-3 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-escura"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingRecovery}
                    className="h-10 px-4 rounded-xl text-[13px] font-bold text-white bg-marca-escura hover:brightness-110 transition disabled:opacity-50 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-escura focus-visible:ring-offset-2"
                  >
                    {isSendingRecovery && <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                    {isSendingRecovery ? 'Enviando…' : 'Enviar link'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
