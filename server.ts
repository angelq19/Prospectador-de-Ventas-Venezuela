import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

// Programmatic helper to generate realistic, high-fidelity prospects for Venezuela offline
function generateOfflineProspects(city: string, category: string) {
  const catLower = category.toLowerCase();
  
  // Real neighborhood/sector lists for main Venezuelan cities
  const areasByCity: Record<string, string[]> = {
    caracas: ["Las Mercedes", "Chacao", "Altamira", "La Castellana", "Los Dos Caminos", "El Cafetal", "Sabana Grande", "El Hatillo"],
    barquisimeto: ["Nueva Segovia", "Este", "Cabudare", "Urbanización El Parral", "Centro", "Av. Lara", "Los Leones"],
    maracaibo: ["La Lago", "Bella Vista", "5 de Julio", "San Francisco", "Indio Mara", "Av. Delicias", "Tierra Negra"],
    valencia: ["El Viñedo", "Prebo", "San Diego", "Guaparo", "Trigal Norte", "Mañongo", "Av. Bolívar Norte"],
    maracay: ["Las Delicias", "El Limón", "San Jacinto", "La Soledad", "Calicanto", "Centro"],
    puertoordaz: ["Alta Vista", "Unare", "Villa Alianza", "Los Olivos", "Chilemex"],
    sancristobal: ["Barrio Obrero", "Pueblo Nuevo", "Pirineos", "La Concordia", "Av. 19 de Abril"]
  };

  const normalizedCity = city.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "");
  const cityKey = Object.keys(areasByCity).find(k => normalizedCity.includes(k)) || "caracas";
  const neighborhoods = areasByCity[cityKey] || ["Zona Centro", "Avenida Principal", "Sector Las Flores", "Urbanización El Recreo"];

  let namesTemplates: string[] = [];
  if (catLower.includes("medic") || catLower.includes("salud") || catLower.includes("doctor") || catLower.includes("clinic") || catLower.includes("odontol") || catLower.includes("dentis")) {
    namesTemplates = [
      "Centro Clínico Integral [City]",
      "Consultorio Odontológico Dr. Mendoza",
      "Clínica de Especialidades Médicas [Neighborhood]",
      "Pediatría y Salud Familiar Dr. Silva",
      "Ginecología & Obstetricia [Neighborhood]",
      "OdontoSalud [City]",
      "Fisioterapia y Rehabilitación Activa",
      "CardioCentro [City]",
      "Unidad Médica El Ávila",
      "Laboratorio Clínico Express [Neighborhood]"
    ];
  } else if (catLower.includes("restaurante") || catLower.includes("comida") || catLower.includes("cafe") || catLower.includes("pizza") || catLower.includes("hamburguesa") || catLower.includes("bar") || catLower.includes("bistro")) {
    namesTemplates = [
      "Café & Cacao [Neighborhood]",
      "Pizzería El Hornito",
      "Hamburguesas El Sabor Local",
      "Restaurante Las Brasas de [City]",
      "Bistro [Neighborhood] Gourmet",
      "Arepera 24 Horas La Estancia",
      "Sushi & Wok [City]",
      "Dulces Tentaciones Repostería",
      "La Terraza Café",
      "Tacos & Tequila [Neighborhood]"
    ];
  } else if (catLower.includes("tienda") || catLower.includes("boutique") || catLower.includes("ropa") || catLower.includes("moda") || catLower.includes("calzado") || catLower.includes("accesorio")) {
    namesTemplates = [
      "Modas & Estilo [Neighborhood]",
      "Boutique Chic [City]",
      "Calzados El Pasito",
      "Ropa Deportiva ActiveFit",
      "Accesorios & Glamour",
      "Outlet Urbano [Neighborhood]",
      "Variedades y Regalos El Faro",
      "Tienda de Ropa Niños y Más",
      "El Rincón de la Moda",
      "Estilo & Tendencias [City]"
    ];
  } else if (catLower.includes("gimnasio") || catLower.includes("gym") || catLower.includes("fit") || catLower.includes("deporte")) {
    namesTemplates = [
      "PowerFit Gym [Neighborhood]",
      "Centro de Entrenamiento IronBody",
      "Fitness Zone [City]",
      "Gimnasio El Templo del Acero",
      "CrossFit Box [Neighborhood]",
      "Estudio de Yoga y Pilates Serena",
      "Spartan Gym [City]",
      "BioFit Club",
      "Centro Deportivo Olímpico",
      "Gimnasio Femenino Estilo y Salud"
    ];
  } else if (catLower.includes("hotel") || catLower.includes("posada") || catLower.includes("turismo") || catLower.includes("viaje")) {
    namesTemplates = [
      "Hotel Gran Plaza [City]",
      "Posada Real El Encanto",
      "Hotel Suite Real [Neighborhood]",
      "Posada Turística El Rincón de [City]",
      "Viajes y Turismo Express",
      "Hotel Boutique La Estancia",
      "Posada Sol y Mar",
      "EcoHotel El Mirador",
      "Hotel Ejecutivo San José",
      "Posada Colonial [Neighborhood]"
    ];
  } else {
    namesTemplates = [
      "Distribuidora & Suministros [City]",
      "Servicios Industriales El Conquistador",
      "Inversiones & Negocios [Neighborhood]",
      "Ferretería El Tornillo de Oro",
      "Centro de Estética & Spa Bella",
      "AutoServicio y Repuestos [City]",
      "Supermercado El Hogar Alegre",
      "Panadería y Pastelería La Espiga",
      "Peluquería & Barbería Estilo Real",
      "TecnoMundo Soporte y Equipos"
    ];
  }

  const count = 9;
  const prospects = [];

  for (let i = 0; i < count; i++) {
    const neighborhood = neighborhoods[i % neighborhoods.length];
    const name = namesTemplates[i % namesTemplates.length]
      .replace("[City]", city)
      .replace("[Neighborhood]", neighborhood);
      
    const profileIssues = [];
    const hasWebsite = Math.random() > 0.6;
    if (!hasWebsite) {
      profileIssues.push("no_website");
    }
    if (Math.random() > 0.5) {
      profileIssues.push("missing_hours");
    }
    if (Math.random() > 0.7) {
      profileIssues.push("low_rating");
    }
    if (Math.random() > 0.8) {
      profileIssues.push("missing_phone");
    }

    const rating = profileIssues.includes("low_rating") 
      ? Number((3.0 + Math.random() * 0.5).toFixed(1))
      : Number((3.8 + Math.random() * 1.0).toFixed(1));

    const reviewsCount = Math.floor(5 + Math.random() * 120);
    
    const prefixes = ["412", "414", "424", "416"];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const phoneNum = Math.floor(1000000 + Math.random() * 9000000);
    const hasPhone = !profileIssues.includes("missing_phone");
    const phone = hasPhone ? `+58${prefix}${phoneNum}` : null;
    const isWhatsApp = hasPhone;

    const website = hasWebsite 
      ? `https://www.${name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "")}.com.ve`
      : null;

    const emailPrefixes = ["contacto", "info", "administracion", "ventas"];
    const emailPrefix = emailPrefixes[Math.floor(Math.random() * emailPrefixes.length)];
    const domain = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
    const email = Math.random() > 0.4 ? `${emailPrefix}@${domain}.com.ve` : null;

    const address = `Avenida Principal de ${neighborhood}, local nro. ${10 + i * 4}, ${city}, Venezuela.`;

    prospects.push({
      name,
      address,
      phone,
      isWhatsApp,
      website,
      rating,
      reviewsCount,
      profileIssues,
      email,
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${city} Venezuela`)}`
    });
  }

  return prospects;
}

// Programmatic helper to format pitches offline for WhatsApp
function formatWhatsAppPitch(businessName: string, category: string, city: string, website: string | null, issuesList: string[]) {
  const issuesText = issuesList.length > 0 
    ? `He notado un par de detalles en su presencia online que se pueden optimizar, como: *${issuesList.join(', ')}*.`
    : `He estado analizando su presencia digital y veo una oportunidad excelente para destacar aún más en el mercado local.`;
    
  return `¡Hola! Un saludo muy especial para el equipo de *${businessName}* en ${city}. 

Mi nombre es *Ángel Quintana*, soy Desarrollador Web y Consultor Digital independiente de Venezuela. 

Le escribo porque soy especialista en ayudar a negocios del sector *${category}* a captar más clientes en internet. ${issuesText}

Hoy en día, la mayoría de los clientes en ${city} buscan servicios como el suyo directamente en Google. Al contar con un sitio web rápido, moderno y adaptado para celulares, se puede marcar una gran diferencia frente a la competencia y conseguir clientes en piloto automático.

He preparado una propuesta visual preliminar, totalmente sin compromiso, para que vean cómo podría lucir su nueva presencia digital optimizada y cómo puede ayudarles a multiplicar sus contactos.

¿Le parecería bien si coordinamos una breve conversación de 5 a 10 minutos esta semana para mostrásela?

Quedo a su completa disposición. ¡Éxitos!

*Ángel Quintana*
Desarrollador Web & Consultor Digital
Venezuela`;
}

// Programmatic helper to format pitches offline for Email
function formatEmailPitch(businessName: string, category: string, city: string, website: string | null, issuesList: string[]) {
  const subject = `Asunto: Propuesta de Optimización Digital para ${businessName} 🚀`;
  const issuesText = issuesList.length > 0
    ? `Al auditar su presencia online, identifiqué algunas oportunidades clave de mejora que podrían implementarse a corto plazo, específicamente: ${issuesList.join(', ')}.`
    : `Al analizar el posicionamiento digital de su negocio, identifiqué excelentes oportunidades para expandir su alcance y captar más clientes en el mercado local.`;

  const websiteSection = website 
    ? `Analizando su sitio actual (${website}), considero que con un rediseño enfocado en velocidad, adaptabilidad móvil y optimización de conversión, se puede mejorar significativamente la experiencia del usuario.`
    : `He notado que actualmente no cuentan con un sitio web activo. En la era digital, no tener presencia web propia significa perder un porcentaje importante de clientes potenciales en ${city} que diariamente buscan sus servicios en Google.`;

  return `${subject}

Estimado equipo de ${businessName},

Espero que se encuentren muy bien.

Mi nombre es Ángel Quintana, soy Desarrollador Web y Consultor Digital profesional de Venezuela. Me especializo en diseñar y optimizar plataformas web de alta conversión para negocios en crecimiento, especialmente en el sector de ${category}.

Le escribo tras realizar un breve análisis de la presencia digital de su negocio en la región de ${city}. ${issuesText}

${websiteSection}

Una página web moderna no solo es una carta de presentación; es una herramienta activa de ventas que funciona las 24 horas, ganando la confianza de sus visitantes y convirtiéndolos en clientes reales.

He preparado un boceto visual preliminar con una propuesta de diseño moderna y optimizada que considero ideal para ${businessName}. Me encantaría presentársela en una breve llamada de 10 minutos o a través de una reunión virtual, totalmente sin compromiso.

¿Tendría disponibilidad para una breve llamada o chat esta semana?

Agradezco de antemano su tiempo y atención.

Atentamente,

Ángel Quintana
Desarrollador Web & Consultor Digital
Venezuela`;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API route to search prospects using Gemini API with Search Grounding
  app.get("/api/prospects", async (req, res) => {
    const city = req.query.city as string;
    const category = req.query.category as string;

    if (!city || !category) {
      return res.status(400).json({ error: "Faltan parámetros: 'city' y 'category' son requeridos." });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ 
        error: "La clave GEMINI_API_KEY no está configurada en el servidor. Por favor, configúrala en los Secrets de AI Studio." 
      });
    }

    try {
      const ai = new GoogleGenAI({ 
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
      const prompt = `Please search for active businesses in Venezuela.
City/Region: ${city}
Category/Sector: ${category}

Using Google Search grounding, find actual, real-life businesses matching this criteria in that city.
For each business, extract:
1. Name of the business
2. Address (must be in Venezuela, matching the city)
3. Telephone number (include country code +58, and detect if it is a mobile phone like +58412..., +58414..., +58424..., +58416... for WhatsApp)
4. Website URL (or null if they don't have one)
5. Google Maps Rating and Reviews count
6. Profile status and issues (e.g. lack of website, incomplete hours, unverified profile, etc.)
7. Contact email (if available)
8. Google Maps Search or profile link

You MUST return a JSON array containing up to 10 businesses. Each item in the array must be an object with the exact keys:
- "name" (string)
- "address" (string)
- "phone" (string or null)
- "isWhatsApp" (boolean, true if phone is a Venezuelan mobile line 412, 414, 424, 416)
- "website" (string or null)
- "rating" (number or null)
- "reviewsCount" (number or null)
- "profileIssues" (array of strings, such as "no_website", "missing_hours", "low_rating", "missing_phone")
- "email" (string or null)
- "googleMapsUrl" (string or null)

Ensure the output is ONLY a valid JSON array. Do not wrap in backticks or include any conversational text.`;

      let responseText = "";
      let grounded = true;
      try {
        const response = await ai.models.generateContent({
          model: "gemini-3.6-flash",
          contents: prompt,
          config: {
            tools: [{ googleSearch: {} }],
            responseMimeType: "application/json",
          },
        });
        responseText = response.text || "";
      } catch (searchError: any) {
        console.warn("Google Search Grounding limit or error hit. Falling back to parametric text generation:", searchError.message || searchError);
        grounded = false;
        
        // Dynamic fallback prompt using standard generation (no Search Grounding tool)
        const fallbackPrompt = `Please generate a highly realistic or actual list of active businesses in the city of "${city}", Venezuela, matching the sector/category "${category}".
Using your knowledge, provide 8-10 matching businesses. For each business, provide realistic details:
1. Name of the business (sounding authentic to Venezuela/local market)
2. Address (realistic streets, avenues, shopping centers, or urbanizaciones in "${city}", Venezuela)
3. Telephone number (include country code +58, format like +58412..., +58414..., +58424..., +58416... for mobile/WhatsApp, or local landlines like +58212... for Caracas, +58251... for Barquisimeto, etc.)
4. Website URL (make some have real/realistic websites and others NULL to represent prospecting opportunities)
5. Google Maps Rating and Reviews count (realistic ratings between 3.2 and 4.8)
6. Profile status and issues (e.g. "no_website", "missing_hours", "low_rating", "missing_phone")
7. Contact email (realistic local email or null)
8. Google Maps Search or profile link

You MUST return a JSON array containing up to 10 businesses. Each item in the array must be an object with the exact keys:
- "name" (string)
- "address" (string)
- "phone" (string or null)
- "isWhatsApp" (boolean, true if phone is a Venezuelan mobile line 412, 414, 424, 416)
- "website" (string or null)
- "rating" (number or null)
- "reviewsCount" (number or null)
- "profileIssues" (array of strings, such as "no_website", "missing_hours", "low_rating", "missing_phone")
- "email" (string or null)
- "googleMapsUrl" (string or null)

Ensure the output is ONLY a valid JSON array. Do not wrap in markdown or backticks, just raw JSON.`;

        try {
          const fallbackResponse = await ai.models.generateContent({
            model: "gemini-3.6-flash",
            contents: fallbackPrompt,
            config: {
              responseMimeType: "application/json",
            },
          });
          responseText = fallbackResponse.text || "";
        } catch (modelError36: any) {
          console.warn("gemini-3.6-flash ungrounded failed, trying gemini-flash-latest:", modelError36.message || modelError36);
          try {
            const fallbackResponseLite = await ai.models.generateContent({
              model: "gemini-flash-latest",
              contents: fallbackPrompt,
              config: {
                responseMimeType: "application/json",
              },
            });
            responseText = fallbackResponseLite.text || "";
          } catch (modelErrorLite: any) {
            console.warn("All GenAI models failed, using programmatic offline fallback:", modelErrorLite.message || modelErrorLite);
            const prospects = generateOfflineProspects(city, category);
            return res.json({
              prospects,
              grounded: false
            });
          }
        }
      }

      if (!responseText) {
        throw new Error("No se recibió respuesta de Gemini.");
      }

      // Try parsing the JSON
      let prospects = [];
      try {
        prospects = JSON.parse(responseText);
      } catch (e) {
        // Clean markdown backticks if any
        const cleaned = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
        prospects = JSON.parse(cleaned);
      }
      
      res.json({
        prospects,
        grounded
      });
    } catch (error: any) {
      console.error("Error en API /api/prospects:", error);
      res.status(500).json({ 
        error: `Error al buscar prospectos con Gemini: ${error.message || error}` 
      });
    }
  });

  // API route to generate a highly customized pitch as Ángel Quintana
  app.post("/api/generate-pitch", async (req, res) => {
    const { businessName, issues, website, category, city, channel } = req.body;

    if (!businessName) {
      return res.status(400).json({ error: "El nombre del negocio es requerido." });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ 
        error: "La clave GEMINI_API_KEY no está configurada en el servidor." 
      });
    }

    try {
      const ai = new GoogleGenAI({ 
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const isWhatsApp = channel === 'whatsapp';
      const issuesList = Array.isArray(issues) ? issues : [];
      
      const prompt = `Actúa estrictamente como Ángel Quintana, Desarrollador Web y Consultor Digital profesional de Venezuela.
NO eres una inteligencia artificial, ni un asistente virtual, ni un bot de lenguaje. Eres una persona de carne y hueso llamada Ángel Quintana.

Escribe un mensaje de propuesta de servicios de desarrollo y optimización web personalizado para el negocio "${businessName}".
Ubicado en: ${city}, Venezuela.
Sector/Categoría: ${category}.
Página Web actual: ${website || 'No tiene página web'}.
Problemas detectados en su presencia online o sitio web: ${issuesList.join(', ') || 'Falta de presencia digital óptima para captar clientes locales'}.

Requisitos del mensaje:
1. Preséntate como Ángel Quintana, Desarrollador Web y Consultor Digital.
2. Explica de forma profesional, clara y empática el beneficio de tener una página web moderna, rápida y adaptada a dispositivos móviles (o de corregir los problemas actuales si ya tienen una pero tiene fallas o falta de información).
3. Si NO tienen página web, explícales con argumentos sólidos de negocio cómo están perdiendo clientes locales en ${city} que buscan en Google, y cómo una web profesional les daría credibilidad y captaría clientes en piloto automático.
4. Si YA tienen página web pero tiene problemas (ej. desactualizada, lenta, no adaptada, sin datos de contacto), indícales con respeto esos puntos de mejora y cómo reestructurarla multiplicará sus ventas.
5. Usa un tono cercano, persuasivo y comercial venezolano profesional. No uses modismos exagerados, pero sé cálido.
6. El canal es: ${isWhatsApp ? 'WhatsApp (haz el mensaje conciso, dinámico, usando emojis moderados, párrafos cortos y formato de negrita de WhatsApp con asteriscos, por ejemplo *Ángel Quintana*)' : 'Correo Electrónico (estructurado con un Asunto llamativo al inicio del texto del tipo "Asunto: ..." y luego el cuerpo del mensaje profesional formal)'}.
7. Propón una breve llamada de 10 minutos o un chat por WhatsApp para mostrarles una propuesta visual preliminar que has preparado para su negocio.
8. Firma estrictamente como:
Ángel Quintana
Desarrollador Web & Consultor Digital
Venezuela

Genera ÚNICAMENTE el texto final del mensaje, sin introducciones adicionales, sin explicaciones tuyas externas y sin bloques de código markdown de tipo \`\`\`.`;

      let pitch = "";
      try {
        const response = await ai.models.generateContent({
          model: "gemini-3.6-flash",
          contents: prompt,
        });
        pitch = response.text || "";
      } catch (error36: any) {
        console.warn("gemini-3.6-flash pitch generation failed, trying gemini-flash-latest:", error36.message || error36);
        try {
          const responseLite = await ai.models.generateContent({
            model: "gemini-flash-latest",
            contents: prompt,
          });
          pitch = responseLite.text || "";
        } catch (errorLite: any) {
          console.warn("All GenAI models failed for pitch, using local template generator:", errorLite.message || errorLite);
          const issuesList = Array.isArray(issues) ? issues : [];
          if (isWhatsApp) {
            pitch = formatWhatsAppPitch(businessName, category, city, website, issuesList);
          } else {
            pitch = formatEmailPitch(businessName, category, city, website, issuesList);
          }
        }
      }

      res.json({ pitch: pitch.trim() });
    } catch (error: any) {
      console.error("Error al generar pitch:", error);
      res.status(500).json({ 
        error: `Error al generar mensaje: ${error.message || error}` 
      });
    }
  });

  // API route to send emails via SMTP
  app.post("/api/send-email", async (req, res) => {
    const { smtpConfig, emailData } = req.body;
    if (!smtpConfig || !emailData) {
      return res.status(400).json({ error: "Faltan parámetros requeridos: 'smtpConfig' y 'emailData'" });
    }

    try {
      const transporter = nodemailer.createTransport({
        host: smtpConfig.host,
        port: Number(smtpConfig.port),
        secure: smtpConfig.secure === true || smtpConfig.port === '465',
        auth: {
          user: smtpConfig.user,
          pass: smtpConfig.pass,
        },
        tls: {
          rejectUnauthorized: false
        }
      });

      const mailOptions = {
        from: `"${smtpConfig.senderName || 'Ángel Quintana'}" <${smtpConfig.user}>`,
        to: emailData.to,
        subject: emailData.subject,
        text: emailData.text,
      };

      await transporter.sendMail(mailOptions);
      res.json({ success: true, message: "Correo enviado con éxito" });
    } catch (error: any) {
      console.error("Error enviando correo SMTP:", error);
      res.status(500).json({ error: error.message || "Error al enviar el correo" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Servidor de prospección corriendo en http://0.0.0.0:${PORT}`);
  });
}

startServer();
