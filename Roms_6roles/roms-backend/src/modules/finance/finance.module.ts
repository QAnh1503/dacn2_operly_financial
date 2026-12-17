import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { FinanceController } from './finance.controller.js';
import { FinanceService } from './finance.service.js';

import { BillAdjustmentsController } from './bill-adjustments.controller.js';
import { BillAdjustmentsService } from './bill-adjustments.service.js';

@Module({
  imports: [AuthModule],
  controllers: [FinanceController, BillAdjustmentsController],
  providers: [FinanceService, BillAdjustmentsService],
})
export class FinanceModule {}
