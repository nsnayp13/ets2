import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { StoPostService, StoRepairJobService, UserEntity } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { UserCtx } from '../../decorators/context.decorator';
import { StoRepairBoardOutputMapper } from './mappers/sto-repair-board-output.mapper';
import { StoRepairBoardOutput } from './model/sto-repair-board.output';
import { StoRepairJobOutput } from './model/sto-repair-job.output';
import { StoRepairJobSaveInput } from './model/sto-repair-job-save.input';

@Resolver(() => StoRepairBoardOutput)
@UseGuards(AuthGuard)
export class StoRepairBoardResolver {
	constructor(
		private readonly stoPostService: StoPostService,
		private readonly stoRepairJobService: StoRepairJobService,
		private readonly stoRepairBoardOutputMapper: StoRepairBoardOutputMapper,
	) {}

	@Query(() => StoRepairBoardOutput)
	async stoRepairBoard(): Promise<StoRepairBoardOutput> {
		const [posts, jobs] = await Promise.all([
			this.stoPostService.getActiveList(),
			this.stoRepairJobService.getBoardJobs(),
		]);

		return this.stoRepairBoardOutputMapper.mapBoard(posts, jobs);
	}

	@Mutation(() => StoRepairJobOutput)
	async saveStoRepairJob(
		@Args('input') input: StoRepairJobSaveInput,
		@UserCtx() user: UserEntity,
	): Promise<StoRepairJobOutput> {
		const job = await this.stoRepairJobService.saveJob({
			...input,
			createdByUserId: user.id,
		});
		return this.stoRepairBoardOutputMapper.mapJob(job);
	}

	@Mutation(() => [StoRepairJobOutput])
	async saveStoRepairJobs(
		@Args({ name: 'input', type: () => [StoRepairJobSaveInput] }) input: StoRepairJobSaveInput[],
		@UserCtx() user: UserEntity,
	): Promise<StoRepairJobOutput[]> {
		const jobs = await this.stoRepairJobService.saveJobs(
			input.map(job => ({
				...job,
				createdByUserId: user.id,
			})),
		);
		return jobs.map(job => this.stoRepairBoardOutputMapper.mapJob(job));
	}

	@Mutation(() => Boolean)
	async deleteStoRepairJob(@Args('jobId') jobId: string, @UserCtx() _user: UserEntity): Promise<boolean> {
		return this.stoRepairJobService.deleteJob(jobId);
	}
}
