'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { CheckCircle2, XCircle, Clock, Loader2, ShieldCheck } from 'lucide-react';

/**
 * Pagina publica da proposta (CRM-3): destino do link enviado ao cliente.
 * Sem login - quem tem o link ve esta proposta e pode aceitar ou recusar
 * com assinatura eletronica simples (Lei 14.063/2020, art. 4o, I).
 */

interface PropostaPublica {
  numero: string;
  titulo: string;
  descricao: string;
  cliente: string;
  organizacao: string;
  itens: Array<{ servico: string; descricao: string; quantidade: number; preco_unitario: number; desconto: number; total: number }>;
  subtotal: number;
  desconto: number;
  total: number;
  pagamento: string[];
  validade: string;
  status: string;
  decisao: { acao: string; nome: string; em: string; hash_conteudo: string | null; hash_assinatura: string | null } | null;
  contrato_numero: string | null;
}

const moeda = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataHora = (v?: string | null) => {
  if (!v) return '—';
  const d = new Date(v);
  return isNaN(d.getTime()) ? '—' : d.toLocaleString('pt-BR');
};
const data = (v?: string | null) => {
  if (!v) return '—';
  const d = new Date(v);
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR');
};

export default function PropostaPublicaPage() {
  const params = useParams();
  const token = String(params?.token || '');
  const [proposta, setProposta] = useState<PropostaPublica | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [nome, setNome] = useState('');
  const [documento, setDocumento] = useState('');
  const [cargo, setCargo] = useState('');
  const [email, setEmail] = useState('');
  const [motivo, setMotivo] = useState('');
  const [aceite, setAceite] = useState(false);
  const [modo, setModo] = useState<'aceitar' | 'recusar'>('aceitar');

  const chamar = useCallback(async (acao: string, extra: Record<string, unknown> = {}) => {
    const res = await fetch('/api/proposta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, acao, ...extra }),
    });
    const json = await res.json().catch(() => ({}));
    if (json.proposta) setProposta(json.proposta as PropostaPublica);
    if (!res.ok || !json.ok) throw new Error(json.message || 'Não foi possível concluir.');
    return json;
  }, [token]);

  useEffect(() => {
    chamar('view')
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, [chamar]);

  const decidir = async () => {
    setEnviando(true);
    setErro(null);
    try {
      await chamar(modo === 'aceitar' ? 'accept' : 'reject', {
        nome, documento, cargo, email, motivo, aceite,
      });
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  };

  if (carregando) {
    return (
      <main className="min-h-screen bg-fundo text-tinta flex items-center justify-center p-6">
        <p className="flex items-center gap-2 text-sm"><Loader2 className="w-5 h-5 animate-spin" /> Abrindo sua proposta…</p>
      </main>
    );
  }

  if (!proposta) {
    return (
      <main className="min-h-screen bg-fundo text-tinta flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-superficie border border-borda rounded-3xl p-6 text-center space-y-2">
          <XCircle className="w-10 h-10 mx-auto text-rose-600" />
          <h1 className="font-bold">Proposta não disponível</h1>
          <p className="text-sm text-tinta-2">{erro || 'Link inválido ou revogado. Peça um novo link a quem enviou a proposta.'}</p>
        </div>
      </main>
    );
  }

  const decidida = proposta.status === 'APPROVED' || proposta.status === 'REJECTED';
  const expirada = proposta.status === 'EXPIRED';

  return (
    <main className="min-h-screen bg-fundo text-tinta p-4 sm:p-8">
      <div className="max-w-3xl mx-auto space-y-5">
        <header className="bg-superficie border border-borda rounded-3xl p-6 space-y-1">
          <p className="text-xs font-bold uppercase tracking-wide text-marca-escura">{proposta.organizacao}</p>
          <h1 className="text-xl font-bold">Proposta {proposta.numero} — {proposta.titulo}</h1>
          {proposta.cliente && <p className="text-sm text-tinta-2">Para: {proposta.cliente}</p>}
          <p className="text-sm text-tinta-2 flex items-center gap-1.5">
            <Clock className="w-4 h-4" /> Validade: {data(proposta.validade)}
          </p>
          {proposta.descricao && <p className="text-sm pt-2 whitespace-pre-line">{proposta.descricao}</p>}
        </header>

        <section className="bg-superficie border border-borda rounded-3xl p-6 space-y-3">
          <h2 className="font-bold">Serviços</h2>
          {proposta.itens.map((it, i) => (
            <div key={i} className="flex justify-between gap-4 border-b border-borda pb-3 last:border-0 last:pb-0">
              <div>
                <p className="text-sm font-semibold">{it.servico}</p>
                {it.descricao && <p className="text-xs text-tinta-2 whitespace-pre-line">{it.descricao}</p>}
                <p className="text-xs text-tinta-2">{it.quantidade} × {moeda(it.preco_unitario)}{it.desconto > 0 ? ` − desconto de ${moeda(it.desconto)}` : ''}</p>
              </div>
              <p className="font-mono text-sm font-bold whitespace-nowrap">{moeda(it.total)}</p>
            </div>
          ))}
          <div className="pt-2 space-y-1 text-sm">
            <p className="flex justify-between"><span>Subtotal</span><span className="font-mono">{moeda(proposta.subtotal)}</span></p>
            {proposta.desconto > 0 && (
              <p className="flex justify-between"><span>Desconto</span><span className="font-mono">− {moeda(proposta.desconto)}</span></p>
            )}
            <p className="flex justify-between text-base font-bold border-t border-borda pt-2">
              <span>Valor total</span><span className="font-mono text-marca-escura">{moeda(proposta.total)}</span>
            </p>
          </div>
          {proposta.pagamento.length > 0 && (
            <div className="text-sm pt-2">
              <p className="font-semibold">Forma de pagamento</p>
              {proposta.pagamento.map((linha, i) => <p key={i} className="text-tinta-2">• {linha}</p>)}
            </div>
          )}
        </section>

        {decidida && proposta.decisao ? (
          <section className="bg-superficie border border-borda rounded-3xl p-6 space-y-2 text-center">
            {proposta.status === 'APPROVED'
              ? <CheckCircle2 className="w-12 h-12 mx-auto text-teal-700" />
              : <XCircle className="w-12 h-12 mx-auto text-rose-600" />}
            <h2 className="font-bold text-lg">
              {proposta.status === 'APPROVED' ? 'Proposta aceita' : 'Proposta recusada'}
            </h2>
            <p className="text-sm text-tinta-2">
              Registrado por {proposta.decisao.nome} em {dataHora(proposta.decisao.em)}.
            </p>
            {proposta.contrato_numero && (
              <p className="text-sm">Contrato {proposta.contrato_numero} gerado para revisão e assinatura.</p>
            )}
            {proposta.decisao.hash_assinatura && (
              <p className="text-[11px] text-tinta-2 break-all flex items-start gap-1.5 text-left">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  Assinatura eletrônica simples (Lei 14.063/2020, art. 4º, I). Código de verificação SHA-256: {proposta.decisao.hash_assinatura}
                </span>
              </p>
            )}
          </section>
        ) : expirada ? (
          <section className="bg-superficie border border-borda rounded-3xl p-6 text-center space-y-2">
            <Clock className="w-10 h-10 mx-auto text-amber-600" />
            <h2 className="font-bold">Esta proposta venceu</h2>
            <p className="text-sm text-tinta-2">Peça uma nova proposta a quem a enviou.</p>
          </section>
        ) : (
          <section className="bg-superficie border border-borda rounded-3xl p-6 space-y-4">
            <h2 className="font-bold">Sua decisão</h2>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setModo('aceitar')}
                className={`p-3 rounded-2xl border text-sm font-bold ${modo === 'aceitar' ? 'bg-teal-700 text-white border-teal-700' : 'border-borda'}`}>
                Aceitar proposta
              </button>
              <button type="button" onClick={() => setModo('recusar')}
                className={`p-3 rounded-2xl border text-sm font-bold ${modo === 'recusar' ? 'bg-rose-600 text-white border-rose-600' : 'border-borda'}`}>
                Recusar
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <label className="block">Nome completo *
                <input value={nome} onChange={(e) => setNome(e.target.value)} className="mt-1 w-full px-3 py-2 bg-fundo border border-borda rounded-xl" autoComplete="name" />
              </label>
              <label className="block">CPF ou CNPJ
                <input value={documento} onChange={(e) => setDocumento(e.target.value)} className="mt-1 w-full px-3 py-2 bg-fundo border border-borda rounded-xl" inputMode="numeric" />
              </label>
              <label className="block">Cargo
                <input value={cargo} onChange={(e) => setCargo(e.target.value)} className="mt-1 w-full px-3 py-2 bg-fundo border border-borda rounded-xl" />
              </label>
              <label className="block">E-mail
                <input value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full px-3 py-2 bg-fundo border border-borda rounded-xl" type="email" autoComplete="email" />
              </label>
            </div>
            {modo === 'recusar' && (
              <label className="block text-sm">Motivo da recusa (opcional)
                <textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={3}
                  className="mt-1 w-full px-3 py-2 bg-fundo border border-borda rounded-xl" />
              </label>
            )}
            {modo === 'aceitar' && (
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-1" />
                <span>
                  Aceito esta proposta nos valores e condições acima. Entendo que este aceite é uma
                  assinatura eletrônica simples (Lei 14.063/2020, art. 4º, I), registrada com data,
                  hora e código de verificação do conteúdo, e que o contrato será gerado para revisão e assinatura.
                </span>
              </label>
            )}
            {erro && <p className="text-sm text-rose-700">{erro}</p>}
            <button type="button" disabled={enviando} onClick={decidir}
              className={`w-full p-3.5 rounded-2xl text-white font-bold text-sm disabled:opacity-60 ${modo === 'aceitar' ? 'bg-teal-700' : 'bg-rose-600'}`}>
              {enviando ? 'Registrando…' : modo === 'aceitar' ? 'Assinar e aceitar' : 'Registrar recusa'}
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
