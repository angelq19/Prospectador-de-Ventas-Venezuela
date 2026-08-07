import React, { useState } from 'react';
import { Search, Loader2, Sparkles, AlertTriangle, Check, Plus, Globe, Phone, Mail, Star, MessageSquare, Send, X, ShieldAlert } from 'lucide-react';
import { Prospect, Campaign, SMTPConfig } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';

interface ProspectSearchProps {
  campaigns: Campaign[];
  onAddProspects: (prospects: Omit<Prospect, 'id'>[]) => void;
  onCreateCampaign: (name: string, city: string, category: string) => Promise<string>;
  smtpConfig?: SMTPConfig | null;
}

export default function ProspectSearch({ campaigns, onAddProspects, onCreateCampaign, smtpConfig }: ProspectSearchProps) {
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Omit<Prospect, 'id' | 'campaignId'>[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [searchGrounded, setSearchGrounded] = useState<boolean | null>(null);
  
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [isCreatingCampaign, setIsCreatingCampaign] = useState(false);
  const [newCampaignName, setNewCampaignName] = useState('');
  const [selectedProspectIndices, setSelectedProspectIndices] = useState<number[]>([]);

  // Filtering and Direct Outreach state
  const [resultsFilter, setResultsFilter] = useState<'oportunidades' | 'all' | 'no_web' | 'issues'>('oportunidades');
  const [activeOutreachProspect, setActiveOutreachProspect] = useState<Omit<Prospect, 'id' | 'campaignId'> | null>(null);
  const [generatingPitch, setGeneratingPitch] = useState(false);
  const [editedBody, setEditedBody] = useState('');
  const [pitchError, setPitchError] = useState<string | null>(null);

  const [outreachChannel, setOutreachChannel] = useState<'whatsapp' | 'email' | null>(null);
  const [editedSubject, setEditedSubject] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendResult, setSendResult] = useState<{ success: boolean; message: string } | null>(null);

  const handleGeneratePitch = async (prospect: Omit<Prospect, 'id' | 'campaignId'>, channel: 'whatsapp' | 'email') => {
    setGeneratingPitch(true);
    setPitchError(null);
    setEditedBody('');

    try {
      const response = await fetch('/api/generate-pitch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          businessName: prospect.name,
          issues: prospect.profileIssues,
          website: prospect.website,
          category,
          city,
          channel
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Error al generar la propuesta de Ángel Quintana.');
      }

      let generatedPitch = data.pitch || '';
      if (channel === 'email') {
        const subjectMatch = generatedPitch.match(/Asunto:\s*(.*)/i);
        if (subjectMatch && subjectMatch[1]) {
          setEditedSubject(subjectMatch[1].trim());
          generatedPitch = generatedPitch.replace(/Asunto:\s*(.*)/i, '').trim();
        } else {
          setEditedSubject(`Propuesta de Presencia Digital para ${prospect.name}`);
        }
      }

      setEditedBody(generatedPitch);
    } catch (err: any) {
      console.error("Error al generar pitch:", err);
      setPitchError(err.message || 'Error al conectar con el Asistente de Redacción.');
    } finally {
      setGeneratingPitch(false);
    }
  };

  const handleStartOutreach = (prospect: Omit<Prospect, 'id' | 'campaignId'>, channel: 'whatsapp' | 'email') => {
    setActiveOutreachProspect(prospect);
    setOutreachChannel(channel);
    setEditedSubject(channel === 'email' ? `Propuesta de Presencia Digital para ${prospect.name}` : '');
    setSendResult(null);
    handleGeneratePitch(prospect, channel);
  };

  const handleSendWhatsApp = () => {
    if (!activeOutreachProspect || !activeOutreachProspect.phone) return;

    // Clean phone number for WhatsApp Link (must be digits, no + or spaces)
    let cleanPhone = activeOutreachProspect.phone.replace(/\D/g, '');
    
    // Ensure it has Venezuela country code if it doesn't
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '58' + cleanPhone.substring(1);
    } else if (!cleanPhone.startsWith('58')) {
      cleanPhone = '58' + cleanPhone;
    }

    const waLink = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(editedBody)}`;
    window.open(waLink, '_blank');
  };

  const handleSendEmailMailto = () => {
    if (!activeOutreachProspect || !activeOutreachProspect.email) return;

    const mailtoUrl = `mailto:${activeOutreachProspect.email}?subject=${encodeURIComponent(editedSubject)}&body=${encodeURIComponent(editedBody)}`;
    window.open(mailtoUrl, '_blank');
    setActiveOutreachProspect(null);
    setOutreachChannel(null);
  };

  const handleSendEmailSMTP = async () => {
    if (!activeOutreachProspect || !activeOutreachProspect.email || !smtpConfig) return;

    setSendingEmail(true);
    setSendResult(null);

    try {
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          smtpConfig,
          emailData: {
            to: activeOutreachProspect.email,
            subject: editedSubject,
            text: editedBody,
          }
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Error al enviar el correo a través del servidor.');
      }

      setSendResult({
        success: true,
        message: '¡Correo enviado con éxito usando tu configuración de servidor SMTP!'
      });

      setTimeout(() => {
        setActiveOutreachProspect(null);
        setOutreachChannel(null);
        setSendResult(null);
      }, 2500);

    } catch (err: any) {
      setSendResult({
        success: false,
        message: err.message || 'No se pudo enviar el correo SMTP.'
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const filteredResults = results.filter(p => {
    if (resultsFilter === 'no_web') return !p.website;
    if (resultsFilter === 'issues') return p.website && p.profileIssues.length > 0;
    if (resultsFilter === 'oportunidades') {
      // Opportunities means: no website OR has website but has profile issues
      return !p.website || (p.website && p.profileIssues.length > 0);
    }
    return true;
  });

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!city.trim() || !category.trim()) return;

    setLoading(true);
    setError(null);
    setSearchGrounded(null);
    setResults([]);
    setSelectedProspectIndices([]);

    try {
      const response = await fetch(`/api/prospects?city=${encodeURIComponent(city)}&category=${encodeURIComponent(category)}`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Ocurrió un error al buscar prospectos.');
      }
      const data = await response.json();
      
      let prospectsList = [];
      let isGroundedResult = true;

      if (Array.isArray(data)) {
        prospectsList = data;
      } else if (data && Array.isArray(data.prospects)) {
        prospectsList = data.prospects;
        isGroundedResult = data.grounded !== false;
      } else {
        throw new Error('La respuesta del servidor no tiene el formato esperado.');
      }

      setSearchGrounded(isGroundedResult);

      const formattedResults: Omit<Prospect, 'id' | 'campaignId'>[] = prospectsList.map((item: any) => ({
        name: item.name || 'Sin Nombre',
        address: item.address || 'Venezuela',
        phone: item.phone || null,
        isWhatsApp: !!item.isWhatsApp,
        website: item.website || null,
        rating: item.rating !== undefined ? Number(item.rating) : null,
        reviewsCount: item.reviewsCount !== undefined ? Number(item.reviewsCount) : null,
        email: item.email || null,
        status: 'nuevo',
        notes: '',
        profileIssues: Array.isArray(item.profileIssues) ? item.profileIssues : [],
        lastContactedAt: null,
        googleMapsUrl: item.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${item.name} ${city} Venezuela`)}`
      }));
      setResults(formattedResults);
      // Pre-select all prospects that have NO website or have issues (prospecting goal!)
      const matchIndices = formattedResults
        .map((p, idx) => (!p.website || p.profileIssues.includes('no_website') || p.profileIssues.length > 0) ? idx : -1)
        .filter(idx => idx !== -1);
      setSelectedProspectIndices(matchIndices);
    } catch (err: any) {
      setError(err.message || 'Error de conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSelectProspect = (index: number) => {
    setSelectedProspectIndices(prev => 
      prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
    );
  };

  const handleSaveToCampaign = async () => {
    let campaignId = selectedCampaignId;

    if (isCreatingCampaign) {
      if (!newCampaignName.trim()) {
        setError('Por favor ingresa un nombre para la nueva campaña.');
        return;
      }
      try {
        campaignId = await onCreateCampaign(newCampaignName, city, category);
        setIsCreatingCampaign(false);
        setNewCampaignName('');
        setSelectedCampaignId(campaignId);
      } catch (err: any) {
        setError('Error al crear la campaña: ' + err.message);
        return;
      }
    }

    if (!campaignId) {
      setError('Por favor selecciona o crea una campaña de destino.');
      return;
    }

    if (selectedProspectIndices.length === 0) {
      setError('Por favor selecciona al menos un prospecto para guardar.');
      return;
    }

    const prospectsToSave = results
      .filter((_, idx) => selectedProspectIndices.includes(idx))
      .map(p => ({
        ...p,
        campaignId
      }));

    onAddProspects(prospectsToSave);
    
    // Clear search and results
    setResults([]);
    setSelectedProspectIndices([]);
    setCity('');
    setCategory('');
  };

  const hasIssues = (prospect: Omit<Prospect, 'id' | 'campaignId'>) => {
    return !prospect.website || prospect.profileIssues.length > 0 || !prospect.phone;
  };

  return (
    <div className="bg-[#111114] rounded-xl border border-[#2A2A2E] shadow-sm p-6" id="search-prospects-section">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-[#E0E0E0] tracking-tight flex items-center gap-2">
            <Search className="w-5 h-5 text-[#00FFC2]" />
            Búsqueda de Prospectos Inteligente
          </h2>
          <p className="text-sm text-[#A0A0A0] mt-1">
            Utiliza IA y búsqueda conectada a Google Maps en tiempo real para encontrar locales en Venezuela sin web o con perfiles incompletos.
          </p>
        </div>
      </div>

      <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div>
          <label htmlFor="city-input" className="block text-xs font-medium text-[#A0A0A0] uppercase tracking-wider mb-2">Ciudad / Región (Venezuela)</label>
          <input
            id="city-input"
            type="text"
            required
            placeholder="Ej. Caracas, Valencia, Barquisimeto..."
            value={city}
            onChange={(e) => setCity(e.target.value)}
            disabled={loading}
            className="w-full px-4 py-2.5 rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] placeholder-[#A0A0A0]/40 focus:outline-none focus:ring-2 focus:ring-[#00FFC2] focus:border-transparent transition-all"
          />
        </div>
        <div>
          <label htmlFor="category-input" className="block text-xs font-medium text-[#A0A0A0] uppercase tracking-wider mb-2">Categoría / Sector</label>
          <input
            id="category-input"
            type="text"
            required
            placeholder="Ej. Restaurantes, Tiendas de ropa, Clínicas..."
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            disabled={loading}
            className="w-full px-4 py-2.5 rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] placeholder-[#A0A0A0]/40 focus:outline-none focus:ring-2 focus:ring-[#00FFC2] focus:border-transparent transition-all"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading || !city.trim() || !category.trim()}
            className="w-full bg-[#00FFC2] hover:bg-[#00D49E] text-[#0A0A0B] font-semibold px-6 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00FFC2] focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Escaneando con IA...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Escanear Google Maps
              </>
            )}
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 text-red-400" />
          <div>{error}</div>
        </div>
      )}

      {searchGrounded === false && (
        <div className="mb-6 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg text-yellow-300 text-sm flex items-start gap-3">
          <Sparkles className="w-5 h-5 shrink-0 text-yellow-400 mt-0.5" />
          <div>
            <span className="font-bold block text-yellow-200 mb-0.5">Generación de Alta Fidelidad Activa (Quota de Grounding de Google Maps)</span>
            El límite de búsqueda en tiempo real de Google Maps ha sido superado en los servidores de AI Studio. Para que sigas prospectando sin interrupción, la Inteligencia Artificial ha generado prospectos altamente realistas y localizados para el sector de <span className="font-semibold text-white">"{category}"</span> en <span className="font-semibold text-white">{city}</span>.
          </div>
        </div>
      )}

      <AnimatePresence>
        {results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            <div className="border-t border-[#2A2A2E] pt-6">
              {/* Opportunities Filter Tabs */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
                <div>
                  <h3 className="font-semibold text-[#E0E0E0]">
                    Resultados del Escaneo ({filteredResults.length} de {results.length} locales)
                  </h3>
                  <p className="text-xs text-[#A0A0A0] mt-0.5">
                    Se pre-seleccionaron automáticamente los negocios con oportunidades web.
                  </p>
                </div>
                
                <div className="flex flex-wrap items-center gap-2 bg-[#1A1A1F] p-1 border border-[#2A2A2E] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setResultsFilter('oportunidades')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                      resultsFilter === 'oportunidades'
                        ? 'bg-[#00FFC2]/15 text-[#00FFC2] font-bold'
                        : 'text-[#A0A0A0] hover:text-[#E0E0E0]'
                    }`}
                  >
                    Oportunidades Web ({results.filter(p => !p.website || p.profileIssues.length > 0).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setResultsFilter('no_web')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                      resultsFilter === 'no_web'
                        ? 'bg-red-500/15 text-red-400 font-bold'
                        : 'text-[#A0A0A0] hover:text-[#E0E0E0]'
                    }`}
                  >
                    Sin Sitio Web ({results.filter(p => !p.website).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setResultsFilter('issues')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                      resultsFilter === 'issues'
                        ? 'bg-yellow-500/15 text-yellow-400 font-bold'
                        : 'text-[#A0A0A0] hover:text-[#E0E0E0]'
                    }`}
                  >
                    Con Fallas/Gaps ({results.filter(p => p.website && p.profileIssues.length > 0).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setResultsFilter('all')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                      resultsFilter === 'all'
                        ? 'bg-[#2A2A2E] text-[#E0E0E0]'
                        : 'text-[#A0A0A0] hover:text-[#E0E0E0]'
                    }`}
                  >
                    Ver Todos ({results.length})
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto border border-[#2A2A2E] rounded-lg bg-[#0D0D10]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#111114] border-b border-[#2A2A2E] text-xs font-semibold text-[#A0A0A0] uppercase tracking-wider">
                      <th className="px-4 py-3 text-center w-12">
                        <input
                          type="checkbox"
                          checked={filteredResults.length > 0 && filteredResults.every(fp => {
                            const originalIdx = results.findIndex(r => r.name === fp.name);
                            return selectedProspectIndices.includes(originalIdx);
                          })}
                          onChange={(e) => {
                            if (e.target.checked) {
                              const newIndices = [...selectedProspectIndices];
                              filteredResults.forEach(fp => {
                                const originalIdx = results.findIndex(r => r.name === fp.name);
                                if (originalIdx !== -1 && !newIndices.includes(originalIdx)) {
                                  newIndices.push(originalIdx);
                                }
                              });
                              setSelectedProspectIndices(newIndices);
                            } else {
                              const filteredOriginalIndices = filteredResults.map(fp => 
                                results.findIndex(r => r.name === fp.name)
                              ).filter(idx => idx !== -1);
                              setSelectedProspectIndices(prev => 
                                prev.filter(idx => !filteredOriginalIndices.includes(idx))
                              );
                            }
                          }}
                          className="rounded border-[#2A2A2E] bg-[#1A1A1F] text-[#00FFC2] focus:ring-[#00FFC2] accent-[#00FFC2]"
                        />
                      </th>
                      <th className="px-4 py-3">Negocio / Ficha</th>
                      <th className="px-4 py-3">Sitio Web</th>
                      <th className="px-4 py-3">Contacto</th>
                      <th className="px-4 py-3">Valoración</th>
                      <th className="px-4 py-3">Auditoría / Gaps</th>
                      <th className="px-4 py-3 text-right">Contacto Rápido (WA / Email)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2A2A2E] text-sm text-[#E0E0E0]">
                    {filteredResults.map((prospect) => {
                      const originalIdx = results.findIndex(r => r.name === prospect.name);
                      const selected = selectedProspectIndices.includes(originalIdx);
                      const hasWeb = !!prospect.website;
                      const hasPhone = !!prospect.phone;

                      return (
                        <tr 
                          key={prospect.name} 
                          className={`hover:bg-[#1A1A1F]/50 transition-colors ${selected ? 'bg-[#00FFC2]/5' : ''}`}
                        >
                          <td className="px-4 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={() => handleToggleSelectProspect(originalIdx)}
                              className="rounded border-[#2A2A2E] bg-[#1A1A1F] text-[#00FFC2] focus:ring-[#00FFC2] accent-[#00FFC2]"
                            />
                          </td>
                          <td className="px-4 py-4">
                            <div className="font-medium text-[#E0E0E0]">{prospect.name}</div>
                            <div className="text-xs text-[#A0A0A0] mt-0.5 line-clamp-1">{prospect.address}</div>
                            {prospect.googleMapsUrl && (
                              <a 
                                href={prospect.googleMapsUrl} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-xs text-[#00FFC2] hover:underline mt-1 inline-block font-medium"
                              >
                                Ver en Google Maps
                              </a>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            {hasWeb ? (
                              <a 
                                href={prospect.website!} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="inline-flex items-center gap-1 text-[#00FFC2] hover:underline text-xs bg-[#00FFC2]/10 border border-[#00FFC2]/20 px-2.5 py-1 rounded"
                              >
                                <Globe className="w-3.5 h-3.5" />
                                {prospect.website!.replace(/https?:\/\/(www\.)?/, '').substring(0, 20)}...
                              </a>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-red-400 text-xs bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded font-medium">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Sin Sitio Web
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-4 space-y-1">
                            {hasPhone ? (
                              <div className="flex items-center gap-1.5 text-[#E0E0E0] font-mono text-xs">
                                <Phone className="w-3.5 h-3.5 text-[#A0A0A0]" />
                                {prospect.phone}
                                {prospect.isWhatsApp && (
                                  <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-1.5 py-0.2 rounded font-semibold font-sans">
                                    WhatsApp
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="text-xs text-[#A0A0A0]/60">Sin teléfono</div>
                            )}
                            {prospect.email ? (
                              <div className="flex items-center gap-1.5 text-[#A0A0A0] text-xs">
                                <Mail className="w-3.5 h-3.5 text-[#A0A0A0]" />
                                <span className="truncate max-w-[150px]" title={prospect.email}>{prospect.email}</span>
                              </div>
                            ) : (
                              <div className="text-xs text-[#A0A0A0]/60">Sin correo</div>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            {prospect.rating ? (
                              <div className="flex items-center gap-1">
                                <span className="font-semibold text-[#E0E0E0]">{prospect.rating}</span>
                                <Star className="w-3.5 h-3.5 text-[#00FFC2] fill-[#00FFC2]" />
                                <span className="text-xs text-[#A0A0A0]">({prospect.reviewsCount || 0})</span>
                              </div>
                            ) : (
                              <span className="text-xs text-[#A0A0A0]/60">Sin reseñas</span>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex flex-wrap gap-1">
                              {prospect.profileIssues.length === 0 ? (
                                <span className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded flex items-center gap-1">
                                  <Check className="w-3 h-3" /> Ficha Completa
                                </span>
                              ) : (
                                prospect.profileIssues.map((issue, i) => (
                                  <span 
                                    key={i} 
                                    className="text-[11px] bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 px-2 py-0.5 rounded font-medium"
                                  >
                                    {issue === 'no_website' ? 'Sin Sitio Web' : 
                                     issue === 'missing_hours' ? 'Sin Horarios' :
                                     issue === 'low_rating' ? 'Baja Calificación' :
                                     issue === 'missing_phone' ? 'Sin Teléfono' : 
                                     issue.replace('_', ' ')}
                                  </span>
                                ))
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {/* WhatsApp Direct Outreach */}
                              <button
                                type="button"
                                onClick={() => handleStartOutreach(prospect, 'whatsapp')}
                                disabled={!hasPhone}
                                className={`p-1.5 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                                  hasPhone
                                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                    : 'bg-[#1A1A1F] border-[#2A2A2E] text-[#A0A0A0]/30 cursor-not-allowed'
                                }`}
                                title={hasPhone ? 'Contactar y Redactar WhatsApp con Asistente' : 'No tiene número registrado'}
                              >
                                <MessageSquare className="w-4 h-4" />
                              </button>

                              {/* Email Direct Outreach */}
                              <button
                                type="button"
                                onClick={() => handleStartOutreach(prospect, 'email')}
                                disabled={!prospect.email}
                                className={`p-1.5 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                                  prospect.email
                                    ? 'bg-blue-500/10 border-blue-500/20 text-blue-400 hover:bg-blue-500/20'
                                    : 'bg-[#1A1A1F] border-[#2A2A2E] text-[#A0A0A0]/30 cursor-not-allowed'
                                }`}
                                title={prospect.email ? 'Contactar y Redactar Correo con Asistente' : 'No tiene correo registrado'}
                              >
                                <Mail className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Campaign Destination Section */}
            <div className="bg-[#0D0D10] border border-[#2A2A2E] rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div>
                <h4 className="font-medium text-[#E0E0E0] mb-1">Campaña de Destino</h4>
                <p className="text-xs text-[#A0A0A0]">
                  ¿Dónde deseas guardar los {selectedProspectIndices.length} prospectos seleccionados?
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  {!isCreatingCampaign ? (
                    <>
                      <select
                        value={selectedCampaignId}
                        onChange={(e) => setSelectedCampaignId(e.target.value)}
                        className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] focus:outline-none focus:ring-2 focus:ring-[#00FFC2] focus:border-transparent"
                      >
                        <option value="">-- Selecciona una Campaña --</option>
                        {campaigns.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.city} - {c.category})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setIsCreatingCampaign(true)}
                        className="p-2 border border-[#2A2A2E] rounded-lg bg-[#1A1A1F] hover:bg-[#2A2A2E] text-[#A0A0A0] hover:text-[#E0E0E0]"
                        title="Nueva Campaña"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </>
                  ) : (
                    <div className="flex-1 flex gap-2">
                      <input
                        type="text"
                        placeholder="Nombre de nueva campaña..."
                        value={newCampaignName}
                        onChange={(e) => setNewCampaignName(e.target.value)}
                        className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] focus:outline-none focus:ring-2 focus:ring-[#00FFC2] focus:border-transparent"
                      />
                      <button
                        type="button"
                        onClick={() => setIsCreatingCampaign(false)}
                        className="text-xs text-[#A0A0A0] hover:text-[#E0E0E0] px-2"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSaveToCampaign}
                  disabled={selectedProspectIndices.length === 0 || (!selectedCampaignId && !isCreatingCampaign) || (isCreatingCampaign && !newCampaignName.trim())}
                  className="w-full bg-[#00FFC2] hover:bg-[#00D49E] text-[#0A0A0B] text-sm font-semibold py-2 px-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00FFC2] focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Guardar {selectedProspectIndices.length} Prospectos Seleccionados
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sliding Outreach Panel / Modal */}
      <AnimatePresence>
        {activeOutreachProspect && outreachChannel && (
          <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 100 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-full max-w-lg h-full bg-[#111114] border-l border-[#2A2A2E] flex flex-col shadow-2xl relative"
            >
              {/* Header */}
              <div className="p-5 border-b border-[#2A2A2E] flex items-center justify-between bg-[#0A0A0B]">
                <div>
                  <h3 className="font-bold text-[#E0E0E0] text-lg flex items-center gap-2">
                    {outreachChannel === 'whatsapp' ? (
                      <MessageSquare className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Mail className="w-5 h-5 text-blue-400" />
                    )}
                    Contacto Directo ({outreachChannel === 'whatsapp' ? 'WhatsApp' : 'Correo'})
                  </h3>
                  <p className="text-xs text-[#A0A0A0] mt-0.5">
                    Envía una propuesta rápida como <span className="font-semibold text-[#00FFC2]">Ángel Quintana</span>
                  </p>
                </div>
                <button
                  onClick={() => {
                    setActiveOutreachProspect(null);
                    setOutreachChannel(null);
                  }}
                  className="p-1.5 hover:bg-[#2A2A2E] rounded-lg text-[#A0A0A0] hover:text-[#E0E0E0] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Content */}
              <div className="p-5 overflow-y-auto flex-1 space-y-4">
                {/* Audit Information */}
                <div className="bg-[#1A1A1F] border border-[#2A2A2E] rounded-lg p-3.5 space-y-2">
                  <div className="text-xs font-bold uppercase text-[#A0A0A0] tracking-wider flex items-center gap-1.5">
                    <ShieldAlert className="w-4.5 h-4.5 text-yellow-400 shrink-0" />
                    Problemas en Perfil Comercial ({activeOutreachProspect.name})
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {!activeOutreachProspect.website ? (
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-red-500/10 border border-red-500/20 text-red-400 px-2 py-0.5 rounded-full">
                        Sin Página Web
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">
                        Tiene Sitio Web ({activeOutreachProspect.website})
                      </span>
                    )}
                    {activeOutreachProspect.rating && (
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded-full">
                        Calificación: {activeOutreachProspect.rating} ★
                      </span>
                    )}
                    {activeOutreachProspect.profileIssues.map((issue, idx) => (
                      <span key={idx} className="text-[10px] font-bold uppercase tracking-wider bg-[#2A2A2E] border border-[#3A3A3E] text-[#E0E0E0] px-2 py-0.5 rounded-full">
                        {issue === 'no_website' ? 'Sin Web en Maps' : issue === 'missing_hours' ? 'Faltan Horarios' : issue === 'low_rating' ? 'Calificación Baja' : issue === 'missing_phone' ? 'Sin Teléfono' : issue.replace('_', ' ')}
                      </span>
                    ))}
                  </div>
                </div>

                {/* AI Assistant Card */}
                <div className="bg-[#00FFC2]/5 border border-[#00FFC2]/15 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 bg-[#00FFC2] rounded-full animate-pulse" />
                      <span className="text-xs font-bold text-[#E0E0E0] uppercase tracking-wider">Asistente Ángel Quintana</span>
                    </div>
                    <button
                      type="button"
                      disabled={generatingPitch}
                      onClick={() => handleGeneratePitch(activeOutreachProspect, outreachChannel)}
                      className="text-xs bg-[#00FFC2]/10 hover:bg-[#00FFC2]/20 text-[#00FFC2] border border-[#00FFC2]/20 font-bold px-3 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {generatingPitch ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          Redactando...
                        </>
                      ) : (
                        <>
                          <Send className="w-3 h-3" />
                          Regenerar
                        </>
                      )}
                    </button>
                  </div>

                  {generatingPitch ? (
                    <div className="flex items-center gap-3 py-2 text-xs text-[#A0A0A0]">
                      <Loader2 className="w-4 h-4 text-[#00FFC2] animate-spin shrink-0" />
                      <div>
                        <span className="font-semibold text-[#E0E0E0]">Redactando propuesta profesional personalizada...</span>
                        <p className="text-[10px] text-[#A0A0A0]/70 mt-0.5">Ángel Quintana está analizando las debilidades del local comercial para estructurar un mensaje formal de alta conversión.</p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#A0A0A0] leading-relaxed">
                      El asistente redactó una propuesta formal y personalizada de <span className="font-semibold text-[#00FFC2]">Ángel Quintana</span> exponiendo los puntos débiles de su presencia digital para que la revises y envíes de una vez.
                    </p>
                  )}
                </div>

                {/* Pitch Error */}
                {pitchError && (
                  <div className="p-3.5 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs">
                    {pitchError}
                  </div>
                )}

                {/* Subject Line for Email */}
                {outreachChannel === 'email' && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-[#A0A0A0] tracking-wider">Asunto del Correo</label>
                    <input
                      type="text"
                      value={editedSubject}
                      onChange={(e) => setEditedSubject(e.target.value)}
                      className="w-full p-2.5 text-sm rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] focus:outline-none focus:ring-1 focus:ring-[#00FFC2] font-semibold"
                    />
                  </div>
                )}

                {/* Edited Body Editor */}
                <div className="space-y-1.5 flex flex-col flex-1 h-[250px]">
                  <label className="block text-xs font-semibold uppercase text-[#A0A0A0] tracking-wider">Mensaje a Enviar</label>
                  <textarea
                    value={editedBody}
                    onChange={(e) => setEditedBody(e.target.value)}
                    className="w-full flex-1 p-3 text-sm rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] focus:outline-none focus:ring-1 focus:ring-[#00FFC2] font-sans leading-relaxed resize-none h-full"
                  />
                  <span className="text-[10px] text-[#A0A0A0]/60 mt-1 block italic">
                    Puedes editar el texto libremente antes de enviar. Recuerda presentarte como Ángel Quintana.
                  </span>
                </div>

                {/* SMTP / Send status result */}
                {sendResult && (
                  <div className={`p-4 border rounded-lg text-sm flex items-start gap-3 ${
                    sendResult.success 
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                      : 'bg-red-500/10 border-red-500/20 text-red-400'
                  }`}>
                    {sendResult.success ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
                    )}
                    <div>{sendResult.message}</div>
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="p-5 border-t border-[#2A2A2E] bg-[#0A0A0B] flex flex-col gap-3">
                {outreachChannel === 'whatsapp' ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveOutreachProspect(null);
                        setOutreachChannel(null);
                      }}
                      className="flex-1 px-4 py-2.5 text-sm font-semibold rounded-lg border border-[#2A2A2E] text-[#A0A0A0] hover:text-[#E0E0E0] hover:bg-[#1A1A1F] transition-colors"
                    >
                      Cerrar
                    </button>
                    <button
                      type="button"
                      onClick={handleSendWhatsApp}
                      disabled={generatingPitch || !editedBody.trim()}
                      className="flex-1 bg-[#25D366] hover:bg-[#20ba59] text-white text-sm font-bold py-2.5 px-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#25D366] focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4 fill-current" />
                      Enviar WhatsApp
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="text-xs text-[#A0A0A0]">
                      Destino: <span className="font-mono text-[#E0E0E0] font-semibold">{activeOutreachProspect.email}</span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveOutreachProspect(null);
                          setOutreachChannel(null);
                        }}
                        className="flex-1 px-4 py-2.5 text-sm font-semibold rounded-lg border border-[#2A2A2E] text-[#A0A0A0] hover:text-[#E0E0E0] hover:bg-[#1A1A1F] transition-colors"
                      >
                        Cerrar
                      </button>

                      {/* mailto: Option */}
                      <button
                        type="button"
                        onClick={handleSendEmailMailto}
                        disabled={generatingPitch || !editedBody.trim()}
                        className="flex-1 bg-[#1A1A1F] border border-[#2A2A2E] text-[#E0E0E0] hover:bg-[#2A2A2E] text-xs font-semibold py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
                        title="Abre tu cliente de correo local (Outlook, Mail, Gmail)"
                      >
                        <ExternalLink className="w-4 h-4 text-[#A0A0A0]" />
                        Cliente Local
                      </button>

                      {/* Server-SMTP Option */}
                      <button
                        type="button"
                        onClick={handleSendEmailSMTP}
                        disabled={!smtpConfig || sendingEmail || generatingPitch || !editedBody.trim()}
                        className="flex-1 bg-[#00FFC2] hover:bg-[#00D49E] text-[#0A0A0B] text-xs font-bold py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        title={smtpConfig ? 'Envía el correo directamente desde el servidor SMTP configurado' : 'Debes configurar tus credenciales SMTP en Ajustes para enviar desde el servidor'}
                      >
                        {sendingEmail ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Enviando...
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4" />
                            Enviar Servidor (SMTP)
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
