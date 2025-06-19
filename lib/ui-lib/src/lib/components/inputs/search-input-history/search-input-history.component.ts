import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	ElementRef,
	EventEmitter,
	HostListener,
	Input,
	OnChanges,
	OnInit,
	Output,
	SimpleChanges,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { TagComponent } from '../../tag/tag.component';
import { TruncateTextDirective } from '../../../../../../shared/src/lib/directives/truncate-text.directive';
import {
	ProductHitHistory,
	ProductSearch,
} from '../../../../../../../apps/common/back-gql/graphql';
import { BehaviorSubject, distinctUntilChanged, Observable } from 'rxjs';
import { CircleStatusComponent } from '../../circle-status/circle-status.component';

@Component({
	selector: 'lib-search-input-history',
	imports: [
		CommonModule,
		ReactiveFormsModule,
		LucideAngularModule,
		TagComponent,
		TruncateTextDirective,
		CircleStatusComponent,
	],
	templateUrl: './search-input-history.component.html',
	styleUrl: './search-input-history.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchInputHistoryComponent implements OnChanges, OnInit {
	searchControl = new FormControl('');

	searchResults$ = new BehaviorSubject<ProductSearch[]>([]);
	searchHistoryResults$ = new BehaviorSubject<ProductHitHistory[]>([]);

	showSearch = false; // Флаг отображения выпадающего списка
	showHistory = false; // Флаг отображения выпадающего списка

	@ViewChild('searchContainer') searchContainer!: ElementRef;

	@Input() searchValues$!: Observable<ProductSearch[]>;
	@Output() searchProduct = new EventEmitter<unknown>();

	@Input() searchHistoryValues$!: Observable<ProductHitHistory[]>;
	@Output() searchHistoryProduct = new EventEmitter<unknown>();

	constructor(private cdr: ChangeDetectorRef) {}

	public hasValue = false;

	ngOnInit() {
		this.searchControl.valueChanges.pipe(distinctUntilChanged()).subscribe(value => {
			this.hasValue = !!value;
		});
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['searchHistoryValues$']?.currentValue) {
			changes['searchHistoryValues$']?.currentValue.subscribe((value: any) => {
				this.searchHistoryResults$.next(value || []);
			});
		}

		if (changes['searchValues$'] && changes['searchValues$'].currentValue) {
			changes['searchValues$']?.currentValue.subscribe((value: any) => {
				this.searchResults$.next(value || []);
			});
		}
	}

	clearSearch() {
		this.searchControl.setValue('');
	}

	/**
	 * Выполняет поиск по введенному значению
	 */
	performSearch() {
		this.hideDropdown('history');

		const searchValue = this.searchControl.value;

		if (searchValue) {
			this.searchProduct.emit(String(searchValue));
			this.searchProduct.emit();

			if (this.searchResults$) {
				this.searchResults$.subscribe(data => {
					this.showSearch = data.length > 0;
					this.cdr.markForCheck();
				});
			}
		}
	}

	/**
	 * Открывает или закрывает историю поиска
	 */
	openHistory() {
		this.searchHistoryProduct.emit();
		this.hideDropdown('search');

		if (this.searchHistoryResults$) {
			this.searchHistoryResults$.pipe().subscribe(data => {
				this.showHistory = data.length > 0;
				this.cdr.detectChanges();
			});
		}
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
