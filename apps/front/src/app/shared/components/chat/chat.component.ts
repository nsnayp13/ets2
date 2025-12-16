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
import { MessageService } from 'primeng/api';
import { OfferRequestFacade } from '../../facades/offer-request.facade';
import { AudioRecorderComponent } from '../audio-recorder/audio-recorder.component';
import { Apollo } from 'apollo-angular';
import { OFFER_REQUEST_MESSAGE_ADDED } from '../../../pages/admin/procenki/graphql/offer-request.subscriptions';
import { Subject, takeUntil, Subscription } from 'rxjs';
import { PLATFORM_ID } from '@angular/core';
import { LoggerService } from '../../../core/services/logger.service';
import { OfferRequestMessageOutput } from '../../facades/offer-request.facade';
import { FetchResult } from '@apollo/client/core';

/**
 * Сообщение чата для отображения
 */
export interface ChatMessage {
	id: number;
	text: string;
	isOwn: boolean;
	avatar?: string;
	avatarLabel?: string;
	image?: string;
	audioUrl?: string;
	timestamp: Date;
	isPending?: boolean; // Оптимистичное сообщение (еще не подтверждено сервером)
	_correlationTimestamp?: number; // Для matching optimistic с реальным сообщением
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
		AudioRecorderComponent,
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
	private lastMessageId: number | null = null;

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
	@ViewChild('messagesContainer') messagesContainer!: ElementRef<HTMLDivElement>;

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
		if (!this.messagesContainer?.nativeElement) {
			return;
		}

		const container = this.messagesContainer.nativeElement;
		container.scrollTop = container.scrollHeight;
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
				query: OFFER_REQUEST_MESSAGE_ADDED,
				variables: { offerRequestId },
			})
			.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: (result: FetchResult<unknown>) => {
					this.logger.info('[Chat] Subscription received message:', result);
					const typedResult = result as FetchResult<{
						offerRequestMessageAdded: OfferRequestMessageOutput;
					}>;
					const newMessage = typedResult.data?.offerRequestMessageAdded;
					if (!newMessage) {
						return;
					}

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
						// Если это сообщение пользователя, ищем optimistic для замены
						if (chatMessage.isOwn) {
							// Ищем optimistic сообщение пользователя (самое последнее pending)
							let optimisticIndex = -1;
							for (let i = messages.length - 1; i >= 0; i--) {
								if (messages[i].isPending && messages[i].isOwn) {
									optimisticIndex = i;
									break;
								}
							}

							if (optimisticIndex !== -1) {
								// Заменяем optimistic на реальное
								const newMessages = [...messages];
								newMessages[optimisticIndex] = chatMessage;
								return newMessages;
							}
						}

						// Если не нашли для замены или это ответ от AI - просто добавляем
						return [...messages, chatMessage];
					});
				},
				error: (error: unknown) => {
					this.logger.error('[Chat] Subscription error:', error);
				},
			});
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
	 * Обработчик нажатия Enter (отправка без Shift)
	 */
	onEnterKey(event: KeyboardEvent): void {
		if (event.key === 'Enter' && !event.shiftKey) {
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
	trackByMessageId(index: number, message: ChatMessage): number {
		return message.id;
	}
}
