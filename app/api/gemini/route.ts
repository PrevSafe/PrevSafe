import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { consultarGrauDeRisco } from "@/lib/nr4AnexoI";
import { exigirMembroDaEquipe, autorizacaoNegada } from "@/lib/autorizacaoApi";

export const dynamic = 'force-dynamic';

/**
 * Copiloto de IA (Gemini).
 *
 * Trava da Fase 0: a rota era publica -- qualquer um na internet fazia POST,
 * consumia a chave do modelo e, sem chave ou com erro, recebia um
 * parecer-modelo fixo (matriz de riscos, orcamento e multas inventados) que
 * a tela apresentava como "Parecer Tecnico Gerado", sem dizer a origem.
 *
 * Agora:
 *   1. exige sessao Supabase valida e papel de equipe em prevsafe_members
 *      (lib/autorizacaoApi.ts, o mesmo padrao das rotas app/api/admin/*);
 *   2. sem chave configurada ou com erro do modelo, responde ERRO honesto --
 *      nenhum texto-modelo e devolvido como se fosse analise;
 *   3. a resposta declara a origem (origem/modelo) para a tela rotular.
 */

const MODELO = "gemini-3.7-flash";
const ACOES = ['analyze_cnae', 'draft_proposal', 'review_field_notes'] as const;
type Acao = (typeof ACOES)[number];

/** Tetos de tamanho: a rota nao e um canal para despejar documento inteiro no modelo. */
const LIMITES = { companyName: 200, cnae: 20, serviceType: 200, fieldNotes: 8000 };

function erro(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status });
}

function textoLimitado(valor: unknown, limite: number): string {
  return typeof valor === 'string' ? valor.trim().slice(0, limite) : '';
}

export async function POST(req: NextRequest) {
  const auth = await exigirMembroDaEquipe(req);
  if (autorizacaoNegada(auth)) return auth.resposta;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return erro('Requisição inválida.', 400);
  }

  const action = body.action as Acao;
  if (!ACOES.includes(action)) {
    return erro('Ação não reconhecida.', 400);
  }

  const companyName = textoLimitado(body.companyName, LIMITES.companyName);
  const cnae = textoLimitado(body.cnae, LIMITES.cnae);
  const serviceType = textoLimitado(body.serviceType, LIMITES.serviceType);
  const fieldNotes = textoLimitado(body.fieldNotes, LIMITES.fieldNotes);
  const employeeCount =
    typeof body.employeeCount === 'number' && Number.isFinite(body.employeeCount) && body.employeeCount > 0
      ? Math.floor(body.employeeCount)
      : null;

  if (action === 'review_field_notes' && !fieldNotes) {
    // Sem anotacao nao ha o que sintetizar: o modelo nao pode inventar a
    // vistoria que nao foi descrita.
    return erro('Informe as anotações da vistoria de campo para gerar a síntese.', 400);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const semChave =
    !apiKey ||
    apiKey === "MY_GEMINI_API_KEY" ||
    apiKey === "your_api_key_here" ||
    apiKey.trim() === "" ||
    apiKey.length < 10;

  if (semChave) {
    return erro(
      'A IA não está configurada no servidor (chave do Gemini ausente). Nenhum texto foi gerado.',
      503
    );
  }

  // O grau de risco vai PRONTO para o modelo, consultado no Anexo I da NR-04.
  // Pedir que um modelo de linguagem "estime" o grau de risco de um CNAE e
  // pedir um palpite plausivel: o numero define dimensionamento de SESMT e
  // de CIPA.
  const consultaNr4 = consultarGrauDeRisco(cnae);
  const grauRisco = consultaNr4.grau;

  const regras =
    'Regras: nao invente valores de multa, precos, prazos legais nem dimensionamentos ' +
    '(CIPA/SESMT dependem do grau de risco e do quadro por estabelecimento); nao prometa ' +
    'transmissao ao eSocial, recibo oficial, assinatura digital nem download de laudo -- ' +
    'o sistema nao faz isso por esta tela. Quando faltar dado, diga que falta. ' +
    'O texto e uma minuta para revisao do responsavel tecnico, nao um parecer assinado.';

  let prompt = "";
  if (action === 'analyze_cnae') {
    prompt = `Você é um Engenheiro de Segurança do Trabalho e Médico do Trabalho sênior especialista em SST brasileira.
Analise a empresa:
- Nome: ${companyName || 'não informado'}
- CNAE: ${cnae || 'não informado'}
- Número de Empregados: ${employeeCount ?? 'não informado'}
- Grau de Risco oficial (Anexo I da NR-04, já consultado na tabela): ${grauRisco || 'a classe não consta no Anexo I — não estime um grau'}

Forneça uma minuta estruturada em formato Markdown contendo:
1. Repita o Grau de Risco oficial informado acima. NÃO estime nem calcule um grau próprio: se acima constar que a classe não consta no Anexo I, diga isso e oriente a consultar a tabela oficial.
2. Principais Normas Regulamentadoras (NRs) possivelmente aplicáveis (NR-01 PGR, NR-07 PCMSO, NR-09, NR-12, NR-15, NR-17, NR-35), deixando claro que a aplicabilidade se confirma na vistoria.
3. Riscos ocupacionais tipicamente associados a essa atividade (Físicos, Químicos, Biológicos, Ergonômicos e Acidentes), como hipótese a verificar em campo -- não como levantamento feito.
4. Eventos eSocial de SST relacionados (S-2210 CAT, S-2220 ASO e S-2240 Agentes Nocivos).
5. Sugestão de serviços e laudos prioritários para regularidade junto ao MTE.
${regras}
Seja direto, técnico, profissional e com excelente formatação visual.`;
  } else if (action === 'draft_proposal') {
    prompt = `Você é um consultor comercial e técnico especialista em SST da PrevSafe.
Elabore uma minuta de proposta técnica e comercial formal em Markdown para ${serviceType || 'PGR, PCMSO e LTCAT com eSocial'} para o cliente ${companyName || 'Cliente'} (CNAE ${cnae || 'não informado'}).
Destaque a fundamentação nas Normas Regulamentadoras e nos eventos de SST do eSocial, sem citar valores de multa nem prometer resultados.
${regras}`;
  } else {
    prompt = `Você é um Engenheiro de Segurança do Trabalho revisor.
Com base SOMENTE nas seguintes anotações de visita técnica de campo:
"${fieldNotes}"

Gere em Markdown:
1. Síntese executiva dos perigos efetivamente descritos nas anotações.
2. Matriz preliminar de gravidade x probabilidade apenas para os perigos descritos, marcando cada nota como estimativa a confirmar em medição.
3. Propostas de medidas de controle hierárquicas (Eliminação > EPC > Medidas Administrativas > EPI) para esses perigos.
4. Recomendações estruturadas para o Plano de Ação (5W2H), sem estimar custo.
Se as anotações forem insuficientes para algum item, diga isso em vez de completar com perigos genéricos.
${regras}`;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODELO,
      contents: prompt,
    });

    const text = response?.text?.trim();
    if (!text) {
      return erro('O modelo de IA não devolveu texto. Nenhum parecer foi gerado; tente novamente.', 502);
    }

    return NextResponse.json({ success: true, text, origem: 'gemini', modelo: MODELO });
  } catch (genAiError: any) {
    // Erro do modelo vira erro honesto. Antes, qualquer falha (chave
    // invalida, cota, rede) devolvia um parecer-modelo fixo com matriz,
    // orcamento e multas inventados, apresentado como analise da empresa.
    console.warn("Gemini API call returned error:", genAiError?.message || genAiError);
    return erro(
      'Não foi possível gerar o texto com a IA agora (falha na chamada ao modelo). Nenhum parecer foi gerado; tente novamente em instantes.',
      502
    );
  }
}
