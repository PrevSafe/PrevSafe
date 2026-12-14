'use client';

import React from 'react';
import { POSICAO_LIMITE, type Travessia } from '@/lib/limiar';

interface Props {
  travessia: Travessia;
  /** Unidade da medição, para o rótulo. */
  unidade?: string;
  /** Texto do limite como está gravado, para o title. */
  textoLimite?: string;
  className?: string;
}

/**
 * Trilho de travessia — a linguagem do "Limiar" aplicada à tela.
 *
 * O limite de tolerância é sempre a MESMA posição horizontal, em qualquer
 * linha: dois terços do trilho. Isso vale porque a medição entra como
 * percentual do próprio limite, e não no valor bruto. Duas linhas de agentes
 * diferentes passam a ser comparáveis entre si sem que ninguém precise
 * lembrar que o limite do ruído é 85 e o do benzeno é 1.
 *
 * Abaixo da linha a barra é cheia e assentada. O que atravessa muda de
 * natureza: fica oco, aberto, contornado. Essa é a única decisão formal do
 * componente, e é ela que carrega a informação.
 *
 * Cor sozinha não diz nada aqui: quem excedeu também muda de forma (cheio
 * para oco) e traz o rótulo "acima do limite". Quem não distingue verde de
 * vermelho lê a mesma coisa.
 */
export function TrilhoLimiar({ travessia, unidade, textoLimite, className = '' }: Props) {
  const { posicao, excedeu, saturou, percentual } = travessia;
  const cor = excedeu ? 'var(--color-rose-700)' : 'var(--color-emerald-700)';
  const larguraCheia = Math.min(posicao, POSICAO_LIMITE);
  const larguraOca = Math.max(0, posicao - POSICAO_LIMITE);
  const pct = percentual.toLocaleString('pt-BR', { maximumFractionDigits: 0 });

  return (
    <div className={className}>
      <div
        className="relative h-2.5 rounded-full bg-superficie-3"
        role="img"
        aria-label={
          `${pct}% do limite de tolerância` +
          (excedeu ? ', acima do limite' : ', dentro do limite') +
          (saturou ? ', fora da escala do trilho' : '') +
          (textoLimite ? `. Limite: ${textoLimite}` : '')
        }
        title={textoLimite ? `Limite de tolerância: ${textoLimite}` : undefined}
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ width: `${larguraCheia}%`, background: cor }}
        />
        {larguraOca > 0 && (
          <div
            className="absolute inset-y-0 rounded-full border-[1.4px] bg-transparent"
            style={{ left: `${POSICAO_LIMITE}%`, width: `${larguraOca}%`, borderColor: cor }}
          />
        )}
        {/* A travessia. Sempre no mesmo lugar, em toda linha da tela. */}
        <div
          className="absolute -top-1.5 -bottom-1.5 w-px bg-tinta opacity-80"
          style={{ left: `${POSICAO_LIMITE}%` }}
        />
      </div>

      {/* Uma linha so. "Fora de escala" saiu daqui porque quebrava o rotulo
          em duas linhas no cartao estreito, e a barra ja satura visivelmente
          quando passa de 150% -- quem precisa do dado tem ele no rotulo
          acessivel do trilho. */}
      <div className="flex items-baseline justify-between gap-2 mt-1.5">
        <span className={`text-[11px] font-semibold tabular-nums whitespace-nowrap ${excedeu ? 'text-rose-700' : 'text-tinta-2'}`}>
          {pct}% do limite
        </span>
        {excedeu && (
          <span className="text-[11px] font-bold tracking-[0.07em] uppercase text-rose-700 shrink-0 whitespace-nowrap">
            acima do limite
          </span>
        )}
      </div>
      {unidade && <span className="sr-only">{unidade}</span>}
    </div>
  );
}
