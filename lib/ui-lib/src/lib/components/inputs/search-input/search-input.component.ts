import {
	ChangeDetectionStrategy,
	Component,
	ContentChild,
	ElementRef,
	EventEmitter,
	HostListener,
	Input,
	OnInit,
	Output,
	TemplateRef,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { UntilDestroy } from '@ngneat/until-destroy';
import { CaptionComponent } from '../../typography/caption/caption.component';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

export type searchType = 'user' | 'client' | undefined;

interface SearchItem {
	id: number | string;
	name: string;
}

class IFilterOption {}

@UntilDestroy()
@Component({
	selector: 'lib-search-input',
	standalone: true,
	imports: [CommonModule, CaptionComponent, ReactiveFormsModule],
	templateUrl: './search-input.component.html',
	styleUrl: './search-input.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchInputComponent implements OnInit {
	@Input() label = '';
	@Input() size: 'sm' | 'md' | 'lg' = 'md';
	@Input() value = ''; // Начальное значение
	@Input() placeholder = 'Поиск...';
	@Input() error = ''; // Текст ошибки
	@Input() disabled = false; // Отключение поля
	@Input() clear = false; // Очистка после выбора
	@Input() items: SearchItem[] = []; // Массив объектов для поиска
	@Input() options: string[] = [];
	@Output() select = new EventEmitter<SearchItem>();
	@Output() valueChange = new EventEmitter<string>();

	@ViewChild('input') inputRef!: ElementRef;
	@ViewChild('searchContainer', { static: true }) searchContainer!: ElementRef;
	@ContentChild(TemplateRef) customTemplate!: TemplateRef<any>;

	isOptionsVisible = false; // Флаг видимости меню

	ngOnInit() {
		console.log('items', this.items);
	}

	selectedItem?: SearchItem;

	searchControl = new FormControl('');

	onChange(event: Event) {
		const value = (event.target as HTMLInputElement).value;

		const shouldShow = value.trim().length > 0;

		// Меняем флаг только если значение isOptionsVisible изменилось
		if (this.isOptionsVisible !== shouldShow) {
			this.isOptionsVisible = shouldShow;
		}

		const searchValue = this.searchControl.value;

		this.valueChange.emit(String(searchValue));
		this.valueChange.emit();
	}

	onSelect(item: SearchItem, input: HTMLInputElement) {
		this.selectedItem = item;
		if (this.clear) {
			input.value = '';
		} else {
			input.value = item.name;
		}
		// this.found = [];
		this.select.emit(item);
	}

	getClasses() {
		return {
			error: this.error,
			sm: this.size === 'sm',
			md: this.size === 'md',
			lg: this.size === 'lg',
		};
	}

	@HostListener('document:click', ['$event'])
	onClickOutside(event: Event) {
		if (!this.searchContainer?.nativeElement.contains(event.target)) {
			this.isOptionsVisible = false; // Закрываем окно
		}
	}

	toggleOptions() {
		this.isOptionsVisible = !this.isOptionsVisible; // Открыть/закрыть окно
	}

	clearResults() {
		// this.found = [];
	}
}
