import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Post } from '@nestjs/common';
import { RealizationService } from './realization.service';
// import { RealizationFilterDto } from './realization.filter.dto';
// import { ContractorService } from '../client/contractor.service';

@ApiTags('realization')
@Controller('realization')
export class RealizationController {
	constructor(
		private realizationService: RealizationService,
		// private contractorService: ContractorService,
	) {}

	// @ApiResponse({
	// 	status: 200,
	// 	description: 'filter',
	// 	type: 'array',
	// 	isArray: true,
	// })
	// @Post('filter')
	// async filter(@Body() filter: ClientFilter): Promise<any> {
	// 	// return await this.realizationService.findByFilter(filter);
	//
	// 	return await this.contractorService.filter(filter);
	// }
}
