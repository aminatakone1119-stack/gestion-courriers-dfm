import ConfigurationWorkspace from '@/components/configuration/ConfigurationWorkspace';

export default function AdministrationConfigurationPage() {
  return <ConfigurationWorkspace initialSection="ORGANISME" sections={['ORGANISME', 'CONSIGNES']} />;
}
