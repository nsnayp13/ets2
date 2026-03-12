import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductPriceFormComponent } from '../../../shared/components/product-price-form/product-price-form.component';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-pricelist-form-page',
	standalone: true,
	imports: [CommonModule, ProductPriceFormComponent],
	template: `
		<div class="h-screen w-full">
			<ets-product-price-form
				[componentProps]="{ id: pricelistId }"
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
export class PricelistFormPageComponent implements OnInit {
	private route = inject(ActivatedRoute);
	private router = inject(Router);

	public pricelistId = 0;

	ngOnInit() {
		this.route.paramMap.subscribe(params => {
			const idParam = params.get('id');
			if (idParam) {
				const id = parseInt(idParam, 10);
				if (!isNaN(id)) {
					this.pricelistId = id;
				} else {
					// Если ID невалидный, редиректим на список прайслистов
					this.router.navigate(['/layout/admin/pricelists']);
				}
			} else {
				// Если ID отсутствует, редиректим на список прайслистов
				this.router.navigate(['/layout/admin/pricelists']);
			}
		});
	}
}
