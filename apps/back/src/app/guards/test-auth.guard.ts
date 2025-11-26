import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { UserEntity } from '@ets/service';

/**
 * Тестовый Auth Guard для разработки и тестирования
 *
 * @description Устанавливает тестового пользователя в req.user без проверки токена.
 * Используйте только в development окружении!
 *
 * Для использования:
 * 1. Временно замените @UseGuards(AuthGuard) на @UseGuards(TestAuthGuard)
 * 2. Установите тестовый userId в конструкторе или через переменную окружения
 * 3. После тестов верните обычный AuthGuard
 */
@Injectable()
export class TestAuthGuard implements CanActivate {
	// Замените на ID реального пользователя из вашей БД для тестов
	private readonly testUserId = 38; // TODO: Замените на реальный ID пользователя

	constructor(private readonly em: EntityManager) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const gqlContext = GqlExecutionContext.create(context);
		const { req } = gqlContext.getContext();

		// Загружаем тестового пользователя из БД
		const testUser = await this.em.findOne(UserEntity, this.testUserId);

		if (!testUser) {
			throw new Error(
				`Test user with ID ${this.testUserId} not found. Update testUserId in TestAuthGuard.`,
			);
		}

		// Устанавливаем пользователя в req.user (как делает обычный AuthGuard)
		req.user = testUser;

		return true;
	}
}
