import { redirect } from 'next/navigation';

export default function LegacyConfigurationPage() {
  redirect('/administration/configuration');
}
