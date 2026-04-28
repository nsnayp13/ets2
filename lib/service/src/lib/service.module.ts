import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { HttpModule } from '@nestjs/axios';

// Entities
import { ALL_ENTITIES } from './entities';
import { OffersOutgoingEntity } from './offer/offers-outgoing.entity';

// Services
import { SessionService } from './session/session.service';
import { UserService } from './user/user.service';

import { CallProviderService } from './call-provider/call-provider.service';
import { ClientService } from './client/client.service';
import { ClientHistoryService } from './client/client-history.service';
import { ContractorService } from './client/contractor/contractor.service';
import { Contractor1cService } from './client/contractor/contractor-1c.service';
import { OfferService } from './offer/offer.service';
import { ClientResponsibleMonthHistoryService } from './client/client-responsible-report/client-responsible-month-history.service';
import { AvitoService } from './avito/avito.service';
import { ManagerService } from './user/manager.service';
import { RealizationService } from './realization/realization.service';
import { DepartmentService } from './department/department.service';
import { PartnerPeriodMapService } from './department/partner-period-map/partner-period-map.service';
import { PlanReportService } from './report/plan-report.service';
import { OrderService } from './order/order.service';
import { HitService } from './hit/hit.service';
import { RightsService } from './rights/rights.service';
import { ComponentService } from './rights/component.service';
import { BasketService } from './order/basket.service';
import { KitService } from './kit/kit.service';
import { AccountService } from './account/account.service';
import { ContactService } from './contact/contact.service';
import { AlternativeService } from './alternative/alternative.service';
import { ComplexReplaceService } from './complex/complex-replace.service';
import { AssociatedService } from './associated/associated.service';
import { ProductStockService } from './product/stock/product-stock.service';
import { LoyaltyService } from './loyalty/loyalty.service';
import { LoyaltyProductService } from './loyalty/product/loyalty-product.service';
import { BonusCalculationService } from './bonus/bonus-calculation.service';
import { BonusPersonService } from './bonus/bonus-person.service';
import { YadirectService } from './ya-direct/yadirect.service';
import { BitrixService } from './bitrix/bitrix.service';
import { ProductService } from './product/product.service';
import { TaskService } from './task/task.service';
import { WarehouseOrderService } from './alfa-avto/warehouse-order.service';
import { OdataService } from './odata/odata.service';
import { ItemService } from './item/item.service';
import { OutboxTaskService } from './outbox-task/outbox-task.service';

// Query Builders
import { OfferQb } from './offer/offer.qb';
import { ClientQb } from './client/client.qb';
import { HitQb } from './hit/hit.qb';
import { ProductQb } from './product/product.qb';
import { KitQb } from './kit/kit.qb';
import { TaskQb } from './task/task.qb';

// Mappers
import { UserMapper } from './user/user.mapper';
import { OfferCalculationService } from './offer/offer-calculation.service';
import { PeriodService } from './utils/period.service';
import { BasketItemActualityService } from './order/basket-item-actuality.service';
import { OfferFacade } from './offer/offer.facade';
import { RefundRequestService } from './refund-request/refund-request.service';
import { RefundRequestChatMessageService } from './refund-request/refund-request-chat-message.service';
import { RefundRequestBitrixService } from './refund-request/refund-request-bitrix.service';
import { RefundBrandResponsibleService } from './refund/refund-brand-responsible.service';
import { RefundDocumentService } from './refund/refund-document.service';
import { RefundBrandDocumentService } from './refund/refund-brand-document.service';
import { PriceListService } from './pricelist/price-list.service';
import { PricelistOdataService } from './odata/pricelist-odata.service';
import { CatalogLevelService } from './catalog/catalog-level.service';
import { ChatGptService } from './chatgpt/chatgpt.service';
import { UserTableFilterService } from './user-table-filter/user-table-filter.service';

import { DataPreloaderService } from './graphql/data-preloader.service';
import { EnvConfigModule } from '@ets/config';
import { LeadService } from './client/lead/lead.service';
import { ClientStatService } from './client/stat/client-stat.service';
import {
	OdataBuilderServiceKA,
	OdataBuilderServiceKAWww,
	OdataBuilderServiceALFA,
	OdataBuilderServiceKATestPerehod,
} from './odata/odata-builder.service';
import { OneSDocumentStreamService } from './odata/one-s-document-stream.service';
import { HitOfferService } from './hit-offer';
import { CallService } from './call';
import { WinterraAIService } from './winterra-ai/winterra-ai.service';
import { DadataService } from './dadata/dadata.service';
import { MeetingService } from './client/meeting.service';
import { OfferRequestService } from './offer-request/offer-request.service';
import { OfferRequestAIService } from './offer-request/offer-request-ai.service';
import { FileStorageService } from './file-storage/file-storage.service';
import { AwsTextractService } from './aws-textract/aws-textract.service';
import { CompanyService } from './company/company.service';
import { ClientPotentialQueryService } from './client-potential-query/client-potential-query.service';
import { ClientAnalysService } from './client-analys/client-analys.service';
import { CompanyWizardService } from './company';
import { StoPostService } from './sto-post/sto-post.service';
import { StoRepairJobService } from './sto-repair-job/sto-repair-job.service';

@Module({
	imports: [
		MikroOrmModule.forFeature([...ALL_ENTITIES, OffersOutgoingEntity]),
		HttpModule,
		EnvConfigModule,
	],
	providers: [
		// Services
		SessionService,
		UserService,
		CallService,
		LeadService,
		CallProviderService,
		ClientService,
		ClientHistoryService,
		ContractorService,
		Contractor1cService,
		OfferService,
		ClientResponsibleMonthHistoryService,
		AvitoService,
		ManagerService,
		RealizationService,
		DepartmentService,
		PartnerPeriodMapService,
		PlanReportService,
		OrderService,
		HitService,
		RightsService,
		ComponentService,
		BasketService,
		KitService,
		AccountService,
		ContactService,
		AlternativeService,
		ComplexReplaceService,
		AssociatedService,
		ProductStockService,
		LoyaltyService,
		LoyaltyProductService,
		BonusCalculationService,
		BonusPersonService,
		YadirectService,
		BitrixService,
		ProductService,
		PeriodService,
		OfferCalculationService,
		ItemService,
		BasketItemActualityService,
		TaskService,
		WarehouseOrderService,
		RefundRequestService,
		RefundRequestChatMessageService,
		RefundRequestBitrixService,
		RefundBrandResponsibleService,
		RefundDocumentService,
		RefundBrandDocumentService,
		OdataService,
		OutboxTaskService,
		PriceListService,
		PricelistOdataService,
		ClientStatService,
		CatalogLevelService,
		ChatGptService,
		UserTableFilterService,
		WinterraAIService,
		DadataService,
		OfferRequestService,
		OfferRequestAIService,
		FileStorageService,
		AwsTextractService,
		MeetingService,
		CompanyService,
		ClientPotentialQueryService,
		ClientAnalysService,
		StoPostService,
		StoRepairJobService,
		// OData Services
		OdataBuilderServiceKA,
		OdataBuilderServiceKAWww,
		OdataBuilderServiceALFA,
		OdataBuilderServiceKATestPerehod,
		OneSDocumentStreamService,
		// Query Builders
		OfferQb,
		ClientQb,
		HitQb,
		ProductQb,
		KitQb,
		TaskQb,

		// Mappers
		UserMapper,

		OfferFacade,
		DataPreloaderService,
		HitOfferService,
		CompanyWizardService,
	],
	exports: [
		MikroOrmModule,
		// Services
		SessionService,
		UserService,
		CallService,
		LeadService,
		CallProviderService,
		ClientService,
		ClientHistoryService,
		ContractorService,
		Contractor1cService,
		OfferService,
		ClientResponsibleMonthHistoryService,
		AvitoService,
		ManagerService,
		RealizationService,
		DepartmentService,
		PartnerPeriodMapService,
		PlanReportService,
		OrderService,
		HitService,
		RightsService,
		ComponentService,
		BasketService,
		KitService,
		AccountService,
		ContactService,
		AlternativeService,
		ComplexReplaceService,
		AssociatedService,
		ProductStockService,
		LoyaltyService,
		LoyaltyProductService,
		BonusCalculationService,
		BonusPersonService,
		ProductService,
		PeriodService,
		OfferCalculationService,
		ItemService,
		BasketItemActualityService,
		TaskService,
		WarehouseOrderService,
		RefundRequestService,
		RefundRequestChatMessageService,
		RefundRequestBitrixService,
		RefundBrandResponsibleService,
		RefundDocumentService,
		RefundBrandDocumentService,
		PriceListService,
		PricelistOdataService,
		OdataService,
		OutboxTaskService,
		ClientStatService,
		CatalogLevelService,
		ChatGptService,
		UserTableFilterService,
		YadirectService,
		BitrixService,
		WinterraAIService,
		DadataService,
		OfferRequestService,
		OfferRequestAIService,
		FileStorageService,
		AwsTextractService,
		MeetingService,
		CompanyService,
		ClientPotentialQueryService,
		ClientAnalysService,
		StoPostService,
		StoRepairJobService,
		// OData Services
		OdataBuilderServiceKA,
		OdataBuilderServiceKAWww,
		OdataBuilderServiceALFA,
		OdataBuilderServiceKATestPerehod,
		OneSDocumentStreamService,
		// Query Builders
		OfferQb,
		ClientQb,
		HitQb,
		ProductQb,
		KitQb,
		TaskQb,

		// Mappers
		UserMapper,

		OfferFacade,

		DataPreloaderService,
		HitOfferService,
		CompanyWizardService,
	],
})
export class ServiceModule {}
