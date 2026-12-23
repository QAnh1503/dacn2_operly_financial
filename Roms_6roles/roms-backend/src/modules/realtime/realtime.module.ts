import { Global, Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { NotificationsController, RealtimeGateway } from './realtime.gateway.js';

@Global()
@Module({
  imports: [AuthModule],
  controllers: [NotificationsController],
  providers: [RealtimeGateway],
  exports: [RealtimeGateway],
})
export class RealtimeModule {}
