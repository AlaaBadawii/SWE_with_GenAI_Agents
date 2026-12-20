"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  ExternalLink,
  FileSpreadsheet,
  FolderSync,
  HardDrive,
  Layers,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { EXPORT_TEMPLATES } from "@/lib/cloudExport/templates";
import type {
  CloudIntegration,
  CloudServiceId,
  ExportTemplateId,
} from "@/lib/cloudExport/types";
import type { Expense } from "@/types/expense";

interface IntegrationsPanelProps {
  integrations: CloudIntegration[];
  expenses: Expense[];
  selectedTemplate: ExportTemplateId;
  onSelectTemplate: (id: ExportTemplateId) => void;
  onConnect: (
    id: CloudServiceId,
    email: string,
    targetPath?: string
  ) => Promise<void>;
  onDisconnect: (id: CloudServiceId) => void;
  onToggleAutoSync: (id: CloudServiceId) => void;
  onSyncNow: (
    id: CloudServiceId,
    templateId: ExportTemplateId,
    customTarget?: string
  ) => Promise<{ referenceUrl?: string }>;
}

function formatRelative(iso: string | null): string {
  if (!iso) return "Never synced";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

export function IntegrationsPanel({
  integrations,
  expenses,
  selectedTemplate,
  onSelectTemplate,
  onConnect,
  onDisconnect,
  onToggleAutoSync,
  onSyncNow,
}: IntegrationsPanelProps) {
  const [sheetName, setSheetName] = useState("LedgerFlow Expenses 2026");
  const [sheetTab, setSheetTab] = useState("Transactions");
  const [sheetMode, setSheetMode] = useState<"append" | "new">("append");
  const [lastSheetUrl, setLastSheetUrl] = useState<string | null>(null);
  const [connectingService, setConnectingService] = useState<CloudServiceId | null>(
    null
  );
  const [oauthEmail, setOauthEmail] = useState("you@company.com");

  const sheets = integrations.find((i) => i.id === "google-sheets");
  const otherServices = integrations.filter((i) => i.id !== "google-sheets");

  const handlePushSheets = async () => {
    const res = await onSyncNow(
      "google-sheets",
      selectedTemplate,
      `${sheetName.trim() || "LedgerFlow Expenses"} / ${sheetTab.trim() || "Sheet1"}`
    );
    if (res.referenceUrl) {
      setLastSheetUrl(res.referenceUrl);
    }
  };

  const renderServiceIcon = (id: CloudServiceId) => {
    switch (id) {
      case "dropbox":
        return <Cloud className="h-5 w-5 text-blue-600" />;
      case "onedrive":
        return <HardDrive className="h-5 w-5 text-sky-600" />;
      case "notion":
        return <Layers className="h-5 w-5 text-slate-800" />;
      default:
        return <FileSpreadsheet className="h-5 w-5 text-emerald-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Featured Google Sheets Live Integration Card */}
      {sheets && (
        <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-white to-white p-5 shadow-soft">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-900">
                    Google Sheets Live Sync
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      sheets.status === "connected"
                        ? "bg-emerald-100 text-emerald-800"
                        : sheets.status === "syncing"
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {sheets.status === "syncing" && (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    )}
                    {sheets.status === "connected" && (
                      <CheckCircle2 className="h-3 w-3" />
                    )}
                    {sheets.status === "connected"
                      ? `Connected • ${formatRelative(sheets.lastSyncedAt)}`
                      : sheets.status === "syncing"
                      ? "Syncing rows..."
                      : "Disconnected"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  {sheets.accountEmail
                    ? `Signed in as ${sheets.accountEmail}`
                    : "Connect your Google Workspace account to push expenses directly to Sheets."}
                </p>
              </div>
            </div>

            {sheets.status === "disconnected" ? (
              <button
                type="button"
                onClick={() => setConnectingService("google-sheets")}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                Connect Google Account
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onDisconnect("google-sheets")}
                className="text-xs font-medium text-slate-500 hover:text-rose-600"
              >
                Disconnect
              </button>
            )}
          </div>

          {sheets.status !== "disconnected" && (
            <div className="mt-4 space-y-4 border-t border-emerald-100 pt-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Spreadsheet Name
                  </label>
                  <input
                    type="text"
                    value={sheetName}
                    onChange={(e) => setSheetName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Worksheet Tab
                  </label>
                  <input
                    type="text"
                    value={sheetTab}
                    onChange={(e) => setSheetTab(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Template Schema
                  </label>
                  <select
                    value={selectedTemplate}
                    onChange={(e) =>
                      onSelectTemplate(e.target.value as ExportTemplateId)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    {EXPORT_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                    <input
                      type="radio"
                      name="sheetMode"
                      checked={sheetMode === "append"}
                      onChange={() => setSheetMode("append")}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    Append to existing
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                    <input
                      type="radio"
                      name="sheetMode"
                      checked={sheetMode === "new"}
                      onChange={() => setSheetMode("new")}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    Create new spreadsheet
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={sheets.autoSync}
                      onChange={() => onToggleAutoSync("google-sheets")}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    Auto-sync new expenses
                  </label>
                </div>

                <button
                  type="button"
                  disabled={sheets.status === "syncing" || expenses.length === 0}
                  onClick={handlePushSheets}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  {sheets.status === "syncing" ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Pushing {expenses.length} rows...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-3.5 w-3.5" />
                      Push {expenses.length} Rows to Sheets
                    </>
                  )}
                </button>
              </div>

              {lastSheetUrl && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs text-emerald-800">
                  <span className="truncate font-medium">
                    Synced to spreadsheet: <code className="font-mono">{lastSheetUrl}</code>
                  </span>
                  <span className="ml-2 inline-flex shrink-0 items-center gap-1 font-semibold">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Simulated Sheet
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Simulated OAuth Connect Mini-Dialog */}
      {connectingService && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4">
          <p className="text-xs font-semibold text-indigo-900">
            Simulated OAuth Authorization —{" "}
            {integrations.find((i) => i.id === connectingService)?.name}
          </p>
          <p className="mt-0.5 text-xs text-indigo-700">
            Enter a workspace email to authorize cloud sync permissions (read/write
            exports folder).
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              type="email"
              value={oauthEmail}
              onChange={(e) => setOauthEmail(e.target.value)}
              placeholder="you@company.com"
              className="flex-1 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={async () => {
                const target = connectingService;
                setConnectingService(null);
                await onConnect(target, oauthEmail);
              }}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Authorize & Connect
            </button>
            <button
              type="button"
              onClick={() => setConnectingService(null)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Cloud Storage & Workspace Integrations Grid */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Cloud Storage & Connected Workspaces
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          {otherServices.map((service) => {
            const isConnected = service.status === "connected";
            const isSyncing = service.status === "syncing";

            return (
              <div
                key={service.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-soft"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
                      {renderServiceIcon(service.id)}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isSyncing
                          ? "bg-indigo-50 text-indigo-700"
                          : isConnected
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {isSyncing ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : isConnected ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <CloudOff className="h-3 w-3" />
                      )}
                      {isSyncing
                        ? "Syncing"
                        : isConnected
                        ? "Connected"
                        : "Not connected"}
                    </span>
                  </div>

                  <h4 className="mt-3 text-sm font-semibold text-slate-900">
                    {service.name}
                  </h4>
                  <p className="mt-1 text-xs text-slate-500">
                    {service.description}
                  </p>

                  <div className="mt-3 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-700">Path:</span>{" "}
                    <code className="font-mono">{service.targetPath}</code>
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  {isConnected || isSyncing ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>{formatRelative(service.lastSyncedAt)}</span>
                        <label className="inline-flex cursor-pointer items-center gap-1 font-medium text-slate-700">
                          <input
                            type="checkbox"
                            checked={service.autoSync}
                            onChange={() => onToggleAutoSync(service.id)}
                            className="rounded border-slate-300 text-indigo-600"
                          />
                          Auto-sync
                        </label>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isSyncing || expenses.length === 0}
                          onClick={() => onSyncNow(service.id, selectedTemplate)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                        >
                          {isSyncing ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <FolderSync className="h-3.5 w-3.5" />
                          )}
                          Sync Now
                        </button>
                        <button
                          type="button"
                          onClick={() => onDisconnect(service.id)}
                          className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          Unlink
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConnectingService(service.id)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      Connect {service.name}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
