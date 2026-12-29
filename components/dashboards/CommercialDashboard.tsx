'use client';

import React from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { Botao, CabecalhoDePagina } from '@/components/ui/CabecalhoDePagina';
import { formatDate } from '@/lib/utils';
import { 
  TrendingUp, 
  Target, 
  FileSpreadsheet, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  DollarSign, 
  ArrowUpRight,
  Sparkles,
  Percent,
  Plus,
  Star
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  CartesianGrid 
} from 'recharts';

export const CommercialDashboard: React.FC<{ onNavigate: (view: string) => void }> = ({ onNavigate }) => {
  const { 
    leads = [], 
    opportunities = [], 
    proposals = [], 
    contracts = [] 
  } = usePrevSafe();

  const totalLeads = (leads || []).length;
  const totalOpps = (opportunities || []).length;
  const approvedProposals = (proposals || []).filter(p => p?.status === 'APPROVED');
  // "Enviada" e so quem passou do rascunho: SENT em diante. Rascunho (e
  // cancelada, que pode nunca ter saido) nao entra no funil nem na conversao.
  const sentProposals = (proposals || []).filter(p =>
    ['SENT', 'VIEWED', 'NEGOTIATION', 'APPROVED', 'REJECTED', 'EXPIRED'].includes(p?.status || '')
  );

  const conversionRate = sentProposals.length > 0
    ? Math.round((approvedProposals.length / sentProposals.length) * 100)
    : null;

  const totalValueApproved = approvedProposals.reduce((acc, p) => acc + (p?.total || 0), 0);
  const averageTicket = approvedProposals.length > 0
    ? Math.round(totalValueApproved / approvedProposals.length)
    : 0;

  // Ciclo médio real: dias entre a criação da proposta e a sua aprovação.
  // Sem approved_at nao ha ciclo: usar updated_at fazia qualquer edicao
  // posterior mudar o "tempo de fechamento".
  const approvalCycles = approvedProposals
    .map(p => {
      const created = new Date(p?.created_at || '');
      const approved = new Date(p?.approved_at || '');
      if (isNaN(created.getTime()) || isNaN(approved.getTime())) return null;
      return Math.max(0, (approved.getTime() - created.getTime()) / 86400000);
    })
    .filter((d): d is number => d !== null);
  const averageApprovalDays = approvalCycles.length > 0
    ? (approvalCycles.reduce((acc, d) => acc + d, 0) / approvalCycles.length).toFixed(1)
    : '—';

  // Pipeline ativo: oportunidade fechada (ganha ou perdida) nao e pipeline.
  const activeOpportunities = (opportunities || []).filter(o =>
    o?.stage !== 'CLOSED_WON' && o?.stage !== 'CLOSED_LOST'
  );
  const activePipelineValue = activeOpportunities.reduce((acc, o) => acc + (o?.estimated_value || 0), 0);

  const funnelData = [
    { stage: 'Leads', count: totalLeads, fill: '#3b82f6' },
    { stage: 'Oportunidades', count: totalOpps, fill: '#6366f1' },
    { stage: 'Propostas Enviadas', count: sentProposals.length, fill: '#8b5cf6' },
    { stage: 'Propostas Aprovadas', count: approvedProposals.length, fill: '#10b981' },
  ];

  // Origem real dos leads cadastrados (campo "source" do CRM).
  const SOURCE_COLORS = ['#10b981', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ec4899', '#64748b'];
  const SOURCE_LABELS: Record<string, string> = {
    'INDICAÇÃO': 'Indicação',
    GOOGLE: 'Google Ads / SEO',
    EVENTO: 'Eventos / Parcerias',
    OUTBOUND: 'Outbound B2B',
    SITE: 'Site / Formulário',
    OUTRO: 'Outros',
    NAO_INFORMADO: 'Não informado'
  };
  const sourceCounts = (leads || []).reduce<Record<string, number>>((acc, l) => {
    const key = l?.source || 'NAO_INFORMADO';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const sourceData = Object.entries(sourceCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([key, value], idx) => ({
      name: SOURCE_LABELS[key] || key,
      value,
      color: SOURCE_COLORS[idx % SOURCE_COLORS.length]
    }));

  return (
    <div className="space-y-6 pb-12">
      <CabecalhoDePagina
        eyebrow="Análises · visão comercial"
        titulo="Comercial"
        subtitulo="Funil de vendas, conversão de proposta e tempo de fechamento."
        acoes={
          <Botao variante="primario" icone={Plus} onClick={() => onNavigate('proposals')}>
            Nova proposta
          </Botao>
        }
      />

      {/* KPIs Bento Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
        <div className="bg-superficie p-5 rounded-3xl border border-borda shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-tinta-2 uppercase tracking-wider">Taxa de Conversão</span>
            <div className="p-2.5 rounded-2xl bg-marca-suave text-marca-escura border border-marca-borda">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-marca-escura mt-3">{conversionRate === null ? '—' : `${conversionRate}%`}</div>
            <div className="text-[11px] text-tinta-2 mt-1">
              {sentProposals.length === 0
                ? 'Nenhuma proposta enviada ainda'
                : `Propostas enviadas (${sentProposals.length}) → Aprovadas (${approvedProposals.length})`}
            </div>
          </div>
        </div>

        <div className="bg-superficie p-5 rounded-3xl border border-borda shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-tinta-2 uppercase tracking-wider">Ticket Médio</span>
            <div className="p-2.5 rounded-2xl bg-teal-500/10 text-teal-800 border border-teal-500/20">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-tinta mt-3">
              R$ {averageTicket.toLocaleString('pt-BR')}
            </div>
            <div className="text-[11px] text-tinta-2 mt-1">
              {approvedProposals.length === 0
                ? 'Sem proposta aprovada ainda'
                : `Média de ${approvedProposals.length} proposta(s) aprovada(s)`}
            </div>
          </div>
        </div>

        <div className="bg-superficie p-5 rounded-3xl border border-borda shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-tinta-2 uppercase tracking-wider">Tempo Fechamento</span>
            <div className="p-2.5 rounded-2xl bg-teal-500/10 text-teal-800 border border-teal-500/20">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-tinta mt-3">{averageApprovalDays === '—' ? '—' : `${averageApprovalDays} dias`}</div>
            <div className="text-[11px] text-tinta-2 mt-1">
              {approvalCycles.length === 0
                ? 'Sem proposta aprovada com data de aprovação'
                : `Criação → aprovação, em ${approvalCycles.length} proposta(s)`}
            </div>
          </div>
        </div>

        <div className="bg-superficie p-5 rounded-3xl border border-borda shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-tinta-2 uppercase tracking-wider">Pipeline Ativo</span>
            <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-800 border border-amber-500/20">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-amber-700 mt-3">
              R$ {activePipelineValue.toLocaleString('pt-BR')}
            </div>
            <div className="text-[11px] text-tinta-2 mt-1">{activeOpportunities.length} oportunidade(s) em aberto (sem fechadas)</div>
          </div>
        </div>
      </div>

      {/* Funnel & Source Charts in Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Sales Funnel */}
        <div className="bg-superficie p-6 rounded-3xl border border-borda shadow-sm lg:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-tinta">Funil Comercial Completo (Lead → Contrato)</h2>
              <p className="text-xs text-tinta-2 mt-0.5">Conversão por etapa do ciclo de contratação</p>
            </div>
            <button 
              onClick={() => onNavigate('crm-leads')}
              className="text-xs text-marca-escura font-semibold hover:underline"
            >
              Ver Leads →
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                <XAxis dataKey="stage" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#020617', borderColor: '#1e293b', borderRadius: '16px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="count" name="Volume" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Lead Sources Pie */}
        <div className="bg-superficie p-6 rounded-3xl border border-borda shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-tinta mb-0.5">Origem dos Leads</h2>
            <p className="text-xs text-tinta-2 mb-3">Canais de captação de clientes SST</p>
            <div className="h-40">
              {sourceData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-center text-xs text-tinta-2 px-4">
                  Nenhum lead cadastrado ainda. A origem é preenchida no cadastro de cada lead.
                </div>
              ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={sourceData} cx="50%" cy="50%" innerRadius={45} outerRadius={68} dataKey="value">
                    {sourceData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#020617', borderColor: '#1e293b', borderRadius: '12px', color: '#fff', fontSize: '11px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              )}
            </div>
          </div>
          <div className="space-y-1.5 mt-2 pt-2 border-t border-borda">
            {sourceData.map((s, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs text-tinta">
                <div className="flex items-center space-x-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  <span>{s.name}</span>
                </div>
                <span className="font-bold text-tinta font-mono">
                  {s.value} ({Math.round((s.value / totalLeads) * 100)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const QualityDashboard: React.FC<{ onNavigate: (view: string) => void }> = ({ onNavigate }) => {
  const { 
    evaluations = [], 
    serviceOrders = [] 
  } = usePrevSafe();

  const totalEvaluations = (evaluations || []).length;
  const averageNps = (evaluations || []).length > 0
    ? ((evaluations || []).reduce((acc, e) => acc + (e?.nps_score || 0), 0) / evaluations.length).toFixed(1)
    : '—';

  // Promotores reais: nota 9-10 nas avaliacoes recebidas. Sem avaliacao,
  // nao ha percentual para mostrar.
  const promoterCount = (evaluations || []).filter(e => (e?.nps_score || 0) >= 9).length;
  const promoterRate = totalEvaluations > 0
    ? Math.round((promoterCount / totalEvaluations) * 100)
    : null;

  // Entregas no prazo reais: OS concluida (completed_at) ate o vencimento
  // (due_date). OS sem conclusao ou sem prazo nao entra na conta.
  const deliveredOrders = (serviceOrders || []).filter(o => o?.completed_at && o?.due_date);
  const onTimeOrders = deliveredOrders.filter(o =>
    new Date(o.completed_at as string).getTime() <= new Date(o.due_date).getTime() + 86399999
  );
  const onTimeRate = deliveredOrders.length > 0
    ? ((onTimeOrders.length / deliveredOrders.length) * 100).toFixed(1).replace('.', ',')
    : null;

  const reworkCount = (serviceOrders || []).filter(o => o?.status === 'REWORK' || (o?.rework_history && o.rework_history.length > 0)).length;
  const reworkRate = (serviceOrders || []).length > 0
    ? ((reworkCount / serviceOrders.length) * 100).toFixed(1)
    : '0.0';

  // Médias reais por critério das avaliações recebidas (NPS pós-entrega).
  const avgCriterion = (pick: (e: any) => number | undefined) => {
    const values = (evaluations || []).map(pick).filter((v): v is number => typeof v === 'number');
    return values.length > 0 ? Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(1)) : 0;
  };
  const criteriaScores = [
    { name: 'Qualidade Técnica dos Laudos', score: avgCriterion(e => e?.quality_score), max: 5 },
    { name: 'Pontualidade no Prazo de Entrega', score: avgCriterion(e => e?.deadline_score), max: 5 },
    { name: 'Atendimento & Presteza da Equipe', score: avgCriterion(e => e?.service_score), max: 5 },
    { name: 'Clareza na Comunicação & Portal', score: avgCriterion(e => e?.communication_score), max: 5 },
  ];

  return (
    <div className="space-y-6 pb-12">
      <CabecalhoDePagina
        eyebrow="Análises · visão de qualidade"
        titulo="Qualidade e pós-venda"
        subtitulo="Satisfação (NPS), retrabalho técnico e o que o cliente avaliou."
        acoes={
          <Botao variante="primario" onClick={() => onNavigate('evaluations')}>
            Ver avaliações
          </Botao>
        }
      />

      {/* Quality KPI Cards in Bento Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
        <div className="bg-superficie p-5 rounded-3xl border border-borda shadow-sm flex flex-col justify-between">
          <div className="text-xs font-semibold text-tinta-2 uppercase tracking-wider">NPS Global</div>
          <div>
            <div className="text-3xl font-extrabold text-marca-escura mt-2">{averageNps}</div>
            <div className="text-[11px] text-tinta-2 mt-1">
              {promoterRate === null
                ? 'Sem avaliações ainda'
                : `${promoterRate}% promotores (nota 9-10) em ${totalEvaluations} avaliação(ões)`}
            </div>
          </div>
        </div>

        <div className="bg-superficie p-5 rounded-3xl border border-borda shadow-sm flex flex-col justify-between">
          <div className="text-xs font-semibold text-tinta-2 uppercase tracking-wider">Índice de Retrabalho</div>
          <div>
            <div className="text-3xl font-extrabold text-tinta mt-2">{reworkRate}%</div>
            <div className="text-[11px] text-marca-escura font-medium mt-1">Meta interna: abaixo de 5%</div>
          </div>
        </div>

        <div className="bg-superficie p-5 rounded-3xl border border-borda shadow-sm flex flex-col justify-between">
          <div className="text-xs font-semibold text-tinta-2 uppercase tracking-wider">Entregas no Prazo</div>
          <div>
            <div className="text-3xl font-extrabold text-marca-escura mt-2">{onTimeRate === null ? '—' : `${onTimeRate}%`}</div>
            <div className="text-[11px] text-tinta-2 mt-1">
              {onTimeRate === null
                ? 'Sem OS concluída com prazo registrado'
                : `${onTimeOrders.length} de ${deliveredOrders.length} OS concluída(s) até o vencimento`}
            </div>
          </div>
        </div>

        <div className="bg-superficie p-5 rounded-3xl border border-borda shadow-sm flex flex-col justify-between">
          <div className="text-xs font-semibold text-tinta-2 uppercase tracking-wider">Reclamações Formais</div>
          <div>
            <div className="text-3xl font-extrabold text-tinta mt-2">—</div>
            <div className="text-[11px] text-tinta-2 mt-1">Sem registro de reclamações no sistema</div>
          </div>
        </div>
      </div>

      {/* Criteria Breakdown & Reviews List in Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Quality Criteria Progress Bars */}
        <div className="bg-superficie p-6 rounded-3xl border border-borda shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-tinta">Média por Critério de Avaliação (1 a 5)</h2>
            <p className="text-xs text-tinta-2 mt-0.5">Notas atribuídas pelos clientes após aceite formal</p>
          </div>

          <div className="space-y-4 pt-2">
            {criteriaScores.map((c, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium text-tinta">
                  <span>{c.name}</span>
                  <span className="font-bold text-marca-escura font-mono">{c.score.toFixed(1)} / 5.0</span>
                </div>
                <div className="w-full h-2 bg-fundo rounded-full overflow-hidden border border-borda">
                  <div 
                    className="h-full bg-marca rounded-full" 
                    style={{ width: `${(c.score / 5) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Real Customer Testimonials */}
        <div className="bg-superficie p-6 rounded-3xl border border-borda shadow-sm space-y-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-tinta">Últimos Feedbacks Registrados</h2>
              <p className="text-xs text-tinta-2 mt-0.5">Retorno dos clientes após conclusão de serviço</p>
            </div>
            <span className="text-xs text-tinta-2 font-mono">{evaluations.length} avaliações</span>
          </div>

          <div className="space-y-3">
            {evaluations.map((ev) => (
              <div key={ev.id} className="p-4 bg-fundo rounded-2xl border border-borda space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-tinta">{ev.service_title}</span>
                  <div className="flex items-center text-amber-700 text-xs">
                    {'★'.repeat(ev.overall_score)}
                    <span className="ml-1.5 text-[11px] font-bold text-tinta">({ev.nps_score}/10 NPS)</span>
                  </div>
                </div>
                <p className="text-xs text-tinta italic">&ldquo;{ev.comment}&rdquo;</p>
                <div className="text-[11px] text-tinta-2 font-mono">
                  {formatDate(ev.created_at)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
