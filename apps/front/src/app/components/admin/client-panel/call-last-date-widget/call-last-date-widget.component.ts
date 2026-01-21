import {
	ChangeDetectionStrategy,
	Component,
	effect,
	inject,
	input,
	signal,
	computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo, gql } from 'apollo-angular';
import { Card } from 'primeng/card';
import { LoggerService } from '../../../../core/services/logger.service';

interface ClientLastCallResponse {
	client: {
		callLastDate: string | null;
	};
}

@Component({
	selector: 'ets-call-last-date-widget',
	standalone: true,
	imports: [CommonModule, Card],
	templateUrl: './call-last-date-widget.component.html',
	styleUrls: ['./call-last-date-widget.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CallLastDateWidgetComponent {
	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);

	// Входные параметры компонента
	readonly componentProps = input<{ id?: number; clientId?: number } | undefined>(undefined);

	lastCallDate = signal<Date | null>(null);
	isLoading = signal<boolean>(true);

	// Вычисляемое значение для относительной даты
	relativeDate = computed(() => {
		const date = this.lastCallDate();
		if (!date) {
			return null;
		}
		return this.formatRelativeDate(date);
	});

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

		this.isLoading.set(true);

		this.apollo
			.query<ClientLastCallResponse>({
				query: GET_CLIENT_LAST_CALL,
				variables: { clientId },
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					const dateStr = result.data?.client?.callLastDate;
					if (dateStr) {
						this.lastCallDate.set(new Date(dateStr));
					} else {
						this.lastCallDate.set(null);
					}
					this.isLoading.set(false);
					this._isLoadingData = false;
				},
				error: (error: unknown) => {
					this.logger.error('[CallLastDateWidget] GraphQL Error:', error);
					this.lastCallDate.set(null);
					this.isLoading.set(false);
					this._isLoadingData = false;
				},
			});
	}

	/**
	 * Форматирует дату в относительный формат с точным количеством дней/месяцев/лет
	 */
	private formatRelativeDate(date: Date): string {
		const now = new Date();

		// Проверяем, сегодня ли это
		const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
		const callDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
		const daysDiff = Math.floor((today.getTime() - callDate.getTime()) / (1000 * 60 * 60 * 24));

		if (daysDiff === 0) {
			return 'Сегодня';
		} else if (daysDiff === 1) {
			return 'Вчера';
		} else if (daysDiff < 30) {
			// Меньше месяца - показываем количество дней
			return `${daysDiff} ${this.pluralize(daysDiff, 'день', 'дня', 'дней')} назад`;
		} else if (daysDiff < 365) {
			// Меньше года - показываем количество месяцев
			const monthsDiff = Math.floor(daysDiff / 30);
			return `${monthsDiff} ${this.pluralize(monthsDiff, 'месяц', 'месяца', 'месяцев')} назад`;
		} else {
			// Больше года - показываем количество лет
			const yearsDiff = Math.floor(daysDiff / 365);
			return `${yearsDiff} ${this.pluralize(yearsDiff, 'год', 'года', 'лет')} назад`;
		}
	}

	/**
	 * Возвращает правильную форму слова в зависимости от числа
	 */
	private pluralize(count: number, one: string, few: string, many: string): string {
		const mod10 = count % 10;
		const mod100 = count % 100;

		if (mod100 >= 11 && mod100 <= 19) {
			return many;
		}
		if (mod10 === 1) {
			return one;
		}
		if (mod10 >= 2 && mod10 <= 4) {
			return few;
		}
		return many;
	}
}

const GET_CLIENT_LAST_CALL = gql`
	query GetClientLastCall($clientId: Int!) {
		client(id: $clientId) {
			id
			callLastDate
		}
	}
`;
