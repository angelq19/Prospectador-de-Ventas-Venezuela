import React, { useState } from 'react';
import { Prospect, Campaign, MessageTemplate, SMTPConfig } from '../types';
import { 
  Phone, Mail, Globe, MessageSquare, Send, Star, AlertTriangle, 
  Trash2, Edit3, Check, X, ArrowRight, ExternalLink, Filter, Search, ShieldAlert, CheckCircle2, AlertCircle, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ProspectsTableProps {
  prospects: Prospect[];
  campaigns: Campaign[];
  selectedCampaignId: string | null;
  templates: MessageTemplate[];
  smtpConfig: SMTPConfig | null;
  onUpdateProspect: (id: string, updates: Partial<Prospect>) => void;
  onDeleteProspect: (id: string) => void;
  onLogContactHistory: (prospectId: string, campaignId: string, channel: 'whatsapp' | 'email', status: 'success' | 'failed') => void;
}

export default function ProspectsTable({
  prospects,
  campaigns,
  selectedCampaignId,
  templates,
  smtpConfig,
  onUpdateProspect,
  onDeleteProspect,
  onLogContactHistory,
}: ProspectsTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [webFilter, setWebFilter] = useState<string>('oportunidades');
  const [generatingPitch, setGeneratingPitch] = useState(false);
  
  // Inline editing state for notes
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [tempNotes, setTempNotes] = useState('');

  // Outreach Modal state
  const [activeOutreachProspect, setActiveOutreachProspect] = useState<Prospect | null>(null);
  const [outreachChannel, setOutreachChannel] = useState<'whatsapp' | 'email' | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [editedBody, setEditedBody] = useState('');
  const [editedSubject, setEditedSubject] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendResult, setSendResult] = useState<{ success: boolean; message: string } | null>(null);

  // Filter prospects based on active campaign, search term, and filters
  const filteredProspects = prospects.filter((p) => {
    // Campaign filter
    if (selectedCampaignId && p.campaignId !== selectedCampaignId) return false;

    // Search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const matchesName = p.name.toLowerCase().includes(term);
      const matchesAddress = p.address.toLowerCase().includes(term);
      const matchesPhone = p.phone ? p.phone.includes(term) : false;
      if (!matchesName && !matchesAddress && !matchesPhone) return false;
    }

    // Status filter
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;

    // Website filter
    if (webFilter !== 'all') {
      if (webFilter === 'no_web' && p.website) return false;
      if (webFilter === 'has_web' && !p.website) return false;
      if (webFilter === 'has_web_issues' && (p.profileIssues.length === 0 || p.profileIssues.includes('no_website'))) return false;
      if (webFilter === 'oportunidades' && p.website && p.profileIssues.length === 0) return false;
    }

    return true;
  });

  const getCampaignName = (campaignId: string) => {
    const campaign = campaigns.find(c => c.id === campaignId);
    return campaign ? `${campaign.name} (${campaign.city})` : 'Campaña Desconocida';
  };

  const getCampaignDetails = (campaignId: string) => {
    return campaigns.find(c => c.id === campaignId);
  };

  const handleGenerateAIPitch = async (prospect: Prospect, channel: 'whatsapp' | 'email') => {
    setGeneratingPitch(true);
    setSendResult(null);

    const campaign = getCampaignDetails(prospect.campaignId);
    const city = campaign?.city || 'su ciudad';
    const category = campaign?.category || 'su sector';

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

      let generatedPitch = data.pitch;
      
      if (channel === 'email') {
        // Try to parse subject line if generated
        const subjectMatch = generatedPitch.match(/Asunto:\s*(.*)/i);
        if (subjectMatch && subjectMatch[1]) {
          setEditedSubject(subjectMatch[1].trim());
          // Remove Subject line from body
          generatedPitch = generatedPitch.replace(/Asunto:\s*(.*)/i, '').trim();
        } else {
          setEditedSubject(`Propuesta de Desarrollo Web para ${prospect.name}`);
        }
      }

      setEditedBody(generatedPitch);
    } catch (err: any) {
      console.error("Error al generar pitch:", err);
      setSendResult({
        success: false,
        message: err.message || 'Error al conectar con el Asistente de Redacción.'
      });
    } finally {
      setGeneratingPitch(false);
    }
  };

  const handleStartOutreach = (prospect: Prospect, channel: 'whatsapp' | 'email') => {
    setActiveOutreachProspect(prospect);
    setOutreachChannel(channel);
    setSendResult(null);

    // Get campaign details to customize template
    const campaign = getCampaignDetails(prospect.campaignId);
    const city = campaign?.city || 'su ciudad';
    const category = campaign?.category || 'su sector';

    // Find default template for channel
    const defaultTemplate = templates.find(t => t.channel === channel);
    if (defaultTemplate) {
      setSelectedTemplateId(defaultTemplate.id);
      
      // Auto fill variables: [Nombre del Negocio], [Categoría], [Ciudad], [Tu Número de Teléfono]
      let body = defaultTemplate.body
        .replace(/\[Nombre del Negocio\]/g, prospect.name)
        .replace(/\[Categoría\]/g, category)
        .replace(/\[Ciudad\]/g, city);
      
      if (smtpConfig?.user) {
        body = body.replace(/\[Tu Número de Teléfono\]/g, smtpConfig.user);
      }

      setEditedBody(body);
      
      if (channel === 'email' && defaultTemplate.subject) {
        const subject = defaultTemplate.subject.replace(/\[Nombre del Negocio\]/g, prospect.name);
        setEditedSubject(subject);
      }
    } else {
      setSelectedTemplateId('');
      setEditedBody('');
      setEditedSubject('');
    }

    // Auto-trigger the AI pitch generation as Ángel Quintana!
    handleGenerateAIPitch(prospect, channel);
  };

  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const template = templates.find(t => t.id === templateId);
    if (template && activeOutreachProspect) {
      const campaign = getCampaignDetails(activeOutreachProspect.campaignId);
      const city = campaign?.city || 'su ciudad';
      const category = campaign?.category || 'su sector';

      let body = template.body
        .replace(/\[Nombre del Negocio\]/g, activeOutreachProspect.name)
        .replace(/\[Categoría\]/g, category)
        .replace(/\[Ciudad\]/g, city);

      setEditedBody(body);
      
      if (template.channel === 'email' && template.subject) {
        const subject = template.subject.replace(/\[Nombre del Negocio\]/g, activeOutreachProspect.name);
        setEditedSubject(subject);
      }
    }
  };

  const handleSendWhatsApp = () => {
    if (!activeOutreachProspect?.phone) return;
    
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

    // Update status and log history
    onUpdateProspect(activeOutreachProspect.id, {
      status: 'contactado_wa',
      lastContactedAt: Date.now()
    });

    onLogContactHistory(activeOutreachProspect.id, activeOutreachProspect.campaignId, 'whatsapp', 'success');
    setActiveOutreachProspect(null);
    setOutreachChannel(null);
  };

  const handleDirectWhatsApp = (prospect: Prospect) => {
    if (!prospect.phone) return;

    // Get campaign details to customize template
    const campaign = getCampaignDetails(prospect.campaignId);
    const city = campaign?.city || 'su ciudad';
    const category = campaign?.category || 'su sector';

    // Find default template for WhatsApp
    const defaultTemplate = templates.find(t => t.channel === 'whatsapp');
    let messageText = '';
    if (defaultTemplate) {
      messageText = defaultTemplate.body
        .replace(/\[Nombre del Negocio\]/g, prospect.name)
        .replace(/\[Categoría\]/g, category)
        .replace(/\[Ciudad\]/g, city);
      
      if (smtpConfig?.user) {
        messageText = messageText.replace(/\[Tu Número de Teléfono\]/g, smtpConfig.user);
      }
    } else {
      messageText = `Hola, un saludo cordial a la directiva de ${prospect.name}. Nos pusimos en contacto ya que notamos su presencia en ${city} en el sector de ${category}.`;
    }

    // Clean phone number for WhatsApp Link (must be digits, no + or spaces)
    let cleanPhone = prospect.phone.replace(/\D/g, '');
    
    // Ensure it has Venezuela country code if it doesn't
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '58' + cleanPhone.substring(1);
    } else if (!cleanPhone.startsWith('58')) {
      cleanPhone = '58' + cleanPhone;
    }

    const waLink = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`;
    window.open(waLink, '_blank');

    // Update status and log history
    onUpdateProspect(prospect.id, {
      status: 'contactado_wa',
      lastContactedAt: Date.now()
    });

    onLogContactHistory(prospect.id, prospect.campaignId, 'whatsapp', 'success');
  };

  const handleSendEmailMailto = () => {
    if (!activeOutreachProspect?.email) return;

    const mailtoUrl = `mailto:${activeOutreachProspect.email}?subject=${encodeURIComponent(editedSubject)}&body=${encodeURIComponent(editedBody)}`;
    window.open(mailtoUrl, '_blank');

    onUpdateProspect(activeOutreachProspect.id, {
      status: 'contactado_email',
      lastContactedAt: Date.now()
    });

    onLogContactHistory(activeOutreachProspect.id, activeOutreachProspect.campaignId, 'email', 'success');
    setActiveOutreachProspect(null);
    setOutreachChannel(null);
  };

  const handleSendEmailSMTP = async () => {
    if (!activeOutreachProspect?.email || !smtpConfig) return;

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

      onUpdateProspect(activeOutreachProspect.id, {
        status: 'contactado_email',
        lastContactedAt: Date.now()
      });

      onLogContactHistory(activeOutreachProspect.id, activeOutreachProspect.campaignId, 'email', 'success');
      
      // Close modal after delay
      setTimeout(() => {
        setActiveOutreachProspect(null);
        setOutreachChannel(null);
        setSendResult(null);
      }, 2500);

    } catch (err: any) {
      setSendResult({
        success: false,
        message: err.message || 'Error al enviar el correo.'
      });
      onLogContactHistory(activeOutreachProspect.id, activeOutreachProspect.campaignId, 'email', 'failed');
    } finally {
      setSendingEmail(false);
    }
  };

  const startEditingNotes = (prospect: Prospect) => {
    setEditingNotesId(prospect.id);
    setTempNotes(prospect.notes);
  };

  const saveNotes = (id: string) => {
    onUpdateProspect(id, { notes: tempNotes });
    setEditingNotesId(null);
  };

  const statusMeta = {
    nuevo: { label: 'Nuevo', bg: 'bg-[#1A1A1F] text-[#A0A0A0] border border-[#2A2A2E]' },
    contactado_wa: { label: 'Contactado WA', bg: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' },
    contactado_email: { label: 'Contactado Email', bg: 'bg-blue-500/10 text-blue-400 border border-blue-500/20' },
    interesado: { label: 'Interesado', bg: 'bg-purple-500/10 text-purple-400 border border-purple-500/20' },
    descartado: { label: 'Descartado', bg: 'bg-red-500/10 text-red-400 border border-red-500/20' },
  };

  return (
    <div className="bg-[#111114] rounded-xl border border-[#2A2A2E] shadow-sm p-6" id="prospects-table-section">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-semibold text-[#E0E0E0] tracking-tight">
            Gestión de Ventas y Seguimiento (CRM)
          </h2>
          <p className="text-sm text-[#A0A0A0] mt-0.5">
            {selectedCampaignId ? `Mostrando prospectos para campaña seleccionada` : `Todos los prospectos guardados en Venezuela`}
          </p>
        </div>

        {/* Filters and search */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#A0A0A0]/60 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por nombre, tlf..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-1.5 rounded-lg border border-[#2A2A2E] text-sm bg-[#1A1A1F] placeholder-[#A0A0A0]/40 focus:outline-none focus:ring-1 focus:ring-[#00FFC2] text-[#E0E0E0] w-48 lg:w-60"
            />
          </div>

          <div className="flex items-center gap-1 bg-[#1A1A1F] border border-[#2A2A2E] rounded-lg px-2 py-1">
            <Filter className="w-3.5 h-3.5 text-[#A0A0A0]" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border-none text-xs text-[#E0E0E0] focus:outline-none focus:ring-0 font-medium"
            >
              <option className="bg-[#111114] text-[#E0E0E0]" value="all">Todos los Estados</option>
              <option className="bg-[#111114] text-[#E0E0E0]" value="nuevo">Nuevos</option>
              <option className="bg-[#111114] text-[#E0E0E0]" value="contactado_wa">Contactados WA</option>
              <option className="bg-[#111114] text-[#E0E0E0]" value="contactado_email">Contactados Email</option>
              <option className="bg-[#111114] text-[#E0E0E0]" value="interesado">Interesados</option>
              <option className="bg-[#111114] text-[#E0E0E0]" value="descartado">Descartados</option>
            </select>
          </div>

          <div className="flex items-center gap-1 bg-[#1A1A1F] border border-[#2A2A2E] rounded-lg px-2 py-1">
            <Globe className="w-3.5 h-3.5 text-[#A0A0A0]" />
            <select
              value={webFilter}
              onChange={(e) => setWebFilter(e.target.value)}
              className="bg-transparent border-none text-xs text-[#E0E0E0] focus:outline-none focus:ring-0 font-medium"
            >
              <option className="bg-[#111114] text-[#E0E0E0]" value="oportunidades">Oportunidades Web (Sin Web o Con Fallas)</option>
              <option className="bg-[#111114] text-[#E0E0E0]" value="all">Ver Todos</option>
              <option className="bg-[#111114] text-[#E0E0E0]" value="no_web">Sin Sitio Web</option>
              <option className="bg-[#111114] text-[#E0E0E0]" value="has_web_issues">Web/Perfil con Fallas</option>
              <option className="bg-[#111114] text-[#E0E0E0]" value="has_web">Web Óptima</option>
            </select>
          </div>
        </div>
      </div>

      {filteredProspects.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-[#2A2A2E] rounded-xl bg-[#0D0D10]/50">
          <AlertCircle className="w-10 h-10 text-[#A0A0A0]/30 mx-auto mb-3" />
          <p className="text-[#A0A0A0] font-semibold text-sm">No se encontraron prospectos</p>
          <p className="text-xs text-[#A0A0A0]/70 mt-1 max-w-xs mx-auto">
            Ajusta los filtros, la barra de búsqueda o realiza un nuevo escaneo arriba para agregar negocios potenciales a tu lista.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#2A2A2E] rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#111114] border-b border-[#2A2A2E] text-xs font-semibold text-[#A0A0A0] uppercase tracking-wider">
                <th className="px-4 py-3">Ficha de Negocio</th>
                {!selectedCampaignId && <th className="px-4 py-3">Campaña / Ciudad</th>}
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Contactar</th>
                <th className="px-4 py-3">Anotaciones / Seguimiento</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A2E] text-sm text-[#E0E0E0]">
              {filteredProspects.map((prospect) => {
                const hasWeb = !!prospect.website;
                const isEditingNotes = editingNotesId === prospect.id;

                return (
                  <tr key={prospect.id} className="hover:bg-[#1A1A1F]/30 transition-colors">
                    <td className="px-4 py-4 max-w-xs">
                      <div className="font-semibold text-[#E0E0E0] leading-snug">{prospect.name}</div>
                      <div className="text-xs text-[#A0A0A0] mt-0.5 line-clamp-1">{prospect.address}</div>
                      
                      {/* Sub-row contact */}
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        {prospect.phone ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#E0E0E0] bg-[#1A1A1F] px-1.5 py-0.5 rounded border border-[#2A2A2E]">
                            <Phone className="w-3 h-3 text-[#A0A0A0]" />
                            {prospect.phone}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded border border-red-500/20 font-medium">
                            <Phone className="w-3 h-3 text-red-400" /> Sin Tlf
                          </span>
                        )}

                        {prospect.email ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#E0E0E0] bg-[#1A1A1F] px-1.5 py-0.5 rounded border border-[#2A2A2E]" title={prospect.email}>
                            <Mail className="w-3 h-3 text-[#A0A0A0]" />
                            {prospect.email.length > 18 ? `${prospect.email.substring(0, 15)}...` : prospect.email}
                          </span>
                        ) : (
                          <span className="text-[10px] text-[#A0A0A0]/60">Sin correo</span>
                        )}

                        {hasWeb ? (
                          <a 
                            href={prospect.website!} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="inline-flex items-center gap-0.5 text-[11px] text-[#00FFC2] hover:underline bg-[#00FFC2]/10 px-1.5 py-0.5 rounded border border-[#00FFC2]/20"
                          >
                            <Globe className="w-3 h-3 text-[#00FFC2]" /> Web
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded border border-red-500/20 font-bold">
                            Sin Web
                          </span>
                        )}
                      </div>
                    </td>

                    {!selectedCampaignId && (
                      <td className="px-4 py-4">
                        <div className="text-xs font-medium text-[#E0E0E0] line-clamp-1">
                          {getCampaignName(prospect.campaignId)}
                        </div>
                      </td>
                    )}

                    <td className="px-4 py-4">
                      <select
                        value={prospect.status}
                        onChange={(e) => onUpdateProspect(prospect.id, { status: e.target.value as any })}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full border-none focus:outline-none focus:ring-1 focus:ring-[#00FFC2] cursor-pointer ${
                          statusMeta[prospect.status]?.bg || 'bg-[#1A1A1F] text-[#E0E0E0] border border-[#2A2A2E]'
                        }`}
                      >
                        <option className="bg-[#111114] text-[#E0E0E0]" value="nuevo">Nuevo</option>
                        <option className="bg-[#111114] text-[#E0E0E0]" value="contactado_wa">Contactado WA</option>
                        <option className="bg-[#111114] text-[#E0E0E0]" value="contactado_email">Contactado Email</option>
                        <option className="bg-[#111114] text-[#E0E0E0]" value="interesado">Interesado</option>
                        <option className="bg-[#111114] text-[#E0E0E0]" value="descartado">Descartado</option>
                      </select>
                      {prospect.lastContactedAt && (
                        <div className="text-[10px] text-[#A0A0A0] mt-1">
                          Último: {new Date(prospect.lastContactedAt).toLocaleDateString()}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        {/* WhatsApp Contact Action */}
                        <button
                          onClick={() => handleStartOutreach(prospect, 'whatsapp')}
                          disabled={!prospect.phone}
                          className={`p-1.5 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                            prospect.phone
                              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                              : 'bg-[#1A1A1F] border-[#2A2A2E] text-[#A0A0A0]/30 cursor-not-allowed'
                          }`}
                          title={prospect.phone ? 'Contactar y Redactar WhatsApp con Asistente' : 'No tiene número registrado'}
                        >
                          <MessageSquare className="w-4 h-4" />
                        </button>

                        {/* Email Contact Action */}
                        <button
                          onClick={() => handleStartOutreach(prospect, 'email')}
                          disabled={!prospect.email}
                          className={`p-1.5 rounded-lg border flex items-center justify-center transition-all ${
                            prospect.email
                              ? 'bg-blue-500/10 border-blue-500/20 text-blue-400 hover:bg-blue-500/20'
                              : 'bg-[#1A1A1F] border-[#2A2A2E] text-[#A0A0A0]/30 cursor-not-allowed'
                          }`}
                          title={prospect.email ? 'Contactar por Correo' : 'No tiene correo registrado'}
                        >
                          <Mail className="w-4 h-4" />
                        </button>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      {isEditingNotes ? (
                        <div className="flex items-center gap-1">
                          <textarea
                            value={tempNotes}
                            onChange={(e) => setTempNotes(e.target.value)}
                            placeholder="Agregar notas del cliente..."
                            rows={1}
                            className="w-full text-xs px-2 py-1 rounded border border-[#2A2A2E] focus:outline-none focus:ring-1 focus:ring-[#00FFC2] bg-[#1A1A1F] text-[#E0E0E0]"
                          />
                          <button
                            onClick={() => saveNotes(prospect.id)}
                            className="p-1 text-[#00FFC2] hover:bg-[#00FFC2]/10 rounded"
                            title="Guardar notas"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingNotesId(null)}
                            className="p-1 text-red-400 hover:bg-red-500/10 rounded"
                            title="Cancelar"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div 
                          onClick={() => startEditingNotes(prospect)}
                          className="group/note flex items-start gap-1 cursor-pointer hover:bg-[#1A1A1F] p-1 rounded transition-colors text-xs text-[#A0A0A0] min-h-[24px]"
                          title="Click para editar notas"
                        >
                          <span className="flex-1 italic">
                            {prospect.notes ? prospect.notes : 'Sin anotaciones. Añade notas aquí...'}
                          </span>
                          <Edit3 className="w-3 h-3 text-[#A0A0A0]/50 opacity-0 group-hover/note:opacity-100 transition-opacity self-center shrink-0" />
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-4 text-right">
                      <button
                        onClick={() => {
                          if (confirm(`¿Estás seguro de que deseas eliminar el prospecto "${prospect.name}"?`)) {
                            onDeleteProspect(prospect.id);
                          }
                        }}
                        className="text-[#A0A0A0] hover:text-red-400 p-1.5 hover:bg-red-500/10 rounded-lg transition-all"
                        title="Eliminar de la lista"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Outreach Message Modal */}
      <AnimatePresence>
        {activeOutreachProspect && outreachChannel && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#111114] rounded-xl border border-[#2A2A2E] shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
            >
              <div className="p-5 border-b border-[#2A2A2E] flex items-center justify-between bg-[#0D0D10]">
                <div>
                  <h3 className="font-semibold text-[#E0E0E0] flex items-center gap-2">
                    {outreachChannel === 'whatsapp' ? (
                      <MessageSquare className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Mail className="w-5 h-5 text-blue-400" />
                    )}
                    Outreach: {activeOutreachProspect.name}
                  </h3>
                  <p className="text-xs text-[#A0A0A0] mt-1">
                    Preparando contacto directo a través de {outreachChannel === 'whatsapp' ? 'WhatsApp Web' : 'Email'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setActiveOutreachProspect(null);
                    setOutreachChannel(null);
                  }}
                  className="p-1 rounded-lg text-[#A0A0A0] hover:text-[#E0E0E0] hover:bg-[#1A1A1F]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4 flex-1">
                {/* Audit & Detected Gaps info */}
                <div className="bg-[#1A1A1F] border border-[#2A2A2E] rounded-lg p-3.5 space-y-2">
                  <div className="text-xs font-bold uppercase text-[#A0A0A0] tracking-wider flex items-center gap-1.5">
                    <ShieldAlert className="w-4.5 h-4.5 text-yellow-400 shrink-0" />
                    Auditoría Digital de {activeOutreachProspect.name}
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
                        {issue === 'no_website' ? 'Sin Web en Maps' : issue === 'missing_hours' ? 'Faltan Horarios' : issue === 'low_rating' ? 'Calificación Baja' : issue === 'missing_phone' ? 'Sin Teléfono en Maps' : issue.replace('_', ' ')}
                      </span>
                    ))}
                    {activeOutreachProspect.profileIssues.length === 0 && activeOutreachProspect.website && (
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 border border-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">
                        Optimización General de Conversión
                      </span>
                    )}
                  </div>
                </div>

                {/* AI Assistant Banner */}
                <div className="bg-[#00FFC2]/5 border border-[#00FFC2]/15 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 bg-[#00FFC2] rounded-full animate-pulse" />
                      <span className="text-xs font-bold text-[#E0E0E0] uppercase tracking-wider">Asistente Ángel Quintana</span>
                    </div>
                    <button
                      type="button"
                      disabled={generatingPitch}
                      onClick={() => handleGenerateAIPitch(activeOutreachProspect, outreachChannel)}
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
                          Regenerar Mensaje de Ángel Quintana
                        </>
                      )}
                    </button>
                  </div>
                  
                  {generatingPitch ? (
                    <div className="flex items-center gap-3 py-2 text-xs text-[#A0A0A0]">
                      <Loader2 className="w-4 h-4 text-[#00FFC2] animate-spin shrink-0" />
                      <div>
                        <span className="font-semibold text-[#E0E0E0]">Redactando propuesta profesional personalizada...</span>
                        <p className="text-[10px] text-[#A0A0A0]/70 mt-0.5">Ángel Quintana está analizando las debilidades del perfil para estructurar un pitch persuasivo e impecable.</p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#A0A0A0] leading-relaxed">
                      El asistente ha analizado el perfil de <span className="font-semibold text-[#E0E0E0]">{activeOutreachProspect.name}</span> y redactó una propuesta formal como <span className="font-semibold text-[#00FFC2]">Ángel Quintana</span> listando sus problemas de conversión web y ofreciendo tus servicios. ¡Revisa el resultado abajo antes de enviar!
                    </p>
                  )}
                </div>

                {/* Template Selector */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold uppercase text-[#A0A0A0] tracking-wider">Seleccionar Plantilla Tradicional</label>
                    <span className="text-[10px] text-yellow-400 bg-yellow-400/10 border border-yellow-400/20 px-1.5 py-0.5 rounded uppercase font-bold">Opcional</span>
                  </div>
                  <select
                    value={selectedTemplateId}
                    onChange={(e) => handleTemplateChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] focus:outline-none focus:ring-1 focus:ring-[#00FFC2]"
                  >
                    {templates
                      .filter(t => t.channel === outreachChannel)
                      .map(t => (
                        <option className="bg-[#111114] text-[#E0E0E0]" key={t.id} value={t.id}>{t.name}</option>
                      ))}
                  </select>
                </div>

                {outreachChannel === 'email' && (
                  <div>
                    <label className="block text-xs font-semibold uppercase text-[#A0A0A0] tracking-wider mb-2">Asunto del Correo</label>
                    <input
                      type="text"
                      value={editedSubject}
                      onChange={(e) => setEditedSubject(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] focus:outline-none focus:ring-1 focus:ring-[#00FFC2] font-medium"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase text-[#A0A0A0] tracking-wider mb-2">Mensaje Personalizado</label>
                  <textarea
                    value={editedBody}
                    onChange={(e) => setEditedBody(e.target.value)}
                    rows={10}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] focus:outline-none focus:ring-1 focus:ring-[#00FFC2] font-sans leading-relaxed"
                  />
                  <span className="text-[11px] text-[#A0A0A0]/60 mt-1 block italic">
                    Puedes editar libremente el texto de Ángel Quintana arriba antes de presionar enviar.
                  </span>
                </div>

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

              <div className="p-5 border-t border-[#2A2A2E] bg-[#0D0D10] flex flex-col sm:flex-row justify-between items-center gap-3">
                {outreachChannel === 'whatsapp' ? (
                  <>
                    <div className="text-xs text-[#A0A0A0]">
                      Contacto: <span className="font-mono text-[#E0E0E0] font-semibold">{activeOutreachProspect.phone}</span>
                    </div>
                    <button
                      onClick={handleSendWhatsApp}
                      className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-white font-semibold px-5 py-2 rounded-lg flex items-center justify-center gap-2 transition-all shadow-xs"
                    >
                      <Send className="w-4 h-4" />
                      Enviar vía WhatsApp Web
                    </button>
                  </>
                ) : (
                  <>
                    <div className="text-xs text-[#A0A0A0]">
                      Destino: <span className="font-mono text-[#E0E0E0] font-semibold">{activeOutreachProspect.email}</span>
                    </div>
                    
                    <div className="flex gap-2 w-full sm:w-auto">
                      {/* mailto: Option */}
                      <button
                        onClick={handleSendEmailMailto}
                        className="flex-1 sm:flex-initial bg-[#1A1A1F] border border-[#2A2A2E] text-[#E0E0E0] hover:bg-[#2A2A2E] font-semibold px-4 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all"
                        title="Abre tu cliente de correo local (Outlook, Mail, Gmail)"
                      >
                        <ExternalLink className="w-4 h-4 text-[#A0A0A0]" />
                        Cliente Local
                      </button>

                      {/* Server-SMTP Option */}
                      <button
                        onClick={handleSendEmailSMTP}
                        disabled={!smtpConfig || sendingEmail}
                        className="flex-1 sm:flex-initial bg-[#00FFC2] hover:bg-[#00D49E] text-[#0A0A0B] font-semibold px-5 py-2 rounded-lg flex items-center justify-center gap-2 transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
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
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
