"use client";

import { useCallback, useEffect, useState } from "react";
import { loadCloudState, saveCloudState } from "@/lib/cloudExport/storage";
import {
  EXPORT_TEMPLATES,
  generateTemplateOutput,
  triggerCsvDownload,
} from "@/lib/cloudExport/templates";
import type {
  BackupSchedule,
  CloudExportState,
  CloudServiceId,
  ExportHistoryItem,
  ExportTemplateId,
  ScheduleDestination,
  ScheduleFrequency,
  ShareExpiration,
  ShareLink,
} from "@/lib/cloudExport/types";
import type { Expense } from "@/types/expense";

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getTemplateName(templateId: ExportTemplateId): string {
  return (
    EXPORT_TEMPLATES.find((t) => t.id === templateId)?.name ?? "Expense Report"
  );
}

function getNextRunLabel(frequency: ScheduleFrequency, timeOfDay: string): string {
  if (frequency === "daily") return `Tomorrow at ${timeOfDay}`;
  if (frequency === "weekly") return `Every Monday at ${timeOfDay}`;
  return `1st of next month at ${timeOfDay}`;
}

export function useCloudExport() {
  const [state, setState] = useState<CloudExportState>(() => loadCloudState());
  const [activeJobs, setActiveJobs] = useState(0);

  useEffect(() => {
    setState(loadCloudState());
  }, []);

  const updateState = useCallback(
    (updater: (prev: CloudExportState) => CloudExportState) => {
      setState((prev) => {
        const next = updater(prev);
        saveCloudState(next);
        return next;
      });
    },
    []
  );

  const appendHistory = useCallback(
    (item: ExportHistoryItem) => {
      updateState((prev) => ({
        ...prev,
        history: [item, ...prev.history].slice(0, 40),
      }));
    },
    [updateState]
  );

  const downloadTemplate = useCallback(
    (templateId: ExportTemplateId, expenses: Expense[]) => {
      const output = generateTemplateOutput(templateId, expenses);
      const totalAmount = expenses.reduce((s, e) => s + e.amount, 0);
      triggerCsvDownload(output.csv, output.filename);

      appendHistory({
        id: makeId("hist"),
        timestamp: new Date().toISOString(),
        templateId,
        templateName: getTemplateName(templateId),
        channel: "download",
        destinationLabel: `Local CSV • ${output.filename}`,
        recordCount: expenses.length,
        totalAmount,
        fileSizeBytes: output.byteSize,
        status: "completed",
      });

      return output;
    },
    [appendHistory]
  );

  const connectIntegration = useCallback(
    async (
      serviceId: CloudServiceId,
      accountEmail: string,
      targetPath?: string
    ) => {
      setActiveJobs((n) => n + 1);
      updateState((prev) => ({
        ...prev,
        integrations: prev.integrations.map((i) =>
          i.id === serviceId ? { ...i, status: "syncing" } : i
        ),
      }));

      await new Promise((r) => window.setTimeout(r, 750));

      updateState((prev) => ({
        ...prev,
        integrations: prev.integrations.map((i) =>
          i.id === serviceId
            ? {
                ...i,
                status: "connected",
                accountEmail: accountEmail.trim() || "workspace@ledgerflow.demo",
                targetPath: targetPath?.trim() || i.targetPath,
                lastSyncedAt: new Date().toISOString(),
              }
            : i
        ),
      }));
      setActiveJobs((n) => Math.max(0, n - 1));
    },
    [updateState]
  );

  const disconnectIntegration = useCallback(
    (serviceId: CloudServiceId) => {
      updateState((prev) => ({
        ...prev,
        integrations: prev.integrations.map((i) =>
          i.id === serviceId
            ? {
                ...i,
                status: "disconnected",
                accountEmail: null,
                autoSync: false,
              }
            : i
        ),
      }));
    },
    [updateState]
  );

  const toggleAutoSync = useCallback(
    (serviceId: CloudServiceId) => {
      updateState((prev) => ({
        ...prev,
        integrations: prev.integrations.map((i) =>
          i.id === serviceId ? { ...i, autoSync: !i.autoSync } : i
        ),
      }));
    },
    [updateState]
  );

  const syncIntegration = useCallback(
    async (
      serviceId: CloudServiceId,
      templateId: ExportTemplateId,
      expenses: Expense[],
      customTarget?: string
    ) => {
      setActiveJobs((n) => n + 1);
      const output = generateTemplateOutput(templateId, expenses);
      const totalAmount = expenses.reduce((s, e) => s + e.amount, 0);

      updateState((prev) => ({
        ...prev,
        integrations: prev.integrations.map((i) =>
          i.id === serviceId ? { ...i, status: "syncing" } : i
        ),
      }));

      await new Promise((r) => window.setTimeout(r, 950));

      const now = new Date().toISOString();
      let serviceName = "Cloud Service";
      let resolvedTarget = customTarget ?? "";

      updateState((prev) => ({
        ...prev,
        integrations: prev.integrations.map((i) => {
          if (i.id !== serviceId) return i;
          serviceName = i.name;
          resolvedTarget = customTarget?.trim() || i.targetPath;
          return {
            ...i,
            status: "connected",
            targetPath: resolvedTarget,
            lastSyncedAt: now,
          };
        }),
      }));

      const referenceUrl =
        serviceId === "google-sheets"
          ? `https://docs.google.com/spreadsheets/d/demo-${Math.random()
              .toString(36)
              .slice(2, 10)}`
          : undefined;

      appendHistory({
        id: makeId("hist"),
        timestamp: now,
        templateId,
        templateName: getTemplateName(templateId),
        channel: serviceId,
        destinationLabel: `${serviceName} • ${resolvedTarget}`,
        recordCount: expenses.length,
        totalAmount,
        fileSizeBytes: output.byteSize,
        status: "synced",
        referenceUrl,
      });

      setActiveJobs((n) => Math.max(0, n - 1));
      return { serviceName, target: resolvedTarget, referenceUrl, output };
    },
    [appendHistory, updateState]
  );

  const sendEmailExport = useCallback(
    async (params: {
      recipients: string;
      subject: string;
      note: string;
      templateId: ExportTemplateId;
      expenses: Expense[];
    }) => {
      setActiveJobs((n) => n + 1);
      const output = generateTemplateOutput(params.templateId, params.expenses);
      const totalAmount = params.expenses.reduce((s, e) => s + e.amount, 0);

      await new Promise((r) => window.setTimeout(r, 850));

      appendHistory({
        id: makeId("hist"),
        timestamp: new Date().toISOString(),
        templateId: params.templateId,
        templateName: getTemplateName(params.templateId),
        channel: "email",
        destinationLabel: params.recipients.trim(),
        recordCount: params.expenses.length,
        totalAmount,
        fileSizeBytes: output.byteSize,
        status: "delivered",
      });

      setActiveJobs((n) => Math.max(0, n - 1));
      return { filename: output.filename, recipients: params.recipients.trim() };
    },
    [appendHistory]
  );

  const createShareLink = useCallback(
    async (params: {
      title: string;
      templateId: ExportTemplateId;
      expiresIn: ShareExpiration;
      access: "public" | "passcode";
      passcode?: string;
      expenses: Expense[];
    }): Promise<ShareLink> => {
      setActiveJobs((n) => n + 1);
      const output = generateTemplateOutput(params.templateId, params.expenses);
      const totalAmount = params.expenses.reduce((s, e) => s + e.amount, 0);

      await new Promise((r) => window.setTimeout(r, 500));

      const token = Math.random().toString(36).slice(2, 10);
      const link: ShareLink = {
        id: makeId("share"),
        token,
        url: `https://share.ledgerflow.app/s/${token}`,
        title: params.title.trim() || `${getTemplateName(params.templateId)} Snapshot`,
        templateId: params.templateId,
        createdAt: new Date().toISOString(),
        expiresIn: params.expiresIn,
        access: params.access,
        passcode: params.access === "passcode" ? params.passcode : undefined,
        recordCount: params.expenses.length,
        totalAmount,
        views: 1,
        revoked: false,
      };

      updateState((prev) => ({
        ...prev,
        shareLinks: [link, ...prev.shareLinks],
      }));

      appendHistory({
        id: makeId("hist"),
        timestamp: link.createdAt,
        templateId: params.templateId,
        templateName: getTemplateName(params.templateId),
        channel: "share-link",
        destinationLabel: `Share Link • ${link.title}`,
        recordCount: params.expenses.length,
        totalAmount,
        fileSizeBytes: output.byteSize,
        status: "completed",
        referenceUrl: link.url,
      });

      setActiveJobs((n) => Math.max(0, n - 1));
      return link;
    },
    [appendHistory, updateState]
  );

  const revokeShareLink = useCallback(
    (linkId: string) => {
      updateState((prev) => ({
        ...prev,
        shareLinks: prev.shareLinks.map((l) =>
          l.id === linkId ? { ...l, revoked: true } : l
        ),
      }));
    },
    [updateState]
  );

  const addSchedule = useCallback(
    (input: {
      name: string;
      templateId: ExportTemplateId;
      destination: ScheduleDestination;
      destinationDetail: string;
      frequency: ScheduleFrequency;
      timeOfDay: string;
    }) => {
      const schedule: BackupSchedule = {
        id: makeId("sched"),
        name: input.name.trim() || `${getTemplateName(input.templateId)} Backup`,
        templateId: input.templateId,
        destination: input.destination,
        destinationDetail: input.destinationDetail.trim() || "Default destination",
        frequency: input.frequency,
        timeOfDay: input.timeOfDay,
        enabled: true,
        lastRunAt: null,
        nextRunLabel: getNextRunLabel(input.frequency, input.timeOfDay),
      };

      updateState((prev) => ({
        ...prev,
        schedules: [schedule, ...prev.schedules],
      }));
      return schedule;
    },
    [updateState]
  );

  const toggleSchedule = useCallback(
    (scheduleId: string) => {
      updateState((prev) => ({
        ...prev,
        schedules: prev.schedules.map((s) =>
          s.id === scheduleId ? { ...s, enabled: !s.enabled } : s
        ),
      }));
    },
    [updateState]
  );

  const deleteSchedule = useCallback(
    (scheduleId: string) => {
      updateState((prev) => ({
        ...prev,
        schedules: prev.schedules.filter((s) => s.id !== scheduleId),
      }));
    },
    [updateState]
  );

  const runScheduleNow = useCallback(
    async (scheduleId: string, expenses: Expense[]) => {
      const target = state.schedules.find((s) => s.id === scheduleId);
      if (!target) return;

      setActiveJobs((n) => n + 1);
      const output = generateTemplateOutput(target.templateId, expenses);
      const totalAmount = expenses.reduce((s, e) => s + e.amount, 0);

      await new Promise((r) => window.setTimeout(r, 750));

      const now = new Date().toISOString();
      updateState((prev) => ({
        ...prev,
        schedules: prev.schedules.map((s) =>
          s.id === scheduleId ? { ...s, lastRunAt: now } : s
        ),
      }));

      appendHistory({
        id: makeId("hist"),
        timestamp: now,
        templateId: target.templateId,
        templateName: getTemplateName(target.templateId),
        channel: "schedule",
        destinationLabel: `Scheduled (${target.destination}) • ${target.destinationDetail}`,
        recordCount: expenses.length,
        totalAmount,
        fileSizeBytes: output.byteSize,
        status: "synced",
      });

      setActiveJobs((n) => Math.max(0, n - 1));
    },
    [appendHistory, state.schedules, updateState]
  );

  const clearHistory = useCallback(() => {
    updateState((prev) => ({ ...prev, history: [] }));
  }, [updateState]);

  const connectedCount = state.integrations.filter(
    (i) => i.status === "connected" || i.status === "syncing"
  ).length;
  const activeSchedulesCount = state.schedules.filter((s) => s.enabled).length;

  return {
    state,
    activeJobs,
    connectedCount,
    activeSchedulesCount,
    downloadTemplate,
    connectIntegration,
    disconnectIntegration,
    toggleAutoSync,
    syncIntegration,
    sendEmailExport,
    createShareLink,
    revokeShareLink,
    addSchedule,
    toggleSchedule,
    deleteSchedule,
    runScheduleNow,
    clearHistory,
  };
}
