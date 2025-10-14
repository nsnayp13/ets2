import { Injectable } from '@nestjs/common';
import { UserFieldsType } from '@ets/service';
import { UserOutput } from '../model/user.output';

@Injectable()
export class UserOutputMapper {
	fieldsToOutput(fields: UserFieldsType): UserOutput {
		const output = new UserOutput();

		output.id = fields.id;
		output.name = fields.name || undefined;
		output.secondName = fields.secondName || undefined;
		output.lastName = fields.lastName || undefined;
		output.active = fields.active ?? true;
		output.departmentId = fields.departmentId || null;
		output.customerId = fields.customerId || undefined;
		output.partnerId = fields.partnerId || null;
		output.email = fields.email || undefined;
		output.phoneWork = fields.phoneWork || undefined;
		output.showInListManager = fields.showInListManager || undefined;
		output.showInMonitor = fields.showInMonitor || undefined;

		// partner, userExts реализованы через @ResolveField + DataLoader
		return output;
	}
}
