export type QuickDateRangePreset = "all" | "this-month" | "30d" | "90d";

export interface DateRangeBounds {
  startDate: string;
  endDate: string;
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function createUtcCalendarDate(year: number, month: number, day: number): Date {
  const date = new Date(Date.UTC(2000, 0, 1));
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

function formatUtcIsoDate(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isValidIsoCalendarDate(
  value: string,
  minYear = 1900,
  maxYear = 2100
): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  if (
    year < minYear ||
    year > maxYear ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return false;
  }

  const utcDate = createUtcCalendarDate(year, month, day);
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

export function getTodayLocalISO(now: Date = new Date()): string {
  const year = String(now.getFullYear()).padStart(4, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function offsetIsoDateUTC(isoDate: string, deltaDays: number): string {
  if (!isValidIsoCalendarDate(isoDate, 1, 9999)) {
    throw new Error(`Invalid ISO calendar date: ${isoDate}`);
  }
  if (!Number.isFinite(deltaDays)) {
    throw new Error(`Invalid day offset: ${deltaDays}`);
  }

  const [year, month, day] = isoDate.split("-").map(Number);
  const utcDate = createUtcCalendarDate(year, month, day);
  utcDate.setUTCDate(utcDate.getUTCDate() + Math.trunc(deltaDays));
  return formatUtcIsoDate(utcDate);
}

export function getIsoMonthStart(isoDate: string): string {
  return `${getIsoMonthKey(isoDate)}-01`;
}

export function getIsoMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function resolveQuickDateRange(
  preset: QuickDateRangePreset,
  todayIso: string = getTodayLocalISO()
): DateRangeBounds {
  switch (preset) {
    case "all":
      return { startDate: "", endDate: "" };
    case "this-month":
      return { startDate: getIsoMonthStart(todayIso), endDate: todayIso };
    case "30d":
      return { startDate: offsetIsoDateUTC(todayIso, -29), endDate: todayIso };
    case "90d":
      return { startDate: offsetIsoDateUTC(todayIso, -89), endDate: todayIso };
  }
}
