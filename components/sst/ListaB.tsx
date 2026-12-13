'use client';

/**
 * Lista de registros no modelo B, usada pelas abas da tela 100 e pela 230.
 *
 * Existe para que as quinze abas falem a mesma lingua. Convertidas uma a
 * uma, cada tabela virava um cartao com o seu proprio tamanho de fonte,
 * o seu proprio espacamento e o seu proprio jeito de mostrar quando algo
 * falta -- quinze variacoes do mesmo cartao. Aqui a aba descreve QUAIS sao
 * os campos; como eles sao desenhados e decidido num lugar so.
 *
 * O modelo B e para o dedo e para o sol: alvo de 44px, tipo pesado,
 * contraste alto. Cabe menos registro por tela que uma tabela, e e esse
 * o acordo.
 */

import React from 'react';
import { Edit3, Trash2 } from 'lucide-react';

export interface CampoB<T> {
  /** Rotulo curto, em caixa alta. */
  rotulo: string;
  /** O que mostrar. Devolver null faz o campo sumir do cartao. */
  valor: (registro: T) => React.ReactNode;
  /** Ocupa a largura toda da grade, para texto longo. */
  largo?: boolean;
}

export interface AcaoB<T> {
  rotulo: string;
  icone: React.ComponentType<{ className?: string }>;
  aoClicar: (registro: T) => void;
  tom?: 'neutro' | 'perigo';
  /** Sem isto a acao aparece sempre. Serve para o caso de "Assinar", que
   *  nao faz sentido num registro ja assinado. */
  visivel?: (registro: T) => boolean;
}

interface Props<T> {
  registros: T[];
  chave: (registro: T) => string;
  /** Primeira linha do cartao, em destaque. */
  titulo: (registro: T) => React.ReactNode;
  /** Linha fina sob o titulo: codigo, TAG, classificacao. */
  subtitulo?: (registro: T) => React.ReactNode;
  /** Etiqueta no canto, para estado (vencido, pendente, ativo). */
  etiqueta?: (registro: T) => { texto: string; tom: 'ok' | 'atencao' | 'erro' | 'neutro' } | null;
  campos: CampoB<T>[];
  acoes?: AcaoB<T>[];
  /** Mensagem de lista vazia. */
  vazio?: React.ReactNode;
  idDaLista?: string;
  /** Id do cartao no DOM, para quem ja tinha ancora por registro. */
  idDoCartao?: (registro: T) => string;
  /** Selecao em massa. Sem isto, nao aparece caixa de marcar. */
  selecao?: {
    selecionados: string[];
    aoAlternar: (id: string) => void;
    /** Rotulo acessivel da caixa, por registro. */
    rotulo: (registro: T) => string;
  };
}

const TONS = {
  ok:       'bg-marca-suave text-marca-escura border-marca-borda',
  atencao:  'bg-amber-50 text-amber-800 border-amber-300',
  erro:     'bg-rose-50 text-rose-800 border-rose-300',
  neutro:   'bg-fundo text-tinta-2 border-borda-forte',
} as const;

export function ListaB<T>({
  registros, chave, titulo, subtitulo, etiqueta, campos, acoes, vazio, idDaLista,
  idDoCartao, selecao,
}: Props<T>) {
  if (registros.length === 0 && vazio) {
    return <div className="text-center py-10 text-sm text-tinta-2">{vazio}</div>;
  }

  return (
    <div className="space-y-3" id={idDaLista}>
      {registros.map((r) => {
        const id = chave(r);
        const marcado = selecao ? selecao.selecionados.includes(id) : false;
        const et = etiqueta?.(r) ?? null;
        const acoesVisiveis = (acoes ?? []).filter((a) => !a.visivel || a.visivel(r));
        const visiveis = campos
          .map((c) => ({ ...c, conteudo: c.valor(r) }))
          .filter((c) => c.conteudo !== null && c.conteudo !== undefined && c.conteudo !== '');

        return (
          <article
            key={id}
            id={idDoCartao?.(r)}
            className={`border-2 rounded-xl p-4 transition-colors ${
              marcado
                ? 'bg-marca-suave border-marca-borda'
                : 'bg-superficie border-borda hover:border-borda-forte'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              {selecao && (
                /* 44px de alvo em volta da caixa: a caixa em si tem 20px e
                   no celular seria impossivel acertar. */
                <label className="flex items-center justify-center p-3 -m-1 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={marcado}
                    onChange={() => selecao.aoAlternar(id)}
                    aria-label={selecao.rotulo(r)}
                    className="w-5 h-5 rounded border-2 border-borda-forte text-marca-escura focus:ring-0"
                  />
                </label>
              )}
              <div className="min-w-0 flex-1">
                <h4 className="text-[15px] font-bold text-tinta leading-tight">{titulo(r)}</h4>
                {subtitulo && (
                  <p className="text-[11.5px] text-tinta-2 mt-1 leading-tight">{subtitulo(r)}</p>
                )}
              </div>
              {et && (
                <span
                  className={`shrink-0 text-[10.5px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-md border ${TONS[et.tom]}`}
                >
                  {et.texto}
                </span>
              )}
            </div>

            {/* Fluxo, nao grade de colunas iguais. Com grade, tres campos
                curtos num monitor largo deixavam a terceira coluna vazia e o
                cartao ficava com metade da largura em branco. Aqui cada campo
                ocupa o que precisa e os demais vem ao lado. */}
            {visiveis.length > 0 && (
              <dl className="flex flex-wrap gap-x-10 gap-y-3 mt-4">
                {visiveis.map((c) => (
                  <div key={c.rotulo} className={c.largo ? 'w-full' : 'min-w-[8rem] max-w-full'}>
                    <dt className="text-[9.5px] font-bold uppercase tracking-wider text-tinta-3">
                      {c.rotulo}
                    </dt>
                    <dd className="text-[13.5px] text-tinta mt-0.5 leading-snug">{c.conteudo}</dd>
                  </div>
                ))}
              </dl>
            )}

            {/* flex-wrap: com quatro acoes, a fileira nao cabia em 390px e
                transbordava o cartao pela ESQUERDA -- "Kit admissional" saia
                da tela, sem como alcancar. Agora quebra linha. */}
            {acoesVisiveis.length > 0 && (
              <div className="flex flex-wrap items-center justify-end gap-2 mt-4 pt-3 border-t border-borda">
                {acoesVisiveis.map((a) => {
                  const Icone = a.icone;
                  const perigo = a.tom === 'perigo';
                  return (
                    <button
                      key={a.rotulo}
                      type="button"
                      onClick={() => a.aoClicar(r)}
                      /* 44px de alvo: p-3 com icone de 20px. O modelo B
                         nasceu para ser usado de luva, no sol. */
                      className={`flex items-center gap-2 p-3 rounded-lg border-2 text-[13px] font-bold transition-colors ${
                        perigo
                          ? 'border-rose-200 text-rose-700 hover:bg-rose-50 hover:border-rose-300'
                          : 'border-borda text-tinta-2 hover:bg-fundo hover:border-borda-forte hover:text-tinta'
                      }`}
                    >
                      <Icone className="w-5 h-5" />
                      <span>{a.rotulo}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

/** Atalhos para as duas acoes que quase toda aba tem. */
export const acaoEditar = <T,>(aoClicar: (r: T) => void): AcaoB<T> =>
  ({ rotulo: 'Editar', icone: Edit3, aoClicar, tom: 'neutro' });

export const acaoExcluir = <T,>(aoClicar: (r: T) => void): AcaoB<T> =>
  ({ rotulo: 'Excluir', icone: Trash2, aoClicar, tom: 'perigo' });
