import React, { useState } from 'react';
import { SMTPConfig } from '../types';
import { Settings, Save, ShieldAlert, CheckCircle2, AlertCircle, Eye, EyeOff, Mail, Phone, User, Globe } from 'lucide-react';
import { motion } from 'motion/react';

interface SettingsPanelProps {
  smtpConfig: SMTPConfig | null;
  onSaveConfig: (config: SMTPConfig) => void;
}

export default function SettingsPanel({ smtpConfig, onSaveConfig }: SettingsPanelProps) {
  const [host, setHost] = useState(smtpConfig?.host || 'smtp.gmail.com');
  const [port, setPort] = useState(smtpConfig?.port || '465');
  const [secure, setSecure] = useState(smtpConfig?.secure ?? true);
  const [user, setUser] = useState(smtpConfig?.user || '');
  const [pass, setPass] = useState(smtpConfig?.pass || '');
  const [senderName, setSenderName] = useState(smtpConfig?.senderName || 'Ángel Quintana');
  
  const [showPassword, setShowPassword] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [testing, setTesting] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig({
      host,
      port,
      secure,
      user,
      pass,
      senderName,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const testConnection = async () => {
    if (!host || !port || !user || !pass) {
      setTestResult({
        success: false,
        message: 'Por favor, completa todos los campos del servidor SMTP antes de probar la conexión.'
      });
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          smtpConfig: { host, port, secure, user, pass, senderName },
          emailData: {
            to: user, // Send a test email to the user themselves
            subject: 'Prueba de Conexión SMTP - Prospectador Venezuela',
            text: '¡Hola! Este es un correo de prueba para verificar que tu configuración SMTP en la aplicación de Prospección de Venezuela funciona correctamente. Atentamente, Ángel Quintana.',
          }
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Error al conectar con el servidor SMTP.');
      }

      setTestResult({
        success: true,
        message: '¡Conexión SMTP probada con éxito! Se ha enviado un correo de prueba a tu propia bandeja de entrada (' + user + ').'
      });
    } catch (err: any) {
      setTestResult({
        success: false,
        message: `Fallo en la prueba de conexión: ${err.message || err}`
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="settings-panel">
      {/* Sales Consultant Profile Profile card */}
      <div className="bg-[#111114] rounded-xl border border-[#2A2A2E] shadow-sm p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <User className="w-5 h-5 text-[#00FFC2]" />
            <h2 className="text-lg font-semibold text-[#E0E0E0] tracking-tight">Ficha del Remitente</h2>
          </div>
          <p className="text-sm text-[#A0A0A0] mb-6">
            Configuración del remitente profesional. Ángel Quintana se presentará automáticamente usando estos datos en todas las campañas y mensajes.
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#A0A0A0] uppercase tracking-wider mb-2">Nombre Consultor</label>
              <div className="flex items-center gap-3 p-3 bg-[#1A1A1F] border border-[#2A2A2E] rounded-lg">
                <User className="w-4 h-4 text-[#A0A0A0]/60" />
                <span className="font-semibold text-[#E0E0E0] text-sm">Ángel Quintana</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#A0A0A0] uppercase tracking-wider mb-2">Rol Comercial</label>
              <div className="flex items-center gap-3 p-3 bg-[#1A1A1F] border border-[#2A2A2E] rounded-lg">
                <Globe className="w-4 h-4 text-[#A0A0A0]/60" />
                <span className="text-[#A0A0A0] text-xs font-medium">Desarrollador Web y Consultor Digital</span>
              </div>
            </div>

            <div className="p-4 bg-[#1A1A1F] border border-[#2A2A2E] rounded-lg text-xs text-[#A0A0A0] space-y-2">
              <h3 className="font-bold text-[#E0E0E0]">¿Cómo funciona?</h3>
              <p className="leading-relaxed">
                El sistema inyectará tu firma en las plantillas. Puedes ajustar el correo SMTP de la derecha para que los envíos salgan de tu correo personal o institucional de manera 100% real.
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-[#2A2A2E] pt-6 mt-6">
          <span className="text-[10px] bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 px-2 py-1 rounded font-bold uppercase tracking-wider">
            Venezuela Sales Target
          </span>
        </div>
      </div>

      {/* SMTP Configuration column */}
      <div className="lg:col-span-2 bg-[#111114] rounded-xl border border-[#2A2A2E] shadow-sm p-6">
        <div className="flex items-center gap-2 mb-6">
          <Settings className="w-5 h-5 text-[#00FFC2]" />
          <h2 className="text-lg font-semibold text-[#E0E0E0] tracking-tight">Configuración del Servidor SMTP (Correo)</h2>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">Nombre del Remitente</label>
              <input
                type="text"
                required
                placeholder="Ej. Ángel Quintana"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#2A2A2E] text-[#E0E0E0] bg-[#1A1A1F] text-sm focus:outline-none focus:ring-1 focus:ring-[#00FFC2]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5 font-mono">SMTP Host / Servidor</label>
              <input
                type="text"
                required
                placeholder="Ej. smtp.gmail.com o mail.sudominio.com"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#2A2A2E] text-[#E0E0E0] bg-[#1A1A1F] text-sm focus:outline-none focus:ring-1 focus:ring-[#00FFC2]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">Puerto SMTP</label>
              <input
                type="text"
                required
                placeholder="Ej. 465 o 587"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#2A2A2E] text-[#E0E0E0] bg-[#1A1A1F] text-sm focus:outline-none focus:ring-1 focus:ring-[#00FFC2]"
              />
            </div>

            <div className="flex items-center pt-6">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={secure}
                  onChange={(e) => setSecure(e.target.checked)}
                  className="rounded border-[#2A2A2E] text-[#00FFC2] focus:ring-[#00FFC2] bg-[#1A1A1F]"
                />
                <span className="text-xs font-medium text-[#E0E0E0]">Usar SSL/TLS Seguro (Recomendado para puerto 465)</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">Usuario / Correo Electrónico</label>
              <input
                type="email"
                required
                placeholder="Ej. angel@sudominio.com o su_correo@gmail.com"
                value={user}
                onChange={(e) => setUser(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#2A2A2E] text-[#E0E0E0] bg-[#1A1A1F] text-sm focus:outline-none focus:ring-1 focus:ring-[#00FFC2]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">Contraseña o App Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Contraseña de correo..."
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  className="w-full pl-3.5 pr-10 py-2 rounded-lg border border-[#2A2A2E] text-[#E0E0E0] bg-[#1A1A1F] text-sm focus:outline-none focus:ring-1 focus:ring-[#00FFC2] font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A0A0A0] hover:text-[#E0E0E0] p-0.5 rounded"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Shield note */}
          <div className="p-4 bg-yellow-500/5 border border-yellow-500/15 rounded-lg flex items-start gap-2.5 text-xs text-[#A0A0A0]">
            <ShieldAlert className="w-4.5 h-4.5 text-yellow-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#E0E0E0]">Nota de Seguridad:</span> Las credenciales SMTP se procesan localmente en tu navegador y se envían de forma encriptada a la API de tu servidor Express. Si usas Gmail, recuerda activar un <a href="https://support.google.com/accounts/answer/185833" target="_blank" rel="noopener noreferrer" className="text-yellow-400 hover:underline font-semibold">App Password</a> de 16 dígitos para mayor seguridad.
            </div>
          </div>

          {testResult && (
            <div className={`p-4 border rounded-lg text-sm flex items-start gap-3 ${
              testResult.success 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                : 'bg-red-500/10 border-red-500/20 text-red-400'
            }`}>
              {testResult.success ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
              )}
              <div className="text-xs">{testResult.message}</div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#2A2A2E]">
            <button
              type="button"
              disabled={testing || !user || !pass}
              onClick={testConnection}
              className="px-4 py-2 text-xs font-semibold text-[#E0E0E0] border border-[#2A2A2E] rounded-lg bg-[#1A1A1F] hover:bg-[#2A2A2E] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {testing ? 'Probando...' : 'Probar SMTP'}
            </button>

            <button
              type="submit"
              className="flex items-center gap-1.5 bg-[#00FFC2] hover:bg-[#00D49E] text-[#0A0A0B] text-xs font-bold px-4 py-2 rounded-lg focus:outline-none transition-all shadow-xs cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saveSuccess ? 'Guardado ✓' : 'Guardar Credenciales'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
