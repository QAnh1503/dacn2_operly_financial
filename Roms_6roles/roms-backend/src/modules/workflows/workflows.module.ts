import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { KitchenController, ReservationsController } from './workflows.controller.js';
import { WorkflowsService } from './workflows.service.js';

import { ManagerController } from './manager.controller.js';
import { ManagerService } from './manager.service.js';

@Module({
  imports: [AuthModule],
  controllers: [KitchenController, ReservationsController, ManagerController],
  providers: [WorkflowsService, ManagerService],
})
export class WorkflowsModule {}
