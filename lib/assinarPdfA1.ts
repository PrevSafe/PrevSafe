/**
 * Assinatura qualificada ICP-Brasil de PDF (PAdES basico, subfiltro
 * ETSI.CAdES.detached) com certificado A1, inteiramente no navegador.
 *
 * O .pfx e a senha nunca saem da maquina de quem assina: sem upload, sem
 * gravacao, sem log. As bibliotecas (@signpdf, pdf-lib, node-forge via
 * signer-p12) entram por import dinamico, so no clique de assinar.
 *
 * Limite declarado: sem carimbo do tempo (ACT/TSA) nesta etapa, a data da
 * assinatura e o relogio do computador de quem assina. A assinatura prova
 * autoria e integridade; a data nao e oponivel a terceiros sem carimbo.
 * A conferencia oficial e o VALIDAR do ITI (validar.iti.gov.br).
 *
 * Selo visual: nome, data/hora e "assinado digitalmente ICP-Brasil" - sem
 * CPF exposto. Nos metadados do certificado o CPF permanece, porque e do
 * padrao ICP-Brasil e e o que o validador confere; ocultar ali quebraria a
 * assinatura.
 */
import type { CertificadoA1Info } from './certificadoA1';

export async function assinarPdfComA1(params: {
  pdfBytes: Uint8Array;
  certificadoBytes: Uint8Array;
  senha: string;
  info: CertificadoA1Info;
  motivo: string;
}): Promise<Uint8Array> {
  const { pdfBytes, certificadoBytes, senha, info, motivo } = params;

  // @signpdf usa Buffer (Node). O polyfill entra antes dele, so aqui.
  const g = globalThis as any;
  if (typeof g.Buffer === 'undefined') {
    g.Buffer = (await import('buffer')).Buffer;
  }

  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const { pdflibAddPlaceholder } = await import('@signpdf/placeholder-pdf-lib');
  const { P12Signer } = await import('@signpdf/signer-p12');
  const { SignPdf } = await import('@signpdf/signpdf');

  const agora = new Date();
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const paginas = pdfDoc.getPages();
  const ultima = paginas[paginas.length - 1];
  const { width } = ultima.getSize();
  const fonte = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fonteNegrito = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Selo discreto no rodape da ultima pagina, sem CPF.
  const seloLargura = Math.min(340, width - 72);
  const seloX = 36;
  const seloY = 30;
  const seloAltura = 42;
  ultima.drawRectangle({
    x: seloX,
    y: seloY,
    width: seloLargura,
    height: seloAltura,
    color: rgb(1, 1, 1),
    opacity: 0.94,
    borderColor: rgb(0.05, 0.5, 0.45),
    borderWidth: 1
  });
  const nome = info.nomeSemDocumento.slice(0, 52);
  ultima.drawText(`Assinado digitalmente por ${nome}`, {
    x: seloX + 8,
    y: seloY + 27,
    size: 8.5,
    font: fonteNegrito,
    color: rgb(0.06, 0.16, 0.14)
  });
  ultima.drawText(
    `${agora.toLocaleString('pt-BR')} - ICP-Brasil (e-CPF A1) - confira em validar.iti.gov.br`,
    {
      x: seloX + 8,
      y: seloY + 14,
      size: 7.5,
      font: fonte,
      color: rgb(0.25, 0.32, 0.3)
    }
  );

  pdflibAddPlaceholder({
    pdfDoc,
    reason: motivo,
    contactInfo: '',
    name: info.nomeSemDocumento,
    location: 'Brasil',
    signingTime: agora,
    subFilter: 'ETSI.CAdES.detached',
    // Capacidade do CMS com a cadeia ICP-Brasil inteira (o padrao da
    // biblioteca, 8192 hex = 4 KB, pode nao caber certificado + cadeia).
    signatureLength: 24576,
    widgetRect: [seloX, seloY, seloX + seloLargura, seloY + seloAltura]
  });

  const preparado = await pdfDoc.save({ useObjectStreams: false });
  const assinador = new P12Signer(certificadoBytes, { passphrase: senha });
  const assinado = await new SignPdf().sign(preparado, assinador, agora);
  return new Uint8Array(assinado);
}

/** Baixa bytes como arquivo, sem passar por servidor nenhum. */
export function baixarBytes(bytes: Uint8Array, nomeArquivo: string, tipo = 'application/pdf') {
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
