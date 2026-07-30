import { Injectable, NestInterceptor, ExecutionContext, CallHandler, BadRequestException } from '@nestjs/common';
import { Observable } from 'rxjs';
import { UserRole } from '@beautyhub/shared';

export const TENANT_HEADER = 'x-tenant-id';

@Injectable()
export class TenantInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    
    let tenantId: string | null = null;

    // 1. If user is authenticated and belongs to a tenant (staff/manager), use their tenant ID
    if (user && user.tenantId && user.role !== UserRole.CLIENT && user.role !== UserRole.SUPER_ADMIN) {
      tenantId = user.tenantId;
    } 
    // 2. Otherwise (e.g. client booking, or public endpoint), read from header
    else {
      const headerTenant = request.headers[TENANT_HEADER];
      if (headerTenant) {
        tenantId = Array.isArray(headerTenant) ? headerTenant[0] : headerTenant;
      }
    }

    // Attach to request so controllers/services can use it
    request.tenantId = tenantId;

    return next.handle();
  }
}
