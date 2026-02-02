// import { ChangeDetectionStrategy, Component, Input, inject, computed } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import {
// 	FormArray,
// 	FormBuilder,
// 	FormGroup,
// 	ReactiveFormsModule,
// 	Validators,
// 	AbstractControl,
// } from '@angular/forms';
// import { ButtonModule } from 'primeng/button';
// import { SelectModule } from 'primeng/select';
// import { InputTextModule } from 'primeng/inputtext';
// import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
// import { BrandLookupComponent } from '../level_prices/brand-lookup/brand-lookup.component';
// import { Apollo } from 'apollo-angular';
// import {
// 	GetOzonsResponse,
// 	GetOzonsVariables,
// 	GET_OZONS,
// 	CreateOzonResponse,
// 	CreateOzonVariables,
// 	CREATE_OZON,
// 	UpdateOzonResponse,
// 	UpdateOzonVariables,
// 	UPDATE_OZON,
// } from './bonus-program.graphql';
// import { map } from 'rxjs';
// import { NotificationToastService } from '@shared/services/notification-toast.service';
// import { LoggerService } from '../../../../../core/services/logger.service';

// interface BrandRewardForm {
// 	id: number | null;
// 	brandId: number | null;
// 	percent: number | null;
// }

// interface ParticipantForm {
// 	ozonId: string | null;
// 	contactPersonId: number | null;
// 	phoneId: number | null;
// 	points: number | null;
// 	contactName: string;
// 	phone: string;
// 	rewards: BrandRewardForm[];
// }

// @Component({
// 	selector: 'ets-bonus-program-ozon',
// 	standalone: true,
// 	imports: [
// 		CommonModule,
// 		ReactiveFormsModule,
// 		ButtonModule,
// 		SelectModule,
// 		InputTextModule,
// 		ControlWrapComponent,
// 		BrandLookupComponent,
// 	],
// 	templateUrl: './bonus-program-ozon.component.html',
// 	styleUrls: ['./bonus-program-ozon.component.css'],
// 	changeDetection: ChangeDetectionStrategy.OnPush,
// })
// export class BonusProgramOzonComponent {
// 	private readonly fb = new FormBuilder();
// 	private readonly apollo = inject(Apollo);
// 	private readonly notificationService = inject(NotificationToastService);
// 	private readonly logger = inject(LoggerService);

// 	@Input() companyId: number | null = null;

// 	form: FormGroup = this.fb.group({
// 		participants: this.fb.array<FormGroup>([]),
// 	});

// 	percentOptions = [
// 		{ label: '0.5%', value: 0.5 },
// 		{ label: '1%', value: 1 },
// 		{ label: '1.5%', value: 1.5 },
// 		{ label: '2%', value: 2 },
// 		{ label: '3%', value: 3 },
// 	];

// 	get participantsArray(): FormArray {
// 		return this.form.get('participants') as FormArray;
// 	}

// 	// Определяем, есть ли хотя бы один существующий участник (с ozonId)
// 	hasExistingParticipants = computed(() => {
// 		const participants = this.participantsArray;
// 		return participants.controls.some(control => {
// 			const group = control as FormGroup;
// 			const ozonId = group.get('ozonId')?.value;
// 			return ozonId !== null && ozonId !== undefined && ozonId !== '';
// 		});
// 	});

// 	// Текст кнопки: "Сохранить" если есть существующие участники, "Добавить" если все новые
// 	saveButtonLabel = computed(() => {
// 		return this.hasExistingParticipants() ? 'Сохранить' : 'Добавить';
// 	});

// 	constructor() {
// 		// Инициализируем участника Ozon
// 		this.addParticipant({
// 			ozonId: null,
// 			contactPersonId: null,
// 			phoneId: null,
// 			points: 0,
// 			contactName: '',
// 			phone: '',
// 			rewards: [],
// 		});

// 		this.loadOzonData();
// 	}

// 	private loadOzonData(): void {
// 		this.apollo
// 			.query<GetOzonsResponse, GetOzonsVariables>({
// 				query: GET_OZONS,
// 				variables: {},
// 				fetchPolicy: 'network-only',
// 			})
// 			.pipe(map(result => result.data?.ozons ?? []))
// 			.subscribe({
// 				next: ozons => {
// 					if (!ozons || ozons.length === 0) {
// 						return;
// 					}

// 					const ozon = ozons[0];
// 					if (this.participantsArray.length === 0) {
// 						this.addParticipant();
// 					}

// 					const participantGroup = this.participantsArray.at(0) as FormGroup;

// 					const contact = ozon.contactPerson ?? null;
// 					let contactName = '';
// 					if (contact) {
// 						const parts = [contact.name, contact.secondName, contact.lastName].filter(
// 							p => !!p && String(p).trim().length > 0,
// 						);
// 						contactName = parts.join(' ').trim();
// 					}

// 					const phoneValue = ozon.phone?.phoneNumber ?? '';

// 					participantGroup.patchValue(
// 						{
// 							ozonId: ozon.id,
// 							contactPersonId: ozon.contactPersonId,
// 							phoneId: ozon.phoneId,
// 							contactName: contactName,
// 							phone: phoneValue,
// 						},
// 						{ emitEvent: false },
// 					);
// 				},
// 				error: () => {
// 					// При ошибке загрузки Ozon оставляем форму пустой
// 				},
// 			});
// 	}

// 	private createParticipantGroup(data?: ParticipantForm): FormGroup {
// 		const rewardsArray = this.fb.array<FormGroup>([]);

// 		if (data?.rewards?.length) {
// 			for (const reward of data.rewards) {
// 				rewardsArray.push(
// 					this.fb.group({
// 						id: [reward.id ?? null],
// 						brandId: [reward.brandId ?? null, Validators.required],
// 						percent: [reward.percent ?? 1, Validators.required],
// 					}),
// 				);
// 			}
// 		}

// 		return this.fb.group({
// 			ozonId: [data?.ozonId ?? null],
// 			contactPersonId: [data?.contactPersonId ?? null],
// 			phoneId: [data?.phoneId ?? null],
// 			points: [data?.points ?? null],
// 			contactName: [data?.contactName ?? '', Validators.required],
// 			phone: [data?.phone ?? '', Validators.required],
// 			rewards: rewardsArray,
// 		});
// 	}

// 	addParticipant(data?: ParticipantForm): void {
// 		this.participantsArray.push(this.createParticipantGroup(data));
// 	}

// 	removeParticipant(index: number): void {
// 		const participant = this.participantsArray.at(index) as FormGroup | undefined;
// 		if (!participant) {
// 			return;
// 		}

// 		const participantName = participant.get('contactName')?.value || 'участника';
// 		const confirmed = window.confirm(
// 			`Вы уверены, что хотите удалить участника "${participantName}"? Это действие нельзя отменить.`,
// 		);

// 		if (confirmed && index >= 0 && index < this.participantsArray.length) {
// 			this.participantsArray.removeAt(index);
// 		}
// 	}

// 	getParticipantRewardsArray(index: number): FormArray | null {
// 		const group = this.participantsArray.at(index) as FormGroup | undefined;
// 		if (!group) {
// 			return null;
// 		}
// 		return group.get('rewards') as FormArray;
// 	}

// 	addParticipantRewardRow(participantIndex: number): void {
// 		const rewardsArray = this.getParticipantRewardsArray(participantIndex);
// 		if (!rewardsArray) {
// 			return;
// 		}
// 		rewardsArray.push(
// 			this.fb.group({
// 				id: [null],
// 				brandId: [null, Validators.required],
// 				percent: [1, Validators.required],
// 			}),
// 		);
// 	}

// 	removeParticipantRewardRow(participantIndex: number, rewardIndex: number): void {
// 		const rewardsArray = this.getParticipantRewardsArray(participantIndex);
// 		if (!rewardsArray) {
// 			return;
// 		}
// 		if (rewardIndex >= 0 && rewardIndex < rewardsArray.length) {
// 			rewardsArray.removeAt(rewardIndex);
// 		}
// 	}

// 	hasParticipantRewards(participantIndex: number): boolean {
// 		const rewardsArray = this.getParticipantRewardsArray(participantIndex);
// 		return !!rewardsArray && rewardsArray.length > 0;
// 	}

// 	onSave(): void {
// 		if (this.form.invalid) {
// 			this.form.markAllAsTouched();
// 			this.notificationService.addToast(
// 				'Пожалуйста, заполните все обязательные поля',
// 				'error',
// 			);
// 			return;
// 		}

// 		const participants = this.participantsArray;
// 		if (participants.length === 0) {
// 			this.notificationService.addToast('Нет участников для сохранения', 'error');
// 			return;
// 		}

// 		// Сохраняем каждого участника
// 		const savePromises = participants.controls.map((participantGroup, index) => {
// 			const formValue = (participantGroup as FormGroup).value;
// 			const ozonId = formValue.ozonId;
// 			const contactPersonId = formValue.contactPersonId;
// 			const phoneId = formValue.phoneId;

// 			// Проверяем наличие обязательных полей
// 			if (!contactPersonId || !phoneId) {
// 				this.logger.warn(`Участник ${index + 1}: отсутствуют contactPersonId или phoneId`);
// 				return null;
// 			}

// 			// Если есть ozonId - обновляем, иначе создаем
// 			if (ozonId) {
// 				return this.apollo
// 					.mutate<UpdateOzonResponse, UpdateOzonVariables>({
// 						mutation: UPDATE_OZON,
// 						variables: {
// 							input: {
// 								id: ozonId,
// 								approved: true, // По умолчанию подтвержден
// 								contactPersonId: contactPersonId,
// 								phoneId: phoneId,
// 							},
// 						},
// 					})
// 					.pipe(map(result => result.data?.updateOzon))
// 					.subscribe({
// 						next: ozon => {
// 							if (ozon) {
// 								// Обновляем форму с сохраненными данными
// 								(participantGroup as FormGroup).patchValue({
// 									ozonId: ozon.id,
// 									contactPersonId: ozon.contactPersonId,
// 									phoneId: ozon.phoneId,
// 								});
// 							}
// 						},
// 						error: error => {
// 							this.logger.error(`Ошибка обновления участника ${index + 1}:`, error);
// 							this.notificationService.addToast(
// 								`Ошибка обновления участника ${index + 1}`,
// 								'error',
// 							);
// 						},
// 					});
// 			} else {
// 				return this.apollo
// 					.mutate<CreateOzonResponse, CreateOzonVariables>({
// 						mutation: CREATE_OZON,
// 						variables: {
// 							input: {
// 								approved: true, // По умолчанию подтвержден
// 								contactPersonId: contactPersonId,
// 								phoneId: phoneId,
// 							},
// 						},
// 					})
// 					.pipe(map(result => result.data?.createOzon))
// 					.subscribe({
// 						next: ozon => {
// 							if (ozon) {
// 								// Обновляем форму с созданными данными
// 								(participantGroup as FormGroup).patchValue({
// 									ozonId: ozon.id,
// 									contactPersonId: ozon.contactPersonId,
// 									phoneId: ozon.phoneId,
// 								});
// 								this.notificationService.addToast('Участник создан', 'ok');
// 							}
// 						},
// 						error: error => {
// 							this.logger.error(`Ошибка создания участника ${index + 1}:`, error);
// 							this.notificationService.addToast(
// 								`Ошибка создания участника ${index + 1}`,
// 								'error',
// 							);
// 						},
// 					});
// 			}
// 		});

// 		// Ждем завершения всех операций
// 		const validPromises = savePromises.filter(p => p !== null);
// 		if (validPromises.length > 0) {
// 			// Показываем общее уведомление после сохранения
// 			setTimeout(() => {
// 				this.notificationService.addToast('Данные участников сохранены', 'ok');
// 			}, 500);
// 		}
// 	}

// 	getFieldErrors(
// 		formGroup: AbstractControl | null,
// 		fieldName: string,
// 	): { message: string } | null {
// 		if (!formGroup || !(formGroup instanceof FormGroup)) {
// 			return null;
// 		}
// 		const control = formGroup.get(fieldName);
// 		if (!control || !control.errors || (!control.touched && !control.dirty)) {
// 			return null;
// 		}
// 		if (control.hasError('required')) {
// 			return { message: 'Обязательное поле' };
// 		}
// 		return { message: 'Неверное значение' };
// 	}

// 	isControlInvalid(formGroup: AbstractControl | null, fieldName: string): boolean {
// 		if (!formGroup || !(formGroup instanceof FormGroup)) {
// 			return false;
// 		}
// 		const control = formGroup.get(fieldName);
// 		return !!(control && control.invalid && (control.touched || control.dirty));
// 	}
// }
