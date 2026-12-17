import { DayOfWeek } from '../enums';

const IST_OFFSET_MINUTES = 330; // Asia/Kolkata is fixed UTC+05:30 (no DST)

/**
 * Converts a local date ("YYYY-MM-DD") and time ("HH:mm") in Asia/Kolkata (+05:30)
 * into a UTC Date instance.
 */
export function istLocalToUtcDate(dateStr: string, timeStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hour, minute] = timeStr.split(':').map(Number);
  const utcMs =
    Date.UTC(year, month - 1, day, hour, minute, 0, 0) -
    IST_OFFSET_MINUTES * 60_000;
  return new Date(utcMs);
}

/**
 * Converts a UTC Date into { dateStr: "YYYY-MM-DD", timeStr: "HH:mm", dayOfWeek }
 * in Asia/Kolkata (+05:30).
 */
export function utcToIstParts(utcDate: Date): {
  dateStr: string;
  timeStr: string;
  minutesFromMidnight: number;
  dayOfWeek: DayOfWeek;
} {
  const istMs = utcDate.getTime() + IST_OFFSET_MINUTES * 60_000;
  const d = new Date(istMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const hours = d.getUTCHours();
  const minutes = d.getUTCMinutes();
  const dayIdx = d.getUTCDay(); // 0 = Sun ... 6 = Sat

  const dayMap: DayOfWeek[] = [
    DayOfWeek.SUNDAY,
    DayOfWeek.MONDAY,
    DayOfWeek.TUESDAY,
    DayOfWeek.WEDNESDAY,
    DayOfWeek.THURSDAY,
    DayOfWeek.FRIDAY,
    DayOfWeek.SATURDAY,
  ];

  return {
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`,
    minutesFromMidnight: hours * 60 + minutes,
    dayOfWeek: dayMap[dayIdx],
  };
}

export function getDayOfWeekFromDateStr(dateStr: string): DayOfWeek {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const dayMap: DayOfWeek[] = [
    DayOfWeek.SUNDAY,
    DayOfWeek.MONDAY,
    DayOfWeek.TUESDAY,
    DayOfWeek.WEDNESDAY,
    DayOfWeek.THURSDAY,
    DayOfWeek.FRIDAY,
    DayOfWeek.SATURDAY,
  ];
  return dayMap[d.getUTCDay()];
}

export function timeStringToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTimeString(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getTodayIstDateString(now: Date = new Date()): string {
  return utcToIstParts(now).dateStr;
}
