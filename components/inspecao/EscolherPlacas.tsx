'use client';

import React, { useState } from 'react';
import { CATEGORIAS_DE_PLACA, PLACAS, imagemDaPlaca } from '@/lib/inspecao/placas';
import { CLASSE_BOTAO_PRIMARIO, CLASSE_BOTAO_SECUNDARIO, CLASSE_CAMPO, Modal } from '@/components/inspecao/comum';

/** Catalogo de placas por categoria, com marcacao multipla. */
export function EscolherPlacasModal({
  selecionadas,
  aoFechar,
  aoSalvar,
}: {
  selecionadas: string[];
  aoFechar: () => void;
  aoSalvar: (codigos: string[]) => void;
}) {
  const [marcadas, setMarcadas] = useState<string[]>(selecionadas);
  const [busca, setBusca] = useState('');
  const termo = busca.trim().toLowerCase();
  const alternar = (codigo: string) =>
    setMarcadas((m) => (m.includes(codigo) ? m.filter((c) => c !== codigo) : [...m, codigo]));
  return (
    <Modal titulo="Placas de sinalização do item" aoFechar={aoFechar} largura="44rem">
      <div className="space-y-3">
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por código ou texto da placa" className={CLASSE_CAMPO} />
        <div className="max-h-[55vh] overflow-y-auto space-y-4 pr-1">
          {CATEGORIAS_DE_PLACA.map((cat) => {
            const daCategoria = PLACAS.filter(
              (p) => p.categoria === cat && (!termo || p.codigo.toLowerCase().includes(termo) || p.titulo.toLowerCase().includes(termo))
            );
            if (daCategoria.length === 0) return null;
            return (
              <div key={cat}>
                <p className="text-xs font-bold text-tinta mb-1.5">{cat}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {daCategoria.map((p) => {
                    const ativa = marcadas.includes(p.codigo);
                    return (
                      <button
                        key={p.codigo}
                        type="button"
                        onClick={() => alternar(p.codigo)}
                        aria-pressed={ativa}
                        className={`flex items-center gap-2 rounded-lg border p-1.5 text-left ${ativa ? 'border-petroleo bg-marca-suave ring-1 ring-petroleo' : 'border-borda bg-superficie'}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={imagemDaPlaca(p.codigo)} alt="" className="w-10 h-10 object-contain shrink-0" loading="lazy" />
                        <span className="min-w-0">
                          <span className="block text-[11px] font-bold text-tinta">
                            {ativa ? '✓ ' : ''}
                            {p.codigo}
                          </span>
                          <span className="block text-[10px] text-tinta-2 leading-tight line-clamp-2">{p.titulo}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={aoFechar} className={CLASSE_BOTAO_SECUNDARIO}>
            Cancelar
          </button>
          <button type="button" onClick={() => aoSalvar(marcadas)} className={CLASSE_BOTAO_PRIMARIO}>
            Salvar ({marcadas.length})
          </button>
        </div>
      </div>
    </Modal>
  );
}
