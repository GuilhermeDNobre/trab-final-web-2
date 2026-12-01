import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  MAX_AMOUNT_CENTS,
  MAX_ITEM_QUANTITY,
  MAX_SALE_ITEMS,
  PAYMENT_METHODS,
  SALE_STATUSES,
  type PaymentMethod,
  type SaleStatus,
} from '../sale.constants.js';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const trimString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

class SaleItemDto {
  @ApiProperty({ example: 'Skol Lata 350ml', maxLength: 120 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  productName: string;

  @ApiProperty({ example: 2, minimum: 1, maximum: MAX_ITEM_QUANTITY })
  @IsInt()
  @Min(1)
  @Max(MAX_ITEM_QUANTITY)
  quantity: number;

  @ApiPropertyOptional({ example: 450, minimum: 0, maximum: MAX_AMOUNT_CENTS })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_AMOUNT_CENTS)
  unitPriceCents?: number;
}

export class AddSalePaymentDto {
  @ApiProperty({ example: '2026-09-29', format: 'date' })
  @Matches(DATE_PATTERN)
  @IsDateString({ strict: true })
  date: string;

  @ApiProperty({ enum: PAYMENT_METHODS, example: 'pix' })
  @IsIn(PAYMENT_METHODS)
  method: PaymentMethod;

  @ApiProperty({ example: 3000, minimum: 1, maximum: MAX_AMOUNT_CENTS })
  @IsInt()
  @Min(1)
  @Max(MAX_AMOUNT_CENTS)
  amountCents: number;
}

export class CreateSaleDto {
  @ApiProperty({ example: '2026-09-27', format: 'date' })
  @Matches(DATE_PATTERN)
  @IsDateString({ strict: true })
  date: string;

  @ApiProperty({ example: 'Cliente da loja', maxLength: 120 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  buyer: string;

  @ApiProperty({ type: [SaleItemDto], minItems: 1, maxItems: MAX_SALE_ITEMS })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_SALE_ITEMS)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => SaleItemDto)
  items: SaleItemDto[];

  @ApiProperty({ example: 8500, minimum: 1, maximum: MAX_AMOUNT_CENTS })
  @IsInt()
  @Min(1)
  @Max(MAX_AMOUNT_CENTS)
  totalCents: number;

  @ApiPropertyOptional({ type: AddSalePaymentDto })
  @ValidateIf((_object, value) => value !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => AddSalePaymentDto)
  payment?: AddSalePaymentDto;
}

export class ListSalesQueryDto {
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(120)
  buyer?: string;

  @ApiPropertyOptional({ enum: SALE_STATUSES, isArray: true, description: 'Comma separated' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.split(',') : value))
  @IsArray()
  @IsIn(SALE_STATUSES, { each: true })
  status?: SaleStatus[];

  @ApiPropertyOptional({ format: 'date' })
  @IsOptional()
  @Matches(DATE_PATTERN)
  @IsDateString({ strict: true })
  from?: string;

  @ApiPropertyOptional({ format: 'date' })
  @IsOptional()
  @Matches(DATE_PATTERN)
  @IsDateString({ strict: true })
  to?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 1_000_000, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  page?: number;
}
