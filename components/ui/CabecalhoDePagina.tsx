'use client';

import React from 'react';

/**
 * Cabecalho de pagina do sistema.
 *
 * Antes cada tela montava o proprio cabecalho e cinco delas divergiam: uma com
 * o eyebrow em caixa alta de 10px, outra com 10.5px, uma com o titulo em 24px
 * e outra em 26px, acoes a direita em tres alturas diferentes. O usuario
 * aprende um lugar para olhar e ele muda de tela para tela.
 *
 * A ordem e sempre a mesma: de onde vim (eyebrow), onde estou (titulo), o que
 * estou vendo (subtitulo com o recorte: empresa, periodo), e as acoes a
 * direita. Tela que nao tem acao passa sem elas.
 */
export function CabecalhoDePagina({
  eyebrow,
  titulo,
  subtitulo,
  acoes,
  children,
}: {
  eyebrow?: React.ReactNode;
  titulo: React.ReactNode;
  subtitulo?: React.ReactNode;
  acoes?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && (
          <div className="text-[11px] font-bold uppercase tracking-[0.11em] text-tinta-3">
            {eyebrow}
          </div>
        )}
        <h1 className="font-titulo text-[24px] sm:text-[26px] font-bold tracking-tight text-tinta mt-1">
          {titulo}
        </h1>
        {subtitulo && (
          <p className="text-[13px] text-tinta-2 mt-1 max-w-[70ch]">{subtitulo}</p>
        )}
        {children}
      </div>
      {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
    </div>
  );
}

/**
 * Botao do sistema, em tres variantes e uma altura.
 *
 * 40px de altura minima em todos: 32px e o que o menu do topo tinha e ficava
 * abaixo do alvo de toque recomendado (44px) no celular.
 */
export function Botao({
  children,
  variante = 'secundario',
  icone: Icone,
  onClick,
  type = 'button',
  id,
  title,
  className = '',
  desabilitado,
}: {
  children: React.ReactNode;
  variante?: 'primario' | 'secundario' | 'fantasma';
  icone?: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
  type?: 'button' | 'submit';
  id?: string;
  title?: string;
  className?: string;
  desabilitado?: boolean;
}) {
  const base =
    'inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl text-[13px] font-semibold transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-escura focus-visible:ring-offset-2 focus-visible:ring-offset-fundo disabled:opacity-50 disabled:cursor-not-allowed';
  const variantes = {
    primario: 'bg-marca-escura text-white hover:brightness-110 shadow-sm',
    secundario: 'bg-superficie text-tinta border border-borda hover:bg-superficie-2 hover:border-borda-forte',
    fantasma: 'bg-transparent text-tinta-2 hover:bg-superficie-3 hover:text-tinta',
  } as const;

  return (
    <button
      type={type}
      id={id}
      title={title}
      onClick={onClick}
      disabled={desabilitado}
      className={`${base} ${variantes[variante]} ${className}`}
    >
      {Icone && <Icone className="w-4 h-4 flex-shrink-0" />}
      {children}
    </button>
  );
}

/**
 * Etiqueta de estado.
 *
 * A cor e o significado, e nao muda de tela para tela: verde e concluido,
 * teal e informacao/aguardando terceiro, ambar e atencao, rosa e atraso ou
 * erro, cinza e o que ainda nao começou. Antes a mesma OS "Em execucao"
 * aparecia azul no painel, teal na lista e cinza no monitor.
 */
export type TomDeEstado = 'ok' | 'info' | 'atencao' | 'atraso' | 'neutro';

const TONS: Record<TomDeEstado, string> = {
  ok: 'bg-marca-suave text-marca-escura border-marca-borda',
  info: 'bg-teal-50 text-teal-800 border-teal-200',
  atencao: 'bg-amber-50 text-amber-800 border-amber-200',
  atraso: 'bg-rose-50 text-rose-700 border-rose-200',
  neutro: 'bg-superficie-2 text-tinta-2 border-borda',
};

export function Estado({
  children,
  tom = 'neutro',
  ponto = true,
  title,
}: {
  children: React.ReactNode;
  tom?: TomDeEstado;
  ponto?: boolean;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full border text-[11px] font-bold whitespace-nowrap ${TONS[tom]}`}
    >
      {ponto && <span className="w-1.5 h-1.5 rounded-full bg-current flex-shrink-0" aria-hidden="true" />}
      {children}
    </span>
  );
}

/** Anel de contagem usado na faixa de excecoes e nos chips de filtro. */
export function Contagem({
  children,
  tom = 'neutro',
}: {
  children: React.ReactNode;
  tom?: TomDeEstado;
}) {
  const cores = {
    ok: 'text-marca-escura',
    info: 'text-teal-700',
    atencao: 'text-amber-700',
    atraso: 'text-rose-700',
    neutro: 'text-tinta',
  } as const;
  return (
    <span className={`font-titulo text-[26px] leading-none font-bold tabular-nums ${cores[tom]}`}>
      {children}
    </span>
  );
}
