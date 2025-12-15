import {
	AfterViewInit,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	ElementRef,
	EventEmitter,
	inject,
	Input,
	OnDestroy,
	Output,
	signal,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { type AutoCompleteCompleteEvent, AutoCompleteModule } from 'primeng/autocomplete';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import { SEARCH_CONTRACTORS, SearchContractorsResponse } from '../contractor-form.graphql';
import { ContractorOutput } from '@common/back-gql/graphql';
import { LoggerService } from '../../../../../core/services/logger.service';

@Component({
	selector: 'ets-contractor-search-input',
	standalone: true,
	imports: [CommonModule, FormsModule, AutoCompleteModule, ButtonModule],
	templateUrl: './contractor-search-input.component.html',
	styleUrl: './contractor-search-input.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContractorSearchInputComponent implements AfterViewInit, OnDestroy {
	@Input() placeholder = 'Введите ИИН для поиска существующего контрагента';
	@Output() contractorSelect = new EventEmitter<ContractorOutput>();
	@Output() contractorLink = new EventEmitter<ContractorOutput>();
	@Output() contractorClear = new EventEmitter<void>();

	@ViewChild('autocomplete', { read: ElementRef }) autocompleteRef?: ElementRef;

	public readonly foundContractors = signal<ContractorOutput[]>([]);
	public readonly isSearching = signal<boolean>(false);
	public readonly selectedContractor = signal<ContractorOutput | null>(null);

	private readonly apollo = inject(Apollo);
	private readonly cdr = inject(ChangeDetectorRef);
	private readonly elementRef = inject(ElementRef);
	private readonly logger = inject(LoggerService);
	private resizeObserver?: ResizeObserver;
	private mutationObserver?: MutationObserver;

	// Геттер для suggestions (для AutoComplete)
	get suggestions(): ContractorOutput[] {
		return this.foundContractors();
	}

	// Геттер и сеттер для работы с AutoComplete
	get contractorModel(): ContractorOutput | null {
		return this.selectedContractor();
	}
	set contractorModel(value: ContractorOutput | null) {
		this.selectedContractor.set(value);
	}

	// Метод для получения отображаемого текста из объекта контрагента
	getContractorDisplayText(contractor: ContractorOutput | null): string {
		if (!contractor) {
			return '';
		}
		return contractor.inn || contractor.title || contractor.fullName || '';
	}

	// Метод для получения метки контрагента (для optionLabel)
	getContractorLabel(contractor: ContractorOutput | null): string {
		if (!contractor) {
			return '';
		}
		return contractor.inn || contractor.title || contractor.fullName || '';
	}

	// Поиск контрагентов по ИИН (для AutoComplete)
	async searchContractors(event: AutoCompleteCompleteEvent): Promise<void> {
		const query = event.query.trim();
		if (!query) {
			this.foundContractors.set([]);
			this.cdr.markForCheck();
			return;
		}

		this.isSearching.set(true);
		this.cdr.markForCheck();
		try {
			const result = await firstValueFrom(
				this.apollo.query<SearchContractorsResponse>({
					query: SEARCH_CONTRACTORS,
					variables: {
						filter: {
							searchQuery: query,
							dadata: true,
						},
					},
					fetchPolicy: 'network-only',
				}),
			);

			this.foundContractors.set(result.data.searchContractors || []);
			this.cdr.markForCheck();
		} catch (error) {
			this.logger.error('Ошибка при поиске контрагентов:', error as Error);
			this.foundContractors.set([]);
			this.cdr.markForCheck();
		} finally {
			this.isSearching.set(false);
			this.cdr.markForCheck();
		}
	}

	// Обработка выбора контрагента из списка
	onContractorSelect(event: { originalEvent: Event; value: ContractorOutput }): void {
		this.selectedContractor.set(event.value);
		this.contractorSelect.emit(event.value);
	}

	// Обработка очистки поля
	onContractorClear(): void {
		this.selectedContractor.set(null);
		this.contractorClear.emit();
	}

	// Форматирование ФИО контрагента
	formatContractorName(contractor: ContractorOutput): string {
		const parts = [contractor.lastName, contractor.firstName, contractor.secondName].filter(
			part => part != null && part !== '',
		);
		return parts.join(' ');
	}

	// Создание и связывание контрагента
	onCreateAndLink(contractor: ContractorOutput, event: Event): void {
		event.stopPropagation();
		this.contractorLink.emit(contractor);
	}

	// Обработка открытия панели - синхронизация ширины
	onPanelShow(): void {
		this.updatePanelWidth();
	}

	ngAfterViewInit(): void {
		this.updatePanelWidth();
		this.setupObservers();
	}

	ngOnDestroy(): void {
		this.resizeObserver?.disconnect();
		this.mutationObserver?.disconnect();
	}

	private updatePanelWidth(): void {
		// Панель теперь внутри компонента, ширина устанавливается автоматически через CSS (width: 100%)
		// Дополнительная логика не требуется
	}

	private setupObservers(): void {
		// Наблюдаем за изменениями размера input
		const inputElement = this.elementRef.nativeElement.querySelector('.p-autocomplete input');
		if (inputElement) {
			this.resizeObserver = new ResizeObserver(() => {
				this.updatePanelWidth();
			});
			this.resizeObserver.observe(inputElement);

			// Наблюдаем за появлением панели
			this.mutationObserver = new MutationObserver(() => {
				this.updatePanelWidth();
			});
			this.mutationObserver.observe(document.body, {
				childList: true,
				subtree: true,
			});
		}
	}
}
