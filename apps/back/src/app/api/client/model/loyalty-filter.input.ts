import { InputType, Field } from '@nestjs/graphql';
import { IsOptional, IsBoolean } from 'class-validator';

@InputType('ClientLoyaltyFilterInput')
export class ClientLoyaltyFilterInput {
	@Field(() => Boolean, {
		description: 'Только клиенты, у чьей компании лояльность включена (LoyaltyEntity.enabled)',
	})
	@IsOptional()
	@IsBoolean()
	enabled?: boolean;
}
