import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	ElementRef,
	EventEmitter,
	HostListener,
	Input,
	OnChanges,
	Output,
	SimpleChanges,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { TagComponent } from '../../tag/tag.component';
import { TruncateTextDirective } from '@app/shared/directives/truncate-text.directive';
import { ProductSearch } from '../../../../../../../apps/common/back-gql/graphql';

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
export class SearchInputHistoryComponent implements OnChanges {
	searchControl = new FormControl('');
	searchResults: ProductSearch[] = [];
	searchHistory: string[] = [];
	showSearch = false; // Флаг отображения выпадающего списка
	showHistory = false; // Флаг отображения выпадающего списка

	@ViewChild('searchContainer') searchContainer!: ElementRef;

	@Input() searchValues: ProductSearch[] = []; // или конкретный тип, например: Search[]
	@Output() searchProduct = new EventEmitter<unknown>();

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['searchValues']) {
			this.searchResults = changes['searchValues'].currentValue;
		}
	}

	constructor(private changeDetection: ChangeDetectorRef) {}

	/**
	 * Выполняет поиск по введенному значению
	 */
	performSearch() {
		this.hideDropdown('history');

		const searchValue = this.searchControl.value;

		if (searchValue) {
			this.searchProduct.emit(String(searchValue));
			this.searchProduct.emit();
		}

		const query = this.searchControl.value?.trim().toLowerCase();

		if (this.searchResults) {
			if (query && query.length > 2) {
				this.showSearch = this.searchResults.length > 0; // Показываем список, если есть результаты
			} else {
				this.searchResults = [];
				this.showSearch = false;
			}
		}

		setTimeout(() => {
			this.changeDetection.detectChanges();
		}, 1000);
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
