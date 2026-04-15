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
import { SelectButtonModule } from 'primeng/selectbutton';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import {
	GET_COMPONENTS,
	GET_USER_COMPONENT_RIGHTS,
	SAVE_USER_COMPONENT_RIGHTS,
	GET_ROLE_COMPONENT_RIGHTS,
	SAVE_ROLE_COMPONENT_RIGHTS,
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
import {
	CREATE_COMPONENT_FOR_MODULE5,
	UPDATE_COMPONENT,
} from './rights-page.graphql.create-component';
import { CREATE_ROLE_FOR_MODULE5 } from './rights-page.graphql.create-role';

// Типы на основе GraphQL схемы
type ComponentOutput = {
	id: number;
	name: string;
	title?: string | null;
	desc?: string | null;
	moduleId: number;
};

/** Ответ: список componentId, у которых есть связь (право). */
type ComponentUserRightOutput = {
	componentId: number;
};

type FormComparisonValue = {
	userId?: number | null;
	roleId?: number | null;
	roleIds: number[];
	componentRights: Array<{ componentId: number; hasAccess: boolean }>;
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
		SelectButtonModule,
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
	editMode = signal<'user' | 'role'>('user');
	selectedUserId = signal<number | null>(null);
	selectedRoleId = signal<number | null>(null);
	/** Id компонентов, у которых есть право (загружены с бэка для выбранного user/role). */
	loadedComponentIds = signal<Set<number>>(new Set());
	loading = signal<boolean>(false);
	saving = signal<boolean>(false);
	hasChanges = signal<boolean>(false);
	initialFormValue: FormComparisonValue | null = null;
	rightsFilter = signal<'all' | 'enabled' | 'none'>('all');
	rightsSearchQuery = signal<string>('');
	addingNewRow = signal<boolean>(false);
	editingComponentId = signal<number | null>(null);
	addComponentSaving = signal<boolean>(false);
	editComponentSaving = signal<boolean>(false);
	addingNewRole = signal<boolean>(false);
	addRoleSaving = signal<boolean>(false);

	/** Показывать тоггл «Доступ» только когда выбран пользователь или роль. */
	showAccessToggles = computed(
		() =>
			(this.editMode() === 'user' && this.selectedUserId() != null) ||
			(this.editMode() === 'role' && this.selectedRoleId() != null),
	);

	// Form (userId используется в режиме пользователя; в режиме роли — selectedRoleId)
	form = this.fb.group({
		userId: [null as number | null],
		roleIds: this.fb.array<FormControl<boolean>>([]),
		componentRights: this.fb.array<
			FormGroup<{
				componentId: FormControl<number>;
				hasAccess: FormControl<boolean>;
			}>
		>([]),
	});

	addComponentForm = this.fb.group({
		name: ['', [Validators.required]],
		title: ['', [Validators.required]],
	});

	editComponentForm = this.fb.group({
		componentId: [0, Validators.required],
		name: ['', [Validators.required]],
		title: ['', [Validators.required]],
	});

	addRoleForm = this.fb.group({
		name: ['', [Validators.required]],
		title: ['', [Validators.required]],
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

		// Реакция только на режим и выбранную сущность (без components — иначе effect перезатирает форму)
		effect(() => {
			const mode = this.editMode();
			const userId = this.selectedUserId();
			const roleId = this.selectedRoleId();

			if (mode === 'user') {
				if (userId != null) {
					this.loadUserRights(userId);
					this.loadUserRoles(userId);
				} else {
					this.roleIds.clear();
					this.loadedComponentIds.set(new Set());
					this.patchComponentRightsFormToIds(new Set());
					this.hasChanges.set(false);
					this.initialFormValue = null;
				}
			} else {
				if (roleId != null) {
					this.loadRoleRights(roleId);
				} else {
					this.loadedComponentIds.set(new Set());
					this.patchComponentRightsFormToIds(new Set());
					this.hasChanges.set(false);
					this.initialFormValue = null;
				}
			}
		});
	}

	get componentRights() {
		return this.form.get('componentRights') as FormArray;
	}

	get roleIds() {
		return this.form.get('roleIds') as FormArray;
	}

	editModeOptions = [
		{ label: 'Пользователь', value: 'user' as const },
		{ label: 'Роль', value: 'role' as const },
	];

	// Опции для выбора роли (модуль 5)
	roleSelectOptions = computed(() =>
		this.roles().map(role => ({
			label: this.getRoleName(role),
			value: role.id,
		})),
	);

	// Опции фильтра по правам (право = наличие связи)
	rightsFilterOptions = [
		{ label: 'Все компоненты', value: 'all' },
		{ label: 'С доступом', value: 'enabled' },
		{ label: 'Без доступа', value: 'none' },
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
				const hasAccess = control.value.hasAccess || false;
				switch (filter) {
					case 'enabled':
						return hasAccess;
					case 'none':
						return !hasAccess;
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

	// Сортировка по названию (лейбл: title или name)
	sortedComponentRights = computed(() => {
		const rights = this.filteredComponentRights();
		const components = this.components();
		const label = (c: ComponentOutput) =>
			(c.title || c.name || '').toLowerCase();
		return [...rights].sort((a, b) => {
			const compA = components.find(c => c.id === a.value.componentId);
			const compB = components.find(c => c.id === b.value.componentId);
			return label(compA || ({} as ComponentOutput)).localeCompare(
				label(compB || ({} as ComponentOutput)),
				'ru',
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
		const roleIds = (formValue.roleIds as boolean[])
			.map((selected, index) => (selected ? this.roles()[index]?.id : null))
			.filter((id): id is number => id !== null)
			.sort((a, b) => a - b);
		const componentRights = (formValue.componentRights || [])
			.map(right => ({
				componentId: right.componentId,
				hasAccess: right.hasAccess || false,
			}))
			.sort((a, b) => a.componentId - b.componentId);
		if (this.editMode() === 'role') {
			return {
				roleId: this.selectedRoleId(),
				roleIds: [],
				componentRights,
			};
		}
		return {
			userId: formValue.userId,
			roleIds,
			componentRights,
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
					if (components.length > 0) {
						this.buildComponentRightsForm(components, this.loadedComponentIds());
					}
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
					this.roles.set(this.sortRoles(roles));
				},
				error: error => {
					this.logger.error('[RightsPage] Ошибка загрузки ролей:', error);
				},
			});
	}

	private sortRoles(roles: RoleOutput[]): RoleOutput[] {
		return [...roles].sort((a, b) => {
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
					const ids = new Set(rights.map(r => Number(r.componentId)));
					this.loadedComponentIds.set(ids);
					this.patchComponentRightsFormToIds(ids);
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

	loadRoleRights(roleId: number) {
		this.loading.set(true);
		this.apollo
			.query<{ roleComponentRights: ComponentUserRightOutput[] }>({
				query: GET_ROLE_COMPONENT_RIGHTS,
				variables: { roleId },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data.roleComponentRights))
			.subscribe({
				next: rights => {
					const ids = new Set(rights.map(r => Number(r.componentId)));
					this.loadedComponentIds.set(ids);
					this.patchComponentRightsFormToIds(ids);
					this.loading.set(false);
				},
				error: error => {
					this.notificationToastService.addToast(
						'Ошибка загрузки прав роли: ' + error.message,
						'error',
					);
					this.loading.set(false);
				},
			});
	}

	/** Строит форму компонентов один раз по списку; hasAccess берётся из loadedComponentIds. */
	private buildComponentRightsForm(
		components: ComponentOutput[],
		ids: Set<number>,
	) {
		this.componentRights.clear();
		for (const component of components) {
			const id = Number(component.id);
			this.componentRights.push(
				this.fb.group({
					componentId: [id, Validators.required],
					hasAccess: [ids.has(id)],
				}),
			);
		}
		this.initialFormValue = this.getFormValueForComparison();
		this.hasChanges.set(false);
	}

	/** Обновляет только hasAccess в существующей форме (без пересоздания). */
	private patchComponentRightsFormToIds(ids: Set<number>) {
		const arr = this.componentRights;
		for (let i = 0; i < arr.length; i++) {
			const group = arr.at(i) as FormGroup;
			const id = Number(group.get('componentId')?.value);
			group.get('hasAccess')?.setValue(ids.has(id), { emitEvent: true });
		}
		this.initialFormValue = this.getFormValueForComparison();
		this.hasChanges.set(false);
	}

	onUserChange(userId: number | null) {
		this.selectedUserId.set(userId);
		this.form.patchValue({ userId });
	}

	setEditMode(mode: 'user' | 'role') {
		this.editMode.set(mode);
		if (mode === 'user') this.selectedRoleId.set(null);
		else this.selectedUserId.set(null);
	}

	onRoleChange(roleId: number | null) {
		this.selectedRoleId.set(roleId);
	}

	onSave() {
		if (!this.hasChanges()) {
			this.notificationToastService.addToast('Нет изменений для сохранения', 'warning');
			return;
		}

		const formValue = this.form.getRawValue();
		const componentIds =
			formValue.componentRights
			?.filter(r => r.hasAccess)
				.map(r => r.componentId) ?? [];

		if (this.editMode() === 'role') {
			const roleId = this.selectedRoleId();
			if (!roleId) {
				this.notificationToastService.addToast('Выберите роль', 'error');
				return;
			}
			this.saving.set(true);
			this.apollo
				.mutate<{ saveRoleComponentRights: ComponentUserRightOutput[] }>({
					mutation: SAVE_ROLE_COMPONENT_RIGHTS,
					variables: {
						input: { roleId, componentIds },
					},
				})
				.subscribe({
					next: () => {
						this.notificationToastService.addToast('Права роли сохранены', 'ok');
						this.saving.set(false);
						this.loadRoleRights(roleId);
					},
					error: error => {
						this.notificationToastService.addToast(
							'Ошибка сохранения: ' + error.message,
							'error',
						);
						this.saving.set(false);
					},
				});
			return;
		}

		const userId = formValue.userId;
		if (!userId) {
			this.notificationToastService.addToast('Выберите пользователя', 'error');
			return;
		}

		this.saving.set(true);
		const roleIds = (formValue.roleIds as boolean[])
			.map((selected, index) => (selected ? this.roles()[index]?.id : null))
			.filter((id): id is number => id !== null);

		const saveComponentRights$ = this.apollo.mutate<{
			saveUserComponentRights: ComponentUserRightOutput[];
		}>({
			mutation: SAVE_USER_COMPONENT_RIGHTS,
			variables: { input: { userId, componentIds } },
		});

		const saveRoles$ = this.apollo.mutate<{ updateUser: { id: number } }>({
			mutation: UPDATE_USER,
			variables: { input: { id: userId, roles: roleIds } },
		});

		forkJoin([saveComponentRights$, saveRoles$]).subscribe({
			next: () => {
				this.notificationToastService.addToast(
					'Права и роли пользователя успешно сохранены',
					'ok',
				);
				this.saving.set(false);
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

	getComponentKey(componentId: number): string {
		const component = this.components().find(c => c.id === componentId);
		return component?.name || '';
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

	openAddComponentRow() {
		this.addComponentForm.reset({ name: '', title: '' });
		this.editingComponentId.set(null);
		this.addingNewRow.set(true);
	}

	cancelAddRow() {
		this.addingNewRow.set(false);
	}

	openAddRoleRow() {
		this.addRoleForm.reset({ name: '', title: '' });
		this.addingNewRole.set(true);
	}

	cancelAddRoleRow() {
		this.addingNewRole.set(false);
	}

	saveNewRole() {
		if (this.addRoleForm.invalid) {
			this.addRoleForm.markAllAsTouched();
			return;
		}
		const raw = this.addRoleForm.getRawValue();
		const name = raw.name != null ? String(raw.name).trim() : '';
		const title = raw.title != null ? String(raw.title).trim() : '';
		if (!name || !title) {
			return;
		}
		this.addRoleSaving.set(true);
		this.apollo
			.mutate({
				mutation: CREATE_ROLE_FOR_MODULE5,
				variables: {
					input: {
						name,
						title,
					},
				},
			})
			.subscribe({
				next: result => {
					const created = (result.data as any)?.createRoleForModule5 as
						| RoleOutput
						| undefined;
					if (created) {
						const nextRoles = this.sortRoles([...this.roles(), created]);
						this.roles.set(nextRoles);
						this.selectedRoleId.set(created.id);
						this.notificationToastService.addToast('Роль добавлена', 'ok');
						this.addingNewRole.set(false);
					}
					this.addRoleSaving.set(false);
				},
				error: error => {
					this.logger.error('[RightsPage] Ошибка создания роли:', error);
					this.notificationToastService.addToast(
						'Ошибка создания роли: ' + error.message,
						'error',
					);
					this.addRoleSaving.set(false);
				},
			});
	}

	saveNewRow() {
		if (this.addComponentForm.invalid) {
			this.addComponentForm.markAllAsTouched();
			return;
		}
		const raw = this.addComponentForm.getRawValue();
		const name = raw.name != null ? String(raw.name).trim() : '';
		const title = raw.title != null ? String(raw.title).trim() : '';
		if (!name || !title) return;
		this.addComponentSaving.set(true);
		this.apollo
			.mutate({
				mutation: CREATE_COMPONENT_FOR_MODULE5,
				variables: {
					input: {
						name,
						title: title || undefined,
					},
				},
			})
			.subscribe({
				next: result => {
					const created = (result.data as any)?.createComponentForModule5;
					if (created) {
						this.components.set([...this.components(), created]);
						if (this.editMode() === 'user' && this.selectedUserId())
							this.loadUserRights(this.selectedUserId()!);
						else if (this.editMode() === 'role' && this.selectedRoleId())
							this.loadRoleRights(this.selectedRoleId()!);
						else this.buildComponentRightsForm(this.components(), this.loadedComponentIds());
						this.notificationToastService.addToast('Правило добавлено', 'ok');
						this.addingNewRow.set(false);
					}
					this.addComponentSaving.set(false);
				},
				error: error => {
					this.logger.error('[RightsPage] Ошибка создания компонента:', error);
					this.notificationToastService.addToast(
						'Ошибка создания компонента: ' + error.message,
						'error',
					);
					this.addComponentSaving.set(false);
				},
			});
	}

	startEditRow(componentId: number) {
		const component = this.components().find(c => c.id === componentId);
		if (!component) return;
		this.addingNewRow.set(false);
		this.editComponentForm.patchValue({
			componentId,
			name: component.name,
			title: component.title || component.name,
		});
		this.editingComponentId.set(componentId);
	}

	cancelEditRow() {
		this.editingComponentId.set(null);
	}

	saveEditRow() {
		if (this.editComponentForm.invalid) {
			this.editComponentForm.markAllAsTouched();
			return;
		}
		const { componentId, name, title } = this.editComponentForm.getRawValue();
		if (!componentId || !name?.trim() || !title?.trim()) return;
		this.editComponentSaving.set(true);
		this.apollo
			.mutate({
				mutation: UPDATE_COMPONENT,
				variables: {
					input: {
						id: componentId,
						name: name.trim(),
						title: title.trim(),
					},
				},
			})
			.subscribe({
				next: result => {
					const updated = (result.data as any)?.updateComponent;
					if (updated) {
						this.components.set(
							this.components().map(c =>
								c.id === updated.id ? updated : c,
							),
						);
						this.notificationToastService.addToast('Правило сохранено', 'ok');
						this.editingComponentId.set(null);
					}
					this.editComponentSaving.set(false);
				},
				error: error => {
					this.logger.error('[RightsPage] Ошибка обновления компонента:', error);
					this.notificationToastService.addToast(
						'Ошибка обновления: ' + error.message,
						'error',
					);
					this.editComponentSaving.set(false);
				},
			});
	}
}
