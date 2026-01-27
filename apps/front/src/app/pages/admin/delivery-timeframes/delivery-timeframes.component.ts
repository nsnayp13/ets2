import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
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
	FormGroup,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { CardModule } from 'primeng/card';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import {
	GET_DEPARTMENTS,
	GET_DEPARTMENT_MAPS,
	SAVE_DEPARTMENT_MAP_DIRECTIONS,
} from './delivery-timeframes.graphql';
import { DepartmentOutput, DepartmentMapOutput } from '../../../../../../common/back-gql/graphql';
import { FormControl } from '@angular/forms';
import { map } from 'rxjs/operators';

@Component({
	selector: 'ets-delivery-timeframes',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		ButtonModule,
		SelectModule,
		InputNumberModule,
		ToggleSwitchModule,
		CardModule,
		MessageModule,
		ProgressSpinnerModule,
	],
	templateUrl: './delivery-timeframes.component.html',
	styleUrl: './delivery-timeframes.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'wh-full  overflow-scroll',
	},
})
export class DeliveryTimeframesComponent {
	private apollo = inject(Apollo);
	private fb = inject(FormBuilder);
	private cdr = inject(ChangeDetectorRef);

	// Signals
	departments = signal<DepartmentOutput[]>([]);
	selectedFromId = signal<number | null>(null);
	loading = signal<boolean>(false);
	saving = signal<boolean>(false);
	error = signal<string | null>(null);
	success = signal<string | null>(null);

	// Form
	form = this.fb.group({
		fromId: [null as number | null, Validators.required],
		directions: this.fb.array<
			FormGroup<{
				toId: FormControl<number>;
				srok: FormControl<number>;
				coef: FormControl<number>;
				airTimeframe: FormControl<number | null>;
				airPrice: FormControl<number | null>;
				active: FormControl<boolean>;
				airActive: FormControl<boolean>;
			}>
		>([]),
	});

	// Computed - все подразделения (включая выбранное)
	availableDepartments = computed(() => {
		return this.departments();
	});

	constructor() {
		this.loadDepartments();

		// Реакция на изменение fromId
		effect(() => {
			const fromId = this.selectedFromId();
			if (fromId) {
				this.loadExistingDirections(fromId);
			} else {
				this.directions.clear();
			}
		});
	}

	get directions() {
		return this.form.get('directions') as FormArray;
	}

	loadDepartments() {
		this.loading.set(true);
		this.apollo
			.watchQuery<{ departments: DepartmentOutput[] }>({
				query: GET_DEPARTMENTS,
			})
			.valueChanges.pipe(
				map(result => result.data.departments),
				map(departments => {
					// Создаем копию массива перед сортировкой, чтобы не изменять read-only массив
					return [...departments].sort((a, b) => {
						const nameA = (a.title || a.shortName || '').toLowerCase();
						const nameB = (b.title || b.shortName || '').toLowerCase();
						return nameA.localeCompare(nameB, 'ru');
					});
				}),
			)
			.subscribe({
				next: departments => {
					this.departments.set(departments);
					this.loading.set(false);
				},
				error: error => {
					this.error.set('Ошибка загрузки подразделений: ' + error.message);
					this.loading.set(false);
				},
			});
	}

	loadExistingDirections(fromId: number) {
		this.loading.set(true);
		this.apollo
			.watchQuery<{ departmentMaps: DepartmentMapOutput[] }>({
				query: GET_DEPARTMENT_MAPS,
				variables: {
					filter: {
						fromId,
					},
				},
			})
			.valueChanges.pipe(map(result => result.data.departmentMaps))
			.subscribe({
				next: maps => {
					this.directions.clear();
					const availableDepts = this.availableDepartments();

					// Создаем форму для каждого доступного подразделения
					for (const dept of availableDepts) {
						const isSelfDirection = dept.id === fromId; // Направление к самому себе
						const existingMap = maps.find(m => m.toId === dept.id);

						const directionGroup = this.fb.group({
							toId: [dept.id, Validators.required],
							srok: [
								isSelfDirection ? 0 : (existingMap?.srok ?? 0),
								[Validators.required, Validators.min(0)],
							],
							coef: [
								isSelfDirection ? 1 : (existingMap?.coef ?? 1),
								[Validators.required, Validators.min(0)],
							],
							airTimeframe: [
								isSelfDirection ? null : (existingMap?.airTimeframe ?? null),
							],
							airPrice: [isSelfDirection ? null : (existingMap?.airPrice ?? null)],
							active: [true], // Всегда активно, скрыто в UI
							airActive: [
								isSelfDirection ? false : (existingMap?.airActive ?? false),
							],
						});

						// Блокируем поля для направления к самому себе
						if (isSelfDirection) {
							directionGroup.get('srok')?.disable();
							directionGroup.get('coef')?.disable();
							directionGroup.get('airTimeframe')?.disable();
							directionGroup.get('airPrice')?.disable();
							directionGroup.get('airActive')?.disable();
						}

						// Подписываемся на изменение airActive для очистки полей авиа при выключении и обновления UI
						// Только если это не направление к самому себе
						if (!isSelfDirection) {
							directionGroup.get('airActive')?.valueChanges.subscribe(airActive => {
								if (!airActive) {
									directionGroup.patchValue(
										{
											airTimeframe: null,
											airPrice: null,
										},
										{ emitEvent: false },
									);
								}
								// Обновляем UI для отображения/скрытия полей авиа
								this.cdr.markForCheck();
							});
						}

						this.directions.push(directionGroup);
					}
					this.loading.set(false);
				},
				error: error => {
					this.error.set('Ошибка загрузки направлений: ' + error.message);
					this.loading.set(false);
				},
			});
	}

	onFromDepartmentChange(fromId: number | null) {
		this.selectedFromId.set(fromId);
		this.form.patchValue({ fromId });
	}

	onSave() {
		if (this.form.invalid) {
			this.error.set('Пожалуйста, заполните все обязательные поля');
			return;
		}

		const formValue = this.form.getRawValue(); // Используем getRawValue() чтобы получить значения disabled полей
		const fromId = formValue.fromId;
		if (!fromId) {
			this.error.set('Выберите подразделение отправления');
			return;
		}

		this.saving.set(true);
		this.error.set(null);
		this.success.set(null);

		const directions =
			formValue.directions?.map(dir => {
				const isSelfDirection = dir.toId === fromId;
				return {
					toId: dir.toId,
					srok: isSelfDirection ? 0 : dir.srok,
					coef: isSelfDirection ? 1 : (dir.coef ?? 1),
					airTimeframe: isSelfDirection
						? null
						: dir.airActive
							? (dir.airTimeframe ?? null)
							: null,
					airPrice: isSelfDirection
						? null
						: dir.airActive
							? (dir.airPrice ?? null)
							: null,
					active: true, // Всегда активно
					airActive: isSelfDirection ? false : (dir.airActive ?? false),
				};
			}) || [];

		this.apollo
			.mutate<{ saveDepartmentMapDirections: DepartmentMapOutput[] }>({
				mutation: SAVE_DEPARTMENT_MAP_DIRECTIONS,
				variables: {
					input: {
						fromId,
						directions,
					},
				},
			})
			.subscribe({
				next: () => {
					this.success.set('Направления успешно сохранены');
					this.saving.set(false);
					// Перезагружаем данные
					this.loadExistingDirections(fromId);
				},
				error: error => {
					this.error.set('Ошибка сохранения: ' + error.message);
					this.saving.set(false);
				},
			});
	}

	getDepartmentName(id: number): string {
		const dept = this.departments().find(d => d.id === id);
		return dept?.title || dept?.shortName || `ID: ${id}`;
	}

	// Метод для получения FormControl из FormGroup для правильной типизации
	getFormControl(direction: AbstractControl, controlName: string): FormControl {
		return (direction as FormGroup).get(controlName) as FormControl;
	}

	// Метод для проверки, активно ли авиа (для реактивного отображения в шаблоне)
	isAirActive(direction: AbstractControl): boolean {
		return this.getFormControl(direction, 'airActive').value === true;
	}

	// Метод для проверки, является ли направление к самому себе (заблокировано)
	isSelfDirection(direction: AbstractControl): boolean {
		const toId = direction.value.toId;
		const fromId = this.selectedFromId();
		return toId === fromId;
	}
}
