import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	inject,
	Input,
	OnChanges,
	OnDestroy,
	OnInit,
	QueryList,
	SimpleChanges,
	signal,
	ViewChild,
	ViewChildren,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo, gql } from 'apollo-angular';
import { map, Subscription } from 'rxjs';
import { CallOutput } from '@common/back-gql/graphql';
import { LoggerService } from '../../../../../core/services/logger.service';
import { TooltipModule } from 'primeng/tooltip';
import { RelativeTimePipe } from '../../../../../shared/pipes/relative-time.pipe';
import { environment } from '../../../../../../environments/environment';
import {
	HtmlAudioPlayerComponent,
	CallInfo,
} from '../../../../../shared/components/html-audio-player/html-audio-player.component';

const GET_CLIENT_HISTORY = gql`
	query GetClientHistory($clientId: Int!) {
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
			realizations {
				id
				period
				debit
				isPaid
				docName
				datePayment
				departmentId
				authorId
				contractorId
				author {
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

interface RealizationOutput {
	id: number;
	period: string;
	debit: number;
	isPaid: boolean;
	docName?: string | null;
	datePayment?: string | null;
	departmentId: number;
	authorId?: number | null;
	contractorId: number;
	author?: {
		id: number;
		shortName?: string | null;
		fullName?: string | null;
		accountId?: number | null;
		photoFile?: {
			filepath?: string | null;
		} | null;
	} | null;
}

interface GetClientHistoryResponse {
	client: {
		id: number;
		calls: CallOutput[];
		realizations: RealizationOutput[];
	} | null;
}

type HistoryItem = {
	type: 'call' | 'realization';
	date: Date;
	call?: CallOutput;
	realization?: RealizationOutput;
};

@Component({
	selector: 'ets-client-history',
	standalone: true,
	imports: [CommonModule, TooltipModule, RelativeTimePipe, HtmlAudioPlayerComponent],
	templateUrl: './client-history.component.html',
	styleUrl: './client-history.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientHistoryComponent implements OnInit, OnChanges, AfterViewInit, OnDestroy {
	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);

	private _componentProps?: { id?: number };
	historyItems = signal<HistoryItem[]>([]);
	isLoading = signal<boolean>(false);
	currentPlayingId = signal<string | null>(null);
	currentAudioUrl = signal<string | null>(null);
	currentCallInfo = signal<CallInfo | null>(null);
	/** Флаг автоплея при выборе звонка (как на странице звонков), чтобы не кликать дважды */
	autoplayWhenReady = signal(false);
	playerStyle = signal<{ left?: string; width?: string; maxWidth?: string }>({
		left: '0px',
		width: '100%',
		maxWidth: '800px',
	});
	private audioPlayersChangesSubscription?: Subscription;
	private playerSubscriptions: Subscription[] = [];
	private resizeObserver?: ResizeObserver;
	private parentResizeObserver?: ResizeObserver;
	private updatePlayerPositionBound = this.updatePlayerPosition.bind(this);
	private updatePositionAttempts = 0;
	private readonly MAX_UPDATE_ATTEMPTS = 10;

	@ViewChild('container', { static: true }) containerRef!: ElementRef<HTMLDivElement>;
	@ViewChild(HtmlAudioPlayerComponent) fixedPlayer!: HtmlAudioPlayerComponent;
	@ViewChildren(HtmlAudioPlayerComponent) audioPlayers!: QueryList<HtmlAudioPlayerComponent>;

	@Input()
	set componentProps(value: { id?: number } | undefined) {
		this._componentProps = value;
		if (value?.id) {
			this.loadHistory(value.id);
		}
	}

	get componentProps(): { id?: number } | undefined {
		return this._componentProps;
	}

	ngOnInit(): void {
		if (this._componentProps?.id) {
			this.loadHistory(this._componentProps.id);
		}
	}

	ngAfterViewInit(): void {
		// Подписываемся на изменения списка плееров
		this.audioPlayersChangesSubscription = this.audioPlayers.changes.subscribe(() => {
			this.setupAudioPlayerListeners();
		});
		this.setupAudioPlayerListeners();

		// Вычисляем позицию и ширину контейнера для плеера с задержкой
		// чтобы убедиться, что DOM полностью отрендерился
		setTimeout(() => {
			this.updatePlayerPosition();

			// Подписываемся на изменения размера контейнера
			if (this.containerRef?.nativeElement) {
				this.resizeObserver = new ResizeObserver(() => {
					this.updatePlayerPosition();
				});
				this.resizeObserver.observe(this.containerRef.nativeElement);

				// Также отслеживаем изменения позиции при скролле
				window.addEventListener('scroll', this.updatePlayerPositionBound, true);
				window.addEventListener('resize', this.updatePlayerPositionBound);

				// Отслеживаем изменения размера splitter через наблюдение за родительскими элементами
				this.observeParentResize();
			}
		}, 0);

		// Подписываемся на события фиксированного плеера
		// Используем setTimeout чтобы убедиться, что ViewChild инициализирован
		setTimeout(() => {
			if (this.fixedPlayer) {
				const subscription = this.fixedPlayer.playStarted.subscribe(() => {
					// При начале воспроизведения в фиксированном плеере
					// останавливаем все остальные плееры
					this.onPlayerPlayStarted(this.fixedPlayer);
				});
				this.playerSubscriptions.push(subscription);
			}
		}, 0);
	}

	private updatePlayerPosition(): void {
		if (!this.containerRef?.nativeElement) {
			// Если контейнер еще не готов, пробуем через requestAnimationFrame
			// но не более MAX_UPDATE_ATTEMPTS раз
			if (this.updatePositionAttempts < this.MAX_UPDATE_ATTEMPTS) {
				this.updatePositionAttempts++;
				requestAnimationFrame(() => {
					this.updatePlayerPosition();
				});
			}
			return;
		}

		const container = this.containerRef.nativeElement;
		const rect = container.getBoundingClientRect();

		// Проверяем, что контейнер имеет размеры
		if (rect.width === 0 || rect.height === 0) {
			// Если размеры еще не готовы, пробуем через requestAnimationFrame
			// но не более MAX_UPDATE_ATTEMPTS раз
			if (this.updatePositionAttempts < this.MAX_UPDATE_ATTEMPTS) {
				this.updatePositionAttempts++;
				requestAnimationFrame(() => {
					this.updatePlayerPosition();
				});
			}
			return;
		}

		// Сбрасываем счетчик при успешном обновлении
		this.updatePositionAttempts = 0;

		// Вычисляем позицию и ширину контейнера
		this.playerStyle.set({
			left: `${rect.left}px`,
			width: `${rect.width}px`,
			maxWidth: `${rect.width}px`,
		});
	}

	/**
	 * Отслеживает изменения размера родительских элементов (splitter)
	 */
	private observeParentResize(): void {
		if (!this.containerRef?.nativeElement) {
			return;
		}

		// Находим все родительские элементы до splitter
		let parent: HTMLElement | null = this.containerRef.nativeElement.parentElement;
		const parentsToObserve: HTMLElement[] = [];

		// Собираем родительские элементы до splitter (обычно это p-splitter-panel)
		while (parent && parent !== document.body) {
			parentsToObserve.push(parent);
			// Останавливаемся, если нашли splitter
			if (
				parent.classList.contains('p-splitter-panel') ||
				parent.querySelector('.p-splitter')
			) {
				break;
			}
			parent = parent.parentElement;
		}

		// Создаем ResizeObserver для всех родительских элементов
		this.parentResizeObserver = new ResizeObserver(() => {
			// Используем requestAnimationFrame для плавного обновления
			requestAnimationFrame(() => {
				this.updatePlayerPosition();
			});
		});

		// Наблюдаем за всеми родительскими элементами
		parentsToObserve.forEach(p => {
			this.parentResizeObserver?.observe(p);
		});
	}

	private setupAudioPlayerListeners(): void {
		// Отписываемся от предыдущих подписок
		this.playerSubscriptions.forEach(sub => sub.unsubscribe());
		this.playerSubscriptions = [];

		// Проверяем, что плееры доступны
		if (!this.audioPlayers || this.audioPlayers.length === 0) {
			return;
		}

		// Подписываемся на события всех плееров
		this.audioPlayers.forEach(player => {
			const subscription = player.playStarted.subscribe(playingPlayer => {
				this.onPlayerPlayStarted(playingPlayer);
			});
			this.playerSubscriptions.push(subscription);
		});
	}

	ngOnDestroy(): void {
		// Отписываемся от всех подписок
		this.audioPlayersChangesSubscription?.unsubscribe();
		this.playerSubscriptions.forEach(sub => sub.unsubscribe());
		this.playerSubscriptions = [];

		// Отписываемся от ResizeObserver
		this.resizeObserver?.disconnect();
		this.parentResizeObserver?.disconnect();

		// Отписываемся от событий window
		window.removeEventListener('scroll', this.updatePlayerPositionBound, true);
		window.removeEventListener('resize', this.updatePlayerPositionBound);
	}

	/**
	 * Обработчик начала воспроизведения в любом плеере
	 */
	private onPlayerPlayStarted(playingPlayer: HtmlAudioPlayerComponent): void {
		// Останавливаем все остальные плееры
		if (!this.audioPlayers || this.audioPlayers.length === 0) {
			return;
		}

		const playingAudioElement = playingPlayer.getAudioElement();

		// Останавливаем все audio элементы напрямую для надежности
		this.audioPlayers.forEach((player, index) => {
			if (player !== playingPlayer) {
				// Останавливаем все плееры кроме текущего
				try {
					// Сначала останавливаем через метод компонента
					player.stop();

					// Затем останавливаем напрямую через native element для гарантии
					const audioElement = player.getAudioElement();
					if (audioElement && audioElement !== playingAudioElement) {
						if (!audioElement.paused) {
							audioElement.pause();
						}
						audioElement.currentTime = 0;
					}
				} catch (error) {
					this.logger.warn(`[ClientHistory] Error stopping player ${index}:`, error);
				}
			}
		});

		// Дополнительно: останавливаем все audio элементы на странице, кроме текущего
		// Это гарантирует остановку даже если подписки не сработали
		if (playingAudioElement) {
			const allAudioElements = document.querySelectorAll('audio');
			allAudioElements.forEach(audio => {
				if (audio !== playingAudioElement && !audio.paused) {
					audio.pause();
					audio.currentTime = 0;
				}
			});
		}
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['componentProps'] && this._componentProps?.id) {
			this.loadHistory(this._componentProps.id);
		}
	}

	private loadHistory(clientId: number): void {
		this.isLoading.set(true);

		this.apollo
			.query<GetClientHistoryResponse>({
				query: GET_CLIENT_HISTORY,
				variables: { clientId },
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(result => {
					const client = result.data.client;
					if (!client) {
						return [];
					}

					const items: HistoryItem[] = [];

					// Добавляем звонки
					if (client.calls) {
						for (const call of client.calls) {
							// Используем dateCreate если есть, иначе используем текущую дату для сортировки
							const callDate = call.dateCreate
								? new Date(call.dateCreate)
								: new Date();
							items.push({
								type: 'call',
								date: callDate,
								call,
							});
						}
					}

					// Добавляем реализации
					if (client.realizations) {
						for (const realization of client.realizations) {
							if (realization.period) {
								items.push({
									type: 'realization',
									date: new Date(realization.period),
									realization,
								});
							}
						}
					}

					// Сортируем по дате (новые сверху)
					items.sort((a, b) => b.date.getTime() - a.date.getTime());

					return items;
				}),
			)
			.subscribe({
				next: items => {
					this.historyItems.set(items);
					this.isLoading.set(false);
					// Переустанавливаем подписки после загрузки данных
					// Используем requestAnimationFrame чтобы убедиться, что view обновлен
					requestAnimationFrame(() => {
						requestAnimationFrame(() => {
							this.setupAudioPlayerListeners();
						});
					});
				},
				error: error => {
					this.logger.error('[ClientHistory] Error loading history:', error);
					this.historyItems.set([]);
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
		// Формируем URL: apiUrlImages + linkRecord
		const baseUrl = environment.apiUrlImages?.replace(/\/$/, '') ?? '';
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

		const audioUrl = this.getAudioUrl(linkRecord);
		if (!audioUrl) {
			return;
		}

		// Находим информацию о звонке для передачи в плеер
		// Приводим ID к строке для сравнения
		const callItem = this.historyItems().find(
			item => item.type === 'call' && String(item.call?.id) === String(callId),
		);
		const call = callItem?.call;

		// Если уже выбран этот звонок
		if (String(this.currentPlayingId()) === String(callId)) {
			// Если играет, останавливаем
			if (this.fixedPlayer?.isPlaying()) {
				this.fixedPlayer.stop();
				this.currentPlayingId.set(null);
				this.currentAudioUrl.set(null);
				this.currentCallInfo.set(null);
			} else {
				// Если на паузе, возобновляем воспроизведение
				this.fixedPlayer?.togglePlay();
			}
			return;
		}

		// Останавливаем предыдущий звонок, если играет другой
		if (this.fixedPlayer?.isPlaying()) {
			this.fixedPlayer.stop();
		}

		// Устанавливаем текущий играющий звонок (приводим к строке)
		this.currentPlayingId.set(String(callId));

		// Формируем информацию о звонке для плеера
		const callInfo: CallInfo = {
			phoneNumber: call?.phoneNumber || undefined,
			userName: call?.user?.fullName || call?.user?.shortName || undefined,
			userPhoto: call?.user?.photoFile?.filepath
				? `https://api.etsgroup.ru/${call.user.photoFile.filepath}`
				: undefined,
			date: call?.dateCreate || undefined,
			duration: call?.duration ?? undefined,
			transcribe: call?.transcribe || undefined,
		};

		this.currentCallInfo.set(callInfo);
		// Единый паттерн «один клик»: intent до URL, URL в след. тике (как на странице звонков)
		this.fixedPlayer?.schedulePlayWhenReady();
		this.autoplayWhenReady.set(true);
		this.updatePlayerPosition();
		setTimeout(() => {
			this.currentAudioUrl.set(audioUrl);
			setTimeout(() => {
				this.autoplayWhenReady.set(false);
				this.updatePlayerPosition();
			}, 0);
		}, 0);
	}

	/**
	 * Проверяет, играет ли сейчас звонок или он выбран для воспроизведения
	 */
	isPlaying(callId: string): boolean {
		// Если это текущий выбранный звонок, проверяем реальное состояние воспроизведения
		// Приводим ID к строке для сравнения
		const isCurrentCall = String(this.currentPlayingId()) === String(callId);
		if (!isCurrentCall) {
			return false;
		}
		// Если это текущий звонок, проверяем реальное состояние воспроизведения в фиксированном плеере
		return this.fixedPlayer?.isPlaying() ?? false;
	}

	/**
	 * Получает значение left для плеера
	 */
	getPlayerLeft(): number {
		const style = this.playerStyle();
		if (style.left) {
			return parseFloat(style.left.replace('px', ''));
		}
		return 0;
	}

	/**
	 * Получает значение width для плеера
	 */
	getPlayerWidth(): number {
		const style = this.playerStyle();
		if (style.width) {
			return parseFloat(style.width.replace('px', ''));
		}
		// Fallback: используем ширину контейнера если доступна
		if (this.containerRef?.nativeElement) {
			return this.containerRef.nativeElement.getBoundingClientRect().width || 800;
		}
		return 800; // Fallback значение
	}

	/**
	 * Получает значение maxWidth для плеера
	 */
	getPlayerMaxWidth(): number {
		const style = this.playerStyle();
		if (style.maxWidth) {
			return parseFloat(style.maxWidth.replace('px', ''));
		}
		// Fallback: используем ширину контейнера если доступна
		if (this.containerRef?.nativeElement) {
			return this.containerRef.nativeElement.getBoundingClientRect().width || 800;
		}
		return 800; // Fallback значение
	}

	/**
	 * Получает название текущего звонка для отображения в плеере
	 */
	getCurrentCallTitle(): string {
		const callId = this.currentPlayingId();
		if (!callId) {
			return '';
		}

		// Приводим ID к строке для сравнения
		const callItem = this.historyItems().find(
			item => item.type === 'call' && String(item.call?.id) === String(callId),
		);
		const call = callItem?.call;

		if (!call) {
			return '';
		}

		// Приоритет: телефон, затем имя пользователя
		if (call.phoneNumber) {
			return call.phoneNumber;
		}
		if (call.user?.fullName) {
			return call.user.fullName;
		}
		if (call.user?.shortName) {
			return call.user.shortName;
		}

		return 'Звонок';
	}

	/**
	 * Скроллит к карточке звонка по его ID
	 */
	scrollToCall(event: Event, callId: string | null): void {
		event.preventDefault();

		if (!callId) {
			return;
		}

		const elementId = `call-${callId}`;
		const element = document.getElementById(elementId);

		if (element) {
			// Плавный скролл к элементу
			element.scrollIntoView({
				behavior: 'smooth',
				block: 'center',
			});

			// Подсвечиваем элемент на короткое время
			const originalBg = element.style.backgroundColor;
			element.style.backgroundColor = 'rgba(59, 130, 246, 0.1)';
			element.style.transition = 'background-color 0.3s ease';

			setTimeout(() => {
				element.style.backgroundColor = originalBg;
				setTimeout(() => {
					element.style.transition = '';
				}, 300);
			}, 1000);
		}
	}

	/**
	 * Проверяет, есть ли предыдущий звонок с записью
	 */
	hasPreviousCall(): boolean {
		const callId = this.currentPlayingId();
		if (!callId) {
			return false;
		}

		// Фильтруем только звонки с записями
		const callItems = this.historyItems().filter(
			item => item.type === 'call' && item.call && item.call.linkRecord,
		);
		// Приводим ID к строке для сравнения
		const currentIndex = callItems.findIndex(item => String(item.call?.id) === String(callId));
		return currentIndex > 0;
	}

	/**
	 * Проверяет, есть ли следующий звонок с записью
	 */
	hasNextCall(): boolean {
		const callId = this.currentPlayingId();
		if (!callId) {
			return false;
		}

		// Фильтруем только звонки с записями
		const callItems = this.historyItems().filter(
			item => item.type === 'call' && item.call && item.call.linkRecord,
		);
		// Приводим ID к строке для сравнения
		const currentIndex = callItems.findIndex(item => String(item.call?.id) === String(callId));
		return currentIndex >= 0 && currentIndex < callItems.length - 1;
	}

	/**
	 * Переход к предыдущему звонку с записью
	 */
	navigateToPreviousCall = (): void => {
		const callId = this.currentPlayingId();
		if (!callId) {
			this.logger.warn('[ClientHistory] No current call ID for navigation');
			return;
		}

		// Фильтруем только звонки с записями
		const callItems = this.historyItems().filter(
			item => item.type === 'call' && item.call && item.call.linkRecord,
		);
		// Приводим ID к строке для сравнения
		const currentIndex = callItems.findIndex(item => String(item.call?.id) === String(callId));

		if (currentIndex > 0) {
			const previousCall = callItems[currentIndex - 1].call;
			if (previousCall?.linkRecord) {
				// Приводим ID к строке при передаче
				this.onPlayClick(String(previousCall.id), previousCall.linkRecord);
			} else {
				this.logger.warn('[ClientHistory] Previous call has no linkRecord');
			}
		} else {
			this.logger.warn('[ClientHistory] No previous call available');
		}
	};

	/**
	 * Переход к следующему звонку с записью
	 */
	navigateToNextCall = (): void => {
		const callId = this.currentPlayingId();
		if (!callId) {
			this.logger.warn('[ClientHistory] No current call ID for navigation');
			return;
		}

		// Фильтруем только звонки с записями
		const callItems = this.historyItems().filter(
			item => item.type === 'call' && item.call && item.call.linkRecord,
		);
		// Приводим ID к строке для сравнения
		const currentIndex = callItems.findIndex(item => String(item.call?.id) === String(callId));

		if (currentIndex >= 0 && currentIndex < callItems.length - 1) {
			const nextCall = callItems[currentIndex + 1].call;
			if (nextCall?.linkRecord) {
				// Приводим ID к строке при передаче
				this.onPlayClick(String(nextCall.id), nextCall.linkRecord);
			} else {
				this.logger.warn('[ClientHistory] Next call has no linkRecord');
			}
		} else {
			this.logger.warn('[ClientHistory] No next call available');
		}
	};

	/**
	 * Обработчик остановки воспроизведения в плеере
	 */
	onPlayerStopped(): void {
		// Сбрасываем только текущий играющий звонок, чтобы кнопка изменилась
		// Плеер не скрываем, оставляем currentAudioUrl и currentCallInfo
		this.currentPlayingId.set(null);
		// Также очищаем данные плеера, чтобы кнопка в списке обновилась
		this.currentAudioUrl.set(null);
		this.currentCallInfo.set(null);
	}

	/**
	 * Форматирует сумму реализации
	 */
	formatAmount(amount: number): string {
		return new Intl.NumberFormat('ru-RU', {
			style: 'currency',
			currency: 'RUB',
			minimumFractionDigits: 2,
			maximumFractionDigits: 2,
		}).format(amount);
	}
}
