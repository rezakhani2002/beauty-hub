// ============================================
// BeautyHub — Shared Interfaces & DTOs
// ============================================

import {
  UserRole,
  TenantType,
  AppointmentStatus,
  PaymentMethod,
  DayOfWeek,
  ScheduleOverrideType,
  SmsType,
  SmsStatus,
} from './enums';

// ---- Auth DTOs ----

export interface SendOtpDto {
  phone: string; // E.164 format: +989xxxxxxxxx
}

export interface VerifyOtpDto {
  phone: string;
  code: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface RefreshTokenDto {
  refreshToken: string;
}

// ---- User ----

export interface UserProfile {
  id: string;
  phone: string;
  firstName: string | null;
  lastName: string | null;
  role: UserRole;
  isActive: boolean;
  tenantId: string | null;
  createdAt: string;
}

export interface CompleteProfileDto {
  firstName: string;
  lastName: string;
}

// ---- Tenant / Business ----

export interface CreateTenantDto {
  name: string;
  type: TenantType;
  phone: string;
  address: string;
  provinceId: number;
  cityId: number;
  districtId: number;
  neighborhoodId: number;
  description?: string;
}

export interface TenantProfile {
  id: string;
  name: string;
  slug: string;
  type: TenantType;
  phone: string;
  address: string;
  provinceId: number;
  cityId: number;
  districtId: number;
  neighborhoodId: number;
  description: string | null;
  logoUrl: string | null;
  isActive: boolean;
  isVerified: boolean;
  createdAt: string;
}

export interface TenantSearchParams {
  provinceId?: number;
  cityId?: number;
  districtId?: number;
  neighborhoodId?: number;
  type?: TenantType;
  query?: string;
  page?: number;
  limit?: number;
}

// ---- Location ----

export interface LocationItem {
  id: number;
  name: string;
}

// ---- Service Catalog ----

export interface CreateServiceCategoryDto {
  name: string;
  sortOrder?: number;
}

export interface CreateServiceDto {
  categoryId: string;
  name: string;
  description?: string;
  durationMinutes: number; // Must be multiple of 15
  price: number;
  postCareInstructions?: string;
}

export interface ServiceItem {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  price: number;
  isActive: boolean;
  postCareInstructions: string | null;
}

// ---- Specialist / Scheduling ----

export interface SpecialistInfo {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  bio: string | null;
  specialties: string[];
}

export interface WeeklyScheduleDto {
  dayOfWeek: DayOfWeek;
  startTime: string; // "HH:mm" format
  endTime: string;   // "HH:mm" format
  isActive: boolean;
}

export interface ScheduleOverrideDto {
  date: string; // "YYYY-MM-DD"
  type: ScheduleOverrideType;
  startTime?: string;
  endTime?: string;
  reason?: string;
}

export interface TimeSlot {
  startTime: string; // ISO datetime
  endTime: string;   // ISO datetime
  isAvailable: boolean;
}

// ---- Booking ----

export interface CreateAppointmentDto {
  specialistId: string;
  serviceIds: string[]; // One or more services (sequential)
  startTime: string;    // ISO datetime
  isWalkIn?: boolean;
  /** Required for walk-in clients (phone + firstName + lastName) */
  walkInClient?: {
    phone: string;
    firstName: string;
    lastName: string;
  };
  notes?: string;
}

export interface AppointmentDetail {
  id: string;
  tenantId: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  specialistId: string;
  specialistName: string;
  status: AppointmentStatus;
  startTime: string;
  endTime: string;
  totalPrice: number;
  totalDurationMinutes: number;
  isWalkIn: boolean;
  notes: string | null;
  services: AppointmentServiceItem[];
  createdAt: string;
}

export interface AppointmentServiceItem {
  serviceId: string;
  serviceName: string;
  price: number;
  durationMinutes: number;
  sortOrder: number;
}

export interface UpdateAppointmentStatusDto {
  status: AppointmentStatus;
  cancelReason?: string;
}

// ---- Payment ----

export interface CreatePaymentDto {
  appointmentId: string;
  amount: number;
  paymentMethod: PaymentMethod;
}

export interface PaymentDetail {
  id: string;
  appointmentId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paidAt: string;
}

export interface DailyReceiptsSummary {
  date: string;
  totalAmount: number;
  cashAmount: number;
  cardAmount: number;
  appointmentCount: number;
}

// ---- API Response Wrapper ----

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  statusCode: number;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
