/** Types MIME autorisés — documents courriers (entrant / sortant / preuves). */
export const DOCUMENT_ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/tiff',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;

export const DOCUMENT_ALLOWED_EXTENSIONS = [
  '.pdf',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.tif',
  '.tiff',
  '.doc',
  '.docx',
] as const;

/** Types MIME autorisés — signatures profil. */
export const SIGNATURE_ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
] as const;

export const SIGNATURE_ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.svg'] as const;

export const DOCUMENT_ACCEPT_ATTR = DOCUMENT_ALLOWED_EXTENSIONS.join(',');
export const SIGNATURE_ACCEPT_ATTR = 'image/png,image/jpeg,image/webp,image/svg+xml';

export function extensionOf(fileName: string): string {
  const i = fileName.lastIndexOf('.');
  if (i < 0) return '';
  return fileName.slice(i).toLowerCase();
}

export function isAllowedDocumentType(mimeType: string, fileName: string): boolean {
  const mime = (mimeType || '').toLowerCase().trim();
  if (mime && (DOCUMENT_ALLOWED_MIME_TYPES as readonly string[]).includes(mime)) return true;
  // Windows / navigateurs : type parfois vide → fallback extension
  return (DOCUMENT_ALLOWED_EXTENSIONS as readonly string[]).includes(extensionOf(fileName));
}

export function isAllowedSignatureType(mimeType: string, fileName: string): boolean {
  const mime = (mimeType || '').toLowerCase().trim();
  if (mime && (SIGNATURE_ALLOWED_MIME_TYPES as readonly string[]).includes(mime)) return true;
  return (SIGNATURE_ALLOWED_EXTENSIONS as readonly string[]).includes(extensionOf(fileName));
}
