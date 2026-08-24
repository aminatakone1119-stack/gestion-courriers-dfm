import ConfigurationWorkspace from '@/components/configuration/ConfigurationWorkspace';

export default function OrganisationPage() {
  return <ConfigurationWorkspace initialSection="ORGANIGRAMME" sections={['ORGANIGRAMME']} />;
}
