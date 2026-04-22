import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AddressCreateFormComponent } from './address-create-form/address-create-form.component';
import { AddressViewFormComponent } from './address-view-form/address-view-form.component';
import { TabbedComponent, TabConfig } from '../tabs-config.interface';
import { AddressOutput } from '@common/back-gql/graphql';

// Интерфейс данных формы адреса
export interface AddressFormData {
	id?: string | null;
	addressCustom?: string | null;
	addressString?: string | null;
	city?: string | null;
	latitude?: number | null;
	longitude?: number | null;
}

@Component({
	selector: 'ets-address-form',
	standalone: true,
	imports: [CommonModule, AddressCreateFormComponent, AddressViewFormComponent],
	templateUrl: './address-form.component.html',
	styleUrl: './address-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressFormComponent implements TabbedComponent {
	// Входные параметры компонента
	readonly componentProps = input<{ id?: number; clientId?: number } | undefined>(undefined);
	readonly isEditMode = input<boolean>(false);
	readonly onCreated = input<((created: AddressOutput) => void) | undefined>(undefined);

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
