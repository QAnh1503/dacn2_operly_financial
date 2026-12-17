import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { PublicCatalogController, StaffCatalogController } from './catalog.controller.js';
import { CatalogService } from './catalog.service.js';

@Module({
  imports: [AuthModule],
  controllers: [PublicCatalogController, StaffCatalogController],
  providers: [CatalogService],
})
export class CatalogModule {}
