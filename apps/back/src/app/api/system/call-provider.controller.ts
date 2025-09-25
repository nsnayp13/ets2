import { Controller, Get } from '@nestjs/common';
import { CallProviderService } from '@ets/service';
import { CallProviderSwagger } from './swagger/call-provider.swagger';

@CallProviderSwagger.controller()
@Controller('call-provider')
export class CallProviderController {
	constructor(private callProviderService: CallProviderService) {}

	@CallProviderSwagger.findAll()
	@Get()
	async findAll() {
		return (await this.callProviderService.findAll()).map(provider => ({
			id: provider.id,
			name: provider.name,
		}));
	}
}
