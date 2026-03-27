import {
	AfterViewChecked,
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	inject,
	input,
	OnDestroy,
	OnInit,
	signal,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { PhotoUploadService } from '@ets/shared';
import type { Scalars } from '@common/back-gql/graphql';
import {
	GET_REFUND_CHAT_MESSAGES,
	MARK_REFUND_REQUEST_CHAT_AS_READ,
	SEND_REFUND_CHAT_MESSAGE,
} from '../../../graphql';

type RefundRequestId = Scalars['RefundRequestId']['output'];
type RefundChatViewerMode = 'client' | 'manager';
type RefundChatViewerModeGql = 'CLIENT' | 'MANAGER';

export interface RefundChatFile {
	id: number;
	filename: string;
	filepath: string;
	mimeType: string;
}

export interface RefundChatMessage {
	id: number;
	refundRequestId: RefundRequestId;
	text: string;
	isClient: boolean;
	userType: 'customer' | 'manager';
	userId: number;
	isRead: boolean;
	dateCreate: string;
	fileIds?: number[] | null;
	files?: RefundChatFile[] | null;
	/** Вычисляется локально: true = сообщение от текущего пользователя-клиента */
	isOwn: boolean;
}

interface PendingFile {
	file: File;
	/** null — ещё не загружен, -1 — ошибка */
	fileId: number | null;
	uploading: boolean;
	error: boolean;
}

@Component({
	selector: 'ets-refund-chat',
	standalone: true,
	imports: [CommonModule, FormsModule],
	templateUrl: './refund-chat.component.html',
	styleUrl: './refund-chat.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RefundChatComponent implements OnInit, AfterViewChecked, OnDestroy {
	private static readonly CHAT_REFRESH_INTERVAL_MS = 10_000;
	private readonly apollo = inject(Apollo);
	private readonly uploadService = inject(PhotoUploadService);

	readonly refundRequestId = input.required<RefundRequestId>();
	readonly mode = input<RefundChatViewerMode>('client');
	/** true — заявка закрыта, отправка заблокирована */
	readonly locked = input<boolean>(false);

	readonly messages = signal<RefundChatMessage[]>([]);
	readonly loading = signal(true);
	readonly error = signal<string | null>(null);
	readonly sending = signal(false);
	readonly sendError = signal<string | null>(null);

	readonly pendingFiles = signal<PendingFile[]>([]);

	messageText = '';

	private shouldScrollToBottom = false;
	private refreshIntervalId: ReturnType<typeof setInterval> | null = null;

	@ViewChild('messagesContainer') messagesContainer?: ElementRef<HTMLDivElement>;
	@ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

	ngOnInit(): void {
		this.loadMessages(false);
		this.refreshIntervalId = setInterval(
			() => this.loadMessages(true),
			RefundChatComponent.CHAT_REFRESH_INTERVAL_MS,
		);
	}

	ngOnDestroy(): void {
		if (this.refreshIntervalId !== null) {
			clearInterval(this.refreshIntervalId);
			this.refreshIntervalId = null;
		}
	}

	ngAfterViewChecked(): void {
		if (this.shouldScrollToBottom) {
			this.scrollToBottom();
			this.shouldScrollToBottom = false;
		}
	}

	loadMessages(silent = false): void {
		if (!silent) {
			this.loading.set(true);
			this.error.set(null);
		}
		this.apollo
			.query<{ refundRequestChatMessages: RefundChatMessage[] }>({
				query: GET_REFUND_CHAT_MESSAGES,
				variables: { refundRequestId: this.refundRequestId() },
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: res => {
					const raw = res.data?.refundRequestChatMessages ?? [];
					this.messages.set(raw.map(m => ({ ...m, isOwn: this.isOwnMessage(m.isClient) })));
					this.loading.set(false);
					this.markVisibleMessagesAsRead();
					if (!silent) this.shouldScrollToBottom = true;
				},
				error: err => {
					this.error.set(err?.message ?? 'Не удалось загрузить сообщения');
					this.loading.set(false);
				},
			});
	}

	private markVisibleMessagesAsRead(): void {
		const hasUnreadIncoming = this.messages().some(msg => !msg.isOwn && !msg.isRead);
		if (!hasUnreadIncoming) {
			return;
		}

		this.apollo
			.mutate<{ markRefundRequestChatAsRead: boolean }>({
				mutation: MARK_REFUND_REQUEST_CHAT_AS_READ,
				variables: {
					input: {
						refundRequestId: this.refundRequestId(),
						viewerMode: this.getViewerModeForGql(),
					},
				},
			})
			.subscribe({
				next: res => {
					if (res.data?.markRefundRequestChatAsRead) {
						this.messages.update(list =>
							list.map(msg => (msg.isOwn ? msg : { ...msg, isRead: true })),
						);
					}
				},
				error: () => {
					// Ошибку чтения не показываем в UI, чтобы не мешать чату.
				},
			});
	}

	openFilePicker(): void {
		this.fileInput?.nativeElement.click();
	}

	async onFilesSelected(event: Event): Promise<void> {
		const input = event.target as HTMLInputElement;
		const files = Array.from(input.files ?? []);
		if (!files.length) return;

		// Сбрасываем input чтобы можно было выбрать те же файлы снова
		input.value = '';

		const newEntries: PendingFile[] = files.map(f => ({
			file: f,
			fileId: null,
			uploading: true,
			error: false,
		}));

		this.pendingFiles.update(list => [...list, ...newEntries]);

		// Загружаем каждый файл последовательно
		for (const entry of newEntries) {
			const result = await this.uploadService.uploadFile(entry.file, 'refund-attachments');
			this.pendingFiles.update(list =>
				list.map(f =>
					f === entry
						? { ...f, uploading: false, fileId: result?.id ?? null, error: !result }
						: f,
				),
			);
		}
	}

	removePendingFile(entry: PendingFile): void {
		this.pendingFiles.update(list => list.filter(f => f !== entry));
	}

	get isUploading(): boolean {
		return this.pendingFiles().some(f => f.uploading);
	}

	async sendMessage(): Promise<void> {
		const text = this.messageText.trim();
		const files = this.pendingFiles();

		if ((!text && !files.length) || this.sending() || this.locked() || this.isUploading) return;

		const uploadedIds = files
			.filter(f => f.fileId !== null && !f.error)
			.map(f => f.fileId as number);

		this.sending.set(true);
		this.sendError.set(null);

		this.apollo
			.mutate<{ sendRefundRequestChatMessage: RefundChatMessage }>({
				mutation: SEND_REFUND_CHAT_MESSAGE,
				variables: {
					input: {
						refundRequestId: this.refundRequestId(),
						text: text || '📎',
						viewerMode: this.getViewerModeForGql(),
						fileIds: uploadedIds.length ? uploadedIds : null,
					},
				},
			})
			.subscribe({
				next: res => {
					const msg = res.data?.sendRefundRequestChatMessage;
					if (msg) {
						this.messages.update(list => [
							...list,
							{ ...msg, isOwn: this.isOwnMessage(msg.isClient) },
						]);
						this.shouldScrollToBottom = true;
					}
					this.messageText = '';
					this.pendingFiles.set([]);
					this.sending.set(false);
				},
				error: err => {
					this.sendError.set(err?.message ?? 'Не удалось отправить сообщение');
					this.sending.set(false);
				},
			});
	}

	onKeydown(event: KeyboardEvent): void {
		if (event.key === 'Enter' && !event.shiftKey) {
			event.preventDefault();
			this.sendMessage();
		}
	}

	isImage(mimeType: string): boolean {
		return mimeType?.startsWith('image/') ?? false;
	}

	getMessageAuthorLabel(msg: RefundChatMessage): string {
		if (msg.isOwn) {
			return 'Вы';
		}

		return msg.isClient ? 'К' : 'М';
	}

	private scrollToBottom(): void {
		const el = this.messagesContainer?.nativeElement;
		if (el) {
			el.scrollTop = el.scrollHeight;
		}
	}

	trackById(_: number, msg: RefundChatMessage): number {
		return msg.id;
	}

	private isOwnMessage(isClient: boolean): boolean {
		return this.mode() === 'client' ? isClient : !isClient;
	}

	private getViewerModeForGql(): RefundChatViewerModeGql {
		return this.mode() === 'manager' ? 'MANAGER' : 'CLIENT';
	}
}
