import { ChangeDetectionStrategy, Component, inject, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BasketModel } from '@common/back-gql/graphql';
import { LocalStorageService } from '../../../core/services/local-storage.service';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';

@Component({
	selector: 'ets-cart-item',
	imports: [CommonModule],
	templateUrl: './cart-item.component.html',
	styleUrl: './cart-item.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartItemComponent {
	@Input() item?: BasketModel;

	private localStorage = inject(LocalStorageService);
	private localStorageSyncService = inject(LocalStorageSyncService);

	onSelect() {
		if (!this.item?.id) return;
		const id = Number(this.item.id);
		this.localStorage.setItem('basketActiveId', id);
	}
}
