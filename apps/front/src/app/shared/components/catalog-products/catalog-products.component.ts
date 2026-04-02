import {
	ChangeDetectionStrategy,
	Component,
	EventEmitter,
	HostListener,
	Input,
	Output,
	inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import type { CatalogProductOutput, CatalogProductActionType } from '@common/back-gql/graphql';
import { CircleStatusComponent } from '@ui/components/circle-status/circle-status.component';
import { CatalogProductsService } from './service/catalog-products.service';
import { CardComponent } from '@ui/components/card/card.component';

@Component({
	selector: 'ets-catalog-products',
	standalone: true,
	imports: [CommonModule, CircleStatusComponent, CardComponent],
	templateUrl: './catalog-products.component.html',
	styleUrls: ['./catalog-products.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogProductsComponent {
	@Input() products: CatalogProductOutput[] = [];
	@Input() activeId: number | null = null;
	@Input() menuOpenId: number | null = null;
	/** Дополнительные CSS-классы на корневом контейнере списка (как PrimeNG `styleClass`). */
	@Input() styleClass = '';

	@Output() activeToggle = new EventEmitter<number>();
	@Output() menuToggle = new EventEmitter<number>();
	@Output() menuClose = new EventEmitter<void>();
	@Output() productClick = new EventEmitter<CatalogProductOutput>();
	@Output() productHover = new EventEmitter<CatalogProductOutput>();

	trackById = (index: number, item: CatalogProductOutput) => (item?.id as number) || index;

	private readonly catalogProductsService = inject(CatalogProductsService);

	// Закрытие по клику вне меню
	@HostListener('document:click')
	onDocumentClick(): void {
		if (this.menuOpenId !== null) {
			this.menuClose.emit();
		}
	}

	getImageSrc(nameOrId: string | number): string {
		return this.catalogProductsService.getImageUrl(nameOrId);
	}

	getActionTypeLabel(actionType: CatalogProductActionType | null | undefined): string {
		if (!actionType) return '';
		switch (actionType) {
			case 'HIT':
				return 'Пробит';
			case 'ORDER':
				return 'Куплен';
			default:
				return '';
		}
	}
}
