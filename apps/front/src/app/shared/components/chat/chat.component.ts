import {
	AfterViewChecked,
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	effect,
	ElementRef,
	inject,
	input,
	OnDestroy,
	OnInit,
	signal,
	ViewChild,
	ChangeDetectorRef,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TextareaModule } from 'primeng/textarea';
import { AvatarModule } from 'primeng/avatar';
import { ScrollPanelModule } from 'primeng/scrollpanel';
import { MessageService } from 'primeng/api';
import { OfferRequestFacade } from '../../facades/offer-request.facade';
import { AudioRecorderComponent } from '../audio-recorder/audio-recorder.component';
import { RelativeTimePipe } from '../../pipes/relative-time.pipe';
import { ScrollPanel } from 'primeng/scrollpanel';
import { Apollo } from 'apollo-angular';
import { OFFER_REQUEST_EVENT } from '../../../pages/admin/procenki/graphql/offer-request.subscriptions';
import { Subject, takeUntil, Subscription } from 'rxjs';
import { PLATFORM_ID } from '@angular/core';
import { LoggerService } from '../../../core/services/logger.service';
import { OfferRequestMessageOutput } from '../../facades/offer-request.facade';
import { FetchResult } from '@apollo/client/core';

/**
 * Сообщение чата для отображения
 */
export interface ChatMessage {
	id: number | string; // Может быть числом для обычных сообщений или строкой для статусных
	text: string;
	isOwn: boolean;
	avatar?: string;
	avatarLabel?: string;
	image?: string;
	audioUrl?: string;
	timestamp: Date;
	isPending?: boolean; // Оптимистичное сообщение (еще не подтверждено сервером)
	_correlationTimestamp?: number; // Для matching optimistic с реальным сообщением
	isStatus?: boolean; // Статусное сообщение (typing/processing и т.д.)
	statusType?: 'typing' | 'analyzing' | 'processing' | 'searching' | 'thinking'; // Тип статуса
}

/**
 * Компонент чата для проценок
 *
 * @description
 * Отвечает за:
 * - Отображение истории сообщений
 * - Отправку текстовых сообщений
 * - Отправку аудио сообщений (через AudioRecorder)
 * - Отправку изображений
 * - Взаимодействие с OfferRequestFacade для отправки
 */
@Component({
	selector: 'ets-chat',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		ButtonModule,
		TextareaModule,
		AvatarModule,
		ScrollPanelModule,
		AudioRecorderComponent,
		RelativeTimePipe,
	],
	templateUrl: './chat.component.html',
	styleUrl: './chat.component.css',
	changeDetection: ChangeDetectionStrategy.Default,
})
export class ChatComponent implements OnInit, OnDestroy, AfterViewChecked, AfterViewInit {
	private apollo = inject(Apollo);
	private platformId = inject(PLATFORM_ID);
	private destroy$ = new Subject<void>();
	private messageService = inject(MessageService);
	private offerRequestFacade = inject(OfferRequestFacade);
	private cdr = inject(ChangeDetectorRef);
	private logger = inject(LoggerService);

	/**
	 * Флаг необходимости прокрутки
	 */
	private shouldScroll = false;

	/**
	 * Предыдущее количество сообщений для отслеживания изменений
	 */
	private previousMessagesCount = 0;

	/**
	 * ID последнего сообщения для отслеживания изменений
	 */
	private lastMessageId: number | string | null = null;

	constructor() {
		// Автоскролл вниз при изменении сообщений
		effect(() => {
			const msgs = this.messages();
			if (isPlatformBrowser(this.platformId) && msgs.length > 0) {
				// Получаем ID последнего сообщения
				const currentLastId = msgs[msgs.length - 1]?.id;

				// Проверяем, изменилось ли количество сообщений или последнее сообщение
				const countChanged = msgs.length !== this.previousMessagesCount;
				const lastMessageChanged = currentLastId !== this.lastMessageId;

				if (countChanged || lastMessageChanged) {
					this.previousMessagesCount = msgs.length;
					this.lastMessageId = currentLastId;
					// Устанавливаем флаг для прокрутки после обновления DOM
					this.shouldScroll = true;
					// Принудительно запускаем change detection для гарантии обновления
					this.cdr.markForCheck();
				}
			}
		});
	}

	// ============================================
	// INPUTS
	// ============================================

	/**
	 * ID проценки (обязательно)
	 */
	offerRequestId = input.required<number>();

	// ============================================
	// OUTPUTS
	// ============================================

	// ============================================
	// SIGNALS - Internal State
	// ============================================

	/**
	 * Текст сообщения
	 */
	messageText = signal<string>('');

	/**
	 * Прикрепленные файлы
	 */
	attachedFiles = signal<File[]>([]);

	/**
	 * Флаг записи аудио
	 */
	isRecordingAudio = signal<boolean>(false);

	/**
	 * Сообщения чата (внутреннее состояние)
	 */
	messages = signal<ChatMessage[]>([]);

	/**
	 * ID текущей подписки для отслеживания
	 */
	private currentSubscriptionOfferRequestId: number | null = null;
	private currentSubscription: Subscription | null = null;

	// ============================================
	// VIEW CHILD
	// ============================================

	@ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
	@ViewChild('messagesContainer') messagesContainer!: ScrollPanel;

	// ============================================
	// LIFECYCLE
	// ============================================

	async ngOnInit(): Promise<void> {
		const offerRequestId = this.offerRequestId();
		if (!offerRequestId) {
			return;
		}

		this.logger.info('[Chat] ngOnInit, offerRequestId:', offerRequestId);

		// Загружаем начальные сообщения из facade
		await this.loadInitialMessages(offerRequestId);

		// Подписываемся на новые сообщения
		this.subscribeToMessages();

		// Инициализируем отслеживание
		const initialMessages = this.messages();
		if (initialMessages.length > 0) {
			this.previousMessagesCount = initialMessages.length;
			this.lastMessageId = initialMessages[initialMessages.length - 1]?.id || null;
		}
	}

	ngAfterViewInit(): void {
		// Прокручиваем вниз при первой загрузке, если есть сообщения
		if (isPlatformBrowser(this.platformId) && this.messages().length > 0) {
			// Используем несколько попыток для гарантии, что DOM готов
			setTimeout(() => {
				this.scrollToBottom();
				// Дополнительная попытка через requestAnimationFrame
				requestAnimationFrame(() => {
					this.scrollToBottom();
				});
			}, 100);
		}
	}

	ngAfterViewChecked(): void {
		// Прокручиваем после того, как Angular обновил DOM
		if (this.shouldScroll && isPlatformBrowser(this.platformId)) {
			this.shouldScroll = false;
			// Используем комбинацию requestAnimationFrame и setTimeout для гарантии обновления DOM
			requestAnimationFrame(() => {
				requestAnimationFrame(() => {
					this.scrollToBottom();
					// Дополнительная прокрутка через небольшую задержку на случай, если DOM еще не полностью обновился
					setTimeout(() => {
						this.scrollToBottom();
					}, 50);
				});
			});
		}
	}

	/**
	 * Прокрутить чат вниз
	 */
	private scrollToBottom(): void {
		if (!this.messagesContainer) {
			return;
		}

		// Используем API ScrollPanel для прокрутки
		const scrollContainer = this.messagesContainer.contentViewChild?.nativeElement;
		if (scrollContainer) {
			scrollContainer.scrollTop = scrollContainer.scrollHeight;
		}
	}

	ngOnDestroy(): void {
		// Отписываемся от подписки
		if (this.currentSubscription) {
			this.currentSubscription.unsubscribe();
			this.currentSubscription = null;
		}
		this.currentSubscriptionOfferRequestId = null;

		this.destroy$.next();
		this.destroy$.complete();
	}

	// ============================================
	// PRIVATE METHODS
	// ============================================

	/**
	 * Загрузить начальные сообщения из facade
	 */
	private async loadInitialMessages(offerRequestId: number): Promise<void> {
		try {
			// Загружаем проценку через facade (если еще не загружена)
			const currentOfferRequest = this.offerRequestFacade.currentOfferRequest();
			if (!currentOfferRequest || currentOfferRequest.id !== offerRequestId) {
				await this.offerRequestFacade.loadOfferRequest(offerRequestId);
			}

			// Получаем сообщения из facade
			const facadeMessages = this.offerRequestFacade.messages();
			this.logger.info(
				`[Chat] Loaded ${facadeMessages.length} messages from facade for offer request ${offerRequestId}`,
			);
			if (facadeMessages.length > 0) {
				this.logger.info(
					`[Chat] Messages: ${JSON.stringify(facadeMessages.map(m => ({ id: m.id, role: m.role, content: m.content.substring(0, 50) })))}`,
				);
			}
			this.syncMessagesWithFacade(facadeMessages);
		} catch (error) {
			this.logger.error('[Chat] Error loading initial messages:', error);
		}
	}

	/**
	 * Синхронизировать сообщения из facade
	 */
	private syncMessagesWithFacade(facadeMessages: OfferRequestMessageOutput[]): void {
		const chatMessages: ChatMessage[] = facadeMessages.map(msg => ({
			id: msg.id,
			text: msg.content,
			isOwn: msg.role === 'user',
			avatarLabel: msg.role === 'user' ? 'Я' : 'AI',
			image: msg.attachmentType === 'image' ? msg.attachmentUrl : undefined,
			audioUrl: msg.attachmentType === 'audio' ? msg.attachmentUrl : undefined,
			timestamp: new Date(msg.dateCreate),
			isPending: false,
		}));

		// Получаем текущие optimistic сообщения
		const currentMessages = this.messages();
		const optimisticMessages = currentMessages.filter(msg => msg.isPending);

		// Объединяем реальные + optimistic (исключая те что уже есть в реальных)
		const realMessageIds = new Set(chatMessages.map(m => m.id));
		const remainingOptimistic = optimisticMessages.filter(msg => !realMessageIds.has(msg.id));

		this.messages.set([...chatMessages, ...remainingOptimistic]);
	}

	/**
	 * Подписка на новые сообщения через GraphQL subscription
	 */
	private subscribeToMessages(): void {
		const offerRequestId = this.offerRequestId();

		if (!offerRequestId) {
			return;
		}

		// Если уже подписаны на этот offerRequestId, ничего не делаем
		if (this.currentSubscriptionOfferRequestId === offerRequestId) {
			this.logger.info(
				`[Chat] subscribeToMessages: already subscribed to offerRequestId ${offerRequestId}, skipping`,
			);
			return;
		}

		this.logger.info(
			`[Chat] subscribeToMessages: subscribing to offerRequestId ${offerRequestId}`,
		);

		// Отписываемся от предыдущей подписки
		if (this.currentSubscription) {
			this.logger.info(
				`[Chat] subscribeToMessages: unsubscribing from previous subscription (offerRequestId: ${this.currentSubscriptionOfferRequestId})`,
			);
			this.currentSubscription.unsubscribe();
			this.currentSubscription = null;
		}

		// Запоминаем новый offerRequestId
		this.currentSubscriptionOfferRequestId = offerRequestId;

		this.currentSubscription = this.apollo
			.subscribe({
				query: OFFER_REQUEST_EVENT,
				variables: { offerRequestId },
			})
			.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: (result: FetchResult<unknown>) => {
					this.logger.info('[Chat] Subscription received event:', result);
					const typedResult = result as FetchResult<{
						offerRequestEvent: {
							type: 'message' | 'item' | 'status';
							offerRequestId: number;
							message?: OfferRequestMessageOutput;
							item?: unknown;
							status?: {
								offerRequestId: number;
								status:
									| 'typing'
									| 'analyzing'
									| 'processing'
									| 'searching'
									| 'thinking';
								message?: string;
								action: 'show' | 'hide';
							};
						};
					}>;
					const event = typedResult.data?.offerRequestEvent;
					if (!event) {
						return;
					}

					// Обработка статусных сообщений
					if (event.type === 'status' && event.status) {
						const status = event.status;
						this.logger.info('[Chat] Received status event:', {
							type: status.status,
							action: status.action,
							message: status.message,
						});

						this.messages.update(messages => {
							const beforeCount = messages.length;
							// Удаляем все существующие статусные сообщения
							const filteredMessages = messages.filter(msg => !msg.isStatus);
							const afterFilterCount = filteredMessages.length;

							this.logger.info('[Chat] Status update:', {
								beforeCount,
								afterFilterCount,
								action: status.action,
							});

							// Если action === 'show', добавляем новое статусное сообщение
							if (status.action === 'show') {
								const statusMessage: ChatMessage = {
									id: `status-${status.status}-${Date.now()}`, // Уникальный ID для статуса
									text: status.message || this.getStatusText(status.status),
									isOwn: false,
									avatarLabel: 'AI',
									timestamp: new Date(),
									isStatus: true,
									statusType: status.status,
								};
								const newMessages = [...filteredMessages, statusMessage];
								this.logger.info('[Chat] Adding status message:', {
									statusMessage,
									totalMessages: newMessages.length,
									statusMessages: newMessages.filter(m => m.isStatus).length,
								});
								// Принудительно запускаем change detection
								setTimeout(() => this.cdr.detectChanges(), 0);
								return newMessages;
							}

							// Если action === 'hide', просто возвращаем отфильтрованные сообщения
							this.logger.info(
								'[Chat] Hiding status messages, remaining:',
								filteredMessages.length,
							);
							setTimeout(() => this.cdr.detectChanges(), 0);
							return filteredMessages;
						});
						return;
					}

					// Обработка обычных сообщений
					if (event.type === 'message' && event.message) {
						const newMessage = event.message;

						// Преобразуем в ChatMessage
						const chatMessage: ChatMessage = {
							id: newMessage.id,
							text: newMessage.content,
							isOwn: newMessage.role === 'user',
							avatarLabel: newMessage.role === 'user' ? 'Я' : 'AI',
							image:
								newMessage.attachmentType === 'image'
									? newMessage.attachmentUrl
									: undefined,
							audioUrl:
								newMessage.attachmentType === 'audio'
									? newMessage.attachmentUrl
									: undefined,
							timestamp: new Date(newMessage.dateCreate),
							isPending: false,
						};

						// Добавляем в локальный список, заменяя optimistic если есть
						this.messages.update(messages => {
							// Удаляем все статусные сообщения при получении финального ответа от AI
							let filteredMessages = messages;
							if (!chatMessage.isOwn) {
								filteredMessages = messages.filter(msg => !msg.isStatus);
							}

							// Проверяем, нет ли уже сообщения с таким ID (защита от дубликатов)
							const existingIndex = filteredMessages.findIndex(
								msg => msg.id === chatMessage.id,
							);
							if (existingIndex !== -1) {
								// Обновляем существующее сообщение
								const newMessages = [...filteredMessages];
								newMessages[existingIndex] = chatMessage;
								return newMessages;
							}

							// Если это сообщение пользователя, ищем optimistic для замены
							if (chatMessage.isOwn) {
								// Ищем optimistic сообщение пользователя
								// Приоритет: сначала по типу вложения (image/audio), потом самое последнее pending
								let optimisticIndex = -1;

								// Если у реального сообщения есть вложение (image или audio), ищем optimistic с таким же типом
								if (chatMessage.image || chatMessage.audioUrl) {
									for (let i = filteredMessages.length - 1; i >= 0; i--) {
										const msg = filteredMessages[i];
										if (
											msg.isPending &&
											msg.isOwn &&
											((chatMessage.image && msg.image) ||
												(chatMessage.audioUrl && msg.audioUrl))
										) {
											optimisticIndex = i;
											break;
										}
									}
								}

								// Если не нашли по типу вложения, ищем самое последнее pending сообщение пользователя
								if (optimisticIndex === -1) {
									for (let i = filteredMessages.length - 1; i >= 0; i--) {
										if (
											filteredMessages[i].isPending &&
											filteredMessages[i].isOwn
										) {
											optimisticIndex = i;
											break;
										}
									}
								}

								if (optimisticIndex !== -1) {
									// Заменяем optimistic на реальное
									const newMessages = [...filteredMessages];
									newMessages[optimisticIndex] = chatMessage;
									return newMessages;
								}
							}

							// Если не нашли для замены или это ответ от AI - просто добавляем
							return [...filteredMessages, chatMessage];
						});
					}
				},
				error: (error: unknown) => {
					this.logger.error('[Chat] Subscription error:', error);
				},
			});
	}

	/**
	 * Получить текст статуса по типу
	 */
	private getStatusText(
		statusType: 'typing' | 'analyzing' | 'processing' | 'searching' | 'thinking',
	): string {
		const statusTexts: Record<string, string> = {
			typing: 'Печатаю...',
			analyzing: 'Анализирую запрос...',
			processing: 'Обрабатываю...',
			searching: 'Ищу товары...',
			thinking: 'Думаю...',
		};
		return statusTexts[statusType] || 'Обрабатываю...';
	}

	// ============================================
	// PUBLIC METHODS
	// ============================================

	/**
	 * Отправить сообщение
	 */
	onSendMessage(): void {
		const text = this.messageText();
		const files = this.attachedFiles();

		if (!text.trim() && files.length === 0) {
			this.messageService.add({
				severity: 'warn',
				summary: 'Предупреждение',
				detail: 'Введите сообщение или прикрепите файл',
			});
			return;
		}

		const file = files.length > 0 ? files[0] : undefined;
		const messageContent =
			text.trim() ||
			(file?.type.startsWith('audio/') ? '🎤 Аудио сообщение' : '🖼️ Изображение');

		// Создаем optimistic сообщение
		const now = new Date();
		const optimisticMessage: ChatMessage = {
			id: -Date.now(), // Отрицательный ID для optimistic сообщений
			text: messageContent,
			isOwn: true,
			avatarLabel: 'Я',
			image: file?.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
			audioUrl: file?.type.startsWith('audio/') ? URL.createObjectURL(file) : undefined,
			timestamp: now,
			isPending: true,
			_correlationTimestamp: now.getTime(), // Для matching с реальным сообщением
		};

		// Очистка формы сразу
		this.messageText.set('');
		this.attachedFiles.set([]);

		// Добавляем optimistic сообщение в список
		this.messages.update(messages => [...messages, optimisticMessage]);

		// Отправляем на сервер
		this.offerRequestFacade
			.sendMessage(this.offerRequestId(), text.trim() || undefined, file)
			.catch((error: unknown) => {
				// Удаляем optimistic сообщение при ошибке
				this.messages.update(messages =>
					messages.filter(m => m.id !== optimisticMessage.id),
				);
				const errorMessage =
					error instanceof Error ? error.message : 'Не удалось отправить сообщение';
				this.messageService.add({
					severity: 'error',
					summary: 'Ошибка',
					detail: errorMessage,
				});
			});

		// Прокручиваем вниз после отправки
		this.shouldScroll = true;
	}

	/**
	 * Обработчик клика на кнопку выбора файла
	 */
	onFileSelectClick(): void {
		this.fileInput?.nativeElement?.click();
	}

	/**
	 * Обработчик выбора файла
	 */
	onFileSelect(event: Event): void {
		const input = event.target as HTMLInputElement;
		const files = input.files;

		if (files && files.length > 0) {
			const fileArray = Array.from(files);
			this.attachedFiles.update(current => [...current, ...fileArray]);
		}
	}

	/**
	 * Обработчик записи аудио
	 */
	onAudioRecorded(audioFile: File): void {
		this.attachedFiles.set([audioFile]);
		this.messageService.add({
			severity: 'info',
			summary: 'Аудио записано',
			detail: 'Голосовое сообщение готово к отправке',
		});
	}

	/**
	 * Обработчик записи аудио с немедленной отправкой
	 */
	onAudioRecordedAndSend(audioFile: File): void {
		this.attachedFiles.set([audioFile]);
		// Немедленно отправляем сообщение
		this.onSendMessage();
	}

	/**
	 * Обработчик нажатия Enter (отправка без Shift)
	 * Не отправляет, если идет запись аудио (Enter обрабатывается в audio-recorder)
	 */
	onEnterKey(event: KeyboardEvent): void {
		if (event.key === 'Enter' && !event.shiftKey) {
			// Если идет запись аудио, не обрабатываем Enter здесь
			if (this.isRecordingAudio()) {
				return;
			}
			event.preventDefault();
			this.onSendMessage();
		}
	}

	/**
	 * Удалить прикрепленный файл
	 */
	onFileRemove(file: File): void {
		this.attachedFiles.update(files => files.filter(f => f !== file));
	}

	/**
	 * Track by для сообщений
	 */
	trackByMessageId(index: number, message: ChatMessage): number | string {
		return message.id;
	}
}
