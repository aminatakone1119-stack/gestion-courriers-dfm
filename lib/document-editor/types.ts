export type DocumentTemplateContent = {
  ministry: string;
  secretariat: string;
  direction: string;
  republic: string;
  motto: string;
  place: string;
  signerTitle: string;
  salutation: string;
  closing: string;
  ampliations: string;
  bodyState: string | null;
  letterLabel: string;
  toLabel: string;
  subjectLabel: string;
  ampliationsLabel: string;
  numberOverride: string;
  courierTypeOverride: string;
  dateOverride: string;
  recipientOverride: string;
  subjectOverride: string;
  signatureDataUrl: string;
};

export type DocumentLayout = {
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  marginLeft: number;
  lineHeight: number;
  blockSpacing: number;
  bodyFontSize: number;
  headerFontSize: number;
  recipientWidth: number;
  signatureWidth: number;
  showInstitutionalHeader: boolean;
  showSubject: boolean;
  showSignature: boolean;
  showAmpliations: boolean;
};

export type DocumentTemplate = {
  id: string;
  code: string;
  name: string;
  documentType: string;
  version: number;
  content: DocumentTemplateContent;
  layout: DocumentLayout;
  isDefault: boolean;
  isActive: boolean;
  updatedAt: string;
};

export type DocumentCustomization = {
  id: string;
  courierId: string;
  templateId: string;
  templateVersion: number;
  contentOverrides: Partial<DocumentTemplateContent>;
  layoutOverrides: Partial<DocumentLayout>;
  updatedAt: string;
};

export type PrintableDocument = {
  template: DocumentTemplate;
  customization: DocumentCustomization | null;
  content: DocumentTemplateContent;
  layout: DocumentLayout;
};

export const DEFAULT_DOCUMENT_CONTENT: DocumentTemplateContent = {
  ministry: 'MINISTÈRE DU TRAVAIL, DE LA FONCTION PUBLIQUE ET DU DIALOGUE SOCIAL',
  secretariat: 'SECRÉTARIAT GÉNÉRAL',
  direction: 'DIRECTION DES FINANCES ET DU MATÉRIEL',
  republic: 'RÉPUBLIQUE DU MALI',
  motto: 'UN PEUPLE — UN BUT — UNE FOI',
  place: 'Bamako',
  signerTitle: 'La Directrice des Finances et du Matériel',
  salutation: 'Madame, Monsieur,',
  closing: 'Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.',
  ampliations: 'Secrétariat Général — Dossier — Archives — Intéressé(e)',
  bodyState: null,
  letterLabel: 'Lettre N°',
  toLabel: 'À',
  subjectLabel: 'Objet :',
  ampliationsLabel: 'AMPLIATIONS :',
  numberOverride: '',
  courierTypeOverride: '',
  dateOverride: '',
  recipientOverride: '',
  subjectOverride: '',
  signatureDataUrl: '',
};

export const DEFAULT_DOCUMENT_LAYOUT: DocumentLayout = {
  marginTop: 15, marginRight: 18, marginBottom: 15, marginLeft: 18,
  lineHeight: 1.7, blockSpacing: 7, bodyFontSize: 11, headerFontSize: 9.5,
  recipientWidth: 54, signatureWidth: 48,
  showInstitutionalHeader: true, showSubject: true, showSignature: true, showAmpliations: true,
};

export function clampDocumentLayout(input: Partial<DocumentLayout>): Partial<DocumentLayout> {
  const clamp = (value: unknown, min: number, max: number) => Math.min(max, Math.max(min, Number(value)));
  const output: Partial<DocumentLayout> = {};
  const ranges: Partial<Record<keyof DocumentLayout, [number, number]>> = {
    marginTop: [8, 30], marginRight: [10, 30], marginBottom: [8, 30], marginLeft: [10, 30],
    lineHeight: [1.2, 2.2], blockSpacing: [2, 18], bodyFontSize: [9, 14], headerFontSize: [8, 12],
    recipientWidth: [35, 70], signatureWidth: [35, 70],
  };
  for (const [key, range] of Object.entries(ranges)) {
    const value = input[key as keyof DocumentLayout];
    if (value !== undefined) Object.assign(output, { [key]: clamp(value, range![0], range![1]) });
  }
  for (const key of ['showInstitutionalHeader', 'showSubject', 'showSignature', 'showAmpliations'] as const) {
    if (typeof input[key] === 'boolean') output[key] = input[key];
  }
  return output;
}
