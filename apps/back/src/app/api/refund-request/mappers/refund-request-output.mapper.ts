import { Injectable } from '@nestjs/common';
import { RefundRequestEntity, RefundRequestId, RefundRequestService } from '@ets/service';
import { RefundRequestOutput } from '../model/refund-request.output';

/** Убираем устаревшие ключи из jsonb (до миграции могли лежать в bitrix). */
function sanitizeRefundBitrixJson(
	b: RefundRequestEntity['bitrix'],
): RefundRequestOutput['bitrix'] {
	if (!b) {
		return null;
	}
	const raw = { ...(b as Record<string, unknown>) };
	delete raw.realizationId;
	delete raw.deliverToWarehouse;
	return Object.keys(raw).length ? (raw as NonNullable<RefundRequestOutput['bitrix']>) : null;
}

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
		output.isDraft = RefundRequestService.isDraftStatusId(output.statusId);
		output.contactFullName = entity.contactFullName;
		output.contactFullNameRp = entity.contactFullNameRp ?? null;
		output.contactPosition = entity.contactPosition ?? null;
		output.contactPositionRp = entity.contactPositionRp ?? null;
		output.documentNumber = entity.documentNumber;
		output.documentDate = entity.documentDate ?? null;
		output.dateCreate = entity.dateCreate ?? null;
		output.documentOriginNumber = entity.documentOriginNumber ?? null;
		output.documentOriginDate = entity.documentOriginDate ?? null;
		output.realizationId = entity.realization?.id != null ? Number(entity.realization.id) : null;
		output.realizationOnecId = entity.realization?.onecId?.trim() ?? null;
		output.deliverToWarehouse = entity.deliverToWarehouse ?? null;
		output.bitrix = sanitizeRefundBitrixJson(entity.bitrix);
		output.hasUnreadCustomerChat = false;

		return output;
	}
}
