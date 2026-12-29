'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Trash2,
  Unlock,
} from 'lucide-react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { ConfirmacaoReforcada } from '@/components/auth/ConfirmacaoReforcada';
import {
  lerCertificadoA1,
  erroDeUsoDoCertificado,
  cpfMascarado,
  cnpjFormatado,
  type CertificadoA1Info,
} from '@/lib/certificadoA1';
import {
  cifrarCertificado,
  decifrarCertificado,
  guardarDesbloqueado,
  bloquearCofreCertificado,
  cofreDesbloqueado,
  assinarMudancasDoCofre,
  type TipoCofre,
} from '@/lib/cofreCertificado';
import type { StoredDigitalCertificate } from '@/types';

/**
 * Tela 630 - Certificados digitais guardados (cofre).
 *
 * Um e-CPF (documentos) e um e-CNPJ (eSocial) por tenant, so ADMIN.
 * O arquivo e cifrado no navegador com chave derivada da senha do
 * proprio certificado (lib/cofreCertificado.ts); o banco guarda so o
 * texto cifrado e metadados publicos. A senha nunca e guardada.
 * Desbloquear vale pela sessao: fechar a aba, sair da conta ou a
 * inatividade encerrar a sessao bloqueia de novo.
 */

type AcaoPendente =
  | { tipo: 'guardar'; cofre: TipoCofre }
  | { tipo: 'remover'; cofre: TipoCofre; registro: StoredDigitalCertificate };

const ROTULOS: Record<TipoCofre, { titulo: string; uso: 'documento' | 'esocial'; descricao: string }> = {
  'e-CPF': {
    titulo: 'e-CPF A1 - assinar documentos',
    uso: 'documento',
    descricao: 'Usado no botao "Baixar assinado" do PGR, PGRTR, LTCAT, laudos e espelho da CAT.',
  },
  'e-CNPJ': {
    titulo: 'e-CNPJ A1 - eSocial',
    uso: 'esocial',
    descricao: 'Guardado para os eventos do eSocial. A assinatura/transmissao de eventos segue manual nesta etapa.',
  },
};

export const CertificadosDigitaisView: React.FC = () => {
  const {
    digitalCertificates,
    saveDigitalCertificate,
    removeDigitalCertificate,
    papelDaConta,
    organization,
  } = usePrevSafe();

  const ehAdmin = String(papelDaConta || '').trim().toUpperCase() === 'ADMIN';

  const [arquivo, setArquivo] = useState<Record<TipoCofre, { nome: string; bytes: Uint8Array } | null>>({
    'e-CPF': null,
    'e-CNPJ': null,
  });
  const [senha, setSenha] = useState<Record<TipoCofre, string>>({ 'e-CPF': '', 'e-CNPJ': '' });
  const [infoLida, setInfoLida] = useState<Record<TipoCofre, CertificadoA1Info | null>>({
    'e-CPF': null,
    'e-CNPJ': null,
  });
  const [erro, setErro] = useState<Record<TipoCofre, string | null>>({ 'e-CPF': null, 'e-CNPJ': null });
  const [ocupado, setOcupado] = useState<TipoCofre | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [acaoPendente, setAcaoPendente] = useState<AcaoPendente | null>(null);
  const [, setVersaoCofre] = useState(0);
  const inputsRef = useRef<Record<TipoCofre, HTMLInputElement | null>>({ 'e-CPF': null, 'e-CNPJ': null });

  useEffect(() => assinarMudancasDoCofre(() => setVersaoCofre((v) => v + 1)), []);

  const registroDe = (cofre: TipoCofre) =>
    digitalCertificates.find((c) => c.certificate_type === cofre) || null;

  const limparFormulario = (cofre: TipoCofre) => {
    setArquivo((p) => ({ ...p, [cofre]: null }));
    setSenha((p) => ({ ...p, [cofre]: '' }));
    setInfoLida((p) => ({ ...p, [cofre]: null }));
    const input = inputsRef.current[cofre];
    if (input) input.value = '';
  };

  /** Confere arquivo + senha lendo o certificado antes de qualquer guarda. */
  const conferirNovo = async (cofre: TipoCofre): Promise<CertificadoA1Info | null> => {
    setErro((p) => ({ ...p, [cofre]: null }));
    const selecionado = arquivo[cofre];
    if (!selecionado) {
      setErro((p) => ({ ...p, [cofre]: 'Selecione o arquivo do certificado (.pfx ou .p12).' }));
      return null;
    }
    if (!senha[cofre]) {
      setErro((p) => ({ ...p, [cofre]: 'Informe a senha do certificado.' }));
      return null;
    }
    try {
      const lido = await lerCertificadoA1(selecionado.bytes, senha[cofre]);
      if (lido.tipo !== cofre) {
        setInfoLida((p) => ({ ...p, [cofre]: lido }));
        setErro((p) => ({
          ...p,
          [cofre]: `Este arquivo e um ${lido.tipo}, nao um ${cofre}. Selecione o certificado certo para este cofre.`,
        }));
        return null;
      }
      const erroUso = erroDeUsoDoCertificado(lido, ROTULOS[cofre].uso);
      setInfoLida((p) => ({ ...p, [cofre]: lido }));
      if (erroUso) {
        setErro((p) => ({ ...p, [cofre]: erroUso }));
        return null;
      }
      return lido;
    } catch (e: any) {
      setErro((p) => ({ ...p, [cofre]: e?.message || 'Nao foi possivel ler o certificado.' }));
      return null;
    }
  };

  const pedirGuardar = async (cofre: TipoCofre) => {
    setSucesso(null);
    setOcupado(cofre);
    const lido = await conferirNovo(cofre);
    setOcupado(null);
    if (lido) setAcaoPendente({ tipo: 'guardar', cofre });
  };

  /** Executado depois do step-up (senha da conta ou codigo 2FA). */
  const executarGuardar = async (cofre: TipoCofre) => {
    const selecionado = arquivo[cofre];
    const lido = infoLida[cofre];
    if (!selecionado || !lido) return;
    setOcupado(cofre);
    try {
      const cifrado = await cifrarCertificado(selecionado.bytes, senha[cofre], organization.id, cofre);
      const salvo = saveDigitalCertificate({
        certificate_type: cofre,
        file_name: selecionado.nome,
        holder_name: lido.nomeSemDocumento,
        holder_document_masked: cofre === 'e-CPF' ? cpfMascarado(lido.cpf) : cnpjFormatado(lido.cnpj),
        issuer: lido.emissor,
        serial_number: lido.serie,
        valid_from: lido.validadeInicio,
        valid_until: lido.validadeFim,
        ...cifrado,
      });
      // Guardou e ja desbloqueia nesta sessao: a senha acabou de ser provada.
      guardarDesbloqueado(cofre, salvo.id, selecionado.bytes, senha[cofre]);
      limparFormulario(cofre);
      setSucesso(`${cofre} guardado criptografado e desbloqueado nesta sessao.`);
    } catch (e: any) {
      setErro((p) => ({ ...p, [cofre]: e?.message || 'Nao foi possivel guardar o certificado.' }));
    } finally {
      setOcupado(null);
      setAcaoPendente(null);
    }
  };

  const desbloquear = async (cofre: TipoCofre, registro: StoredDigitalCertificate) => {
    setErro((p) => ({ ...p, [cofre]: null }));
    setSucesso(null);
    if (!senha[cofre]) {
      setErro((p) => ({ ...p, [cofre]: 'Informe a senha do certificado para desbloquear.' }));
      return;
    }
    setOcupado(cofre);
    try {
      const bytes = await decifrarCertificado(registro, senha[cofre], organization.id, cofre);
      const lido = await lerCertificadoA1(bytes, senha[cofre]);
      const erroUso = erroDeUsoDoCertificado(lido, ROTULOS[cofre].uso);
      if (erroUso) {
        bytes.fill(0);
        setErro((p) => ({ ...p, [cofre]: erroUso }));
        return;
      }
      guardarDesbloqueado(cofre, registro.id, bytes, senha[cofre]);
      bytes.fill(0);
      setSenha((p) => ({ ...p, [cofre]: '' }));
      setSucesso(`${cofre} desbloqueado nesta sessao. Assinar nao pede a senha de novo ate bloquear.`);
    } catch (e: any) {
      setErro((p) => ({ ...p, [cofre]: e?.message || 'Nao foi possivel desbloquear.' }));
    } finally {
      setOcupado(null);
    }
  };

  const executarRemover = (cofre: TipoCofre, registro: StoredDigitalCertificate) => {
    bloquearCofreCertificado(cofre);
    removeDigitalCertificate(registro.id);
    limparFormulario(cofre);
    setAcaoPendente(null);
    setSucesso(`${cofre} removido do cofre. Para assinar, volte a selecionar o arquivo na tela do documento.`);
  };

  if (!ehAdmin) {
    return (
      <div className="p-6 max-w-3xl mx-auto text-xs">
        <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl p-4 text-rose-700">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <p>Certificados digitais guardados sao acessiveis somente ao ADMIN da conta.</p>
        </div>
      </div>
    );
  }

  const cartao = (cofre: TipoCofre) => {
    const registro = registroDe(cofre);
    const desbloqueado = registro ? cofreDesbloqueado(cofre, registro.id) : false;
    const dias = registro
      ? Math.ceil((new Date(registro.valid_until).getTime() - Date.now()) / 86400000)
      : null;
    const vencido = dias !== null && dias < 0;
    const vencendo = dias !== null && dias >= 0 && dias <= 30;

    return (
      <section key={cofre} className="bg-superficie border border-borda rounded-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-tinta flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-teal-700" /> {ROTULOS[cofre].titulo}
            </h2>
            <p className="text-[11px] text-tinta-2 mt-1">{ROTULOS[cofre].descricao}</p>
          </div>
          {registro && (
            <span
              className={`text-[10px] font-bold px-2 py-1 rounded-full border ${
                desbloqueado
                  ? 'bg-teal-500/10 border-teal-500/30 text-teal-800'
                  : 'bg-fundo border-borda text-tinta-2'
              }`}
            >
              {desbloqueado ? 'DESBLOQUEADO NESTA SESSAO' : 'BLOQUEADO'}
            </span>
          )}
        </div>

        {registro ? (
          <div className="bg-fundo border border-borda rounded-xl p-3 space-y-1 text-xs">
            <div className="font-bold text-tinta">{registro.holder_name}</div>
            <div className="text-tinta-2">
              {registro.certificate_type} · {registro.holder_document_masked} · {registro.issuer}
            </div>
            <div className={vencido || vencendo ? 'text-rose-700 font-semibold' : 'text-tinta-2'}>
              Validade ate {new Date(registro.valid_until).toLocaleDateString('pt-BR')}
              {vencido
                ? ' - VENCIDO: troque o certificado.'
                : vencendo
                  ? ` - vence em ${dias} dia(s): providencie a renovacao.`
                  : ` (${dias} dias)`}
            </div>
            <div className="text-tinta-2">Arquivo guardado: {registro.file_name} (criptografado)</div>
          </div>
        ) : (
          <p className="text-xs text-tinta-2">
            Nenhum {cofre} guardado. Sem guardar, assinar continua pedindo o arquivo a cada documento.
          </p>
        )}

        {registro && !desbloqueado && (
          <div className="space-y-2">
            <label className="text-xs font-semibold text-tinta">Senha do certificado (uma vez por sessao)</label>
            <div className="flex gap-2">
              <input
                type="password"
                value={senha[cofre]}
                autoComplete="off"
                onChange={(e) => setSenha((p) => ({ ...p, [cofre]: e.target.value }))}
                placeholder={`Senha do ${cofre} A1`}
                className="flex-1 bg-fundo border border-borda rounded-xl px-3.5 py-2.5 text-xs text-tinta focus:outline-none focus:border-teal-500"
              />
              <button
                type="button"
                disabled={ocupado === cofre}
                onClick={() => desbloquear(cofre, registro)}
                className="bg-marca-escura text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 disabled:opacity-60"
              >
                {ocupado === cofre ? <Loader2 className="w-4 h-4 animate-spin" /> : <Unlock className="w-4 h-4" />}
                Desbloquear
              </button>
            </div>
          </div>
        )}

        {registro && desbloqueado && (
          <button
            type="button"
            onClick={() => bloquearCofreCertificado(cofre)}
            className="px-4 py-2.5 rounded-xl border border-borda text-xs font-semibold text-tinta flex items-center gap-2"
          >
            <Lock className="w-4 h-4" /> Bloquear agora
          </button>
        )}

        <details className="text-xs">
          <summary className="font-semibold text-tinta cursor-pointer">
            {registro ? `Trocar o ${cofre} guardado` : `Guardar o ${cofre} neste sistema`}
          </summary>
          <div className="space-y-3 mt-3">
            <div className="space-y-1.5">
              <label className="font-semibold text-tinta">Arquivo do {cofre} A1 (.pfx/.p12)</label>
              <input
                ref={(el) => { inputsRef.current[cofre] = el; }}
                type="file"
                accept=".pfx,.p12"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  setInfoLida((p) => ({ ...p, [cofre]: null }));
                  setErro((p) => ({ ...p, [cofre]: null }));
                  if (!file) return;
                  const bytes = new Uint8Array(await file.arrayBuffer());
                  setArquivo((p) => ({ ...p, [cofre]: { nome: file.name, bytes } }));
                }}
                className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-teal-500/10 file:text-teal-800 file:font-semibold"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-semibold text-tinta">Senha do certificado</label>
              <input
                type="password"
                value={senha[cofre]}
                autoComplete="off"
                onChange={(e) => setSenha((p) => ({ ...p, [cofre]: e.target.value }))}
                placeholder={`Senha do ${cofre} A1`}
                className="w-full bg-fundo border border-borda rounded-xl px-3.5 py-2.5 text-tinta focus:outline-none focus:border-teal-500"
              />
              <p className="text-tinta-2">
                A senha confere o arquivo e cifra a copia guardada. Ela nao e gravada em lugar nenhum.
              </p>
            </div>
            {infoLida[cofre] && (
              <div className="bg-fundo border border-borda rounded-xl p-3 space-y-1">
                <div className="font-bold text-tinta">{infoLida[cofre]!.nomeSemDocumento}</div>
                <div className="text-tinta-2">
                  {infoLida[cofre]!.tipo} · validade ate{' '}
                  {new Date(infoLida[cofre]!.validadeFim).toLocaleDateString('pt-BR')}
                </div>
              </div>
            )}
            <button
              type="button"
              disabled={ocupado === cofre}
              onClick={() => pedirGuardar(cofre)}
              className="w-full bg-marca-escura text-white py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {ocupado === cofre && <Loader2 className="w-4 h-4 animate-spin" />}
              {registro ? 'Conferir e trocar o certificado guardado' : 'Conferir e guardar criptografado'}
            </button>
          </div>
        </details>

        {erro[cofre] && (
          <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-700">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>{erro[cofre]}</p>
          </div>
        )}

        {registro && (
          <button
            type="button"
            onClick={() => setAcaoPendente({ tipo: 'remover', cofre, registro })}
            className="text-xs font-semibold text-rose-700 flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" /> Remover do cofre
          </button>
        )}
      </section>
    );
  };

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-4">
      <header>
        <h1 className="text-base font-bold text-tinta">630 · Certificados digitais</h1>
        <p className="text-xs text-tinta-2 mt-1">
          Guarde o certificado uma vez e digite a senha uma vez por sessao para assinar.
        </p>
      </header>

      <div className="flex items-start gap-2 bg-fundo border border-borda rounded-xl p-3 text-xs text-tinta-2">
        <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
        <p>
          O arquivo fica guardado <strong className="text-tinta">criptografado com a senha do proprio
          certificado</strong>; a senha <strong className="text-tinta">nunca e guardada</strong> e so
          desbloqueia no seu navegador. Fechar a aba, sair da conta ou a sessao expirar bloqueia de
          novo. Risco honesto: quem obtiver a copia cifrada pode tentar senhas fora do sistema - a
          protecao e a forca da senha do certificado. So o ADMIN acessa este cofre.
        </p>
      </div>

      {sucesso && (
        <div className="flex items-start gap-2 bg-marca-suave border border-marca-borda rounded-xl p-3 text-xs text-marca-escura">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <p>{sucesso}</p>
        </div>
      )}

      {cartao('e-CPF')}
      {cartao('e-CNPJ')}

      {acaoPendente && (
        <ConfirmacaoReforcada
          titulo={
            acaoPendente.tipo === 'guardar'
              ? `Guardar o ${acaoPendente.cofre} no cofre`
              : `Remover o ${acaoPendente.cofre} do cofre`
          }
          descricao={
            acaoPendente.tipo === 'guardar'
              ? 'O arquivo sera guardado criptografado neste sistema, acessivel somente ao ADMIN. Confirme que e voce para concluir.'
              : 'A copia criptografada sera apagada do sistema e o cofre bloqueado. O arquivo original continua no seu computador. Confirme que e voce para concluir.'
          }
          textoParaDigitar={acaoPendente.cofre}
          rotuloDoBotao={acaoPendente.tipo === 'guardar' ? 'Guardar certificado' : 'Remover certificado'}
          onCancelar={() => setAcaoPendente(null)}
          onConfirmar={() => {
            if (acaoPendente.tipo === 'guardar') return executarGuardar(acaoPendente.cofre);
            executarRemover(acaoPendente.cofre, acaoPendente.registro);
          }}
        />
      )}
    </div>
  );
};
