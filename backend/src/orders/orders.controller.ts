import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiTooManyRequestsResponse } from '@nestjs/swagger';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { OrderRateLimitGuard } from './order-rate-limit.guard.js';
import { OrdersService } from './orders.service.js';

// Public on purpose: customers have no login. Nothing here creates a sale.
@ApiTags('Orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @UseGuards(OrderRateLimitGuard)
  @ApiOperation({ summary: 'Record a WhatsApp checkout waiting for confirmation' })
  @ApiTooManyRequestsResponse()
  create(@Body() dto: CreateOrderDto) {
    return this.ordersService.create(dto);
  }
}
