import { Controller, Get, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ClientsService } from './clients.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { Roles } from '@/common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { UserRole } from '@beautyhub/shared';

@Controller('clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.RECEPTIONIST, UserRole.SPECIALIST)
  async getAllClients(
    @CurrentUser() user: { tenantId: string },
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const data = await this.clientsService.getAllClients(
      user.tenantId,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );
    return { success: true, data };
  }

  @Get('search')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.RECEPTIONIST, UserRole.SPECIALIST)
  async searchClients(
    @CurrentUser() user: { tenantId: string },
    @Query('phone') phone: string,
  ) {
    if (!phone || phone.length < 3) {
      return { success: true, data: [] };
    }
    const data = await this.clientsService.searchClients(user.tenantId, phone);
    return { success: true, data };
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.RECEPTIONIST, UserRole.SPECIALIST)
  async getClientProfile(
    @CurrentUser() user: { tenantId: string },
    @Param('id') id: string,
  ) {
    const data = await this.clientsService.getClientProfile(user.tenantId, id);
    return { success: true, data };
  }

  @Patch(':id/notes')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.RECEPTIONIST, UserRole.SPECIALIST)
  async updateNotes(
    @CurrentUser() user: { tenantId: string },
    @Param('id') id: string,
    @Body('notes') notes: string,
  ) {
    const data = await this.clientsService.updateNotes(user.tenantId, id, notes);
    return { success: true, message: 'یادداشت‌ها بروزرسانی شد', data };
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.RECEPTIONIST, UserRole.SPECIALIST)
  async updateClient(
    @CurrentUser() user: { tenantId: string },
    @Param('id') id: string,
    @Body() body: { firstName?: string; lastName?: string; phone?: string },
  ) {
    const data = await this.clientsService.updateClient(user.tenantId, id, body);
    return { success: true, message: 'اطلاعات مشتری بروزرسانی شد', data };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OWNER, UserRole.RECEPTIONIST, UserRole.SUPER_ADMIN)
  async deleteClient(
    @CurrentUser() user: { tenantId: string },
    @Param('id') id: string,
  ) {
    const data = await this.clientsService.deleteClient(user.tenantId, id);
    return { success: true, message: 'مشتری با موفقیت حذف شد', data };
  }
}
