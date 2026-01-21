import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo, gql } from 'apollo-angular';
import { Button } from 'primeng/button';
import { AccordionModule } from 'primeng/accordion';
import { LoggerService } from '../../../../core/services/logger.service';

interface ClientAnalys {
	id: number;
	clientId: number;
	status: string;
	result?: {
		analysis?: string;
		goodPoints?: string[];
		badPoints?: string[];
		tasks?: string[];
		nextSteps?: Array<{ task: string; date: string }>;
		eventsCount?: number;
		callsCount?: number;
		realizationsCount?: number;
	} | null;
	scope?: number | null;
	createdAt: Date;
	updatedAt?: Date | null;
}

interface ClientAnalysesResponse {
	clientAnalyses: ClientAnalys[];
}

interface CreateClientAnalysResponse {
	createClientAnalys: ClientAnalys;
}

@Component({
	selector: 'ets-client-analys-widget',
	standalone: true,
	imports: [CommonModule, Button, AccordionModule],
	templateUrl: './client-analys-widget.component.html',
	styleUrls: ['./client-analys-widget.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientAnalysWidgetComponent {
	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);

	// Входные параметры компонента
	readonly componentProps = input<{ id?: number; clientId?: number } | undefined>(undefined);

	isLoading = signal<boolean>(false);
	isCreating = signal<boolean>(false);
	analyses = signal<ClientAnalys[]>([]);

	// Эффект для загрузки данных при изменении clientId
	private readonly loadEffect = effect(() => {
		const props = this.componentProps();
		const clientId = props?.clientId ?? props?.id;
		if (clientId) {
			this.loadAnalyses(clientId);
		}
	});

	/**
	 * Загружает список анализов для клиента
	 */
	private async loadAnalyses(clientId: number): Promise<void> {
		this.isLoading.set(true);
		try {
			const result = await this.apollo
				.query<ClientAnalysesResponse>({
					query: GET_CLIENT_ANALYSES,
					variables: {
						filter: {
							clientIds: [clientId],
						},
					},
					fetchPolicy: 'network-only',
				})
				.toPromise();

			if (result?.data?.clientAnalyses) {
				this.analyses.set(result.data.clientAnalyses);
			}
		} catch (error) {
			this.logger.error('[ClientAnalysWidget] Failed to load analyses:', error);
		} finally {
			this.isLoading.set(false);
		}
	}

	/**
	 * Создает новый анализ клиента
	 */
	async onCreateClick(): Promise<void> {
		const props = this.componentProps();
		const clientId = props?.clientId ?? props?.id;

		if (!clientId) {
			this.logger.warn('[ClientAnalysWidget] No clientId provided');
			return;
		}

		this.isCreating.set(true);
		try {
			const result = await this.apollo
				.mutate<CreateClientAnalysResponse>({
					mutation: CREATE_CLIENT_ANALYS,
					variables: {
						input: {
							clientId,
						},
					},
				})
				.toPromise();

			if (result?.data?.createClientAnalys) {
				// Перезагружаем список анализов
				await this.loadAnalyses(clientId);
			}
		} catch (error) {
			this.logger.error('[ClientAnalysWidget] Failed to create analysis:', error);
		} finally {
			this.isCreating.set(false);
		}
	}

	/**
	 * Получает статус анализа в читаемом виде
	 */
	getStatusLabel(status: string): string {
		const statusMap: Record<string, string> = {
			pending: 'Ожидание',
			processing: 'Обработка',
			completed: 'Завершено',
			failed: 'Ошибка',
		};
		return statusMap[status] || status;
	}

	/**
	 * Проверяет, завершен ли анализ
	 */
	isCompleted(analysis: ClientAnalys): boolean {
		return analysis.status === 'completed';
	}

	/**
	 * Получает краткий превью анализа для заголовка аккордеона
	 */
	getAnalysisPreview(analysis: string): string {
		if (!analysis) return '';
		const preview = analysis.substring(0, 100);
		return preview.length < analysis.length ? preview + '...' : preview;
	}

	/**
	 * Получает цвет для оценки в зависимости от значения
	 * @param score Оценка от 1 до 12
	 * @returns Цвет в формате hex
	 */
	getScoreColor(score: number): string {
		if (score >= 10) return '#10b981'; // Зеленый для высоких оценок
		if (score >= 7) return '#3b82f6'; // Синий для средних оценок
		if (score >= 4) return '#f59e0b'; // Оранжевый для низких оценок
		return '#ef4444'; // Красный для очень низких оценок
	}

	/**
	 * Доступ к Math для использования в шаблоне
	 */
	Math = Math;
}

const GET_CLIENT_ANALYSES = gql`
	query GetClientAnalyses($filter: ClientAnalysFilterInput) {
		clientAnalyses(filter: $filter) {
			id
			clientId
			status
			result
			scope
			createdAt
			updatedAt
		}
	}
`;

const CREATE_CLIENT_ANALYS = gql`
	mutation CreateClientAnalys($input: ClientAnalysCreateInput!) {
		createClientAnalys(input: $input) {
			id
			clientId
			status
			createdAt
		}
	}
`;
