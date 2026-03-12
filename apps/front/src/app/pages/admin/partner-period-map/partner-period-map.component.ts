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
import { FormControl } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { CardModule } from 'primeng/card';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import {
	GET_PARTNER_PERIOD_TYPES,
	GET_PARTNER_PERIOD_MAPS,
	SAVE_PARTNER_PERIOD_MAP_DIRECTIONS,
} from './partner-period-map.graphql';
import { GET_DEPARTMENTS } from '../delivery-timeframes/delivery-timeframes.graphql';
import { map } from 'rxjs/operators';

export interface PartnerPeriodTypeItem {
	id: number;
	name: string;
}

export interface PartnerPeriodMapItem {
	id: number;
	periodTypeId: number;
	fromId: number;
	toId: number;
	days: number;
}

@Component({
	selector: 'ets-partner-period-map',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		ButtonModule,
		SelectModule,
		InputNumberModule,
		CardModule,
		MessageModule,
		ProgressSpinnerModule,
	],
	templateUrl: './partner-period-map.component.html',
	styleUrl: './partner-period-map.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'wh-full  overflow-scroll',
	},
})
export class PartnerPeriodMapComponent {
	private apollo = inject(Apollo);
	private fb = inject(FormBuilder);
	private cdr = inject(ChangeDetectorRef);

	periodTypes = signal<PartnerPeriodTypeItem[]>([]);
	departments = signal<{ id: number; title?: string; shortName?: string }[]>([]);
	selectedPeriodTypeId = signal<number | null>(null);
	selectedFromId = signal<number | null>(null);
	loading = signal<boolean>(false);
	saving = signal<boolean>(false);
	error = signal<string | null>(null);
	success = signal<string | null>(null);

	form = this.fb.group({
		periodTypeId: [null as number | null, Validators.required],
		fromId: [null as number | null, Validators.required],
		directions: this.fb.array<
			FormGroup<{
				toId: FormControl<number>;
				days: FormControl<number>;
			}>
		>([]),
	});

	availableDepartments = computed(() => this.departments());

	constructor() {
		this.loadPeriodTypes();
		this.loadDepartments();

		effect(() => {
			const periodTypeId = this.selectedPeriodTypeId();
			const fromId = this.selectedFromId();
			if (periodTypeId != null && fromId != null) {
				this.loadExistingDirections(periodTypeId, fromId);
			} else {
				this.directions.clear();
			}
		});
	}

	get directions() {
		return this.form.get('directions') as FormArray;
	}

	loadPeriodTypes() {
		this.apollo
			.watchQuery<{ partnerPeriodTypes: PartnerPeriodTypeItem[] }>({
				query: GET_PARTNER_PERIOD_TYPES,
			})
			.valueChanges.pipe(map(result => result.data.partnerPeriodTypes))
			.subscribe({
				next: list => this.periodTypes.set(list),
				error: err => this.error.set('Ошибка загрузки типов периода: ' + err.message),
			});
	}

	loadDepartments() {
		this.apollo
			.watchQuery<{ departments: { id: number; title?: string; shortName?: string }[] }>({
				query: GET_DEPARTMENTS,
			})
			.valueChanges.pipe(
				map(result => result.data.departments),
				map(departments =>
					[...(departments || [])].sort((a, b) => {
						const nameA = (a.title || a.shortName || '').toLowerCase();
						const nameB = (b.title || b.shortName || '').toLowerCase();
						return nameA.localeCompare(nameB, 'ru');
					}),
				),
			)
			.subscribe({
				next: list => this.departments.set(list),
				error: err => this.error.set('Ошибка загрузки подразделений: ' + err.message),
			});
	}

	loadExistingDirections(periodTypeId: number, fromId: number) {
		this.loading.set(true);
		this.apollo
			.watchQuery<{ partnerPeriodMaps: PartnerPeriodMapItem[] }>({
				query: GET_PARTNER_PERIOD_MAPS,
				variables: {
					filter: { periodTypeId, fromId },
				},
			})
			.valueChanges.pipe(map(result => result.data.partnerPeriodMaps))
			.subscribe({
				next: maps => {
					this.directions.clear();
					const availableDepts = this.availableDepartments();
					for (const dept of availableDepts) {
						const isSelf = dept.id === fromId;
						const existing = maps.find(m => m.toId === dept.id);
						const directionGroup = this.fb.group({
							toId: [dept.id, Validators.required],
							days: [
								isSelf ? 0 : (existing?.days ?? 0),
								[Validators.required, Validators.min(0)],
							],
						});
						if (isSelf) {
							directionGroup.get('days')?.disable();
						}
						this.directions.push(directionGroup);
					}
					this.loading.set(false);
				},
				error: err => {
					this.error.set('Ошибка загрузки направлений: ' + err.message);
					this.loading.set(false);
				},
			});
	}

	onPeriodTypeChange(value: number | null) {
		this.selectedPeriodTypeId.set(value);
		this.form.patchValue({ periodTypeId: value });
	}

	onFromDepartmentChange(value: number | null) {
		this.selectedFromId.set(value);
		this.form.patchValue({ fromId: value });
	}

	onSave() {
		if (this.form.invalid) {
			this.error.set('Заполните обязательные поля');
			return;
		}
		const raw = this.form.getRawValue();
		const periodTypeId = raw.periodTypeId;
		const fromId = raw.fromId;
		if (periodTypeId == null || fromId == null) {
			this.error.set('Выберите тип периода и подразделение');
			return;
		}
		this.saving.set(true);
		this.error.set(null);
		this.success.set(null);
		const directions =
			raw.directions?.map(d => {
				const isSelf = d.toId === fromId;
				return { toId: d.toId, days: isSelf ? 0 : (d.days ?? 0) };
			}) ?? [];
		this.apollo
			.mutate<{ savePartnerPeriodMapDirections: PartnerPeriodMapItem[] }>({
				mutation: SAVE_PARTNER_PERIOD_MAP_DIRECTIONS,
				variables: {
					input: { periodTypeId, fromId, directions },
				},
			})
			.subscribe({
				next: () => {
					this.success.set('Сроки сохранены');
					this.saving.set(false);
					this.loadExistingDirections(periodTypeId, fromId);
				},
				error: err => {
					this.error.set('Ошибка сохранения: ' + err.message);
					this.saving.set(false);
				},
			});
	}

	getDepartmentName(id: number): string {
		const d = this.departments().find(x => x.id === id);
		return d?.title || d?.shortName || `ID: ${id}`;
	}

	getPeriodTypeName(id: number): string {
		const t = this.periodTypes().find(x => x.id === id);
		return t?.name ?? `ID: ${id}`;
	}

	getFormControl(direction: AbstractControl, controlName: string): FormControl {
		return (direction as FormGroup).get(controlName) as FormControl;
	}

	isSelfDirection(direction: AbstractControl): boolean {
		return direction.value.toId === this.selectedFromId();
	}
}
