import { configModule, BULL_QUEUES, EnvConfigModule, CoreConfig } from '@ets/config';
import { DataBaseModule, DatabaseConfig } from '@ets/db-config';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { BullModule } from '@nestjs/bullmq';
import { MikroOrmMiddleware, MikroOrmModule } from '@mikro-orm/nestjs';
import { ServiceModule } from '@ets/service';
import { ScheduleModule } from '@nestjs/schedule';
import { CacheModule } from '@nestjs/cache-manager';
import { HttpModule } from '@nestjs/axios';
import { AuthGuard } from './guards/auth.guard';
import { JwtModule } from '@nestjs/jwt';
import { JwtConfig } from './jwt/jwt.config';
import { JwtConfigModule } from './jwt/jwt.config.module';
import { JwtService } from './jwt/jwt.service';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { AuthService } from './jwt/auth.service';
import { GraphQLJSON } from 'graphql-type-json';
import { join } from 'path';
import { AppGateway } from './app.gateway';
import { GraphQLContextInterceptor } from './graphql-context.interceptor';
import { RequestContextService } from './context/request-context.service';
import { GraphQLSubscriptionAuthModule } from './graphql-subscription-auth.module';
import { GraphQLSubscriptionAuthService } from './graphql-subscription-auth.service';
import { EventService } from '../event/event.service';

import {
	RealizationResolver,
	RealizationOutputResolver,
} from './api/realization/realization.resolver';
import { RealizationSummaryByClientDataLoader } from './api/realization/loaders/realization-summary-by-client.loader';
import { RealizationByClientDataLoader } from './api/realization/loaders/realization-by-client.loader';
import { RealizationCostSumDataLoader } from './api/realization/loaders/realization-cost-sum.loader';
import { RealizationByIdDataLoader } from './api/realization/loaders/realization-by-id.loader';
import { RealizationOutputMapper } from './api/realization/mappers/realization-output.mapper';
import { DepartmentResolver } from './api/department/department.resolver';
import { DepartmentPublicResolver } from './api/department/department-public.resolver';
import { DepartmentMapResolver } from './api/department-map/department-map.resolver';
import { DashOraProductMoveResolver } from './api/dash-ora-product-move/dash-ora-product-move.resolver';
import { DepartmentMapOutputMapper } from './api/department-map/mappers/department-map-output.mapper';
import { PartnerPeriodTypeResolver } from './api/partner-period-type/partner-period-type.resolver';
import { PartnerPeriodMapResolver } from './api/partner-period-map/partner-period-map.resolver';
import { PartnerPeriodMapOutputMapper } from './api/partner-period-map/mappers/partner-period-map-output.mapper';
import { ComponentResolver } from './api/component/component.resolver';
import { RefundBrandResponsibleResolver } from './api/refund-brand-responsible/refund-brand-responsible.resolver';
import { RefundBrandResponsibleOutputResolver } from './api/refund-brand-responsible/refund-brand-responsible-output.resolver';
import { ComponentOutputMapper } from './api/component/mappers/component-output.mapper';
import { CurrencyResolver } from './api/currency/currency.resolver';
import { CurrencyOutputMapper } from './api/currency/mappers/currency-output.mapper';
import { PriceTypeResolver } from './api/price-type/price-type.resolver';
import { SectionResolver } from './api/section/section.resolver';
import { RoleResolver } from './api/roles/role.resolver';
import { UserResolver, UserBaseOutputResolver } from './api/users/user.resolver';
import {
	ProductCalculatedResolver,
	ProductOfferResolver,
} from './api/product-calculated/product-calculated.resolver';
import { SessionResolver } from './api/sessions/session.resolver';
import { ProfileResolver } from './api/profile/profile.resolver';
import { OfferCalculatedResolver } from './api/offer-calculated/offer-calculated.resolver';
import { ProductInCatalogsDataLoader } from './api/offer-calculated/loaders/product-in-catalogs.loader';
import { KitResolver } from './api/kit/kit.resolver';
import { AccountResolver } from './api/accounts/account.resolver';
import { LegacyAccountResolver } from './api/accounts/legacy-account.resolver';
import { AlternativeResolver } from './api/alternative/alternative.resolver';
import { BasketResolver } from './api/basket/basket.resolver';
import {
	LoyaltyResolver,
	LoyaltyProductOutputResolver,
	LoyaltyOrderStatResolver,
} from './api/loyalty/loyalty.resolver';
import { LoyaltyProductOutputMapper } from './api/loyalty/mappers/loyalty-product-output.mapper';
import { LoyaltyOutputMapper } from './api/loyalty/mappers/loyalty-output.mapper';
import { LoyaltyBrandRateOutputMapper } from './api/loyalty/mappers/loyalty-brand-rate-output.mapper';
import { LoyaltyBrandRateDataLoader } from './api/loyalty/loaders/loyalty-brand-rate.loader';
import { LoyaltyProductParamOrderStatLoader } from './api/loyalty/loaders/loyalty-product-param-order-stat.loader';
import { OzonResolver } from './api/ozon/ozon.resolver';
import { OzonOutputMapper } from './api/ozon/mappers/ozon-output.mapper';
import { OzonBrandRateOutputMapper } from './api/ozon/mappers/ozon-brand-rate-output.mapper';
import { OzonDepartmentOutputMapper } from './api/ozon/mappers/ozon-department-output.mapper';
import { OzonBrandRateDataLoader } from './api/ozon/loaders/ozon-brand-rate.loader';
import { OzonDepartmentDataLoader } from './api/ozon/loaders/ozon-department.loader';
import { WarehouseOrderResolver } from './api/warehouse/warehouse-order.resolver';
import { RefundRequestResolver } from './api/refund-request/refund-request.resolver';
import {
	RefundRequestChatResolver,
	RefundRequestChatMessageOutputResolver,
} from './api/refund-request/refund-request-chat.resolver';
import { Upd1cService } from './api/refund-request/upd-1c.service';
import { RefundDocumentGenerateService } from './api/refund-request/refund-document-generate.service';
import { RefundGeneratedDocumentController } from './api/refund-request/refund-generated-document.controller';
import { RefundAttachmentUploadController } from './api/refund-request/refund-attachment-upload.controller';
import { RefundChatCustomerAttachmentsController } from './api/refund-request/refund-chat-customer-attachments.controller';
import { RefundChatCustomerAttachmentsZipService } from './api/refund-request/refund-chat-customer-attachments-zip.service';
import { RefundAttachmentUploadService } from './api/refund-request/refund-attachment-upload.service';
import { RefundRequestNotificationService } from './api/refund-request/refund-request-notification.service';
import { RefundRequestOutputMapper } from './api/refund-request/mappers/refund-request-output.mapper';
import { RefundRequestProductOutputMapper } from './api/refund-request/mappers/refund-request-product-output.mapper';
import { RefundRequestProductsDataLoader } from './api/refund-request/loaders/refund-request-products.loader';
import { RefundRequestChatUnreadDataLoader } from './api/refund-request/loaders/refund-request-chat-unread.loader';
import { ManagerReportResolver } from './api/manager/manager-report.resolver';
import { ClientResolver } from './api/client/client.resolver';
import { CompanyResolver } from './api/company/company.resolver';

import { PricelistResolver } from './api/pricelist/pricelist.resolver';
import { PricelistFileController } from './api/pricelist/pricelist-file.controller';
import { RefundBrandDocumentFileController } from './api/refund-brand-responsible/refund-brand-document-file.controller';
import { PricelistFileService } from './api/pricelist/pricelist-file.service';
import { RefundBrandDocumentFileService } from './api/refund-brand-responsible/refund-brand-document-file.service';
import { FileController } from './api/file/file.controller';
import { FileService } from './api/file/file.service';
import { UserImgController } from './api/user-img/user-img.controller';
import { PriceListUploadResolver } from './api/price-list-upload/price-list-upload.resolver';
import { PriceListUploadDataLoader } from './api/pricelist/loaders/price-upload.loader';
import { UserExtDataLoader } from './api/users/loaders/user-ext.loader';
import { UserDepartmentsDataLoader } from './api/users/loaders/user-departments.loader';
import { UserRolesDataLoader } from './api/users/loaders/user-roles.loader';
import { HeadUserDataLoader } from './api/users/loaders/head-user.loader';
import { UserOutputMapper } from './api/users/mappers/user-output.mapper';
import { UserExtOutputMapper } from './api/users/mappers/user-ext-output.mapper';
import { DepartmentOutputMapper } from './api/department/department-output.mapper';
import { FileOutputMapper } from './api/file/mappers/file-output.mapper';
import { SectionOutputMapper } from './api/section/section-output.mapper';
import { AccountBaseOutputMapper } from './api/accounts/mappers/account-base-output.mapper';
import { RoleOutputMapper } from './api/roles/mappers/role-output.mapper';
import { PrometheusModule } from './prometheus/prometheus.module';
import { GeoModule } from './api/geo/geo.module';
import { ExtApiModule } from './api/ext-api/ext-api.module';
import { ExtApiTokenResolver } from './api/ext-api/ext-api-token.resolver';
import { ExtApiTokenOutputMapper } from './api/ext-api/mappers/ext-api-token-output.mapper';
import { ExtApiTokenService } from './api/ext-api/ext-api-token.service';
import { PrometheusMiddleware } from './prometheus/prometheus.middleware';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';
import { AuthController } from './api/auth/auth.controller';
import { Ka1cController } from './api/integrations/ka1c.controller';
import { ClientController } from './api/client/client.controller';
import { LoyaltyController } from './api/loyalty/loyalty.controller';
import { EventController } from './api/integrations/event.controller';
import { WorkTimeController } from './api/system/work-time.controller';
import { TelegramController } from './api/integrations/telegram.controller';
import { UserExtResolver } from './api/users/user-ext.resolver';
import { CatalogLevelResolver } from './api/catalog/catalog-level.resolver';
import { CatalogProductResolver } from './api/catalog/catalog-product.resolver';
import { CatalogLevelOutputMapper } from './api/catalog/mappers/catalog-level-output.mapper';
import { UserBaseOutputMapper } from './api/users/mappers/user-base-output.mapper';
import { PriceListUploadOutputMapper } from './api/price-list-upload/price-list-upload-output.mapper';
import { PriceListUploadProductResolver } from './api/price-list-upload/price-list-upload-product.resolver';
import { PriceListUploadProductOutputMapper } from './api/price-list-upload/price-list-upload-product-output.mapper';
import { ClientDataLoader } from './api/client/loaders/client.loader';
import { ClientStatDataLoader } from './api/client/loaders/client-stat.loader';
import { ClientAccountFirstDateDataLoader } from './api/client/loaders/client-account-first-date.loader';
import { ClientCallFirstDateDataLoader } from './api/client/loaders/client-call-first-date.loader';
import { ClientCallLastDateDataLoader } from './api/client/loaders/client-call-last-date.loader';
import { ClientCallSuccessLastDateDataLoader } from './api/client/loaders/client-call-success-last-date.loader';
import { ClientInfoDataLoader } from './api/client/loaders/client-info.loader';
import { ClientCallDurationLast30DaysDataLoader } from './api/client/loaders/client-call-duration-last-30-days.loader';
import { ClientMonthsWithoutPurchaseDataLoader } from './api/client/loaders/client-months-without-purchase.loader';
import { ClientSalesDynamicsDataLoader } from './api/client/loaders/client-sales-dynamics.loader';
import { ClientResponsibleAssignedDateDataLoader } from './api/client/loaders/client-responsible-assigned-date.loader';
import { ClientPurchaseFrequencyDataLoader } from './api/client/loaders/client-purchase-frequency.loader';
import { ClientHitManagerPercentDataLoader } from './api/client/loaders/client-hit-manager-percent.loader';
import { ClientLoyaltySummaryByClientDataLoader } from './api/client/loaders/client-loyalty-summary.loader';
import { ClientOzonSummaryByClientDataLoader } from './api/client/loaders/client-ozon-summary.loader';
import { ClientCompanyHasRealizationDataLoader } from './api/client/loaders/client-company-has-realization.loader';
import { ClientMeetingLastDateDataLoader } from './api/client/loaders/client-meeting-last-date.loader';
import { ClientHasAccountEnabledDataLoader } from './api/client/loaders/client-has-account-enabled.loader';
import { ClientHasAccountEnabledApiDataLoader } from './api/client/loaders/client-has-account-enabled-api.loader';
import { ClientTypeServiceDataLoader } from './api/client/loaders/client-type-service.loader';
import { ClientResponsibleSubscriber } from './subscribers/client-responsible.subscriber';
import { TypeServiceOutputMapper } from './api/client/mappers/type-service-output.mapper';
import { CompanyHasAccountEnabledApiDataLoader } from './api/company/loaders/company-has-account-enabled-api.loader';
import { CompanyHasAccountEnabledAccessDataLoader } from './api/company/loaders/company-has-account-enabled-access.loader';
import { CompanyLoyaltyScopeDataLoader } from './api/company/loaders/company-loyalty-scope.loader';
import { CompanyOzonScopeDataLoader } from './api/company/loaders/company-ozon-scope.loader';
import { CompanyHasLoyaltyDataLoader } from './api/company/loaders/company-has-loyalty.loader';
import { CompanyDataLoader } from './api/company/loaders/company.loader';
import { AccountDataLoader } from './api/accounts/loaders/account.loader';
import { ClientLastActiveDataLoader } from './api/client/loaders/client-last-active.loader';
import { ContractorDataLoader } from './api/contractor/loaders/contractor.loader';
import { ContractorResolver } from './api/contractor/contractor.resolver';
import { ContractorAccountCtxResolver } from './api/contractor/contractor-account-ctx.resolver';
import { ClientOutputMapper } from './api/client/mappers/client-output.mapper';
import { CompanyOutputMapper } from './api/company/mappers/company-output.mapper';
import { AccountOutputMapper } from './api/accounts/mappers/account-output.mapper';
import { ContractorOutputMapper } from './api/contractor/mappers/contractor-output.mapper';
import { FKDataLoader } from './api/loaders/universal.loader';
import { PriceListOutputMapper } from './api/pricelist/price-list-output.mapper';
import { ClientStatDayOutputMapper } from './api/client/mappers/client-stat-day-output.mapper';
import { PriceTypeOutputMapper } from './api/pricelist/mappers/price-type-output.mapper';
import { MultiplicitySaleTemplateOutputMapper } from './api/pricelist/mappers/multiplicity-sale-template-output.mapper';
import { UserTableFilterResolver } from './api/user-table-filter/user-table-filter.resolver';
import { OfferResolver } from './api/offer/offer.resolver';
import { OfferOutputMapper } from './api/offer/mappers/offer-output.mapper';
import { BrandOutputMapper } from './api/brand/brand-output.mapper';
import { ProductOutputMapper } from './api/products/mappers/product-output.mapper';
import { ProductImageOutputMapper } from './api/products/mappers/product-image-output.mapper';
import { ProductParamOutputMapper } from './api/products/mappers/product-param-output.mapper';
import { ProductResolver } from './api/products/product.resolver';
import { ProductCrossesDataLoader } from './api/products/loaders/product-crosses.loader';
import { ProductImagesDataLoader } from './api/products/loaders/product-images.loader';
import { ProductParamsDataLoader } from './api/products/loaders/product-params.loader';
import { CallProviderResolver } from './api/calls/call-provider/call-provider.resolver';
import { BigIntScalar } from './scalars/bigint.scalar';
import { RefundRequestIdScalar } from './api/refund-request/refund-request-id.scalar';
import { Bitrix24Module } from './api/integrations/bitrix24.module';

//Регистрируем все ENUM для регистрации в gql
import * as ENUMS from './enums';
import { HitResolver, HitOutputMapper, HitSumDataLoader } from './api/hit';
import { HitItemStatusDataLoader } from './api/hit/loaders/hit-item-status.loader';
import { HitOfferResolver, HitOfferOutputMapper } from './api/hit-offer';
import { ItemResolver, ItemOutputMapper } from './api/item';
import { CallResolver, CallOutputMapper } from './api/call';
import { CallDataLoader } from './api/call/loaders/call.loader';
import { AddressDataLoader } from './api/address/loaders/address.loader';
import { AddressOutputMapper } from './api/address/mappers/address-output.mapper';
import { AddressResolver } from './api/address/address.resolver';
import { MeetingResolver } from './api/meeting/meeting.resolver';
import { MeetingOutputMapper } from './api/meeting/mappers/meeting-output.mapper';
import { TaskResolver } from './api/task/task.resolver';
import { TaskCommentResolver } from './api/task/task-comment.resolver';
import { TaskOutputMapper } from './api/task/mappers/task-output.mapper';
import { TaskClientNameDataLoader } from './api/task/loaders/task-client-name.loader';
import { ClientPotentialQueryResolver } from './api/client-potential-query/client-potential-query.resolver';
import { ClientPotentialQueryOutputMapper } from './api/client-potential-query/mappers/client-potential-query-output.mapper';
import { ClientAnalysResolver } from './api/client-analys/client-analys.resolver';
import { ClientAnalysOutputMapper } from './api/client-analys/mappers/client-analys-output.mapper';
import { CreditResolver } from './api/credit/credit.resolver';
import { CreditRepository } from './api/credit/credit.repository';
import { ContactDataLoader } from './api/contact/loaders/contact.loader';
import { ContactOutputMapper } from './api/contact/mappers/contact-output.mapper';
import { ContactPhoneOutputMapper } from './api/contact/mappers/contact-phone-output.mapper';
import { ContactResolver } from './api/contact/contact.resolver';
import { ContactPhonesDataLoader } from './api/contact/loaders/contact-phones.loader';
import { DiscountResolver } from './api/discount/discount.resolver';
import { DiscountOutputMapper } from './api/discount/discount-output.mapper';
import { DiscountBrandResolver } from './api/discount-brand/discount-brand.resolver';
import { DiscountBrandOutputMapper } from './api/discount-brand/discount-brand-output.mapper';
import { BrandResolver } from './api/brand/brand.resolver';
import {
	OrderResolver,
	OrderOutputMapper,
	OrderItemsDataLoader,
	OrderItemsCountDataLoader,
	OrderClientCompanyNameDataLoader,
	AccountClientResponsibleIdDataLoader,
	OrderByAccountDataLoader,
	OrderByCompanyDataLoader,
	OrderByClientDataLoader,
} from './api/order';
import {
	OfferRequestResolver,
	OfferRequestItemResolver,
} from './api/offer-request/offer-request.resolver';
import { OfferRequestController } from './api/offer-request/offer-request.controller';
import { ProductReportController } from './api/products/product-report.controller';
import { StoRepairBoardResolver } from './api/sto-repair-board/sto-repair-board.resolver';
import { StoRepairBoardOutputMapper } from './api/sto-repair-board/mappers/sto-repair-board-output.mapper';
import { OldEtsQueryController } from './api/old-ets-query/old-ets-query.controller';
import { OfferRequestOutputMapper } from './api/offer-request/mappers/offer-request-output.mapper';
import { OfferRequestItemOutputMapper } from './api/offer-request/mappers/offer-request-item-output.mapper';
import { OfferRequestMessageOutputMapper } from './api/offer-request/mappers/offer-request-message-output.mapper';
import { PubSubModule } from './pubsub/pubsub.module';

@Module({
	imports: [
		configModule,
		EnvConfigModule,
		JwtConfigModule,
		HttpModule,
		ScheduleModule.forRoot(),
		ThrottlerModule.forRoot({
			throttlers: [
				{
					name: 'strict', // Строгий - для auth
					ttl: 60000,
					limit: 15,
				},
				{
					name: 'normal', // Обычный - для остальных
					ttl: 60000,
					limit: 100,
				},
			],
		}),
		MikroOrmModule.forRootAsync({
			driver: PostgreSqlDriver,
			imports: [DataBaseModule],
			inject: [DatabaseConfig],
			useFactory: (dbConfig: DatabaseConfig) => dbConfig.mikroOrmOptions(),
		}),
		PubSubModule,
		ServiceModule,
		PrometheusModule,
		GeoModule,
		ExtApiModule,
		GraphQLModule.forRootAsync<ApolloDriverConfig>({
			driver: ApolloDriver,
			imports: [EnvConfigModule, ServiceModule, GraphQLSubscriptionAuthModule],
			inject: [CoreConfig, GraphQLSubscriptionAuthService],
			useFactory: (_coreConfig: CoreConfig, authService: GraphQLSubscriptionAuthService) => {
				// Создаем функцию onConnect с авторизацией через сервис
				const onConnectHandler = async (context: any): Promise<Record<string, unknown>> => {
					const { connectionParams } = context;
					const authResult = await authService.authenticateConnection(connectionParams);
					// Мутируем context.extra — graphql-ws использует его при subscribe
					if (context.extra === undefined) context.extra = {};
					Object.assign(context.extra, authResult);
					return authResult;
				};

				// Обработчик отключения клиента (после успешного подключения)
				const onDisconnectHandler = (context: any, code: number, reason: string) => {
					const accountId = context?.extra?.req?.account?.id;
					const userId = context?.extra?.req?.user?.id;
					console.log('[GraphQL WS] Client disconnected', {
						accountId,
						userId,
						code,
						reason,
					});
					// Здесь можно добавить очистку ресурсов, обновление статуса пользователя и т.д.
				};

				// Обработчик закрытия соединения (всегда вызывается, даже если onConnect не выполнился)
				const onCloseHandler = (context: any, code: number, reason: string) => {
					console.log('[GraphQL WS] Socket closed', {
						code,
						reason,
						hasContext: !!context,
					});
					// Финальная очистка ресурсов
				};

				return {
					autoSchemaFile: join(process.cwd(), 'apps/common/back.gql'),
					sortSchema: true,
					path: '/graphql',
					useGlobalPrefix: true, // итоговый путь /api/graphql
					resolvers: {
						JSON: GraphQLJSON,
					},
					context: (opts: {
						req?: unknown;
						res?: unknown;
						connection?: unknown;
						extra?: unknown;
						connectionParams?: Record<string, string>;
					}) => {
						const { req, res, connection, extra } = opts;
						// graphql-ws: opts = Context с extra, connectionParams (без connection)
						// Apollo: opts = { connection, extra }
						const wsExtra = (extra ??
							(connection as Record<string, unknown>)?.extra) as
							| { req?: { headers?: Record<string, string>; account?: unknown } }
							| undefined;
						const connectionParams = (opts.connectionParams ??
							(connection as Record<string, unknown>)?.connectionParams) as
							| Record<string, string>
							| undefined;

						if (wsExtra || connectionParams) {
							let reqForCtx = wsExtra?.req;
							if (!reqForCtx?.headers && connectionParams) {
								reqForCtx = {
									headers: {
										authorization:
											connectionParams.Authorization ??
											connectionParams.authorization ??
											'',
										'account-id':
											connectionParams['Account-Id'] ??
											connectionParams['account-id'] ??
											'',
									},
								};
							}
							console.log('[GraphQL Context] WS subscription:', {
								hasExtra: !!wsExtra,
								hasReq: !!reqForCtx,
								hasAccount: !!reqForCtx?.account,
								hasHeaders: !!reqForCtx?.headers,
							});
							return { req: reqForCtx || {} };
						}
						return { req, res };
					},
					playground: true, //coreConfig.env === Environments.DEVELOPMENT,
					introspection: true, //coreConfig.env === Environments.DEVELOPMENT,
					subscriptions: {
						'graphql-ws': {
							onConnect: onConnectHandler,
							onDisconnect: onDisconnectHandler,
							onClose: onCloseHandler,
						},
						'subscriptions-transport-ws': false,
					},
				};
			},
		}),
		JwtModule.registerAsync({
			imports: [EnvConfigModule, JwtConfigModule],
			inject: [JwtConfig],
			useFactory: (jwtConfig: JwtConfig) => ({
				global: true,
				secret: jwtConfig.secret,
				signOptions: { expiresIn: '1h' },
			}),
		}),
		BullModule.forRootAsync({
			imports: [EnvConfigModule],
			inject: [CoreConfig],
			useFactory: (coreConfig: CoreConfig) => ({
				connection: {
					host: coreConfig.redisHost,
					port: coreConfig.redisPort,
					password: coreConfig.redisPassword,
					username: coreConfig.redisUsername,
				},
			}),
		}),
		BullModule.registerQueue({
			name: 'TELEGRAM',
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.CALLS,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.MANGO,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.ORDERS,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.ORDERS_1C,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.Events,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.HIT,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.ACCOUNT,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.NOTIFICATIONS,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.ONE_S,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.PRICELIST_UPLOADS,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.BITRIX,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.CLIENT_ANALYS,
		}),
		BullModule.registerQueue({
			name: BULL_QUEUES.BITRIX_CHAT,
		}),
		CacheModule.register(),
		Bitrix24Module,
	],
	controllers: [
		AuthController,
		Ka1cController,
		ClientController,
		LoyaltyController,
		EventController,
		WorkTimeController,
		TelegramController,
		PricelistFileController,
		FileController,
		OfferRequestController,
		UserImgController,
		ProductReportController,
		OldEtsQueryController,
		RefundBrandDocumentFileController,
		RefundGeneratedDocumentController,
		RefundAttachmentUploadController,
		RefundChatCustomerAttachmentsController,
	],
	providers: [
		AuthGuard,
		AuthService,
		JwtService,
		EventService,
		RequestContextService,
		ClientResponsibleSubscriber,
		DepartmentResolver,
		DepartmentPublicResolver,
		DepartmentMapResolver,
		DashOraProductMoveResolver,
		DepartmentMapOutputMapper,
		PartnerPeriodTypeResolver,
		PartnerPeriodMapResolver,
		PartnerPeriodMapOutputMapper,
		ComponentResolver,
		RefundBrandResponsibleResolver,
		RefundBrandResponsibleOutputResolver,
		ComponentOutputMapper,
		CurrencyResolver,
		CurrencyOutputMapper,
		PriceTypeResolver,
		SectionResolver,
		RoleResolver,
		UserResolver,
		UserBaseOutputResolver,
		SessionResolver,
		// RealizationQB,
		OrderResolver,
		ProductCalculatedResolver,
		ProductOfferResolver,
		ProfileResolver,
		ExtApiTokenOutputMapper,
		ExtApiTokenService,
		ExtApiTokenResolver,
		OfferCalculatedResolver,
		ProductInCatalogsDataLoader,
		KitResolver,
		AccountResolver,
		LegacyAccountResolver,
		AlternativeResolver,
		BasketResolver,
		RealizationResolver,
		RealizationOutputResolver,
		RealizationSummaryByClientDataLoader,
		RealizationByClientDataLoader,
		RealizationCostSumDataLoader,
		RealizationByIdDataLoader,
		RealizationOutputMapper,
		LoyaltyResolver,
		LoyaltyProductOutputResolver,
		LoyaltyOrderStatResolver,
		LoyaltyProductOutputMapper,
		LoyaltyOutputMapper,
		LoyaltyBrandRateOutputMapper,
		LoyaltyBrandRateDataLoader,
		LoyaltyProductParamOrderStatLoader,
		OzonResolver,
		OzonOutputMapper,
		OzonBrandRateOutputMapper,
		OzonDepartmentOutputMapper,
		OzonBrandRateDataLoader,
		OzonDepartmentDataLoader,
		WarehouseOrderResolver,
		AppGateway,
		GraphQLContextInterceptor,
		RefundRequestResolver,
		RefundRequestChatResolver,
		RefundRequestChatMessageOutputResolver,
		Upd1cService,
		RefundDocumentGenerateService,
		RefundRequestOutputMapper,
		RefundRequestProductOutputMapper,
		RefundRequestProductsDataLoader,
		RefundRequestChatUnreadDataLoader,
		RefundAttachmentUploadService,
		RefundChatCustomerAttachmentsZipService,
		RefundRequestNotificationService,
		ManagerReportResolver,
		ClientResolver,
		CompanyResolver,
		ContractorResolver,
		ContractorAccountCtxResolver,
		PricelistResolver,
		PricelistFileService,
		FileService,
		RefundBrandDocumentFileService,
		PriceListUploadResolver,
		PriceListUploadProductResolver,
		PriceListUploadProductOutputMapper,
		PriceListUploadDataLoader,
		UserExtDataLoader,
		UserRolesDataLoader,
		UserDepartmentsDataLoader,
		HeadUserDataLoader,
		UserOutputMapper,
		UserExtOutputMapper,
		DepartmentOutputMapper,
		SectionOutputMapper,
		AccountBaseOutputMapper,
		RoleOutputMapper,
		FileOutputMapper,
		UserExtResolver,
		CatalogLevelResolver,
		CatalogProductResolver,
		CatalogLevelOutputMapper,
		UserBaseOutputMapper,
		PriceListUploadOutputMapper,
		ClientDataLoader,
		ClientStatDataLoader,
		ClientAccountFirstDateDataLoader,
		ClientCallFirstDateDataLoader,
		ClientCallLastDateDataLoader,
		ClientCallSuccessLastDateDataLoader,
		ClientInfoDataLoader,
		ClientCallDurationLast30DaysDataLoader,
		ClientMonthsWithoutPurchaseDataLoader,
		ClientSalesDynamicsDataLoader,
		ClientResponsibleAssignedDateDataLoader,
		ClientPurchaseFrequencyDataLoader,
		ClientHitManagerPercentDataLoader,
		ClientLoyaltySummaryByClientDataLoader,
		ClientOzonSummaryByClientDataLoader,
		ClientCompanyHasRealizationDataLoader,
		ClientMeetingLastDateDataLoader,
		ClientHasAccountEnabledDataLoader,
		ClientHasAccountEnabledApiDataLoader,
		ClientTypeServiceDataLoader,
		TypeServiceOutputMapper,
		CompanyHasAccountEnabledApiDataLoader,
		CompanyHasAccountEnabledAccessDataLoader,
		CompanyLoyaltyScopeDataLoader,
		CompanyOzonScopeDataLoader,
		CompanyHasLoyaltyDataLoader,
		CompanyDataLoader,
		AccountDataLoader,
		ClientLastActiveDataLoader,
		CallDataLoader,
		ContractorDataLoader,
		ClientOutputMapper,
		ClientStatDayOutputMapper,
		CompanyOutputMapper,
		AccountOutputMapper,
		ContractorOutputMapper,
		FKDataLoader,
		PriceListOutputMapper,
		PriceTypeOutputMapper,
		MultiplicitySaleTemplateOutputMapper,
		UserTableFilterResolver,
		OfferResolver,
		OfferOutputMapper,
		BrandOutputMapper,
		OfferRequestResolver,
		OfferRequestItemResolver,
		OfferRequestOutputMapper,
		OfferRequestItemOutputMapper,
		OfferRequestMessageOutputMapper,
		StoRepairBoardResolver,
		StoRepairBoardOutputMapper,
		ProductOutputMapper,
		ProductImageOutputMapper,
		ProductParamOutputMapper,
		ProductResolver,
		ProductCrossesDataLoader,
		ProductImagesDataLoader,
		ProductParamsDataLoader,
		CallProviderResolver,
		BigIntScalar,
		RefundRequestIdScalar,
		HitResolver,
		HitOutputMapper,
		HitItemStatusDataLoader,
		HitSumDataLoader,
		HitOfferResolver,
		HitOfferOutputMapper,
		ItemResolver,
		ItemOutputMapper,
		CallResolver,
		CallOutputMapper,
		OrderOutputMapper,
		OrderItemsDataLoader,
		OrderItemsCountDataLoader,
		OrderClientCompanyNameDataLoader,
		AccountClientResponsibleIdDataLoader,
		OrderByAccountDataLoader,
		OrderByCompanyDataLoader,
		OrderByClientDataLoader,
		AddressDataLoader,
		AddressOutputMapper,
		AddressResolver,
		ContactResolver,
		ContactDataLoader,
		ContactPhonesDataLoader,
		ContactOutputMapper,
		ContactPhoneOutputMapper,
		DiscountResolver,
		DiscountOutputMapper,
		DiscountBrandResolver,
		DiscountBrandOutputMapper,
		BrandResolver,
		MeetingResolver,
		MeetingOutputMapper,
		TaskResolver,
		TaskCommentResolver,
		TaskOutputMapper,
		TaskClientNameDataLoader,
		ClientPotentialQueryResolver,
		ClientPotentialQueryOutputMapper,
		ClientAnalysResolver,
		ClientAnalysOutputMapper,
		CreditResolver,
		CreditRepository,
	],
})
export class AppModule implements NestModule {
	enums = ENUMS;
	configure(consumer: MiddlewareConsumer) {
		consumer.apply(MikroOrmMiddleware).forRoutes('*');
		consumer.apply(PrometheusMiddleware).forRoutes('*');
	}
}
