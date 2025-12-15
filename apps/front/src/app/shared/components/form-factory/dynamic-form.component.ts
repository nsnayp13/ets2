import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	inject,
	Input,
	OnChanges,
	signal,
	SimpleChanges,
	Type,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseGqlFormSignalsComponent } from '../base-gql-form/base-gql-form-signals.component';
import { FormRegistryService } from './form-registry.service';
import { TreeNodeType } from './form-component-map';
import { LoggerService } from '../../../core/services/logger.service';

/**
 * Тип компонента формы, который наследуется от BaseGqlFormSignalsComponent
 */
type FormComponentType = Type<
	BaseGqlFormSignalsComponent<{ id?: number | null }, unknown, unknown, unknown>
>;

/**
 * Динамический компонент формы
 * Автоматически загружает и рендерит нужный компонент формы на основе типа
 */
@Component({
	selector: 'ets-dynamic-form',
	standalone: true,
	imports: [CommonModule],
	template: `
		<ng-container *ngIf="formComponent(); else noFormTemplate">
			<ng-container
				*ngComponentOutlet="formComponent()!; inputs: formInputs()"
			></ng-container>
		</ng-container>

		<ng-template #noFormTemplate>
			<div class="flex align-items-center justify-content-center p-4">
				<span>Форма для типа "{{ _formType() }}" не найдена</span>
			</div>
		</ng-template>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DynamicFormComponent implements OnChanges {
	@Input() formType: TreeNodeType | null = null;
	@Input() formProps: { id?: number } = {};

	private readonly formRegistry = inject(FormRegistryService);
	private readonly logger = inject(LoggerService);

	// Сигналы
	protected readonly _formType = signal<TreeNodeType | null>(null);
	private readonly _formProps = signal<{ id?: number }>({});

	// Вычисляемый компонент формы
	formComponent = computed<FormComponentType | null>(() => {
		const type = this._formType();
		if (!type) return null;
		return this.formRegistry.getComponent(type) as FormComponentType | null;
	});

	// Вычисляемые входные параметры для компонента формы
	formInputs = computed<Record<string, unknown>>(() => ({
		componentProps: this._formProps(),
		isEditMode: false,
	}));

	constructor() {
		// Реакция на изменение formType
		effect(() => {
			const type = this._formType();
			if (type && !this.formRegistry.has(type)) {
				this.logger.error(
					`Форма для типа "${type}" не зарегистрирована в FormRegistryService`,
				);
			}
		});
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['formType']) {
			this._formType.set(this.formType ?? null);
		}
		if (changes['formProps']) {
			this._formProps.set(this.formProps);
		}
	}
}
