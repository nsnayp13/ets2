import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo, gql } from 'apollo-angular';
import { map } from 'rxjs';
import { CallOutput } from '@common/back-gql/graphql';
import { LoggerService } from '../../../../../core/services/logger.service';
import { TooltipModule } from 'primeng/tooltip';
import { RelativeTimePipe } from '../../../../../shared/pipes/relative-time.pipe';
import { environment } from '../../../../../../environments/environment';

const GET_CALLS_BY_PHONE = gql`
	query GetCallsByPhone($filter: CallFilterInput) {
		calls(filter: $filter) {
			id
			phoneNumber
			dateCreate
			duration
			incoming
			linkRecord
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
`;

interface CallsByPhoneResponse {
	calls: CallOutput[];
}

/** Такой же тип элемента истории, как в ClientHistoryComponent */
type HistoryItem = {
	type: 'call';
	date: Date;
	call: CallOutput;
};

/**
 * Нормализует номер телефона для фильтра: только цифры, для РФ — начинается с 7.
 */
function normalizePhone(phone: string | null | undefined): string {
	if (!phone) return '';
	const digits = String(phone).replace(/\D/g, '');
	if (digits.startsWith('8') && digits.length >= 10) {
		return '7' + digits.slice(1, 11);
	}
	if (digits.length === 10) return '7' + digits;
	if (digits.startsWith('7') && digits.length === 11) return digits.slice(0, 11);
	return digits;
}

@Component({
	selector: 'ets-call-history-by-phone',
	standalone: true,
	imports: [CommonModule, TooltipModule, RelativeTimePipe],
	templateUrl: './call-history-by-phone.component.html',
	styleUrl: './call-history-by-phone.component.css', 
	// Используем число, т.к. при порядке загрузки ChangeDetectionStrategy может быть undefined
	//changeDetection: 0 as ChangeDetectionStrategy,
})
export class CallHistoryByPhoneComponent {
	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);

	/** Номер телефона — при изменении загружаются звонки */
	readonly phoneNumber = input<string | null | undefined>('');

	/** В формате как в ClientHistoryComponent для одинакового отображения */
	historyItems = signal<HistoryItem[]>([]);
	isLoading = signal<boolean>(false);
	currentPlayingId = signal<string | null>(null);
	private currentAudio: HTMLAudioElement | null = null;

	/** Нормализованный номер для фильтрации */
	readonly normalizedPhone = computed(() => normalizePhone(this.phoneNumber()));

	constructor() {
		effect(() => {
			const phone = this.normalizedPhone();
			if (phone) {
				this.loadByPhone();
			} else {
				this.historyItems.set([]);
			}
		});
	}

	loadByPhone(): void {
		const phone = this.normalizedPhone();
		if (!phone) {
			this.historyItems.set([]);
			return;
		}

		this.isLoading.set(true);
		this.apollo
			.query<CallsByPhoneResponse>({
				query: GET_CALLS_BY_PHONE,
				variables: {
					filter: {
						phoneNumber: phone,
						limit: 200,
					},
				},
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(result => {
					const calls = result.data?.calls ?? [];
					const items: HistoryItem[] = calls.map(call => ({
						type: 'call' as const,
						date: call.dateCreate ? new Date(call.dateCreate) : new Date(0),
						call,
					}));
					items.sort((a, b) => b.date.getTime() - a.date.getTime());
					return items;
				}),
			)
			.subscribe({
				next: items => {
					this.historyItems.set(items);
					this.isLoading.set(false);
				},
				error: err => {
					this.logger.error('[CallHistoryByPhone] Error:', err);
					this.historyItems.set([]);
					this.isLoading.set(false);
				},
			});
	}

	formatDuration(seconds: number | null | undefined): string {
		if (!seconds) return '0:00';
		const minutes = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${minutes}:${secs.toString().padStart(2, '0')}`;
	}

	getAudioUrl(linkRecord: string | null | undefined): string | null {
		if (!linkRecord) return null;
		const baseUrl = environment.apiUrlImages?.replace(/\/$/, '') ?? '';
		const cleanPath = linkRecord.startsWith('/') ? linkRecord : `/${linkRecord}`;
		return `${baseUrl}${cleanPath}`;
	}

	onPlayClick(callId: string | number, linkRecord: string | null | undefined): void {
		const id = String(callId);
		if (!linkRecord) return;
		if (this.currentPlayingId() === id && this.currentAudio) {
			this.currentAudio.pause();
			this.currentAudio = null;
			this.currentPlayingId.set(null);
			return;
		}
		if (this.currentAudio) {
			this.currentAudio.pause();
			this.currentAudio = null;
		}
		const audioUrl = this.getAudioUrl(linkRecord);
		if (!audioUrl) return;
		this.currentPlayingId.set(id);
		const audio = new Audio(audioUrl);
		this.currentAudio = audio;
		audio.play().catch(() => {
			this.currentAudio = null;
			this.currentPlayingId.set(null);
		});
		audio.addEventListener('ended', () => {
			this.currentAudio = null;
			this.currentPlayingId.set(null);
		});
		audio.addEventListener('error', () => {
			this.currentPlayingId.set(null);
		});
	}

	isPlaying(callId: string | number): boolean {
		return this.currentPlayingId() === String(callId);
	}
}
