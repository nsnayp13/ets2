import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

import { BullModule } from '@nestjs/bullmq';
import { RedisConfig } from '@ets/config';
import { MikroOrmMiddleware, MikroOrmModule } from '@mikro-orm/nestjs';
import { microOrmConfigDev } from '@ets/db-config';
import { UserController } from './controller/user.controller';
import { CallProviderController } from './controller/call-provider.controller';
import { UserExtController } from './controller/user-ext.controller';
import { ServiceModule, ALL_ENTITIES } from '@ets/service';
import { Ka1cController } from './controller/ka1c.controller';
import { ProductController } from './controller/product.controller';
import { OfferController } from './controller/offer.controller';
import { CallController } from './controller/call.controller';
import { AuthController } from './controller/auth.controller';
import { ScheduleModule } from '@nestjs/schedule';
import { CacheModule } from '@nestjs/cache-manager';
import { HttpModule } from '@nestjs/axios';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { PeriodService } from './utils/period.service';
import { RealizationController } from './controller/realization.controller';
import { RealizationResolver } from './resolver/realization.resolver';
import { PartnerResolver } from './resolver/partner.resolver';
import { UserResolver } from './resolver/user.resolver';
import { OrderResolver } from './resolver/order.resolver';
import { ProductResolver } from './resolver/product.resolver';
import { ProfileResolver } from './resolver/profile.resolver';
import { OfferCalculatedResolver } from './resolver/offer-calculated.resolver';
import { KitResolver } from './resolver/kit.resolver';
import { AccountResolver } from './resolver/account.resolver';
import { AlternativeResolver } from './resolver/alternative.resolver';
import { BasketResolver } from './resolver/basket.resolver';
import { ClientController } from './controller/client.controller';
import { ContractorController } from './controller/contractor.controller';
import { DepartmentController } from './controller/department.controller';
import { AuthService } from './jwt/auth.service';
import { JwtModule } from '@nestjs/jwt';
import { jwtConstants } from './jwt/constants';
import { JwtService } from './jwt/jwt.service';

@Module({
	imports: [
		HttpModule,
		ScheduleModule.forRoot(),
		MikroOrmModule.forRoot(microOrmConfigDev),
		MikroOrmModule.forFeature(ALL_ENTITIES),
		ServiceModule,
		GraphQLModule.forRoot<ApolloDriverConfig>({
			driver: ApolloDriver,
			autoSchemaFile: join(process.cwd(), 'apps/common/back.gql'),
			sortSchema: true,
			path: '/api/graphql',
		}),
		JwtModule.register({
			global: true,
			secret: jwtConstants.secret,
			signOptions: { expiresIn: '1h' },
		}),
		BullModule.forRoot({
			connection: {
				...RedisConfig,
			},
		}),
		BullModule.registerQueue({
			name: 'TELEGRAM',
		}),
		BullModule.registerQueue({
			name: 'CALL',
		}),
		CacheModule.register(),
	],
	controllers: [
		AuthController,
		AppController,
		UserController,
		UserExtController,
		CallProviderController,
		Ka1cController,
		ProductController,
		OfferController,
		CallController,
		ClientController,
		RealizationController,
		ContractorController,
		DepartmentController,
	],
	providers: [
		AuthService,
		JwtService,
		AppService,
		PartnerResolver,
		UserResolver,
		// RealizationQB,
		OrderResolver,
		ProductResolver,
		ProfileResolver,
		OfferCalculatedResolver,
		KitResolver,
		AccountResolver,
		AlternativeResolver,
		BasketResolver,
		RealizationResolver,
		PeriodService,
	],
})
export class AppModule implements NestModule {
	configure(consumer: MiddlewareConsumer) {
		consumer.apply(MikroOrmMiddleware).forRoutes('*');
	}
}
