'use client';

import React, { useEffect, useState } from 'react';
import { DfmStore, OrgConfig } from '@/lib/mock-store';
import { UserProfile, OrganizationalUnit, DocumentTypeConfig, PriorityLevel, FicheInstructionCode } from '@/lib/types';
import { FICHE_INSTRUCTIONS } from '@/lib/constants';
import {
  Sliders,
  Building2,
  GitMerge,
  Plus,
  Layers,
  Trash2,
  Edit2,
  X,
  AlertCircle,
  Save,
  Upload,
  CheckCircle2,
  Image as ImageIcon
} from 'lucide-react';
import { WorkflowConfigPanel } from '@/components/configuration/WorkflowConfigPanel';
import { isSupabaseDataMode } from '@/lib/data-mode';

export type ConfigurationSection = 'ORGANISME' | 'ORGANIGRAMME' | 'TYPES' | 'CONSIGNES' | 'WORKFLOWS';

export default function ConfigurationWorkspace({
  initialSection = 'ORGANISME',
  sections = ['ORGANISME', 'ORGANIGRAMME', 'TYPES', 'CONSIGNES', 'WORKFLOWS'],
}: {
  initialSection?: ConfigurationSection;
  sections?: ConfigurationSection[];
}) {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ConfigurationSection>(initialSection);
  const workspaceTitle = sections.length === 1 && sections[0] === 'ORGANIGRAMME'
    ? 'Organisation & unités'
    : sections.length === 1 && sections[0] === 'WORKFLOWS'
      ? 'Workflows'
      : 'Configuration générale';
  const workspaceDescription = sections.length === 1 && sections[0] === 'ORGANIGRAMME'
    ? 'Gérez les unités, les services, leur hiérarchie et leur activation.'
    : sections.length === 1 && sections[0] === 'WORKFLOWS'
      ? 'Gérez les circuits, leurs versions, leurs étapes et leur publication.'
      : 'Gérez l’identité institutionnelle, le logo et les consignes générales.';

  // Organization Config State
  const [orgConfig, setOrgConfig] = useState<OrgConfig>(DfmStore.getOrgConfig());
  const [orgName, setOrgName] = useState(orgConfig.name);
  const [orgSubtitle, setOrgSubtitle] = useState(orgConfig.subtitle);
  const [orgLogoUrl, setOrgLogoUrl] = useState(orgConfig.logoUrl);
  const [orgSuccessMessage, setOrgSuccessMessage] = useState<string | null>(null);

  // Dynamic Units State
  const [units, setUnits] = useState<OrganizationalUnit[]>([]);
  const [showUnitModal, setShowUnitModal] = useState(false);
  const [editingUnit, setEditingUnit] = useState<OrganizationalUnit | null>(null);

  // Unit Form State
  const [unitCode, setUnitCode] = useState('');
  const [unitName, setUnitName] = useState('');
  const [unitType, setUnitType] = useState<OrganizationalUnit['type']>('DIVISION');
  const [unitParentId, setUnitParentId] = useState<string>('DFM');
  const [unitError, setUnitError] = useState<string | null>(null);

  // Dynamic Document Type Configs State
  const [docConfigs, setDocConfigs] = useState<DocumentTypeConfig[]>([]);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [editingDocConfig, setEditingDocConfig] = useState<DocumentTypeConfig | null>(null);

  // Doc Config Form State
  const [docName, setDocName] = useState('');
  const [docCode, setDocCode] = useState('');
  const [docPriority, setDocPriority] = useState<PriorityLevel>('NORMALE');
  const [docWorkflow, setDocWorkflow] = useState('');
  const [docRequiredDocs, setDocRequiredDocs] = useState<string>('');
  const [docInstructions, setDocInstructions] = useState<FicheInstructionCode[]>([]);
  const [docUnits, setDocUnits] = useState<string[]>([]);
  const [typeModalError, setTypeModalError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentUser(DfmStore.getCurrentUser());
      setUnits(DfmStore.getUnits());
      setDocConfigs(DfmStore.getDocumentTypeConfigs());
      const cfg = DfmStore.getOrgConfig();
      setOrgConfig(cfg);
      setOrgName(cfg.name);
      setOrgSubtitle(cfg.subtitle);
      setOrgLogoUrl(cfg.logoUrl);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleSaveOrgConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: OrgConfig = {
      name: orgName.trim() || 'Direction des Finances et du Matériel',
      subtitle: orgSubtitle.trim() || 'MTFPDS - République du Mali',
      logoUrl: orgLogoUrl.trim(),
    };
    DfmStore.saveOrgConfig(updated);
    setOrgConfig(updated);
    setOrgSuccessMessage('L\'identité et le logo de l\'organisme ont été mis à jour avec succès dans la sidebar !');
    setTimeout(() => setOrgSuccessMessage(null), 4000);
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setOrgLogoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handlers for Units
  const handleOpenUnitModal = (unitToEdit?: OrganizationalUnit) => {
    if (unitToEdit) {
      setEditingUnit(unitToEdit);
      setUnitCode(unitToEdit.code);
      setUnitName(unitToEdit.name);
      setUnitType(unitToEdit.type);
      setUnitParentId(unitToEdit.parentId || '');
    } else {
      setEditingUnit(null);
      setUnitCode('');
      setUnitName('');
      setUnitType('DIVISION');
      setUnitParentId('DFM');
    }
    setUnitError(null);
    setShowUnitModal(true);
  };

  const handleSaveUnit = (e: React.FormEvent) => {
    e.preventDefault();
    setUnitError(null);

    const codeRegex = /^[A-Z0-9_]{2,12}$/;
    if (!codeRegex.test(unitCode.trim())) {
      setUnitError('Le code doit contenir 2 à 12 majuscules sans espaces (ex: DIV_FIN, SEC_APPRO).');
      return;
    }

    if (unitName.trim().length < 3) {
      setUnitError('Le nom de l\'unité doit comporter au moins 3 caractères.');
      return;
    }

    const newUnit: OrganizationalUnit = {
      id: editingUnit ? editingUnit.id : `unit-${unitCode.trim().toLowerCase()}`,
      code: unitCode.trim(),
      name: unitName.trim(),
      type: unitType,
      parentId: unitParentId ? unitParentId : undefined,
      active: true,
    };

    DfmStore.saveUnit(newUnit);
    setUnits(DfmStore.getUnits());
    setShowUnitModal(false);
  };

  const handleDeleteUnit = (id: string, name: string) => {
    if (confirm(`Voulez-vous vraiment supprimer l'unité "${name}" ?`)) {
      DfmStore.deleteUnit(id);
      setUnits(DfmStore.getUnits());
    }
  };

  // Handlers for Document Types
  const handleOpenTypeModal = (configToEdit?: DocumentTypeConfig) => {
    if (configToEdit) {
      setEditingDocConfig(configToEdit);
      setDocName(configToEdit.name);
      setDocCode(configToEdit.code);
      setDocPriority(configToEdit.defaultPriority);
      setDocWorkflow(configToEdit.defaultWorkflowName);
      setDocRequiredDocs(configToEdit.requiredDocuments.join(', '));
      setDocInstructions(configToEdit.defaultInstructions);
      setDocUnits(configToEdit.defaultUnits);
    } else {
      setEditingDocConfig(null);
      setDocName('');
      setDocCode('');
      setDocPriority('NORMALE');
      setDocWorkflow('Circuit Standard Général');
      setDocRequiredDocs('Document scanné original');
      setDocInstructions(['POUR_ATTRIBUTION', 'DISPOSITION_A_PRENDRE']);
      setDocUnits(['DIV_FINANCES']);
    }
    setTypeModalError(null);
    setShowTypeModal(true);
  };

  const handleSaveDocConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setTypeModalError(null);

    if (docName.trim().length < 3) {
      setTypeModalError('Intitulé invalide (minimum 3 caractères).');
      return;
    }

    const config: DocumentTypeConfig = {
      id: editingDocConfig ? editingDocConfig.id : `dt-${Date.now()}`,
      name: docName.trim(),
      code: docCode.trim().toUpperCase() || docName.trim().toUpperCase().replace(/\s+/g, '_').slice(0, 10),
      defaultPriority: docPriority,
      defaultWorkflowName: docWorkflow.trim() || 'Circuit Standard',
      requiredDocuments: docRequiredDocs.split(',').map(s => s.trim()).filter(Boolean),
      defaultInstructions: docInstructions,
      defaultUnits: docUnits,
      active: true,
    };

    DfmStore.saveDocumentTypeConfig(config);
    setDocConfigs(DfmStore.getDocumentTypeConfigs());
    setShowTypeModal(false);
  };

  const handleDeleteDocConfig = (id: string, name: string) => {
    if (confirm(`Supprimer la configuration du type "${name}" ?`)) {
      DfmStore.deleteDocumentTypeConfig(id);
      setDocConfigs(DfmStore.getDocumentTypeConfigs());
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10 animate-fade-in font-sans">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[rgb(79,70,229)] text-xs font-semibold">
            <Sliders className="w-4 h-4 text-[rgb(79,70,229)]" />
            <span>Espace Administrateur</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
            {workspaceTitle}
          </h1>
          <p className="text-slate-500 text-xs mt-0.5 font-normal">
            {workspaceDescription}
          </p>
        </div>

        {activeTab === 'ORGANIGRAMME' && (
          <button
            onClick={() => handleOpenUnitModal()}
            className="px-4 py-2.5 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold text-xs rounded-xl shadow-2xs transition-all flex items-center space-x-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle Unité</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className={`${sections.length === 1 ? 'hidden' : 'flex'} flex-wrap items-center gap-2 border-b border-slate-200 pb-2 text-xs font-bold`}>
        {sections.includes('ORGANISME') && <button
          onClick={() => setActiveTab('ORGANISME')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'ORGANISME'
              ? 'bg-[rgb(79,70,229)] text-white shadow-2xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Logo & Identité Organisme
        </button>}

        {sections.includes('ORGANIGRAMME') && <button
          onClick={() => setActiveTab('ORGANIGRAMME')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'ORGANIGRAMME'
              ? 'bg-slate-900 text-white shadow-2xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Organigramme des Unités ({units.length})
        </button>}

        {sections.includes('TYPES') && <button
          onClick={() => setActiveTab('TYPES')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'TYPES'
              ? 'bg-slate-900 text-white shadow-2xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Types & Traitements Configurable ({docConfigs.length})
        </button>}

        {sections.includes('CONSIGNES') && <button
          onClick={() => setActiveTab('CONSIGNES')}
          className={`px-4 py-2 rounded-xl transition-all ${activeTab === 'CONSIGNES' ? 'bg-slate-900 text-white shadow-2xs' : 'bg-white text-slate-600 hover:bg-slate-100'}`}
        >
          Consignes
        </button>}

        {sections.includes('WORKFLOWS') && <button
          onClick={() => setActiveTab('WORKFLOWS')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'WORKFLOWS'
              ? 'bg-slate-900 text-white shadow-2xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Moteur de Workflows
        </button>}
      </div>

      {/* Tab 0: Logo & Identity Config */}
      {activeTab === 'ORGANISME' && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-2xs space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-[rgb(79,70,229)]" />
              <span>Identité Visuelle & Intitulé de l&apos;Organisme</span>
            </h2>
            <p className="text-slate-500 text-xs mt-0.5 font-normal">
              Les modifications apportées ici s&apos;affichent immédiatement dans le header de la Sidebar pour tous les utilisateurs.
            </p>
          </div>

          {orgSuccessMessage && (
            <div className="p-4 bg-emerald-50 text-emerald-800 text-xs rounded-2xl border border-emerald-200 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{orgSuccessMessage}</span>
            </div>
          )}

          <form onSubmit={handleSaveOrgConfig} className="space-y-5 text-xs max-w-2xl">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-800 block">Nom de la Direction / Entreprise / Organisme *</label>
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="Ex: Direction des Finances et du Matériel"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-800 block">Sous-titre / Ministère de tutelle</label>
              <input
                type="text"
                value={orgSubtitle}
                onChange={(e) => setOrgSubtitle(e.target.value)}
                placeholder="Ex: MTFPDS - République du Mali"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
              />
            </div>

            <div className="space-y-2">
              <label className="font-bold text-slate-800 block">Logo Officiel de l&apos;Organisme</label>

              {/* Logo Preview Box */}
              <div className="flex items-center space-x-4 p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center p-2 shrink-0 shadow-2xs overflow-hidden">
                  {orgLogoUrl ? (
                    /* The logo may be a user-provided data or blob URL, which next/image cannot optimize. */
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={orgLogoUrl} alt="Aperçu Logo" className="w-full h-full object-contain" />
                  ) : (
                    <Building2 className="w-8 h-8 text-[rgb(79,70,229)]" />
                  )}
                </div>

                <div className="space-y-2 flex-1 min-w-0">
                  <span className="text-xs font-semibold text-slate-700 block">Aperçu du logo actuel</span>
                  <div className="flex items-center space-x-2">
                    <label className="cursor-pointer inline-flex items-center space-x-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 shadow-2xs transition-colors">
                      <Upload className="w-3.5 h-3.5 text-[rgb(79,70,229)]" />
                      <span>Importer une image (PNG/SVG)</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoFileChange}
                        className="hidden"
                      />
                    </label>

                    {orgLogoUrl && (
                      <button
                        type="button"
                        onClick={() => setOrgLogoUrl('')}
                        className="px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 rounded-xl font-semibold transition-colors"
                      >
                        Réinitialiser
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-1">
                <span className="text-[11px] text-slate-400 font-medium block">Ou collez directement l&apos;URL web du logo :</span>
                <input
                  type="url"
                  value={orgLogoUrl}
                  onChange={(e) => setOrgLogoUrl(e.target.value)}
                  placeholder="https://exemple.com/logo-dfm.png"
                  className="w-full mt-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold text-xs shadow-2xs transition-all inline-flex items-center space-x-2"
              >
                <Save className="w-4 h-4" />
                <span>Enregistrer les modifications de l&apos;Organisme</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 1: Organigramme Tree & Dynamic Unit Management */}
      {activeTab === 'ORGANIGRAMME' && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-[rgb(79,70,229)]" />
              <span>Hiérarchie des Directions, Divisions & Sections DFM</span>
            </h2>
            <span className="text-xs text-slate-400">Arborescence administrable en temps réel</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {units.map((unit) => (
              <div
                key={unit.id}
                className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-2 hover:border-[rgb(79,70,229)] transition-colors relative group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold text-[rgb(79,70,229)] bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                    {unit.code}
                  </span>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold text-slate-700 bg-slate-200/70 px-2 py-0.5 rounded">
                      {unit.type}
                    </span>
                    <button
                      onClick={() => handleOpenUnitModal(unit)}
                      className="p-1 text-slate-400 hover:text-[rgb(79,70,229)] transition-colors"
                      title="Modifier"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {unit.id !== 'DFM' && (
                      <button
                        onClick={() => handleDeleteUnit(unit.id, unit.name)}
                        className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="font-bold text-slate-900 leading-snug">{unit.name}</h3>
                {unit.parentId && (
                  <p className="text-[11px] text-slate-500 italic">Unité Parente: {unit.parentId}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal Form: Add/Edit Unit */}
      {showUnitModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-[rgb(79,70,229)]" />
                <span>{editingUnit ? 'Modifier l\'Unité Organisationnelle' : 'Créer une Nouvelle Unité'}</span>
              </h2>
              <button onClick={() => setShowUnitModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            {unitError && (
              <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{unitError}</span>
              </div>
            )}

            <form onSubmit={handleSaveUnit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Code Unité (ex: DIV_FIN)</label>
                  <input
                    type="text"
                    required
                    value={unitCode}
                    onChange={(e) => setUnitCode(e.target.value.toUpperCase())}
                    placeholder="ex: DIV_FIN"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)] uppercase font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Type d&apos;Unité</label>
                  <select
                    value={unitType}
                    onChange={(e) => setUnitType(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
                  >
                    <option value="DIRECTION">DIRECTION</option>
                    <option value="DIVISION">DIVISION</option>
                    <option value="SECTION">SECTION</option>
                    <option value="SECRETARIAT">SECRETARIAT</option>
                    <option value="CENTRE">CENTRE</option>
                    <option value="REGIE">REGIE</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-800 mb-1">Nom / Libellé Complet de l&apos;Unité</label>
                <input
                  type="text"
                  required
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder="ex: Division des Finances et de la Comptabilité"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-800 mb-1">Unité Parente (Rattachement Hiérarchique)</label>
                <select
                  value={unitParentId}
                  onChange={(e) => setUnitParentId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
                >
                  <option value="">Aucune (Sommet Hiérarchique)</option>
                  {units.filter(u => u.id !== editingUnit?.id).map((u) => (
                    <option key={u.id} value={u.id}>{u.code} - {u.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUnitModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold rounded-xl shadow-2xs transition-all flex items-center space-x-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Enregistrer l&apos;Unité</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tab 2: Types de courriers & Traitements Configurable */}
      {activeTab === 'TYPES' && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-2xs space-y-6 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <Layers className="w-4 h-4 text-[rgb(79,70,229)]" />
                <span>Configuration Avancée des Types de Documents & Traitements</span>
              </h2>
              <p className="text-slate-500 text-xs mt-0.5 font-normal">
                Définissez les pièces requises, la priorité par défaut, les consignes Fiche et les divisions d&apos;attribution par type.
              </p>
            </div>
            <button
              onClick={() => handleOpenTypeModal()}
              className="px-4 py-2.5 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold rounded-xl shadow-2xs transition-all flex items-center space-x-2 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Nouveau Type Configurable</span>
            </button>
          </div>

          {/* List of Document Type Configurations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {docConfigs.map((config) => (
              <div
                key={config.id}
                className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200 hover:border-[rgb(79,70,229)] transition-all space-y-3.5 relative group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] font-bold text-[rgb(79,70,229)] bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                      {config.code}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-1">{config.name}</h3>
                  </div>

                  <div className="flex items-center space-x-1 shrink-0">
                    <button
                      onClick={() => handleOpenTypeModal(config)}
                      className="p-1.5 text-slate-500 hover:text-[rgb(79,70,229)] hover:bg-white rounded-lg transition-colors"
                      title="Modifier"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteDocConfig(config.id, config.name)}
                      className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-white rounded-lg transition-colors"
                      title="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 bg-white p-3 rounded-xl border border-slate-100 text-[11px]">
                  <div>
                    <span className="text-slate-400 font-medium block">Priorité par défaut:</span>
                    <span className="font-bold text-[rgb(79,70,229)]">{config.defaultPriority}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium block">Circuit Associé:</span>
                    <span className="font-bold text-slate-900 truncate block">{config.defaultWorkflowName}</span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 font-medium text-[10px] uppercase block mb-1">Pièces / Documents requis:</span>
                  <div className="flex flex-wrap gap-1">
                    {config.requiredDocuments.map((doc, idx) => (
                      <span key={idx} className="bg-white text-slate-700 text-[10px] px-2 py-0.5 rounded-md border border-slate-200 font-medium">
                        {doc}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 font-medium text-[10px] uppercase block mb-1">Unité(s) de traitement par défaut:</span>
                  <div className="flex flex-wrap gap-1">
                    {config.defaultUnits.map((uCode) => (
                      <span key={uCode} className="bg-indigo-50 text-[rgb(79,70,229)] text-[10px] font-bold px-2 py-0.5 rounded-md border border-indigo-100">
                        {uCode}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal Form: Add/Edit Document Type Config */}
      {showTypeModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full border border-slate-200 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <Layers className="w-4 h-4 text-[rgb(79,70,229)]" />
                <span>{editingDocConfig ? 'Modifier le Type Configurable' : 'Créer un Nouveau Type de Document'}</span>
              </h2>
              <button onClick={() => setShowTypeModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            {typeModalError && (
              <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{typeModalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveDocConfig} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Intitulé du Type</label>
                  <input
                    type="text"
                    required
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    placeholder="ex: Demande de Stage, Facture Prestation..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Code Technique</label>
                  <input
                    type="text"
                    value={docCode}
                    onChange={(e) => setDocCode(e.target.value.toUpperCase())}
                    placeholder="ex: STAGE_ACAD"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)] uppercase font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Priorité par Défaut</label>
                  <select
                    value={docPriority}
                    onChange={(e) => setDocPriority(e.target.value as PriorityLevel)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
                  >
                    <option value="NORMALE">NORMALE</option>
                    <option value="URGENT">URGENT</option>
                    <option value="TRES_URGENT">TRES_URGENT</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Workflow Associé</label>
                  <input
                    type="text"
                    value={docWorkflow}
                    onChange={(e) => setDocWorkflow(e.target.value)}
                    placeholder="Circuit Standard Général"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-800 mb-1">Pièces & Documents Requis (séparés par une virgule)</label>
                <input
                  type="text"
                  value={docRequiredDocs}
                  onChange={(e) => setDocRequiredDocs(e.target.value)}
                  placeholder="Lettre de demande, CV des étudiants, Relevé de notes..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[rgb(79,70,229)]/20 focus:border-[rgb(79,70,229)]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-800 mb-1">Consignes / Instructions par Défaut</label>
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200 max-h-36 overflow-y-auto">
                  {FICHE_INSTRUCTIONS.map((inst) => {
                    const isSelected = docInstructions.includes(inst.code);
                    return (
                      <label key={inst.code} className="flex items-center space-x-2 cursor-pointer text-[11px] text-slate-700">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {
                            if (isSelected) {
                              setDocInstructions(docInstructions.filter(i => i !== inst.code));
                            } else {
                              setDocInstructions([...docInstructions, inst.code]);
                            }
                          }}
                          className="rounded text-[rgb(79,70,229)] focus:ring-[rgb(79,70,229)]"
                        />
                        <span className="truncate">{inst.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowTypeModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[rgb(79,70,229)] hover:bg-[#4338CA] text-white font-bold rounded-xl shadow-2xs transition-all flex items-center space-x-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Enregistrer la Configuration</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'CONSIGNES' && (
        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xs">
          <WorkflowConfigPanel initialSection="CONSIGNES" sections={['CONSIGNES']} />
        </div>
      )}

      {/* Tab 3: Workflows */}
      {activeTab === 'WORKFLOWS' && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-2xs space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <GitMerge className="w-4 h-4 text-[rgb(79,70,229)]" />
              <span>Circuits de Workflows — Configuration</span>
            </h2>
            <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              {isSupabaseDataMode() ? 'Supabase · versionné' : 'Mode mock'}
            </span>
          </div>
          <WorkflowConfigPanel initialSection="CIRCUITS" sections={['CIRCUITS']} />
        </div>
      )}
    </div>
  );
}
