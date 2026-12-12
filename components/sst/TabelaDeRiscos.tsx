'use client';

/**
 * Inventario de riscos como TABELA, para tela grande.
 *
 * O cartao continua existindo e e o que aparece no celular: la o dedo
 * precisa de alvo grande e cabe pouca linha. Aqui e o contrario -- o
 * tecnico fica o dia inteiro nesta tela e quer ver dez agentes de uma vez,
 * nao rolar cinco cartoes. Dai a densidade: fio de 1px no lugar de sombra,
 * numero tabular alinhado a direita e nenhum ornamento.
 *
 * A estrutura muda pelo tamanho da tela, nao por escolha em configuracao:
 * ninguem vai no menu escolher "layout de campo", e quem escolhesse no
 * desktop ficaria com um desktop pior.
 */

import React from 'react';
import { Edit3, Trash2 } from 'lucide-react';
import type { SSTEnvironmentalRisk } from '@/types';
import { travessiaDoRisco, POSICAO_LIMITE, ESCALA_MAXIMA } from '@/lib/limiar';
import { GFIP_QUE_ENSEJA_APOSENTADORIA } from '@/lib/catalogoDeRiscos';

interface Props {
  riscos: SSTEnvironmentalRisk[];
  aoEditar: (risco: SSTEnvironmentalRisk) => void;
  aoExcluir: (id: string) => void;
}

/** Trilho em versao de uma linha so, para caber na altura da celula. */
function TrilhoDaCelula({ risco }: { risco: SSTEnvironmentalRisk }) {
  const t = travessiaDoRisco(risco);
  if (!t) {
    return (
      <span className="text-[11px] text-tinta-3" title="Sem medição ou sem limite numérico">
        —
      </span>
    );
  }
  const largura = (Math.min(t.percentual, ESCALA_MAXIMA) / ESCALA_MAXIMA) * 100;
  return (
    <div
      className="flex items-center gap-2.5"
      role="img"
      aria-label={
        `${t.percentual.toFixed(0)}% do limite de tolerância, ` +
        `${t.excedeu ? 'acima do limite' : 'dentro do limite'}` +
        `${t.saturou ? ', fora de escala' : ''}`
      }
    >
      <div className="relative h-3 flex-1 min-w-[80px] bg-fundo border border-borda">
        {/* A barra e desenhada em DOIS trechos, e o que excede aparece como um
            segundo trecho depois da linha do limite. A primeira versao deixava
            o trecho acima do limite OCO -- copiado da prancha do PDF, onde a
            marca e grande e a forma se le. Numa barra de 12px nao se le: quem
            excedeu ficava com a barra vazia, entao o agente perigoso parecia
            mais calmo que o agente dentro do limite, bem ao contrario do que
            a barra existe para dizer. Agora a travessia se ve: o trecho cruza
            a linha e muda de tom, e nao e so a cor que separa os dois. */}
        <div
          className="absolute inset-y-0 left-0 bg-marca-borda"
          style={{ width: `${Math.min(largura, POSICAO_LIMITE)}%` }}
        />
        {t.excedeu && (
          <div
            className="absolute inset-y-0"
            style={{
              left: `${POSICAO_LIMITE}%`,
              width: `${Math.max(largura - POSICAO_LIMITE, 1.5)}%`,
              backgroundColor: '#C25A3C',
            }}
          />
        )}
        <div
          className="absolute -top-1 -bottom-1 w-px bg-tinta"
          style={{ left: `${POSICAO_LIMITE}%` }}
        />
        {/* Saturou: a ponta aberta avisa que o valor passa da escala. */}
        {t.saturou && (
          <div className="absolute -top-1 -bottom-1 right-0 w-0.5 bg-[#A33B1F]" />
        )}
      </div>
      <span
        className={`text-[11px] font-bold tabular-nums w-11 text-right ${
          t.excedeu ? 'text-[#A33B1F]' : 'text-marca-escura'
        }`}
      >
        {t.percentual.toFixed(0)}%
      </span>
    </div>
  );
}

export function TabelaDeRiscos({ riscos, aoEditar, aoExcluir }: Props) {
  return (
    <div className="border border-borda bg-superficie overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">
          Inventário de riscos do GHE: agente, intensidade medida, limite de tolerância,
          exposição contra o limite e enquadramento previdenciário
        </caption>
        <thead>
          <tr className="border-b border-borda-forte">
            {[
              ['Agente nocivo', 'min-w-[200px]'],
              ['Avaliação', ''],
              ['Medido', 'text-right'],
              ['Limite', ''],
              ['Exposição contra o limite', 'min-w-[170px]'],
              ['GFIP', ''],
              ['', 'w-20'],
            ].map(([rotulo, extra], i) => (
              <th
                key={i}
                scope="col"
                className={`px-3 py-2 text-[9.5px] font-bold uppercase tracking-wider text-tinta-3 ${extra}`}
              >
                {rotulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {riscos.map((risco) => {
            const enseja =
              risco.special_retirement_applies ||
              GFIP_QUE_ENSEJA_APOSENTADORIA.includes((risco.gfip_code || '') as never);
            return (
              <tr
                key={risco.id}
                id={`risk-row-${risco.id}`}
                className="border-b border-borda last:border-b-0 hover:bg-fundo"
              >
                <td className="px-3 py-2.5 align-middle">
                  <span className="block text-[13px] font-semibold text-tinta leading-tight">
                    {risco.agent_name}
                  </span>
                  <span className="block text-[10.5px] text-tinta-3 mt-0.5">
                    {risco.risk_category}
                    {risco.risk_code_table_24 ? ` · Tabela 24: ${risco.risk_code_table_24}` : ''}
                  </span>
                </td>
                <td className="px-3 py-2.5 align-middle text-[11.5px] text-tinta-2">
                  {risco.evaluation_type}
                </td>
                <td className="px-3 py-2.5 align-middle text-right text-[12.5px] font-semibold text-tinta tabular-nums whitespace-nowrap">
                  {risco.measured_value
                    ? `${risco.measured_value} ${risco.measurement_unit || ''}`.trim()
                    : <span className="text-tinta-3 font-normal">—</span>}
                </td>
                <td className="px-3 py-2.5 align-middle text-[11.5px] text-tinta-2 tabular-nums">
                  {risco.tolerance_limit || <span className="text-tinta-3">—</span>}
                </td>
                <td className="px-3 py-2.5 align-middle">
                  <TrilhoDaCelula risco={risco} />
                </td>
                <td className="px-3 py-2.5 align-middle">
                  <span className="block text-[11.5px] font-mono text-tinta tabular-nums">
                    {risco.gfip_code || <span className="font-sans text-amber-700">—</span>}
                  </span>
                  <span className="block text-[10px] font-semibold mt-0.5">
                    {enseja ? (
                      <span className="text-rose-700">Aposentadoria especial</span>
                    ) : risco.gfip_code ? (
                      <span className="text-marca-escura">Sem aposentadoria</span>
                    ) : (
                      <span className="text-amber-700">não informado</span>
                    )}
                  </span>
                </td>
                <td className="px-3 py-2.5 align-middle">
                  <div className="flex items-center justify-end gap-0.5">
                    <button
                      type="button"
                      onClick={() => aoEditar(risco)}
                      aria-label={`Editar ${risco.agent_name}`}
                      className="p-2 text-tinta-2 hover:text-teal-700 hover:bg-superficie-2 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => aoExcluir(risco.id)}
                      aria-label={`Excluir ${risco.agent_name}`}
                      className="p-2 text-tinta-2 hover:text-rose-700 hover:bg-superficie-2 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
