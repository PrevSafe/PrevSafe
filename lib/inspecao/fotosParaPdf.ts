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
