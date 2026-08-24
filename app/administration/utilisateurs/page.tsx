import UserManagementPage from '@/components/administration/UserManagementPage';

export default async function UtilisateursPage({ searchParams }: { searchParams: Promise<{ action?: string }> }) {
  const params = await searchParams;
  return <UserManagementPage openCreateOnLoad={params.action === 'nouveau'} />;
}
