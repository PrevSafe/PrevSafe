/**
 * Leitura de certificado ICP-Brasil A1 (.pfx/.p12) no navegador.
 *
 * REGRA DE SEGURANCA: o arquivo e a senha vivem so em memoria, durante a
 * operacao. Nada aqui envia, grava ou registra arquivo, senha ou chave
 * privada - nem servidor, nem localStorage, nem log. Quem chama recebe
 * apenas metadados publicos do certificado (titular, emissor, serie,
 * validade, identidade fiscal) e deve descartar arquivo e senha ao fechar
 * a tela. Em JavaScript nao ha como garantir apagamento fisico da memoria;
 * o desenho minimiza tempo de vida e copias, sem prometer o impossivel.
 *
 * A biblioteca (node-forge) entra por import dinamico: so baixa quem
 * realmente for conferir ou assinar com certificado.
 */

export type TipoCertificadoA1 = 'e-CPF' | 'e-CNPJ' | 'desconhecido';
export type UsoCertificadoA1 = 'documento' | 'esocial';

export interface CertificadoA1Info {
  /** CN completo do certificado (pode trazer "NOME:CPF" ou "EMPRESA:CNPJ"). */
  titular: string;
  /** Nome do titular sem o documento fiscal - e o que vai no selo visual. */
  nomeSemDocumento: string;
  tipo: TipoCertificadoA1;
  cpf?: string;
  cnpj?: string;
  emissor: string;
  serie: string;
  validadeInicio: string;
  validadeFim: string;
  diasRestantes: number;
  vencido: boolean;
  aindaNaoValido: boolean;
}

// OIDs das identidades fiscais ICP-Brasil no subjectAltName (otherName),
// conforme DOC-ICP-04.
const OID_CPF = '2.16.76.1.3.1';
const OID_CNPJ = '2.16.76.1.3.3';

function soDigitos(valor: string): string {
  return valor.replace(/\D/g, '');
}

/**
 * Extrai CPF/CNPJ das extensoes ICP-Brasil. O conteudo do otherName do
 * e-CPF e: data de nascimento (8) + CPF (11) + NIS (11) + RG...; o do
 * e-CNPJ comeca pelo CNPJ (14).
 */
function identidadeFiscal(cert: any, forge: any): { cpf?: string; cnpj?: string } {
  const resultado: { cpf?: string; cnpj?: string } = {};
  const san = (cert.extensions || []).find((e: any) => e.id === '2.5.29.17');
  for (const alt of san?.altNames || []) {
    if (alt.type !== 0 || !Array.isArray(alt.value)) continue;
    let oid = '';
    try {
      oid = forge.asn1.derToOid(alt.value[0].value);
    } catch {
      continue;
    }
    const conteudo = alt.value[1]?.value?.[0]?.value;
    if (typeof conteudo !== 'string') continue;
    if (oid === OID_CPF) {
      const cpf = soDigitos(conteudo.slice(8, 19));
      if (cpf.length === 11) resultado.cpf = cpf;
    } else if (oid === OID_CNPJ) {
      const cnpj = soDigitos(conteudo.slice(0, 14));
      if (cnpj.length === 14) resultado.cnpj = cnpj;
    }
  }
  return resultado;
}

/**
 * Abre o .pfx/.p12 com a senha, em memoria, e devolve os metadados do
 * certificado do titular (o que casa com a chave privada do pacote, e nao
 * uma intermediaria da cadeia).
 */
export async function lerCertificadoA1(
  arquivo: ArrayBuffer | Uint8Array,
  senha: string
): Promise<CertificadoA1Info> {
  if (!senha) throw new Error('Informe a senha do certificado.');
  const forge = (await import('node-forge')).default;
  const bytes = arquivo instanceof Uint8Array ? arquivo : new Uint8Array(arquivo);

  let p12: any;
  try {
    const binario = forge.util.binary.raw.encode(bytes);
    const asn1 = forge.asn1.fromDer(forge.util.createBuffer(binario));
    p12 = forge.pkcs12.pkcs12FromAsn1(asn1, senha);
  } catch {
    throw new Error(
      'Nao foi possivel abrir o certificado: senha incorreta, arquivo invalido ' +
        'ou criptografia antiga nao suportada. Confira a senha e, se persistir, ' +
        'reexporte o certificado A1 (.pfx/.p12) junto a Autoridade Certificadora.'
    );
  }

  const certBags =
    p12.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] || [];
  const keyBags =
    p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[
      forge.pki.oids.pkcs8ShroudedKeyBag
    ] || [];
  if (certBags.length === 0) {
    throw new Error('O arquivo nao contem certificado. Selecione o .pfx/.p12 do A1.');
  }
  if (keyBags.length === 0) {
    throw new Error(
      'O arquivo nao contem a chave privada do certificado (so o certificado publico). ' +
        'Exporte o A1 completo, com a chave, em .pfx/.p12.'
    );
  }

  // Titular = certificado cuja chave publica casa com a chave privada.
  const chavePrivada = keyBags[0].key;
  const doTitular =
    certBags.find((bag: any) => {
      try {
        return (
          bag.cert.publicKey.n?.equals(chavePrivada.n) &&
          bag.cert.publicKey.e?.equals(chavePrivada.e)
        );
      } catch {
        return false;
      }
    }) || certBags[0];
  const cert = doTitular.cert;

  const titular: string = cert.subject.getField('CN')?.value || 'Titular nao identificado';
  const emissor: string = cert.issuer.getField('CN')?.value || 'Emissor nao identificado';
  const { cpf, cnpj } = identidadeFiscal(cert, forge);

  // Sem a extensao ICP-Brasil (certificado fora do padrao), o CN costuma
  // trazer "NOME:DOCUMENTO". Serve de pista, nunca de prova.
  let cpfFinal = cpf;
  let cnpjFinal = cnpj;
  if (!cpfFinal && !cnpjFinal && titular.includes(':')) {
    const doc = soDigitos(titular.split(':').pop() || '');
    if (doc.length === 11) cpfFinal = doc;
    if (doc.length === 14) cnpjFinal = doc;
  }

  const agora = new Date();
  const inicio: Date = cert.validity.notBefore;
  const fim: Date = cert.validity.notAfter;
  const diasRestantes = Math.floor((fim.getTime() - agora.getTime()) / 86_400_000);

  return {
    titular,
    nomeSemDocumento: titular.split(':')[0].trim(),
    tipo: cnpjFinal ? 'e-CNPJ' : cpfFinal ? 'e-CPF' : 'desconhecido',
    cpf: cpfFinal,
    cnpj: cnpjFinal,
    emissor,
    serie: cert.serialNumber,
    validadeInicio: inicio.toISOString(),
    validadeFim: fim.toISOString(),
    diasRestantes,
    vencido: fim.getTime() < agora.getTime(),
    aindaNaoValido: inicio.getTime() > agora.getTime()
  };
}

/**
 * Conferencia de uso: devolve a mensagem de erro quando o certificado nao
 * serve para aquele uso (vencido ou tipo trocado), ou null quando serve.
 * Revogacao (CRL/OCSP) nao e consultada no navegador: quem valida a cadeia
 * de verdade e o validador do ITI / o eSocial.
 */
export function erroDeUsoDoCertificado(
  info: CertificadoA1Info,
  uso: UsoCertificadoA1
): string | null {
  if (info.vencido) {
    return `Certificado vencido em ${new Date(info.validadeFim).toLocaleDateString('pt-BR')}. Renove o A1 junto a Autoridade Certificadora antes de assinar.`;
  }
  if (info.aindaNaoValido) {
    return `Certificado ainda nao valido: a vigencia comeca em ${new Date(info.validadeInicio).toLocaleDateString('pt-BR')}.`;
  }
  if (uso === 'documento' && info.tipo === 'e-CNPJ') {
    return 'Este e o certificado da empresa (e-CNPJ). Documento tecnico se assina com o seu certificado pessoal (e-CPF A1). Selecione o arquivo do e-CPF.';
  }
  if (uso === 'documento' && info.tipo === 'desconhecido') {
    return 'Nao foi possivel identificar o CPF neste certificado. Documento tecnico exige e-CPF A1 ICP-Brasil; confira se selecionou o arquivo certo.';
  }
  if (uso === 'esocial' && info.tipo === 'desconhecido') {
    return 'Nao foi possivel identificar CPF ou CNPJ neste certificado. Para o eSocial, confira o e-CNPJ A1 (ou e-CPF de procurador).';
  }
  return null;
}

/** CPF mascarado para a tela de quem assina - o documento nao expoe o numero. */
export function cpfMascarado(cpf?: string): string {
  if (!cpf || cpf.length !== 11) return '***.***.***-**';
  return `***.***.${cpf.slice(6, 9)}-${cpf.slice(9)}`;
}

export function cnpjFormatado(cnpj?: string): string {
  if (!cnpj || cnpj.length !== 14) return cnpj || '';
  return `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8, 12)}-${cnpj.slice(12)}`;
}
