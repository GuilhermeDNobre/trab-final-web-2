import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, Matches } from 'class-validator';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export class FinanceQueryDto {
  @ApiProperty({ example: '2026-11-01', format: 'date' })
  @Matches(DATE_PATTERN)
  @IsDateString({ strict: true })
  from: string;

  @ApiProperty({ example: '2026-11-30', format: 'date' })
  @Matches(DATE_PATTERN)
  @IsDateString({ strict: true })
  to: string;
}
