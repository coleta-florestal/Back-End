import { Module } from '@nestjs/common';
import { AuditModule } from 'src/admin/audit/audit.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ProcessingModule } from 'src/processing/processing.module';
import { CarbonController } from './carbon.controller';
import { CarbonService } from './carbon.service';

@Module({
  imports: [PrismaModule, ProcessingModule, AuditModule],
  controllers: [CarbonController],
  providers: [CarbonService],
  exports: [CarbonService],
})
export class CarbonModule {}
