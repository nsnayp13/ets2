import { registerEnumType } from '@nestjs/graphql';

export enum RefundRequestViewerMode {
	CLIENT = 'client',
	MANAGER = 'manager',
}

registerEnumType(RefundRequestViewerMode, {
	name: 'RefundRequestViewerMode',
	description: 'Режим просмотра/работы с возвратом на клиенте или в админке.',
});
