import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Post } from '@nestjs/common';
import { ContractorService, ContractorFilterDto } from '@ets/service';

// import { RealizationFilterDto } from './realization.filter.dto';
// import { ContractorService } from '../client/contractor.service';

@ApiTags('Contractor')
@Controller('contractor')
export class ContractorController {
	constructor(private contractorService: ContractorService) {}

	@ApiResponse({
		status: 200,
		description: 'filter',
		schema: {
			type: 'object',
			additionalProperties: true,
		},
	})
	@Post('filter')
	async filter(@Body() filter: ContractorFilterDto): Promise<any> {
		return await this.contractorService.filter(filter);
	}
}
