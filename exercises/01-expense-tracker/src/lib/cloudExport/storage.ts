import type { CloudExportState } from "./types";

const CLOUD_STORAGE_KEY = "expense-tracker:v3:cloud-export";

export function createInitialCloudState(): CloudExportState {
  const twoDaysAgo = new Date(Date.now() - 2 * 86400_000).toISOString();
  const sixHoursAgo = new Date(Date.now() - 6 * 3600_000).toISOString();

  return {
    integrations: [
      {
        id: "google-sheets",
        name: "Google Sheets",
        description: "Push live expense tables directly into a Google Spreadsheet.",
        status: "connected",
        accountEmail: "workspace@ledgerflow.demo",
        targetPath: "LedgerFlow Expenses 2026 / Transactions",
        lastSyncedAt: sixHoursAgo,
        autoSync: true,
      },
      {
        id: "dropbox",
        name: "Dropbox",
        description: "Automatically archive CSV snapshots to your Dropbox vault.",
        status: "disconnected",
        accountEmail: null,
        targetPath: "/Apps/LedgerFlow/Backups",
        lastSyncedAt: null,
        autoSync: false,
      },
      {
        id: "onedrive",
        name: "Microsoft OneDrive",
        description: "Sync monthly tax and category reports to OneDrive for Business.",
        status: "disconnected",
        accountEmail: null,
        targetPath: "Documents/Finance/LedgerFlow",
        lastSyncedAt: null,
        autoSync: false,
      },
      {
        id: "notion",
        name: "Notion Workspace",
        description: "Publish expense rollups into a Notion finance database.",
        status: "disconnected",
        accountEmail: null,
        targetPath: "Finance Hub / Monthly Rollups",
        lastSyncedAt: null,
        autoSync: false,
      },
    ],
    schedules: [
      {
        id: "sched-monthly-tax",
        name: "End-of-Month Accountant Backup",
        templateId: "monthly-summary",
        destination: "google-sheets",
        destinationDetail: "LedgerFlow Expenses 2026",
        frequency: "monthly",
        timeOfDay: "09:00",
        enabled: true,
        lastRunAt: twoDaysAgo,
        nextRunLabel: "1st of next month at 09:00",
      },
    ],
    shareLinks: [],
    history: [
      {
        id: "hist-seed-1",
        timestamp: sixHoursAgo,
        templateId: "monthly-summary",
        templateName: "Monthly Summary",
        channel: "google-sheets",
        destinationLabel: "Google Sheets • LedgerFlow Expenses 2026",
        recordCount: 15,
        totalAmount: 1114.43,
        fileSizeBytes: 1420,
        status: "synced",
        referenceUrl: "https://docs.google.com/spreadsheets/d/demo-ledgerflow-2026",
      },
      {
        id: "hist-seed-2",
        timestamp: twoDaysAgo,
        templateId: "tax-report",
        templateName: "Tax Report",
        channel: "email",
        destinationLabel: "accountant@firm.example",
        recordCount: 15,
        totalAmount: 1114.43,
        fileSizeBytes: 2180,
        status: "delivered",
      },
    ],
  };
}

export function loadCloudState(): CloudExportState {
  if (typeof window === "undefined") {
    return createInitialCloudState();
  }
  try {
    const raw = window.localStorage.getItem(CLOUD_STORAGE_KEY);
    if (!raw) return createInitialCloudState();
    const parsed = JSON.parse(raw) as Partial<CloudExportState>;
    const defaults = createInitialCloudState();
    return {
      integrations: Array.isArray(parsed.integrations)
        ? parsed.integrations
        : defaults.integrations,
      schedules: Array.isArray(parsed.schedules)
        ? parsed.schedules
        : defaults.schedules,
      shareLinks: Array.isArray(parsed.shareLinks)
        ? parsed.shareLinks
        : defaults.shareLinks,
      history: Array.isArray(parsed.history) ? parsed.history : defaults.history,
    };
  } catch {
    return createInitialCloudState();
  }
}

export function saveCloudState(state: CloudExportState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CLOUD_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}
