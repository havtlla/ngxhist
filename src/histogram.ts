import type { Bucket } from "./args.ts";

export interface LogEntry {
  at: Date;
  status: string;
}

export interface HistogramRecord {
  bucket: string;
  status: string;
  count: number;
}

const MONTHS: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

const DATE_RE = /^(\d{2})\/([A-Z][a-z]{2})\/(\d{4}):(\d{2}):(\d{2}):(\d{2}) ([+-])(\d{2})(\d{2})$/;
const LINE_RE = /\[([^\]]+)\] "([^"]*)" (\d{3}) /;

export function parseNginxDate(raw: string): Date | null {
  const match = DATE_RE.exec(raw);
  if (!match) return null;
  const [, day, mon, year, hour, minute, second, sign, offHour, offMinute] = match;
  const month = MONTHS[mon];
  if (month === undefined) return null;
  const offset = (Number(offHour) * 60 + Number(offMinute)) * 60_000;
  const direction = sign === "+" ? 1 : -1;
  const utc = Date.UTC(
    Number(year),
    month,
    Number(day),
    Number(hour),
    Number(minute),
    Number(second),
  ) - direction * offset;
  const date = new Date(utc);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function bucketKey(at: Date, by: Bucket): string {
  const iso = at.toISOString();
  return by === "hour" ? `${iso.slice(0, 13)}:00Z` : `${iso.slice(0, 16)}Z`;
}

export function parseLogLine(line: string): LogEntry | null {
  const match = LINE_RE.exec(line);
  if (!match) return null;
  const at = parseNginxDate(match[1]);
  if (!at) return null;
  return { at, status: match[3] };
}

export class Histogram {
  buckets: Map<string, Map<string, number>>;

  constructor() {
    this.buckets = new Map();
  }

  addLine(line: string, by: Bucket): boolean {
    const entry = parseLogLine(line);
    if (!entry) return false;
    const key = bucketKey(entry.at, by);
    let statuses = this.buckets.get(key);
    if (!statuses) {
      statuses = new Map();
      this.buckets.set(key, statuses);
    }
    statuses.set(entry.status, (statuses.get(entry.status) ?? 0) + 1);
    return true;
  }

  records(): HistogramRecord[] {
    const out: HistogramRecord[] = [];
    for (const [bucket, statuses] of this.buckets) {
      for (const [status, count] of statuses) {
        out.push({ bucket, status, count });
      }
    }
    out.sort((a, b) => a.bucket.localeCompare(b.bucket) || a.status.localeCompare(b.status));
    return out;
  }
}
