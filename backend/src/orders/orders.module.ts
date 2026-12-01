import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module.js';
import { Product, ProductSchema } from '../products/schemas/product.schema.js';
import { SalesModule } from '../sales/sales.module.js';
import { AdminOrdersController } from './admin-orders.controller.js';
import { OrderRateLimitGuard } from './order-rate-limit.guard.js';
import { Order, OrderSchema } from './order.schema.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Order.name, schema: OrderSchema },
      { name: Product.name, schema: ProductSchema },
    ]),
    AuthModule,
    SalesModule,
  ],
  controllers: [OrdersController, AdminOrdersController],
  providers: [OrdersService, OrderRateLimitGuard],
})
export class OrdersModule {}
