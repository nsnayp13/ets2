import { InputType, Field } from '@nestjs/graphql';
import { IsOptional, IsBoolean } from 'class-validator';

@InputType('ClientOzonFilterInput')
export class ClientOzonFilterInput {
	@Field(() => Boolean, {
		description:
			'Только клиенты, у которых есть контакт с участником Ozon (Contact -> BonusPerson)',
	})
	@IsOptional()
	@IsBoolean()
	enabled?: boolean;
}
