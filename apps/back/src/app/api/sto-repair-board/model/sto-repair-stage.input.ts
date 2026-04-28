import { Field, InputType, Int } from '@nestjs/graphql';
import { IsIn, IsInt, IsString, Min } from 'class-validator';
import { SaveStoRepairStageType } from '@ets/service';

@InputType()
export class StoRepairStageInput implements SaveStoRepairStageType {
	@Field(() => String)
	@IsString()
	@IsIn(['planned', 'done', 'reserved', 'confirmed'])
	status: 'planned' | 'done' | 'reserved' | 'confirmed';

	@Field(() => String)
	@IsString()
	postId: string;

	@Field(() => Int)
	@IsInt()
	@Min(0)
	startSlot: number;

	@Field(() => Int)
	@IsInt()
	@Min(1)
	duration: number;
}
