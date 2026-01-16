import {
	Component,
	EventEmitter,
	Input,
	Output,
	signal,
	OnDestroy,
	HostListener,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/**
 * Компонент для записи аудио (до 1 минуты)
 */
@Component({
	selector: 'ets-audio-recorder',
	standalone: true,
	imports: [CommonModule, ButtonModule],
	template: `
		<div class="flex items-center gap-2">
			@if (!isRecording()) {
				<p-button
					icon="pi pi-microphone"
					[text]="true"
					[rounded]="true"
					(onClick)="startRecording()"
					[title]="'Записать голосовое сообщение (до 1 минуты)'"
					[disabled]="disabled"
				></p-button>
			} @else {
				<div class="flex items-center gap-2">
					<p-button
						icon="pi pi-trash"
						severity="danger"
						[text]="true"
						[rounded]="true"
						(onClick)="cancelRecording()"
						[title]="'Удалить запись'"
					></p-button>
					<span class="text-sm text-red-600 font-mono">
						{{ formatTime(recordingTime()) }}
					</span>
					<p-button
						icon="pi pi-send"
						severity="success"
						[rounded]="true"
						(onClick)="sendRecording()"
						[title]="'Отправить запись'"
					></p-button>
				</div>
			}
		</div>
	`,
})
export class AudioRecorderComponent implements OnDestroy {
	@Input() disabled = false;

	@Output() audioRecorded = new EventEmitter<File>();
	@Output() audioRecordedAndSend = new EventEmitter<File>();
	@Output() recordingStateChanged = new EventEmitter<boolean>();

	isRecording = signal(false);
	recordingTime = signal(0);

	/**
	 * Обработчик нажатия клавиш во время записи
	 */
	@HostListener('window:keydown', ['$event'])
	handleKeyDown(event: KeyboardEvent): void {
		// Обрабатываем только если идет запись
		if (!this.isRecording()) {
			return;
		}

		// Enter - отправить запись
		if (event.key === 'Enter' && !event.shiftKey) {
			event.preventDefault();
			event.stopPropagation();
			this.sendRecording();
			return;
		}

		// Escape - отменить запись
		if (event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();
			this.cancelRecording();
			return;
		}
	}

	private mediaRecorder: MediaRecorder | null = null;
	private audioChunks: Blob[] = [];
	private recordingInterval: Any = null;
	private recordingStream: MediaStream | null = null;
	private shouldEmitOnStop = true; // Флаг для контроля эмита события при остановке
	private readonly MAX_RECORDING_TIME = 60; // 60 секунд

	async startRecording(): Promise<void> {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

			this.mediaRecorder = new MediaRecorder(stream);
			this.audioChunks = [];
			this.recordingTime.set(0);

			this.mediaRecorder.ondataavailable = event => {
				if (event.data.size > 0) {
					this.audioChunks.push(event.data);
				}
			};

			this.recordingStream = stream;
			this.shouldEmitOnStop = true; // Сбрасываем флаг при начале новой записи

			this.mediaRecorder.onstop = () => {
				// Остановка стрима
				if (this.recordingStream) {
					this.recordingStream.getTracks().forEach(track => track.stop());
					this.recordingStream = null;
				}

				// Эмитим событие только если флаг установлен
				if (this.shouldEmitOnStop && this.audioChunks.length > 0) {
					const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
					const audioFile = new File([audioBlob], `audio-${Date.now()}.webm`, {
						type: 'audio/webm',
					});

					this.audioRecorded.emit(audioFile);
				}
			};

			this.mediaRecorder.start();
			this.isRecording.set(true);
			this.recordingStateChanged.emit(true);

			// Таймер
			this.recordingInterval = setInterval(() => {
				const currentTime = this.recordingTime() + 1;
				this.recordingTime.set(currentTime);

				// Автоматическая остановка после 60 секунд
				if (currentTime >= this.MAX_RECORDING_TIME) {
					this.stopRecording();
				}
			}, 1000);
		} catch {
			alert('Не удалось получить доступ к микрофону. Проверьте разрешения.');
		}
	}

	stopRecording(): void {
		if (this.mediaRecorder && this.isRecording()) {
			this.mediaRecorder.stop();
			this.isRecording.set(false);
			this.recordingStateChanged.emit(false);

			if (this.recordingInterval) {
				clearInterval(this.recordingInterval);
				this.recordingInterval = null;
			}
		}
	}

	/**
	 * Отправить запись (остановить и эмитить событие для отправки)
	 */
	sendRecording(): void {
		if (this.mediaRecorder && this.isRecording()) {
			// Переопределяем обработчик onstop для эмита события отправки
			this.mediaRecorder.onstop = () => {
				// Остановка стрима
				if (this.recordingStream) {
					this.recordingStream.getTracks().forEach(track => track.stop());
					this.recordingStream = null;
				}

				// Эмитим событие для немедленной отправки
				if (this.audioChunks.length > 0) {
					const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
					const audioFile = new File([audioBlob], `audio-${Date.now()}.webm`, {
						type: 'audio/webm',
					});

					this.audioRecordedAndSend.emit(audioFile);
				}
			};

			this.mediaRecorder.stop();
			this.isRecording.set(false);
			this.recordingStateChanged.emit(false);

			if (this.recordingInterval) {
				clearInterval(this.recordingInterval);
				this.recordingInterval = null;
			}
		}
	}

	/**
	 * Отменить запись (остановить без эмита события)
	 */
	cancelRecording(): void {
		if (this.mediaRecorder && this.isRecording()) {
			// Устанавливаем флаг, чтобы не эмитить событие
			this.shouldEmitOnStop = false;

			// Переопределяем обработчик onstop, чтобы не эмитить событие
			this.mediaRecorder.onstop = () => {
				// Остановка стрима без эмита события
				if (this.recordingStream) {
					this.recordingStream.getTracks().forEach(track => track.stop());
					this.recordingStream = null;
				}
			};

			this.mediaRecorder.stop();
			this.isRecording.set(false);
			this.recordingStateChanged.emit(false);
			this.audioChunks = []; // Очищаем записанные данные

			if (this.recordingInterval) {
				clearInterval(this.recordingInterval);
				this.recordingInterval = null;
			}
		}
	}

	formatTime(seconds: number): string {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${mins}:${secs.toString().padStart(2, '0')}`;
	}

	ngOnDestroy(): void {
		// При уничтожении компонента отменяем запись без эмита события
		if (this.mediaRecorder && this.isRecording()) {
			this.shouldEmitOnStop = false;
			this.mediaRecorder.onstop = () => {
				if (this.recordingStream) {
					this.recordingStream.getTracks().forEach(track => track.stop());
					this.recordingStream = null;
				}
			};
			this.mediaRecorder.stop();
			this.isRecording.set(false);
			this.recordingStateChanged.emit(false);
			this.audioChunks = [];

			if (this.recordingInterval) {
				clearInterval(this.recordingInterval);
				this.recordingInterval = null;
			}
		}
	}
}
