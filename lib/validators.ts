import {
  DOCUMENT_ALLOWED_MIME_TYPES,
  isAllowedDocumentType,
} from '@/lib/upload-constraints';

// Regex patterns and validator functions for DFM Mail Management forms

export const REGEX_PATTERNS = {
  // Email validation regex (standard RFC 5322 compatible)
  email: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,

  // Mali & International Phone numbers (e.g. +223 70 00 00 00, 70000000, 0022370000000)
  phone: /^(?:\+223|00223)?\s?[5-9]\d{7}$/,

  // DFM Internal Reference Format: CE = entrant, CS = sortant.
  internalRef: /^\d{4}\/(?:CE|CS)\/N°\d{4}\/[A-Z0-9-]+$/,

  // Non-empty trimmed string
  nonEmpty: /\S+/,
};

export interface ValidationResult {
  isValid: boolean;
  message?: string;
}

export function validateEmail(email: string): ValidationResult {
  if (!email || !email.trim()) {
    return { isValid: false, message: "L'adresse email est requise." };
  }
  if (!REGEX_PATTERNS.email.test(email.trim())) {
    return { isValid: false, message: "Veuillez entrer une adresse email valide (ex: contact@domaine.ml)." };
  }
  return { isValid: true };
}

export function validatePhone(phone?: string): ValidationResult {
  if (!phone || !phone.trim()) {
    return { isValid: true }; // Optional field unless specified
  }
  if (!REGEX_PATTERNS.phone.test(phone.trim())) {
    return { isValid: false, message: "Format de téléphone invalide (ex: 76001122 ou +223 76001122)." };
  }
  return { isValid: true };
}

export function validateCourierRef(ref: string): ValidationResult {
  if (!ref || !ref.trim()) {
    return { isValid: false, message: "La référence de courrier est requise." };
  }
  if (!REGEX_PATTERNS.internalRef.test(ref.trim())) {
    return { isValid: false, message: "Format attendu: AAAA/CE|CS/N°0000/ENTITE (ex: 2026/CE/N°0001/DFM-MTFPDS)." };
  }
  return { isValid: true };
}

/**
 * Validation upload document : type MIME / extension uniquement (pas de plafond de taille).
 * @deprecated maxMb ignoré — conservé pour compatibilité d’appel.
 */
export function validateFileUpload(file: File, _maxMb?: number): ValidationResult {
  if (!file) {
    return { isValid: false, message: "Aucun fichier n'a été sélectionné." };
  }

  if (file.size <= 0) {
    return { isValid: false, message: 'Le fichier est vide.' };
  }

  if (!isAllowedDocumentType(file.type, file.name)) {
    return {
      isValid: false,
      message: `Formats autorisés : PDF, PNG, JPG, WEBP, TIFF, DOC, DOCX. (reçu: ${file.type || 'inconnu'})`,
    };
  }

  return { isValid: true };
}

export { DOCUMENT_ALLOWED_MIME_TYPES };
