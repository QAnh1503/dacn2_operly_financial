import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AuthModule } from './auth/auth.module.js';
import { AnalyticsModule } from './modules/analytics/analytics.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { OperationsModule } from './modules/operations/operations.module.js';
import { WorkflowsModule } from './modules/workflows/workflows.module.js';
import { InventoryModule } from './modules/inventory/inventory.module.js';
import { FinanceModule } from './modules/finance/finance.module.js';
import { AttendanceModule } from './modules/attendance/attendance.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { MailModule } from './modules/mail/mail.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RealtimeModule } from './modules/realtime/realtime.module.js';
import { AiModule } from './modules/ai/ai.module.js';



@Module({
  imports: [
    PrismaModule,
    MailModule,
    AuthModule,
    RealtimeModule,
    AnalyticsModule,
    CatalogModule,
    OperationsModule,
    WorkflowsModule,
    InventoryModule,
    FinanceModule,
    AttendanceModule,
    AdminModule,
    AiModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
