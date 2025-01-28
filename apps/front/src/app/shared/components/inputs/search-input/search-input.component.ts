import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UntilDestroy } from '@ngneat/until-destroy';
import { CaptionComponent } from '@app/shared/components/typography/caption/caption.component';

export type searchType =
  | 'user'
  | 'subsector'
  | 'tovs'
  | 'region'
  | 'contractor'
  | 'client'
  | 'technologist'
  | undefined;

@UntilDestroy()
@Component({
	selector: 'ets-search-input',
	standalone: true,
	imports: [CommonModule, CaptionComponent],
	templateUrl: './search-input.component.html',
	styleUrl: './search-input.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchInputComponent {
	@Input() public size: 'large' | 'medium' | 'small' = 'medium';
	@Input() public disabled: boolean = false;
	@Input() public label: string | undefined;
	@Input() public value: string = '';
	@Input() public data: string | undefined;
	@Input() public clear: boolean = false;
	@Input() public placeholder: string = 'Поиск';
	@Input() public error: string | undefined;
	@Input() public searchType: searchType = 'user';
	@Input() public clientId: number | undefined;
	// @Input() selectedItem: IFilterOption | undefined;
	@Input() onlyActive: boolean = false;

	@Output() public select = new EventEmitter<any>();

	// public found: IDictionaryItemDto[] = [];

	public constructor(
		// private readonly searchFacade: SearchFacadeService,
	) {}

	protected onChange(query: string) {
		console.log('onChange')
	}
}
