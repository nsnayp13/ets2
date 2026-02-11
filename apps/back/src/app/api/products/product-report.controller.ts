import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProductService } from '@ets/service';
import { ReportOffersOurOutput } from './model/report-offers-our.output';

@ApiTags('product')
@Controller('product')
export class ProductReportController {
	constructor(private readonly productService: ProductService) {}

	@ApiOperation({ summary: 'Отчёт по наличию (offer_stock_mv)' })
	@Get('reportOfferStock')
	async reportOfferStock(): Promise<ReportOffersOurOutput[]> {
		return this.productService.reportOffersOur() as Promise<ReportOffersOurOutput[]>;
	}
}
