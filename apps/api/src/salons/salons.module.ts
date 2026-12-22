import { OperationsController } from './operations.controller';
import { Module } from '@nestjs/common';
import { SalonsController } from './salons.controller';
import { SalonsService } from './salons.service';

@Module({
  controllers: [SalonsController, OperationsController],
  providers: [SalonsService],
  exports: [SalonsService],
})
export class SalonsModule {}
