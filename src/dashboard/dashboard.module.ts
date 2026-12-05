import { Module } from '@nestjs/common';

import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

import { ProcessingModule } from 'src/processing/processing.module';
import { CarbonModule } from 'src/carbon/carbon.module';

@Module({
  imports: [ProcessingModule, CarbonModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
