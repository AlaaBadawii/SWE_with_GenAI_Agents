export type ExportTemplateId =
  | "tax-report"
  | "monthly-summary"
  | "category-analysis";

export interface ExportTemplate {
  id: ExportTemplateId;
  name: string;
  tagline: string;
  description: string;
  badge: string;
  accentColor: string;
  columns: string[];
  recommendedFormat: "CSV" | "JSON";
}

export type CloudServiceId =
  | "google-sheets"
  | "dropbox"
  | "onedrive"
  | "notion";

export type SyncStatus = "connected" | "syncing" | "disconnected" | "error";

export interface CloudIntegration {
  id: CloudServiceId;
  name: string;
  description: string;
  status: SyncStatus;
  accountEmail: string | null;
  targetPath: string;
  lastSyncedAt: string | null;
  autoSync: boolean;
}

export type ScheduleFrequency = "daily" | "weekly" | "monthly";

export type ScheduleDestination =
  | "google-sheets"
  | "dropbox"
  | "onedrive"
  | "email";

export interface BackupSchedule {
  id: string;
  name: string;
  templateId: ExportTemplateId;
  destination: ScheduleDestination;
  destinationDetail: string;
  frequency: ScheduleFrequency;
  timeOfDay: string; // HH:MM
  enabled: boolean;
  lastRunAt: string | null;
  nextRunLabel: string;
}

export type ShareExpiration = "24h" | "7d" | "30d" | "never";

export interface ShareLink {
  id: string;
  token: string;
  url: string;
  title: string;
  templateId: ExportTemplateId;
  createdAt: string;
  expiresIn: ShareExpiration;
  access: "public" | "passcode";
  passcode?: string;
  recordCount: number;
  totalAmount: number;
  views: number;
  revoked: boolean;
}

export type HistoryChannel =
  | "email"
  | "google-sheets"
  | "dropbox"
  | "onedrive"
  | "notion"
  | "share-link"
  | "schedule"
  | "download";

export type HistoryStatus = "completed" | "delivered" | "synced" | "processing";

export interface ExportHistoryItem {
  id: string;
  timestamp: string;
  templateId: ExportTemplateId;
  templateName: string;
  channel: HistoryChannel;
  destinationLabel: string;
  recordCount: number;
  totalAmount: number;
  fileSizeBytes: number;
  status: HistoryStatus;
  referenceUrl?: string;
}

export interface CloudExportState {
  integrations: CloudIntegration[];
  schedules: BackupSchedule[];
  shareLinks: ShareLink[];
  history: ExportHistoryItem[];
}
