import {
	ChangeDetectionStrategy,
	Component,
	effect,
	EventEmitter,
	inject,
	input,
	Output,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { ButtonModule } from 'primeng/button';
import { InputNumberModule } from 'primeng/inputnumber';
import { TooltipModule } from 'primeng/tooltip';
import { UserSignalStore } from '../../../../shared/signal-store/user.signal-store';
import { LoggerService } from '../../../../core/services/logger.service';
import { RelativeTimePipe } from '../../../../shared/pipes/relative-time.pipe';
import {
	GET_CLIENT_POTENTIAL_AND_QUERIES,
	PATCH_CLIENT_POTENTIAL,
	CREATE_CLIENT_POTENTIAL_QUERY,
	UPDATE_CLIENT_POTENTIAL_QUERY,
	DELETE_CLIENT_POTENTIAL_QUERY,
} from './client-potential-widget.graphql';

interface ClientPotentialQueryItem {
	id: number;
	companyDepartmentId: number;
	value: number;
	userId: number;
	dateCreate: Date;
	accepted?: boolean | null;
	acceptedUserId?: number | null;
	acceptedDate?: Date | null;
	user?: { id: number; name?: string; secondName?: string; lastName?: string } | null;
}

interface GetClientPotentialResponse {
	client: { id: number; potential?: number | null; responsibleId?: number | null } | null;
	clientPotentialQueries: ClientPotentialQueryItem[];
}

type RequestActionMode = 'by-rights' | 'always' | 'hidden';

@Component({
	selector: 'ets-client-potential-widget',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		ButtonModule,
		InputNumberModule,
		TooltipModule,
		RelativeTimePipe,
	],
	templateUrl: './client-potential-widget.component.html',
	styleUrls: ['./client-potential-widget.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientPotentialWidgetComponent {
	private readonly apollo = inject(Apollo);
	private readonly userStore = inject(UserSignalStore);
	private readonly logger = inject(LoggerService);

	readonly componentProps = input<{ id?: number; clientId?: number } | undefined>(undefined);

	/** Режим «только контролы»: поле потенциала рендерится формой, виджет показывает только запрос/утверждение (как в etsgroup9) */
	readonly controlsOnly = input<boolean>(false);
	/** Режим показа действий запроса: по правам, всегда или скрыть. */
	readonly requestActionMode = input<RequestActionMode>('by-rights');
	/** Открывать форму запроса автоматически при переключении false -> true. */
	readonly autoOpenRequestForm = input<boolean>(false);
	/** Внешнее стартовое значение для формы запроса (например, из соседней формы). */
	readonly requestSuggestedValue = input<number | null | undefined>(undefined);

	/** Эмитится при изменении потенциала (прямое сохранение или применение запроса) — для синхронизации с формой клиента */
	@Output() potentialChange = new EventEmitter<number | null>();

	potential = signal<number | null>(null);
	responsibleId = signal<number | null>(null);
	queries = signal<ClientPotentialQueryItem[]>([]);
	isLoading = signal(true);
	editValue = signal<number | null>(null);
	isEditing = signal(false);
	isSaving = signal(false);
	potentialError = signal<string | null>(null);
	showRequestForm = signal(false);
	requestValue = signal<number | null>(null);
	isSubmittingRequest = signal(false);
	private prevAutoOpenRequestForm = false;

	private readonly loadEffect = effect(() => {
		const props = this.componentProps();
		const clientId = props?.clientId ?? props?.id;
		if (clientId != null) {
			this.loadData(clientId);
		} else {
			this.potential.set(null);
			this.queries.set([]);
			this.isLoading.set(false);
		}
	});

	private readonly syncSuggestedRequestValueEffect = effect(() => {
		const suggested = this.requestSuggestedValue();
		if (suggested !== undefined) {
			this.requestValue.set(suggested);
		}
	});

	private readonly autoOpenRequestEffect = effect(() => {
		const shouldOpen = this.autoOpenRequestForm();
		if (shouldOpen && !this.prevAutoOpenRequestForm && this.canShowRequestAction) {
			this.showRequestForm.set(true);
			if (this.requestValue() == null) {
				this.requestValue.set(this.potential());
			}
		}
		this.prevAutoOpenRequestForm = shouldOpen;
	});

	private loadData(clientId: number): void {
		this.isLoading.set(true);
		this.apollo
			.query<GetClientPotentialResponse>({
				query: GET_CLIENT_POTENTIAL_AND_QUERIES,
				variables: {
					id: clientId,
					filter: { companyDepartmentIds: [clientId] },
				},
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					const client = result.data?.client;
					const raw = result.data?.clientPotentialQueries ?? [];
					// Только ожидающие рассмотрения (применённые не выводим); самый последний сверху
					const list = raw
						.filter(q => q.accepted !== true)
						.sort(
							(a, b) =>
								new Date(b.dateCreate).getTime() - new Date(a.dateCreate).getTime(),
						);
					this.potential.set(client?.potential ?? null);
					this.responsibleId.set(client?.responsibleId ?? null);
					this.editValue.set(client?.potential ?? null);
					this.queries.set(list);
					this.isLoading.set(false);
				},
				error: err => {
					this.logger.error('[ClientPotentialWidget] Load error', err);
					this.isLoading.set(false);
				},
			});
	}

	get clientId(): number | undefined {
		const props = this.componentProps();
		return props?.clientId ?? props?.id;
	}

	get currentUserId(): number | null {
		return this.userStore.user()?.userId ?? null;
	}

	/** Право на прямое редактирование потенциала (как в etsgroup9: potential_edit) */
	get hasPotentialEditRight(): boolean {
		const rights = this.userStore.user()?.componentRights;
		return !!rights?.some(c => c.name === 'potential_edit');
	}

	/** Текущий пользователь — ответственный за этого клиента */
	get isResponsibleForClient(): boolean {
		const uid = this.currentUserId;
		const rid = this.responsibleId();
		return uid != null && rid != null && uid === rid;
	}

	/** Можно ли применить запрос (утвердить) — только с правом potential_edit */
	get canAcceptQuery(): boolean {
		return this.hasPotentialEditRight;
	}

	/** Можно ли удалить запрос — право potential_edit, или ответственный за клиента, или автор запроса */
	canDeleteQuery(item: ClientPotentialQueryItem): boolean {
		const uid = this.currentUserId;
		if (uid == null) return false;
		return this.hasPotentialEditRight || this.isResponsibleForClient || item.userId === uid;
	}

	/** Показывать «Запросить изменение» — только если нет права potential_edit (иначе редактируют напрямую) */
	get showRequestChangeLink(): boolean {
		return !this.hasPotentialEditRight;
	}

	get canShowRequestAction(): boolean {
		const mode = this.requestActionMode();
		if (mode === 'always') return true;
		if (mode === 'hidden') return false;
		return this.showRequestChangeLink;
	}

	formatUserName(user: ClientPotentialQueryItem['user']): string {
		if (!user) return '—';
		const parts = [user.lastName, user.name, user.secondName].filter(Boolean);
		return parts.length ? parts.join(' ') : '—';
	}

	formatPotential(value: number | null | undefined): string {
		if (value == null) return 'Не указан';
		return value.toLocaleString('ru-RU') + ' ₽';
	}

	startEdit(): void {
		this.editValue.set(this.potential());
		this.potentialError.set(null);
		this.isEditing.set(true);
	}

	cancelEdit(): void {
		this.isEditing.set(false);
		this.potentialError.set(null);
		this.editValue.set(this.potential());
	}

	savePotential(): void {
		const cid = this.clientId;
		const val = this.editValue();
		const current = this.potential();
		if (cid == null || val == null || val < 0) return;
		// Без права potential_edit нельзя ставить меньше уже зафиксированного (как в etsgroup9)
		if (!this.hasPotentialEditRight && current != null && val < current) {
			this.potentialError.set(
				`Нельзя поставить меньше зафиксированного ${current.toLocaleString('ru-RU')} ₽`,
			);
			return;
		}
		this.potentialError.set(null);
		this.isSaving.set(true);
		this.apollo
			.mutate({
				mutation: PATCH_CLIENT_POTENTIAL,
				variables: { input: { id: cid, potential: val } },
			})
			.subscribe({
				next: () => {
					this.potential.set(val);
					this.potentialError.set(null);
					this.isEditing.set(false);
					this.isSaving.set(false);
					this.potentialChange.emit(val);
					this.loadData(cid);
				},
				error: err => {
					this.logger.error('[ClientPotentialWidget] Patch error', err);
					this.isSaving.set(false);
				},
			});
	}

	showRequest(): void {
		this.requestValue.set(this.potential());
		this.showRequestForm.set(true);
	}

	cancelRequest(): void {
		this.showRequestForm.set(false);
		this.requestValue.set(null);
	}

	submitRequest(): void {
		const cid = this.clientId;
		const val = this.requestValue();
		if (cid == null || val == null || val < 0) return;
		this.isSubmittingRequest.set(true);
		this.apollo
			.mutate({
				mutation: CREATE_CLIENT_POTENTIAL_QUERY,
				variables: { input: { companyDepartmentId: cid, value: val } },
			})
			.subscribe({
				next: () => {
					this.showRequestForm.set(false);
					this.requestValue.set(null);
					this.isSubmittingRequest.set(false);
					if (cid != null) this.loadData(cid);
				},
				error: err => {
					this.logger.error('[ClientPotentialWidget] Create query error', err);
					this.isSubmittingRequest.set(false);
				},
			});
	}

	acceptQuery(item: ClientPotentialQueryItem): void {
		const cid = this.clientId;
		const uid = this.currentUserId;
		if (cid == null || uid == null) return;
		this.isSaving.set(true);
		this.apollo
			.mutate({
				mutation: UPDATE_CLIENT_POTENTIAL_QUERY,
				variables: {
					input: {
						id: item.id,
						accepted: true,
						acceptedUserId: uid,
						acceptedDate: new Date(),
					},
				},
			})
			.subscribe({
				next: () => {
					this.apollo
						.mutate({
							mutation: PATCH_CLIENT_POTENTIAL,
							variables: { input: { id: cid, potential: item.value } },
						})
						.subscribe({
							next: () => {
								this.potential.set(item.value);
								this.isSaving.set(false);
								this.potentialChange.emit(item.value);
								this.loadData(cid);
							},
							error: err => {
								this.logger.error(
									'[ClientPotentialWidget] Patch after accept error',
									err,
								);
								this.isSaving.set(false);
							},
						});
				},
				error: err => {
					this.logger.error('[ClientPotentialWidget] Accept query error', err);
					this.isSaving.set(false);
				},
			});
	}

	deleteQuery(item: ClientPotentialQueryItem): void {
		const cid = this.clientId;
		if (cid == null) return;
		this.isSaving.set(true);
		this.apollo
			.mutate({
				mutation: DELETE_CLIENT_POTENTIAL_QUERY,
				variables: { id: item.id },
			})
			.subscribe({
				next: () => {
					this.isSaving.set(false);
					this.loadData(cid);
				},
				error: err => {
					this.logger.error('[ClientPotentialWidget] Delete query error', err);
					this.isSaving.set(false);
				},
			});
	}
}
