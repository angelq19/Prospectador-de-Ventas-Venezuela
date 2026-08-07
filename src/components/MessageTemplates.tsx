import React, { useState } from 'react';
import { MessageTemplate } from '../types';
import { FileText, Save, RotateCcw, Plus, Trash2, MessageSquare, Mail, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface MessageTemplatesProps {
  templates: MessageTemplate[];
  onSaveTemplate: (template: MessageTemplate) => void;
  onResetTemplates: () => void;
}

export default function MessageTemplates({
  templates,
  onSaveTemplate,
  onResetTemplates,
}: MessageTemplatesProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(templates[0]?.id || '');
  const [editedBody, setEditedBody] = useState<string>('');
  const [editedSubject, setEditedSubject] = useState<string>('');
  const [editedName, setEditedName] = useState<string>('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  React.useEffect(() => {
    const active = templates.find(t => t.id === selectedTemplateId);
    if (active) {
      setEditedBody(active.body);
      setEditedSubject(active.subject || '');
      setEditedName(active.name);
    }
  }, [selectedTemplateId, templates]);

  const handleSave = () => {
    const active = templates.find(t => t.id === selectedTemplateId);
    if (!active) return;

    onSaveTemplate({
      ...active,
      name: editedName,
      body: editedBody,
      subject: active.channel === 'email' ? editedSubject : undefined,
    });

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const activeTemplate = templates.find(t => t.id === selectedTemplateId);

  return (
    <div className="bg-[#111114] rounded-xl border border-[#2A2A2E] shadow-sm p-6" id="templates-section">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-semibold text-[#E0E0E0] tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#00FFC2]" />
            Plantillas de Mensajes y Pitch de Ventas
          </h2>
          <p className="text-sm text-[#A0A0A0] mt-0.5">
            Personaliza el mensaje con el que te presentarás ante los dueños de negocios en Venezuela.
          </p>
        </div>

        <button
          onClick={() => {
            if (confirm('¿Deseas restaurar las plantillas por defecto? Esto borrará tus cambios actuales.')) {
              onResetTemplates();
              setSaveSuccess(true);
              setTimeout(() => setSaveSuccess(false), 2000);
            }
          }}
          className="flex items-center gap-1 bg-[#1A1A1F] border border-[#2A2A2E] hover:bg-[#2A2A2E] text-[#E0E0E0] text-xs font-semibold px-3 py-1.5 rounded-lg transition-all"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#A0A0A0]" />
          Restaurar Predeterminadas
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left column: template tabs */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase text-[#A0A0A0] tracking-wider mb-2">Canal de Contacto</span>
          {templates.map((template) => {
            const isActive = template.id === selectedTemplateId;
            return (
              <button
                key={template.id}
                onClick={() => setSelectedTemplateId(template.id)}
                className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all ${
                  isActive
                    ? 'border-[#00FFC2] bg-[#00FFC2]/5 text-[#E0E0E0] font-semibold'
                    : 'border-[#2A2A2E] hover:border-[#00FFC2]/30 text-[#A0A0A0] hover:bg-[#1A1A1F]/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  {template.channel === 'whatsapp' ? (
                    <MessageSquare className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-[#A0A0A0]/60'}`} />
                  ) : (
                    <Mail className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-[#A0A0A0]/60'}`} />
                  )}
                  <span className="text-sm truncate max-w-[150px]">{template.name}</span>
                </div>
                <span className="text-[10px] bg-[#1A1A1F] text-[#A0A0A0] border border-[#2A2A2E] px-2 py-0.5 rounded uppercase font-bold tracking-wider">
                  {template.channel}
                </span>
              </button>
            );
          })}

          <div className="p-4 bg-yellow-500/5 border border-yellow-500/20 rounded-xl mt-6">
            <h4 className="text-xs font-bold text-yellow-400 flex items-center gap-1 mb-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Variables Disponibles
            </h4>
            <p className="text-[11px] text-[#A0A0A0] leading-relaxed">
              Puedes colocar las siguientes etiquetas en el texto. Serán reemplazadas automáticamente por los datos reales de cada prospecto al momento de contactarlos:
            </p>
            <div className="grid grid-cols-1 gap-1.5 mt-2 font-mono text-[10px] text-[#E0E0E0]">
              <div><strong className="bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 px-1 rounded font-bold">[Nombre del Negocio]</strong> - Razón Social</div>
              <div><strong className="bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 px-1 rounded font-bold">[Categoría]</strong> - Sector del negocio</div>
              <div><strong className="bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 px-1 rounded font-bold">[Ciudad]</strong> - Ciudad en Venezuela</div>
              <div><strong className="bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 px-1 rounded font-bold">[Tu Número de Teléfono]</strong> - Tu WhatsApp/SMTP</div>
            </div>
          </div>
        </div>

        {/* Right column: editing editor */}
        <div className="md:col-span-2 space-y-4">
          {activeTemplate ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">Nombre de la Plantilla</label>
                <input
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] text-sm font-medium focus:outline-none focus:ring-1 focus:ring-[#00FFC2]"
                />
              </div>

              {activeTemplate.channel === 'email' && (
                <div>
                  <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">Asunto del Correo</label>
                  <input
                    type="text"
                    value={editedSubject}
                    onChange={(e) => setEditedSubject(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] text-sm font-medium focus:outline-none focus:ring-1 focus:ring-[#00FFC2]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">Contenido del Mensaje</label>
                <textarea
                  value={editedBody}
                  onChange={(e) => setEditedBody(e.target.value)}
                  rows={12}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#2A2A2E] bg-[#1A1A1F] text-[#E0E0E0] text-sm font-mono leading-relaxed focus:outline-none focus:ring-1 focus:ring-[#00FFC2]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                {saveSuccess && (
                  <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                    ✓ Cambios guardados con éxito
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex items-center gap-1.5 bg-[#00FFC2] hover:bg-[#00D49E] text-[#0A0A0B] text-sm font-semibold px-4 py-2 rounded-lg focus:outline-none transition-all shadow-xs"
                >
                  <Save className="w-4 h-4" />
                  Guardar Plantilla
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-[#A0A0A0]/60">
              Selecciona una plantilla de la izquierda para comenzar a editarla.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
