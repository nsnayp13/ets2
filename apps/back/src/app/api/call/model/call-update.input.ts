import { Field, InputType, ID } from '@nestjs/graphql';
import { IsOptional, IsString } from 'class-validator';
import { CallID, CallUpdateType } from '@ets/service';

@InputType()
export class CallUpdateInput implements CallUpdateType {
	@Field(() => ID)
	@IsString()
	id: CallID;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	transcribe?: string | null;
}
