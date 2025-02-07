import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ClientService } from '../service/client/client.service';
import { AvitoService } from '../service/avito/avito.service';

@ApiTags('client')
@Controller('client')
export class ClientController {
	constructor(
		private clientService: ClientService,
		private avitoService: AvitoService,
	) {}

	@Get('test')
	async test() {
		await this.avitoService.uploadFile();

		return 'GOOD';
	}

	//
	@Get('test2')
	async test2() {
		await this.avitoService.loadFile();

		return 'GOOD';
	}

	@Get('test3')
	async test3() {
		await this.avitoService.avitoCheckLoad();
		return 'GOOD';
	}
}
