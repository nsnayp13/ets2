import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgForOf, NgIf } from '@angular/common';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { SelectComponent } from '@ui/components/select/select.component';
import { SearchInputComponent } from '@ui/components/inputs/search-input/search-input.component';
import { CheckboxComponent } from '@ui/components/checkbox/checkbox.component';

/**
 * Компонент левой панели для фильтрации и управления предложениями
 * Отображает фильтры, категории и настройки для списка предложений
 */
@Component({
	selector: 'ets-left-bar',
	imports: [
		NgForOf,
		NgIf,
		ButtonComponent,
		SelectComponent,
		SearchInputComponent,
		CheckboxComponent,
	],
	templateUrl: './left-bar.component.html',
	styleUrl: './left-bar.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class LeftBarComponent {
	/**
	 * Состояние открытия/закрытия панели на мобильных устройствах
	 */
	public isPanelOpen = false;

	/**
	 * Поисковый запрос для фильтрации предложений
	 */
	public searchQuery = '';

	/**
	 * Выбранные категории для фильтрации
	 */
	public selectedCategories: string[] = [];

	/**
	 * Выбранный диапазон цен
	 */
	public selectedPriceRange = 'all';

	/**
	 * Выбранный статус предложений
	 */
	public selectedStatus = 'all';

	/**
	 * Список доступных категорий
	 */
	public categories = [
		{ id: 'auto', label: 'Автозапчасти', count: 1250 },
		{ id: 'electronics', label: 'Электроника', count: 890 },
		{ id: 'tools', label: 'Инструменты', count: 456 },
		{ id: 'consumables', label: 'Расходники', count: 234 },
		{ id: 'equipment', label: 'Оборудование', count: 178 },
	];

	/**
	 * Диапазоны цен для фильтрации
	 */
	public priceRanges = [
		{ value: 'all', label: 'Все цены' },
		{ value: '0-1000', label: 'До 1 000 ₽' },
		{ value: '1000-5000', label: '1 000 - 5 000 ₽' },
		{ value: '5000-10000', label: '5 000 - 10 000 ₽' },
		{ value: '10000+', label: 'От 10 000 ₽' },
	];

	/**
	 * Статусы предложений
	 */
	public statuses = [
		{ value: 'all', label: 'Все статусы' },
		{ value: 'active', label: 'Активные' },
		{ value: 'pending', label: 'Ожидающие' },
		{ value: 'expired', label: 'Истекшие' },
	];

	/**
	 * Переключает состояние панели на мобильных устройствах
	 */
	public togglePanel(): void {
		this.isPanelOpen = !this.isPanelOpen;
	}

	/**
	 * Обрабатывает изменение поискового запроса
	 * @param query - новый поисковый запрос
	 */
	public onSearchChange(query: string): void {
		this.searchQuery = query;
		// TODO: Добавить логику фильтрации
	}

	/**
	 * Обрабатывает изменение выбранных категорий
	 * @param categoryId - ID категории
	 * @param isChecked - состояние чекбокса
	 */
	public onCategoryChange(categoryId: string, isChecked: boolean): void {
		if (isChecked) {
			this.selectedCategories.push(categoryId);
		} else {
			this.selectedCategories = this.selectedCategories.filter(id => id !== categoryId);
		}
		// TODO: Добавить логику фильтрации
	}

	/**
	 * Обрабатывает изменение диапазона цен
	 * @param range - выбранный диапазон цен
	 */
	public onPriceRangeChange(range: string): void {
		this.selectedPriceRange = range;
		// TODO: Добавить логику фильтрации
	}

	/**
	 * Обрабатывает изменение статуса предложений
	 * @param status - выбранный статус
	 */
	public onStatusChange(status: string): void {
		this.selectedStatus = status;
		// TODO: Добавить логику фильтрации
	}

	/**
	 * Сбрасывает все фильтры к значениям по умолчанию
	 */
	public resetFilters(): void {
		this.searchQuery = '';
		this.selectedCategories = [];
		this.selectedPriceRange = 'all';
		this.selectedStatus = 'all';
		// TODO: Добавить логику сброса фильтров
	}

	/**
	 * Применяет выбранные фильтры
	 */
	public applyFilters(): void {
		// TODO: Добавить логику применения фильтров
	}

	/**
	 * Получает лейбл для выбранного диапазона цен
	 * @returns лейбл диапазона цен или пустую строку
	 */
	public getSelectedPriceRangeLabel(): string {
		const priceRange = this.priceRanges.find(p => p.value === this.selectedPriceRange);
		return priceRange?.label || '';
	}

	/**
	 * Получает лейбл для выбранного статуса
	 * @returns лейбл статуса или пустую строку
	 */
	public getSelectedStatusLabel(): string {
		const status = this.statuses.find(s => s.value === this.selectedStatus);
		return status?.label || '';
	}
}
