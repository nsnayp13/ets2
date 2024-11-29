import {Controller, Get} from '@nestjs/common';
import {ApiResponse, ApiTags} from '@nestjs/swagger';
import {CallProviderService} from "../service/call-provider/call-provider.service";
import {CreateCallProviderDto} from "../service/call-provider/call-provider.dto";

@ApiTags('call-provider')
@Controller('call-provider')
export class CallProviderController {
  constructor(private callProviderService: CallProviderService) {
  }


  @ApiResponse({
    status: 200,
    description: 'Провайдеры',
    type: CreateCallProviderDto,
    isArray: true
  })
  @Get()
  async findAll() {
    return (await this.callProviderService.findAll()).map(provider => ({
      id: provider.id,
      name: provider.name,
    }))
  }
}
