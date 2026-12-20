"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Cloud,
  Download,
  FileSpreadsheet,
  History,
  Link2,
  Loader2,
  Mail,
  Play,
  Plus,
  QrCode,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  EXPORT_TEMPLATES,
  generateTemplateOutput,
} from "@/lib/cloudExport/templates";
import type {
  CloudExportState,
  CloudServiceId,
  ExportTemplateId,
  ScheduleDestination,
  ScheduleFrequency,
  ShareExpiration,
  ShareLink,
} from "@/lib/cloudExport/types";
import { formatCurrency } from "@/lib/format";
import type { Expense } from "@/types/expense";
import { IntegrationsPanel } from "./IntegrationsPanel";
import { QrCodeCard } from "./QrCodeCard";

export type HubSection =
  | "templates"
  | "integrations"
  | "email"
  | "share"
  | "schedules"
  | "history";

interface CloudExportHubProps {
  isOpen: boolean;
  initialSection?: HubSection;
  expenses: Expense[];
  cloudState: CloudExportState;
  activeJobs: number;
  connectedCount: number;
  onClose: () => void;
  onDownloadTemplate: (templateId: ExportTemplateId) => void;
  onConnectIntegration: (
    id: CloudServiceId,
    email: string,
    targetPath?: string
  ) => Promise<void>;
  onDisconnectIntegration: (id: CloudServiceId) => void;
  onToggleAutoSync: (id: CloudServiceId) => void;
  onSyncIntegration: (
    id: CloudServiceId,
    templateId: ExportTemplateId,
    customTarget?: string
  ) => Promise<{ referenceUrl?: string }>;
  onSendEmail: (params: {
    recipients: string;
    subject: string;
    note: string;
    templateId: ExportTemplateId;
  }) => Promise<void>;
  onCreateShareLink: (params: {
    title: string;
    templateId: ExportTemplateId;
    expiresIn: ShareExpiration;
    access: "public" | "passcode";
    passcode?: string;
  }) => Promise<ShareLink>;
  onRevokeShareLink: (id: string) => void;
  onAddSchedule: (input: {
    name: string;
    templateId: ExportTemplateId;
    destination: ScheduleDestination;
    destinationDetail: string;
    frequency: ScheduleFrequency;
    timeOfDay: string;
  }) => void;
  onToggleSchedule: (id: string) => void;
  onDeleteSchedule: (id: string) => void;
  onRunScheduleNow: (id: string) => Promise<void>;
  onClearHistory: () => void;
  onNotify: (type: "success" | "info" | "error", message: string) => void;
}

function formatBytesShort(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function CloudExportHub({
  isOpen,
  initialSection = "templates",
  expenses,
  cloudState,
  activeJobs,
  connectedCount,
  onClose,
  onDownloadTemplate,
  onConnectIntegration,
  onDisconnectIntegration,
  onToggleAutoSync,
  onSyncIntegration,
  onSendEmail,
  onCreateShareLink,
  onRevokeShareLink,
  onAddSchedule,
  onToggleSchedule,
  onDeleteSchedule,
  onRunScheduleNow,
  onClearHistory,
  onNotify,
}: CloudExportHubProps) {
  const [section, setSection] = useState<HubSection>(initialSection);
  const [selectedTemplate, setSelectedTemplate] =
    useState<ExportTemplateId>("tax-report");

  // Email form state
  const [emailTo, setEmailTo] = useState("");
  const [emailSubject, setEmailSubject] = useState("LedgerFlow Expense Report");
  const [emailNote, setEmailNote] = useState(
    "Attached is the latest expense report generated from LedgerFlow."
  );
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSentBanner, setEmailSentBanner] = useState<string | null>(null);

  // Share link form state
  const [shareTitle, setShareTitle] = useState("Q4 Expense Snapshot");
  const [shareExpiry, setShareExpiry] = useState<ShareExpiration>("7d");
  const [shareAccess, setShareAccess] = useState<"public" | "passcode">("public");
  const [sharePasscode, setSharePasscode] = useState("2026");
  const [isCreatingLink, setIsCreatingLink] = useState(false);

  // Schedule form state
  const [schedName, setSchedName] = useState("Weekly Finance Sync");
  const [schedFreq, setSchedFreq] = useState<ScheduleFrequency>("weekly");
  const [schedTime, setSchedTime] = useState("08:30");
  const [schedDest, setSchedDest] =
    useState<ScheduleDestination>("google-sheets");
  const [schedDestDetail, setSchedDestDetail] = useState(
    "LedgerFlow Expenses 2026"
  );
  const [runningScheduleId, setRunningScheduleId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSection(initialSection);
      setEmailSentBanner(null);
      setEmailError(null);
    }
  }, [isOpen, initialSection]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const templatePreview = useMemo(
    () => generateTemplateOutput(selectedTemplate, expenses),
    [selectedTemplate, expenses]
  );

  if (!isOpen) return null;

  const activeTemplateObj =
    EXPORT_TEMPLATES.find((t) => t.id === selectedTemplate) ??
    EXPORT_TEMPLATES[0];

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = emailTo.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+/.test(trimmed.split(",")[0].trim())) {
      setEmailError("Enter a valid recipient email address.");
      return;
    }
    setEmailError(null);
    setIsSendingEmail(true);
    setEmailSentBanner(null);
    await onSendEmail({
      recipients: trimmed,
      subject: emailSubject.trim() || `${activeTemplateObj.name} — LedgerFlow`,
      note: emailNote.trim(),
      templateId: selectedTemplate,
    });
    setIsSendingEmail(false);
    setEmailSentBanner(`Delivered "${templatePreview.filename}" to ${trimmed}`);
  };

  const handleCreateShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingLink(true);
    await onCreateShareLink({
      title: shareTitle,
      templateId: selectedTemplate,
      expiresIn: shareExpiry,
      access: shareAccess,
      passcode: sharePasscode,
    });
    setIsCreatingLink(false);
  };

  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    onAddSchedule({
      name: schedName,
      templateId: selectedTemplate,
      destination: schedDest,
      destinationDetail: schedDestDetail,
      frequency: schedFreq,
      timeOfDay: schedTime,
    });
    onNotify("success", `Scheduled "${schedName}" (${schedFreq}).`);
  };

  const navItems: Array<{
    id: HubSection;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
  }> = [
    {
      id: "templates",
      label: "Export Templates",
      icon: <Sparkles className="h-4 w-4" />,
      badge: EXPORT_TEMPLATES.length,
    },
    {
      id: "integrations",
      label: "Cloud Integrations",
      icon: <Cloud className="h-4 w-4" />,
      badge: `${connectedCount}/${cloudState.integrations.length}`,
    },
    {
      id: "email",
      label: "Email Delivery",
      icon: <Mail className="h-4 w-4" />,
    },
    {
      id: "share",
      label: "Share & QR Links",
      icon: <QrCode className="h-4 w-4" />,
      badge: cloudState.shareLinks.filter((l) => !l.revoked).length || undefined,
    },
    {
      id: "schedules",
      label: "Auto-Backups",
      icon: <CalendarClock className="h-4 w-4" />,
      badge: cloudState.schedules.filter((s) => s.enabled).length || undefined,
    },
    {
      id: "history",
      label: "Export History",
      icon: <History className="h-4 w-4" />,
      badge: cloudState.history.length || undefined,
    },
  ];

  const totalVaultKb = (
    cloudState.history.reduce((s, h) => s + h.fileSizeBytes, 0) / 1024
  ).toFixed(1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-hub-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* SaaS Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="cloud-hub-title"
                  className="text-base font-bold tracking-tight text-slate-900 sm:text-lg"
                >
                  LedgerFlow Cloud Export & Sync Hub
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  {activeJobs > 0 ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin text-indigo-600" />
                      Processing {activeJobs} job{activeJobs > 1 ? "s" : ""}...
                    </>
                  ) : (
                    <>
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Cloud Connected
                    </>
                  )}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Templates, live cloud sync, scheduled backups, email delivery, and
                shareable QR snapshots.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
            aria-label="Close Cloud Export Hub"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body: Left SaaS Sidebar + Main View */}
        <div className="flex flex-1 flex-col overflow-hidden md:flex-row">
          {/* Sidebar */}
          <aside className="flex shrink-0 flex-row gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50/50 p-3 md:w-64 md:flex-col md:border-b-0 md:border-r">
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition md:w-full ${
                    active
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-200/60 hover:text-slate-900"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-slate-200/80 text-slate-700"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Cloud Storage Quota Widget (Desktop Sidebar Footer) */}
            <div className="mt-auto hidden rounded-2xl border border-slate-200 bg-white p-3.5 md:block">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-700">Cloud Vault</span>
                <span className="text-slate-500">{totalVaultKb} KB / 5 GB</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full w-4 rounded-full bg-indigo-600" />
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                {connectedCount} connected service
                {connectedCount === 1 ? "" : "s"} • {expenses.length} live
                expenses
              </p>
            </div>
          </aside>

          {/* Main Active View */}
          <div className="flex-1 overflow-y-auto p-6">
            {/* 1. TEMPLATES VIEW */}
            {section === "templates" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Purpose-Built Export Templates
                  </h3>
                  <p className="text-xs text-slate-500">
                    Choose a curated schema for accountants, executives, or
                    spending analysis, then download or route directly to a cloud
                    channel.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                  {EXPORT_TEMPLATES.map((tpl) => {
                    const selected = selectedTemplate === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setSelectedTemplate(tpl.id)}
                        className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                          selected
                            ? "border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-500/20"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-slate-900">
                              {tpl.name}
                            </span>
                            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                              {tpl.badge}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-medium text-indigo-600">
                            {tpl.tagline}
                          </p>
                          <p className="mt-1.5 text-xs text-slate-500">
                            {tpl.description}
                          </p>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-1 border-t border-slate-100 pt-2.5">
                          {tpl.columns.map((col) => (
                            <span
                              key={col}
                              className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                            >
                              {col}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Live Template Preview & Action Bar */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        Live Preview: {activeTemplateObj.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {templatePreview.rowCount} output rows •{" "}
                        {formatBytesShort(templatePreview.byteSize)} •{" "}
                        <code className="font-mono">{templatePreview.filename}</code>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={expenses.length === 0}
                        onClick={() => onDownloadTemplate(selectedTemplate)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => setSection("integrations")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        Send to Sheets
                      </button>
                      <button
                        type="button"
                        onClick={() => setSection("email")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Email Report
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          {templatePreview.previewHeaders.map((h) => (
                            <th key={h} className="whitespace-nowrap px-4 py-2">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {templatePreview.previewRows.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/60">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className="max-w-[220px] truncate whitespace-nowrap px-4 py-2 text-slate-700"
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 2. CLOUD INTEGRATIONS VIEW */}
            {section === "integrations" && (
              <IntegrationsPanel
                integrations={cloudState.integrations}
                expenses={expenses}
                selectedTemplate={selectedTemplate}
                onSelectTemplate={setSelectedTemplate}
                onConnect={onConnectIntegration}
                onDisconnect={onDisconnectIntegration}
                onToggleAutoSync={onToggleAutoSync}
                onSyncNow={onSyncIntegration}
              />
            )}

            {/* 3. EMAIL DELIVERY VIEW */}
            {section === "email" && (
              <div className="mx-auto max-w-2xl space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Email Expense Report
                  </h3>
                  <p className="text-xs text-slate-500">
                    Simulate sending a formatted report directly to your
                    accountant, partner, or team inbox via LedgerFlow Mail Relay.
                  </p>
                </div>

                <form
                  onSubmit={handleEmailSubmit}
                  className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"
                >
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Recipient Email(s) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={emailTo}
                      onChange={(e) => {
                        setEmailTo(e.target.value);
                        setEmailError(null);
                      }}
                      placeholder="accountant@firm.com, finance@company.com"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                    {emailError && (
                      <p className="mt-1 text-xs font-medium text-rose-600">
                        {emailError}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Report Template
                      </label>
                      <select
                        value={selectedTemplate}
                        onChange={(e) =>
                          setSelectedTemplate(e.target.value as ExportTemplateId)
                        }
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                      >
                        {EXPORT_TEMPLATES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.badge})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Subject Line
                      </label>
                      <input
                        type="text"
                        value={emailSubject}
                        onChange={(e) => setEmailSubject(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Message Body
                    </label>
                    <textarea
                      rows={3}
                      value={emailNote}
                      onChange={(e) => setEmailNote(e.target.value)}
                      className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {/* Attachment Badge */}
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                    <span className="font-medium text-slate-700">
                      Attachment:{" "}
                      <code className="font-mono font-semibold text-indigo-700">
                        {templatePreview.filename}
                      </code>
                    </span>
                    <span className="text-slate-500">
                      {expenses.length} expenses •{" "}
                      {formatBytesShort(templatePreview.byteSize)}
                    </span>
                  </div>

                  {emailSentBanner && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      {emailSentBanner}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isSendingEmail || expenses.length === 0}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {isSendingEmail ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Sending via Cloud Relay...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          Send Export Email
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* 4. SHARE & QR LINKS VIEW */}
            {section === "share" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Shareable Snapshot Links & QR Codes
                  </h3>
                  <p className="text-xs text-slate-500">
                    Publish a read-only snapshot link with expiration controls,
                    optional PIN protection, and an instant scannable QR code.
                  </p>
                </div>

                <form
                  onSubmit={handleCreateShare}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Snapshot Title
                    </label>
                    <input
                      type="text"
                      value={shareTitle}
                      onChange={(e) => setShareTitle(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Template
                    </label>
                    <select
                      value={selectedTemplate}
                      onChange={(e) =>
                        setSelectedTemplate(e.target.value as ExportTemplateId)
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                    >
                      {EXPORT_TEMPLATES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Expires
                    </label>
                    <select
                      value={shareExpiry}
                      onChange={(e) =>
                        setShareExpiry(e.target.value as ShareExpiration)
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="24h">24 hours</option>
                      <option value="7d">7 days</option>
                      <option value="30d">30 days</option>
                      <option value="never">Never</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Access Control
                    </label>
                    <div className="mt-1 flex gap-1.5">
                      <select
                        value={shareAccess}
                        onChange={(e) =>
                          setShareAccess(
                            e.target.value as "public" | "passcode"
                          )
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="public">Anyone w/ link</option>
                        <option value="passcode">PIN Protected</option>
                      </select>
                      {shareAccess === "passcode" && (
                        <input
                          type="text"
                          maxLength={6}
                          value={sharePasscode}
                          onChange={(e) => setSharePasscode(e.target.value)}
                          placeholder="PIN"
                          className="w-16 rounded-xl border border-slate-200 bg-white px-2 py-2 text-center font-mono text-xs text-slate-900"
                        />
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end sm:col-span-12">
                    <button
                      type="submit"
                      disabled={isCreatingLink || expenses.length === 0}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {isCreatingLink ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5" />
                      )}
                      Generate Share Link & QR Code
                    </button>
                  </div>
                </form>

                {cloudState.shareLinks.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center">
                    <QrCode className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-2 text-sm font-semibold text-slate-700">
                      No active share links yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Create your first read-only snapshot above to generate a
                      shareable URL and QR code.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cloudState.shareLinks.map((link) => (
                      <QrCodeCard
                        key={link.id}
                        link={link}
                        onCopy={() =>
                          onNotify("info", "Share link copied to clipboard.")
                        }
                        onRevoke={(id) => {
                          onRevokeShareLink(id);
                          onNotify("info", "Share link access revoked.");
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 5. AUTO-BACKUP SCHEDULES VIEW */}
            {section === "schedules" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Automatic Backup Schedules
                  </h3>
                  <p className="text-xs text-slate-500">
                    Automate recurring cloud exports on a daily, weekly, or
                    monthly cadence so your financial records are always backed
                    up.
                  </p>
                </div>

                {/* New Schedule Form */}
                <form
                  onSubmit={handleCreateSchedule}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Schedule Name
                    </label>
                    <input
                      type="text"
                      value={schedName}
                      onChange={(e) => setSchedName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Template
                    </label>
                    <select
                      value={selectedTemplate}
                      onChange={(e) =>
                        setSelectedTemplate(e.target.value as ExportTemplateId)
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                    >
                      {EXPORT_TEMPLATES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Frequency
                    </label>
                    <select
                      value={schedFreq}
                      onChange={(e) =>
                        setSchedFreq(e.target.value as ScheduleFrequency)
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Time (UTC)
                    </label>
                    <input
                      type="time"
                      value={schedTime}
                      onChange={(e) => setSchedTime(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Destination Service
                    </label>
                    <select
                      value={schedDest}
                      onChange={(e) =>
                        setSchedDest(e.target.value as ScheduleDestination)
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                    >
                      <option value="google-sheets">Google Sheets</option>
                      <option value="dropbox">Dropbox</option>
                      <option value="onedrive">Microsoft OneDrive</option>
                      <option value="email">Email Digest</option>
                    </select>
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Target Folder / Sheet / Email
                    </label>
                    <input
                      type="text"
                      value={schedDestDetail}
                      onChange={(e) => setSchedDestDetail(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                  <div className="flex items-end sm:col-span-3">
                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Schedule
                    </button>
                  </div>
                </form>

                {/* Active Schedules List */}
                <div className="space-y-3">
                  {cloudState.schedules.map((sched) => {
                    const isRunning = runningScheduleId === sched.id;
                    return (
                      <div
                        key={sched.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-semibold text-slate-900">
                              {sched.name}
                            </h4>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                sched.enabled
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {sched.enabled ? sched.frequency : "Paused"}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            {sched.destination} • {sched.destinationDetail} •
                            Next run: {sched.nextRunLabel}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isRunning || expenses.length === 0}
                            onClick={async () => {
                              setRunningScheduleId(sched.id);
                              await onRunScheduleNow(sched.id);
                              setRunningScheduleId(null);
                              onNotify(
                                "success",
                                `Executed backup "${sched.name}".`
                              );
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                          >
                            {isRunning ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Play className="h-3.5 w-3.5" />
                            )}
                            Run Now
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleSchedule(sched.id)}
                            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                          >
                            {sched.enabled ? "Pause" : "Resume"}
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteSchedule(sched.id)}
                            className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label={`Delete schedule ${sched.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 6. EXPORT HISTORY VIEW */}
            {section === "history" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Export & Sync Activity Log
                    </h3>
                    <p className="text-xs text-slate-500">
                      Audit trail of cloud syncs, email deliveries, share links,
                      scheduled runs, and local downloads.
                    </p>
                  </div>
                  {cloudState.history.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onClearHistory();
                        onNotify("info", "Cleared export history log.");
                      }}
                      className="text-xs font-medium text-rose-600 hover:underline"
                    >
                      Clear history
                    </button>
                  )}
                </div>

                {cloudState.history.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center">
                    <Clock className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-2 text-sm font-semibold text-slate-700">
                      No export activity yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Run a template download, cloud sync, or email export to
                      track it here.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <div className="divide-y divide-slate-100">
                      {cloudState.history.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50/70"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900">
                                {item.templateName}
                              </span>
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold capitalize text-emerald-700">
                                {item.status}
                              </span>
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium uppercase text-slate-600">
                                {item.channel}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-slate-600">
                              {item.destinationLabel}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {new Date(item.timestamp).toLocaleString()} •{" "}
                              {item.recordCount} records (
                              {formatCurrency(item.totalAmount)}) •{" "}
                              {formatBytesShort(item.fileSizeBytes)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => onDownloadTemplate(item.templateId)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Re-export
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
