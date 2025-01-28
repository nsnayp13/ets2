import { Controller, Get } from '@nestjs/common';
import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CallProviderService } from '../service/call-provider/call-provider.service';
import { CreateCallProviderDto } from '../service/call-provider/call-provider.dto';

@ApiTags('client')
@Controller('client')
export class ClientController {
	constructor(private callProviderService: CallProviderService) {}
}
