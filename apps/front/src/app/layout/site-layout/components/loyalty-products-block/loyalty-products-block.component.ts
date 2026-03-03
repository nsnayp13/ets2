import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs/operators';
import { LoyaltyProductOutput } from '../../../../../../../common/back-gql/graphql';
import { GET_WIRKSAM_SOUVENIRS } from '../../graphql/wirksam-souvenirs.query';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { SelectButtonModule } from 'primeng/selectbutton';
import { BasketStore, LoyaltyProductSelection } from '../../stores';
import { LoyaltyStore } from '../../stores/loyalty.store';

/**
 * Блок товаров за баллы — доступны при подключённой бонусной программе.
 * Показывает товары с basketProgram === false (покупка за баллы).
 * Стиль как у сувениров Wirksam: компактный блок, модалка с выбором.
 */
@Component({
	selector: 'ets-loyalty-products-block',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		DialogModule,
		ButtonModule,
		SelectButtonModule,
	],
	template: `
		@if (!hasLoyalty()) {
			<!-- Бонусная программа недоступна -->
		} @else if (loading()) {
			<div class="text-slate-600 text-sm py-3">Загрузка товаров за баллы...</div>
		} @else if (pointsItems().length === 0) {
			<!-- Нет товаров за баллы -->
		} @else {
			<div
				class="w-full flex flex-row rounded-2xl overflow-hidden border border-slate-200"
			>
				<div
					class="flex-1 min-w-0 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex flex-row gap-3 items-center"
				>
					<div class="flex flex-col">
						<h2 class="text-lg font-bold text-white tracking-tight m-0">
							Товары за баллы
						</h2>
						<p class="text-sm text-blue-100 m-0 font-onest">
							У вас {{ availablePointsForLoyalty() | number: '1.0-0' : 'ru-RU' }}
							баллов
						</p>
					</div>
					<button
						pButton
						type="button"
						class="!rounded-lg !text-sm !font-medium !px-4 !py-2 !bg-white !text-blue-700 hover:!bg-blue-50 !border-0 whitespace-nowrap"
						(click)="openModal()"
					>
						Выбрать товары за баллы
					</button>
				</div>
			</div>

			<p-dialog
				header="Товары за баллы"
				[visible]="modalVisible()"
				(visibleChange)="modalVisible.set($event)"
				[modal]="true"
				[style]="{
					width: '90vw',
					minWidth: '600px',
					maxWidth: '800px',
					minHeight: '500px',
				}"
				[contentStyle]="{
					overflow: 'hidden',
					minHeight: '350px',
					maxHeight: '70vh',
					display: 'flex',
					flexDirection: 'column',
				}"
				styleClass="rounded-2xl shadow-xl"
			>
				<div class="flex flex-col h-full min-h-[300px]">
					<p class="text-sm text-slate-600 mb-4">
						Доступно баллов:
						<strong>{{ availablePointsForLoyalty() | number: '1.0-0' : 'ru-RU' }}</strong>
					</p>
					<div class="flex-1 min-h-0 overflow-y-auto">
						<div class="grid grid-cols-2 gap-3 py-1">
							@for (item of modalFilteredItems(); track item.id) {
								<div
									class="rounded-xl bg-slate-50 border border-slate-100 p-4 hover:bg-slate-100 hover:border-blue-200/50 transition-all flex flex-col"
								>
									<ng-container
										*ngTemplateOutlet="cardContent; context: { item: item }"
									/>
									<button
										pButton
										type="button"
										class="mt-3 w-full !rounded-lg !text-sm"
										[disabled]="
											!canAddItem(item) || isItemInBasket(item)
										"
										(click)="addToBasket(item)"
									>
										{{
											isItemInBasket(item)
												? 'В корзине'
												: getAddButtonLabel(item)
										}}
									</button>
								</div>
							}
						</div>
					</div>
				</div>
				<ng-template pTemplate="footer">
					<button pButton type="button" class="!rounded-xl" (click)="closeModal()">
						Закрыть
					</button>
				</ng-template>
			</p-dialog>
		}

		<ng-template #cardContent let-item="item">
			<div class="flex flex-col gap-3 sm:flex-row sm:items-center">
				<div class="shrink-0 flex justify-center sm:justify-start">
					@if (item.files?.length && item.files[0]) {
						<img
							[src]="imageUrl(item.files[0].filepath)"
							[alt]="item.name"
							class="w-20 h-20 object-contain bg-white rounded-lg ring-1 ring-slate-100/80"
						/>
					}
				</div>
				<div class="flex flex-col min-w-0">
					<div class="uppercase font-semibold text-slate-800 text-[13px] tracking-wide">
						{{ item.name }}
					</div>
					<span
						class="inline-flex w-fit mt-1.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold px-2.5 py-0.5 font-onest"
					>
						{{ getItemPrice(item) | number: '1.0-0' : 'ru-RU' }} баллов
					</span>
					@if ((item.products?.length ?? 0) > 1 && hasParamValues(item)) {
						<select
							class="mt-2 border border-slate-200 bg-white py-1.5 px-2 rounded-lg text-xs text-slate-700 max-w-full focus:ring-2 focus:ring-blue-300/50 focus:border-blue-500"
							[ngModel]="getSelectedParamId(item)"
							(ngModelChange)="setSelectedParamId(item.id, $event)"
						>
							@for (p of item.products ?? []; track p.id) {
								<option [value]="p.id">{{ p.param || p.name }}</option>
							}
						</select>
					} @else if (item.products?.length === 1 && item.products?.[0]?.param) {
						<span class="text-xs text-slate-600 mt-1">
							{{ item.products?.[0]?.param }}
						</span>
					}
					@if (getSrok(item) > 0) {
						<span class="text-xs text-slate-500 mt-1">
							доставка через {{ getSrok(item) }} дн
						</span>
					}
				</div>
			</div>
		</ng-template>
	`,
})
export class LoyaltyProductsBlockComponent {
	private readonly apollo = inject(Apollo);
	private readonly basketStore = inject(BasketStore);
	private readonly loyaltyStore = inject(LoyaltyStore);

	private readonly _raw = signal<LoyaltyProductOutput[]>([]);
	private readonly _loading = signal(true);

	readonly loading = this._loading.asReadonly();

	/** Товары за баллы (basketProgram === false). */
	readonly pointsItems = computed(() =>
		this._raw().filter(p => p.basketProgram !== true),
	);

	/** Подключена ли бонусная программа. */
	readonly hasLoyalty = this.loyaltyStore.hasLoyalty;

	/** Доступные баллы с учётом уже выбранных товаров. */
	readonly availablePointsForLoyalty = computed(() => {
		const total = this.loyaltyStore.availablePoints();
		const used = this.basketStore.usedPointsForActiveBasket();
		return Math.max(0, total - used);
	});

	/** Выбранный param id по item id. */
	private readonly selectedParamByItemId = signal<Record<string, string>>({});

	modalVisible = signal(false);

	readonly modalFilteredItems = computed(() => this.pointsItems());

	constructor() {
		this.apollo
			.query<{ loyaltyProductsAccountCtx: LoyaltyProductOutput[] }>({
				query: GET_WIRKSAM_SOUVENIRS,
				fetchPolicy: 'network-only',
			})
			.pipe(map(res => res.data?.loyaltyProductsAccountCtx ?? []))
			.subscribe({
				next: list => {
					this._raw.set(list);
					this._loading.set(false);
				},
				error: () => this._loading.set(false),
			});
	}

	openModal(): void {
		this.modalVisible.set(true);
	}

	closeModal(): void {
		this.modalVisible.set(false);
	}

	/** Тот же формат что у сувениров */
	imageUrl(path: string): string {
		if (!path) return '';
		if (path.startsWith('http')) return path;
		const normalized = path.replace(/\\/g, '/').replace(/^\//, '');
		return `/${normalized}`;
	}

	hasParamValues(item: LoyaltyProductOutput): boolean {
		return item.products?.some(p => (p.param ?? '').trim() !== '') ?? false;
	}

	/** Срок доставки для выбранного варианта (param) — как в etsgroup9. */
	getSrok(item: LoyaltyProductOutput): number {
		const paramId = this.getSelectedParamId(item);
		const product = item.products?.find(p => p.id === paramId);
		const offers = product?.offers ?? [];
		if (offers.length === 0) return 0;
		return Math.max(...offers.map(o => o.srok ?? 0), 0);
	}

	getSelectedParamId(item: LoyaltyProductOutput): string {
		const products = item.products;
		if (!products?.length) return '';
		const id = this.selectedParamByItemId()[item.id];
		if (id && products.some(p => p.id === id)) return id;
		return products[0].id;
	}

	setSelectedParamId(itemId: string, paramId: string): void {
		this.selectedParamByItemId.update(m => ({ ...m, [itemId]: paramId }));
	}

	getItemPrice(item: LoyaltyProductOutput): number {
		return item.price ?? 0;
	}

	canAddItem(item: LoyaltyProductOutput): boolean {
		const price = this.getItemPrice(item);
		const available = this.availablePointsForLoyalty();
		return price > 0 && available >= price;
	}

	getAddButtonLabel(item: LoyaltyProductOutput): string {
		const price = this.getItemPrice(item);
		const available = this.availablePointsForLoyalty();
		if (price <= 0) return '—';
		if (available < price)
			return `Ещё ${Math.round(price - available).toLocaleString('ru-RU')} баллов`;
		return 'Добавить в корзину';
	}

	isItemInBasket(item: LoyaltyProductOutput): boolean {
		const selected = this.basketStore.selectedLoyaltyProductsForActiveBasket();
		return item.products?.some(p =>
			selected.some(s => s.paramId === p.id),
		) ?? false;
	}

	addToBasket(item: LoyaltyProductOutput): void {
		const paramId = this.getSelectedParamId(item);
		const product = item.products?.find(p => p.id === paramId);
		if (!product) return;

		const price = item.price ?? 0;
		const available = this.availablePointsForLoyalty();
		if (price <= 0 || available < price) return;

		const selection: LoyaltyProductSelection = {
			loyaltyProductName: item.name,
			paramId: product.id,
			paramValue: product.param ?? null,
			price,
			qty: 1,
			imagePath: item.files?.[0]?.filepath ?? null,
			srok: this.getSrok(item),
		};
		this.basketStore.addLoyaltyProduct(selection);
	}
}
