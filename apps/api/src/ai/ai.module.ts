import { Module } from '@nestjs/common';
import { AvailabilityModule } from '../availability/availability.module';
import { ProductsModule } from '../products/products.module';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';

@Module({
  imports: [AvailabilityModule, ProductsModule],
  controllers: [AiController],
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}
