import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module.js';
import { AdminSalesController } from './admin-sales.controller.js';
import { Sale, SaleSchema } from './sale.schema.js';
import { SalesService } from './sales.service.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: Sale.name, schema: SaleSchema }]), AuthModule],
  controllers: [AdminSalesController],
  providers: [SalesService],
  exports: [SalesService],
})
export class SalesModule {}
