import { DateRangePreset, DateRangeWindow } from "../../types/analytics";

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;
const MIN_CALENDAR_YEAR = 1900;
const MAX_CALENDAR_YEAR = 2100;

const SHORT_DATE_UTC_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
});

const SHORT_DATE_WITH_YEAR_UTC_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});

const SHORT_MONTH_UTC_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
});

const SHORT_MONTH_WITH_YEAR_UTC_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  year: "numeric",
});

export function isValidISODate(value: string): boolean {
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < MIN_CALENDAR_YEAR || year > MAX_CALENDAR_YEAR) return false;
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

export function parseISODateToUTC(isoDate: string): Date {
  const match = ISO_DATE_RE.exec(isoDate);
  if (!match) {
    throw new Error(`Invalid ISO date string: ${isoDate}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatUTCToISO(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLocalTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDaysISO(isoDate: string, days: number): string {
  const utc = parseISODateToUTC(isoDate);
  utc.setUTCDate(utc.getUTCDate() + days);
  return formatUTCToISO(utc);
}

export function diffDaysInclusive(startDate: string, endDate: string): number {
  const start = parseISODateToUTC(startDate).getTime();
  const end = parseISODateToUTC(endDate).getTime();
  if (end < start) return 0;
  return Math.round((end - start) / MS_PER_DAY) + 1;
}

export function getDayOfWeekUTC(isoDate: string): number {
  // 0 = Sunday, 6 = Saturday
  return parseISODateToUTC(isoDate).getUTCDay();
}

export function getWeekStartMondayISO(isoDate: string): string {
  const utc = parseISODateToUTC(isoDate);
  const day = utc.getUTCDay();
  const offsetToMonday = day === 0 ? -6 : 1 - day;
  utc.setUTCDate(utc.getUTCDate() + offsetToMonday);
  return formatUTCToISO(utc);
}

export function getMonthStartISO(isoDate: string): string {
  return `${isoDate.slice(0, 7)}-01`;
}

export function getMonthEndISO(year: number, monthIndexZeroBased: number): string {
  const lastDay = new Date(Date.UTC(year, monthIndexZeroBased + 1, 0));
  return formatUTCToISO(lastDay);
}

export function getMonthKeyISO(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function formatShortDateUTC(isoDate: string, includeYear = false): string {
  const utc = parseISODateToUTC(isoDate);
  return (includeYear
    ? SHORT_DATE_WITH_YEAR_UTC_FORMATTER
    : SHORT_DATE_UTC_FORMATTER
  ).format(utc);
}

export function formatMonthLabelUTC(
  year: number,
  monthIndexZeroBased: number,
  includeYear = false
): string {
  const utc = new Date(Date.UTC(year, monthIndexZeroBased, 1));
  return (includeYear
    ? SHORT_MONTH_WITH_YEAR_UTC_FORMATTER
    : SHORT_MONTH_UTC_FORMATTER
  ).format(utc);
}

export function formatDateRangeLabel(startDate: string, endDate: string): string {
  if (startDate === endDate) {
    return formatShortDateUTC(startDate, true);
  }
  const sameYear = startDate.slice(0, 4) === endDate.slice(0, 4);
  const startLabel = formatShortDateUTC(startDate, !sameYear);
  const endLabel = formatShortDateUTC(endDate, true);
  return `${startLabel} – ${endLabel}`;
}

export function buildDateRangeWindow(
  startDate: string,
  endDate: string
): DateRangeWindow {
  return {
    startDate,
    endDate,
    dayCount: diffDaysInclusive(startDate, endDate),
    label: formatDateRangeLabel(startDate, endDate),
  };
}

export function resolvePresetDateRange(
  preset: DateRangePreset,
  referenceDate: string
): { startDate: string; endDate: string } {
  const ref = parseISODateToUTC(referenceDate);
  const year = ref.getUTCFullYear();
  const month = ref.getUTCMonth();

  switch (preset) {
    case "7d":
      return {
        startDate: addDaysISO(referenceDate, -6),
        endDate: referenceDate,
      };
    case "30d":
      return {
        startDate: addDaysISO(referenceDate, -29),
        endDate: referenceDate,
      };
    case "this-month":
      return {
        startDate: `${year}-${String(month + 1).padStart(2, "0")}-01`,
        endDate: referenceDate,
      };
    case "last-month": {
      const prevMonthDate = new Date(Date.UTC(year, month - 1, 1));
      const py = prevMonthDate.getUTCFullYear();
      const pm = prevMonthDate.getUTCMonth();
      return {
        startDate: `${py}-${String(pm + 1).padStart(2, "0")}-01`,
        endDate: getMonthEndISO(py, pm),
      };
    }
    case "90d":
      return {
        startDate: addDaysISO(referenceDate, -89),
        endDate: referenceDate,
      };
    case "ytd":
      return {
        startDate: `${year}-01-01`,
        endDate: referenceDate,
      };
    case "all":
    case "custom":
    default:
      return { startDate: "", endDate: "" };
  }
}

export function resolvePreviousComparisonWindow(
  preset: DateRangePreset,
  currentWindow: DateRangeWindow
): { window: DateRangeWindow; basisLabel: string } {
  const startUTC = parseISODateToUTC(currentWindow.startDate);
  const endUTC = parseISODateToUTC(currentWindow.endDate);

  if (preset === "this-month") {
    const prevMonthStartUTC = new Date(
      Date.UTC(startUTC.getUTCFullYear(), startUTC.getUTCMonth() - 1, 1)
    );
    const py = prevMonthStartUTC.getUTCFullYear();
    const pm = prevMonthStartUTC.getUTCMonth();
    const prevMonthLastDay = new Date(Date.UTC(py, pm + 1, 0)).getUTCDate();
    const clampedEndDay = Math.min(endUTC.getUTCDate(), prevMonthLastDay);
    const prevEndUTC = new Date(Date.UTC(py, pm, clampedEndDay));

    return {
      window: buildDateRangeWindow(
        formatUTCToISO(prevMonthStartUTC),
        formatUTCToISO(prevEndUTC)
      ),
      basisLabel: "Month-to-date vs. same period last month",
    };
  }

  if (preset === "last-month") {
    const priorMonthStartUTC = new Date(
      Date.UTC(startUTC.getUTCFullYear(), startUTC.getUTCMonth() - 1, 1)
    );
    const py = priorMonthStartUTC.getUTCFullYear();
    const pm = priorMonthStartUTC.getUTCMonth();
    return {
      window: buildDateRangeWindow(
        formatUTCToISO(priorMonthStartUTC),
        getMonthEndISO(py, pm)
      ),
      basisLabel: "vs. prior calendar month",
    };
  }

  if (preset === "ytd") {
    const prevYear = startUTC.getUTCFullYear() - 1;
    const targetMonth = endUTC.getUTCMonth();
    const prevYearLastDay = new Date(
      Date.UTC(prevYear, targetMonth + 1, 0)
    ).getUTCDate();
    const clampedDay = Math.min(endUTC.getUTCDate(), prevYearLastDay);
    const prevEndUTC = new Date(Date.UTC(prevYear, targetMonth, clampedDay));

    return {
      window: buildDateRangeWindow(
        `${prevYear}-01-01`,
        formatUTCToISO(prevEndUTC)
      ),
      basisLabel: "Year-to-date vs. same period last year",
    };
  }

  const dayCount = Math.max(currentWindow.dayCount, 1);
  const prevEnd = addDaysISO(currentWindow.startDate, -1);
  const prevStart = addDaysISO(prevEnd, -(dayCount - 1));

  const basisLabel =
    dayCount === 1
      ? "vs. previous day"
      : `vs. previous ${dayCount} days`;

  return {
    window: buildDateRangeWindow(prevStart, prevEnd),
    basisLabel,
  };
}
