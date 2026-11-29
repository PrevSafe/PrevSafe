/**
 * Prepara as fotos das nao conformidades para o PDF, no navegador.
 *
 * Foto ja enviada: baixa do bucket privado e confere o hash com o registrado
 * na captura. Foto pendente: le do IndexedDB deste aparelho. Nunca lanca:
 * foto que nao pode ser lida volta ausente, e o relatorio diz isso.
 */
import type { InspecaoDeCampo } from '@/types/inspecao';
import { downloadEvidencePhoto } from '@/lib/supabaseSync';
import { reduzirParaPdf } from '@/lib/imagensParaPdf';
import { sha256Hex } from '@/lib/evidenciasFotograficas';
import { lerFoto } from '@/lib/inspecao/fotosOffline';
import { imagemDaPlaca } from '@/lib/inspecao/placas';

export interface FotoParaPdf {
  dataUrl: string;
  larguraPx: number;
  alturaPx: number;
  /** O hash do arquivo confere com o registrado na captura. */
  integra: boolean | null;
}

export async function prepararFotosDaInspecao(
  inspecao: InspecaoDeCampo,
  somenteNaoConformes = true
): Promise<Record<string, FotoParaPdf>> {
  const saida: Record<string, FotoParaPdf> = {};
  const fotos = inspecao.areas
    .filter((a) => !a.nao_se_aplica)
    .flatMap((a) => a.itens)
    .filter((it) => !somenteNaoConformes || it.situacao === 'NAO_CONFORME')
    .flatMap((it) => it.fotos || []);

  for (const foto of fotos) {
    try {
      let bytes: ArrayBuffer | null = null;
      let mime = foto.mime || 'image/jpeg';
      if (foto.storage_path) bytes = await downloadEvidencePhoto(foto.storage_path);
      if (!bytes) {
        const blob = await lerFoto(foto.id);
        if (blob) {
          bytes = await blob.arrayBuffer();
          mime = blob.type || mime;
        }
      }
      if (!bytes) continue;
      const integra = foto.sha256 ? (await sha256Hex(bytes)) === foto.sha256 : null;
      const reduzida = await reduzirParaPdf(bytes, mime);
      if (reduzida) saida[foto.id] = { dataUrl: reduzida.dataUrl, larguraPx: reduzida.larguraPx, alturaPx: reduzida.alturaPx, integra };
    } catch {
      // segue sem esta foto
    }
  }
  return saida;
}

/** Codigos das placas exigidas pelos itens nao conformes, sem repeticao. */
export function placasDasNaoConformidades(inspecao: InspecaoDeCampo): string[] {
  const codigos = inspecao.areas
    .filter((a) => !a.nao_se_aplica)
    .flatMap((a) => a.itens)
    .filter((it) => it.situacao === 'NAO_CONFORME')
    .flatMap((it) => it.placas || []);
  return Array.from(new Set(codigos));
}

/**
 * Imagens ilustrativas das placas (public/placas), convertidas para o PDF.
 * Nunca lanca: placa sem imagem sai so com codigo e texto.
 */
export async function prepararPlacas(codigos: string[]): Promise<Record<string, FotoParaPdf>> {
  const saida: Record<string, FotoParaPdf> = {};
  for (const codigo of codigos) {
    try {
      const resposta = await fetch(imagemDaPlaca(codigo));
      if (!resposta.ok) continue;
      const bytes = await resposta.arrayBuffer();
      const reduzida = await reduzirParaPdf(bytes, resposta.headers.get('content-type') || 'image/webp');
      if (reduzida) saida[codigo] = { dataUrl: reduzida.dataUrl, larguraPx: reduzida.larguraPx, alturaPx: reduzida.alturaPx, integra: null };
    } catch {
      // segue sem a imagem desta placa
    }
  }
  return saida;
}
