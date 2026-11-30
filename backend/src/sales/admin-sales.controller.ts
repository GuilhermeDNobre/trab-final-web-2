import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiConflictResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe.js';
import { AddSalePaymentDto, CreateSaleDto, ListSalesQueryDto } from './dto/sale.dto.js';
import { SalesService } from './sales.service.js';

@ApiTags('Admin sales')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('admin/sales')
export class AdminSalesController {
  constructor(private readonly salesService: SalesService) {}

  @Get()
  @ApiOperation({ summary: 'List sales with pagination and optional buyer and payment status filters' })
  list(@Query() query: ListSalesQueryDto) {
    return this.salesService.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a sale and its payment history' })
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.salesService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Record a sale with an optional initial payment' })
  @ApiConflictResponse({ description: 'Payment exceeds the total' })
  create(@Body() dto: CreateSaleDto) {
    return this.salesService.create(dto);
  }

  @Post(':id/payments')
  @ApiOperation({ summary: 'Record a partial or full payment for a sale' })
  @ApiConflictResponse({ description: 'Payment exceeds the remaining balance' })
  addPayment(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: AddSalePaymentDto) {
    return this.salesService.addPayment(id, dto);
  }
}
