import { Component, EventEmitter, Input, Output, signal, OnDestroy } from '@angular/core';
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
						icon="pi pi-stop"
						severity="danger"
						[rounded]="true"
						(onClick)="stopRecording()"
						[title]="'Остановить запись'"
					></p-button>
					<span class="text-sm text-red-600 font-mono">
						{{ formatTime(recordingTime()) }}
					</span>
				</div>
			}
		</div>
	`,
})
export class AudioRecorderComponent implements OnDestroy {
	@Input() disabled = false;

	@Output() audioRecorded = new EventEmitter<File>();

	isRecording = signal(false);
	recordingTime = signal(0);

	private mediaRecorder: MediaRecorder | null = null;
	private audioChunks: Blob[] = [];
	private recordingInterval: Any = null;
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

			this.mediaRecorder.onstop = () => {
				const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
				const audioFile = new File([audioBlob], `audio-${Date.now()}.webm`, {
					type: 'audio/webm',
				});

				this.audioRecorded.emit(audioFile);

				// Остановка стрима
				stream.getTracks().forEach(track => track.stop());
			};

			this.mediaRecorder.start();
			this.isRecording.set(true);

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
		this.stopRecording();
	}
}
