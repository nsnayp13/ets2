import {
  ChangeDetectionStrategy,
  Component, ContentChild, ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output, TemplateRef,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { UntilDestroy } from '@ngneat/until-destroy';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';

export type searchType =
	| 'user'
	| 'client'
	| undefined;

interface SearchItem {
  id: number | string;
  name: string;
}

class IFilterOption {}

@UntilDestroy()
@Component({
	selector: 'lib-search-input',
	standalone: true,
	imports: [CommonModule, CaptionComponent],
	templateUrl: './search-input.component.html',
	styleUrl: './search-input.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchInputComponent {
  @Input() label: string = ''; // Название поля
  @Input() size: 'sm' | 'md' | 'lg' = 'md'; // Размер поля
  @Input() value: string = ''; // Начальное значение
  @Input() placeholder: string = 'Поиск...'; // Плейсхолдер
  @Input() error: string = ''; // Текст ошибки
  @Input() disabled: boolean = false; // Отключение поля
  @Input() clear: boolean = false; // Очистка после выбора
  @Input() items: SearchItem[] = []; // Массив объектов для поиска
  @Output() select = new EventEmitter<SearchItem>(); // Событие выбора

  @ViewChild('searchContainer') searchContainer!: ElementRef;

  found: SearchItem[] = []; // Найденные элементы
  selectedItem?: SearchItem;

  onChange(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.found = value
      ? this.items.filter(item => item.name.toLowerCase().includes(value.toLowerCase()))
      : [];
  }

  onSelect(item: SearchItem, input: HTMLInputElement) {
    this.selectedItem = item;
    if (this.clear) {
      input.value = '';
    } else {
      input.value = item.name;
    }
    this.found = [];
    this.select.emit(item);
  }

  getClasses() {
    return {
      'error': this.error,
      'sm': this.size === 'sm',
      'md': this.size === 'md',
      'lg': this.size === 'lg'
    };
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    if (!this.searchContainer?.nativeElement.contains(event.target)) {
      // this.hideOptions;
    }
  }


  @ContentChild(TemplateRef) customTemplate!: TemplateRef<any>;
  @ViewChild('input') inputRef!: ElementRef;

  // found: any[] = [];
  //
  // onChange(event: Event) {
  //   const value = (event.target as HTMLInputElement).value.toLowerCase();
  //   this.found = this.items.filter(item => item.name.toLowerCase().includes(value));
  // }

  clearResults() {
    this.found = [];
  }


}
