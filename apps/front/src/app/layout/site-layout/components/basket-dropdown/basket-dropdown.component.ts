import {
	Component,
	ElementRef,
	inject,
	input,
	output,
	signal,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BasketModel } from '../../../../../../../common/back-gql/graphql';
import { BasketStore } from '../../stores';
import { Popover } from 'primeng/popover';
import { ScrollPanel } from 'primeng/scrollpanel';

/**
 * BasketDropdown — двойная кнопка корзины в header.
 *
 * Левая часть: название активной корзины + кол-во → клик = переход на /layout/profile/baskets
 * Правая часть: стрелка → открывает popover со списком корзин (PrimeNG p-popover)
 * Внизу popover: кнопка "Добавить корзину" → input + сохранить
 *
 * При hideTriggers=true кнопки не рендерятся — открытие через togglePopover() извне (шапка: chevron рядом с ЛК).
 */
@Component({
	selector: 'ets-basket-dropdown',
	standalone: true,
	imports: [CommonModule, FormsModule, RouterLink, Popover, ScrollPanel],
	template: `
		<div class="relative flex items-center">
			@if (!hideTriggers()) {
				<!-- Мобильная: одна круглая иконка корзины -->
				<button
					type="button"
					class="flex items-center justify-center rounded-xl bg-[#e30613] w-10 h-10 p-0 text-white transition hover:bg-[#c80511] md:hidden"
					(click)="togglePopover($event)"
					[attr.aria-expanded]="popoverOpen()"
					aria-label="Корзина"
				>
					<span class="pi pi-shopping-cart" aria-hidden="true"></span>
				</button>

				<!-- Десктоп: название корзины + стрелка — макс. 120px, высота h-10, текст с многоточием -->
				<div class="hidden md:flex items-center max-w-[120px] h-10">
					<a
						#desktopTriggerBtn
						routerLink="/layout/profile/baskets"
						class="inline-flex items-center min-w-0 flex-1 gap-1 rounded-l-xl bg-[#e30613] h-10 px-2.5 text-sm font-medium text-white transition hover:bg-[#c80511]"
						[attr.aria-expanded]="popoverOpen()"
						[title]="basketStore.activeBasketTitle()"
					>
						<span class="shrink-0 text-base leading-none">🛒</span>
						<span class="min-w-0 truncate">{{ basketStore.activeBasketTitle() }}</span>
						<span class="shrink-0 text-xs text-white/80">({{ basketStore.totalItems() }})</span>
					</a>
					<button
						type="button"
						class="flex shrink-0 items-center justify-center w-8 h-10 rounded-r-xl bg-[#e30613] text-white transition hover:bg-[#c80511]"
						(click)="togglePopover($event)"
						[attr.aria-expanded]="popoverOpen()"
					>
						<span class="text-[10px] leading-none">{{ popoverOpen() ? '▲' : '▼' }}</span>
					</button>
				</div>
			}

			<p-popover
				#basketPopover
				[appendTo]="'body'"
				[baseZIndex]="10010"
				styleClass="basket-dropdown-popover !w-screen md:!w-auto md:!min-w-[280px] bg-white rounded-lg shadow-lg p-0 border border-gray-200"
				(onShow)="onPopoverShow()"
				(onHide)="onPopoverHide()"
			>
				<div class="flex flex-col max-h-[360px] min-h-0">
					<a
						routerLink="/layout/profile/baskets"
						(click)="popover?.hide()"
						class="flex items-center justify-center gap-2 w-full px-3 py-2.5 text-sm font-medium text-blue-600 hover:bg-blue-50 transition-colors border-b border-gray-100 no-underline"
					>
						<span class="pi pi-shopping-cart"></span>
						<span>Перейти в корзину</span>
					</a>
					<div class="h-fill min-h-0 overflow-hidden">
						<p-scrollpanel
							styleClass="basket-dropdown-scroll border-0"
							[style]="{ width: '100%' }"
						>
							<!-- Список корзин -->
							@for (basket of basketStore.baskets(); track basket.id) {
								<div
									class="flex items-center gap-2 px-3 py-2.5 text-sm cursor-pointer border-b border-gray-100 last:border-b-0 hover:bg-gray-50 transition-colors"
									[class.bg-blue-50]="basket.id === basketStore.activeBasketId()"
									[class.hover:bg-blue-100]="
										basket.id === basketStore.activeBasketId()
									"
									(click)="onSelect(basket)"
								>
									<span class="font-medium flex-1 truncate">
										{{ basket.title }}
									</span>
									<span
										class="text-xs text-gray-500 whitespace-nowrap font-onest"
									>
										{{ basket.offers.length }} шт. ·
										{{ basket.sum | number: '1.0-0' : 'ru-RU' }} ₽
									</span>
									@if (basket.id === basketStore.activeBasketId()) {
										<span class="text-blue-600 font-semibold text-sm">✓</span>
									}
								</div>
							}
						</p-scrollpanel>
					</div>

					<!-- Добавить корзину -->
					<div class="h-self border-t border-gray-200">
						@if (!creating()) {
							<button
								type="button"
								class="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
								(click)="startCreating()"
							>
								<span class="text-base leading-none">+</span>
								<span>Добавить корзину</span>
							</button>
						} @else {
							<div class="flex items-center gap-2 px-3 py-2">
								<input
									class="flex-1 px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:border-blue-500"
									type="text"
									placeholder="Название..."
									[ngModel]="newTitle()"
									(ngModelChange)="newTitle.set($event)"
									(keydown.enter)="onCreate()"
									(keydown.escape)="cancelCreating()"
									#newInput
								/>
								<button
									type="button"
									class="flex items-center justify-center w-8 h-8 rounded bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
									[disabled]="saving() || !newTitle().trim()"
									(click)="onCreate()"
									title="Сохранить"
								>
									@if (saving()) {
										<span class="text-xs">…</span>
									} @else {
										<svg
											xmlns="http://www.w3.org/2000/svg"
											class="w-4 h-4"
											viewBox="0 0 20 20"
											fill="currentColor"
										>
											<path
												fill-rule="evenodd"
												d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
												clip-rule="evenodd"
											/>
										</svg>
									}
								</button>
							</div>
						}
					</div>
				</div>
			</p-popover>
		</div>
	`,
})
export class BasketDropdownComponent {
	readonly basketStore = inject(BasketStore);

	/** Не показывать свои триггеры — только popover (управление из header). */
	readonly hideTriggers = input(false);

	/** Для родителя (шапка): синхронизация стрелки chevron с фактическим открытием popover. */
	readonly popoverOpenChange = output<boolean>();

	@ViewChild('basketPopover', { static: false }) popover?: Popover;
	@ViewChild('desktopTriggerBtn', { static: false })
	desktopTriggerBtn?: ElementRef<HTMLAnchorElement>;

	/** Состояние popover для стрелки и aria-expanded (синхронизируется через onShow/onHide). */
	readonly popoverOpen = signal(false);
	readonly creating = signal(false);
	readonly newTitle = signal('');
	readonly saving = signal(false);

	togglePopover(event: Event): void {
		if (!this.popover) return;
		this.popover.target =
			(event.currentTarget as HTMLElement) ?? this.desktopTriggerBtn?.nativeElement;
		this.popover.toggle(event);
	}

	/** Закрыть popover корзин (например при открытии меню ЛК). */
	closeBasketPopover(): void {
		this.popover?.hide();
	}

	onPopoverShow(): void {
		this.popoverOpen.set(true);
		this.popoverOpenChange.emit(true);
	}

	onPopoverHide(): void {
		this.popoverOpen.set(false);
		this.popoverOpenChange.emit(false);
		this.cancelCreating();
	}

	onSelect(basket: BasketModel): void {
		this.basketStore.selectBasket(basket);
		this.popover?.hide();
		this.cancelCreating();
	}

	startCreating(): void {
		this.creating.set(true);
		this.newTitle.set('');
	}

	cancelCreating(): void {
		this.creating.set(false);
		this.newTitle.set('');
		this.saving.set(false);
	}

	async onCreate(): Promise<void> {
		const title = this.newTitle().trim();
		if (!title || this.saving()) return;

		this.saving.set(true);
		try {
			await this.basketStore.createBasket(title);
			this.creating.set(false);
			this.newTitle.set('');
			this.popover?.hide();
		} catch {
			// Ошибка создания корзины — не логируем в консоль (no-console)
		} finally {
			this.saving.set(false);
		}
	}
}
