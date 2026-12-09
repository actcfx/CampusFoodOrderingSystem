// FR-01, FR-02, FR-06–FR-11 | AT-01–AT-05, AT-10–AT-16, AT-32, AT-39
// UML: StudentAccount, MerchantAccount, AdministratorAccount, Merchant, Item stores.
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super(process.env.DATABASE_URL ? { datasources: { db: { url: process.env.DATABASE_URL } } } : {});
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
