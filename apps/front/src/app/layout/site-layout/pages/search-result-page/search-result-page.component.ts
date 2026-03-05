import {
	ChangeDetectionStrategy,
	Component,
	inject,
	OnInit,
	OnDestroy,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { ProductOutput } from '@common/back-gql/graphql';
import { GET_PRODUCTS_SEARCH } from '../../graphql';

export interface SearchResultItem {
	id: number;
	brand: string;
	oem: string;
	name: string;
	imagePath?: string;
}

@Component({
	selector: 'ets-search-result-page',
	standalone: true,
	imports: [CommonModule, RouterLink],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="max-w-7xl mx-auto px-4 py-8">
			<!-- Breadcrumbs -->
			<nav class="my-4" aria-label="Хлебные крошки">
				<ol class="flex flex-wrap items-center gap-2 text-sm text-gray-600">
					<li>
						<a routerLink="/layout/main" class="hover:text-orange-600">Главная</a>
					</li>
					<li aria-hidden="true">/</li>
					<li class="font-medium text-gray-900">Результаты поиска</li>
				</ol>
			</nav>

			<h1 class="text-2xl md:text-3xl font-bold text-gray-900 mb-6">
				Результаты поиска
				@if (searchQuery()) {
					<span class="font-normal text-gray-600">«{{ searchQuery() }}»</span>
				}
			</h1>

			@if (loading()) {
				<div class="flex justify-center items-center py-16">
					<div class="text-gray-600">Загрузка...</div>
				</div>
			}

			@if (!loading() && results().length === 0) {
				<div class="rounded-lg bg-gray-50 border border-gray-200 p-8 text-center">
					<p class="text-gray-600 mb-2">Ничего не найдено</p>
					<p class="text-sm text-gray-500">Попробуйте изменить запрос или поискать по другому артикулу</p>
				</div>
			}

			@if (!loading() && results().length > 0) {
				<div
					class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
				>
					@for (item of results(); track item.id) {
						<a
							[routerLink]="['/layout/product', item.brand, item.oem]"
							class="group flex flex-col bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md hover:border-orange-200 transition"
						>
							<!-- Изображение или заглушка -->
							<div
								class="aspect-square w-full mb-3 rounded-lg bg-gray-100 flex items-center justify-center overflow-hidden"
							>
								@if (item.imagePath) {
									<img
										[src]="getImageUrl(item.imagePath)"
										[alt]="item.name || item.oem"
										class="w-full h-full object-contain group-hover:scale-105 transition"
									/>
								} @else {
									<span class="text-gray-400 text-4xl">📦</span>
								}
							</div>
							<!-- Бренд и артикул -->
							<div class="flex items-center gap-2 mb-1">
								<span class="font-semibold text-gray-900 text-sm">
									{{ item.brand }}
								</span>
								<span class="text-orange-600 font-medium text-sm">
									{{ item.oem }}
								</span>
							</div>
							<!-- Название -->
							<p class="text-gray-600 text-sm line-clamp-3 flex-1">
								{{ item.name || item.oem }}
							</p>
						</a>
					}
				</div>
			}
		</div>
	`,
})
export class SearchResultPageComponent implements OnInit, OnDestroy {
	private readonly route = inject(ActivatedRoute);
	private readonly apollo = inject(Apollo);
	private routeSub?: Subscription;

	readonly searchQuery = signal('');
	readonly loading = signal(true);
	readonly results = signal<SearchResultItem[]>([]);

	ngOnInit(): void {
		this.applyQuery(this.route.snapshot.queryParams['q'] ?? '');
		this.routeSub = this.route.queryParams.subscribe(params => {
			this.applyQuery(params['q'] ?? '');
		});
	}

	ngOnDestroy(): void {
		this.routeSub?.unsubscribe();
	}

	private applyQuery(q: string): void {
		this.searchQuery.set(q);
		if (q.trim()) {
			this.loadSearchResults(q.trim());
		} else {
			this.results.set([]);
			this.loading.set(false);
		}
	}

	private async loadSearchResults(query: string): Promise<void> {
		this.loading.set(true);
		this.results.set([]);

		try {
			const trimmed = query.trim();
			if (!trimmed) {
				this.loading.set(false);
				return;
			}

			const productsQuery = (filter: { oemSearch?: string; nameSearch?: string }) =>
				firstValueFrom(
					this.apollo
						.query<{ products: ProductOutput[] }>({
							query: GET_PRODUCTS_SEARCH,
							variables: { filter },
							fetchPolicy: 'network-only',
							errorPolicy: 'all',
						})
						.pipe(map(r => r.data?.products ?? [])),
				);

			const [byOem, byName] = await Promise.all([
				productsQuery({ oemSearch: trimmed }),
				productsQuery({ nameSearch: trimmed }),
			]);

			const seen = new Set<string>();
			const merged: SearchResultItem[] = [];
			for (const p of [...byOem, ...byName]) {
				const key = String(p.id);
				if (seen.has(key)) continue;
				seen.add(key);
				const brand = p.brand?.code ?? p.brand?.name ?? '';
				const imagePath = p.images?.[0]?.path;
				merged.push({
					id: Number(p.id),
					brand,
					oem: p.oem ?? '',
					name: p.name ?? '',
					imagePath,
				});
			}
			this.results.set(merged.slice(0, 50));
		} catch {
			this.results.set([]);
		} finally {
			this.loading.set(false);
		}
	}

	getImageUrl(path: string): string {
		return `https://api.etsgroup.ru/productImages/${path}`;
	}
}
