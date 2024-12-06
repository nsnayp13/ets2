import {Controller, Get, NotFoundException, Param} from '@nestjs/common';
import {ApiParam, ApiResponse, ApiTags} from '@nestjs/swagger';
import {ClientService} from "../service/client/client.service";
import {ContractorService} from "../service/client/contractor.service";
import {AddressEntity} from "../service/entity/address.entity";

@ApiTags('1C')
@Controller('1c')
export class Ka1cController {
  constructor(
    private clientService: ClientService,
    private contractorService: ContractorService
  ) {
  }

  @ApiResponse({
    status: 200,
    description: 'Поиск адресов клиентов по коду контрагента',
    type: String,
    isArray: true
  })
  @ApiParam({
    name: 'uid1c',
    type: String, // или UserID, если тип это именно ID
    description: 'uuid 1c контрагента',
  })
  @Get('contractor/:code1c/address')
  async address(@Param() params: { uid1c: 'string' }): Promise<string[]> {
    const contractor = await this.contractorService.findOne({uid1c: params.uid1c});
    const addresses = await this.contractorService.getAddresses(contractor);
    return addresses.map(address => address.addressString ?? address.addressCustom)
  }


  @ApiResponse({
    status: 200,
    description: 'Поиск номеров телефонов клиентов по коду контрагента',
    type: String,
    isArray: true
  })
  @ApiParam({
    name: 'uid1c',
    type: String, // или UserID, если тип это именно ID
    description: 'uuid 1c контрагента',
  })
  @Get('contractor/:code1c/contact')
  async phone(@Param() params: { uid1c: 'string' }): Promise<string[]> {
    const contractor = await this.contractorService.findOne({uid1c: params.uid1c});
    const contacts = await this.contractorService.getContactsHasPhones(contractor);
    return contacts.map(contact => `${contact.lastName ?? ''} ${contact.name ?? ''}. ${contact.phones.map(phone => phone.phoneNumber).join(', ')}`.trim())
  }
}

