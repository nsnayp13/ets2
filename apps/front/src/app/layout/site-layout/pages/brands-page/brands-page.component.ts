import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ImgComponent } from '@ui/components/img/img.component';
import { BrandsService, Brand } from '@app/pages/site/brands/brands.service';

@Component({
	selector: 'app-brands-page',
	standalone: true,
	imports: [CommonModule, ImgComponent],
	template: `
		<div class="max-w-7xl mx-auto px-4 py-8">
			<h1 class="text-3xl md:text-4xl font-bold text-gray-900 mb-8">Поставщики</h1>
			<div
				class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4"
			>
				@for (brand of brands; track brand.name) {
					<a
						[href]="brand.link"
						target="_blank"
						rel="noopener"
						class="flex items-center justify-center p-4 bg-white rounded-lg shadow-sm hover:shadow-md border border-gray-100 transition"
					>
						<lib-img
							[src]="brand.src"
							height="82px"
							objectFit="contain"
						></lib-img>
					</a>
				}
			</div>
		</div>
	`,
})
export class BrandsPageComponent implements OnInit {
	brands: Brand[] = [];
	private brandsService = inject(BrandsService);

	ngOnInit() {
		this.brandsService.getBrands().subscribe(list => (this.brands = list));
	}
}
