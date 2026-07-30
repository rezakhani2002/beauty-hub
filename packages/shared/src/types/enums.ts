// ============================================
// BeautyHub — Shared Enumerations
// ============================================

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE'
}

/** User roles in the system */
export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  OWNER = 'OWNER',
  CLIENT = 'CLIENT',
  SPECIALIST = 'SPECIALIST',
  RECEPTIONIST = 'RECEPTIONIST',
}

/** Type of business tenant */
export enum TenantType {
  SALON = 'SALON',
  CLINIC = 'CLINIC',
}

/** Appointment lifecycle status */
export enum AppointmentStatus {
  PENDING = 'PENDING',                 // Awaiting receptionist/specialist approval
  CONFIRMED = 'CONFIRMED',             // Approved, scheduled
  IN_PROGRESS = 'IN_PROGRESS',         // Currently being serviced
  COMPLETED = 'COMPLETED',             // Service finished
  CANCELLED = 'CANCELLED',             // Cancelled by staff
  NO_SHOW = 'NO_SHOW',                 // Client did not show up
  CANCEL_REQUESTED = 'CANCEL_REQUESTED', // Client has requested cancellation; awaiting staff review
}

/** Payment method */
export enum PaymentMethod {
  CASH = 'CASH',
  CARD = 'CARD',
}

/** Day of week (Saturday-based for Iran) */
export enum DayOfWeek {
  SATURDAY = 0,
  SUNDAY = 1,
  MONDAY = 2,
  TUESDAY = 3,
  WEDNESDAY = 4,
  THURSDAY = 5,
  FRIDAY = 6,
}

/** Schedule override type */
export enum ScheduleOverrideType {
  DAY_OFF = 'DAY_OFF',
  CUSTOM_HOURS = 'CUSTOM_HOURS',
}

/** SMS message type */
export enum SmsType {
  OTP = 'OTP',
  REMINDER = 'REMINDER',
  POST_CARE = 'POST_CARE',
  BIRTHDAY = 'BIRTHDAY',
}

/** SMS delivery status */
export enum SmsStatus {
  QUEUED = 'QUEUED',
  SENT = 'SENT',
  FAILED = 'FAILED',
}
