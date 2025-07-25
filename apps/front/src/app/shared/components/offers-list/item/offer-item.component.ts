import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgIf } from '@angular/common';
import { OfferCalculated } from '@common/back-gql/graphql';
import { CurrencyFormatDirective } from '../../../directives/currency-format.directive';
import { TagComponent } from '@ui/components/tag/tag.component';

@Component({
	selector: 'ets-offer-item',
	imports: [NgIf, CurrencyFormatDirective, TagComponent],
	templateUrl: './offer-item.component.html',
	styleUrl: './offer-item.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class OfferItemComponent {
	@Input() offer!: OfferCalculated;
	@Input() isFirst = true;
	@Input() isListMode = false;

	/** Возвращает логотип бренда */
	public getBrandLogo(brand: string): string {
		const brandLogos: Record<string, string> = {
			ZF: 'logo-zf.svg',
			SACHS: 'logo-sachs.svg',
			LEMFORDER: 'logo-lemforder.svg',
			BOSCH: 'logo-bosch.svg',
			CONTINENTAL: 'logo-continental.svg',
		};
		return brandLogos[brand?.toUpperCase()] || 'mock.svg';
	}

	/** Парсит вес из строки в число */
	public parseWeight(weight: string | number | null | undefined): number {
		if (typeof weight === 'number') return weight;
		if (typeof weight === 'string') {
			const parsed = parseFloat(weight.replace(',', '.'));
			return isNaN(parsed) ? 0 : parsed;
		}
		return 0;
	}
}
