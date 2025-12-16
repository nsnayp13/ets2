import {
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	inject,
	input,
	output,
	signal,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TextareaModule } from 'primeng/textarea';
import { AvatarModule } from 'primeng/avatar';
import { MessageService } from 'primeng/api';
import { OfferRequestFacade } from '../../facades/offer-request.facade';
import { AudioRecorderComponent } from '../audio-recorder/audio-recorder.component';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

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
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatComponent {
	private messageService = inject(MessageService);
	private offerRequestFacade = inject(OfferRequestFacade);

	// ============================================
	// INPUTS
	// ============================================

	/**
	 * ID проценки (обязательно)
	 */
	offerRequestId = input.required<number>();

	/**
	 * Сообщения чата для отображения
	 */
	messages = input<ChatMessage[]>([]);

	// ============================================
	// OUTPUTS
	// ============================================

	/**
	 * Событие отправки сообщения (успешно)
	 */
	messageSent = output<void>();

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

	// ============================================
	// VIEW CHILD
	// ============================================

	@ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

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

		// Оптимистичное обновление - добавляем сообщение сразу
		const optimisticMessage: ChatMessage = {
			id: Date.now(), // Временный ID
			text: messageContent,
			isOwn: true,
			avatarLabel: 'Я',
			timestamp: new Date(),
			isPending: true, // Помечаем как ожидающее подтверждения
		};

		// Добавляем оптимистичное сообщение в facade
		this.offerRequestFacade.messages.update(messages => [
			...messages,
			{
				id: optimisticMessage.id,
				offerRequestId: this.offerRequestId(),
				role: 'user',
				content: messageContent,
				attachmentType: 'none',
				dateCreate: optimisticMessage.timestamp,
			},
		]);

		// Очистка формы сразу
		this.messageText.set('');
		this.attachedFiles.set([]);

		// Отправляем на сервер (fire-and-forget, подписка обновит когда придет ответ)
		this.offerRequestFacade
			.sendMessage(this.offerRequestId(), text.trim() || undefined, file)
			.catch((error: Any) => {
				// Удаляем оптимистичное сообщение при ошибке
				this.offerRequestFacade.messages.update(messages =>
					messages.filter(m => m.id !== optimisticMessage.id),
				);
				this.messageService.add({
					severity: 'error',
					summary: 'Ошибка',
					detail: error.message || 'Не удалось отправить сообщение',
				});
			});

		// Уведомляем родителя
		this.messageSent.emit();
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
