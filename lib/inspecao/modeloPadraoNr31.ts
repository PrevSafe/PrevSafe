/**
 * Modelo padrao: checklist NR-31 por area de fazenda.
 *
 * Gerado a partir do projeto de sinalizacao e da planilha de estimativa de
 * multas (itens da NR-31 com codigo de ementa do Anexo II da NR-28, na
 * redacao da Portaria MTE 104/2026), mais uma area para os orgaos que nao
 * sao o MTE. Os itens marcados ementa_a_conferir citam NR-12, NR-13 ou NR-20
 * sem codigo: confira o Anexo II da NR-28 antes de usar em defesa formal.
 *
 * O item guarda so o CODIGO da regra de multa. O valor fica na tabela de
 * multas (lib/inspecao/tabelaPadrao.ts) e muda por versao.
 */
import type { AreaDoModelo, ModeloDeChecklist } from '@/types/inspecao';

export const ID_DO_MODELO_NR31 = 'modelo-nr31-fazenda';

const AREAS: AreaDoModelo[] = [
  {
    "id": "area-01-agrotoxicos-deposito",
    "nome": "Agrotóxicos – Depósito",
    "itens": [
      {
        "id": "nr31-001",
        "requisito": "Edificação de agrotóxicos com paredes e cobertura resistentes",
        "referencia": "31.7.14 a",
        "acao_sugerida": "Reformar paredes e cobertura do depósito",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231265-4"
      },
      {
        "id": "nr31-002",
        "requisito": "Acesso restrito a trabalhadores capacitados, porta trancada",
        "referencia": "31.7.14 b",
        "acao_sugerida": "Instalar fechadura, controle de chaves e lista de autorizados",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231266-2",
        "placas": [
          "PR-03",
          "AG-02"
        ]
      },
      {
        "id": "nr31-003",
        "requisito": "Ventilação comunicando só com o exterior, com proteção contra animais",
        "referencia": "31.7.14 c",
        "acao_sugerida": "Instalar aberturas teladas para o exterior",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231267-0"
      },
      {
        "id": "nr31-004",
        "requisito": "Placas ou cartazes com símbolos de perigo afixados no depósito",
        "referencia": "31.7.14 d",
        "acao_sugerida": "Afixar placas AG-02, AL-01, PR-01, PR-03",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231268-9",
        "placas": [
          "AG-02",
          "AL-01",
          "PR-05"
        ]
      },
      {
        "id": "nr31-005",
        "requisito": "Superfícies que permitam limpeza e descontaminação",
        "referencia": "31.7.14 e",
        "acao_sugerida": "Impermeabilizar piso e paredes",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231269-7"
      },
      {
        "id": "nr31-006",
        "requisito": "Depósito a mais de 15 m de habitações e de locais com alimentos ou medicamentos",
        "referencia": "31.7.14 f",
        "acao_sugerida": "Relocar depósito ou os itens próximos",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231270-0"
      },
      {
        "id": "nr31-007",
        "requisito": "Produtos em embalagens originais, com rótulo e bula",
        "referencia": "31.7.13",
        "acao_sugerida": "Recolher produtos fracionados ou sem rótulo",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231264-6"
      },
      {
        "id": "nr31-008",
        "requisito": "Embalagens sobre estrados, sem contato com o piso",
        "referencia": "31.7.15 a",
        "acao_sugerida": "Providenciar paletes ou estrados",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231273-5"
      },
      {
        "id": "nr31-009",
        "requisito": "Produtos inflamáveis em local ventilado e protegido contra centelhas",
        "referencia": "31.7.15 b",
        "acao_sugerida": "Segregar inflamáveis e revisar instalação elétrica",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231274-3",
        "placas": [
          "AL-02",
          "PR-01",
          "PR-02"
        ]
      },
      {
        "id": "nr31-010",
        "requisito": "Pequenas quantidades (até 100 L ou 100 kg) em armário exclusivo e trancado",
        "referencia": "31.7.16",
        "acao_sugerida": "Adquirir armário metálico com chave",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231275-1",
        "placas": [
          "AL-01"
        ]
      }
    ]
  },
  {
    "id": "area-02-agrotoxicos-manuseio-e-aplicacao",
    "nome": "Agrotóxicos – Manuseio e aplicação",
    "itens": [
      {
        "id": "nr31-011",
        "requisito": "Sem manipulação de agrotóxicos por menores de 18 anos",
        "referencia": "31.7.3 b",
        "acao_sugerida": "Afastar menores imediatamente",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231224-7"
      },
      {
        "id": "nr31-012",
        "requisito": "Ninguém entra em área tratada antes do intervalo de reentrada sem o EPI da bula",
        "referencia": "31.7.3 d",
        "acao_sugerida": "Instituir controle de reentrada e orientar equipes",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231226-3",
        "placas": [
          "AG-01"
        ]
      },
      {
        "id": "nr31-013",
        "requisito": "Aplicação de agrotóxicos sem uso de roupas pessoais (só vestimenta fornecida)",
        "referencia": "31.7.3 g",
        "acao_sugerida": "Fornecer vestimenta de aplicação e proibir roupa pessoal",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231229-8",
        "placas": [
          "OB-07"
        ]
      },
      {
        "id": "nr31-014",
        "requisito": "Sem reutilização de embalagens vazias de agrotóxicos",
        "referencia": "31.7.3 h",
        "acao_sugerida": "Recolher embalagens e destinar à devolução",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231230-1",
        "placas": [
          "PR-08",
          "AG-05"
        ]
      },
      {
        "id": "nr31-015",
        "requisito": "Agrotóxicos não transportados junto com alimentos, rações ou objetos pessoais",
        "referencia": "31.7.3 j",
        "acao_sugerida": "Adequar compartimento de carga exclusivo",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231232-8"
      },
      {
        "id": "nr31-016",
        "requisito": "Tanque de água de agrotóxicos usado só para esse fim",
        "referencia": "31.7.3 k",
        "acao_sugerida": "Identificar tanque exclusivo",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231233-6"
      },
      {
        "id": "nr31-017",
        "requisito": "Equipamentos de aplicação não lavados em cursos d'água",
        "referencia": "31.7.3 l",
        "acao_sugerida": "Criar área de lavagem com contenção",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231234-4",
        "placas": [
          "PR-10"
        ]
      },
      {
        "id": "nr31-018",
        "requisito": "Trabalhadores e agrotóxicos não transportados juntos sem compartimento estanque",
        "referencia": "31.7.3 m",
        "acao_sugerida": "Separar transporte de pessoas e de produtos",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231235-2"
      },
      {
        "id": "nr31-019",
        "requisito": "Capacitação de 20 h para trabalhadores expostos diretamente",
        "referencia": "31.7.5",
        "acao_sugerida": "Realizar curso de 20 h com certificado",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231243-3"
      },
      {
        "id": "nr31-020",
        "requisito": "Áreas tratadas sinalizadas com o período de reentrada",
        "referencia": "31.7.8",
        "acao_sugerida": "Instalar placas AG-01 nos acessos dos talhões",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231256-5",
        "placas": [
          "AG-01"
        ]
      },
      {
        "id": "nr31-021",
        "requisito": "Equipamentos de aplicação inspecionados e sem vazamentos",
        "referencia": "31.7.10",
        "acao_sugerida": "Implantar checklist pré-uso do pulverizador",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231258-1"
      },
      {
        "id": "nr31-022",
        "requisito": "Lavagem e efluentes sem contaminar fontes de água",
        "referencia": "31.7.12",
        "acao_sugerida": "Construir piso com caixa coletora",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231263-8",
        "placas": [
          "PR-10"
        ]
      },
      {
        "id": "nr31-023",
        "requisito": "Transporte de agrotóxicos em recipientes rotulados, resistentes e herméticos",
        "referencia": "31.7.17",
        "acao_sugerida": "Adequar recipientes e veículo de transporte",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231279-4"
      },
      {
        "id": "nr31-078",
        "requisito": "Embalagens vazias devolvidas em até 1 ano, com comprovante",
        "referencia": "Lei 14.785/2023, art. 41, § 2º",
        "acao_sugerida": "Organizar devolução e arquivar comprovantes",
        "gravidade": "ALTA",
        "orgao": "MAPA_ADAB",
        "codigo_regra": "MAPA-ART55",
        "placas": [
          "AG-05"
        ]
      }
    ]
  },
  {
    "id": "area-03-agrotoxicos-epi-e-higiene",
    "nome": "Agrotóxicos – EPI e higiene",
    "itens": [
      {
        "id": "nr31-024",
        "requisito": "EPI e vestimentas adequados aos riscos, fornecidos sem ônus",
        "referencia": "31.7.6 a",
        "acao_sugerida": "Adquirir kits de EPI conforme bula",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231247-6",
        "placas": [
          "OB-07",
          "OB-05",
          "OB-04"
        ]
      },
      {
        "id": "nr31-025",
        "requisito": "Descontaminação de EPI e vestimentas pelo empregador ao fim de cada jornada",
        "referencia": "31.7.6 c",
        "acao_sugerida": "Implantar lavanderia exclusiva e registro",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231249-2",
        "placas": [
          "AG-04"
        ]
      },
      {
        "id": "nr31-026",
        "requisito": "Água, sabão e toalhas para higiene pessoal",
        "referencia": "31.7.6 d",
        "acao_sugerida": "Instalar ponto de higiene na área de calda",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231250-6",
        "placas": [
          "OB-08"
        ]
      },
      {
        "id": "nr31-027",
        "requisito": "Local adequado para banho e guarda de roupas pessoais",
        "referencia": "31.7.6 e",
        "acao_sugerida": "Adequar vestiário dos aplicadores",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231251-4",
        "placas": [
          "AG-06"
        ]
      },
      {
        "id": "nr31-028",
        "requisito": "EPI contaminado não levado para fora do local de trabalho",
        "referencia": "31.7.6 f",
        "acao_sugerida": "Orientar equipes e controlar a saída de EPI",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231252-2"
      },
      {
        "id": "nr31-029",
        "requisito": "Banho garantido após manuseio ou aplicação",
        "referencia": "31.7.6.1",
        "acao_sugerida": "Incluir banho na rotina e no horário",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231254-9",
        "placas": [
          "AG-06"
        ]
      }
    ]
  },
  {
    "id": "area-04-primeiros-socorros",
    "nome": "Primeiros socorros",
    "itens": [
      {
        "id": "nr31-030",
        "requisito": "Material de primeiros socorros e pessoa capacitada",
        "referencia": "31.3.9 e 31.3.9.1",
        "acao_sugerida": "Montar kit e capacitar socorrista",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231143-7",
        "placas": [
          "EM-03",
          "EM-04"
        ]
      },
      {
        "id": "nr31-031",
        "requisito": "Remoção de acidentados garantida, sem ônus",
        "referencia": "31.3.10 e 31.3.10.1",
        "acao_sugerida": "Definir veículo e plano de remoção",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231144-5",
        "placas": [
          "EM-05"
        ]
      }
    ]
  },
  {
    "id": "area-05-epi-geral",
    "nome": "EPI geral",
    "itens": [
      {
        "id": "nr31-032",
        "requisito": "EPI adequados aos riscos fornecidos gratuitamente",
        "referencia": "31.6.1",
        "acao_sugerida": "Revisar matriz de EPI e fichas de entrega",
        "gravidade": "MEDIA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231215-8",
        "placas": [
          "OB-01"
        ]
      },
      {
        "id": "nr31-033",
        "requisito": "Proteções específicas: chapéu, perneira, colete refletivo e outras",
        "referencia": "31.6.2 a–g",
        "acao_sugerida": "Fornecer itens de 31.6.2 conforme atividade",
        "gravidade": "MEDIA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231216-6",
        "placas": [
          "OB-01"
        ]
      }
    ]
  },
  {
    "id": "area-06-vias-e-transporte",
    "nome": "Vias e transporte",
    "itens": [
      {
        "id": "nr31-034",
        "requisito": "Vias internas sinalizadas e com proteção contra queda de veículos",
        "referencia": "31.3.5 d",
        "acao_sugerida": "Instalar placas TR e defensas ou leiras",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231127-5",
        "placas": [
          "TR-01",
          "TR-03",
          "TR-05"
        ]
      },
      {
        "id": "nr31-035",
        "requisito": "Veículo de transporte de trabalhadores com autorização da autoridade competente",
        "referencia": "31.9.1 a",
        "acao_sugerida": "Obter autorização e vistoria",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231290-5"
      },
      {
        "id": "nr31-036",
        "requisito": "Todos os passageiros transportados sentados",
        "referencia": "31.9.1 b",
        "acao_sugerida": "Controlar lotação",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231291-3",
        "placas": [
          "ID-06"
        ]
      },
      {
        "id": "nr31-037",
        "requisito": "Motorista habilitado e identificado",
        "referencia": "31.9.1 c",
        "acao_sugerida": "Verificar CNH e identificar o condutor",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231292-1",
        "placas": [
          "ID-03"
        ]
      },
      {
        "id": "nr31-038",
        "requisito": "Compartimento de ferramentas separado dos passageiros",
        "referencia": "31.9.1 d",
        "acao_sugerida": "Instalar compartimento fixo",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231293-0",
        "placas": [
          "ID-06"
        ]
      },
      {
        "id": "nr31-039",
        "requisito": "Registrador de velocidade (tacógrafo) em veículo com mais de 10 lugares",
        "referencia": "31.9.1 e",
        "acao_sugerida": "Instalar e aferir tacógrafo",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231294-8"
      },
      {
        "id": "nr31-040",
        "requisito": "Instruções de segurança afixadas no veículo",
        "referencia": "31.9.1 f",
        "acao_sugerida": "Afixar instruções ID-06",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231295-6",
        "placas": [
          "ID-06"
        ]
      }
    ]
  },
  {
    "id": "area-07-instalacoes-eletricas",
    "nome": "Instalações elétricas",
    "itens": [
      {
        "id": "nr31-041",
        "requisito": "Quadros elétricos identificados e sinalizados quanto ao risco",
        "referencia": "31.10.2.1 g",
        "acao_sugerida": "Afixar AL-03 e identificação",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231315-4",
        "placas": [
          "ID-05",
          "AL-03"
        ]
      },
      {
        "id": "nr31-042",
        "requisito": "Circuitos dos quadros identificados",
        "referencia": "31.10.2.1 i",
        "acao_sugerida": "Etiquetar circuitos",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231317-0",
        "placas": [
          "ID-05"
        ]
      },
      {
        "id": "nr31-043",
        "requisito": "Aterramento das instalações elétricas",
        "referencia": "31.10.2.2",
        "acao_sugerida": "Executar e medir aterramento",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231318-9"
      },
      {
        "id": "nr31-044",
        "requisito": "Serviços em eletricidade só por trabalhadores capacitados",
        "referencia": "31.10.5",
        "acao_sugerida": "Capacitar e autorizar eletricistas (NR-10)",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231322-7",
        "placas": [
          "AL-03"
        ]
      },
      {
        "id": "nr31-045",
        "requisito": "Cercas elétricas sinalizadas",
        "referencia": "31.10.7",
        "acao_sugerida": "Instalar placas AL-13",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231324-3",
        "placas": [
          "AL-13"
        ]
      }
    ]
  },
  {
    "id": "area-08-ferramentas-manuais",
    "nome": "Ferramentas manuais",
    "itens": [
      {
        "id": "nr31-046",
        "requisito": "Ferramentas adequadas fornecidas gratuitamente",
        "referencia": "31.11.1",
        "acao_sugerida": "Repor ferramentas inadequadas",
        "gravidade": "MEDIA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231326-0"
      },
      {
        "id": "nr31-047",
        "requisito": "Cabos de ferramentas firmes e em bom estado",
        "referencia": "31.11.3",
        "acao_sugerida": "Substituir cabos danificados",
        "gravidade": "MEDIA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231328-6"
      },
      {
        "id": "nr31-048",
        "requisito": "Ferramentas de corte guardadas e transportadas em bainha",
        "referencia": "31.11.4",
        "acao_sugerida": "Fornecer bainhas",
        "gravidade": "MEDIA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231329-4"
      }
    ]
  },
  {
    "id": "area-09-maquinas-e-oficina",
    "nome": "Máquinas e oficina",
    "itens": [
      {
        "id": "nr31-049",
        "requisito": "Máquinas em reparo ou descarte segregadas, bloqueadas e sinalizadas",
        "referencia": "31.12.5",
        "acao_sugerida": "Implantar bloqueio e etiqueta PR-09",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231333-2",
        "placas": [
          "PR-09"
        ]
      },
      {
        "id": "nr31-050",
        "requisito": "Sem transporte de pessoas em máquinas e implementos",
        "referencia": "31.12.7",
        "acao_sugerida": "Afixar PR-06 e fiscalizar",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231335-9",
        "placas": [
          "PR-06"
        ]
      },
      {
        "id": "nr31-051",
        "requisito": "Transmissões de força (correias, polias, engrenagens) protegidas",
        "referencia": "31.12.24",
        "acao_sugerida": "Instalar proteções fixas",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231381-2",
        "placas": [
          "AL-04",
          "OB-12"
        ]
      },
      {
        "id": "nr31-052",
        "requisito": "Colhedoras com proteções e sinalização de riscos",
        "referencia": "31.12.25",
        "acao_sugerida": "Recompor proteções e adesivos",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231382-0",
        "placas": [
          "AL-04"
        ]
      },
      {
        "id": "nr31-053",
        "requisito": "Eixo cardã e tomada de potência protegidos",
        "referencia": "31.12.27",
        "acao_sugerida": "Instalar ou substituir proteções do cardã",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231384-7",
        "placas": [
          "AL-04",
          "OB-12"
        ]
      },
      {
        "id": "nr31-054",
        "requisito": "Máquinas autopropelidas com faróis, buzina, retrovisor e alarme de ré",
        "referencia": "31.12.37",
        "acao_sugerida": "Instalar itens faltantes",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231394-4"
      },
      {
        "id": "nr31-055",
        "requisito": "Estrutura de proteção na capotagem (EPC) e cinto de segurança",
        "referencia": "31.12.38",
        "acao_sugerida": "Instalar EPC e cinto",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231396-0",
        "placas": [
          "OB-09"
        ]
      },
      {
        "id": "nr31-056",
        "requisito": "Motores de combustão sem operar em local fechado sem ventilação",
        "referencia": "31.12.44",
        "acao_sugerida": "Adequar exaustão (geradores e compressores)",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231407-0"
      },
      {
        "id": "nr31-057",
        "requisito": "Manutenção com máquina parada e por trabalhador capacitado",
        "referencia": "31.12.47",
        "acao_sugerida": "Procedimento de manutenção e capacitação",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231416-9",
        "placas": [
          "PR-09"
        ]
      },
      {
        "id": "nr31-058",
        "requisito": "Intervenção com máquina em movimento só com proteção e sinalização",
        "referencia": "31.12.49",
        "acao_sugerida": "Procedimento de abastecimento e regulagem",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231418-5",
        "placas": [
          "AL-04"
        ]
      },
      {
        "id": "nr31-059",
        "requisito": "Sinalização de rotação residual após desligamento",
        "referencia": "31.12.51",
        "acao_sugerida": "Afixar adesivos de rotação residual",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231420-7",
        "placas": [
          "AL-04"
        ]
      },
      {
        "id": "nr31-060",
        "requisito": "Proteções recolocadas após a manutenção",
        "referencia": "31.12.52",
        "acao_sugerida": "Checklist de liberação pós-manutenção",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231421-5",
        "placas": [
          "OB-12"
        ]
      },
      {
        "id": "nr31-061",
        "requisito": "Operadores capacitados para a máquina que operam",
        "referencia": "31.12.66",
        "acao_sugerida": "Capacitar e emitir crachá ID-03",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231441-0"
      },
      {
        "id": "nr31-062",
        "requisito": "Esmeril, torno e furadeira de bancada com proteções e parada de emergência",
        "referencia": "NR-12",
        "acao_sugerida": "Instalar coifas, protetores e botões de emergência",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa_a_conferir": true,
        "placas": [
          "OB-03",
          "AL-12"
        ]
      },
      {
        "id": "nr31-063",
        "requisito": "Reservatório do compressor enquadrado na NR-13 com prontuário e inspeção",
        "referencia": "NR-13",
        "acao_sugerida": "Verificar P×V e regularizar documentação",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa_a_conferir": true,
        "placas": [
          "AL-10"
        ]
      }
    ]
  },
  {
    "id": "area-10-espaco-confinado-e-altura",
    "nome": "Espaço confinado e altura",
    "itens": [
      {
        "id": "nr31-064",
        "requisito": "Espaços confinados (caixas d'água fechadas, silos, tanques) com medidas de controle e sinalização",
        "referencia": "31.13.13 e subitens",
        "acao_sugerida": "Permissão de entrada, sinalização AL-14, capacitação",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231487-8 e seguintes",
        "placas": [
          "AL-14"
        ]
      },
      {
        "id": "nr31-065",
        "requisito": "Aptidão para trabalho em altura registrada no ASO",
        "referencia": "31.15.7",
        "acao_sugerida": "Incluir aptidão no PCMSO/ASO",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231537-8",
        "placas": [
          "AL-11"
        ]
      },
      {
        "id": "nr31-066",
        "requisito": "Capacitação para trabalho em altura (mínimo 8 h)",
        "referencia": "31.15.9",
        "acao_sugerida": "Realizar curso de 8 h",
        "gravidade": "CRITICA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231540-8",
        "placas": [
          "AL-11"
        ]
      }
    ]
  },
  {
    "id": "area-11-armazenagem",
    "nome": "Armazenagem",
    "itens": [
      {
        "id": "nr31-067",
        "requisito": "Materiais afastados 0,50 m das paredes, sem obstruir passagens",
        "referencia": "31.14.7",
        "acao_sugerida": "Reorganizar almoxarifado e depósitos",
        "gravidade": "MEDIA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231518-1",
        "placas": [
          "ID-02"
        ]
      },
      {
        "id": "nr31-068",
        "requisito": "Pilhas estáveis e de altura segura",
        "referencia": "31.14.8",
        "acao_sugerida": "Refazer pilhas e limitar altura",
        "gravidade": "MEDIA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231519-0"
      }
    ]
  },
  {
    "id": "area-12-areas-de-vivencia",
    "nome": "Áreas de vivência",
    "itens": [
      {
        "id": "nr31-069",
        "requisito": "Instalações sanitárias na proporção exigida (lavatório, vaso, mictório, chuveiro)",
        "referencia": "31.17.3.1 a–d",
        "acao_sugerida": "Construir ou adequar sanitários",
        "gravidade": "MEDIA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231572-6 a 231575-0"
      },
      {
        "id": "nr31-070",
        "requisito": "Local para refeição com condições de higiene e conforto",
        "referencia": "31.17.4.1",
        "acao_sugerida": "Adequar refeitório",
        "gravidade": "MEDIA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231591-2 a 231597-1"
      },
      {
        "id": "nr31-071",
        "requisito": "Instalações sanitárias nas frentes de trabalho",
        "referencia": "31.17.5.1",
        "acao_sugerida": "Disponibilizar sanitários móveis",
        "gravidade": "MEDIA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231598-0"
      }
    ]
  },
  {
    "id": "area-13-combustiveis-e-incendio",
    "nome": "Combustíveis e incêndio",
    "itens": [
      {
        "id": "nr31-072",
        "requisito": "Medidas de prevenção de incêndio conforme a legislação estadual",
        "referencia": "31.16.9",
        "acao_sugerida": "Adequar ao projeto aprovado pelo Corpo de Bombeiros",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa": "231557-2",
        "placas": [
          "EM-01",
          "EM-06"
        ]
      },
      {
        "id": "nr31-073",
        "requisito": "Tanques de combustível com bacia de contenção e instalação conforme NR-20",
        "referencia": "NR-20",
        "acao_sugerida": "Construir bacia e regularizar instalação",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa_a_conferir": true,
        "placas": [
          "ID-01",
          "AL-02",
          "PR-01"
        ]
      },
      {
        "id": "nr31-074",
        "requisito": "Capacitação NR-20 de quem abastece e opera a instalação",
        "referencia": "NR-20",
        "acao_sugerida": "Realizar curso conforme a classe",
        "gravidade": "ALTA",
        "orgao": "MTE",
        "codigo_regra": "MTE-RURAL-ART18",
        "ementa_a_conferir": true,
        "placas": [
          "OB-10",
          "PR-04"
        ]
      },
      {
        "id": "nr31-075",
        "requisito": "Extintores instalados, sinalizados e com marcação de piso",
        "referencia": "Legislação estadual de SCI — ITs de extintores e sinalização",
        "acao_sugerida": "Instalar e sinalizar extintores",
        "gravidade": "ALTA",
        "orgao": "CBM",
        "codigo_regra": "CBM-MEDIDAS-AUSENTES",
        "placas": [
          "EM-01",
          "EM-01-PISO"
        ]
      },
      {
        "id": "nr31-076",
        "requisito": "Sinalização de emergência (rotas, saídas, telefones)",
        "referencia": "Legislação estadual de SCI — IT de sinalização de emergência",
        "acao_sugerida": "Instalar placas EM",
        "gravidade": "ALTA",
        "orgao": "CBM",
        "codigo_regra": "CBM-MEDIDAS-AUSENTES",
        "placas": [
          "EM-06",
          "EM-02",
          "EM-05"
        ]
      },
      {
        "id": "nr31-077",
        "requisito": "Ponto de abastecimento autorizado",
        "referencia": "Res. ANP 939/2023; Lei 9.847/1999, art. 3º, I",
        "acao_sugerida": "Solicitar autorização na ANP",
        "gravidade": "ALTA",
        "orgao": "ANP",
        "codigo_regra": "ANP-ART3-I",
        "placas": [
          "PR-04",
          "OB-10"
        ]
      }
    ]
  },
  {
    "id": "area-14-licencas-outros-orgaos",
    "nome": "Licenças e outros órgãos",
    "descricao": "Corpo de Bombeiros (regras da UF do estabelecimento), ANP, MAPA/defesa agropecuária e órgão ambiental",
    "itens": [
      {
        "id": "orgaos-001",
        "orgao": "CBM",
        "codigo_regra": "CBM-SEM-LICENCA",
        "requisito": "Edificações e áreas de risco com licença do Corpo de Bombeiros (AVCB, CLCB, APPCI ou equivalente da UF)",
        "referencia": "Legislação estadual de SCI — licenciamento",
        "acao_sugerida": "Protocolar o processo de licenciamento no Corpo de Bombeiros",
        "gravidade": "ALTA"
      },
      {
        "id": "orgaos-002",
        "orgao": "CBM",
        "codigo_regra": "CBM-LICENCA-VENCIDA",
        "requisito": "Licença do Corpo de Bombeiros dentro da validade",
        "referencia": "Legislação estadual de SCI — validade da licença",
        "acao_sugerida": "Renovar a licença antes do vencimento",
        "gravidade": "MEDIA"
      },
      {
        "id": "orgaos-003",
        "orgao": "CBM",
        "codigo_regra": "CBM-SEM-MANUTENCAO",
        "requisito": "Medidas de segurança contra incêndio com manutenção em dia (extintores na validade, iluminação e sinalização funcionando)",
        "referencia": "Legislação estadual de SCI — manutenção das medidas",
        "acao_sugerida": "Implantar inspeção mensal dos sistemas",
        "gravidade": "MEDIA",
        "placas": [
          "EM-01",
          "EM-06"
        ]
      },
      {
        "id": "orgaos-004",
        "orgao": "CBM",
        "codigo_regra": "CBM-INFLAMAVEIS",
        "requisito": "GLP e inflamáveis armazenados conforme as instruções técnicas do Corpo de Bombeiros",
        "referencia": "Legislação estadual de SCI — ITs de GLP e líquidos inflamáveis",
        "acao_sugerida": "Adequar a central de GLP e o armazenamento de inflamáveis",
        "gravidade": "ALTA",
        "placas": [
          "AL-02",
          "PR-02"
        ]
      },
      {
        "id": "orgaos-005",
        "orgao": "ANP",
        "codigo_regra": "ANP-ART3-IX",
        "requisito": "Tanque de combustível com bacia de contenção, aterramento e instalação conforme as normas",
        "referencia": "Lei 9.847/1999, art. 3º, IX",
        "acao_sugerida": "Adequar a instalação do ponto de abastecimento",
        "gravidade": "ALTA",
        "placas": [
          "ID-01"
        ]
      },
      {
        "id": "orgaos-006",
        "orgao": "ANP",
        "codigo_regra": "ANP-ART3-XII",
        "requisito": "Alterações do ponto de abastecimento comunicadas à ANP (tanques, capacidade, responsável)",
        "referencia": "Lei 9.847/1999, art. 3º, XII",
        "acao_sugerida": "Atualizar o cadastro na ANP",
        "gravidade": "BAIXA"
      },
      {
        "id": "orgaos-007",
        "orgao": "MAPA_ADAB",
        "codigo_regra": "MAPA-ART55",
        "requisito": "Agrotóxicos aplicados com receituário agronômico e conforme receita e bula",
        "referencia": "Lei 14.785/2023, art. 55",
        "acao_sugerida": "Exigir receituário antes da compra e da aplicação",
        "gravidade": "ALTA"
      },
      {
        "id": "orgaos-008",
        "orgao": "MAPA_ADAB",
        "codigo_regra": "MAPA-ART55",
        "requisito": "Depósito de agrotóxicos conforme as normas de armazenamento",
        "referencia": "Lei 14.785/2023, art. 55",
        "acao_sugerida": "Adequar o depósito (local, ventilação, sinalização, separação)",
        "gravidade": "ALTA",
        "placas": [
          "AG-02"
        ]
      },
      {
        "id": "orgaos-009",
        "orgao": "MAPA_ADAB",
        "codigo_regra": "MAPA-ART55",
        "requisito": "Transporte de agrotóxicos separado de pessoas, alimentos e ração",
        "referencia": "Lei 14.785/2023, art. 55",
        "acao_sugerida": "Definir veículo e acondicionamento para o transporte",
        "gravidade": "ALTA"
      },
      {
        "id": "orgaos-010",
        "orgao": "MAPA_ADAB",
        "codigo_regra": "MAPA-ART55",
        "requisito": "Somente agrotóxicos registrados, com nota fiscal, na propriedade",
        "referencia": "Lei 14.785/2023, art. 55 e art. 56",
        "acao_sugerida": "Recolher e destinar produto irregular",
        "gravidade": "CRITICA"
      },
      {
        "id": "orgaos-011",
        "orgao": "AMBIENTAL",
        "codigo_regra": "AMB-DEC6514-ART64",
        "requisito": "Embalagens e restos de agrotóxicos sem descarte, queima ou enterro irregular",
        "referencia": "Decreto 6.514/2008, art. 64",
        "acao_sugerida": "Recolher e destinar pela central de recebimento",
        "gravidade": "ALTA",
        "placas": [
          "PR-08"
        ]
      },
      {
        "id": "orgaos-012",
        "orgao": "AMBIENTAL",
        "codigo_regra": "AMB-DEC6514-ART62",
        "requisito": "Sem vazamento de combustível ou óleo no solo ou na água",
        "referencia": "Decreto 6.514/2008, art. 62, V",
        "acao_sugerida": "Conter o vazamento, recolher o solo contaminado e instalar caixa separadora",
        "gravidade": "ALTA"
      }
    ]
  }
];

export function modeloPadraoNr31(organizationId = ''): ModeloDeChecklist {
  return {
    id: ID_DO_MODELO_NR31,
    organization_id: organizationId,
    nome: 'Inspeção NR-31 — Fazenda (por área)',
    descricao:
      'Checklist de campo para estabelecimentos rurais: NR-31 por área, com os itens de Corpo de Bombeiros (regras da UF do estabelecimento), ANP, MAPA/defesa agropecuária e órgão ambiental.',
    norma_principal: 'NR-31',
    ramo: 'RURAL',
    versao: '2026.2',
    areas: JSON.parse(JSON.stringify(AREAS)),
    origem: 'PADRAO_DO_SISTEMA',
    ativo: true,
    created_at: '2026-11-29T00:00:00.000Z',
    updated_at: '2026-11-29T00:00:00.000Z',
  };
}
