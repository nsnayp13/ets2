import {ApiProperty} from "@nestjs/swagger";
import {OfferFilterType} from "./offer-filter.type";
import {IsArray, IsBoolean, IsNumber, IsOptional, IsString} from "class-validator";

export class OfferFilterDto implements OfferFilterType {


  @ApiProperty({example: [1], type: 'number', description: 'Массив offerId', required: false})
  @IsOptional()
  @IsArray()
  ids?: number[]

  @ApiProperty({example: [1778], type: 'number', description: 'Массив productId', required: false})
  @IsOptional()
  @IsArray()
  productIds?: number[]

  @ApiProperty({example: -1568002, type: 'number', description: 'crossGroupId old', required: false})
  @IsOptional()
  @IsNumber()
  crossGroupIdOld?: number

  @ApiProperty({
    example: true,
    type: 'boolean',
    description: 'Если параметр указан, то игнорирует priceListActive',
    required: false
  })
  @IsOptional()
  @IsBoolean()
  inSale?: boolean


  //
  // @ApiProperty({example: 'Иван'})
  // name: string;
  //
  // @ApiProperty({example: 'Иванов'})
  // lastName: string;
  //
  // @ApiProperty({example: 'true'})
  // active: boolean;
}



