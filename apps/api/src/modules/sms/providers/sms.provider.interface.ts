export interface ISmsProvider {
  sendOtp(phone: string, code: string): Promise<boolean>;
  sendReminder(phone: string, templateData: Record<string, any>): Promise<boolean>;
  sendPostCare(phone: string, templateData: Record<string, any>): Promise<boolean>;
}
