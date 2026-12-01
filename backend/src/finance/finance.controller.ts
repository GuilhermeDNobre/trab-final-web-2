import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { FinanceQueryDto } from './finance-query.dto.js';
import { FinanceService } from './finance.service.js';

@ApiTags('Admin finance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('admin/finance')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get()
  @ApiOperation({ summary: 'Sold, received and open amounts, top products and WhatsApp orders in a period' })
  summary(@Query() query: FinanceQueryDto) {
    return this.financeService.summary(query);
  }
}
