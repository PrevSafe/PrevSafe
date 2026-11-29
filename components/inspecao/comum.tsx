'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { createEvidenceSignedUrl } from '@/lib/supabaseSync';
import { lerFoto } from '@/lib/inspecao/fotosOffline';
import type { FotoDaInspecao, SituacaoDoItem } from '@/types/inspecao';
import { ImageOff, Loader2 } from 'lucide-react';

export const CLASSE_CAMPO = 'w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta text-sm';
export const CLASSE_ROTULO = 'block text-xs text-tinta-2 font-semibold mb-1';
export const CLASSE_CARTAO = 'bg-superficie border border-borda rounded-2xl';
export const CLASSE_BOTAO_PRIMARIO =
  'bg-marca-escura text-white px-4 py-2 font-bold rounded-lg shadow-sm transition-all flex items-center justify-center gap-1.5 text-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed';
export const CLASSE_BOTAO_SECUNDARIO =
  'px-3 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta font-semibold rounded-lg text-sm border border-borda flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed';

export const ROTULO_DA_SITUACAO: Record<SituacaoDoItem, string> = {
  NAO_AVALIADO: 'Não avaliado',
  CONFORME: 'Conforme',
  NAO_CONFORME: 'Não conforme',
  NAO_SE_APLICA: 'Não se aplica',
};

/** Estado da conexao do navegador, atualizado nos eventos online/offline. */
function assinarConexao(avisar: () => void) {
  window.addEventListener('online', avisar);
  window.addEventListener('offline', avisar);
  return () => {
    window.removeEventListener('online', avisar);
    window.removeEventListener('offline', avisar);
  };
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    assinarConexao,
    () => navigator.onLine,
    () => true
  );
}

/**
 * Campo de texto que so grava ao sair dele. Gravar a cada tecla reescreveria
 * a inspecao inteira no cache e no envio a cada letra digitada no celular.
 */
export function CampoTexto({
  valor,
  aoSalvar,
  multilinha = false,
  placeholder,
  tipo = 'text',
  className,
  rotulo,
  linhas = 3,
}: {
  valor: string | number | undefined;
  aoSalvar: (v: string) => void;
  multilinha?: boolean;
  placeholder?: string;
  tipo?: 'text' | 'number' | 'date';
  className?: string;
  rotulo?: string;
  linhas?: number;
}) {
  const comoTexto = valor === undefined || valor === null ? '' : String(valor);
  const [local, setLocal] = useState(comoTexto);
  // Valor mudou por fora (outro campo, outro aparelho): o campo acompanha.
  const [anterior, setAnterior] = useState(comoTexto);
  if (comoTexto !== anterior) {
    setAnterior(comoTexto);
    setLocal(comoTexto);
  }
  const salvar = () => {
    const atual = valor === undefined || valor === null ? '' : String(valor);
    if (local !== atual) aoSalvar(local);
  };
  const classe = className || CLASSE_CAMPO;
  const campo = multilinha ? (
    <textarea
      value={local}
      rows={linhas}
      placeholder={placeholder}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={salvar}
      className={classe}
    />
  ) : (
    <input
      type={tipo}
      inputMode={tipo === 'number' ? 'decimal' : undefined}
      value={local}
      placeholder={placeholder}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={salvar}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
      }}
      className={classe}
    />
  );
  if (!rotulo) return campo;
  return (
    <label className="block">
      <span className={CLASSE_ROTULO}>{rotulo}</span>
      {campo}
    </label>
  );
}

/**
 * Miniatura de uma foto da inspecao: do aparelho, se ainda pendente; do
 * bucket privado por URL assinada, se ja enviada.
 */
export function FotoMiniatura({ foto, className, aoClicar }: { foto: FotoDaInspecao; className?: string; aoClicar?: (url: string) => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    let ativo = true;
    let objectUrl: string | null = null;
    (async () => {
      if (foto.pendente_envio || !foto.storage_path) {
        const blob = await lerFoto(foto.id);
        if (!ativo) return;
        if (blob) {
          objectUrl = URL.createObjectURL(blob);
          setUrl(objectUrl);
          return;
        }
      }
      if (foto.storage_path) {
        const assinada = await createEvidenceSignedUrl(foto.storage_path);
        if (!ativo) return;
        if (assinada) {
          setUrl(assinada);
          return;
        }
      }
      if (ativo) setFalhou(true);
    })();
    return () => {
      ativo = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [foto.id, foto.pendente_envio, foto.storage_path]);

  const classe = className || 'w-20 h-20';
  if (falhou) {
    return (
      <div className={`${classe} rounded-lg bg-superficie-3 border border-borda flex flex-col items-center justify-center text-[10px] text-tinta-2 text-center p-1`}>
        <ImageOff className="w-4 h-4 mb-0.5" />
        {foto.pendente_envio ? 'Em outro aparelho' : 'Indisponível offline'}
      </div>
    );
  }
  if (!url) {
    return (
      <div className={`${classe} rounded-lg bg-superficie-3 border border-borda flex items-center justify-center`}>
        <Loader2 className="w-4 h-4 animate-spin text-tinta-2" />
      </div>
    );
  }
  return (
    <button type="button" onClick={() => aoClicar?.(url)} className={`${classe} rounded-lg overflow-hidden border border-borda bg-superficie-3 shrink-0`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={foto.legenda || 'Foto da inspeção'} className="w-full h-full object-cover" />
    </button>
  );
}

export function Modal({
  titulo,
  aoFechar,
  children,
  largura = '44rem',
}: {
  titulo: React.ReactNode;
  aoFechar: () => void;
  children: React.ReactNode;
  largura?: string;
}) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoFechar();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [aoFechar]);
  return (
    <div className="fixed inset-0 bg-fundo/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
      <div
        className="bg-superficie border border-borda rounded-t-2xl sm:rounded-2xl w-full p-5 space-y-4 shadow-sm max-h-[92vh] overflow-y-auto"
        style={{ maxWidth: largura }}
      >
        <div className="flex items-center justify-between border-b border-borda pb-3 gap-3">
          <h3 className="text-base font-bold text-tinta flex items-center gap-2">{titulo}</h3>
          <button type="button" onClick={aoFechar} className="text-tinta-2 hover:text-tinta text-sm font-bold">
            Fechar
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Numero digitado no padrao brasileiro ("1.234,56") ou americano ("1234.56"). */
export function lerNumero(texto: string): number | undefined {
  const limpo = String(texto || '').trim().replace(/[R$\s]/g, '');
  if (!limpo) return undefined;
  const normalizado = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
  const n = Number(normalizado);
  return Number.isFinite(n) ? n : undefined;
}
