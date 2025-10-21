import { registerEnumType } from '@nestjs/graphql';
import { GroupBy } from '@ets/types/ts';

registerEnumType(GroupBy, {
	name: 'GroupBy',
	description: 'Поля для группировки отчетов',
});

export { GroupBy };
