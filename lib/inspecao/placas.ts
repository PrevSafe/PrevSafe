/**
 * Catalogo de placas de sinalizacao (projeto de sinalizacao NR-31 + NR-26).
 *
 * As imagens ficam em public/placas/<codigo>.webp (desenhos proprios do
 * projeto, 300 px, alguns KB cada). O item do checklist lista as placas que
 * comprovam a conformidade (ItemDoModelo.placas); no relatorio, as placas dos
 * itens nao conformes viram a lista de sinalizacao a instalar.
 */

export type CategoriaDePlaca =
  | 'Proibição'
  | 'Alerta'
  | 'Obrigação'
  | 'Agrotóxicos'
  | 'Emergência e incêndio'
  | 'Trânsito interno'
  | 'Identificação';

export interface Placa {
  codigo: string;
  titulo: string;
  tamanho: string;
  categoria: CategoriaDePlaca;
}

export const PLACAS: Placa[] = [
  { codigo: 'PR-01', titulo: 'PROIBIDO FUMAR', tamanho: '20×30 cm', categoria: 'Proibição' },
  { codigo: 'PR-02', titulo: 'PROIBIDO PRODUZIR CHAMA OU FAÍSCA', tamanho: '20×30 cm', categoria: 'Proibição' },
  { codigo: 'PR-03', titulo: 'ENTRADA PROIBIDA A PESSOAS NÃO AUTORIZADAS', tamanho: '30×40 cm', categoria: 'Proibição' },
  { codigo: 'PR-04', titulo: 'PROIBIDO USAR CELULAR DURANTE O ABASTECIMENTO', tamanho: '20×30 cm', categoria: 'Proibição' },
  { codigo: 'PR-05', titulo: 'PROIBIDO COMER, BEBER OU FUMAR NESTA ÁREA', tamanho: '20×30 cm', categoria: 'Proibição' },
  { codigo: 'PR-06', titulo: 'PROIBIDO TRANSPORTAR PESSOAS EM MÁQUINAS E IMPLEMENTOS', tamanho: 'adesivo 15×20 cm', categoria: 'Proibição' },
  { codigo: 'PR-07', titulo: 'PROIBIDO NADAR OU PESCAR', tamanho: '40×60 cm', categoria: 'Proibição' },
  { codigo: 'PR-08', titulo: 'PROIBIDO REUTILIZAR EMBALAGENS DE AGROTÓXICOS', tamanho: '30×40 cm', categoria: 'Proibição' },
  { codigo: 'PR-09', titulo: 'NÃO OPERE — MÁQUINA EM MANUTENÇÃO (etiqueta de bloqueio)', tamanho: 'etiqueta 8×15 cm + cadeado', categoria: 'Proibição' },
  { codigo: 'PR-10', titulo: "PROIBIDO LAVAR EQUIPAMENTOS EM CURSOS D'ÁGUA", tamanho: '30×40 cm', categoria: 'Proibição' },
  { codigo: 'PR-11', titulo: 'PROIBIDO PERMANECER NA ÁREA DE DETONAÇÃO DURANTE O FOGO', tamanho: '30×40 cm', categoria: 'Proibição' },
  { codigo: 'PR-12', titulo: 'PROIBIDO COMPLETAR O TANQUE APÓS O DESARME AUTOMÁTICO DO BICO', tamanho: '20×30 cm', categoria: 'Proibição' },
  { codigo: 'PR-13', titulo: 'PROIBIDO USAR FLANELA OU ESTOPA PARA CONTER RESPINGOS DE COMBUSTÍVEL', tamanho: '20×30 cm', categoria: 'Proibição' },
  { codigo: 'AL-01', titulo: 'PRODUTOS TÓXICOS — CUIDADO VENENO', tamanho: '30×40 cm', categoria: 'Alerta' },
  { codigo: 'AL-02', titulo: 'INFLAMÁVEL', tamanho: '30×40 cm', categoria: 'Alerta' },
  { codigo: 'AL-03', titulo: 'RISCO DE CHOQUE ELÉTRICO', tamanho: '20×30 cm', categoria: 'Alerta' },
  { codigo: 'AL-04', titulo: 'PARTES MÓVEIS — RISCO DE PRENSAMENTO', tamanho: '20×30 cm', categoria: 'Alerta' },
  { codigo: 'AL-05', titulo: 'RUÍDO ELEVADO', tamanho: '20×30 cm', categoria: 'Alerta' },
  { codigo: 'AL-06', titulo: 'MÁQUINAS AGRÍCOLAS EM OPERAÇÃO', tamanho: '40×60 cm', categoria: 'Alerta' },
  { codigo: 'AL-07', titulo: 'SUPERFÍCIE QUENTE', tamanho: '15×20 cm', categoria: 'Alerta' },
  { codigo: 'AL-08', titulo: 'ÁGUA PROFUNDA — RISCO DE AFOGAMENTO', tamanho: '40×60 cm', categoria: 'Alerta' },
  { codigo: 'AL-09', titulo: 'PRODUTO OXIDANTE OU CORROSIVO', tamanho: '20×30 cm', categoria: 'Alerta' },
  { codigo: 'AL-10', titulo: 'GASES SOB PRESSÃO', tamanho: '20×30 cm', categoria: 'Alerta' },
  { codigo: 'AL-11', titulo: 'RISCO DE QUEDA', tamanho: '20×30 cm', categoria: 'Alerta' },
  { codigo: 'AL-12', titulo: 'PROJEÇÃO DE PARTÍCULAS', tamanho: '20×30 cm', categoria: 'Alerta' },
  { codigo: 'AL-13', titulo: 'CERCA ELETRIFICADA', tamanho: '15×30 cm', categoria: 'Alerta' },
  { codigo: 'AL-14', titulo: 'ESPAÇO CONFINADO — ENTRADA SÓ COM PERMISSÃO', tamanho: '30×40 cm', categoria: 'Alerta' },
  { codigo: 'AL-15', titulo: 'PISO ESCORREGADIO', tamanho: '20×30 cm', categoria: 'Alerta' },
  { codigo: 'AL-16', titulo: 'EMPILHADEIRAS EM OPERAÇÃO', tamanho: '30×40 cm', categoria: 'Alerta' },
  { codigo: 'AL-17', titulo: 'CÂMARA FRIA — BAIXA TEMPERATURA — USE VESTIMENTA TÉRMICA', tamanho: '30×40 cm', categoria: 'Alerta' },
  { codigo: 'AL-18', titulo: 'ESCAVAÇÃO — RISCO DE QUEDA E SOTERRAMENTO', tamanho: '30×40 cm', categoria: 'Alerta' },
  { codigo: 'AL-19', titulo: 'CARGA SUSPENSA — NÃO PERMANEÇA SOB A CARGA', tamanho: '30×40 cm', categoria: 'Alerta' },
  { codigo: 'AL-20', titulo: 'PERIGO — EXPLOSIVOS — MANUSEIO SÓ POR BLASTER', tamanho: '30×40 cm', categoria: 'Alerta' },
  { codigo: 'AL-21', titulo: 'RISCO BIOLÓGICO', tamanho: '20×30 cm', categoria: 'Alerta' },
  { codigo: 'AL-22', titulo: 'RADIAÇÃO IONIZANTE — ACESSO RESTRITO', tamanho: '30×40 cm', categoria: 'Alerta' },
  { codigo: 'AL-23', titulo: 'A GASOLINA CONTÉM BENZENO, SUBSTÂNCIA CANCERÍGENA. RISCO À SAÚDE.', tamanho: '20×14 cm (junto às bombas)', categoria: 'Alerta' },
  { codigo: 'AL-24', titulo: 'DOCA DE CARGA — RISCO DE QUEDA — NÃO PERMANEÇA NA BORDA', tamanho: '30×40 cm', categoria: 'Alerta' },
  { codigo: 'OB-01', titulo: 'USO OBRIGATÓRIO DE EPI NESTA ÁREA', tamanho: '30×40 cm', categoria: 'Obrigação' },
  { codigo: 'OB-02', titulo: 'USO OBRIGATÓRIO DE PROTETOR AURICULAR', tamanho: '20×30 cm', categoria: 'Obrigação' },
  { codigo: 'OB-03', titulo: 'USO OBRIGATÓRIO DE ÓCULOS OU PROTETOR FACIAL', tamanho: '20×30 cm', categoria: 'Obrigação' },
  { codigo: 'OB-04', titulo: 'USO OBRIGATÓRIO DE LUVAS DE PROTEÇÃO', tamanho: '20×30 cm', categoria: 'Obrigação' },
  { codigo: 'OB-05', titulo: 'USO OBRIGATÓRIO DE RESPIRADOR', tamanho: '20×30 cm', categoria: 'Obrigação' },
  { codigo: 'OB-06', titulo: 'USO OBRIGATÓRIO DE CALÇADO DE SEGURANÇA', tamanho: '20×30 cm', categoria: 'Obrigação' },
  { codigo: 'OB-07', titulo: 'USO OBRIGATÓRIO DE VESTIMENTA DE PROTEÇÃO PARA AGROTÓXICOS', tamanho: '30×40 cm', categoria: 'Obrigação' },
  { codigo: 'OB-08', titulo: 'LAVE AS MÃOS E O ROSTO ANTES DE COMER OU FUMAR', tamanho: '20×30 cm', categoria: 'Obrigação' },
  { codigo: 'OB-09', titulo: 'USE O CINTO DE SEGURANÇA', tamanho: 'adesivo 15×20 cm', categoria: 'Obrigação' },
  { codigo: 'OB-10', titulo: 'DESLIGUE O MOTOR PARA ABASTECER', tamanho: '30×40 cm', categoria: 'Obrigação' },
  { codigo: 'OB-11', titulo: 'MANTENHA OS CILINDROS PRESOS E COM CAPACETE', tamanho: '20×30 cm', categoria: 'Obrigação' },
  { codigo: 'OB-12', titulo: 'MANTENHA AS PROTEÇÕES NO LUGAR', tamanho: 'adesivo 15×20 cm', categoria: 'Obrigação' },
  { codigo: 'OB-13', titulo: 'USO OBRIGATÓRIO DE TOUCA NA ÁREA DE MANIPULAÇÃO DE ALIMENTOS', tamanho: '20×30 cm', categoria: 'Obrigação' },
  { codigo: 'OB-14', titulo: 'LAVE AS MÃOS ANTES DE MANIPULAR ALIMENTOS', tamanho: '20×30 cm', categoria: 'Obrigação' },
  { codigo: 'OB-15', titulo: 'USO OBRIGATÓRIO DE LUVA DE MALHA DE AÇO NO CORTE E NA DESOSSA', tamanho: '20×30 cm', categoria: 'Obrigação' },
  { codigo: 'OB-16', titulo: 'USO OBRIGATÓRIO DE CAPACETE DE SEGURANÇA NO CANTEIRO', tamanho: '20×30 cm', categoria: 'Obrigação' },
  { codigo: 'OB-17', titulo: 'USO OBRIGATÓRIO DE CINTO PARAQUEDISTA ANCORADO NO TRABALHO EM ALTURA', tamanho: '20×30 cm', categoria: 'Obrigação' },
  { codigo: 'OB-18', titulo: 'PERFUROCORTANTES: DESCARTE NO COLETOR — NÃO REENCAPE AGULHAS', tamanho: '20×30 cm', categoria: 'Obrigação' },
  { codigo: 'OB-19', titulo: 'LABORATÓRIO — USO OBRIGATÓRIO DE JALECO, ÓCULOS E LUVAS', tamanho: '20×30 cm', categoria: 'Obrigação' },
  { codigo: 'AG-01', titulo: 'ÁREA COM APLICAÇÃO DE AGROTÓXICO — ENTRADA PROIBIDA ATÉ A LIBERAÇÃO', tamanho: '40×60 cm', categoria: 'Agrotóxicos' },
  { codigo: 'AG-02', titulo: 'DEPÓSITO DE AGROTÓXICOS — CUIDADO VENENO — ACESSO RESTRITO', tamanho: '40×60 cm', categoria: 'Agrotóxicos' },
  { codigo: 'AG-03', titulo: 'ÁREA DE PREPARO DE CALDA — ACESSO RESTRITO', tamanho: '30×40 cm', categoria: 'Agrotóxicos' },
  { codigo: 'AG-04', titulo: 'ÁREA DE DESCONTAMINAÇÃO DE EPI E VESTIMENTAS', tamanho: '30×40 cm', categoria: 'Agrotóxicos' },
  { codigo: 'AG-05', titulo: 'EMBALAGENS VAZIAS DE AGROTÓXICOS — AGUARDANDO DEVOLUÇÃO', tamanho: '30×40 cm', categoria: 'Agrotóxicos' },
  { codigo: 'AG-06', titulo: 'VESTIÁRIO DOS APLICADORES — ÁREA SUJA → ÁREA LIMPA', tamanho: '20×30 cm (par)', categoria: 'Agrotóxicos' },
  { codigo: 'EM-01', titulo: 'EXTINTOR DE INCÊNDIO', tamanho: '15×15 cm fotoluminescente', categoria: 'Emergência e incêndio' },
  { codigo: 'EM-01-PISO', titulo: 'DEMARCAÇÃO DE PISO DO EXTINTOR', tamanho: 'conforme IT do Corpo de Bombeiros', categoria: 'Emergência e incêndio' },
  { codigo: 'EM-02', titulo: 'PONTO DE ENCONTRO', tamanho: '40×60 cm', categoria: 'Emergência e incêndio' },
  { codigo: 'EM-03', titulo: 'PRIMEIROS SOCORROS', tamanho: '20×30 cm fotoluminescente', categoria: 'Emergência e incêndio' },
  { codigo: 'EM-04', titulo: 'LAVA-OLHOS E CHUVEIRO DE EMERGÊNCIA', tamanho: '20×30 cm fotoluminescente', categoria: 'Emergência e incêndio' },
  { codigo: 'EM-05', titulo: 'TELEFONES DE EMERGÊNCIA', tamanho: '30×40 cm', categoria: 'Emergência e incêndio' },
  { codigo: 'EM-06', titulo: 'SAÍDA', tamanho: '15×30 cm fotoluminescente', categoria: 'Emergência e incêndio' },
  { codigo: 'EM-07', titulo: 'FICHAS DE DADOS DE SEGURANÇA (FDS) DISPONÍVEIS AQUI', tamanho: '20×30 cm', categoria: 'Emergência e incêndio' },
  { codigo: 'TR-01', titulo: 'VELOCIDADE MÁXIMA', tamanho: 'ø 60 cm refletiva', categoria: 'Trânsito interno' },
  { codigo: 'TR-02', titulo: 'PARADA OBRIGATÓRIA', tamanho: 'octogonal refletiva', categoria: 'Trânsito interno' },
  { codigo: 'TR-03', titulo: 'DECLIVE ACENTUADO — USE MARCHA REDUZIDA', tamanho: 'losango 50×50 cm', categoria: 'Trânsito interno' },
  { codigo: 'TR-04', titulo: 'ACLIVE ACENTUADO', tamanho: 'losango 50×50 cm', categoria: 'Trânsito interno' },
  { codigo: 'TR-05', titulo: 'TRÂNSITO DE MÁQUINAS AGRÍCOLAS', tamanho: 'losango 50×50 cm', categoria: 'Trânsito interno' },
  { codigo: 'TR-06', titulo: 'ESTACIONAMENTO — ESTACIONE DE RÉ', tamanho: '40×60 cm', categoria: 'Trânsito interno' },
  { codigo: 'TR-07', titulo: 'PONTO DE EMBARQUE E DESEMBARQUE DE TRABALHADORES', tamanho: '40×60 cm', categoria: 'Trânsito interno' },
  { codigo: 'TR-08', titulo: 'PONTE ESTREITA — PASSE UM VEÍCULO POR VEZ', tamanho: 'losango + placa 40×60 cm', categoria: 'Trânsito interno' },
  { codigo: 'ID-01', titulo: 'IDENTIFICAÇÃO DE TANQUE DE COMBUSTÍVEL (capacidade, produto, nº ONU)', tamanho: '30×40 cm', categoria: 'Identificação' },
  { codigo: 'ID-02', titulo: 'IDENTIFICAÇÃO DE SETOR', tamanho: '20×60 cm', categoria: 'Identificação' },
  { codigo: 'ID-03', titulo: 'CRACHÁ DE OPERADOR AUTORIZADO', tamanho: '5,4×8,6 cm', categoria: 'Identificação' },
  { codigo: 'ID-05', titulo: 'QUADRO ELÉTRICO — CIRCUITOS IDENTIFICADOS — TENSÃO', tamanho: 'etiquetas + 20×30 cm', categoria: 'Identificação' },
  { codigo: 'ID-06', titulo: 'INSTRUÇÕES DE SEGURANÇA NO VEÍCULO DE TRANSPORTE', tamanho: 'A4 plastificado', categoria: 'Identificação' },
  { codigo: 'ID-07', titulo: 'CARGA MÁXIMA — [ ] kg', tamanho: '20×30 cm', categoria: 'Identificação' },
  { codigo: 'ID-08', titulo: 'VASO DE PRESSÃO — identificação (nº, categoria, PMTA, fluido)', tamanho: '20×30 cm', categoria: 'Identificação' },
];

export const CATEGORIAS_DE_PLACA: CategoriaDePlaca[] = [
  'Proibição',
  'Alerta',
  'Obrigação',
  'Agrotóxicos',
  'Emergência e incêndio',
  'Trânsito interno',
  'Identificação',
];

const POR_CODIGO = new Map(PLACAS.map((p) => [p.codigo, p]));

export function placaPorCodigo(codigo: string): Placa | undefined {
  return POR_CODIGO.get(codigo);
}

export function imagemDaPlaca(codigo: string): string {
  return `/placas/${encodeURIComponent(codigo)}.webp`;
}
