import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { RequestContext } from '@mikro-orm/core';
import { MikroORM } from '@mikro-orm/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import { RequestContextService } from './context/request-context.service';
import { UserEntity } from '@ets/service';

@Injectable()
export class GraphQLContextInterceptor implements NestInterceptor {
	constructor(
		private readonly orm: MikroORM,
		private readonly requestContextService: RequestContextService,
	) {}

	intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
		// Проверяем, что это GraphQL запрос
		try {
			GqlExecutionContext.create(context);
		} catch {
			// Если не удается создать GqlExecutionContext, значит это не GraphQL запрос
			return next.handle();
		}

		const gqlContext = GqlExecutionContext.create(context);
		const { req } = gqlContext.getContext();
		const user = req?.user as UserEntity | undefined;

		// Создаем RequestContext для GraphQL запроса и устанавливаем контекст пользователя
		return new Observable(observer => {
			this.requestContextService.run({ user: user || null }, () => {
				RequestContext.create(this.orm.em, () => {
					next.handle().subscribe({
						next: value => observer.next(value),
						error: error => observer.error(error),
						complete: () => observer.complete(),
					});
				});
			});
		});
	}
}
