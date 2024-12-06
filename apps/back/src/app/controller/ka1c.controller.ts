import {Controller, Get, NotFoundException, Param} from '@nestjs/common';
import {ApiParam, ApiResponse, ApiTags} from '@nestjs/swagger';
import {ContractorService} from "../service/client/contractor.service";


@ApiTags('1C')
@Controller('1c')
export class Ka1cController {
  constructor(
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
  @Get('contractor/:uid1c/address')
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
  @Get('contractor/:uid1c/contact')
  async phone(@Param() params: { uid1c: 'string' }): Promise<string[]> {
    const contractor = await this.contractorService.findOne({uid1c: params.uid1c});
    const contacts = await this.contractorService.getContactsHasPhones(contractor);
    return contacts.map(contact => `${contact.lastName ?? ''} ${contact.name ?? ''}. ${contact.phones.map(phone => phone.phoneNumber).join(', ')}`.trim())
  }
}

