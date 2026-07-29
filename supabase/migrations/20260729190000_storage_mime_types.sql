-- Buckets Storage : types MIME autorisés, aucune limite de taille applicative
-- (file_size_limit = null = pas de plafond côté bucket)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'incoming-documents',
    'incoming-documents',
    false,
    null,
    array[
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/tiff',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  ),
  (
    'outgoing-documents',
    'outgoing-documents',
    false,
    null,
    array[
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/tiff',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  ),
  (
    'signatures',
    'signatures',
    false,
    null,
    array[
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/svg+xml'
    ]
  ),
  (
    'proofs',
    'proofs',
    false,
    null,
    array[
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/tiff',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  )
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = null,
  allowed_mime_types = excluded.allowed_mime_types;
