import { Injectable } from '@nestjs/common';
import { UserEntity } from '@ets/service';
import { UserOutput } from '../model/user.output';
import { PartnerOutput } from '../../partner/partner.output';
import { UserExtOutput } from '../model/user-ext.output';
import { CallProviderOutput } from '../../calls/call-provider/call-provider.output';

@Injectable()
export class UserOutputMapper {
	entityToOutput(entity: UserEntity): UserOutput {
		const output = new UserOutput();

		// Базовые поля
		output.id = entity.id;
		output.name = entity.name || '';
		output.secondName = entity.secondName || undefined;
		output.lastName = entity.lastName || undefined;
		output.active = entity.active ?? true;
		output.customerId = entity.customerId || undefined;
		output.email = entity.email || undefined;
		output.phoneWork = entity.phoneWork || undefined;
		output.showInListManager = entity.showInListManager || undefined;
		output.showInMonitor = entity.showInMonitor || undefined;

		// Связанные сущности
		output.departmentId = entity.department?.id || null;
		output.partnerId = entity.partner?.id || null;

		// Если есть связанные сущности, маппим их
		if (entity.partner) {
			output.partner = this.mapPartner(entity.partner);
		}

		if (entity.userExts && entity.userExts.isInitialized()) {
			output.userExts = entity.userExts.getItems().map(userExt => this.mapUserExt(userExt));
		}

		return output;
	}

	private mapPartner(partner: any): PartnerOutput {
		const partnerOutput = new PartnerOutput();
		partnerOutput.id = partner.id;
		partnerOutput.title = partner.title || partner.name || undefined;
		partnerOutput.address = partner.address || undefined;
		partnerOutput.workTime = partner.workTime || undefined;
		partnerOutput.telephone = partner.telephone || undefined;
		partnerOutput.email = partner.email || undefined;
		partnerOutput.map = partner.map || undefined;
		partnerOutput.timezone = partner.timezone || undefined;
		partnerOutput.warehouseCode = partner.warehouseCode || undefined;
		partnerOutput.shortName = partner.shortName || undefined;
		partnerOutput.linkYaMap = partner.linkYaMap || undefined;
		partnerOutput.linkYaNavi = partner.linkYaNavi || undefined;
		return partnerOutput;
	}

	private mapUserExt(userExt: any): UserExtOutput {
		const userExtOutput = new UserExtOutput();
		userExtOutput.id = userExt.id;
		userExtOutput.ext = userExt.ext || undefined;
		userExtOutput.providerId = userExt.provider?.id || userExt.providerId || null;

		// Если есть провайдер, маппим его
		if (userExt.provider) {
			userExtOutput.provider = this.mapCallProvider(userExt.provider);
		}

		return userExtOutput;
	}

	private mapCallProvider(provider: any): CallProviderOutput {
		const providerOutput = new CallProviderOutput();
		providerOutput.id = provider.id;
		providerOutput.name = provider.name || undefined;
		return providerOutput;
	}
}
