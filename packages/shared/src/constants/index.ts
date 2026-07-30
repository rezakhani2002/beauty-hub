// ============================================
// BeautyHub — Shared Constants
// ============================================

/** Time slot duration in minutes */
export const SLOT_DURATION_MINUTES = 30;

/** OTP code length */
export const OTP_CODE_LENGTH = 5;

/** OTP expiration in seconds */
export const OTP_EXPIRATION_SECONDS = 120;

/** Maximum OTP verification attempts */
export const OTP_MAX_ATTEMPTS = 3;

/** Appointment reminder lead time in hours */
export const REMINDER_HOURS_BEFORE = 24;

/** Iranian phone number regex (starts with +989 or 09) */
export const IRAN_PHONE_REGEX = /^(\+98|0)9\d{9}$/;

/** Normalize Iranian phone to E.164 format (+989xxxxxxxxx) */
export function normalizeIranPhone(phone: string): string {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+98')) {
    return cleaned;
  }
  if (cleaned.startsWith('09')) {
    return '+98' + cleaned.slice(1);
  }
  if (cleaned.startsWith('9') && cleaned.length === 10) {
    return '+98' + cleaned;
  }
  return cleaned;
}

/** Validate Iranian phone number */
export function isValidIranPhone(phone: string): boolean {
  return IRAN_PHONE_REGEX.test(phone);
}

/** Pagination defaults */
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/** Iranian week starts on Saturday */
export const WEEK_START_DAY = 0; // Saturday

/** Currency label */
export const CURRENCY_LABEL = 'تومان';
export const CURRENCY_CODE = 'IRR';
