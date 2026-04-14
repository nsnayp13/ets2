import { Injectable } from '@nestjs/common';
import { RefundRequestEntity, RefundRequestId } from '@ets/service';
import { RefundRequestOutput } from '../model/refund-request.output';

@Injectable()
export class RefundRequestOutputMapper {
	entityToOutput(entity: RefundRequestEntity): RefundRequestOutput {
		const output = new RefundRequestOutput();

		output.id = Number(entity.id) as RefundRequestId;
		output.uuid = entity.uuid ?? null;
		output.contractorId = entity.contractor?.id != null ? Number(entity.contractor.id) : null;
		output.customerId = entity.customer?.id != null ? Number(entity.customer.id) : null;
		output.brandId = entity.brand?.id != null ? Number(entity.brand.id) : null;
		output.reasonId = entity.reason?.id != null ? Number(entity.reason.id) : null;
		output.qualitySubtype = entity.qualitySubtype ?? null;
		output.statusId = entity.status?.id != null ? Number(entity.status.id) : null;
		output.contactFullName = entity.contactFullName;
		output.contactFullNameRp = entity.contactFullNameRp ?? null;
		output.contactPosition = entity.contactPosition ?? null;
		output.contactPositionRp = entity.contactPositionRp ?? null;
		output.documentNumber = entity.documentNumber;
		output.documentDate = entity.documentDate ?? null;
		output.dateCreate = entity.dateCreate ?? null;
		output.documentOriginNumber = entity.documentOriginNumber ?? null;
		output.documentOriginDate = entity.documentOriginDate ?? null;
		output.bitrix = entity.bitrix ?? null;

		return output;
	}
}
