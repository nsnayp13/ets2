import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	inject,
	signal,
} from '@angular/core';
import {
	AbstractControl,
	FormArray,
	FormBuilder,
	FormControl,
	FormGroup,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { CardModule } from 'primeng/card';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { CheckboxModule } from 'primeng/checkbox';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import {
	GET_COMPONENTS,
	GET_USER_COMPONENT_RIGHTS,
	SAVE_USER_COMPONENT_RIGHTS,
} from './rights-page.graphql';
import { map } from 'rxjs/operators';
import { forkJoin } from 'rxjs';
import {
	UniSelectLookupComponent,
	createUserLookupConfig,
	createGetUserQuery,
	createGetUsersQuery,
} from '../../../shared/components/uni-select-lookup';
import { GET_ROLES_QUERY } from '../../../shared/graphql/roles/roles.query';
import { UPDATE_USER, GET_USER } from '../../../shared/components/user-form-new/user.graphql';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { LoggerService } from '../../../core/services/logger.service';
import { RoleOutput } from '@common/back-gql/graphql';

// Типы на основе GraphQL схемы
type ComponentOutput = {
	id: number;
	name: string;
	title?: string | null;
	desc?: string | null;
	moduleId: number;
};

type ComponentUserRightOutput = {
	componentId: number;
	read: boolean;
	write: boolean;
};

// Тип для сравнения значений формы
type FormComparisonValue = {
	userId: number | null;
	roleIds: number[];
	componentRights: Array<{
		componentId: number;
		read: boolean;
		write: boolean;
	}>;
};

@Component({
	selector: 'ets-rights-page',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		FormsModule,
		ButtonModule,
		ToggleSwitchModule,
		CardModule,
		ProgressSpinnerModule,
		CheckboxModule,
		SelectModule,
		InputTextModule,
		UniSelectLookupComponent,
	],
	templateUrl: './rights-page.component.html',
	styleUrl: './rights-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'wh-full overflow-scroll',
	},
})
export class RightsPageComponent {
	private apollo = inject(Apollo);
	private fb = inject(FormBuilder);
	private notificationToastService = inject(NotificationToastService);
	private logger = inject(LoggerService);

	// Signals
	components = signal<ComponentOutput[]>([]);
	roles = signal<RoleOutput[]>([]);
	selectedUserId = signal<number | null>(null);
	loading = signal<boolean>(false);
	saving = signal<boolean>(false);
	hasChanges = signal<boolean>(false);
	initialFormValue: FormComparisonValue | null = null;
	rightsFilter = signal<'all' | 'read' | 'write' | 'both' | 'none'>('all');
	rightsSearchQuery = signal<string>('');

	// Form
	form = this.fb.group({
		userId: [null as number | null, Validators.required],
		roleIds: this.fb.array<FormControl<boolean>>([]),
		componentRights: this.fb.array<
			FormGroup<{
				componentId: FormControl<number>;
				read: FormControl<boolean>;
				write: FormControl<boolean>;
			}>
		>([]),
	});

	// User lookup config
	userLookupConfig = createUserLookupConfig({
		placeholder: 'Выберите пользователя',
	});
	getUserQuery = createGetUserQuery();
	getUsersQuery = createGetUsersQuery();

	constructor() {
		this.loadComponents();
		this.loadRoles();

		// Отслеживание изменений формы
		this.form.valueChanges.subscribe(() => {
			this.checkFormChanges();
		});

		// Реакция на изменение userId
		effect(() => {
			const userId = this.selectedUserId();
			if (userId) {
				this.loadUserRights(userId);
				this.loadUserRoles(userId);
			} else {
				this.componentRights.clear();
				this.roleIds.clear();
				this.hasChanges.set(false);
				this.initialFormValue = null;
			}
		});
	}

	get componentRights() {
		return this.form.get('componentRights') as FormArray;
	}

	get roleIds() {
		return this.form.get('roleIds') as FormArray;
	}

	// Опции фильтра по правам
	rightsFilterOptions = [
		{ label: 'Все компоненты', value: 'all' },
		{ label: 'Только с правом чтения', value: 'read' },
		{ label: 'Только с правом записи', value: 'write' },
		{ label: 'С обоими правами', value: 'both' },
		{ label: 'Без прав', value: 'none' },
	];

	// Отфильтрованные компоненты на основе выбранного фильтра и поиска
	filteredComponentRights = computed(() => {
		const filter = this.rightsFilter();
		const searchQuery = this.rightsSearchQuery().trim().toLowerCase();
		const allRights = this.componentRights.controls;
		const components = this.components();

		let byFilter = allRights;
		if (filter !== 'all') {
			byFilter = allRights.filter(control => {
				const right = control.value;
				const read = right.read || false;
				const write = right.write || false;
				switch (filter) {
					case 'read':
						return read && !write;
					case 'write':
						return write && !read;
					case 'both':
						return read && write;
					case 'none':
						return !read && !write;
					default:
						return true;
				}
			});
		}

		if (!searchQuery) {
			return byFilter;
		}

		return byFilter.filter(control => {
			const componentId = control.value.componentId;
			const component = components.find(c => c.id === componentId);
			const name = (component?.name ?? '').toLowerCase();
			const title = (component?.title ?? '').toLowerCase();
			const desc = (component?.desc ?? '').toLowerCase();
			return (
				name.includes(searchQuery) ||
				title.includes(searchQuery) ||
				desc.includes(searchQuery)
			);
		});
	});

	/**
	 * Проверка изменений формы
	 */
	private checkFormChanges(): void {
		if (!this.initialFormValue) {
			this.hasChanges.set(false);
			return;
		}

		const currentValue = JSON.stringify(this.getFormValueForComparison());
		const initialValue = JSON.stringify(this.initialFormValue);

		this.hasChanges.set(currentValue !== initialValue);
	}

	/**
	 * Получение значения формы для сравнения (только значимые поля)
	 */
	private getFormValueForComparison(): FormComparisonValue {
		const formValue = this.form.getRawValue();
		return {
			userId: formValue.userId,
			roleIds: (formValue.roleIds as boolean[])
				.map((selected, index) => (selected ? this.roles()[index]?.id : null))
				.filter((id): id is number => id !== null)
				.sort((a, b) => a - b),
			componentRights: (formValue.componentRights || [])
				.map(right => ({
					componentId: right.componentId,
					read: right.read || false,
					write: right.write || false,
				}))
				.sort((a, b) => a.componentId - b.componentId),
		};
	}

	loadComponents() {
		this.loading.set(true);
		this.apollo
			.watchQuery<{ components: ComponentOutput[] }>({
				query: GET_COMPONENTS,
				variables: {
					filter: {
						moduleId: 5, // Модуль сайта
					},
				},
			})
			.valueChanges.pipe(map(result => result.data.components))
			.subscribe({
				next: components => {
					this.components.set(components);
					this.loading.set(false);
				},
				error: error => {
					this.notificationToastService.addToast(
						'Ошибка загрузки компонентов: ' + error.message,
						'error',
					);
					this.loading.set(false);
				},
			});
	}

	loadRoles() {
		this.apollo
			.watchQuery<{ roles: RoleOutput[] }>({
				query: GET_ROLES_QUERY,
				variables: {
					moduleId: 5, // Модуль сайта
				},
			})
			.valueChanges.pipe(map(result => result.data.roles))
			.subscribe({
				next: roles => {
					// Сортируем роли по priority, затем по title или name
					const sortedRoles = [...roles].sort((a, b) => {
						const aPriority = a.priority ?? null;
						const bPriority = b.priority ?? null;
						if (aPriority !== null && bPriority !== null) {
							return aPriority - bPriority;
						}
						if (aPriority !== null) return -1;
						if (bPriority !== null) return 1;
						const aTitle = a.title || a.name;
						const bTitle = b.title || b.name;
						return aTitle.localeCompare(bTitle);
					});
					this.roles.set(sortedRoles);
				},
				error: error => {
					this.logger.error('[RightsPage] Ошибка загрузки ролей:', error);
				},
			});
	}

	loadUserRoles(userId: number) {
		this.apollo
			.query<{ user: { roles: RoleOutput[] } }>({
				query: GET_USER,
				variables: { id: userId },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data.user?.roles || []))
			.subscribe({
				next: userRoles => {
					const userRoleIds = new Set(userRoles.map(role => role.id));
					const allRoles = this.roles();

					// Очищаем и пересоздаем FormArray для ролей
					this.roleIds.clear();
					for (const role of allRoles) {
						const isSelected = userRoleIds.has(role.id);
						this.roleIds.push(this.fb.control(isSelected));
					}

					// Сохраняем начальное значение после загрузки всех данных
					setTimeout(() => {
						this.initialFormValue = this.getFormValueForComparison();
						this.hasChanges.set(false);
					}, 100);
				},
				error: error => {
					this.logger.error('[RightsPage] Ошибка загрузки ролей пользователя:', error);
					this.notificationToastService.addToast(
						'Ошибка загрузки ролей пользователя: ' + error.message,
						'error',
					);
				},
			});
	}

	loadUserRights(userId: number) {
		this.loading.set(true);
		this.apollo
			.query<{ userComponentRights: ComponentUserRightOutput[] }>({
				query: GET_USER_COMPONENT_RIGHTS,
				variables: { userId },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data.userComponentRights))
			.subscribe({
				next: rights => {
					this.componentRights.clear();
					const allComponents = this.components();

					// Ждем, если компоненты еще не загружены
					if (allComponents.length === 0) {
						// Если компоненты еще не загружены, ждем их загрузки
						const checkInterval = setInterval(() => {
							const components = this.components();
							if (components.length > 0) {
								clearInterval(checkInterval);
								this.buildComponentRightsForm(components, rights);
							}
						}, 100);
						// Таймаут на случай, если компоненты не загрузятся
						setTimeout(() => clearInterval(checkInterval), 5000);
					} else {
						this.buildComponentRightsForm(allComponents, rights);
					}
					this.loading.set(false);
				},
				error: error => {
					this.notificationToastService.addToast(
						'Ошибка загрузки прав пользователя: ' + error.message,
						'error',
					);
					this.loading.set(false);
				},
			});
	}

	private buildComponentRightsForm(
		components: ComponentOutput[],
		rights: ComponentUserRightOutput[],
	) {
		this.componentRights.clear();
		// Создаем форму для каждого компонента
		for (const component of components) {
			const existingRight = rights.find(r => r.componentId === component.id);

			const rightGroup = this.fb.group({
				componentId: [component.id, Validators.required],
				read: [existingRight?.read ?? false],
				write: [existingRight?.write ?? false],
			});

			this.componentRights.push(rightGroup);
		}

		// Сохраняем начальное значение после загрузки всех данных
		setTimeout(() => {
			this.initialFormValue = this.getFormValueForComparison();
			this.hasChanges.set(false);
		}, 100);
	}

	onUserChange(userId: number | null) {
		this.selectedUserId.set(userId);
		this.form.patchValue({ userId });
	}

	onSave() {
		if (this.form.invalid) {
			this.notificationToastService.addToast('Пожалуйста, выберите пользователя', 'error');
			return;
		}

		const formValue = this.form.getRawValue();
		const userId = formValue.userId;
		if (!userId) {
			this.notificationToastService.addToast('Выберите пользователя', 'error');
			return;
		}

		if (!this.hasChanges()) {
			this.notificationToastService.addToast('Нет изменений для сохранения', 'warning');
			return;
		}

		this.saving.set(true);

		const componentRights =
			formValue.componentRights?.map(right => ({
				componentId: right.componentId,
				read: right.read ?? false,
				write: right.write ?? false,
			})) || [];

		// Получаем выбранные роли из FormArray
		const roleIds = (formValue.roleIds as boolean[])
			.map((selected, index) => (selected ? this.roles()[index]?.id : null))
			.filter((id): id is number => id !== null);

		// Сохраняем права на компоненты и роли параллельно
		const saveComponentRights$ = this.apollo.mutate<{
			saveUserComponentRights: ComponentUserRightOutput[];
		}>({
			mutation: SAVE_USER_COMPONENT_RIGHTS,
			variables: {
				input: {
					userId,
					componentRights,
				},
			},
		});

		const saveRoles$ = this.apollo.mutate<{ updateUser: { id: number } }>({
			mutation: UPDATE_USER,
			variables: {
				input: {
					id: userId,
					roles: roleIds,
				},
			},
		});

		// Выполняем оба запроса параллельно
		forkJoin([saveComponentRights$, saveRoles$]).subscribe({
			next: () => {
				this.notificationToastService.addToast(
					'Права и роли пользователя успешно сохранены',
					'ok',
				);
				this.saving.set(false);
				// Перезагружаем данные
				this.loadUserRights(userId);
				this.loadUserRoles(userId);
			},
			error: error => {
				this.notificationToastService.addToast(
					'Ошибка сохранения: ' + error.message,
					'error',
				);
				this.saving.set(false);
			},
		});
	}

	// Метод для получения FormControl из FormGroup для правильной типизации
	getFormControl(right: AbstractControl, controlName: string): FormControl {
		return (right as FormGroup).get(controlName) as FormControl;
	}

	getComponentName(componentId: number): string {
		const component = this.components().find(c => c.id === componentId);
		return component?.title || component?.name || `ID: ${componentId}`;
	}

	getRoleName(role: RoleOutput): string {
		return role.title || role.name;
	}

	isRoleSelected(roleIndex: number): boolean {
		const control = this.roleIds.at(roleIndex);
		return control?.value || false;
	}

	toggleRole(roleIndex: number) {
		const control = this.roleIds.at(roleIndex);
		if (control) {
			control.setValue(!control.value);
		}
	}

	toggleAllRoles() {
		const allSelected = this.isAllRolesSelected();
		const newValue = !allSelected;
		this.roleIds.controls.forEach(control => {
			control.setValue(newValue);
		});
	}

	isAllRolesSelected(): boolean {
		if (this.roleIds.length === 0) return false;
		return this.roleIds.controls.every(control => control.value === true);
	}
}
