import { Module } from '@nestjs/common';
import { GraphQLSubscriptionAuthService } from './graphql-subscription-auth.service';
import { ServiceModule } from '@ets/service';
import { JwtConfigModule } from './jwt/jwt.config.module';

/**
 * Модуль для авторизации WebSocket подключений в GraphQL подписках
 * AuthGuard не создается здесь, так как он уже есть в AppModule и доступен глобально
 * JwtModule не импортируется, так как он глобальный (global: true в app.module.ts)
 */
@Module({
	imports: [ServiceModule, JwtConfigModule],
	providers: [GraphQLSubscriptionAuthService],
	exports: [GraphQLSubscriptionAuthService],
})
export class GraphQLSubscriptionAuthModule {}
