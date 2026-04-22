import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContractorCreateFormComponent } from './contractor-create-form/contractor-create-form.component';
import { ContractorViewFormComponent } from './contractor-view-form/contractor-view-form.component';
import { TabbedComponent, TabConfig } from '../tabs-config.interface';
import { ContractorOutput } from '@common/back-gql/graphql';

// Интерфейс данных формы контрагента
export interface ContractorFormData {
	id?: number | null;
	title?: string | null;
	inn?: string | null;
	kpp?: string | null;
	code1c?: string | null;
	uid1c?: string | null;
	firstName?: string | null;
	secondName?: string | null;
	lastName?: string | null;
	fullName?: string | null;
	address?: string | null;
	typeId?: number | null;
}

@Component({
	selector: 'ets-contractor-form',
	standalone: true,
	imports: [CommonModule, ContractorCreateFormComponent, ContractorViewFormComponent],
	templateUrl: './contractor-form.component.html',
	styleUrl: './contractor-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContractorFormComponent implements TabbedComponent {
	// Входные параметры компонента
	readonly componentProps = input<{ id?: number; clientId?: number } | undefined>(undefined);
	readonly isEditMode = input<boolean>(false);
	readonly callback = input<(() => void) | undefined>(undefined);
	readonly onCreated = input<((created: ContractorOutput) => void) | undefined>(undefined);

	// Проверка, находится ли форма в режиме создания
	protected readonly isCreateMode = computed(() => {
		const props = this.componentProps();
		return !props?.id || props.id === 0;
	});

	getTabsConfig(): TabConfig[] | null {
		// По умолчанию только один таб "Информация"
		return null;
	}
}
