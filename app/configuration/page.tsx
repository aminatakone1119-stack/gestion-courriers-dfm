'use client';

import React, { useEffect, useState } from 'react';
import { DfmStore } from '@/lib/mock-store';
import { UserProfile, OrganizationalUnit, DocumentTypeConfig, PriorityLevel, FicheInstructionCode } from '@/lib/types';
import { FICHE_INSTRUCTIONS } from '@/lib/constants';
import {
  Sliders,
  Building2,
  GitMerge,
  Plus,
  CheckCircle2,
  Layers,
  Trash2,
  Edit2,
  X,
  AlertCircle,
  Save,
  Check,
  FileText,
  Clock,
  Tag
} from 'lucide-react';

export default function ConfigurationPage() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<'ORGANIGRAMME' | 'TYPES' | 'WORKFLOWS'>('ORGANIGRAMME');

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
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const activeUser = currentUser || DfmStore.getInitialUser();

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
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-[#EC4887] text-xs font-semibold">
            <Sliders className="w-4 h-4 text-[#6971B0]" />
            <span>Référentiel Métier DFM-MTFPDS</span>
          </div>
          <h1 className="text-xl font-bold text-[#2F3A4C] tracking-tight mt-1">
            Configuration des Unités, Types & Workflows
          </h1>
          <p className="text-slate-500 text-xs mt-0.5">
            Gestion dynamique de l&apos;organigramme de la DFM, des types de dossiers et des circuits de traitement.
          </p>
        </div>

        {activeTab === 'ORGANIGRAMME' && (
          <button
            onClick={() => handleOpenUnitModal()}
            className="px-4 py-2 bg-[#EC4887] hover:bg-pink-600 text-white font-semibold text-xs rounded-xl shadow-md transition-all flex items-center space-x-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle Unité</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200/80 pb-2 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('ORGANIGRAMME')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'ORGANIGRAMME'
              ? 'bg-[#2F3A4C] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Organigramme des Unités ({units.length})
        </button>

        <button
          onClick={() => setActiveTab('TYPES')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'TYPES'
              ? 'bg-[#6971B0] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Types & Traitements Configurable ({docConfigs.length})
        </button>

        <button
          onClick={() => setActiveTab('WORKFLOWS')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'WORKFLOWS'
              ? 'bg-[#EC4887] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          Moteur de Workflows Versionnés
        </button>
      </div>

      {/* Tab 1: Organigramme Tree & Dynamic Unit Management */}
      {activeTab === 'ORGANIGRAMME' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-[#2F3A4C] flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-[#6971B0]" />
              <span>Hiérarchie des Directions, Divisions & Sections DFM</span>
            </h2>
            <span className="text-xs text-slate-400">Arborescence administrable en temps réel</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {units.map((unit) => (
              <div
                key={unit.id}
                className="p-4 bg-[#F6E6EF]/30 rounded-xl border border-slate-200/90 space-y-2 hover:border-[#6971B0] transition-colors relative group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold text-[#EC4887] bg-[#F6E6EF] px-2 py-0.5 rounded">
                    {unit.code}
                  </span>
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold text-[#2F3A4C] bg-slate-100 px-2 py-0.5 rounded">
                      {unit.type}
                    </span>
                    <button
                      onClick={() => handleOpenUnitModal(unit)}
                      className="p-1 text-slate-400 hover:text-[#6971B0] transition-colors"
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

                <h3 className="font-bold text-[#2F3A4C] leading-snug">{unit.name}</h3>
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
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-[#2F3A4C] flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-[#EC4887]" />
                <span>{editingUnit ? 'Modifier l\'Unité Organisational' : 'Créer une Nouvelle Unité'}</span>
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
                  <label className="block font-semibold text-[#2F3A4C] mb-1">Code Unité (Regex: A-Z, 2-12 char)</label>
                  <input
                    type="text"
                    required
                    value={unitCode}
                    onChange={(e) => setUnitCode(e.target.value.toUpperCase())}
                    placeholder="ex: DIV_FIN"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#6971B0] uppercase font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#2F3A4C] mb-1">Type d&apos;Unité</label>
                  <select
                    value={unitType}
                    onChange={(e) => setUnitType(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#6971B0]"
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
                <label className="block font-semibold text-[#2F3A4C] mb-1">Nom / Libellé Complet de l&apos;Unité</label>
                <input
                  type="text"
                  required
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder="ex: Division des Finances et de la Comptabilité"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#6971B0]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#2F3A4C] mb-1">Unité Parente (Rattachement Hiérarchique)</label>
                <select
                  value={unitParentId}
                  onChange={(e) => setUnitParentId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#6971B0]"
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
                  className="px-5 py-2 bg-[#EC4887] hover:bg-pink-600 text-white font-semibold rounded-xl shadow-md transition-all flex items-center space-x-1.5"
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
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-6 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#2F3A4C] flex items-center space-x-2">
                <Layers className="w-4 h-4 text-[#6971B0]" />
                <span>Configuration Avancée des Types de Documents & Traitements</span>
              </h2>
              <p className="text-slate-500 text-xs mt-0.5">
                Définissez les pièces requises, la priorité par défaut, les consignes Fiche et les divisions d&apos;attribution par type.
              </p>
            </div>
            <button
              onClick={() => handleOpenTypeModal()}
              className="px-4 py-2 bg-[#6971B0] hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md transition-all flex items-center space-x-2 shrink-0"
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
                className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200 hover:border-[#6971B0] transition-all space-y-3.5 relative group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] font-bold text-[#6971B0] bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                      {config.code}
                    </span>
                    <h3 className="text-sm font-bold text-[#2F3A4C] mt-1">{config.name}</h3>
                  </div>

                  <div className="flex items-center space-x-1 shrink-0">
                    <button
                      onClick={() => handleOpenTypeModal(config)}
                      className="p-1.5 text-slate-500 hover:text-[#6971B0] hover:bg-white rounded-lg transition-colors"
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
                    <span className="font-bold text-[#EC4887]">{config.defaultPriority}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium block">Circuit Associé:</span>
                    <span className="font-bold text-[#2F3A4C] truncate block">{config.defaultWorkflowName}</span>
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
                      <span key={uCode} className="bg-[#F6E6EF] text-[#EC4887] text-[10px] font-bold px-2 py-0.5 rounded-md">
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
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-[#2F3A4C] flex items-center space-x-2">
                <Layers className="w-4 h-4 text-[#6971B0]" />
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
                  <label className="block font-semibold text-[#2F3A4C] mb-1">Intitulé du Type</label>
                  <input
                    type="text"
                    required
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    placeholder="ex: Demande de Stage, Facture Prestation..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#6971B0]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#2F3A4C] mb-1">Code Technique</label>
                  <input
                    type="text"
                    value={docCode}
                    onChange={(e) => setDocCode(e.target.value.toUpperCase())}
                    placeholder="ex: STAGE_ACAD"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#6971B0] uppercase font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#2F3A4C] mb-1">Priorité par Défaut</label>
                  <select
                    value={docPriority}
                    onChange={(e) => setDocPriority(e.target.value as PriorityLevel)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#6971B0]"
                  >
                    <option value="NORMALE">NORMALE</option>
                    <option value="URGENT">URGENT</option>
                    <option value="TRES_URGENT">TRES_URGENT</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#2F3A4C] mb-1">Workflow Associé</label>
                  <input
                    type="text"
                    value={docWorkflow}
                    onChange={(e) => setDocWorkflow(e.target.value)}
                    placeholder="Circuit Standard Général"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#6971B0]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#2F3A4C] mb-1">Pièces & Documents Requis (séparés par une virgule)</label>
                <input
                  type="text"
                  value={docRequiredDocs}
                  onChange={(e) => setDocRequiredDocs(e.target.value)}
                  placeholder="Lettre de demande, CV des étudiants, Relevé de notes..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#6971B0]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#2F3A4C] mb-1">Consignes / Instructions par Défaut</label>
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 max-h-36 overflow-y-auto">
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
                          className="rounded text-[#6971B0] focus:ring-[#6971B0]"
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
                  className="px-5 py-2 bg-[#6971B0] hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md transition-all flex items-center space-x-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Enregistrer la Configuration</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tab 3: Workflows */}
      {activeTab === 'WORKFLOWS' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-[#2F3A4C] flex items-center space-x-2">
              <GitMerge className="w-4 h-4 text-[#EC4887]" />
              <span>Circuits de Workflows Publiés & Versionnés</span>
            </h2>
            <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              Moteur V1 - Strictes Règles Métier
            </span>
          </div>

          <div className="space-y-4">
            <div className="p-4 bg-purple-50/60 rounded-2xl border border-purple-200 space-y-3">
              <span className="font-bold text-purple-950 block text-xs">Circuit Standard Général - Courrier Entrant DFM (v1.0)</span>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-purple-900">
                <span className="bg-white p-2 rounded-lg border border-purple-200 shadow-2xs font-semibold">1. Enregistrement Secrétariat</span>
                <span>➔</span>
                <span className="bg-white p-2 rounded-lg border border-purple-200 shadow-2xs font-semibold">2. Examen Directrice DFM</span>
                <span>➔</span>
                <span className="bg-white p-2 rounded-lg border border-purple-200 shadow-2xs font-semibold">3. Imputation Unités</span>
                <span>➔</span>
                <span className="bg-white p-2 rounded-lg border border-purple-200 shadow-2xs font-semibold">4. Exécution & Compte-rendu</span>
                <span>➔</span>
                <span className="bg-white p-2 rounded-lg border border-purple-200 shadow-2xs font-semibold">5. Clôture & Archivage</span>
              </div>
            </div>

            <div className="p-4 bg-pink-50/60 rounded-2xl border border-pink-200 space-y-3">
              <span className="font-bold text-pink-950 block text-xs">Circuit Spécifique - Demande de Stage (v1.0)</span>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-pink-900">
                <span className="bg-white p-2 rounded-lg border border-pink-200 shadow-2xs font-semibold">1. Saisie USJPB / Secrétariat</span>
                <span>➔</span>
                <span className="bg-white p-2 rounded-lg border border-pink-200 shadow-2xs font-semibold">2. Examen & Accord Directrice</span>
                <span>➔</span>
                <span className="bg-white p-2 rounded-lg border border-pink-200 shadow-2xs font-semibold">3. Signature Numérique Accord</span>
                <span>➔</span>
                <span className="bg-white p-2 rounded-lg border border-pink-200 shadow-2xs font-semibold">4. Planning Stage Secrétariat</span>
                <span>➔</span>
                <span className="bg-white p-2 rounded-lg border border-pink-200 shadow-2xs font-semibold">5. Insertion Unité d&apos;Accueil</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
