/**
 * Modelo padrao: servicos de saude — hospitais, clinicas, consultorios,
 * laboratorios, servicos de diagnostico e afins (CNAE 86 a 88).
 *
 * NR-32 (Seguranca e Saude no Trabalho em Servicos de Saude). Codigos de
 * ementa, graus e tipos do Anexo II da NR-28 (consolidada ate a Portaria MTE
 * 1.758/2026); multa pela gradacao do Anexo I (regras MTE-NR28-*).
 * Vigilancia Sanitaria: Lei 6.437/1977 com RDC 63/2011 (boas praticas de
 * funcionamento), RDC 222/2018 (residuos — PGRSS), RDC 15/2012
 * (processamento de produtos para saude) e RDC 36/2013 (seguranca do
 * paciente). Codigo sanitario estadual ou municipal, quando houver,
 * prevalece (cadastre a regra com a UF).
 *
 * Areas que nao existirem (radiacao, quimioterapia, lavanderia) devem ser
 * marcadas como "nao se aplica" na inspecao.
 */
import type { AreaDoModelo, ModeloDeChecklist } from '@/types/inspecao';
import { item, itensDaIndustria } from '@/lib/inspecao/modeloIndustria';

export const ID_DO_MODELO_SAUDE = 'modelo-saude';

const AREAS: AreaDoModelo[] = [
  {
    id: 'sau-area-01-gestao',
    nome: 'Gestão de SST do serviço de saúde',
    descricao: 'PGR com riscos biológicos, PCMSO, CAT, vacinação e capacitação (NR-32)',
    itens: [
      item('sau-001', 'PGR com identificação dos riscos biológicos por setor e avaliação do local de trabalho e do trabalhador', 'NR-32, 32.2.2.1, I e II', 'MTE-NR28-S3', 'Revisar o PGR com o inventário de agentes biológicos por setor', { ementa: '132489-6' }),
      item('sau-002', 'PCMSO com os riscos biológicos, vacinação, procedimentos pós-exposição e relação dos estabelecimentos de referência', 'NR-32, 32.2.3.1 a a e', 'MTE-NR28-S3', 'Revisar o PCMSO com o médico coordenador', { ementa: '132512-4' }),
      item('sau-003', 'CAT emitida em todo acidente com risco biológico, com ou sem afastamento', 'NR-32, 32.2.3.5', 'MTE-NR28-S4', 'Implantar o fluxo de notificação e emissão da CAT', { ementa: '132033-5' }),
      item('sau-004', 'Vacinação gratuita (tétano, difteria, hepatite B e as do PCMSO), com registro e comprovante ao trabalhador', 'NR-32, 32.2.4.17.1', 'MTE-NR28-S4', 'Implantar o programa de imunização e registrar no prontuário', { ementa: '132543-4' }),
      item('sau-005', 'Capacitação antes do início das atividades e continuada sobre riscos biológicos, EPI e condutas pós-exposição', 'NR-32, 32.2.4.9', 'MTE-NR28-S3', 'Programar e registrar a capacitação', { ementa: '132534-5' }),
      ...itensDaIndustria(['ind-004', 'ind-008', 'ind-009'], 'sau-i'),
    ],
  },
  {
    id: 'sau-area-02-assistencia',
    nome: 'Áreas assistenciais (internação, ambulatório, UTI, centro cirúrgico)',
    descricao: 'NR-32, 32.2.4 — medidas de proteção contra riscos biológicos',
    itens: [
      item('sau-006', 'Lavatório exclusivo para as mãos com água corrente, sabonete líquido, toalha descartável e lixeira sem contato manual', 'NR-32, 32.2.4.3', 'MTE-NR28-S3', 'Instalar e abastecer os lavatórios', { ementa: '132524-8', placas: ['OB-14'] }),
      item('sau-007', 'Pia de trabalho usada só para o fim previsto', 'NR-32, 32.2.4.5 a', 'MTE-NR28-S4', 'Orientar e fiscalizar o uso das pias', { ementa: '132041-6' }),
      item('sau-008', 'Sem fumo, adornos ou manuseio de lentes de contato nos postos de trabalho', 'NR-32, 32.2.4.5 b', 'MTE-NR28-S4', 'Fiscalizar e registrar as orientações', { ementa: '132526-4', placas: ['PR-01'] }),
      item('sau-009', 'Sem consumo nem guarda de alimentos e bebidas nos postos de trabalho', 'NR-32, 32.2.4.5 c e d', 'MTE-NR28-S4', 'Criar copa separada e fiscalizar', { ementa: '132527-2', placas: ['PR-05'] }),
      item('sau-010', 'Sem uso de calçados abertos', 'NR-32, 32.2.4.5 e', 'MTE-NR28-S4', 'Exigir calçado fechado e fiscalizar', { ementa: '132528-0', placas: ['OB-06'] }),
      item('sau-011', 'Vestimentas de trabalho fornecidas e trabalhadores sem sair do local com EPI e vestimentas usadas', 'NR-32, 32.2.4.6 e 32.2.4.6.2', 'MTE-NR28-S4', 'Fornecer vestimentas e criar área de troca', { ementa: '132398-9' }),
      item('sau-012', 'EPI descartáveis ou não disponíveis em número suficiente nos postos de trabalho', 'NR-32, 32.2.4.7', 'MTE-NR28-S4', 'Abastecer os postos e controlar o estoque', { ementa: '132051-3', placas: ['OB-04', 'OB-03', 'OB-05'] }),
      item('sau-013', 'Áreas com risco biológico sinalizadas', 'NR-32, 32.2.4 e NR-26', 'MTE-NR28-S2', 'Sinalizar as áreas de risco', { conferir: true, placas: ['AL-21'] }),
    ],
  },
  {
    id: 'sau-area-03-perfurocortantes',
    nome: 'Perfurocortantes',
    descricao: 'NR-32, 32.2.4.15 e 32.2.4.16; 32.5.3.2',
    itens: [
      item('sau-014', 'Reencape e desconexão manual de agulhas proibidos e não praticados', 'NR-32, 32.2.4.15', 'MTE-NR28-S4', 'Orientar, fiscalizar e registrar', { ementa: '132071-8', placas: ['OB-18'] }),
      item('sau-015', 'Materiais perfurocortantes com dispositivo de segurança e plano de prevenção implantado', 'NR-32, 32.2.4.16', 'MTE-NR28-S4', 'Substituir por dispositivos com segurança e implantar o plano', { ementa: '132436-5' }),
      item('sau-016', 'Coletor de perfurocortantes junto ao ponto de uso, preenchido só até o limite indicado', 'NR-32, 32.5.3.2', 'MTE-NR28-S4', 'Posicionar coletores e trocar no limite', { ementa: '132706-2', conferir: true, placas: ['OB-18'] }),
    ],
  },
  {
    id: 'sau-area-04-quimicos',
    nome: 'Produtos químicos, gases e quimioterápicos',
    descricao: 'NR-32, 32.3',
    itens: [
      item('sau-017', 'Produtos químicos mantidos na embalagem original com rótulo do fabricante', 'NR-32, 32.3.1', 'MTE-NR28-S3', 'Manter os rótulos e substituir embalagens sem identificação', { ementa: '132407-1', placas: ['AL-09'] }),
      item('sau-018', 'Recipientes com produto manipulado ou fracionado identificados', 'NR-32, 32.3.2', 'MTE-NR28-S3', 'Etiquetar com nome, concentração, data e responsável', { ementa: '132080-7' }),
      item('sau-019', 'Embalagens de produtos químicos não reutilizadas', 'NR-32, 32.3.3', 'MTE-NR28-S3', 'Proibir e fiscalizar a reutilização', { ementa: '132081-5', conferir: true }),
      item('sau-020', 'Quimioterápicos antineoplásicos preparados em área exclusiva, com acesso restrito e cabine de segurança biológica', 'NR-32, 32.3.9.3.1', 'MTE-NR28-S4', 'Adequar a sala de preparo', { ementa: '132574-4', conferir: true, placas: ['PR-03'] }),
      item('sau-021', 'Cilindros de gases medicinais presos, com capacete e identificados', 'NR-32, 32.3 e Corpo de Bombeiros', 'MTE-NR28-S3', 'Fixar os cilindros e identificar', { conferir: true, placas: ['OB-11', 'AL-10'] }),
    ],
  },
  {
    id: 'sau-area-05-radiacao',
    nome: 'Radiações ionizantes (radiologia, tomografia, medicina nuclear)',
    descricao: 'NR-32, 32.4',
    itens: [
      item('sau-022', 'Plano de Proteção Radiológica (PPR) aprovado e disponível no local', 'NR-32, 32.4.2', 'MTE-NR28-S3', 'Obter e manter o PPR atualizado', { ementa: '132605-8' }),
      item('sau-023', 'Monitoração individual (dosímetro) dos trabalhadores expostos, com leituras registradas', 'NR-32, 32.4.5', 'MTE-NR28-S4', 'Fornecer dosímetros e arquivar as leituras', { ementa: '132616-3', conferir: true }),
      item('sau-024', 'Áreas controladas sinalizadas, com acesso restrito e EPI plumbífero disponível', 'NR-32, 32.4.6', 'MTE-NR28-S4', 'Sinalizar e equipar as salas', { ementa: '132623-6', conferir: true, placas: ['AL-22'] }),
    ],
  },
  {
    id: 'sau-area-06-residuos',
    nome: 'Resíduos de serviços de saúde',
    descricao: 'NR-32, 32.5; RDC 222/2018',
    itens: [
      item('sau-025', 'Trabalhadores capacitados em segregação, acondicionamento, transporte e riscos dos resíduos', 'NR-32, 32.5.1 a a h', 'MTE-NR28-S3', 'Capacitar e registrar', { ementa: '132423-3' }),
      item('sau-026', 'Sacos de resíduos preenchidos até 2/3, fechados, retirados logo e mantidos íntegros', 'NR-32, 32.5.3', 'MTE-NR28-S3', 'Ajustar a rotina de coleta interna', { ementa: '132701-1', placas: ['AL-21'] }),
      item('sau-027', 'Plano de Gerenciamento de Resíduos de Serviços de Saúde (PGRSS) elaborado e implantado', 'RDC 222/2018; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Elaborar e implantar o PGRSS com responsável técnico'),
      item('sau-028', 'Abrigo de resíduos fechado, identificado, lavável e com acesso restrito', 'RDC 222/2018; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Adequar o abrigo externo de resíduos', { placas: ['AL-21', 'PR-03'] }),
    ],
  },
  {
    id: 'sau-area-07-apoio',
    nome: 'Lavanderia, limpeza e manutenção',
    descricao: 'NR-32, 32.7, 32.8 e 32.9',
    itens: [
      item('sau-029', 'Lavanderia com área suja e área limpa separadas por barreira física', 'NR-32, 32.7.1', 'MTE-NR28-S3', 'Separar as áreas e controlar o fluxo', { ementa: '132731-3', placas: ['AL-21'] }),
      item('sau-030', 'Trabalhadores da limpeza capacitados (higiene, riscos biológico e químico, EPI, emergência)', 'NR-32, 32.8.1', 'MTE-NR28-S3', 'Capacitar e registrar, inclusive terceirizados', { ementa: '132738-0' }),
      item('sau-031', 'Manutenção de máquinas e equipamentos com descontaminação prévia e trabalhadores capacitados', 'NR-32, 32.9.1 a a e', 'MTE-NR28-S3', 'Implantar procedimento de descontaminação antes da manutenção', { ementa: '132339-3', conferir: true }),
    ],
  },
  {
    id: 'sau-area-08-conforto',
    nome: 'Conforto, ergonomia e refeições',
    descricao: 'NR-32, 32.6 e 32.10; NR-17',
    itens: [
      item('sau-032', 'Ambientes com ruído, iluminação e conforto térmico adequados e mantidos limpos', 'NR-32, 32.10.1 a a d', 'MTE-NR28-S3', 'Avaliar e corrigir as condições ambientais', { ementa: '132749-6' }),
      item('sau-033', 'Local para refeições adequado, separado das áreas assistenciais', 'NR-32, 32.6.2', 'MTE-NR28-S3', 'Adequar o refeitório ou copa', { ementa: '132723-2', conferir: true }),
      item('sau-034', 'Movimentação de pacientes com equipamentos de auxílio e trabalhadores treinados', 'NR-17, 17.5.1; NR-32, 32.10', 'MTE-NR28-S4', 'Fornecer elevadores de transferência e treinar', { ementa: '117259-0', conferir: true }),
      ...itensDaIndustria(['ind-040', 'ind-067', 'ind-068'], 'sau-i'),
    ],
  },
  {
    id: 'sau-area-09-instalacoes',
    nome: 'Elétrica e prevenção de incêndio',
    descricao: 'NR-10, NR-23 e Corpo de Bombeiros (regras da UF)',
    itens: itensDaIndustria(['ind-025', 'ind-026', 'ind-044', 'ind-045', 'ind-047', 'ind-049', 'ind-050', 'ind-051', 'ind-052'], 'sau-i'),
  },
  {
    id: 'sau-area-10-visa',
    nome: 'Vigilância Sanitária',
    descricao: 'Lei 6.437/1977; RDC 63/2011, 15/2012 e 36/2013',
    itens: [
      item('sau-035', 'Licença sanitária válida do serviço de saúde', 'Lei 6.437/1977, art. 10, II e III', 'VISA-LEVE', 'Protocolar ou renovar a licença sanitária', { gravidade: 'CRITICA' }),
      item('sau-036', 'Boas práticas de funcionamento: responsável técnico, POPs, registros e manutenção de equipamentos', 'RDC 63/2011; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Implantar os POPs e os registros exigidos'),
      item('sau-037', 'Processamento de produtos para saúde (limpeza, preparo, esterilização) conforme a RDC, com registros', 'RDC 15/2012; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Adequar o CME e os registros de esterilização'),
      item('sau-038', 'Núcleo de Segurança do Paciente constituído, com plano e notificação de eventos', 'RDC 36/2013; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Constituir o NSP e implantar o plano'),
      item('sau-039', 'Medicamentos e materiais vencidos ou impróprios segregados e identificados', 'Lei 6.437/1977, art. 10, XVIII', 'VISA-LEVE', 'Segregar e destinar os produtos impróprios'),
    ],
  },
];

export function modeloSaude(organizationId = ''): ModeloDeChecklist {
  return {
    id: ID_DO_MODELO_SAUDE,
    organization_id: organizationId,
    nome: 'Inspeção — Saúde (hospitais, clínicas, laboratórios)',
    descricao:
      'Checklist de campo para serviços de saúde pela NR-32: riscos biológicos, perfurocortantes, vacinação, químicos e quimioterápicos, radiações, resíduos, lavanderia e limpeza, conforto, instalações e Vigilância Sanitária, com multa pela NR-28, do Corpo de Bombeiros da UF e da Lei 6.437/1977.',
    ramo: 'SAUDE',
    norma_principal: 'NR-32; NR-5, 6, 7, 10, 17, 23 e 24; RDC 63/2011, 222/2018',
    versao: '2026.1',
    areas: JSON.parse(JSON.stringify(AREAS)),
    origem: 'PADRAO_DO_SISTEMA',
    ativo: true,
    created_at: '2026-11-29T00:00:00.000Z',
    updated_at: '2026-11-29T00:00:00.000Z',
  };
}
