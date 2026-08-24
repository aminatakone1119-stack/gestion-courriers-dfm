'use client';

import { useParams } from 'next/navigation';
import { DocumentEditor } from '@/components/document-editor/DocumentEditor';

export default function FicheImpressionPage() {
  const params = useParams<{ id: string }>();
  return <DocumentEditor courierId={params.id} />;
}
