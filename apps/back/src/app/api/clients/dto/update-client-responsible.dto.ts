import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional } from 'class-validator';
import { UpdateClientResponsibleInterface } from '@ets/service';

export class UpdateClientResponsibleDto implements UpdateClientResponsibleInterface {
	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	clientsNowPlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	clientsNewPlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	clientsFDMPlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	clientsNewWithPotentialPlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	meetingsPlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	callsClientsNewPlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	callsClientsFDMPlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	realizationClientsNewPlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	realizationClientsNewSumPlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	potentialPositivePlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	potentialNegativePlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	potentialFDMPlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	potentialNowPlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	potentialDiffPlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	clientsNowUnfilledPlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	potentialFillPlan?: number | null;

	@ApiProperty({ example: 1, description: '', required: false })
	@IsOptional()
	@IsNumber()
	marginPlan?: number | null;
}
