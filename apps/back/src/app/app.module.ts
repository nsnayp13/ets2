import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { microOrmConfigDev } from '@ets/db-config';

import { BullModule } from '@nestjs/bullmq';
import { RedisConfig } from '@ets/config';
import { MikroOrmMiddleware, MikroOrmModule } from '@mikro-orm/nestjs';
import { UserController } from './controller/user.controller';
import { CallProviderController } from './controller/call-provider.controller';
import { UserExtController } from './controller/user-ext.controller';
import { UserService } from './service/user/user.service';
import { UserExtService } from './service/user-ext/user-ext.service';
import { CallProviderService } from './service/call-provider/call-provider.service';
import { UserExtEntity } from './service/user-ext/user-ext.entity';
import { UserEntity } from './service/user/user.entity';
import { CallProviderEntity } from './service/call-provider/call-provider.entity';
import { UserMapper } from './service/user/user.mapper';
import { UserExtMapper } from './service/user-ext/user-ext.mapper';
import { Ka1cController } from './controller/ka1c.controller';
import { ClientService } from './service/client/client.service';
import { ContractorService } from './service/client/contractor/contractor.service';
import { ClientEntity } from './service/entity/client.entity';
import { AddressEntity } from './service/entity/address.entity';
import { ContractorEntity } from './service/entity/contractor.entity';
import { ClientAddressEntity } from './service/entity/client-address.entity';
import { ClientContractorEntity } from './service/entity/client-contractor.entity';
import { ClientContactEntity } from './service/entity/client-contact.entity';
import { ClientAccountEntity } from './service/entity/client-account.entity';
import { CompanyEntity } from './service/entity/company.entity';
import { ContactEntity } from './service/entity/contact.entity';
import { ContactPhoneEntity } from './service/entity/contact-phone.entity';
import { PartnerEntity } from './service/department/partner.entity';
import { JwtModule } from '@nestjs/jwt';
import { JWT_SECRET } from './const/jwt.secret';
import { ProductController } from './controller/product.controller';
import { ProductEntity } from './service/product/product.entity';
import { OfferEntity } from './service/offer/offer.entity';
import { BrandEntity } from './service/testEntity/brand.entity';
import { PartnerMapEntity } from './service/testEntity/partner-map.entity';
import { DiscountBrandEntity } from './service/entity/discount-brand.entity';
import { AccountEntity } from './service/account/account.entity';
import { ProductService } from './service/product/product.service';
import { OfferQb } from './service/offer/offer.qb';
import { OfferService } from './service/offer/offer.service';
import { OfferController } from './controller/offer.controller';
import { CallController } from './controller/call.controller';
import { DepartmentEntity } from './service/entity/department.entity';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './service/jwt/jwt.strategy';
import { AuthController } from './controller/auth.controller';
import { AuthService } from './service/jwt/auth.service';
import { JwtService } from './service/jwt/jwt.service';
import { ClientQb } from './service/client/client.qb';
import { RealizationEntity } from './service/realization/realization.entity';
import { RealizationProductEntity } from './service/realization-product/realization-product.entity';
import { CallEntity } from './service/entity/call.entity';
import { ClientResponsibleMonthHistoryService } from './service/client/client-responsible-report/client-responsible-month-history.service';
import { ClientResponsibleMonthHistoryEntity } from './service/client/client-responsible-report/client-responsible-month-history.entity';
import { ScheduleModule } from '@nestjs/schedule';
import { ClientController } from './service/client/client.controller';
import { MeetingEntity } from './service/client/meeting.entity';
import { AvitoService } from './service/avito/avito.service';
import { AvitoAdsEntity } from './service/avito/avito-ads.entity';
import { CacheModule } from '@nestjs/cache-manager';
import { ClientResponsibleReportEntity } from './service/client/client-responsible-report/client-responsible-report.entity';
import { LeadModule } from './service/client/lead/lead.module';
import { LeadEntity } from './service/client/lead/entities/lead.entity';
import { HttpModule } from '@nestjs/axios';
import { AvitoLocationsEntity } from './service/avito/avito-locations.entity';
import { ManagerService } from './service/user/manager.service';
import { RealizationController } from './service/realization/realization.controller';
// import { RealizationQB } from './service/realization/realization.qb';
import { RealizationService } from './service/realization/realization.service';
import { ContractorController } from './service/client/contractor/contractor.controller';
import { DepartmentController } from './service/department/department.controller';
import { DepartmentService } from './service/department/department.service';
import { PlanReportService } from './service/report/plan-report.service';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { PartnerResolver } from './service/department/partner.resolver';
import { UserResolver } from './service/user/user.resolver';
import { OrderResolver } from './service/order/order.resolver';
import { OrderService } from './service/order/order.service';
import { OrderEntity } from './service/order/order.entity';
import { ItemEntity } from './service/order/item.entity';
import { ProductResolver } from './service/product/product.resolver';
import { HitService } from './service/hit/hit.service';
import { HitEntity } from './service/hit/hit.entity';
import { RightsService } from './service/rights/rights.service';
import { ComponentEntity } from './service/rights/component.entity';
import { RoleEntity } from './service/rights/role.entity';
import { ComponentUserEntity } from './service/rights/component-user.entity';
import { ComponentRoleEntity } from './service/rights/component-role.entity';
import { ModuleEntity } from './service/rights/module.entity';
import { ProfileResolver } from './service/profile/profile.resolver';
import { HitQb } from './service/hit/hit.qb';
import { PeriodService } from './utils/period.service';
import { OfferCalculatedResolver } from './service/offer/offer-calculated.resolver';
import { BasketService } from './service/order/basket.service';
import { BasketEntity } from './service/order/basket.entity';
import { KitEntity } from './service/kit/kit.entity';
import { KitMainEntity } from './service/kit/kit-main.entity';
import { ItemStatusEntity } from './service/order/item-status.entity';
import { KitResolver } from './service/kit/kit.resolver';
import { KitService } from './service/kit/kit.service';
import { AccountResolver } from './service/account/account.resolver';
import { AccountService } from './service/account/account.service';
import { ProductQb } from './service/product/product.qb';
import { KitQb } from './service/kit/kit.qb';
import { AlternativeResolver } from './service/alternative/alternative.resolver';
import { AlternativeEntity } from './service/alternative/alternative.entity';
import { AlternativeGroupEntity } from './service/alternative/alternative-group.entity';
import { AlternativeService } from './service/alternative/alternative.service';
import { ComplexReplaceService } from './service/complex/complex-replace.service';
import { ComplexReplaceEntity } from './service/complex/complex-replace.entity';
import { ComplexReplaceProductEntity } from './service/complex/complex-replace-product.entity';
import { ComplexReplaceImageEntity } from './service/complex/complex-replace-image.entity';
import { AssociatedEntity } from './service/associated/associated';
import { AssociatedService } from './service/associated/associated.service';
import { ProductStockService } from './service/product/product-stock.service';
import { BasketResolver } from './service/order/basket.resolver';
import { LoyaltyService } from './service/loyalty/loyalty.service';
import { LoyaltyProductImagesEntity } from './service/loyalty/loyalty-product-images.entity';
import { LoyaltyBrandRateEntity } from './service/loyalty/loyalty-brand-rate.entity';
import { LoyaltyEntity } from './service/loyalty/loyalty.entity';
import { LoyaltyProductEntity } from './service/loyalty/loyalty-product.entity';
import { RealizationResolver } from './service/realization/realization.resolver';
import { AppGateway } from './app.gateway';

@Module({
	imports: [
		HttpModule,
		ScheduleModule.forRoot(),
		PassportModule,
		MikroOrmModule.forRoot({ ...microOrmConfigDev }),
		MikroOrmModule.forFeature([
			CallProviderEntity,
			UserEntity,
			UserExtEntity,
			ContractorEntity,
			ClientEntity,
			AddressEntity,
			ClientAddressEntity,
			ClientContractorEntity,
			ClientContactEntity,
			ClientAccountEntity,
			CompanyEntity,
			ContactEntity,
			ContactPhoneEntity,
			DepartmentEntity,
			BrandEntity,
			PartnerEntity,
			ProductEntity,
			OfferEntity,
			PartnerMapEntity,
			DiscountBrandEntity,
			AccountEntity,
			RealizationEntity,
			RealizationProductEntity,
			CallEntity,
			ClientResponsibleMonthHistoryEntity,
			MeetingEntity,
			ClientResponsibleReportEntity,
			AvitoAdsEntity,
			LeadEntity,
			AvitoLocationsEntity,
			OrderEntity,
			ItemEntity,
			HitEntity,
			ComponentEntity,
			RoleEntity,
			ComponentUserEntity,
			ComponentRoleEntity,
			ModuleEntity,
			BasketEntity,
			KitEntity,
			KitMainEntity,
			ItemStatusEntity,
			AlternativeEntity,
			AlternativeGroupEntity,
			ComplexReplaceEntity,
			ComplexReplaceProductEntity,
			ComplexReplaceImageEntity,
			AssociatedEntity,
			LoyaltyEntity,
			LoyaltyBrandRateEntity,
			LoyaltyProductEntity,
			LoyaltyProductImagesEntity,
		]),
		GraphQLModule.forRoot<ApolloDriverConfig>({
			driver: ApolloDriver,
			autoSchemaFile: join(process.cwd(), 'apps/common/back.gql'),
			sortSchema: true,
			path: '/api/graphql',
		}),

		// GraphQLModule.forRootAsync({
		// 	driver: ApolloDriver,
		// 	imports: [MikroOrmModule],
		// 	useFactory: async (orm: MikroORM) => ({
		// 		driver: ApolloDriver,
		// 		autoSchemaFile: join(process.cwd(), 'apps/common/back-graphql-schema.gql'),
		// 		playground: true,
		// 		context: ({ req }) => {
		// 			// Оборачиваем запрос через RequestContext, создавая новый em для запроса
		// 			RequestContext.create(orm.em, () => {});
		// 			return { req, orm };
		// 		},
		// 	}),
		// 	inject: [MikroORM],
		// }),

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
		JwtModule.register({
			global: true,
			secret: JWT_SECRET,
			signOptions: { expiresIn: '1h' },
		}),
		CacheModule.register(),
		LeadModule,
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
		JwtStrategy,
		AppService,
		ProductService,
		UserService,
		UserExtService,
		CallProviderService,
		UserMapper,
		UserExtMapper,
		ClientService,
		ContractorService,
		OfferQb,
		ClientQb,
		OfferService,
		ClientResponsibleMonthHistoryService,
		AvitoService,
		LeadModule,
		ManagerService,
		RealizationService,
		DepartmentService,
		PlanReportService,
		PartnerResolver,
		UserResolver,
		// RealizationQB,
		OrderResolver,
		OrderService,
		ProductResolver,
		HitService,
		RightsService,
		ProfileResolver,
		HitQb,
		PeriodService,
		OfferCalculatedResolver,
		BasketService,
		KitResolver,
		KitService,
		AccountResolver,
		AccountService,
		ProductQb,
		KitQb,
		AlternativeResolver,
		AlternativeService,
		ComplexReplaceService,
		AssociatedService,
		ProductStockService,
		BasketResolver,
		LoyaltyService,
		RealizationResolver,
		AppGateway,
	],
	exports: [
		UserService,
		RealizationService,
		DepartmentService,
		ClientResponsibleMonthHistoryService,
		PlanReportService,
	],
})
export class AppModule implements NestModule {
	configure(consumer: MiddlewareConsumer) {
		consumer.apply(MikroOrmMiddleware).forRoutes('*');
	}
}
