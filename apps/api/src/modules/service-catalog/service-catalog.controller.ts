import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ServiceCatalogService } from './service-catalog.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole } from '@beautyhub/shared';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  IsNumber,
  IsBoolean,
  Min,
} from 'class-validator';

// ---- DTOs ----

class CreateServiceDto {
  @IsString() @IsNotEmpty()
  globalServiceId!: string;

  @IsOptional() @IsString()
  postCareInstructions?: string;
}

class UpdateServiceDto {
  @IsOptional() @IsBoolean()
  isActive?: boolean;

  @IsOptional() @IsString()
  postCareInstructions?: string;
}

@Controller('catalog')
export class ServiceCatalogController {
  constructor(private readonly catalogService: ServiceCatalogService) {}

  // ============================================
  // Global Services (For Autocomplete Dropdown)
  // ============================================

  @Get('global')
  @UseGuards(JwtAuthGuard)
  async getGlobalServices() {
    const data = await this.catalogService.getGlobalServices();
    return { success: true, data };
  }

  // ============================================
  // Tenant Services
  // ============================================

  @Post('services')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER)
  @HttpCode(HttpStatus.CREATED)
  async createService(
    @CurrentUser() user: { tenantId: string },
    @Body() body: CreateServiceDto,
  ) {
    const data = await this.catalogService.createService(user.tenantId, body);
    return { success: true, data };
  }

  @Get('services')
  @UseGuards(JwtAuthGuard)
  async listServices(
    @CurrentUser() user: { tenantId: string },
  ) {
    const data = await this.catalogService.listServices(user.tenantId);
    return { success: true, data };
  }

  @Get('services/:id')
  @UseGuards(JwtAuthGuard)
  async getService(
    @CurrentUser() user: { tenantId: string },
    @Param('id') id: string,
  ) {
    const data = await this.catalogService.getService(user.tenantId, id);
    return { success: true, data };
  }

  @Patch('services/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER)
  async updateService(
    @CurrentUser() user: { tenantId: string },
    @Param('id') id: string,
    @Body() body: UpdateServiceDto,
  ) {
    const data = await this.catalogService.updateService(user.tenantId, id, body);
    return { success: true, data };
  }

  @Delete('services/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER)
  async deleteService(
    @CurrentUser() user: { tenantId: string },
    @Param('id') id: string,
  ) {
    await this.catalogService.deleteService(user.tenantId, id);
    return { success: true, message: 'خدمت غیرفعال شد' };
  }

  // ============================================
  // Public: For client-facing pages
  // ============================================

  @Get('public/:tenantId')
  async listPublicServices(@Param('tenantId') tenantId: string) {
    const data = await this.catalogService.listPublicServices(tenantId);
    return { success: true, data };
  }
}
