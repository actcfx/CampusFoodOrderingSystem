// FR-01, FR-02, FR-03, FR-04, FR-05, FR-06, FR-09, FR-12, FR-18, FR-19, FR-20, FR-21, FR-24, FR-26, FR-29, FR-32, NFR-01
// UML: Ordering System in sequence-order, sequence-catalog, sequence-admin and sequence-suborders.
// AT-01–AT-05, AT-10–AT-16, AT-22–AT-24, AT-27, AT-32, AT-38, AT-39.
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AmountSerializationInterceptor } from './amounts';
import { Module } from '@nestjs/common';
import { AccountsController, AccountsService, AdministrationController, AdministrationService } from './accounts';
import { CatalogController, CatalogService, MerchantCatalogController } from './catalog';
import { CartController, CartService, OrderSubmissionController, OrderSubmissionService } from './checkout';
import { OrderQueryController, SuborderController, SuborderService } from './suborders';
import { PrismaService } from './database';

@Module({
  controllers: [
    AccountsController,
    AdministrationController,
    CatalogController,
    MerchantCatalogController,
    CartController,
    OrderSubmissionController,
    OrderQueryController,
    SuborderController,
  ],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: AmountSerializationInterceptor },
    PrismaService,
    AccountsService,
    AdministrationService,
    CatalogService,
    CartService,
    OrderSubmissionService,
    SuborderService,
  ],
})
export class AppModule {}
