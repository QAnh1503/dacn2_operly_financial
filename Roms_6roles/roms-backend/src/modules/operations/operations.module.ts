import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import {
  AssignmentController,
  CustomerOrdersController,
  OperationsController,
  OrdersController,
} from './operations.controller.js';
import { OperationsService } from './operations.service.js';
import { AdminQrController, CustomerQrController } from './qr.controller.js';
import { QrService } from './qr.service.js';
import { QrRateLimitGuard } from './guards/qr-rate-limit.guard.js';

@Module({
  imports: [AuthModule],
  controllers: [
    OperationsController,
    AssignmentController,
    OrdersController,
    CustomerOrdersController,
    CustomerQrController,
    AdminQrController,
  ],
  providers: [OperationsService, QrService, QrRateLimitGuard],
})
export class OperationsModule {}
