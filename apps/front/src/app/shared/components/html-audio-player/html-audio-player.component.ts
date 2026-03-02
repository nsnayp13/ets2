import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	ElementRef,
	EventEmitter,
	HostListener,
	inject,
	Input,
	Output,
	signal,
	ViewChild,
	AfterViewInit,
	OnDestroy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TooltipModule } from 'primeng/tooltip';
import { SliderModule } from 'primeng/slider';
import { fromEvent, Subscription } from 'rxjs';
import { take, throttleTime } from 'rxjs/operators';

export interface CallInfo {
	phoneNumber?: string;
	userName?: string;
	userPhoto?: string;
	date?: string | Date;
	duration?: number | string;
	transcribe?: string;
}

@Component({
	selector: 'ets-html-audio-player',
	imports: [CommonModule, FormsModule, TooltipModule, SliderModule],
	templateUrl: './html-audio-player.component.html',
	styleUrl: './html-audio-player.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HtmlAudioPlayerComponent implements AfterViewInit, OnDestroy {
	@ViewChild('audioPlayer') audioPlayer!: ElementRef<HTMLAudioElement>;

	/**
	 * Получить нативный audio элемент (для внешнего доступа)
	 */
	getAudioElement(): HTMLAudioElement | null {
		return this.audioPlayer?.nativeElement || null;
	}

	private _audioUrl = signal<string | null>(null);

	/** true при смене трека (клик по строке, prev/next): воспроизведение по canplay. Объявлен выше audioUrl, чтобы биндился первым. */
	@Input() autoplayWhenReady = false;
	/** При первом появлении в DOM: отложенный трек для запуска в ngAfterViewInit (ViewChild тогда уже есть) */
	private pendingTrack: { url: string; playWhenReady: boolean } | null = null;

	@Input() set audioUrl(url: string | null | undefined) {
		if (url) {
			const prevUrl = this._audioUrl();
			this._audioUrl.set(url);
			// Сразу сбрасываем играет/загрузка, чтобы не показывать pause от предыдущего трека до вызова changeTrack
			if (prevUrl !== url) {
				this.isPlaying.set(false);
				this.isLoadingTrack.set(true);
			}
			const fromInput = this.autoplayWhenReady;
			// Учитываем и schedulePlayWhenReady(): при prev/next родитель вызывает его до смены URL,
			// иначе из‑за порядка биндингов или setTimeout(0) input может прийти уже false
			const shouldPlay = fromInput || this.playWhenReady;
			if (this.playWhenReady) this.playWhenReady = false;
			const hasAudio = this.audioPlayer?.nativeElement;
			if (hasAudio) {
				// Вызываем changeTrack при новом URL (чтобы сбросить лоадер по canplay/error) или при shouldPlay (автоплей)
				const urlChanged = prevUrl !== url;
				if (shouldPlay || urlChanged) {
					setTimeout(() => {
						this.changeTrack(url, shouldPlay);
						this.cdr.markForCheck();
					}, 0);
				}
			} else {
				// Первое появление в DOM — intent из input или schedulePlayWhenReady()
				this.pendingTrack = { url, playWhenReady: shouldPlay };
			}
			this.cdr.markForCheck();
		} else {
			this._audioUrl.set(null);
			this.pendingTrack = null;
			this.cdr.markForCheck();
		}
	}

	get audioUrl(): string | null {
		return this._audioUrl();
	}

	private _callInfo = signal<CallInfo | null>(null);

	@Input() set callInfo(info: CallInfo | null) {
		this._callInfo.set(info);
		this.cdr.markForCheck();
	}

	get callInfo(): CallInfo | null {
		return this._callInfo();
	}

	@Input() callId: string | null = null;
	@Input() callTitle = '';
	/** Полный URL ссылки на звонок (путь + #call-id), чтобы не уходить на корень при клике */
	@Input() callLinkHref: string | null = null;
	@Input() scrollToCallFn?: (event: Event, callId: string | null) => void;
	@Input() navigateToPreviousFn?: () => void;
	@Input() navigateToNextFn?: () => void;
	@Input() hasPrevious = false;
	@Input() hasNext = false;

	@Output() playStarted = new EventEmitter<HtmlAudioPlayerComponent>();
	@Output() playStopped = new EventEmitter<void>();

	// Сигналы для состояния
	isPlaying = signal(false);
	/** Загрузка трека (смена URL, ожидание canplay) — показываем лоадер */
	isLoadingTrack = signal(false);
	currentTime = signal(0);
	duration = signal(0);
	volume = signal(0.5);
	// Для ngModel с p-slider
	volumeValue = 0.5;
	currentTimeValue = 0;
	showVolumeControl = signal(false);
	isLiked = signal(false);
	isDisliked = signal(false);

	private subscriptions: Subscription[] = [];
	/** Флаг: запустить воспроизведение по canplay после загрузки (листание назад/вперёд) */
	private playWhenReady = false;
	@ViewChild('volumePopup', { static: false }) volumePopup?: ElementRef<HTMLDivElement>;
	@ViewChild('volumeButton', { static: false }) volumeButton?: ElementRef<HTMLButtonElement>;

	private cdr = inject(ChangeDetectorRef);

	/** Вызвать перед сменой трека — воспроизведение начнётся по готовности (canplay), без двойного клика */
	schedulePlayWhenReady(): void {
		this.playWhenReady = true;
	}

	changeTrack(trackUrl: string, playWhenReady = false): void {
		this.currentTime.set(0);
		this.currentTimeValue = 0;
		this.isPlaying.set(false);
		this.isLoadingTrack.set(true);

		const shouldPlay = playWhenReady || this.playWhenReady;
		if (this.playWhenReady) this.playWhenReady = false;

		const clearLoading = () => {
			this.isLoadingTrack.set(false);
			this.cdr.markForCheck();
		};

		const audio = this.audioPlayer?.nativeElement;
		if (audio) {
			audio.src = trackUrl;
			if (shouldPlay) {
				const urlToPlay = trackUrl;
				this.subscriptions.push(
					fromEvent(audio, 'canplay').pipe(take(1)).subscribe(() => {
						clearLoading();
						if (this._audioUrl() === urlToPlay && !this.isPlaying()) {
							this.startPlayback();
						}
					}),
				);
				this.subscriptions.push(
					fromEvent(audio, 'error').pipe(take(1)).subscribe(() => clearLoading()),
				);
			} else {
				this.subscriptions.push(
					fromEvent(audio, 'canplay').pipe(take(1)).subscribe(() => clearLoading()),
				);
				this.subscriptions.push(
					fromEvent(audio, 'error').pipe(take(1)).subscribe(() => clearLoading()),
				);
			}
			audio.load();
			if (shouldPlay && audio.readyState >= 3) {
				queueMicrotask(() => {
					clearLoading();
					if (this._audioUrl() === trackUrl && !this.isPlaying()) {
						this.startPlayback();
					}
				});
			}
		} else {
			this.isLoadingTrack.set(false);
		}

		this.updateProgressBar();
	}

	ngAfterViewInit() {
		if (!this.audioPlayer || !this.audioPlayer.nativeElement) {
			return;
		}

		const audio = this.audioPlayer.nativeElement;
		this.volumeValue = this.volume();
		audio.volume = this.volume();

		// RxJS события для audio
		this.subscriptions.push(
			fromEvent(audio, 'loadedmetadata').subscribe(() => {
				this.duration.set(audio.duration);
				this.updateProgressBar();
			}),
		);
		this.subscriptions.push(
			fromEvent(audio, 'timeupdate')
				.pipe(throttleTime(200))
				.subscribe(() => {
					this.currentTime.set(audio.currentTime);
					this.currentTimeValue = audio.currentTime;
					this.updateProgressBar();
				}),
		);
		this.subscriptions.push(
			fromEvent(audio, 'ended').subscribe(() => {
				this.isPlaying.set(false);
				// Не эмитим playStopped при окончании, чтобы ссылка оставалась
				// Пользователь может перезапустить воспроизведение
				this.updateProgressBar();
			}),
		);

		// Первый клик: плеер только что появился в DOM, отложенный трек запускаем здесь (ViewChild уже есть)
		const pending = this.pendingTrack;
		if (pending) {
			this.pendingTrack = null;
			this.changeTrack(pending.url, pending.playWhenReady);
			this.cdr.markForCheck();
		}
	}

	ngOnDestroy() {
		this.subscriptions.forEach(s => s.unsubscribe());
	}

	updateProgressBar() {
		// Синхронизируем currentTimeValue с currentTime signal для p-slider
		this.currentTimeValue = this.currentTime();
		this.cdr.markForCheck();
	}

	togglePlay() {
		if (!this.audioPlayer?.nativeElement) {
			return;
		}

		const audio = this.audioPlayer.nativeElement;
		if (this.isPlaying()) {
			// Пауза - не эмитим playStopped, чтобы не сбрасывать currentPlayingId
			// Ссылка на звонок должна оставаться
			audio.pause();
			this.isPlaying.set(false);
			this.cdr.markForCheck();
		} else {
			this.startPlayback();
		}
	}

	/** Запуск воспроизведения без переключения (для смены трека при листании назад/вперёд) */
	play(): void {
		if (!this.audioPlayer?.nativeElement) return;
		if (this.isPlaying()) return;
		this.startPlayback();
	}

	private startPlayback(): void {
		if (!this.audioPlayer?.nativeElement) return;
		const audio = this.audioPlayer.nativeElement;
		this.playStarted.emit(this);
		audio.play().catch(() => {
			this.isPlaying.set(false);
			this.cdr.markForCheck();
		});
		this.isPlaying.set(true);
		this.cdr.markForCheck();
	}

	/**
	 * Останавливает воспроизведение
	 */
	stop(): void {
		if (!this.audioPlayer?.nativeElement) {
			return;
		}

		const audio = this.audioPlayer.nativeElement;
		// Останавливаем воспроизведение
		audio.pause();
		// Сбрасываем позицию
		audio.currentTime = 0;
		// Обновляем состояние
		this.isPlaying.set(false);
		this.currentTime.set(0);
		// Уведомляем родителя об остановке
		this.playStopped.emit();
		// Обновляем UI
		this.updateProgressBar();
		this.cdr.markForCheck();
	}

	seekTo(value: number) {
		const audio = this.audioPlayer.nativeElement;
		const timeValue = Number(value);
		audio.currentTime = timeValue;
		this.currentTime.set(timeValue);
		this.currentTimeValue = timeValue;
		this.cdr.markForCheck();
	}

	onVolumeChange(value: number) {
		this.volumeValue = value;
		this.volume.set(value);
		if (this.audioPlayer?.nativeElement) {
			this.audioPlayer.nativeElement.volume = value;
		}
		this.cdr.markForCheck();
	}

	toggleVolumeControl(event?: Event): void {
		if (event) {
			event.stopPropagation();
		}
		this.showVolumeControl.set(!this.showVolumeControl());
		this.cdr.markForCheck();
	}

	@HostListener('document:click', ['$event'])
	onDocumentClick(event: MouseEvent): void {
		if (!this.showVolumeControl()) {
			return;
		}

		const target = event.target as HTMLElement;
		const volumePopup = this.volumePopup?.nativeElement;
		const volumeButton = this.volumeButton?.nativeElement;

		if (
			volumePopup &&
			volumeButton &&
			!volumePopup.contains(target) &&
			!volumeButton.contains(target)
		) {
			this.showVolumeControl.set(false);
			this.cdr.markForCheck();
		}
	}

	/**
	 * Переход к предыдущему звонку или перемотка назад на 10 сек
	 */
	rewind(): void {
		// Если есть функция листания и есть предыдущий звонок, переходим к нему
		if (this.navigateToPreviousFn && this.hasPrevious) {
			this.navigateToPreviousFn();
		} else {
			// Иначе перематываем назад на 10 секунд
			if (!this.audioPlayer?.nativeElement) {
				return;
			}
			const audio = this.audioPlayer.nativeElement;
			audio.currentTime = Math.max(0, audio.currentTime - 10);
			this.currentTime.set(audio.currentTime);
			this.updateProgressBar();
		}
	}

	/**
	 * Переход к следующему звонку
	 */
	forward(): void {
		// Если есть функция листания и есть следующий звонок, переходим к нему
		if (this.navigateToNextFn && this.hasNext) {
			this.navigateToNextFn();
		}
	}

	formatTime(time: number): string {
		if (!time || isNaN(time)) return '0:00';
		const minutes = Math.floor(time / 60);
		const seconds = Math.floor(time % 60);
		return `${minutes}:${seconds.toString().padStart(2, '0')}`;
	}

	formatDuration(duration: number | string | undefined): string {
		if (!duration) return '—';
		if (typeof duration === 'string') return duration;
		return this.formatTime(duration);
	}

	/**
	 * Обработчик клика на ссылку для перехода к звонку
	 */
	onCallLinkClick(event: Event): void {
		if (this.scrollToCallFn && this.callId) {
			this.scrollToCallFn(event, this.callId);
		}
	}

	/**
	 * Получает обрезанное название звонка (до 4 символов)
	 */
	getShortCallTitle(): string {
		if (!this.callTitle) {
			return '';
		}
		return this.callTitle.length > 4 ? this.callTitle.substring(0, 4) : this.callTitle;
	}
}
