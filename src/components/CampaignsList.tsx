import React, { useState } from 'react';
import { Campaign, Prospect } from '../types';
import { Plus, Trash, BarChart3, Users, Globe, Phone, Mail, FileSpreadsheet, CheckSquare } from 'lucide-react';
import { motion } from 'motion/react';

interface CampaignsListProps {
  campaigns: Campaign[];
  prospects: Prospect[];
  selectedCampaignId: string | null;
  onSelectCampaign: (id: string | null) => void;
  onDeleteCampaign: (id: string) => void;
  onCreateCampaign: (name: string, city: string, category: string) => Promise<string>;
}

export default function CampaignsList({
  campaigns,
  prospects,
  selectedCampaignId,
  onSelectCampaign,
  onDeleteCampaign,
  onCreateCampaign,
}: CampaignsListProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !city.trim() || !category.trim()) return;

    setError(null);
    try {
      await onCreateCampaign(name, city, category);
      setName('');
      setCity('');
      setCategory('');
      setIsCreating(false);
    } catch (err: any) {
      setError(err.message || 'Error al crear la campaña');
    }
  };

  // Helper to calculate statistics
  const getCampaignStats = (campaignId: string) => {
    const campaignProspects = prospects.filter((p) => p.campaignId === campaignId);
    const total = campaignProspects.length;
    const noWebsite = campaignProspects.filter((p) => !p.website).length;
    const contacted = campaignProspects.filter((p) => p.status === 'contactado_wa' || p.status === 'contactado_email').length;
    const interested = campaignProspects.filter((p) => p.status === 'interesado').length;
    
    return { total, noWebsite, contacted, interested };
  };

  const totalProspects = prospects.length;
  const totalNoWebsite = prospects.filter(p => !p.website).length;
  const totalInterested = prospects.filter(p => p.status === 'interesado').length;

  return (
    <div className="space-y-6" id="campaigns-section">
      {/* Top Global Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#111114] border border-[#2A2A2E] rounded-xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs font-semibold text-[#A0A0A0] uppercase tracking-wider">Total Prospectos</span>
            <h3 className="text-2xl font-bold text-[#E0E0E0] mt-1">{totalProspects}</h3>
            <span className="text-xs text-[#A0A0A0]/70 mt-0.5 block">Negocios en la base de datos</span>
          </div>
          <div className="p-3 bg-[#1A1A1F] border border-[#2A2A2E] rounded-lg text-[#00FFC2]">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#111114] border border-[#2A2A2E] rounded-xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs font-semibold text-[#A0A0A0] uppercase tracking-wider">Sin Sitio Web (Oportunidades)</span>
            <h3 className="text-2xl font-bold text-yellow-400 mt-1">
              {totalNoWebsite} 
              <span className="text-sm font-normal text-[#A0A0A0] ml-1">
                ({totalProspects > 0 ? Math.round((totalNoWebsite / totalProspects) * 100) : 0}%)
              </span>
            </h3>
            <span className="text-xs text-[#A0A0A0]/70 mt-0.5 block">Nuestros principales clientes potenciales</span>
          </div>
          <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg text-yellow-400">
            <Globe className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#111114] border border-[#2A2A2E] rounded-xl p-5 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs font-semibold text-[#A0A0A0] uppercase tracking-wider">Clientes Interesados</span>
            <h3 className="text-2xl font-bold text-emerald-400 mt-1">{totalInterested}</h3>
            <span className="text-xs text-[#A0A0A0]/70 mt-0.5 block">Contactos con respuesta positiva</span>
          </div>
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400">
            <CheckSquare className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="bg-[#111114] rounded-xl border border-[#2A2A2E] shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-[#E0E0E0] tracking-tight flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#00FFC2]" />
              Campañas de Prospección
            </h2>
            <p className="text-sm text-[#A0A0A0] mt-1">
              Organiza tus listas de prospección por ciudad y categoría comercial de interés en Venezuela.
            </p>
          </div>

          <button
            onClick={() => setIsCreating(!isCreating)}
            className="flex items-center gap-1.5 bg-[#00FFC2] hover:bg-[#00D49E] text-[#0A0A0B] text-sm font-semibold px-4 py-2 rounded-lg focus:outline-none transition-all shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Nueva Campaña
          </button>
        </div>

        {isCreating && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6 p-5 border border-[#2A2A2E] rounded-lg bg-[#0D0D10]"
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <h3 className="font-medium text-[#E0E0E0] text-sm">Crear Nueva Campaña</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#A0A0A0] mb-1">Nombre de la Campaña</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Caracas - Restaurantes Gourmet"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] focus:outline-none focus:ring-2 focus:ring-[#00FFC2] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A0A0A0] mb-1">Ciudad</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Caracas"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] focus:outline-none focus:ring-2 focus:ring-[#00FFC2] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A0A0A0] mb-1">Categoría</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Restaurantes"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] focus:outline-none focus:ring-2 focus:ring-[#00FFC2] focus:border-transparent"
                  />
                </div>
              </div>
              {error && <p className="text-xs text-red-400">{error}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-[#A0A0A0] border border-[#2A2A2E] bg-[#1A1A1F] rounded-lg hover:bg-[#2A2A2E] hover:text-[#E0E0E0] transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold text-[#0A0A0B] bg-[#00FFC2] hover:bg-[#00D49E] rounded-lg transition-all"
                >
                  Guardar Campaña
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {campaigns.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-[#2A2A2E] rounded-xl bg-[#0D0D10]/50">
            <BarChart3 className="w-12 h-12 text-[#A0A0A0]/30 mx-auto mb-3" />
            <p className="text-[#A0A0A0] font-semibold">No has creado ninguna campaña aún</p>
            <p className="text-xs text-[#A0A0A0]/70 mt-1 max-w-sm mx-auto">
              Crea tu primera campaña o realiza una búsqueda en el panel superior para guardar tus primeros prospectos de Venezuela de forma organizada.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Show 'All prospects' option */}
            <div
              onClick={() => onSelectCampaign(null)}
              className={`border p-5 rounded-xl cursor-pointer transition-all ${
                selectedCampaignId === null
                  ? 'border-[#00FFC2] bg-[#00FFC2]/5 shadow-sm'
                  : 'border-[#2A2A2E] hover:border-[#00FFC2]/30 bg-[#0D0D10] hover:bg-[#1A1A1F]/30'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-[#E0E0E0] text-base">Todos los Prospectos</h3>
                  <p className="text-xs text-[#A0A0A0] mt-1">Consolidado general de ventas</p>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-[#2A2A2E] text-center">
                <div>
                  <div className="text-xs text-[#A0A0A0] uppercase font-semibold">Total</div>
                  <div className="text-lg font-bold text-[#E0E0E0] mt-0.5">{prospects.length}</div>
                </div>
                <div>
                  <div className="text-xs text-[#A0A0A0] uppercase font-semibold">Sin Web</div>
                  <div className="text-lg font-bold text-yellow-400 mt-0.5">{prospects.filter(p => !p.website).length}</div>
                </div>
                <div>
                  <div className="text-xs text-[#A0A0A0] uppercase font-semibold">Interés</div>
                  <div className="text-lg font-bold text-emerald-400 mt-0.5">{prospects.filter(p => p.status === 'interesado').length}</div>
                </div>
              </div>
            </div>

            {/* Campaign cards */}
            {campaigns.map((campaign) => {
              const { total, noWebsite, contacted, interested } = getCampaignStats(campaign.id);
              const isSelected = selectedCampaignId === campaign.id;

              return (
                <div
                  key={campaign.id}
                  onClick={() => onSelectCampaign(campaign.id)}
                  className={`border p-5 rounded-xl cursor-pointer transition-all relative group ${
                    isSelected
                      ? 'border-[#00FFC2] bg-[#00FFC2]/5 shadow-sm'
                      : 'border-[#2A2A2E] hover:border-[#00FFC2]/30 bg-[#0D0D10] hover:bg-[#1A1A1F]/30'
                  }`}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`¿Estás seguro de que deseas eliminar la campaña "${campaign.name}" y todos sus prospectos?`)) {
                        onDeleteCampaign(campaign.id);
                      }
                    }}
                    className="absolute top-4 right-4 p-1.5 text-[#A0A0A0] hover:text-red-400 hover:bg-[#1A1A1F] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100"
                    title="Eliminar campaña"
                  >
                    <Trash className="w-4 h-4" />
                  </button>

                  <div className="pr-6">
                    <h3 className="font-semibold text-[#E0E0E0] text-base line-clamp-1">{campaign.name}</h3>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      <span className="text-[10px] font-bold bg-[#1A1A1F] text-[#A0A0A0] px-2 py-0.5 rounded uppercase tracking-wider border border-[#2A2A2E]">
                        {campaign.city}
                      </span>
                      <span className="text-[10px] font-bold bg-[#00FFC2]/10 text-[#00FFC2] px-2 py-0.5 rounded uppercase tracking-wider border border-[#00FFC2]/20">
                        {campaign.category}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-[#2A2A2E] text-center">
                    <div>
                      <div className="text-[10px] text-[#A0A0A0] uppercase font-semibold">Prospectos</div>
                      <div className="text-base font-bold text-[#E0E0E0] mt-0.5">{total}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#A0A0A0] uppercase font-semibold">Sin Web</div>
                      <div className="text-base font-bold text-yellow-400 mt-0.5">{noWebsite}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#A0A0A0] uppercase font-semibold">Interés</div>
                      <div className="text-base font-bold text-emerald-400 mt-0.5">{interested}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
