import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiConflictResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe.js';
import { CreateSaleDto } from '../sales/dto/sale.dto.js';
import { OrdersService } from './orders.service.js';

@ApiTags('Admin orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @ApiOperation({ summary: 'List orders waiting for confirmation' })
  list() {
    return this.ordersService.listPending();
  }

  @Post(':id/confirm')
  @ApiOperation({ summary: 'Confirm an order, recording it as a sale' })
  @ApiConflictResponse({ description: 'Order already handled' })
  confirm(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: CreateSaleDto) {
    return this.ordersService.confirm(id, dto);
  }

  @Post(':id/discard')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Discard an order that did not become a sale' })
  @ApiConflictResponse({ description: 'Order already handled' })
  discard(@Param('id', ParseObjectIdPipe) id: string) {
    return this.ordersService.discard(id);
  }
}
