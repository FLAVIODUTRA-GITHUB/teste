/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Helper to parse date strings of format "DD/MM", "DD/MM/YYYY" or ISO "YYYY-MM-DD" into a Date object for the current year (or 2026 as per our environment metadata)
export function parseDDMM(ddmm: string): Date {
  const currentYear = 2026; // Setting year as 2026 as specified in the environment metadata
  if (!ddmm) return new Date();

  const trimmed = ddmm.trim();
  
  // If it matches ISO format YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parts = trimmed.split("-");
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    return new Date(year, month, day);
  }

  const parts = trimmed.split(/[\/-]/);
  if (parts.length < 2) return new Date();

  // If the first part is a 4-digit year (YYYY/MM/DD)
  if (parts[0].length === 4) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2] || "1", 10);
    return new Date(year, month, day);
  }

  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // JS Month is 0-indexed
  const year = parts.length > 2 ? parseInt(parts[2], 10) : currentYear;
  const finalYear = year < 100 ? 2000 + year : year;

  return new Date(finalYear, month, day);
}

// Format Date object to "DD/MM"
export function formatDDMM(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}`;
}

// Returns the difference in days between two dates (date2 - date1)
export function differenceInDays(date1: Date, date2: Date): number {
  const d1 = new Date(date1.getFullYear(), date1.getMonth(), date1.getDate());
  const d2 = new Date(date2.getFullYear(), date2.getMonth(), date2.getDate());
  const diffTime = d2.getTime() - d1.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Generate serial numbers
export function generateProcessId(index: number): string {
  return `IMP-2026-${String(index).padStart(4, "0")}`;
}

export function generateProposalId(): string {
  const randNum = Math.floor(1000 + Math.random() * 9000);
  return `PROP-${randNum}`;
}

// Check if a date string in "DD/MM" is within 10 days before or on/after compared to an anchor date (default: 2026-07-15)
export function isWithin10DaysOfETA(etaStr: string, anchorDateStr: string = "2026-07-15"): boolean {
  if (!etaStr) return false;
  try {
    const etaDate = parseDDMM(etaStr);
    const anchorDate = new Date(anchorDateStr);
    
    // Days remaining = ETA - Anchor
    const diff = differenceInDays(anchorDate, etaDate);
    
    // "10 dias anteriores a data de chegada no destino" -> ETA is approaching, 10 or fewer days left, and ETA hasn't passed (or is recent)
    // E.g., if ETA is June 5, 2026 and anchor is May 31, 2026 -> diff is 5 days (red highlight)
    return diff >= 0 && diff <= 10;
  } catch (e) {
    return false;
  }
}

// Check if a date string is before the anchor date (default: 2026-07-15) indicating it's overdue
export function isOverdueETA(etaStr: string, anchorDateStr: string = "2026-07-15"): boolean {
  if (!etaStr) return false;
  try {
    const etaDate = parseDDMM(etaStr);
    const anchorDate = new Date(anchorDateStr);
    const diff = differenceInDays(anchorDate, etaDate);
    return diff < 0;
  } catch (e) {
    return false;
  }
}

// Check if a string contains a sequence of exactly 15 digits
export function isValidCeMercante(num: string | undefined | null): boolean {
  if (!num) return false;
  return /^\d{15}$/.test(num.trim());
}

