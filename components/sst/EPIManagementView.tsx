'use client';

import React, { useState } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { CabecalhoDePagina } from '@/components/ui/CabecalhoDePagina';
import { 
  HardHat, 
  ShieldCheck, 
  Building2, 
  Sparkles, 
  Package, 
  UserCheck, 
  Camera, 
  Search, 
  FileCheck2,
  SlidersHorizontal,
  Info
} from 'lucide-react';
import { EPIManagementTab } from './EPIManagementTab';

interface EPIManagementViewProps {
  onNavigate?: (view: string) => void;
}

export const EPIManagementView: React.FC<EPIManagementViewProps> = ({ onNavigate }) => {
  const { clients = [], epiCatalog = [], epiDeliveries = [], employees = [] } = usePrevSafe();
  const [selectedClientId, setSelectedClientId] = useState<string>(clients?.[0]?.id || '');

  const selectedClient = (clients || []).find(c => c.id === selectedClientId) || clients?.[0];

  const totalCatalog = (epiCatalog || []).length;
  const clientDeliveries = (epiDeliveries || []).filter(d => {
    const emp = (employees || []).find(e => e.id === d.employee_id);
    return !selectedClientId || (emp && emp.client_id === selectedClientId);
  });
  const biometricSigned = clientDeliveries.filter(d => d.biometric_photo_data_url || d.signature_data_url).length;

  return (
    <div className="space-y-6" id="epi-management-workspace">
      <CabecalhoDePagina
        eyebrow="Engenharia SST · NR-06 e CLT art. 166/167"
        titulo="EPI e biometria"
        subtitulo="Catálogo com CA, ficha de entrega assinada e histórico de troca. A ficha é o que se apresenta numa fiscalização."
        acoes={
          <label className="flex items-center gap-2">
            <span className="sr-only">Empresa</span>
            <select
              id="epi-client-selector"
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="h-10 bg-superficie border border-borda text-tinta text-[13px] font-semibold rounded-xl px-3 focus:outline-none focus:ring-2 focus:ring-marca-escura"
            >
              <option value="">Todas as empresas</option>
              {clients.map(client => (
                <option key={client.id} value={client.id}>
                  {client.legal_name || client.trade_name}
                </option>
              ))}
            </select>
          </label>
        }
      />

      {/* Indicadores */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-superficie rounded-xl p-3 border border-borda">
          <span className="text-[11px] font-medium text-tinta-2 block">Itens no catálogo</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-lg font-black text-tinta">{totalCatalog}</span>
            <span className="text-[10px] text-tinta-2">modelos com CA</span>
          </div>
        </div>
        <div className="bg-superficie rounded-xl p-3 border border-borda">
          <span className="text-[11px] font-medium text-tinta-2 block">Entregas registradas</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-lg font-black text-amber-700">{clientDeliveries.length}</span>
            <span className="text-[10px] text-tinta-2">fichas</span>
          </div>
        </div>
        <div className="bg-superficie rounded-xl p-3 border border-borda">
          <span className="text-[11px] font-medium text-tinta-2 block">Com biometria ou assinatura</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-lg font-black text-marca-escura">{biometricSigned}</span>
            <span className="text-[10px] text-marca-escura">de {clientDeliveries.length}</span>
          </div>
        </div>
        <div className="bg-superficie rounded-xl p-3 border border-borda">
          <span className="text-[11px] font-medium text-tinta-2 block">Empresa em uso</span>
          <div className="text-[13px] font-bold text-tinta mt-1.5 truncate" title={selectedClient?.trade_name || selectedClient?.legal_name}>
            {selectedClient ? (selectedClient.trade_name || selectedClient.legal_name) : 'Todas'}
          </div>
          <span className="text-[10px] text-tinta-2">
            {selectedClient?.risk_degree ? `Grau de risco ${selectedClient.risk_degree}` : 'Grau não classificado'}
          </span>
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="transition-all duration-200">
        <EPIManagementTab selectedClientId={selectedClientId} />
      </div>
    </div>
  );
};
