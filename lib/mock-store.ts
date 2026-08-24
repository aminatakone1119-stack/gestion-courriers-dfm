import { can } from '@/lib/authorization/can';
import { getSupabaseEnv } from '@/lib/supabase/env';
import { emitAppNotification, emitDataChanged } from '@/lib/notify-bus';
import { COURIER_TYPES, FICHE_INSTRUCTIONS, INITIAL_DOCUMENT_TYPES, MOCK_USERS, ORGANIZATIONAL_UNITS } from './constants';
import { Assignment, AuditLogEntry, Courier, Decision, DocumentTypeConfig, FicheInstructionCode, PriorityLevel, UserPermission, UserProfile } from './types';

// Nouvelle collection locale vide : les anciens courriers de démonstration
// restent ignorés et ne sont pas envoyés vers une base distante.
const STORAGE_KEY_COURIERS = 'dfm_courrier_items_v2';
const STORAGE_KEY_COURIERS_RESET = 'dfm_courrier_items_reset_20260810';
const STORAGE_KEY_USER = 'dfm_courrier_current_user_v1';
const STORAGE_KEY_AUDIT = 'dfm_courrier_audit_logs_v1';
const STORAGE_KEY_PERMISSIONS = 'dfm_courrier_direct_perms_v1';
const STORAGE_KEY_UNITS = 'dfm_courrier_units_v1';
const STORAGE_KEY_TYPES = 'dfm_courrier_types_v1';
const STORAGE_KEY_USERS = 'dfm_courrier_users_v1';
const STORAGE_KEY_DOC_CONFIGS = 'dfm_courrier_doc_configs_v1';
const STORAGE_KEY_ORG = 'dfm_org_config_v1';

export interface OrgConfig {
  name: string;
  subtitle: string;
  logoUrl: string;
}

const DEFAULT_ORG_CONFIG: OrgConfig = {
  name: 'Direction des Finances et du Matériel',
  subtitle: 'MTFPDS - République du Mali',
  logoUrl: '/logo-republique-mali.webp',
};

const INITIAL_COURIERS: Courier[] = [
  {
    id: 'courier-001',
    direction: 'ENTRANT',
    internalNumber: '2026/CE/N°0003/DFM-MTFPDS',
    externalReference: 'N° 402/USJPB-RECT',
    receptionDate: '2026-07-26',
    documentDate: '2026-07-24',
    sender: 'Université des Sciences Juridiques et Politiques de Bamako (USJPB)',
    recipientExternal: 'Mme la Directrice de la DFM-MTFPDS',
    subject: 'Demande de stage académique pour 3 étudiants de Master en Finances Publiques',
    courierType: 'Demande de stage',
    priority: 'URGENTE',
    confidentiality: 'PUBLIC',
    status: 'A_EXAMINER',
    registeredBy: 'user-secretaire',
    originUnitId: 'SECRETARIAT_COURRIER',
    currentStep: 'Examen par la Directrice',
    deadline: '2026-08-05',
    documents: [
      {
        id: 'doc-001',
        courierId: 'courier-001',
        title: 'Courrier original_Demande_stage_USJPB.pdf',
        category: 'ORIGINAL',
        fileName: 'Demande_stage_USJPB_signed.pdf',
        fileSize: 1240500,
        mimeType: 'application/pdf',
        fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        version: 1,
        uploadedAt: '2026-07-26T09:15:00Z',
      },
    ],
    decisions: [],
    assignments: [],
    createdAt: '2026-07-26T09:15:00Z',
    updatedAt: '2026-07-26T09:20:00Z',
  },
  {
    id: 'courier-002',
    direction: 'ENTRANT',
    internalNumber: '2026/CE/N°0002/DFM-MTFPDS',
    externalReference: 'N° FAC-2026-089',
    receptionDate: '2026-07-25',
    documentDate: '2026-07-22',
    sender: 'Société MALI-TECH S.A.R.L.',
    subject: 'Bordereau de livraison et facture des équipements informatiques pour le CDI',
    courierType: 'Facture / Décompte',
    priority: 'NORMALE',
    confidentiality: 'PUBLIC',
    status: 'IMPUTE',
    registeredBy: 'user-secretaire',
    originUnitId: 'SECRETARIAT_COURRIER',
    currentStep: 'Prise en charge par la Division Approvisionnement & CDI',
    deadline: '2026-08-10',
    documents: [
      {
        id: 'doc-002',
        courierId: 'courier-002',
        title: 'Bordereau_Livraison_MALI_TECH.pdf',
        category: 'ORIGINAL',
        fileName: 'Bordereau_MALI_TECH.pdf',
        fileSize: 850000,
        mimeType: 'application/pdf',
        fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        version: 1,
        uploadedAt: '2026-07-25T11:00:00Z',
      },
    ],
    decisions: [
      {
        id: 'dec-002',
        courierId: 'courier-002',
        reviewedBy: 'user-directrice',
        reviewerRole: 'Directrice DFM',
        decisionType: 'IMPUTE',
        instructions: ['POUR_ATTRIBUTION', 'DISPOSITION_A_PRENDRE', 'POUR_EXPLOITATION'],
        assignedUnitIds: ['DIV_APPRO', 'CDI'],
        priority: 'NORMALE',
        deadline: '2026-08-10',
        observationDfm: 'Vérifier la conformité de la livraison avec les fiches de réception du CDI.',
        createdAt: '2026-07-25T14:30:00Z',
      },
    ],
    assignments: [
      {
        id: 'ass-001',
        courierId: 'courier-002',
        decisionId: 'dec-002',
        unitId: 'DIV_APPRO',
        isMainRecipient: true,
        status: 'ASSIGNEE',
        assignedAt: '2026-07-25T15:00:00Z',
      },
      {
        id: 'ass-002',
        courierId: 'courier-002',
        decisionId: 'dec-002',
        unitId: 'CDI',
        isMainRecipient: false,
        status: 'RECUE',
        assignedAt: '2026-07-25T15:00:00Z',
        acknowledgedAt: '2026-07-26T08:30:00Z',
        acknowledgedBy: 'M. le Chef CDI',
      },
    ],
    createdAt: '2026-07-25T11:00:00Z',
    updatedAt: '2026-07-25T15:00:00Z',
  },
  {
    id: 'courier-003',
    direction: 'ENTRANT',
    internalNumber: '2026/CE/N°0001/DFM-MTFPDS',
    externalReference: 'N° 1088/MEF-DGB',
    receptionDate: '2026-07-20',
    documentDate: '2026-07-18',
    sender: 'Ministère de l\'Économie et des Finances - Direction Générale du Budget',
    subject: 'Transmis des instructions relatives au cadrage budgétaire 2027',
    courierType: 'Courrier général',
    priority: 'TRES_URGENTE',
    confidentiality: 'RESTREINT',
    status: 'EN_TRAITEMENT',
    registeredBy: 'user-secretaire',
    originUnitId: 'SECRETARIAT_COURRIER',
    currentStep: 'Traitement par la Division des Finances',
    deadline: '2026-07-30',
    documents: [
      {
        id: 'doc-003',
        courierId: 'courier-003',
        title: 'Cadrage_Budgetaire_2027_MEF.pdf',
        category: 'ORIGINAL',
        fileName: 'Cadrage_Budgetaire_2027_MEF.pdf',
        fileSize: 2100000,
        mimeType: 'application/pdf',
        fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        version: 1,
        uploadedAt: '2026-07-20T10:00:00Z',
      },
    ],
    decisions: [
      {
        id: 'dec-003',
        courierId: 'courier-003',
        reviewedBy: 'user-directrice',
        reviewerRole: 'Directrice DFM',
        decisionType: 'IMPUTE',
        instructions: ['URGENT', 'SYNTHESE', 'POUR_ELEMENT_REPONSE', 'ME_RAPPELER'],
        assignedUnitIds: ['DIV_FINANCES', 'SEC_ETUDE_BUDGET'],
        priority: 'TRES_URGENTE',
        deadline: '2026-07-30',
        observationDfm: 'Élaborer d\'urgence une note de synthèse à présenter lors de la réunion de cabinet.',
        createdAt: '2026-07-20T11:30:00Z',
      },
    ],
    assignments: [
      {
        id: 'ass-003',
        courierId: 'courier-003',
        decisionId: 'dec-003',
        unitId: 'DIV_FINANCES',
        isMainRecipient: true,
        status: 'EN_COURS',
        assignedAt: '2026-07-20T12:00:00Z',
        acknowledgedAt: '2026-07-20T14:10:00Z',
        acknowledgedBy: 'M. Amadou COULIBALY',
        notes: 'Saisie de la note de cadrage en cours par la Section Étude et Préparation du Budget.',
      },
    ],
    createdAt: '2026-07-20T10:00:00Z',
    updatedAt: '2026-07-20T14:10:00Z',
  },
  {
    id: 'courier-outgoing-001',
    direction: 'SORTANT',
    internalNumber: '2026/CS/N°0001/DFM-MTFPDS',
    receptionDate: '2026-07-28',
    documentDate: '2026-07-28',
    sender: 'Direction des Finances et du Matériel (DFM-MTFPDS)',
    recipientExternal: 'Monsieur le Directeur Général du Budget',
    subject: 'Transmission des éléments de cadrage budgétaire 2027',
    description: 'Projet de courrier sortant préparé par le Secrétariat et en attente de validation de la Direction.',
    courierType: 'Note / Réponse Sortante',
    priority: 'NORMALE',
    confidentiality: 'PUBLIC',
    status: 'ENREGISTRE',
    registeredBy: 'user-secretaire',
    originUnitId: 'SECRETARIAT_COURRIER',
    currentStep: 'Enregistré — à transmettre à la Directrice pour validation',
    documents: [],
    decisions: [],
    assignments: [],
    createdAt: '2026-07-28T09:00:00Z',
    updatedAt: '2026-07-28T09:00:00Z',
  },
];

export class DfmStore {
  private static getStored<T>(key: string, defaultValue: T): T {
    if (typeof window === 'undefined') return defaultValue;
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch {
      return defaultValue;
    }
  }

  private static setStored<T>(key: string, value: T): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
      emitDataChanged();
    } catch (e) {
      console.error('Storage error:', e);
    }
  }

  // Current Logged-in User Context
  static getInitialUser(): UserProfile {
    return MOCK_USERS[0];
  }

  static getCurrentUser(): UserProfile {
    const saved = this.getStored<UserProfile | null>(STORAGE_KEY_USER, null);
    if (saved) return saved;
    // Default to Directrice if initialized
    return this.getUsers()[0];
  }

  static isAuthenticated(): boolean {
    if (typeof window === 'undefined') return false;
    return !!localStorage.getItem(STORAGE_KEY_USER);
  }

  static logout(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(STORAGE_KEY_USER);
  }

  static setCurrentUser(userId: string): UserProfile {
    const users = this.getUsers();
    const found = users.find(u => u.id === userId) || users[0];
    this.setStored(STORAGE_KEY_USER, found);
    this.addAuditEntry(found.id, found.fullName, found.roleCode, 'USER_SWITCH', 'UserProfile', found.id, `Connexion/Changement de rôle vers ${found.fullName}`);
    return found;
  }

    /** Synchronise le profil Auth Supabase dans le store (pont de transition). */
  static syncAuthProfile(user: UserProfile): void {
    this.setStored(STORAGE_KEY_USER, user);

    if (getSupabaseEnv().isConfigured) {
      this.setStored(STORAGE_KEY_USERS, [user]);
      return;
    }

    const list = this.getUsers();
    const index = list.findIndex((u) => u.id === user.id || u.email === user.email);
    if (index >= 0) {
      list[index] = { ...list[index], ...user };
    } else {
      list.unshift(user);
    }
    this.setStored(STORAGE_KEY_USERS, list);
  }

  // Get all Users (Dynamic Storage)
  static getUsers(): UserProfile[] {
    if (getSupabaseEnv().isConfigured) {
      const current = this.getStored<UserProfile | null>(STORAGE_KEY_USER, null);
      return current ? [current] : [];
    }

    return this.getStored<UserProfile[]>(STORAGE_KEY_USERS, MOCK_USERS);
  }
  static saveUser(user: UserProfile): void {
    const list = this.getUsers();
    const index = list.findIndex(u => u.id === user.id);
    if (index >= 0) {
      list[index] = user;
    } else {
      list.push(user);
    }
    this.setStored(STORAGE_KEY_USERS, list);
    const actor = this.getCurrentUser();
    this.addAuditEntry(actor.id, actor.fullName, actor.roleCode, 'USER_SAVED', 'UserProfile', user.id, `Enregistrement/Modification du compte de ${user.fullName} (${user.roleCode})`);
    emitAppNotification({
      title: 'Compte enregistré',
      message: user.fullName,
      tone: 'success',
      href: '/administration',
    });
  }

  static updateUserProfile(userId: string, data: Partial<UserProfile>): UserProfile {
    const list = this.getUsers();
    const index = list.findIndex(u => u.id === userId);
    const currentUser = this.getCurrentUser();

    let updated: UserProfile;
    if (index >= 0) {
      updated = { ...list[index], ...data };
      list[index] = updated;
    } else if (currentUser.id === userId) {
      updated = { ...currentUser, ...data };
      list.unshift(updated);
    } else {
      throw new Error(`Utilisateur introuvable.`);
    }

    this.setStored(STORAGE_KEY_USERS, list);

    if (currentUser.id === userId || currentUser.email === updated.email) {
      this.setStored(STORAGE_KEY_USER, updated);
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('storage'));
    }

    this.addAuditEntry(
      currentUser.id,
      currentUser.fullName,
      currentUser.roleCode,
      'USER_PROFILE_UPDATED',
      'UserProfile',
      userId,
      `Mise à jour des informations de profil pour ${updated.fullName}`
    );

    return updated;
  }

  static toggleUserActive(userId: string): void {
    const list = this.getUsers();
    const user = list.find(u => u.id === userId);
    if (user) {
      user.active = !user.active;
      this.setStored(STORAGE_KEY_USERS, list);
      const actor = this.getCurrentUser();
      this.addAuditEntry(actor.id, actor.fullName, actor.roleCode, 'USER_STATUS_TOGGLED', 'UserProfile', user.id, `Statut du compte ${user.fullName} changé à : ${user.active ? 'Actif' : 'Inactif'}`);
    }
  }

  // Organizational Units Management
  static getUnits(): typeof ORGANIZATIONAL_UNITS {
    return this.getStored(STORAGE_KEY_UNITS, ORGANIZATIONAL_UNITS);
  }

  static saveUnit(unit: (typeof ORGANIZATIONAL_UNITS)[0]): void {
    const list = this.getUnits();
    const index = list.findIndex(u => u.id === unit.id);
    if (index >= 0) {
      list[index] = unit;
    } else {
      list.push(unit);
    }
    this.setStored(STORAGE_KEY_UNITS, list);
    const actor = this.getCurrentUser();
    this.addAuditEntry(actor.id, actor.fullName, actor.roleCode, 'UNIT_SAVED', 'OrganizationalUnit', unit.id, `Création/Modification de l'unité ${unit.code} - ${unit.name}`);
  }

  static deleteUnit(unitId: string): void {
    const list = this.getUnits().filter(u => u.id !== unitId);
    this.setStored(STORAGE_KEY_UNITS, list);
    const actor = this.getCurrentUser();
    this.addAuditEntry(actor.id, actor.fullName, actor.roleCode, 'UNIT_DELETED', 'OrganizationalUnit', unitId, `Suppression de l'unité ${unitId}`);
  }

  // Courier Types Management
  static getCourierTypes(): string[] {
    return this.getStored<string[]>(STORAGE_KEY_TYPES, COURIER_TYPES);
  }

  static addCourierType(typeName: string): void {
    const list = this.getCourierTypes();
    if (!list.includes(typeName.trim())) {
      list.push(typeName.trim());
      this.setStored(STORAGE_KEY_TYPES, list);
      const actor = this.getCurrentUser();
      this.addAuditEntry(actor.id, actor.fullName, actor.roleCode, 'COURIER_TYPE_ADDED', 'CourierType', typeName, `Ajout de la catégorie de courrier: ${typeName}`);
    }
  }

  static deleteCourierType(typeName: string): void {
    const list = this.getCourierTypes().filter(t => t !== typeName);
    this.setStored(STORAGE_KEY_TYPES, list);
    const actor = this.getCurrentUser();
    this.addAuditEntry(actor.id, actor.fullName, actor.roleCode, 'COURIER_TYPE_DELETED', 'CourierType', typeName, `Suppression de la catégorie de courrier: ${typeName}`);
  }

  // Configurable Document Types & Workflows
  static getDocumentTypeConfigs(): DocumentTypeConfig[] {
    return this.getStored<DocumentTypeConfig[]>(STORAGE_KEY_DOC_CONFIGS, INITIAL_DOCUMENT_TYPES);
  }

  static saveDocumentTypeConfig(config: DocumentTypeConfig): void {
    const list = this.getDocumentTypeConfigs();
    const index = list.findIndex(c => c.id === config.id);
    if (index >= 0) {
      list[index] = config;
    } else {
      list.push(config);
    }
    this.setStored(STORAGE_KEY_DOC_CONFIGS, list);
    // Sync with courier types list
    this.addCourierType(config.name);
    const actor = this.getCurrentUser();
    this.addAuditEntry(actor.id, actor.fullName, actor.roleCode, 'DOC_CONFIG_SAVED', 'DocumentTypeConfig', config.id, `Configuration du type de document "${config.name}" mise à jour`);
  }

  static deleteDocumentTypeConfig(configId: string): void {
    const list = this.getDocumentTypeConfigs();
    const target = list.find(c => c.id === configId);
    const filtered = list.filter(c => c.id !== configId);
    this.setStored(STORAGE_KEY_DOC_CONFIGS, filtered);
    if (target) {
      this.deleteCourierType(target.name);
      const actor = this.getCurrentUser();
      this.addAuditEntry(actor.id, actor.fullName, actor.roleCode, 'DOC_CONFIG_DELETED', 'DocumentTypeConfig', configId, `Suppression de la configuration du type de document "${target.name}"`);
    }
  }

  // Direct permissions setup
  static getDirectPermissions(userId: string): UserPermission[] {
    const all = this.getStored<Record<string, UserPermission[]>>(STORAGE_KEY_PERMISSIONS, {});
    return all[userId] || [];
  }

  static addDirectPermission(userId: string, permission: UserPermission): void {
    const currentUser = this.getCurrentUser();
    const all = this.getStored<Record<string, UserPermission[]>>(STORAGE_KEY_PERMISSIONS, {});
    const list = all[userId] || [];
    // Replace if code exists
    const updated = [...list.filter(p => p.permissionCode !== permission.permissionCode), permission];
    all[userId] = updated;
    this.setStored(STORAGE_KEY_PERMISSIONS, all);
    this.addAuditEntry(currentUser.id, currentUser.fullName, currentUser.roleCode, 'GRANT_PERMISSION', 'UserPermission', userId, `Permission direct ${permission.effect} [${permission.permissionCode}] accordée à ${userId}`);
  }

  static removeDirectPermission(userId: string, permissionCode: string): void {
    const currentUser = this.getCurrentUser();
    const all = this.getStored<Record<string, UserPermission[]>>(STORAGE_KEY_PERMISSIONS, {});
    const list = all[userId] || [];
    all[userId] = list.filter(p => p.permissionCode !== permissionCode);
    this.setStored(STORAGE_KEY_PERMISSIONS, all);
    this.addAuditEntry(currentUser.id, currentUser.fullName, currentUser.roleCode, 'REVOKE_PERMISSION', 'UserPermission', userId, `Permission direct [${permissionCode}] révoquée pour ${userId}`);
  }

  /** Délègue au moteur pur `can()` (DENY > ALLOW > rôle). */
  static hasPermission(user: UserProfile, permissionCode: string): boolean {
    const direct = [
      ...this.getDirectPermissions(user.id),
      ...(user.directPermissions ?? []),
    ];
    return can(user, permissionCode, direct);
  }

  // Couriers CRUD
  static getCouriers(): Courier[] {
    // En mode local, un registre absent ou vide est initialisé avec les exemples
    // de départ. Les courriers réellement saisis prennent ensuite le relais.
    if (typeof window !== 'undefined' && !localStorage.getItem(STORAGE_KEY_COURIERS_RESET)) {
      localStorage.removeItem(STORAGE_KEY_COURIERS);
      localStorage.setItem(STORAGE_KEY_COURIERS_RESET, 'done');
    }
    const stored = this.getStored<Courier[] | null>(STORAGE_KEY_COURIERS, null);
    return stored ?? INITIAL_COURIERS;
  }

  static getCourierById(id: string): Courier | undefined {
    return this.getCouriers().find(c => c.id === id);
  }

  static archiveCourier(courierId: string): Courier {
    const courier = this.getCourierById(courierId);
    if (!courier) throw new Error('Courrier introuvable');
    if (courier.status !== 'TERMINE') throw new Error('Seuls les courriers terminés peuvent être archivés');
    const now = new Date().toISOString();
    courier.status = 'ARCHIVE';
    courier.currentStep = 'Archivé manuellement';
    courier.closedAt = courier.closedAt ?? now;
    courier.updatedAt = now;
    this.saveCourier(courier);
    return courier;
  }

  static saveCourier(courier: Courier): void {
    const list = this.getCouriers();
    const index = list.findIndex(c => c.id === courier.id);
    if (index >= 0) {
      list[index] = courier;
    } else {
      list.unshift(courier);
    }
    this.setStored(STORAGE_KEY_COURIERS, list);
  }

  // Generate an independent annual sequence for incoming and outgoing mail.
  static generateInternalNumber(direction: Courier['direction'] = 'ENTRANT'): string {
    const year = new Date().getFullYear();
    const list = this.getCouriers();
    const highestNumber = list
      .filter((courier) => courier.direction === direction && courier.internalNumber.includes(String(year)))
      .map((courier) => {
        const currentFormat = courier.internalNumber.match(/N°\d{4}-(?:E)?(\d+)/);
        const legacyFormat = courier.internalNumber.match(/N°(\d+)(?:\/|$)/);
        return currentFormat
          ? Number(currentFormat[1])
          : legacyFormat
            ? Number(legacyFormat[1])
            : Number(courier.internalNumber.split('/')[1]);
      })
      .filter(Number.isFinite)
      .reduce((highest, value) => Math.max(highest, value), 0);
    const numStr = String(highestNumber + 1).padStart(4, '0');
    return direction === 'SORTANT'
      ? `N°${year}-${numStr}/DFM-MTFPDS`
      : `N°${year}-E${numStr}/DFM-MTFPDS`;
  }

  // Duplicate check for incoming mail
  static checkForDuplicate(sender: string, externalRef?: string, subject?: string): Courier | undefined {
    const couriers = this.getCouriers();
    return couriers.find(c => {
      if (externalRef && c.externalReference && c.externalReference.trim().toLowerCase() === externalRef.trim().toLowerCase()) {
        return true;
      }
      if (c.sender.toLowerCase().includes(sender.toLowerCase()) && subject && c.subject.toLowerCase().includes(subject.toLowerCase().substring(0, 15))) {
        return true;
      }
      return false;
    });
  }

  // Register Incoming Courier (Secrétariat)
  static registerIncomingCourier(data: {
    sender: string;
    externalReference?: string;
    receptionDate: string;
    documentDate: string;
    subject: string;
    courierType: string;
    priority: PriorityLevel;
    confidentiality: 'PUBLIC' | 'RESTREINT' | 'CONFIDENTIEL';
    fileName?: string;
  }): Courier {
    const currentUser = this.getCurrentUser();
    const internalNumber = this.generateInternalNumber();
    const now = new Date().toISOString();

    const newCourier: Courier = {
      id: `courier-${Date.now()}`,
      direction: 'ENTRANT',
      internalNumber,
      externalReference: data.externalReference || undefined,
      receptionDate: data.receptionDate,
      documentDate: data.documentDate,
      sender: data.sender,
      subject: data.subject,
      courierType: data.courierType,
      priority: data.priority,
      confidentiality: data.confidentiality,
      status: 'ENREGISTRE',
      registeredBy: currentUser.id,
      originUnitId: currentUser.unitId,
      currentStep: 'Enregistré - En attente de soumission',
      documents: data.fileName ? [
        {
          id: `doc-${Date.now()}`,
          courierId: `courier-${Date.now()}`,
          title: data.fileName,
          category: 'ORIGINAL',
          fileName: data.fileName,
          fileSize: 1024 * 750,
          mimeType: 'application/pdf',
          fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
          version: 1,
          uploadedAt: now,
        },
      ] : [],
      decisions: [],
      assignments: [],
      createdAt: now,
      updatedAt: now,
    };

    this.saveCourier(newCourier);
    this.addAuditEntry(
      currentUser.id,
      currentUser.fullName,
      currentUser.roleCode,
      'COURIER_REGISTERED',
      'Courier',
      newCourier.id,
      `Enregistrement du courrier N° ${internalNumber} de ${data.sender}`
    );

    emitAppNotification({
      title: 'Courrier enregistré',
      message: `N° ${internalNumber} — ${data.subject}`,
      tone: 'success',
      href: '/courriers-entrants',
    });

    return newCourier;
  }

  // Submit Courier to Directrice
  static submitToDirectrice(courierId: string): Courier {
    const courier = this.getCourierById(courierId);
    if (!courier) throw new Error('Courrier introuvable');
    if (courier.direction !== 'ENTRANT' || courier.status !== 'ENREGISTRE') {
      throw new Error('Seul un courrier enregistre et non transmis peut etre envoye a la Direction.');
    }

    const currentUser = this.getCurrentUser();
    courier.status = 'A_EXAMINER';
    courier.currentStep = 'Soumis à l\'examen de la Directrice';
    courier.updatedAt = new Date().toISOString();

    this.saveCourier(courier);
    this.addAuditEntry(
      currentUser.id,
      currentUser.fullName,
      currentUser.roleCode,
      'COURIER_SUBMITTED_FOR_REVIEW',
      'Courier',
      courier.id,
      `Transmission du courrier ${courier.internalNumber} à l'examen de la Directrice`
    );

    emitAppNotification({
      title: 'Soumis à l’examen',
      message: `Le courrier ${courier.internalNumber} est dans la boîte Direction.`,
      tone: 'info',
      href: '/a-examiner',
    });

    return courier;
  }

  // Directrice Decision & Imputation
  static recordDecision(
    courierId: string,
    decisionData: {
      decisionType: Decision['decisionType'];
      instructions: FicheInstructionCode[];
      assignedUnitIds: string[];
      priority: PriorityLevel;
      deadline?: string;
      observationDfm?: string;
      rejectionReason?: string;
      applySignature?: boolean;
    }
  ): Courier {
    const courier = this.getCourierById(courierId);
    if (!courier) throw new Error('Courrier introuvable');

    const currentUser = this.getCurrentUser();
    const now = new Date().toISOString();

    const newDecision: Decision = {
      id: `dec-${Date.now()}`,
      courierId,
      reviewedBy: currentUser.id,
      reviewerRole: currentUser.fullName,
      decisionType: decisionData.decisionType,
      instructions: decisionData.instructions,
      assignedUnitIds: decisionData.assignedUnitIds,
      priority: decisionData.priority,
      deadline: decisionData.deadline,
      observationDfm: decisionData.observationDfm,
      rejectionReason: decisionData.rejectionReason,
      createdAt: now,
    };

    courier.decisions.unshift(newDecision);
    courier.priority = decisionData.priority;
    if (decisionData.deadline) courier.deadline = decisionData.deadline;

    if (decisionData.decisionType === 'REJETE') {
      courier.status = 'REJETE';
      courier.currentStep = 'Rejeté par la Direction';
    } else if (decisionData.decisionType === 'CLASSER_DIRECTEMENT') {
      courier.status = 'TERMINE';
      courier.currentStep = 'Classé directement par la Direction';
      courier.closedAt = now;
    } else if (decisionData.decisionType === 'CORRECTION_REQUISE') {
      courier.status = 'RETOUR_SECRETARIAT';
      courier.currentStep = 'Retourné au Secrétariat pour correction';
    } else {
      courier.status = 'IMPUTE';
      courier.currentStep = 'Imputé - Transmis aux unités pour exécution';

      // Create Assignments
      const newAssignments: Assignment[] = decisionData.assignedUnitIds.map((unitId, index) => ({
        id: `ass-${Date.now()}-${index}`,
        courierId,
        decisionId: newDecision.id,
        unitId,
        isMainRecipient: index === 0,
        status: 'ASSIGNEE',
        assignedAt: now,
      }));

      courier.assignments.push(...newAssignments);
    }

    // Apply Signature if requested
    if (decisionData.applySignature && currentUser.hasActiveSignature && courier.documents.length > 0) {
      const origDoc = courier.documents[0];
      const signedDoc = {
        ...origDoc,
        id: `doc-signed-${Date.now()}`,
        category: 'VERSION_SIGNEE' as const,
        fileName: `SIGNE_${origDoc.fileName}`,
        version: origDoc.version + 1,
        signedBy: currentUser.fullName,
        signedAt: now,
        hash: `SHA256-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
        uploadedAt: now,
      };
      courier.documents.unshift(signedDoc);
    }

    courier.updatedAt = now;
    this.saveCourier(courier);

    this.addAuditEntry(
      currentUser.id,
      currentUser.fullName,
      currentUser.roleCode,
      'DECISION_RECORDED',
      'Courier',
      courier.id,
      `Décision ${decisionData.decisionType} enregistrée par ${currentUser.fullName} pour ${courier.internalNumber}`
    );

    emitAppNotification({
      title: 'Décision enregistrée',
      message: `${decisionData.decisionType} — ${courier.internalNumber}`,
      tone: 'success',
      href: '/affectations',
    });

    return courier;
  }

  static signOutgoingCourier(courierId: string, destination: 'SECRETARIAT' | 'UNITES', unitIds: string[] = []): Courier {
    const courier = this.getCourierById(courierId);
    if (!courier || courier.direction !== 'SORTANT') throw new Error('Courrier sortant introuvable');
    if (courier.status !== 'EN_ATTENTE_SIGNATURE') throw new Error('Ce courrier n’est pas en attente de signature.');
    if (destination === 'UNITES' && unitIds.length === 0) throw new Error('Sélectionnez au moins une unité destinataire.');

    const currentUser = this.getCurrentUser();
    const now = new Date().toISOString();
    const decisionId = `dec-sign-${Date.now()}`;
    courier.decisions.unshift({
      id: decisionId,
      courierId,
      reviewedBy: currentUser.id,
      reviewerRole: currentUser.roleCode,
      decisionType: 'VISER_SIGNER',
      instructions: [],
      assignedUnitIds: destination === 'UNITES' ? unitIds : [],
      priority: courier.priority,
      createdAt: now,
    });

    if (courier.documents[0]) {
      const original = courier.documents[0];
      courier.documents.unshift({
        ...original,
        id: `doc-signed-${Date.now()}`,
        title: `Signé — ${original.title}`,
        category: 'VERSION_SIGNEE',
        fileName: `SIGNE_${original.fileName}`,
        version: original.version + 1,
        signedBy: currentUser.fullName,
        signedAt: now,
        uploadedAt: now,
      });
    }

    if (destination === 'UNITES') {
      courier.assignments.push(...unitIds.map((unitId, index) => ({
        id: `ass-sign-${Date.now()}-${index}`,
        courierId,
        decisionId,
        unitId,
        isMainRecipient: index === 0,
        status: 'ASSIGNEE' as const,
        assignedAt: now,
      })));
    }

    courier.status = destination === 'SECRETARIAT' ? 'PRET_EXPEDITION' : 'TRANSMIS_UNITES';
    courier.currentStep = destination === 'SECRETARIAT'
      ? 'Signé par la Directrice — à expédier par le Secrétariat'
      : 'Signé par la Directrice — transmis aux unités';
    courier.updatedAt = now;
    this.saveCourier(courier);
    return courier;
  }

  /** Enregistre une approbation sans déplacer le courrier ni créer d'affectation. */
  static approveCourier(courierId: string): Courier {
    const courier = this.getCourierById(courierId);
    if (!courier) throw new Error('Courrier introuvable');

    const currentUser = this.getCurrentUser();
    const now = new Date().toISOString();
    courier.decisions.unshift({
      id: `dec-${Date.now()}`,
      courierId,
      reviewedBy: currentUser.id,
      reviewerRole: currentUser.fullName,
      decisionType: 'APPROUVE',
      instructions: [],
      assignedUnitIds: [],
      priority: courier.priority,
      createdAt: now,
    });
    courier.updatedAt = now;
    this.saveCourier(courier);
    this.addAuditEntry(
      currentUser.id,
      currentUser.fullName,
      currentUser.roleCode,
      'COURIER_APPROVED',
      'Courier',
      courier.id,
      `Courrier ${courier.internalNumber} approuvé par ${currentUser.fullName}`
    );
    return courier;
  }

  // Unit Acknowledge Assignment
  static acknowledgeAssignment(assignmentId: string, status: 'RECUE' | 'EN_COURS' | 'REJETEE_ERREUR', notes?: string): Courier {
    const couriers = this.getCouriers();
    let targetCourier: Courier | undefined;

    for (const c of couriers) {
      const ass = c.assignments.find(a => a.id === assignmentId);
      if (ass) {
        targetCourier = c;
        const currentUser = this.getCurrentUser();
        const now = new Date().toISOString();

        ass.status = status;
        ass.acknowledgedAt = now;
        ass.acknowledgedBy = currentUser.fullName;
        if (notes) ass.notes = notes;

        if (status === 'EN_COURS') {
          ass.instructionActions?.forEach((action) => {
            if (['POUR_INFORMATION', 'URGENT', 'POUR_ATTRIBUTION'].includes(action.instructionCode)) {
              action.status = 'EXECUTEE';
              action.result = 'Exécutée automatiquement lors de la prise en charge.';
              action.completedAt = now;
            }
          });
          c.status = 'EN_TRAITEMENT';
          c.currentStep = `En traitement dans l'unité ${ass.unitId}`;
        } else if (status === 'REJETEE_ERREUR') {
          c.currentStep = `Erreur d'affectation signalée par l'unité ${ass.unitId}`;
        }

        c.updatedAt = now;
        this.saveCourier(c);

        this.addAuditEntry(
          currentUser.id,
          currentUser.fullName,
          currentUser.roleCode,
          'ASSIGNMENT_ACKNOWLEDGED',
          'Assignment',
          assignmentId,
          `Prise en charge [${status}] par ${currentUser.fullName}`
        );

        emitAppNotification({
          title:
            status === 'REJETEE_ERREUR'
              ? 'Erreur d’affectation signalée'
              : 'Affectation prise en charge',
          message: `Courrier ${c.internalNumber}`,
          tone: status === 'REJETEE_ERREUR' ? 'warning' : 'success',
          href: '/affectations',
        });
        break;
      }
    }

    if (!targetCourier) throw new Error('Affectation introuvable');
    return targetCourier;
  }

  // Complete Processing Task in Unit
  static completeAssignment(assignmentId: string, notes: string, attachmentName?: string): Courier {
    const couriers = this.getCouriers();
    let targetCourier: Courier | undefined;

    for (const c of couriers) {
      const ass = c.assignments.find(a => a.id === assignmentId);
      if (ass) {
        targetCourier = c;
        const currentUser = this.getCurrentUser();
        const now = new Date().toISOString();

        ass.status = 'TERMINEE';
        ass.completedAt = now;
        ass.notes = notes;

        if (attachmentName) {
          c.documents.push({
            id: `doc-proof-${Date.now()}`,
            courierId: c.id,
            title: `Preuve_Traitement_${attachmentName}`,
            category: 'PREUVE',
            fileName: attachmentName,
            fileSize: 512000,
            mimeType: 'application/pdf',
            fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
            version: 1,
            uploadedAt: now,
          });
        }

        // Check if all main assignments completed
        const allCompleted = c.assignments.every(a => a.status === 'TERMINEE' || a.status === 'REJETEE_ERREUR');
        if (allCompleted) {
          c.status = 'ARCHIVE';
          c.currentStep = 'Archivé automatiquement après la fin des traitements';
          c.closedAt = now;
        }

        c.updatedAt = now;
        this.saveCourier(c);

        this.addAuditEntry(
          currentUser.id,
          currentUser.fullName,
          currentUser.roleCode,
          'ASSIGNMENT_COMPLETED',
          'Assignment',
          assignmentId,
          `Traitement finalisé par l'unité avec la note: ${notes}`
        );

        emitAppNotification({
          title: 'Traitement terminé',
          message: `Courrier ${c.internalNumber} — tâche clôturée.`,
          tone: 'success',
          href: '/affectations',
        });
        break;
      }
    }

    if (!targetCourier) throw new Error('Affectation introuvable');
    return targetCourier;
  }

  // Audit Log
  static getAuditLogs(): AuditLogEntry[] {
    return this.getStored<AuditLogEntry[]>(STORAGE_KEY_AUDIT, [
      {
        id: 'audit-001',
        actorId: 'user-secretaire',
        actorName: 'Mme Fatoumata TRAORÉ',
        actorRole: 'SECRETAIRE_COURRIER',
        action: 'COURIER_REGISTERED',
        resourceType: 'Courier',
        resourceId: 'courier-001',
        details: 'Enregistrement initial du courrier 2026/0003/DFM-MTFPDS',
        timestamp: '2026-07-26T09:15:00Z',
      },
      {
        id: 'audit-002',
        actorId: 'user-secretaire',
        actorName: 'Mme Fatoumata TRAORÉ',
        actorRole: 'SECRETAIRE_COURRIER',
        action: 'COURIER_SUBMITTED_FOR_REVIEW',
        resourceType: 'Courier',
        resourceId: 'courier-001',
        details: 'Soumission à l\'examen de Mme la Directrice DFM',
        timestamp: '2026-07-26T09:20:00Z',
      },
    ]);
  }

  static addAuditEntry(
    actorId: string,
    actorName: string,
    actorRole: string,
    action: string,
    resourceType: string,
    resourceId: string,
    details: string
  ): void {
    const logs = this.getAuditLogs();
    logs.unshift({
      id: `audit-${Date.now()}`,
      actorId,
      actorName,
      actorRole,
      action,
      resourceType,
      resourceId,
      details,
      timestamp: new Date().toISOString(),
    });
    this.setStored(STORAGE_KEY_AUDIT, logs);
  }

  // Organization Config
  static getOrgConfig(): OrgConfig {
    const stored = this.getStored<OrgConfig>(STORAGE_KEY_ORG, DEFAULT_ORG_CONFIG);
    return {
      ...stored,
      logoUrl: stored.logoUrl || DEFAULT_ORG_CONFIG.logoUrl,
    };
  }

  static saveOrgConfig(config: OrgConfig): OrgConfig {
    this.setStored(STORAGE_KEY_ORG, config);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('storage'));
    }
    return config;
  }
}
