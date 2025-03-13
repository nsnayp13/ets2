import { ChangeDetectionStrategy, Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { TagComponent } from '@ui/components/tag/tag.component';
import { TruncateTextDirective } from '@app/shared/directives/truncate-text.directive';

@Component({
	selector: 'lib-search-input-history',
	imports: [
		CommonModule,
		ReactiveFormsModule,
		LucideAngularModule,
		TagComponent,
		TruncateTextDirective,
	],
	templateUrl: './search-input-history.component.html',
	styleUrl: './search-input-history.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchInputHistoryComponent {
	searchControl = new FormControl('');
	searchResults: any = [];
	searchHistory: string[] = [];
	showSearch = false; // Флаг отображения выпадающего списка
	showHistory = false; // Флаг отображения выпадающего списка

	public data: any = [
		{
			id: 2,
			serial: 1212,
			name: 'NGK ',
			description: 'Свеча зажигания',
			available: 'Под заказ',
		},
		{
			id: 3,
			serial: 1212,
			name: 'NGK 2',
			description: 'Свеча зажигания 2',
			available: 'Под заказ',
		},
		{ id: 4, serial: 1212, name: 'MERITOR ', description: '', available: 'Под заказ' },
		{
			id: 7,
			serial: 1212,
			name: 'NORD YADA ',
			description:
				'Поставка заказа в указанный срок возможна при >1000р Лампа 12V W1.2W W2x4.6d бесцокольная NORD YADA',
			available: 'Под заказ',
		},
	];

	@ViewChild('searchContainer') searchContainer!: ElementRef;

	constructor() {}

	/**
	 * Выполняет поиск по введенному значению
	 */
	performSearch() {
    this.hideDropdown('history')

		const query = this.searchControl.value?.trim().toLowerCase();

		if (query && query.length > 2) {
			this.searchResults = this.data.filter((item: any) =>
				Object.values(item).some(value => value?.toString().toLowerCase().includes(query)),
			);

			this.addToHistory(query);
			this.showSearch = this.searchResults.length > 0; // Показываем список, если есть результаты
		} else {
			this.searchResults = [];
			this.showSearch = false;
		}
	}

	/**
	 * Добавляет запрос в историю поиска
	 */
	addToHistory(query: string) {
		if (!this.searchHistory.includes(query)) {
			this.searchHistory.unshift(query);
			if (this.searchHistory.length > 5) {
				this.searchHistory.pop();
			}
		}
	}

	/**
	 * Выбор элемента из истории
	 */
	selectHistory(item: string) {
		this.searchControl.setValue(item);
		this.hideDropdown('history');
	}

	/**
	 * Открывает или закрывает историю поиска
	 */
	openHistory() {
    this.hideDropdown('search');
    this.showHistory = this.searchResults.length > 0;
	}

	/**
	 * Закрывает все выпадающие списки
	 */
	hideDropdown(name: string) {
		switch (name) {
			case 'history': {
				this.showHistory = false;
				break;
			}
			case 'search': {
				this.showSearch = false;
				break;
			}
		}
	}

	/**
	 * Закрываем выпадающее меню при клике вне компонента
	 */
	@HostListener('document:click', ['$event'])
	onClickOutside(event: Event) {
		if (!this.searchContainer?.nativeElement.contains(event.target)) {
			this.hideDropdown('search');
			this.hideDropdown('history');
		}
	}
}
