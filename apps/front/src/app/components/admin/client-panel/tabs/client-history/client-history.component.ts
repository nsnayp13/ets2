import {
	ChangeDetectionStrategy,
	Component,
	inject,
	Input,
	OnChanges,
	OnInit,
	SimpleChanges,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo, gql } from 'apollo-angular';
import { map } from 'rxjs';
import { CallOutput } from '@common/back-gql/graphql';
import { LoggerService } from '../../../../../core/services/logger.service';
import { TooltipModule } from 'primeng/tooltip';
import { RelativeTimePipe } from '../../../../../shared/pipes/relative-time.pipe';

const GET_CLIENT_CALLS = gql`
	query GetClientCalls($clientId: Int!) {
		client(id: $clientId) {
			id
			calls {
				id
				dateCreate
				duration
				linkRecord
				incoming
				phoneNumber
				ext
				transcribe
				user {
					id
					shortName
					fullName
					accountId
					photoFile {
						filepath
					}
				}
			}
		}
	}
`;

interface GetClientCallsResponse {
	client: {
		id: number;
		calls: CallOutput[];
	} | null;
}

@Component({
	selector: 'ets-client-history',
	standalone: true,
	imports: [CommonModule, TooltipModule, RelativeTimePipe],
	templateUrl: './client-history.component.html',
	styleUrl: './client-history.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientHistoryComponent implements OnInit, OnChanges {
	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);

	private _componentProps?: { id?: number };
	calls = signal<CallOutput[]>([]);
	isLoading = signal<boolean>(false);
	currentPlayingId = signal<string | null>(null);
	private currentAudio: HTMLAudioElement | null = null;

	@Input()
	set componentProps(value: { id?: number } | undefined) {
		this._componentProps = value;
		if (value?.id) {
			this.loadCalls(value.id);
		}
	}

	get componentProps(): { id?: number } | undefined {
		return this._componentProps;
	}

	ngOnInit(): void {
		if (this._componentProps?.id) {
			this.loadCalls(this._componentProps.id);
		}
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['componentProps'] && this._componentProps?.id) {
			this.loadCalls(this._componentProps.id);
		}
	}

	private loadCalls(clientId: number): void {
		this.isLoading.set(true);

		this.apollo
			.query<GetClientCallsResponse>({
				query: GET_CLIENT_CALLS,
				variables: { clientId },
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data.client?.calls || []))
			.subscribe({
				next: calls => {
					// Сортируем звонки по дате создания (новые сверху)
					const sortedCalls = [...calls].sort((a, b) => {
						const dateA = a.dateCreate ? new Date(a.dateCreate).getTime() : 0;
						const dateB = b.dateCreate ? new Date(b.dateCreate).getTime() : 0;
						return dateB - dateA;
					});
					this.calls.set(sortedCalls);
					this.isLoading.set(false);
				},
				error: error => {
					this.logger.error('[ClientHistory] Error loading calls:', error);
					this.calls.set([]);
					this.isLoading.set(false);
				},
			});
	}

	/**
	 * Форматирует длительность звонка в читаемый формат
	 */
	formatDuration(seconds: number | null | undefined): string {
		if (!seconds) {
			return '0:00';
		}
		const minutes = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${minutes}:${secs.toString().padStart(2, '0')}`;
	}

	/**
	 * Получает URL для прослушивания звонка
	 */
	getAudioUrl(linkRecord: string | null | undefined): string | null {
		if (!linkRecord) {
			return null;
		}
		// Формируем URL: api.etsgroup.ru + linkRecord
		const baseUrl = 'https://api.etsgroup.ru';
		const cleanPath = linkRecord.startsWith('/') ? linkRecord : `/${linkRecord}`;
		return `${baseUrl}${cleanPath}`;
	}

	/**
	 * Обработчик клика на кнопку воспроизведения
	 */
	onPlayClick(callId: string, linkRecord: string | null | undefined): void {
		if (!linkRecord) {
			this.logger.warn('[ClientHistory] No linkRecord for call:', callId);
			return;
		}

		// Если уже играет этот звонок, останавливаем
		if (this.currentPlayingId() === callId && this.currentAudio) {
			this.currentAudio.pause();
			this.currentAudio = null;
			this.currentPlayingId.set(null);
			return;
		}

		// Останавливаем предыдущий звонок, если играет другой
		if (this.currentAudio) {
			this.currentAudio.pause();
			this.currentAudio = null;
		}

		const audioUrl = this.getAudioUrl(linkRecord);
		if (!audioUrl) {
			return;
		}

		// Устанавливаем текущий играющий звонок
		this.currentPlayingId.set(callId);

		// Создаем аудио элемент и воспроизводим
		const audio = new Audio(audioUrl);
		this.currentAudio = audio;

		audio.play().catch(error => {
			this.logger.error('[ClientHistory] Error playing audio:', error);
			this.currentAudio = null;
			this.currentPlayingId.set(null);
		});

		// Останавливаем при завершении воспроизведения
		audio.addEventListener('ended', () => {
			this.currentAudio = null;
			this.currentPlayingId.set(null);
		});

		// Останавливаем при ошибке
		audio.addEventListener('error', () => {
			this.logger.error('[ClientHistory] Audio playback error');
			this.currentAudio = null;
			this.currentPlayingId.set(null);
		});
	}

	/**
	 * Проверяет, играет ли сейчас звонок
	 */
	isPlaying(callId: string): boolean {
		return this.currentPlayingId() === callId;
	}
}
