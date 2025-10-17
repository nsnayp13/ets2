import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { SessionService, SessionFields } from '@ets/service';
import { SessionOutput } from './model/session.output';
import { AuthGuard } from '../../guards/auth.guard';

@Resolver(() => SessionOutput)
export class SessionResolver {
	constructor(private readonly sessionService: SessionService) {}

	@UseGuards(AuthGuard)
	@Query(() => [SessionOutput], { name: 'accountSessions' })
	async getAccountSessions(
		@Args('accountId', { type: () => Int }) accountId: number,
	): Promise<SessionFields[]> {
		return this.sessionService.getAccountSessions(accountId);
	}

	@UseGuards(AuthGuard)
	@Mutation(() => Boolean, { name: 'invalidateSessions' })
	async invalidateSessions(
		@Args('sessionIds', { type: () => [Int] }) sessionIds: number[],
	): Promise<boolean> {
		await this.sessionService.invalidateMultipleSessions(sessionIds);
		return true;
	}
}
