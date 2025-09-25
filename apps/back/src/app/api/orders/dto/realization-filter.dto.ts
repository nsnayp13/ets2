import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString, IsBoolean, IsNumber } from 'class-validator';
import { RealizationFilterInterface } from '@ets/service';
import { RealizationProductFilterDto } from './realization-product-filter.dto';

export class RealizationFilterDto
	extends RealizationProductFilterDto
	implements RealizationFilterInterface
{
	@ApiProperty({
		description: 'ID реализации',
		required: false,
		type: Number,
		example: 123,
	})
	@IsOptional()
	@IsNumber()
	id?: number;

	@ApiProperty({
		description: 'Период фильтрации',
		required: false,
		type: [Date],
		example: ['2025-02-01', '2025-02-28'],
	})
	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	period?: [Date, Date];

	@ApiProperty({
		description: 'Только рабочие дни',
		required: false,
		type: Boolean,
		example: true,
	})
	@IsOptional()
	@IsBoolean()
	onlyWorkDays?: boolean;

	@ApiProperty({
		description: 'Название документа',
		required: false,
		type: String,
		example: 'Документ-001',
	})
	@IsOptional()
	@IsString()
	docName?: string;

	@ApiProperty({
		description: 'ID подразделений компаний (company_department_id)',
		required: false,
		type: [Number],
		example: [123],
	})
	@IsOptional()
	@IsArray()
	clientIds?: number[];

	@ApiProperty({
		description: 'ID контрагентов для исключения из выборки',
		required: false,
		type: [Number],
		example: [123, 456],
	})
	@IsOptional()
	@IsArray()
	excludeContractorIds?: number[];

	@ApiProperty({
		description: 'ID компаний для исключения из выборки',
		required: false,
		type: [Number],
		example: [123, 456],
	})
	@IsOptional()
	@IsArray()
	excludeCompanyIds?: number[];
}
