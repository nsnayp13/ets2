import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';

// Entities
import { ALL_ENTITIES } from './entities';

// Services
import {
	UserService,
	UserExtService,
	CallProviderService,
	ClientService,
	ContractorService,
	OfferService,
	ClientResponsibleMonthHistoryService,
	AvitoService,
	ManagerService,
	RealizationService,
	DepartmentService,
	PlanReportService,
	OrderService,
	HitService,
	RightsService,
	BasketService,
	KitService,
	AccountService,
	AlternativeService,
	ComplexReplaceService,
	AssociatedService,
	ProductStockService,
	LoyaltyService,
	ProductService,
	PeriodService,
	ItemService,
	AccountDiscountService,
} from './index';

// Query Builders
import { OfferQb, ClientQb, HitQb, ProductQb, KitQb } from './index';

// Mappers
import { UserMapper, UserExtMapper } from './index';
import { OfferCalculationService } from './offer/offer-calculation.service';

@Module({
	imports: [MikroOrmModule.forFeature(ALL_ENTITIES)],
	providers: [
		// Services
		UserService,
		UserExtService,
		CallProviderService,
		ClientService,
		ContractorService,
		OfferService,
		ClientResponsibleMonthHistoryService,
		AvitoService,
		ManagerService,
		RealizationService,
		DepartmentService,
		PlanReportService,
		OrderService,
		HitService,
		RightsService,
		BasketService,
		KitService,
		AccountService,
		AlternativeService,
		ComplexReplaceService,
		AssociatedService,
		ProductStockService,
		LoyaltyService,
		ProductService,
		PeriodService,
		OfferCalculationService,
		ItemService,
		AccountDiscountService,

		// Query Builders
		OfferQb,
		ClientQb,
		HitQb,
		ProductQb,
		KitQb,

		// Mappers
		UserMapper,
		UserExtMapper,
	],
	exports: [
		MikroOrmModule,
		// Services
		UserService,
		UserExtService,
		CallProviderService,
		ClientService,
		ContractorService,
		OfferService,
		ClientResponsibleMonthHistoryService,
		AvitoService,
		ManagerService,
		RealizationService,
		DepartmentService,
		PlanReportService,
		OrderService,
		HitService,
		RightsService,
		BasketService,
		KitService,
		AccountService,
		AlternativeService,
		ComplexReplaceService,
		AssociatedService,
		ProductStockService,
		LoyaltyService,
		ProductService,
		PeriodService,
		OfferCalculationService,
		ItemService,
		AccountDiscountService,

		// Query Builders
		OfferQb,
		ClientQb,
		HitQb,
		ProductQb,
		KitQb,

		// Mappers
		UserMapper,
		UserExtMapper,
	],
})
export class ServiceModule {}
