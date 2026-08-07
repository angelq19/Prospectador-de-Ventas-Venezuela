export interface Campaign {
  id: string;
  name: string;
  city: string;
  category: string;
  createdAt: number;
}

export interface Prospect {
  id: string;
  campaignId: string;
  name: string;
  address: string;
  phone: string | null;
  isWhatsApp: boolean;
  website: string | null;
  rating: number | null;
  reviewsCount: number | null;
  email: string | null;
  status: 'nuevo' | 'contactado_wa' | 'contactado_email' | 'interesado' | 'descartado';
  notes: string;
  profileIssues: string[];
  lastContactedAt: number | null;
  googleMapsUrl: string | null;
}

export interface MessageTemplate {
  id: string;
  name: string;
  channel: 'whatsapp' | 'email';
  subject?: string;
  body: string;
}

export interface ContactHistory {
  id: string;
  prospectId: string;
  campaignId: string;
  channel: 'whatsapp' | 'email';
  sentAt: number;
  status: 'success' | 'failed';
  error?: string;
}

export interface SMTPConfig {
  host: string;
  port: string;
  secure: boolean;
  user: string;
  pass: string;
  senderName: string;
}
