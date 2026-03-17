import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductPriceFormComponent } from '../../../shared/components/product-price-form/product-price-form.component';
import { CommonModule } from '@angular/common';

/**
 * Обёртка для роута /layout/admin/pricelists/:id.
 * Читает id из URL и рендерит форму только когда id получен.
 * Форма получает [componentProps]="{ id }" и сама загружает данные.
 */
@Component({
	selector: 'ets-pricelist-form-page',
	standalone: true,
	imports: [CommonModule, ProductPriceFormComponent],
	template: `
		<div class="h-screen w-full" *ngIf="id !== null">
			<ets-product-price-form
				[componentProps]="{ id: id! }"
				[isEditMode]="false"
			></ets-product-price-form>
		</div>
	`,
	styles: [
		`
			:host {
				display: block;
				width: 100%;
				height: 100vh;
			}
		`,
	],
})
export class PricelistFormPageComponent {
	private route = inject(ActivatedRoute);
	private router = inject(Router);

	/** id из роута — null пока не прочитан или редирект */
	id: number | null = null;

	constructor() {
		const idParam = this.route.snapshot.paramMap.get('id');
		if (idParam) {
			const parsed = parseInt(idParam, 10);
			if (!isNaN(parsed)) {
				this.id = parsed;
				return;
			}
		}
		this.router.navigate(['/layout/admin/pricelists']);
	}
}
