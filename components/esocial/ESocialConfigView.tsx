'use client';

import React, { useRef, useState } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { Botao, CabecalhoDePagina } from '@/components/ui/CabecalhoDePagina';
import { 
  ArrowLeft,
  ShieldCheck, 
  Key, 
  Server, 
  Lock, 
  Unlock, 
  Upload, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw, 
  Save, 
  FileCode2, 
  Building2, 
  Clock, 
  Send, 
  Radio, 
  Sliders, 
  Eye, 
  EyeOff, 
  Globe, 
  Zap, 
  Check, 
  X, 
  FileText, 
  Bell, 
  Sparkles,
  Info
} from 'lucide-react';
import { ESocialEnvironment, ESocialCertificateType } from '@/types';
import {
  lerCertificadoA1,
  erroDeUsoDoCertificado,
  cnpjFormatado,
  type CertificadoA1Info
} from '@/lib/certificadoA1';

interface ESocialConfigViewProps {
  onBack?: () => void;
}

export const ESocialConfigView: React.FC<ESocialConfigViewProps> = ({ onBack }) => {
  const { 
    esocialConfig,
    updateESocialConfig,
    organization,
    clients,
    checkSSTDeadlinesAndNotify
  } = usePrevSafe();

  const [environment, setEnvironment] = useState<ESocialEnvironment>(esocialConfig.environment);
  const [softwareHouseCnpj, setSoftwareHouseCnpj] = useState(esocialConfig.software_house_cnpj);
  const [softwareHouseName, setSoftwareHouseName] = useState(esocialConfig.software_house_name);
  const [transmitterCnpj, setTransmitterCnpj] = useState(esocialConfig.transmitter_cnpj);
  const [transmitterType, setTransmitterType] = useState(esocialConfig.transmitter_type);
  const [authType, setAuthType] = useState(esocialConfig.auth_type);
  const [slaExamDays, setSlaExamDays] = useState(esocialConfig.sla_exam_warning_days);
  const [slaDocDays, setSlaDocDays] = useState(esocialConfig.sla_document_warning_days);
  const [autoBatchTransmission, setAutoBatchTransmission] = useState(esocialConfig.auto_batch_transmission);
  const [notifyRh, setNotifyRh] = useState(esocialConfig.notify_rh_on_success);
  const [webhookUrl, setWebhookUrl] = useState(esocialConfig.webhook_url || '');

  // Conferencia do certificado A1: arquivo e senha vivem so na memoria
  // desta tela. Nada e enviado nem gravado; apos conferir, ficam apenas os
  // metadados publicos lidos do certificado (titular, emissor, validade).
  const [certPassword, setCertPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isTestingCert, setIsTestingCert] = useState(false);
  const [certTestResult, setCertTestResult] = useState<{ success: boolean; message: string; info?: CertificadoA1Info } | null>(null);
  const [certFileName, setCertFileName] = useState('');
  const certBytesRef = useRef<Uint8Array | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  // SLA Trigger Feedback
  const [slaFeedback, setSlaFeedback] = useState<{ count: number; message: string } | null>(null);

  const handleFileSelect = async (file: File) => {
    if (!/\.(pfx|p12)$/i.test(file.name)) {
      setCertTestResult({ success: false, message: 'Formato invalido. Selecione o arquivo .PFX ou .P12 do certificado A1.' });
      return;
    }
    certBytesRef.current = new Uint8Array(await file.arrayBuffer());
    setCertFileName(file.name);
    setCertTestResult(null);
  };

  const handleConferirCertificado = async () => {
    if (!certBytesRef.current) {
      setCertTestResult({ success: false, message: 'Selecione o arquivo do e-CNPJ A1 (.pfx/.p12) antes de conferir.' });
      return;
    }
    if (!certPassword) {
      setCertTestResult({ success: false, message: 'Informe a senha do certificado. Ela e usada so nesta tela, para abrir o arquivo, e nao e gravada.' });
      return;
    }
    setIsTestingCert(true);
    setCertTestResult(null);
    try {
      const info = await lerCertificadoA1(certBytesRef.current, certPassword);
      const erroUso = erroDeUsoDoCertificado(info, 'esocial');
      if (erroUso) {
        setCertTestResult({ success: false, message: erroUso, info });
        return;
      }
      // So metadados publicos ficam registrados, rotulados pela data da
      // conferencia. Arquivo, senha e chave privada nunca sao gravados.
      updateESocialConfig({
        certificate: {
          file_name: certFileName,
          certificate_type: 'A1_PFX',
          subject_name: info.nomeSemDocumento,
          subject_cnpj: info.cnpj,
          issuer_name: info.emissor,
          serial_number: info.serie,
          valid_from: info.validadeInicio,
          valid_until: info.validadeFim,
          days_remaining: info.diasRestantes,
          status: info.vencido ? 'EXPIRED' : info.diasRestantes <= 30 ? 'EXPIRING' : 'VALID',
          has_password: false,
          uploaded_at: new Date().toISOString(),
          last_tested_at: new Date().toISOString()
        }
      });
      setCertTestResult({
        success: true,
        message:
          `Certificado conferido no seu navegador: ${info.tipo} de ${info.nomeSemDocumento}` +
          `${info.cnpj ? ` (CNPJ ${cnpjFormatado(info.cnpj)})` : ''}, valido ate ` +
          `${new Date(info.validadeFim).toLocaleDateString('pt-BR')}. ` +
          'O arquivo e a senha nao foram gravados; ficaram so estes dados publicos. ' +
          (info.tipo === 'e-CPF'
            ? 'Atencao: este e um e-CPF - para assinar eventos de empresa ele so serve como procurador com procuracao eletronica vigente.'
            : 'A assinatura dos eventos do eSocial e a etapa seguinte; a transmissao continua manual.'),
        info
      });
    } catch (e: any) {
      setCertTestResult({ success: false, message: e?.message || 'Nao foi possivel ler o certificado.' });
    } finally {
      certBytesRef.current = null;
      setCertPassword('');
      setIsTestingCert(false);
    }
  };

  const handleSaveConfig = () => {
    updateESocialConfig({
      environment,
      tp_amb: environment === 'PRODUCAO' ? 1 : 2,
      software_house_cnpj: softwareHouseCnpj,
      software_house_name: softwareHouseName,
      transmitter_cnpj: transmitterCnpj,
      transmitter_type: transmitterType,
      auth_type: authType,
      sla_exam_warning_days: Number(slaExamDays),
      sla_document_warning_days: Number(slaDocDays),
      auto_batch_transmission: autoBatchTransmission,
      notify_rh_on_success: notifyRh,
      webhook_url: webhookUrl
    });

    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3500);
  };

  const handleTriggerSlaCheck = () => {
    const result = checkSSTDeadlinesAndNotify(true);
    setSlaFeedback({
      count: result.notificationsCreated,
      message: `Auditoria de SLA executada: ${result.details.length} prazos de SST monitorados (${result.notificationsCreated} novos alertas gerados no painel).`
    });
    setTimeout(() => setSlaFeedback(null), 6000);
  };

  const cert = esocialConfig.certificate;
  const isCertValid = cert.status === 'VALID' || cert.status === 'EXPIRING';
  // 'NAO_VERIFICADO' e registro antigo, de quando o conteudo nao era lido.
  // A conferencia nova le o certificado no navegador e grava so metadados.
  const certAnexado = Boolean(cert.file_name);
  const certNaoVerificado = cert.status === 'NAO_VERIFICADO';

  return (
    <div className="space-y-6 pb-16">
      <CabecalhoDePagina
        eyebrow={`eSocial · ${environment === 'PRODUCAO' ? 'produção oficial' : 'ambiente de homologação'}`}
        titulo="Configurações do eSocial"
        subtitulo="Certificado digital A1, credenciais Serpro e Receita e prazos de SST. O certificado e conferido no seu navegador; a assinatura dos eventos e a transmissão continuam manuais nesta etapa."
        acoes={
          <>
            {onBack && (
              <Botao icone={ArrowLeft} onClick={onBack}>
                Voltar aos eventos
              </Botao>
            )}
            <Botao variante="primario" icone={isSaved ? Check : Save} onClick={handleSaveConfig}>
              {isSaved ? 'Salvo' : 'Salvar alterações'}
            </Botao>
          </>
        }
      />

      {isSaved && (
        <div className="p-4 bg-marca-suave border border-marca-borda rounded-2xl flex items-center space-x-3 text-marca-escura text-xs font-medium">
          <CheckCircle2 className="w-5 h-5 text-marca-escura flex-shrink-0" />
          <span>Configurações do eSocial e certificado digital atualizados com sucesso no PrevSafe.</span>
        </div>
      )}

      {slaFeedback && (
        <div className="p-4 bg-teal-50 border border-teal-500/30 rounded-2xl flex items-center space-x-3 text-teal-700 text-xs font-medium">
          <Bell className="w-5 h-5 text-teal-700 flex-shrink-0" />
          <span>{slaFeedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Digital Certificate A1 (PFX) - Span 7 */}
        <div className="lg:col-span-7 space-y-6">
          {/* Certificate Card */}
          <div className="bg-superficie border border-borda rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-borda pb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-2xl bg-teal-500/10 text-teal-800 border border-teal-500/20">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-tinta">Certificado Digital ICP-Brasil (A1 - PFX/P12)</h2>
                  <p className="text-xs text-tinta-2">Conferencia do e-CNPJ A1 no navegador - arquivo e senha nao sao gravados</p>
                </div>
              </div>

              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
                isCertValid
                  ? 'bg-marca-suave text-marca-escura border-marca-borda'
                  : certNaoVerificado
                    ? 'bg-amber-500/10 text-amber-800 border-amber-500/30'
                    : 'bg-rose-500/10 text-rose-700 border-rose-500/30'
              }`}>
                {isCertValid
                  ? cert.status === 'EXPIRING' ? '⚠️ Conferido - vence em breve' : '✅ Conferido e dentro da validade'
                  : certNaoVerificado
                    ? '📎 Registro antigo - confira de novo'
                    : certAnexado ? '⚠️ Vencido na ultima conferencia' : '⚠️ Não conferido'}
              </span>
            </div>

            {/* Certificate Details Info Box */}
            <div className="bg-fundo border border-borda rounded-2xl p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-tinta-2 uppercase tracking-wider">Ultimo certificado conferido</span>
                  <div className="text-sm font-bold text-tinta mt-0.5 flex items-center break-all">
                    <FileCode2 className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                    {cert.file_name || 'Nenhum certificado conferido ainda'}
                  </div>
                </div>
                <span className="text-xs px-2.5 py-1 bg-superficie-2 text-tinta rounded-lg border border-borda font-mono shrink-0">
                  {cert.certificate_type}
                </span>
              </div>

              {/* Titular, emissor, serie e validade so aparecem se tiverem sido
                  LIDOS do certificado. Antes eram preenchidos no upload sem
                  abrir o arquivo, e a tela os exibia como fato. */}
              {certNaoVerificado ? (
                <div className="pt-2 border-t border-borda text-xs text-amber-700 space-y-1">
                  <p className="font-semibold text-amber-700">Registro antigo, sem conferencia do conteudo</p>
                  <p>
                    Este registro e de antes da leitura real do certificado. Selecione o
                    arquivo do e-CNPJ A1 e informe a senha abaixo para conferir titular,
                    emissor, serie e validade - a leitura acontece no seu navegador e o
                    arquivo nao e gravado.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-borda text-xs">
                  <div>
                    <span className="text-tinta-2">Titular / Subject:</span>
                    <div className="text-tinta font-medium">{cert.subject_name || '—'}</div>
                  </div>
                  <div>
                    <span className="text-tinta-2">Autoridade Certificadora:</span>
                    <div className="text-tinta font-medium">{cert.issuer_name || '—'}</div>
                  </div>
                  <div>
                    <span className="text-tinta-2">Número de Série:</span>
                    <div className="text-tinta font-mono">{cert.serial_number || '—'}</div>
                  </div>
                  <div>
                    <span className="text-tinta-2">Validade Até:</span>
                    <div className="text-tinta font-medium">
                      {cert.valid_until
                        ? `${new Date(cert.valid_until).toLocaleDateString('pt-BR')} (${cert.days_remaining} dias restantes)`
                        : '—'}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Upload PFX Drag & Drop */}
            <div 
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleFileSelect(e.dataTransfer.files[0]);
                }
              }}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition flex flex-col items-center justify-center space-y-2 cursor-pointer ${
                isDragging ? 'border-teal-400 bg-teal-50' : 'border-borda hover:border-borda bg-fundo'
              }`}
              onClick={() => {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = '.pfx,.p12';
                input.onchange = (e: any) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileSelect(e.target.files[0]);
                  }
                };
                input.click();
              }}
            >
              <div className="p-3 bg-teal-500/10 text-teal-800 rounded-full">
                <Upload className="w-6 h-6" />
              </div>
              <div className="text-sm font-semibold text-tinta">
                Clique para selecionar ou arraste o arquivo <span className="text-teal-700 font-mono font-bold">.PFX</span> ou <span className="text-teal-700 font-mono font-bold">.P12</span>
              </div>
              <p className="text-xs text-tinta-2 max-w-sm">
                e-CNPJ A1 da empresa (ou e-CPF de procurador). O arquivo fica so no seu
                navegador: nao e enviado nem gravado.
              </p>
              {certFileName && (
                <p className="text-xs font-semibold text-teal-800">Selecionado: {certFileName}</p>
              )}
            </div>


            {/* Test Password & Connection */}
            <div className="p-4 bg-fundo border border-borda rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-tinta">
                  Senha do Certificado Digital A1
                </label>
                <span className="text-[11px] text-tinta-2">Usada so nesta tela - nao e gravada</span>
              </div>

              <div className="flex items-center space-x-2">
                <div className="relative flex-1">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={certPassword}
                    onChange={(e) => setCertPassword(e.target.value)}
                    placeholder="Senha do e-CNPJ A1" autoComplete="off"
                    className="w-full bg-superficie border border-borda rounded-xl px-3.5 py-2.5 text-xs text-tinta placeholder-tinta-3 focus:outline-none focus:border-teal-500 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-tinta-2 hover:text-tinta"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isTestingCert}
                  onClick={handleConferirCertificado}
                  className="px-4 py-2.5 bg-teal-700/80 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isTestingCert ? 'animate-spin' : ''}`} />
                  <span>{isTestingCert ? 'Conferindo...' : 'Conferir certificado'}</span>
                </button>
              </div>

              {certTestResult && (
                <div className={`p-3.5 rounded-xl border text-xs flex items-start space-x-2.5 ${
                  certTestResult.success 
                    ? 'bg-marca-suave border-marca-borda text-marca-escura' 
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}>
                  {certTestResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-marca-escura flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-700 flex-shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-semibold">{certTestResult.message}</div>
                    {certTestResult.info && (
                      <div className="text-[11px] text-tinta mt-1 space-y-0.5">
                        <div>Serie: {certTestResult.info.serie}</div>
                        <div>Emissor: {certTestResult.info.emissor}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SLA & Deadlines Automatic Notifications Settings */}
          <div className="bg-superficie border border-borda rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-borda pb-3">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-2xl bg-teal-500/10 text-teal-800 border border-teal-500/20">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-tinta">Alertas Automáticos de Prazos SST (S-2220 / PGR / PCMSO)</h2>
                  <p className="text-xs text-tinta-2">Regras para disparo de notificações de exames e entregas técnicas</p>
                </div>
              </div>

              <button
                onClick={handleTriggerSlaCheck}
                className="px-3 py-1.5 bg-teal-600/20 hover:bg-teal-600/30 text-teal-800 border border-teal-500/30 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5"
              >
                <Zap className="w-3.5 h-3.5 text-teal-700" />
                <span>Auditar Prazos Agora</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-tinta flex items-center justify-between">
                  <span>Antecedência Vencimento Exame ASO (S-2220)</span>
                  <span className="text-teal-700 font-mono font-bold">{slaExamDays} dias</span>
                </label>
                <input
                  type="number"
                  min="5"
                  max="90"
                  value={slaExamDays}
                  onChange={(e) => setSlaExamDays(Number(e.target.value))}
                  className="w-full bg-fundo border border-borda rounded-xl px-3.5 py-2 text-xs text-tinta focus:outline-none focus:border-teal-500"
                />
                <p className="text-[11px] text-tinta-2">Gera alerta para agendamento de exame periódico antes da expiração.</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-tinta flex items-center justify-between">
                  <span>Antecedência Entrega Laudos (PGR / PCMSO)</span>
                  <span className="text-teal-700 font-mono font-bold">{slaDocDays} dias</span>
                </label>
                <input
                  type="number"
                  min="3"
                  max="60"
                  value={slaDocDays}
                  onChange={(e) => setSlaDocDays(Number(e.target.value))}
                  className="w-full bg-fundo border border-borda rounded-xl px-3.5 py-2 text-xs text-tinta focus:outline-none focus:border-teal-500"
                />
                <p className="text-[11px] text-tinta-2">Notifica o responsável técnico antes do estouro de SLA da Ordem de Serviço.</p>
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-borda">
              <label className="flex items-center justify-between p-3 rounded-2xl bg-fundo border border-borda cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-tinta">Transmissão Automática de Lote (Robô Watcher)</div>
                  <div className="text-[11px] text-tinta-2">Transmite automaticamente eventos válidos conforme o ASO/PGR for concluído.</div>
                </div>
                <input
                  type="checkbox"
                  checked={autoBatchTransmission}
                  onChange={(e) => setAutoBatchTransmission(e.target.checked)}
                  className="w-4 h-4 rounded text-teal-700 focus:ring-teal-500 border-borda bg-superficie"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-2xl bg-fundo border border-borda cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-tinta">Notificar RH do Cliente por WhatsApp/E-mail</div>
                  <div className="text-[11px] text-tinta-2">Envia recibo oficial e comprovante de envio ao RH da empresa cliente após retorno do Serpro.</div>
                </div>
                <input
                  type="checkbox"
                  checked={notifyRh}
                  onChange={(e) => setNotifyRh(e.target.checked)}
                  className="w-4 h-4 rounded text-teal-700 focus:ring-teal-500 border-borda bg-superficie"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Environment & Transmitter Credentials - Span 5 */}
        <div className="lg:col-span-5 space-y-6">
          {/* Environment Switcher */}
          <div className="bg-superficie border border-borda rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-3 border-b border-borda pb-3">
              <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-800 border border-amber-500/20">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-tinta">Ambiente de Destino (Governo)</h2>
                <p className="text-xs text-tinta-2">Web Service Serpro / Receita Federal do Brasil</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEnvironment('PRODUCAO')}
                className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between ${
                  environment === 'PRODUCAO'
                    ? 'bg-marca-suave border-marca-borda shadow-sm'
                    : 'bg-fundo border-borda hover:border-borda'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`w-3 h-3 rounded-full ${environment === 'PRODUCAO' ? 'bg-marca ring-4 ring-marca-escura' : 'bg-superficie-3'}`} />
                  <span className="text-[11px] font-mono text-marca-escura font-bold">tpAmb: 1</span>
                </div>
                <div className="mt-3">
                  <div className="text-xs font-bold text-tinta">Produção</div>
                  <div className="text-[11px] text-tinta-2 mt-0.5">Efeito jurídico real oficial</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setEnvironment('PRODUCAO_RESTRITA')}
                className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between ${
                  environment === 'PRODUCAO_RESTRITA'
                    ? 'bg-amber-50 border-amber-200 shadow-sm'
                    : 'bg-fundo border-borda hover:border-borda'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`w-3 h-3 rounded-full ${environment === 'PRODUCAO_RESTRITA' ? 'bg-amber-400 ring-4 ring-amber-500/20' : 'bg-superficie-3'}`} />
                  <span className="text-[11px] font-mono text-amber-700 font-bold">tpAmb: 2</span>
                </div>
                <div className="mt-3">
                  <div className="text-xs font-bold text-tinta">Produção Restrita</div>
                  <div className="text-[11px] text-tinta-2 mt-0.5">Homologação / Testes</div>
                </div>
              </button>
            </div>

            {/* Web Service URLs */}
            <div className="p-3 bg-fundo rounded-2xl border border-borda space-y-1.5 text-xs">
              <span className="text-[11px] font-semibold text-tinta-2 uppercase tracking-wider">Endpoint WSDL Oficial</span>
              <div className="text-tinta font-mono text-[11px] break-all bg-superficie p-2 rounded-lg border border-borda">
                {environment === 'PRODUCAO' 
                  ? 'https://webservices.producao.esocial.gov.br/servicos/empregador/loteeventos/WsEnviarLoteEventos.svc'
                  : 'https://webservices.producaorestrita.esocial.gov.br/servicos/empregador/loteeventos/WsEnviarLoteEventos.svc'}
              </div>
            </div>
          </div>

          {/* Software House & Transmitter Credentials */}
          <div className="bg-superficie border border-borda rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center space-x-3 border-b border-borda pb-3">
              <div className="p-2.5 rounded-2xl bg-teal-500/10 text-teal-800 border border-teal-500/20">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-tinta">Credenciais do Transmissor / Software House</h2>
                <p className="text-xs text-tinta-2">Identificação do emissor no cabeçalho dos lotes</p>
              </div>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-tinta">Tipo de Transmissor</label>
                <select
                  value={transmitterType}
                  onChange={(e: any) => setTransmitterType(e.target.value)}
                  className="w-full bg-fundo border border-borda rounded-xl px-3.5 py-2 text-tinta focus:outline-none focus:border-teal-500"
                >
                  <option value="SOFTWARE_HOUSE">Software House / Consultoria SST (Procuração Eletrônica)</option>
                  <option value="EMPREGADOR_DIRETO">Próprio Empregador (Certificado do Cliente)</option>
                  <option value="PROCURACAO_RFB">Procurador Credenciado no e-CAC RFB</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-tinta">CNPJ do Transmissor / Consultoria</label>
                <input
                  type="text"
                  value={transmitterCnpj}
                  onChange={(e) => setTransmitterCnpj(e.target.value)}
                  className="w-full bg-fundo border border-borda rounded-xl px-3.5 py-2 font-mono text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-tinta">Razão Social Software House</label>
                <input
                  type="text"
                  value={softwareHouseName}
                  onChange={(e) => setSoftwareHouseName(e.target.value)}
                  className="w-full bg-fundo border border-borda rounded-xl px-3.5 py-2 text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-tinta">Webhook de Notificação de Status (Opcional)</label>
                <input
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://api.empresa.com.br/webhooks/esocial"
                  className="w-full bg-fundo border border-borda rounded-xl px-3.5 py-2 text-tinta placeholder-tinta-3 focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
