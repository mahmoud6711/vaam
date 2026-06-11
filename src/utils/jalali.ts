/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface JalaliDate {
  jy: number; // Jalali year
  jm: number; // Jalali month
  jd: number; // Jalali day
}

const MONTH_NAMES = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند"
];

// Gregorian to Jalali converter
export function g2j(gy: number, gm: number, gd: number): JalaliDate {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 335];
  let jy;
  if (gy > 1600) {
    jy = 979;
    gy -= 1600;
  } else {
    jy = 0;
    gy -= 621;
  }
  let gy2 = (gm > 2) ? (gy + 1) : gy;
  let g_day_no = 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) - 80 + gd + g_d_m[gm - 1];
  jy += 33 * Math.floor(g_day_no / 12053);
  g_day_no %= 12053;
  jy += 4 * Math.floor(g_day_no / 1461);
  g_day_no %= 1461;
  if (g_day_no >= 366) {
    jy += Math.floor((g_day_no - 1) / 365);
    g_day_no = (g_day_no - 1) % 365;
  }
  let jm = (g_day_no < 186) ? (1 + Math.floor(g_day_no / 31)) : (7 + Math.floor((g_day_no - 186) / 30));
  let jd = 1 + ((g_day_no < 186) ? (g_day_no % 31) : ((g_day_no - 186) % 30));
  return { jy, jm, jd };
}

// Jalali to Gregorian converter
export function j2g(jy: number, jm: number, jd: number): Date {
  const jy2 = jy - 979;
  let j_day_no = 365 * jy2 + Math.floor(jy2 / 33) * 8 + Math.floor((jy2 % 33 + 3) / 4);
  for (let i = 0; i < jm - 1; ++i) {
    j_day_no += (i < 6) ? 31 : 30;
  }
  j_day_no += jd - 1;
  let g_day_no = j_day_no + 79;
  let gy = 1600 + 400 * Math.floor(g_day_no / 146097);
  g_day_no %= 146097;
  let leap = true;
  if (g_day_no >= 36525) {
    g_day_no--;
    gy += 100 * Math.floor(g_day_no / 36524);
    g_day_no %= 36524;
    if (g_day_no >= 365) {
      g_day_no++;
    } else {
      leap = false;
    }
  }
  gy += 4 * Math.floor(g_day_no / 1461);
  g_day_no %= 1461;
  if (g_day_no >= 366) {
    leap = false;
    g_day_no--;
    gy += Math.floor(g_day_no / 365);
    g_day_no %= 365;
  }
  let i = 0;
  const g_d_m = [0, 31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  for (i = 1; i <= 12; i++) {
    if (g_day_no < g_d_m[i]) break;
    g_day_no -= g_d_m[i];
  }
  const gm = i;
  const gd = g_day_no + 1;
  return new Date(gy, gm - 1, gd);
}

// Get month name by index (1 to 12)
export function getMonthName(m: number): string {
  if (m < 1 || m > 12) return "";
  return MONTH_NAMES[m - 1];
}

// Get list of standard months
export function getMonthNamesList(): string[] {
  return MONTH_NAMES;
}

// Get current year and month list for selectors
export function getTodayJalali(): JalaliDate {
  const now = new Date();
  return g2j(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function getTodayJalaliStr(): string {
  const { jy, jm, jd } = getTodayJalali();
  return `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`;
}

// Format a date string or components to readable format "22 خرداد 1402"
export function formatJalaliReadable(dateStr: string): string {
  const parts = dateStr.split("/").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
  const [jy, jm, jd] = parts;
  return `${jd} ${getMonthName(jm)} ${jy}`;
}

// Shift dates by N months
export function addJalaliMonths(dateStr: string, monthsOffset: number): string {
  const parts = dateStr.split("/").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
  const [jy, jm, jd] = parts;
  
  let newM = jm + monthsOffset;
  let newY = jy;
  
  if (newM > 12) {
    newY += Math.floor((newM - 1) / 12);
    newM = ((newM - 1) % 12) + 1;
  } else if (newM < 1) {
    newY += Math.floor((newM - 12) / 12);
    newM = 12 + ((newM % 12) || -12) + 1; // standard modulo behavior for negative
  }
  
  // Cap day (esfand might be 29, second half is 30, first half is 31)
  let maxDays = 30;
  if (newM <= 6) maxDays = 31;
  else if (newM === 12) maxDays = 29; // safe estimation
  
  const newD = Math.min(jd, maxDays);
  return `${newY}/${String(newM).padStart(2, "0")}/${String(newD).padStart(2, "0")}`;
}

// Check if a solar date has passed compared to today
export function isDatePassed(dateStr: string): boolean {
  const parts = dateStr.split("/").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return false;
  const [jy, jm, jd] = parts;
  
  const dateG = j2g(jy, jm, jd);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  return dateG < today;
}

// Compare two jalali date strings, returns <0 if d1<d2, >0 if d1>d2, 0 if equal
export function compareJalaliDates(d1: string, d2: string): number {
  return d1.localeCompare(d2);
}

// Helper to check if a solar date falls in the same month of the same year
export function isSameJalaliMonth(dateStr1: string, dateStr2: string): boolean {
  const d1 = dateStr1.split("/");
  const d2 = dateStr2.split("/");
  if (d1.length < 2 || d2.length < 2) return false;
  return d1[0] === d2[0] && d1[1] === d2[1];
}

// Format number into localized currency format
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("fa-IR", { useGrouping: true }).format(amount);
}

// Convert English numbers to Persian digits for visual consistency
export function toPersianDigits(str: string | number): string {
  const persianDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return String(str).replace(/[0-9]/g, (w) => persianDigits[parseInt(w)]);
}
