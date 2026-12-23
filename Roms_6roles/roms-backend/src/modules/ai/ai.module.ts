
import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';

import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';

@Module({
  imports: [
    HttpModule.register({
      timeout: 15_000,
    }),
  ],
  controllers: [
    AiController,
  ],
  providers: [
    AiService,
  ],
  exports: [
    AiService,
  ],
})
export class AiModule {}
