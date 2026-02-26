import { Component, inject, ViewChild, ElementRef, effect, afterNextRender } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Popover } from 'primeng/popover';
import { CitySignalStore } from '../../stores';
import type { DepartmentSite } from '../../services/city-detection.service';

@Component({
	selector: 'ets-city-plaque',
	standalone: true,
	imports: [CommonModule, Popover],
	template: `
		<div class="flex items-center gap-1 shrink-0">
			@if (store.detecting()) {
				<span class="text-sm text-gray-500">Определяем город...</span>
			} @else {
				<button
					type="button"
					class="text-sm text-gray-700 hover:text-gray-900 cursor-pointer"
					(click)="togglePopover($event)"
					#trigger
				>
					@if (store.currentDepartment(); as dept) {
						{{ dept.title ?? dept.shortName ?? 'Город' }}
					} @else {
						<span class="text-gray-500">Выбрать город</span>
					}
				</button>
				<p-popover
					#popover
					[appendTo]="'body'"
					styleClass="city-popover"
					(onShow)="onPopoverShow()"
					(onHide)="onPopoverHide()"
				>
					<div class="p-3 min-w-[220px]">
						<div class="text-sm font-semibold text-gray-700 mb-2">Выберите подразделение (город)</div>
						@if (store.departments().length === 0 && store.detecting()) {
							<div class="py-4 text-center text-sm text-gray-500">Загрузка списка городов...</div>
						} @else if (store.departments().length === 0) {
							<div class="py-3 text-center text-sm text-gray-600">
								<p class="mb-2">Не удалось загрузить список. Проверьте подключение к интернету.</p>
								<button
									type="button"
									class="text-sm text-blue-600 hover:underline"
									(click)="retryLoadDepartments()"
								>
									Повторить
								</button>
							</div>
						} @else {
							<ul class="list-none p-0 m-0 max-h-60 overflow-y-auto">
								@for (d of store.departments(); track d.id) {
									<li>
										<button
											type="button"
											class="w-full text-left px-2 py-1.5 rounded text-sm hover:bg-gray-100"
											[class.bg-blue-50]="store.currentDepartment()?.id === d.id"
											(click)="selectDepartment(d)"
										>
											{{ d.title ?? d.shortName ?? d.address ?? 'Подразделение ' + d.id }}
										</button>
									</li>
								}
							</ul>
						}
					</div>
				</p-popover>
			}
		</div>
	`,
	styles: [
		`
			:host ::ng-deep .city-popover {
				min-width: 220px;
			}
		`,
	],
})
export class CityPlaqueComponent {
	readonly store = inject(CitySignalStore);
	@ViewChild('popover') popover!: Popover;
	@ViewChild('trigger') trigger!: ElementRef<HTMLButtonElement>;

	constructor() {
		// Когда нужно показать выбор города в плашке (без модалки) — открываем поповер
		effect(() => {
			if (this.store.openPlaquePopover()) {
				this.store.setOpenPlaquePopover(false);
				afterNextRender(() => this.openPopoverProgrammatically());
			}
		});
	}

	private openPopoverProgrammatically(): void {
		if (!this.trigger?.nativeElement || !this.popover) return;
		this.popover.target = this.trigger.nativeElement;
		const ev = new Event('click', { bubbles: true });
		Object.defineProperty(ev, 'currentTarget', { value: this.trigger.nativeElement, configurable: true });
		this.popover.toggle(ev);
	}

	togglePopover(event: Event): void {
		if (!this.popover) return;
		if (this.store.departments().length === 0 && !this.store.detecting()) {
			void this.store.loadDepartmentsOnly();
		}
		this.popover.target = this.trigger?.nativeElement ?? (event?.currentTarget as HTMLElement);
		this.popover.toggle(event);
	}

	onPopoverShow(): void {
		if (this.store.departments().length === 0 && !this.store.detecting()) {
			void this.store.loadDepartmentsOnly();
		}
	}

	onPopoverHide(): void {
		this.store.setShowCityPopup(false);
		this.store.setOpenPlaquePopover(false);
	}

	retryLoadDepartments(): void {
		void this.store.loadDepartmentsOnly();
	}

	selectDepartment(d: DepartmentSite): void {
		this.store.setCurrentDepartment(d);
		this.store.setShowCityPopup(false);
		this.store.setOpenPlaquePopover(false);
		this.popover?.hide();
	}
}
