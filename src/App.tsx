import React, { useState, useEffect } from 'react';
import { 
  collection, onSnapshot, addDoc, updateDoc, doc, deleteDoc, setDoc, getDocs 
} from 'firebase/firestore';
import { db } from './lib/firebase';
import { Campaign, Prospect, MessageTemplate, SMTPConfig } from './types';
import ProspectSearch from './components/ProspectSearch';
import CampaignsList from './components/CampaignsList';
import ProspectsTable from './components/ProspectsTable';
import MessageTemplates from './components/MessageTemplates';
import SettingsPanel from './components/SettingsPanel';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Building2, Search, BarChart3, FileText, Settings, Sparkles, Mail, Phone, Users 
} from 'lucide-react';

const DEFAULT_TEMPLATES: MessageTemplate[] = [
  {
    id: 'default-wa',
    name: 'Presentación WhatsApp',
    channel: 'whatsapp',
    body: `Hola, un saludo cordial a la directiva de [Nombre del Negocio]. \n\nMi nombre es Ángel Quintana, soy Desarrollador Web y consultor de presencia digital. Noté que al buscar negocios de [Categoría] en [Ciudad] en Google Maps, su local aparece con la información incompleta y sin un sitio web oficial.\n\nHoy en día, más del 80% de los clientes en Venezuela buscan en internet antes de visitar un establecimiento. No contar con una plataforma web optimizada les puede estar haciendo perder clientes frente a su competencia.\n\nMe gustaría ofrecerles una breve asesoría sin costo para mostrarles cómo podemos implementar un sitio web moderno y optimizar su perfil comercial. \n\n¿Tendrán disponibilidad para conversar brevemente esta semana?\n\nQuedo a su entera disposición.\nAtentamente,\nÁngel Quintana | Desarrollador Web`
  },
  {
    id: 'default-email',
    name: 'Propuesta de Optimización Digital',
    channel: 'email',
    subject: 'Oportunidad de optimización digital para [Nombre del Negocio]',
    body: `Estimado equipo de [Nombre del Negocio],\n\nEspero que se encuentren muy bien.\n\nMi nombre es Ángel Quintana, desarrollador web especializado en ayudar a empresas y locales comerciales en Venezuela a consolidar su presencia en internet y aumentar sus ventas.\n\nRevisando el sector de [Categoría] en [Ciudad], noté que su perfil comercial en Google Maps presenta falta de información clave y actualmente no cuenta con un sitio web oficial conectado. Esto limita la llegada de nuevos clientes que buscan sus servicios a diario desde sus teléfonos móviles.\n\nMi propuesta es ayudarles a desarrollar un sitio web profesional, rápido y adaptado a las necesidades de su negocio, además de corregir y posicionar su ficha comercial en Google.\n\nSi están interesados en conocer cómo podemos potenciar la imagen digital de [Nombre del Negocio], con gusto puedo compartirles algunos ejemplos de mi trabajo y agendar una llamada breve.\n\nAgradezco de antemano su tiempo y atención.\n\nSaludos cordiales,\n\nÁngel Quintana\nDesarrollador Web\nContacto / WhatsApp: [Tu Número de Teléfono]`
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'prospecting' | 'campaigns' | 'templates' | 'settings'>('prospecting');
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [smtpConfig, setSmtpConfig] = useState<SMTPConfig | null>(null);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);

  // Load Campaigns and Prospects in real-time from Firestore
  useEffect(() => {
    const unsubCampaigns = onSnapshot(collection(db, 'campaigns'), (snapshot) => {
      const list: Campaign[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as Campaign);
      });
      // Sort by creation time
      list.sort((a, b) => b.createdAt - a.createdAt);
      setCampaigns(list);
    }, (error) => {
      console.error("Error loading campaigns from Firestore:", error);
    });

    const unsubProspects = onSnapshot(collection(db, 'prospects'), (snapshot) => {
      const list: Prospect[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as Prospect);
      });
      setProspects(list);
    }, (error) => {
      console.error("Error loading prospects from Firestore:", error);
    });

    const unsubTemplates = onSnapshot(collection(db, 'templates'), (snapshot) => {
      const list: MessageTemplate[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as MessageTemplate);
      });
      
      if (list.length === 0) {
        // Initialize default templates in Firestore if they are empty
        initializeDefaultTemplates();
      } else {
        setTemplates(list);
      }
    }, (error) => {
      console.error("Error loading templates from Firestore:", error);
    });

    const unsubSettings = onSnapshot(collection(db, 'settings'), (snapshot) => {
      snapshot.forEach((docSnap) => {
        if (docSnap.id === 'smtp') {
          setSmtpConfig(docSnap.data() as SMTPConfig);
        }
      });
    }, (error) => {
      console.error("Error loading settings from Firestore:", error);
    });

    return () => {
      unsubCampaigns();
      unsubProspects();
      unsubTemplates();
      unsubSettings();
    };
  }, []);

  const initializeDefaultTemplates = async () => {
    try {
      for (const temp of DEFAULT_TEMPLATES) {
        await setDoc(doc(db, 'templates', temp.id), temp);
      }
    } catch (err) {
      console.error('Error initializing default templates in Firestore:', err);
      // Fallback local state if firestore setup has delay
      setTemplates(DEFAULT_TEMPLATES);
    }
  };

  const handleCreateCampaign = async (name: string, city: string, category: string): Promise<string> => {
    const newCampRef = doc(collection(db, 'campaigns'));
    const newCamp: Campaign = {
      id: newCampRef.id,
      name,
      city,
      category,
      createdAt: Date.now()
    };
    await setDoc(newCampRef, newCamp);
    return newCampRef.id;
  };

  const handleDeleteCampaign = async (id: string) => {
    try {
      // 1. Delete campaign document
      await deleteDoc(doc(db, 'campaigns', id));
      
      // 2. Delete all related prospects
      const campaignProspects = prospects.filter((p) => p.campaignId === id);
      for (const p of campaignProspects) {
        await deleteDoc(doc(db, 'prospects', p.id));
      }

      if (selectedCampaignId === id) {
        setSelectedCampaignId(null);
      }
    } catch (error) {
      console.error("Error deleting campaign:", error);
    }
  };

  const handleAddProspects = async (newProspects: Omit<Prospect, 'id'>[]) => {
    try {
      for (const p of newProspects) {
        // Prevent duplicate prospects in the same campaign based on name
        const duplicate = prospects.find(
          existing => existing.campaignId === p.campaignId && existing.name.toLowerCase() === p.name.toLowerCase()
        );
        if (!duplicate) {
          const docRef = doc(collection(db, 'prospects'));
          await setDoc(docRef, { ...p, id: docRef.id });
        }
      }
      setActiveTab('campaigns');
    } catch (err) {
      console.error('Error adding prospects to Firestore:', err);
    }
  };

  const handleUpdateProspect = async (id: string, updates: Partial<Prospect>) => {
    try {
      await updateDoc(doc(db, 'prospects', id), updates);
    } catch (err) {
      console.error('Error updating prospect in Firestore:', err);
    }
  };

  const handleDeleteProspect = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'prospects', id));
    } catch (err) {
      console.error('Error deleting prospect from Firestore:', err);
    }
  };

  const handleSaveTemplate = async (updatedTemplate: MessageTemplate) => {
    try {
      await setDoc(doc(db, 'templates', updatedTemplate.id), updatedTemplate);
    } catch (err) {
      console.error('Error saving template in Firestore:', err);
    }
  };

  const handleResetTemplates = async () => {
    await initializeDefaultTemplates();
  };

  const handleSaveSMTPConfig = async (config: SMTPConfig) => {
    try {
      await setDoc(doc(db, 'settings', 'smtp'), config);
      setSmtpConfig(config);
    } catch (err) {
      console.error('Error saving SMTP config in Firestore:', err);
    }
  };

  const handleLogContactHistory = async (
    prospectId: string, 
    campaignId: string, 
    channel: 'whatsapp' | 'email', 
    status: 'success' | 'failed'
  ) => {
    try {
      await addDoc(collection(db, 'contact_history'), {
        prospectId,
        campaignId,
        channel,
        sentAt: Date.now(),
        status
      });
    } catch (err) {
      console.error('Error logging history to Firestore:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#E0E0E0] font-sans antialiased">
      {/* Top Professional Navbar */}
      <header className="sticky top-0 z-30 bg-[#111114]/80 backdrop-blur-md border-b border-[#2A2A2E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#00FFC2] rounded-xl text-[#0A0A0B] shadow-sm flex items-center justify-center font-bold">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#E0E0E0]">
                Prospectador de Ventas Venezuela
              </h1>
              <p className="text-xs text-[#A0A0A0] font-medium">
                Ángel Quintana | Desarrollador Web & Especialista en Presencia Digital
              </p>
            </div>
          </div>

          {/* Quick status badges */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-[#00FFC2]/10 border border-[#00FFC2]/30 text-[#00FFC2] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00FFC2] animate-pulse"></span>
              Firestore Conectado
            </span>
            {smtpConfig?.host ? (
              <span className="text-[10px] bg-blue-500/10 border border-blue-500/30 text-blue-400 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
                SMTP Activo ({smtpConfig.host.substring(0, 15)})
              </span>
            ) : (
              <span className="text-[10px] bg-[#1A1A1F] border border-[#2A2A2E] text-[#A0A0A0] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
                SMTP Sin Configurar
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Navigation Tabs */}
        <div className="flex border border-[#2A2A2E] bg-[#0D0D10] p-1 rounded-xl shadow-sm">
          <button
            onClick={() => setActiveTab('prospecting')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-lg transition-all ${
              activeTab === 'prospecting'
                ? 'bg-[#00FFC2] text-[#0A0A0B] shadow-sm'
                : 'text-[#A0A0A0] hover:text-[#E0E0E0] hover:bg-[#1A1A1F]/60'
            }`}
          >
            <Search className="w-4 h-4" />
            <span className="hidden sm:inline">Buscar Prospectos</span>
          </button>
          <button
            onClick={() => setActiveTab('campaigns')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-lg transition-all ${
              activeTab === 'campaigns'
                ? 'bg-[#00FFC2] text-[#0A0A0B] shadow-sm'
                : 'text-[#A0A0A0] hover:text-[#E0E0E0] hover:bg-[#1A1A1F]/60'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span className="hidden sm:inline">Campañas (CRM)</span>
          </button>
          <button
            onClick={() => setActiveTab('templates')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-lg transition-all ${
              activeTab === 'templates'
                ? 'bg-[#00FFC2] text-[#0A0A0B] shadow-sm'
                : 'text-[#A0A0A0] hover:text-[#E0E0E0] hover:bg-[#1A1A1F]/60'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span className="hidden sm:inline">Plantillas de Pitch</span>
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-lg transition-all ${
              activeTab === 'settings'
                ? 'bg-[#00FFC2] text-[#0A0A0B] shadow-sm'
                : 'text-[#A0A0A0] hover:text-[#E0E0E0] hover:bg-[#1A1A1F]/60'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Ficha y SMTP</span>
          </button>
        </div>

        {/* Tab content area */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.15 }}
            className="space-y-8"
          >
            {activeTab === 'prospecting' && (
              <>
                <ProspectSearch 
                  campaigns={campaigns}
                  onAddProspects={handleAddProspects}
                  onCreateCampaign={handleCreateCampaign}
                  smtpConfig={smtpConfig}
                />
              </>
            )}

            {activeTab === 'campaigns' && (
              <>
                <CampaignsList 
                  campaigns={campaigns}
                  prospects={prospects}
                  selectedCampaignId={selectedCampaignId}
                  onSelectCampaign={setSelectedCampaignId}
                  onDeleteCampaign={handleDeleteCampaign}
                  onCreateCampaign={handleCreateCampaign}
                />
                
                <ProspectsTable 
                  prospects={prospects}
                  campaigns={campaigns}
                  selectedCampaignId={selectedCampaignId}
                  templates={templates}
                  smtpConfig={smtpConfig}
                  onUpdateProspect={handleUpdateProspect}
                  onDeleteProspect={handleDeleteProspect}
                  onLogContactHistory={handleLogContactHistory}
                />
              </>
            )}

            {activeTab === 'templates' && (
              <MessageTemplates 
                templates={templates}
                onSaveTemplate={handleSaveTemplate}
                onResetTemplates={handleResetTemplates}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsPanel 
                smtpConfig={smtpConfig}
                onSaveConfig={handleSaveSMTPConfig}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-[#2A2A2E] bg-[#111114] py-8 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-2">
          <p className="text-sm text-[#A0A0A0]">
            <strong className="text-[#E0E0E0]">Prospectador de Ventas Venezuela</strong> &copy; {new Date().getFullYear()}
          </p>
          <p className="text-xs text-[#A0A0A0]/70 max-w-md mx-auto">
            Herramienta diseñada exclusivamente para potenciar el alcance comercial de Ángel Quintana. Integra IA Gemini Search Grounding con bases de datos Firestore para automatizar tu embudo de ventas de forma transparente y profesional.
          </p>
        </div>
      </footer>
    </div>
  );
}
