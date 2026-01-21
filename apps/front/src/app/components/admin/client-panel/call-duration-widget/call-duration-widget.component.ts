import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo, gql } from 'apollo-angular';
import { Card } from 'primeng/card';
import { LoggerService } from '../../../../core/services/logger.service';

interface CallsResponse {
	client: {
		calls: Array<{
			duration: number | null;
		}>;
	};
}

@Component({
	selector: 'ets-call-duration-widget',
	standalone: true,
	imports: [CommonModule, Card],
	templateUrl: './call-duration-widget.component.html',
	styleUrls: ['./call-duration-widget.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CallDurationWidgetComponent {
	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);

	// Входные параметры компонента
	readonly componentProps = input<{ id?: number; clientId?: number } | undefined>(undefined);

	totalMinutes = signal<number>(0);
	isLoading = signal<boolean>(true);

	private _isLoadingData = false;
	private _lastLoadedClientId: number | undefined;

	// Эффект для загрузки данных при изменении clientId
	private readonly dataChangeEffect = effect(() => {
		const props = this.componentProps();
		const clientId = props?.clientId ?? props?.id;

		const clientIdChanged = this._lastLoadedClientId !== clientId;

		if (clientIdChanged && !this._isLoadingData && clientId != null) {
			this.loadData();
		}
	});

	private loadData(): void {
		if (this._isLoadingData) {
			return;
		}

		const props = this.componentProps();
		const clientId = props?.clientId ?? props?.id;

		if (clientId == null) {
			return;
		}

		this._isLoadingData = true;
		this._lastLoadedClientId = clientId;

		// Вычисляем период: последние 30 дней
		const now = new Date();
		const periodStart = new Date(now);
		periodStart.setDate(periodStart.getDate() - 30);
		periodStart.setHours(0, 0, 0, 0);
		const periodEnd = new Date(now);
		periodEnd.setHours(23, 59, 59, 999);

		this.isLoading.set(true);

		this.apollo
			.query<CallsResponse>({
				query: GET_CALLS_DURATION,
				variables: {
					clientId,
					filter: {
						period: [periodStart.toISOString(), periodEnd.toISOString()],
					},
				},
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					const calls = result.data?.client?.calls ?? [];
					// Суммируем duration в секундах и переводим в минуты
					const totalSeconds = calls.reduce((acc, call) => {
						return acc + (call.duration ?? 0);
					}, 0);
					const totalMinutes = Math.round(totalSeconds / 60);
					this.totalMinutes.set(totalMinutes);
					this.isLoading.set(false);
					this._isLoadingData = false;
				},
				error: (error: unknown) => {
					this.logger.error('[CallDurationWidget] GraphQL Error:', error);
					this.totalMinutes.set(0);
					this.isLoading.set(false);
					this._isLoadingData = false;
				},
			});
	}
}

const GET_CALLS_DURATION = gql`
	query GetCallsDuration($clientId: Int!, $filter: CallFilterInputClientCtx) {
		client(id: $clientId) {
			id
			calls(filter: $filter) {
				id
				duration
			}
		}
	}
`;
