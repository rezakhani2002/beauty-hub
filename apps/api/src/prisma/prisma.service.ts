import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    super({
      log:
        process.env.NODE_ENV === 'development'
          ? ['query', 'info', 'warn', 'error']
          : ['error'],
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  /**
   * Creates a tenant-scoped Prisma client extension.
   * All queries through this client automatically filter by tenantId.
   * This is the primary mechanism for multi-tenant data isolation.
   */
  forTenant(tenantId: string) {
    return this.$extends({
      query: {
        $allModels: {
          async findMany({ args, query }: any) {
            args.where = { ...args.where, tenantId };
            return query(args);
          },
          async findFirst({ args, query }: any) {
            args.where = { ...args.where, tenantId };
            return query(args);
          },
          async findUnique({ args, query }: any) {
            // findUnique doesn't support additional where clauses easily,
            // so we add a post-query check
            const result = await query(args);
            if (result && (result as any).tenantId !== tenantId) {
              return null; // Block cross-tenant access
            }
            return result;
          },
          async create({ args, query }: any) {
            args.data = { ...args.data, tenantId };
            return query(args);
          },
          async update({ args, query }: any) {
            args.where = { ...args.where, tenantId };
            return query(args);
          },
          async delete({ args, query }: any) {
            args.where = { ...args.where, tenantId };
            return query(args);
          },
          async count({ args, query }: any) {
            args.where = { ...args.where, tenantId };
            return query(args);
          },
        },
      },
    });
  }
}
