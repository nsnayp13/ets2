import { Resolver, ResolveField, Parent } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { FKDataLoader } from '../loaders/universal.loader';
import { UserEntity } from '@ets/service';
import { TaskCommentOutput } from './model/task-comment.output';
import { UserOutput } from '../users/model/user.output';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';

@Resolver(() => TaskCommentOutput)
@UseGuards(AuthGuard)
export class TaskCommentResolver {
	constructor(
		private readonly fkDataLoader: FKDataLoader,
		private readonly userOutputMapper: UserOutputMapper,
	) {}

	@ResolveField(() => UserOutput, { nullable: true })
	async user(@Parent() parent: TaskCommentOutput): Promise<UserOutput | null> {
		const loader = this.fkDataLoader.create<UserEntity>(UserEntity);
		const entity = await loader.load(parent.userId as any);
		return entity ? this.userOutputMapper.entityToOutput(entity) : null;
	}
}
