import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ContractorService } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { Ka1cSwagger } from './swagger/ka1c.swagger';

@Ka1cSwagger.controller()
@Controller('1c')
export class Ka1cController {
	constructor(private contractorService: ContractorService) {}

	@Ka1cSwagger.address()
	@UseGuards(AuthGuard)
	@Get('contractor/:uid1c/address')
	async address(@Param() params: { uid1c: 'string' }): Promise<string[]> {
		const contractor = await this.contractorService.findOne({ uid1c: params.uid1c });
		const addresses = await this.contractorService.getAddresses(contractor);
		return addresses.map(address => address.addressCustom ?? address.addressString);
	}

	@Ka1cSwagger.phone()
	@UseGuards(AuthGuard)
	@Get('contractor/:uid1c/contact')
	async phone(@Param() params: { uid1c: 'string' }): Promise<string[]> {
		const contractor = await this.contractorService.findOne({ uid1c: params.uid1c });
		const contacts = await this.contractorService.getContactsHasPhones(contractor);
		return contacts.map(contact =>
			`${contact.lastName ?? ''} ${contact.name ?? ''}. ${contact.phones.map(phone => phone.phoneNumber).join(', ')}`.trim(),
		);
	}
}
