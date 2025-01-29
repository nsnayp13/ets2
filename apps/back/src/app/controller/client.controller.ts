import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ClientService } from '../service/client/client.service';

@ApiTags('client')
@Controller('client')
export class ClientController {
	constructor(private clientService: ClientService) {}

	@Get('test')
	async test() {
		return this.clientService.reportClientsTest();
	}
}
