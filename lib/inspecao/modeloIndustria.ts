/**
 * Modelo padrao: checklist da industria de transformacao (CNAE 10 a 33),
 * por area do estabelecimento.
 *
 * Fonte dos codigos de ementa, graus (I1 a I4) e tipos (S/M): Anexo II da
 * NR-28, na redacao consolidada ate a Portaria MTE 1.758/2026. A multa do
 * item vem da regra MTE-NR28-<tipo><grau> (gradacao do Anexo I em UFIR, pelo
 * numero de empregados do estabelecimento).
 *
 * Itens com ementa_a_conferir: o grau e o tipo foram tirados do Anexo II, mas
 * a correspondencia entre o texto do requisito e o subitem (ou o proprio
 * codigo) deve ser conferida antes de uso em defesa formal. NR-10: numeracao
 * da redacao em vigor; a nova NR-10 (Portaria MTE 737/2026) renumera itens e
 * exigira revisao deste modelo quando entrar em vigor.
 */
import type { AreaDoModelo, GravidadeDoItem, ItemDoModelo, ModeloDeChecklist, OrgaoFiscalizador } from '@/types/inspecao';

export const ID_DO_MODELO_INDUSTRIA = 'modelo-industria';

export type Regra = `MTE-NR28-${'S' | 'M'}${1 | 2 | 3 | 4}` | 'CBM-MEDIDAS-AUSENTES' | 'CBM-SEM-LICENCA' | 'CBM-LICENCA-VENCIDA' | 'CBM-SEM-MANUTENCAO' | 'CBM-INFLAMAVEIS' | 'VISA-LEVE' | 'VISA-GRAVE' | 'VISA-GRAVISSIMA' | 'ANM-INFRACAO' | `ANP-ART3-${'I' | 'VIII' | 'IX' | 'XI' | 'XII' | 'XV'}` | `AMB-DEC6514-ART${'62' | '64' | '66'}`;

const GRAVIDADE_DO_GRAU: Record<string, GravidadeDoItem> = { '1': 'BAIXA', '2': 'MEDIA', '3': 'ALTA', '4': 'CRITICA' };

export function item(
  id: string,
  requisito: string,
  referencia: string,
  regra: Regra,
  acao: string,
  extra: { ementa?: string; conferir?: boolean; placas?: string[]; gravidade?: GravidadeDoItem } = {}
): ItemDoModelo {
  const orgao: OrgaoFiscalizador = regra.startsWith('CBM')
    ? 'CBM'
    : regra.startsWith('VISA')
      ? 'VISA'
      : regra.startsWith('ANM')
        ? 'ANM'
        : regra.startsWith('ANP')
          ? 'ANP'
          : regra.startsWith('AMB')
            ? 'AMBIENTAL'
            : 'MTE';
  const mte = orgao === 'MTE';
  const grau = mte ? regra.slice(-1) : '';
  return {
    id,
    requisito,
    referencia,
    orgao,
    codigo_regra: regra,
    ...(extra.ementa ? { ementa: extra.ementa } : {}),
    ...(extra.conferir || (mte && !extra.ementa) ? { ementa_a_conferir: true } : {}),
    acao_sugerida: acao,
    gravidade: extra.gravidade || (mte ? GRAVIDADE_DO_GRAU[grau] : 'ALTA'),
    ...(extra.placas?.length ? { placas: extra.placas } : {}),
  };
}

const AREAS: AreaDoModelo[] = [
  {
    id: 'ind-area-01-gestao',
    nome: 'Gestão de SST e documentos',
    descricao: 'GRO/PGR, ordens de serviço, capacitação, PCMSO e CIPA',
    itens: [
      item('ind-001', 'Gerenciamento de riscos ocupacionais (GRO) implementado no estabelecimento', 'NR-1, 1.5.3.1', 'MTE-NR28-S4', 'Implantar o GRO com identificação de perigos e avaliação de riscos', { ementa: '101133-2' }),
      item('ind-002', 'PGR com inventário de riscos atualizado', 'NR-1, 1.5.7.1 a', 'MTE-NR28-S3', 'Elaborar ou revisar o inventário de riscos do PGR', { ementa: '101206-1' }),
      item('ind-003', 'PGR com plano de ação (medidas, cronograma, responsáveis)', 'NR-1, 1.5.7.1 b', 'MTE-NR28-S3', 'Elaborar o plano de ação com prazos e responsáveis', { ementa: '101207-0' }),
      item('ind-004', 'Ordens de serviço de SST elaboradas, com ciência dos trabalhadores', 'NR-1, 1.4.1 c', 'MTE-NR28-S2', 'Emitir ordens de serviço por função e colher a ciência', { ementa: '101051-4' }),
      item('ind-005', 'Capacitações e treinamentos de SST realizados e registrados', 'NR-1, 1.7.1', 'MTE-NR28-S3', 'Programar os treinamentos obrigatórios e guardar os certificados', { ementa: '101086-7' }),
      item('ind-006', 'PCMSO elaborado e implantado', 'NR-7, 7.4.1 a', 'MTE-NR28-M4', 'Contratar médico responsável e implantar o PCMSO', { ementa: '107101-7' }),
      item('ind-007', 'Exames periódicos em dia, conforme o PCMSO', 'NR-7, 7.5.6 b', 'MTE-NR28-M3', 'Convocar os empregados com exame vencido', { ementa: '107111-4', conferir: true }),
      item('ind-008', 'ASO emitido para cada exame ocupacional', 'NR-7, 7.5.19', 'MTE-NR28-M3', 'Arquivar o ASO de cada exame e entregar cópia ao empregado', { ementa: '107128-9' }),
      item('ind-009', 'CIPA constituída conforme o dimensionamento (ou representante nomeado)', 'NR-5, 5.4.1 / 5.4.13', 'MTE-NR28-S3', 'Realizar o processo eleitoral ou nomear o representante', { ementa: '205115-0' }),
      item('ind-010', 'Membros da CIPA treinados', 'NR-5, 5.7.1', 'MTE-NR28-S3', 'Realizar o treinamento da CIPA antes da posse', { ementa: '205195-8' }),
    ],
  },
  {
    id: 'ind-area-02-maquinas',
    nome: 'Máquinas e equipamentos',
    descricao: 'NR-12 — proteções, parada de emergência, comandos, manutenção e capacitação',
    itens: [
      item('ind-011', 'Zonas de perigo das máquinas com proteções fixas, móveis intertravadas ou dispositivos de segurança', 'NR-12, 12.5.1', 'MTE-NR28-S4', 'Instalar proteções nas transmissões e pontos de esmagamento, corte e arraste', { ementa: '312358-8', placas: ['OB-12', 'AL-04'] }),
      item('ind-012', 'Máquinas com dispositivo de parada de emergência acessível', 'NR-12, 12.6.1', 'MTE-NR28-S3', 'Instalar botoeiras de emergência ao alcance do operador', { ementa: '312387-1' }),
      item('ind-013', 'Dispositivos de partida e parada fora das zonas de perigo e protegidos contra acionamento involuntário', 'NR-12, 12.4.1', 'MTE-NR28-S4', 'Reposicionar e proteger os comandos', { ementa: '312340-5' }),
      item('ind-014', 'Circuitos elétricos de comando e potência das máquinas protegidos (choque, incêndio)', 'NR-12, 12.3.1', 'MTE-NR28-S4', 'Adequar painéis, aterramento e proteções elétricas das máquinas', { ementa: '312322-7', placas: ['AL-03'] }),
      item('ind-015', 'Áreas de circulação entre máquinas demarcadas e desobstruídas', 'NR-12, 12.2.1', 'MTE-NR28-S2', 'Demarcar o piso e liberar as passagens', { ementa: '312313-8' }),
      item('ind-016', 'Manutenção das máquinas conforme o fabricante, por profissional capacitado', 'NR-12, 12.11.1', 'MTE-NR28-S4', 'Implantar plano de manutenção preventiva', { ementa: '312431-2' }),
      item('ind-017', 'Manutenção com máquina parada, energias isoladas e bloqueio (cadeado e etiqueta)', 'NR-12, 12.11.2', 'MTE-NR28-S3', 'Implantar procedimento de bloqueio e etiquetagem', { ementa: '312432-0', placas: ['PR-09'] }),
      item('ind-018', 'Manutenções registradas (livro, ficha ou sistema)', 'NR-12, 12.11.3', 'MTE-NR28-S1', 'Registrar cada intervenção com data, serviço e responsável', { ementa: '312436-3' }),
      item('ind-019', 'Máquinas e instalações com sinalização de segurança', 'NR-12, 12.12.1', 'MTE-NR28-S3', 'Sinalizar riscos, comandos e uso obrigatório de EPI', { ementa: '312452-5', placas: ['AL-04', 'OB-12', 'OB-02'] }),
      item('ind-020', 'Manual de instruções da máquina disponível', 'NR-12, 12.13.1', 'MTE-NR28-S2', 'Obter o manual do fabricante ou reconstituí-lo por profissional habilitado', { ementa: '312463-0' }),
      item('ind-021', 'Procedimentos de trabalho e segurança por máquina, a partir da apreciação de riscos', 'NR-12, 12.14.1', 'MTE-NR28-S3', 'Elaborar os procedimentos e treinar os operadores', { ementa: '312467-3' }),
      item('ind-022', 'Operação e manutenção só por trabalhadores capacitados e autorizados', 'NR-12, 12.16.1', 'MTE-NR28-S2', 'Capacitar e autorizar formalmente os operadores', { ementa: '312475-4' }),
    ],
  },
  {
    id: 'ind-area-03-eletrica',
    nome: 'Instalações elétricas',
    descricao: 'NR-10 (numeração da redação em vigor; a nova NR-10, Portaria MTE 737/2026, renumera itens)',
    itens: [
      item('ind-023', 'Esquemas unifilares atualizados das instalações elétricas', 'NR-10, 10.2.3', 'MTE-NR28-S3', 'Levantar e atualizar os diagramas unifilares', { ementa: '210003-7' }),
      item('ind-024', 'Prontuário das instalações elétricas (carga instalada acima de 75 kW)', 'NR-10, 10.2.4', 'MTE-NR28-S2', 'Montar o prontuário com laudos, procedimentos e certificados', { ementa: '210178-5' }),
      item('ind-025', 'Quadros fechados, sem partes energizadas expostas, com proteção coletiva', 'NR-10, 10.2.8.1 a 10.2.8.3', 'MTE-NR28-S4', 'Fechar quadros, instalar barreiras e identificar circuitos', { ementa: '210179-3', placas: ['ID-05', 'AL-03'] }),
      item('ind-026', 'Instalações em bom estado, sem emendas improvisadas nem fios expostos', 'NR-10, 10.4.1', 'MTE-NR28-S4', 'Corrigir as instalações provisórias e danificadas', { ementa: '210042-8' }),
      item('ind-027', 'Serviços com desenergização, bloqueio e teste de ausência de tensão', 'NR-10, 10.5.1', 'MTE-NR28-S4', 'Implantar procedimento de desenergização', { ementa: '210184-0', placas: ['PR-09'] }),
      item('ind-028', 'Intervenções elétricas só por trabalhadores qualificados e autorizados (curso NR-10)', 'NR-10, 10.6.1', 'MTE-NR28-S4', 'Capacitar e autorizar os eletricistas', { ementa: '210185-8' }),
    ],
  },
  {
    id: 'ind-area-04-movimentacao',
    nome: 'Movimentação e armazenagem',
    descricao: 'NR-11 — empilhadeiras, talhas, prateleiras e estoque',
    itens: [
      item('ind-029', 'Equipamentos de transporte e içamento em bom estado (cabos, correntes, ganchos, freios)', 'NR-11, 11.1.3', 'MTE-NR28-S4', 'Inspecionar e substituir componentes desgastados', { ementa: '111038-1' }),
      item('ind-030', 'Carga máxima indicada em lugar visível nos equipamentos', 'NR-11, 11.1.3.2', 'MTE-NR28-S2', 'Afixar a carga máxima em empilhadeiras, talhas e pontes', { ementa: '111040-3', placas: ['ID-07'] }),
      item('ind-031', 'Operador de empilhadeira treinado, com cartão de identificação válido', 'NR-11, 11.1.5, 11.1.6 e 11.1.6.1', 'MTE-NR28-S3', 'Treinar e emitir cartão com foto e validade de 1 ano', { ementa: '111126-4', placas: ['AL-16'] }),
      item('ind-032', 'Peso armazenado dentro da capacidade do piso e das prateleiras', 'NR-11, 11.3.1', 'MTE-NR28-S3', 'Indicar a carga máxima e redistribuir o estoque', { ementa: '111058-6', placas: ['ID-07'] }),
      item('ind-033', 'Material armazenado sem obstruir portas, extintores, saídas e quadros', 'NR-11, 11.3.2 a 11.3.5', 'MTE-NR28-S3', 'Reorganizar o estoque e demarcar áreas livres', { ementa: '111129-9', placas: ['EM-01-PISO'] }),
    ],
  },
  {
    id: 'ind-area-05-epi',
    nome: 'EPI',
    descricao: 'NR-6 — fornecimento, uso, registro e treinamento',
    itens: [
      item('ind-034', 'EPI adequado ao risco fornecido gratuitamente', 'NR-6, 6.5.1 c', 'MTE-NR28-S4', 'Fornecer os EPIs indicados no PGR', { ementa: '206051-5', placas: ['OB-01'] }),
      item('ind-035', 'Uso do EPI exigido e fiscalizado', 'NR-6, 6.5.1 e', 'MTE-NR28-S4', 'Fiscalizar o uso e aplicar as medidas cabíveis', { ementa: '206053-1', placas: ['OB-01', 'OB-02', 'OB-03', 'OB-06'] }),
      item('ind-036', 'Fornecimento de EPI registrado (ficha ou sistema)', 'NR-6, 6.5.1 d e 6.5.1.1', 'MTE-NR28-S2', 'Registrar a entrega com assinatura ou meio eletrônico', { ementa: '206052-3' }),
      item('ind-037', 'Empregados orientados e treinados sobre uso, guarda e conservação do EPI', 'NR-6, 6.5.1 b', 'MTE-NR28-S4', 'Treinar e registrar a orientação', { ementa: '206049-3' }),
      item('ind-038', 'Somente EPI com Certificado de Aprovação (CA) válido', 'NR-6, 6.5.1 a', 'MTE-NR28-S3', 'Conferir o CA na compra e substituir os sem CA', { ementa: '206048-5' }),
      item('ind-039', 'EPI danificado ou extraviado substituído imediatamente', 'NR-6, 6.5.1 g', 'MTE-NR28-S3', 'Manter estoque mínimo e trocar na hora', { ementa: '206055-8' }),
    ],
  },
  {
    id: 'ind-area-06-ergonomia',
    nome: 'Ergonomia',
    descricao: 'NR-17 — avaliação ergonômica, cargas e postos de trabalho',
    itens: [
      item('ind-040', 'Avaliação ergonômica preliminar (AEP) das situações de trabalho', 'NR-17, 17.3.1', 'MTE-NR28-S4', 'Realizar a AEP e incluir no PGR', { ementa: '117242-5' }),
      item('ind-041', 'Análise ergonômica do trabalho (AET) quando a AEP indicar', 'NR-17, 17.3.2', 'MTE-NR28-S4', 'Contratar a AET dos postos críticos', { ementa: '117244-1' }),
      item('ind-042', 'Levantamento e transporte manual de cargas sem comprometer a saúde (peso, frequência, auxílios)', 'NR-17, 17.5.1', 'MTE-NR28-S4', 'Adotar carrinhos, limitar pesos e revezar tarefas', { ementa: '117259-0', conferir: true }),
      item('ind-043', 'Postos de trabalho e mobiliário adequados (alturas, alcance, assentos)', 'NR-17, 17.6.1', 'MTE-NR28-S4', 'Adequar bancadas, cadeiras e alcances', { ementa: '117264-6', conferir: true }),
    ],
  },
  {
    id: 'ind-area-07-incendio',
    nome: 'Prevenção e combate a incêndio',
    descricao: 'NR-23 e Corpo de Bombeiros (regras da UF do estabelecimento)',
    itens: [
      item('ind-044', 'Medidas de prevenção contra incêndio conforme a legislação estadual', 'NR-23, 23.3.1', 'MTE-NR28-S4', 'Implantar o projeto de segurança contra incêndio aprovado', { ementa: '123103-0' }),
      item('ind-045', 'Trabalhadores informados sobre extintores, evacuação e alarmes', 'NR-23, 23.3.2 a, b e c', 'MTE-NR28-S3', 'Treinar a brigada e fazer simulado de abandono', { ementa: '123104-9', placas: ['EM-02'] }),
      item('ind-046', 'Saídas de emergência em número suficiente', 'NR-23, 23.3.3', 'MTE-NR28-S4', 'Adequar as saídas ao projeto', { ementa: '123105-7', placas: ['EM-06'] }),
      item('ind-047', 'Saídas e rotas de fuga sinalizadas (placas ou sinais luminosos)', 'NR-23, 23.3.4 e 23.3.4.1', 'MTE-NR28-S4', 'Instalar sinalização e iluminação de emergência', { ementa: '123106-5', placas: ['EM-06', 'EM-02'] }),
      item('ind-048', 'Saídas de emergência destrancadas durante a jornada', 'NR-23, 23.3.5 e 23.3.5.1', 'MTE-NR28-S4', 'Trocar trancas por barras antipânico', { ementa: '123107-3' }),
      item('ind-049', 'Extintores instalados, sinalizados, com piso demarcado e desobstruídos', 'Legislação estadual de SCI — ITs de extintores e sinalização', 'CBM-MEDIDAS-AUSENTES', 'Instalar e sinalizar extintores', { placas: ['EM-01', 'EM-01-PISO'] }),
      item('ind-050', 'Licença do Corpo de Bombeiros (AVCB, CLCB, APPCI ou equivalente da UF)', 'Legislação estadual de SCI — licenciamento', 'CBM-SEM-LICENCA', 'Protocolar o licenciamento no Corpo de Bombeiros'),
      item('ind-051', 'Licença do Corpo de Bombeiros dentro da validade', 'Legislação estadual de SCI — validade da licença', 'CBM-LICENCA-VENCIDA', 'Renovar a licença antes do vencimento'),
      item('ind-052', 'Medidas de segurança contra incêndio com manutenção em dia (extintores, hidrantes, iluminação, alarme)', 'Legislação estadual de SCI — manutenção das medidas', 'CBM-SEM-MANUTENCAO', 'Implantar inspeção mensal dos sistemas', { placas: ['EM-01'] }),
      item('ind-053', 'GLP e inflamáveis armazenados conforme as instruções técnicas', 'Legislação estadual de SCI — ITs de GLP e líquidos inflamáveis', 'CBM-INFLAMAVEIS', 'Adequar a central de GLP e o depósito de inflamáveis', { placas: ['AL-02', 'PR-02', 'PR-01'] }),
    ],
  },
  {
    id: 'ind-area-08-pressao',
    nome: 'Vasos de pressão e caldeiras',
    descricao: 'NR-13 — compressores, autoclaves, caldeiras',
    itens: [
      item('ind-054', 'Vasos de pressão com válvula de segurança, manômetro e dispositivos exigidos', 'NR-13, 13.5.1.2', 'MTE-NR28-S4', 'Instalar e calibrar os dispositivos de segurança', { ementa: '213540-0', conferir: true, placas: ['AL-10'] }),
      item('ind-055', 'Vaso de pressão com placa de identificação e categoria visíveis', 'NR-13, 13.5.1.3', 'MTE-NR28-S3', 'Afixar placa com número, categoria, PMTA e fluido', { ementa: '213541-8', conferir: true, placas: ['ID-08'] }),
      item('ind-056', 'Documentação do vaso (prontuário, registro de segurança, relatórios de inspeção)', 'NR-13, 13.5.1.6', 'MTE-NR28-S3', 'Reconstituir o prontuário com profissional habilitado', { ementa: '213543-4', conferir: true }),
      item('ind-057', 'Caldeira com válvula de segurança, indicador de pressão e sistema de controle', 'NR-13, 13.4.1.2', 'MTE-NR28-S4', 'Adequar os dispositivos e fazer a inspeção de segurança', { ementa: '213514-0', conferir: true, placas: ['AL-07'] }),
    ],
  },
  {
    id: 'ind-area-09-confinado-altura',
    nome: 'Espaço confinado e trabalho em altura',
    descricao: 'NR-33 e NR-35',
    itens: [
      item('ind-058', 'Espaços confinados identificados, sinalizados e com acesso controlado', 'NR-33, 33.3.1 a e b', 'MTE-NR28-S3', 'Cadastrar os espaços, sinalizar e bloquear o acesso', { ementa: '133098-5', conferir: true, placas: ['AL-14'] }),
      item('ind-059', 'Entrada em espaço confinado só com Permissão de Entrada e Trabalho (PET), vigia e trabalhadores capacitados', 'NR-33 — PET e capacitação', 'MTE-NR28-S3', 'Implantar a PET e capacitar vigias, trabalhadores e supervisores', { conferir: true, placas: ['AL-14'] }),
      item('ind-060', 'Trabalho em altura planejado e executado por trabalhador capacitado e autorizado', 'NR-35, 35.4.1', 'MTE-NR28-S4', 'Capacitar (curso NR-35) e autorizar formalmente', { ementa: '135174-5', conferir: true, placas: ['AL-11'] }),
      item('ind-061', 'Trabalho em altura precedido de análise de risco e, quando aplicável, permissão de trabalho', 'NR-35, 35.3.1 b', 'MTE-NR28-S3', 'Implantar análise de risco e permissão de trabalho', { ementa: '135165-6', conferir: true }),
    ],
  },
  {
    id: 'ind-area-10-quimicos',
    nome: 'Produtos químicos e sinalização',
    descricao: 'NR-26 — sinalização de segurança, rotulagem e FDS',
    itens: [
      item('ind-062', 'Sinalização de segurança nos locais de trabalho', 'NR-26, 26.3.1 a 26.3.4', 'MTE-NR28-S2', 'Instalar a sinalização do projeto', { ementa: '126056-1', conferir: true, placas: ['OB-01', 'PR-01'] }),
      item('ind-063', 'Produtos químicos com rótulo preventivo (inclusive os fracionados)', 'NR-26, 26.4.2.2', 'MTE-NR28-S3', 'Rotular recipientes e embalagens fracionadas', { ementa: '126058-8', conferir: true, placas: ['AL-09', 'AL-02'] }),
      item('ind-064', 'Ficha com dados de segurança (FDS) disponível aos trabalhadores', 'NR-26, 26.4.3.1 a 26.4.3.3', 'MTE-NR28-S4', 'Obter as FDS dos fornecedores e deixá-las acessíveis', { ementa: '126060-0', conferir: true, placas: ['EM-07'] }),
      item('ind-065', 'Trabalhadores treinados sobre rótulos, FDS e riscos dos produtos', 'NR-26, 26.5.1', 'MTE-NR28-S2', 'Treinar e registrar', { ementa: '126061-8', conferir: true }),
      item('ind-066', 'Lava-olhos e chuveiro de emergência onde há produtos corrosivos', 'PGR (NR-1) — medida de emergência', 'MTE-NR28-S3', 'Instalar lava-olhos e chuveiro sinalizados', { conferir: true, placas: ['EM-04'] }),
    ],
  },
  {
    id: 'ind-area-11-sanitarias',
    nome: 'Condições sanitárias e de conforto',
    descricao: 'NR-24 — sanitários, vestiários, refeitório e água potável',
    itens: [
      item('ind-067', 'Instalações sanitárias em número suficiente, limpas e separadas por sexo', 'NR-24, 24.2.1', 'MTE-NR28-S2', 'Adequar o número de bacias e lavatórios', { ementa: '124250-4' }),
      item('ind-068', 'Vestiários com armários individuais (troca de roupa ou uniforme)', 'NR-24, 24.4.1', 'MTE-NR28-S2', 'Instalar vestiários e armários', { ementa: '124260-1', conferir: true }),
      item('ind-069', 'Local para refeições em condições de conforto e higiene', 'NR-24, 24.5.1', 'MTE-NR28-S2', 'Adequar o refeitório', { ementa: '124267-9', conferir: true }),
      item('ind-070', 'Água potável e fresca disponível nos locais de trabalho', 'NR-24 — água potável', 'MTE-NR28-S2', 'Instalar bebedouros e laudo de potabilidade', { conferir: true }),
    ],
  },
];

/** Copia itens deste modelo para outro, com id novo (prefixo + numero). */
export function itensDaIndustria(ids: string[], prefixo: string): ItemDoModelo[] {
  const todos = AREAS.flatMap((a) => a.itens);
  return ids.map((id) => {
    const it = todos.find((x) => x.id === id);
    if (!it) throw new Error(`Item ${id} não existe no modelo da indústria`);
    return { ...JSON.parse(JSON.stringify(it)), id: id.replace(/^ind-/, prefixo) };
  });
}

export function modeloIndustria(organizationId = ''): ModeloDeChecklist {
  return {
    id: ID_DO_MODELO_INDUSTRIA,
    organization_id: organizationId,
    nome: 'Inspeção — Indústria (por área)',
    descricao:
      'Checklist de campo para indústria de transformação: NRs por área, com multa pela gradação da NR-28 (grau e tipo do Anexo II, faixa pelo número de empregados) e os itens do Corpo de Bombeiros da UF.',
    ramo: 'INDUSTRIA',
    norma_principal: 'NR-1, 5, 6, 7, 10, 11, 12, 13, 17, 23, 24, 26, 33 e 35',
    versao: '2026.1',
    areas: JSON.parse(JSON.stringify(AREAS)),
    origem: 'PADRAO_DO_SISTEMA',
    ativo: true,
    created_at: '2026-11-29T00:00:00.000Z',
    updated_at: '2026-11-29T00:00:00.000Z',
  };
}
