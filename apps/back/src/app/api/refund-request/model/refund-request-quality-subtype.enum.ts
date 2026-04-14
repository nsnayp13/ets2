import { registerEnumType } from '@nestjs/graphql';
import type { RefundRequestQualitySubtypeType } from '@ets/service';

export enum RefundRequestQualitySubtype {
	BEFORE_INSTALLATION = 'before_installation',
	AFTER_INSTALLATION = 'after_installation',
}

registerEnumType(RefundRequestQualitySubtype, {
	name: 'RefundRequestQualitySubtype',
	description: 'Подтип причины возврата "Качество": до установки или после установки.',
});

export const QUALITY_SUBTYPE_VALUES = Object.values(
	RefundRequestQualitySubtype,
) as RefundRequestQualitySubtypeType[];
