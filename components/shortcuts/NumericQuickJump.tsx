'use client';

import React from 'react';
import { NavigationCodeItem } from '@/lib/navigationCodes';
import { 
  Zap, 
  CornerDownLeft, 
  ArrowRight,
  Sparkles
} from 'lucide-react';

interface NumericQuickJumpIndicatorProps {
  digits: string;
  matchedItem?: NavigationCodeItem;
  countdownMs?: number;
  onConfirm?: () => void;
  onCancel?: () => void;
}

export const NumericQuickJumpIndicator: React.FC<NumericQuickJumpIndicatorProps> = ({
  digits,
  matchedItem,
  countdownMs = 1200,
  onConfirm,
  onCancel
}) => {
  if (!digits) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in fade-in zoom-in-95 duration-150">
      <div className="bg-superficie border-2 border-borda rounded-2xl shadow-sm p-3 sm:p-4 backdrop-blur-md flex items-center gap-3 sm:gap-4 max-w-md w-full">
        {/* Animated Badge with Typed Digits */}
        <div className="flex flex-col items-center justify-center bg-fundo border border-marca-escura rounded-xl px-3 sm:px-4 py-2 min-w-[72px] shadow-inner">
          <div className="flex items-center gap-1 text-[11px] text-marca-escura font-semibold uppercase tracking-wider">
            <Zap className="w-3 h-3 text-marca-escura animate-pulse" />
            <span>Código</span>
          </div>
          <span className="text-xl sm:text-2xl font-black font-mono text-tinta tracking-widest mt-0.5">
            {digits}
          </span>
        </div>

        {/* Matched Resource Details or Typing State */}
        <div className="flex-1 min-w-0">
          {matchedItem ? (
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-marca-escura bg-marca-suave px-1.5 py-0.2 rounded border border-marca-borda">
                  {matchedItem.category}
                </span>
                <span className="text-[11px] text-tinta-2">Navegando...</span>
              </div>
              <p className="text-xs sm:text-sm font-bold text-tinta truncate flex items-center gap-1.5">
                <span>{matchedItem.title}</span>
                <ArrowRight className="w-3.5 h-3.5 text-marca-escura flex-shrink-0" />
              </p>
              <p className="text-[11px] text-tinta-2 truncate">
                {matchedItem.description}
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-tinta">
                Atalho de Recurso: <span className="text-marca-escura font-mono font-bold">{digits}</span>
              </p>
              <p className="text-[11px] text-tinta-2">
                Exemplos: <strong className="text-marca-escura">100</strong> (Funcionários), <strong className="text-marca-escura">050</strong> (OS), <strong className="text-marca-escura">200</strong> (EPIs)
              </p>
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          {matchedItem ? (
            <button
              type="button"
              onClick={onConfirm}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-marca-escura hover:opacity-90 text-white text-xs font-bold shadow-md transition active:scale-95"
              title="Pressione Enter para ir imediatamente"
            >
              <span>Ir</span>
              <kbd className="font-mono text-[11px] bg-marca-suave px-1 py-0.2 rounded border border-marca-borda">↵ Enter</kbd>
            </button>
          ) : (
            <div className="text-[11px] text-tinta-2 font-mono bg-superficie-2 px-2 py-1 rounded">
              Digitando...
            </div>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="text-[11px] text-tinta-2 hover:text-tinta"
            title="Cancelar navegação"
          >
            Esc cancelar
          </button>
        </div>
      </div>
    </div>
  );
};
