'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X, KeyRound, ShieldCheck, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import {
  lerCertificadoA1,
  erroDeUsoDoCertificado,
  cpfMascarado,
  type CertificadoA1Info
} from '@/lib/certificadoA1';
import { assinarPdfComA1, baixarBytes } from '@/lib/assinarPdfA1';

interface AssinarPdfA1ModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Nome do documento, para o texto da tela e o motivo da assinatura. */
  tituloDocumento: string;
  /**
   * Gera os bytes do PDF (sem baixar) e o nome do arquivo. So e chamado
   * depois que o certificado foi conferido - gerar documento tambem
   * registra emissao/revisao, e nao faz sentido registrar para uma
   * assinatura que o certificado barraria.
   */
  gerarPdf: () => { bytes: Uint8Array; arquivo: string };
  onAssinado?: (info: CertificadoA1Info, arquivo: string) => void;
}

/**
 * Assinar PDF com e-CPF A1 no navegador. O arquivo do certificado e a
 * senha vivem so na memoria desta tela: nao sao enviados, gravados nem
 * registrados, e sao descartados ao fechar.
 */
export const AssinarPdfA1Modal: React.FC<AssinarPdfA1ModalProps> = ({
  isOpen,
  onClose,
  tituloDocumento,
  gerarPdf,
  onAssinado
}) => {
  const [nomeArquivoCert, setNomeArquivoCert] = useState('');
  const [senha, setSenha] = useState('');
  const [info, setInfo] = useState<CertificadoA1Info | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [etapa, setEtapa] = useState<'escolher' | 'conferindo' | 'confirmar' | 'assinando' | 'pronto'>('escolher');
  const [arquivoAssinado, setArquivoAssinado] = useState('');
  const certificadoBytesRef = useRef<Uint8Array | null>(null);

  const limparSegredos = () => {
    certificadoBytesRef.current = null;
    setSenha('');
  };

  useEffect(() => {
    if (!isOpen) {
      limparSegredos();
      setInfo(null);
      setErro(null);
      setNomeArquivoCert('');
      setEtapa('escolher');
      setArquivoAssinado('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const fechar = () => {
    limparSegredos();
    onClose();
  };

  const conferir = async () => {
    setErro(null);
    if (!certificadoBytesRef.current) {
      setErro('Selecione o arquivo do seu e-CPF A1 (.pfx ou .p12).');
      return;
    }
    if (!senha) {
      setErro('Informe a senha do certificado.');
      return;
    }
    setEtapa('conferindo');
    try {
      const lido = await lerCertificadoA1(certificadoBytesRef.current, senha);
      const erroUso = erroDeUsoDoCertificado(lido, 'documento');
      if (erroUso) {
        setInfo(lido);
        setErro(erroUso);
        setEtapa('escolher');
        return;
      }
      setInfo(lido);
      setEtapa('confirmar');
    } catch (e: any) {
      setErro(e?.message || 'Nao foi possivel ler o certificado.');
      setEtapa('escolher');
    }
  };

  const assinar = async () => {
    if (!info || !certificadoBytesRef.current) return;
    setErro(null);
    setEtapa('assinando');
    try {
      const { bytes, arquivo } = gerarPdf();
      const assinado = await assinarPdfComA1({
        pdfBytes: bytes,
        certificadoBytes: certificadoBytesRef.current,
        senha,
        info,
        motivo: tituloDocumento
      });
      const nomeFinal = arquivo.replace(/\.pdf$/i, '') + '-assinado.pdf';
      baixarBytes(assinado, nomeFinal);
      setArquivoAssinado(nomeFinal);
      setEtapa('pronto');
      onAssinado?.(info, nomeFinal);
    } catch (e: any) {
      setErro(
        'Nao foi possivel assinar: ' +
          (e?.message || 'erro desconhecido') +
          ' O documento nao foi baixado; tente de novo ou baixe sem assinatura.'
      );
      setEtapa('confirmar');
    } finally {
      limparSegredos();
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-fundo backdrop-blur-md p-4">
      <div className="bg-superficie border border-borda rounded-2xl w-full max-w-lg shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-borda">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-teal-500/10 border border-teal-500/30 rounded-xl text-teal-800">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-tinta">Assinar com e-CPF A1 (ICP-Brasil)</h2>
              <p className="text-[11px] text-tinta-2">{tituloDocumento}</p>
            </div>
          </div>
          <button type="button" onClick={fechar} className="p-1.5 rounded-lg hover:bg-superficie-2 text-tinta-2" title="Fechar">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4 text-xs">
          <div className="flex items-start gap-2 bg-fundo border border-borda rounded-xl p-3 text-tinta-2">
            <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
            <p>
              O arquivo do certificado e a senha <strong className="text-tinta">nunca saem do seu
              navegador</strong>: nao sao enviados nem gravados no sistema. A assinatura acontece
              aqui, e o PDF ja baixa assinado. O selo no documento mostra nome e data, sem o seu CPF.
            </p>
          </div>

          {etapa === 'pronto' ? (
            <div className="space-y-3">
              <div className="flex items-start gap-2 bg-marca-suave border border-marca-borda rounded-xl p-3 text-marca-escura">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  Documento assinado e baixado: <strong>{arquivoAssinado}</strong>. Confira a
                  assinatura no validador oficial do ITI, em{' '}
                  <a href="https://validar.iti.gov.br" target="_blank" rel="noreferrer" className="underline font-semibold">
                    validar.iti.gov.br
                  </a>
                  .
                </p>
              </div>
              <p className="text-tinta-2">
                Sem carimbo do tempo nesta etapa, a data da assinatura e a do relogio deste
                computador. A assinatura prova autoria e integridade do documento.
              </p>
              <button type="button" onClick={fechar} className="w-full bg-marca-escura text-white py-2.5 rounded-xl font-bold">
                Fechar
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="font-semibold text-tinta">Arquivo do e-CPF A1 (.pfx/.p12)</label>
                <input
                  type="file"
                  accept=".pfx,.p12"
                  disabled={etapa === 'confirmar' || etapa === 'assinando'}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    setInfo(null);
                    setErro(null);
                    if (!file) return;
                    certificadoBytesRef.current = new Uint8Array(await file.arrayBuffer());
                    setNomeArquivoCert(file.name);
                  }}
                  className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-teal-500/10 file:text-teal-800 file:font-semibold"
                />
                {nomeArquivoCert && <p className="text-tinta-2">Selecionado: {nomeArquivoCert}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-tinta">Senha do certificado</label>
                <input
                  type="password"
                  value={senha}
                  autoComplete="off"
                  disabled={etapa === 'confirmar' || etapa === 'assinando'}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Senha do e-CPF A1"
                  className="w-full bg-fundo border border-borda rounded-xl px-3.5 py-2.5 text-tinta focus:outline-none focus:border-teal-500"
                />
                <p className="text-tinta-2">Usada so nesta tela, para abrir o certificado. Nao e gravada.</p>
              </div>

              {info && (
                <div className="bg-fundo border border-borda rounded-xl p-3 space-y-1">
                  <div className="font-bold text-tinta">{info.nomeSemDocumento}</div>
                  <div className="text-tinta-2">
                    {info.tipo} · CPF {cpfMascarado(info.cpf)} · {info.emissor}
                  </div>
                  <div className="text-tinta-2">
                    Validade ate {new Date(info.validadeFim).toLocaleDateString('pt-BR')} ({info.diasRestantes} dias)
                  </div>
                </div>
              )}

              {erro && (
                <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl p-3 text-rose-700">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>{erro}</p>
                </div>
              )}

              {etapa === 'confirmar' || etapa === 'assinando' ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={etapa === 'assinando'}
                    onClick={() => { setEtapa('escolher'); setInfo(null); }}
                    className="px-4 py-2.5 rounded-xl border border-borda font-semibold text-tinta disabled:opacity-50"
                  >
                    Trocar certificado
                  </button>
                  <button
                    type="button"
                    disabled={etapa === 'assinando'}
                    onClick={assinar}
                    className="flex-1 bg-marca-escura text-white py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {etapa === 'assinando' && <Loader2 className="w-4 h-4 animate-spin" />}
                    {etapa === 'assinando' ? 'Assinando...' : 'Assinar e baixar o PDF'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={etapa === 'conferindo'}
                  onClick={conferir}
                  className="w-full bg-marca-escura text-white py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {etapa === 'conferindo' && <Loader2 className="w-4 h-4 animate-spin" />}
                  {etapa === 'conferindo' ? 'Conferindo certificado...' : 'Conferir certificado'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
