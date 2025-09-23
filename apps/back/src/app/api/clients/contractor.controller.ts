import { Body, Controller, Post } from '@nestjs/common';
import { ContractorService, ContractorFilterDto } from '@ets/service';
import { ContractorSwagger } from './swagger/contractor.swagger';

// import { RealizationFilterDto } from './realization.filter.dto';
// import { ContractorService } from '../client/contractor.service';

@ContractorSwagger.controller()
@Controller('contractor')
export class ContractorController {
	constructor(private contractorService: ContractorService) {}

	@ContractorSwagger.filter()
	@Post('filter')
	async filter(@Body() filter: ContractorFilterDto): Promise<any> {
		return await this.contractorService.filter(filter);
	}
}
