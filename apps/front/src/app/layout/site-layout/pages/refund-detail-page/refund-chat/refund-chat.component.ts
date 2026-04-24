import {
	AfterViewChecked,
	ChangeDetectionStrategy,
	Component,
	computed,
	ElementRef,
	inject,
	input,
	OnDestroy,
	OnInit,
	output,
	signal,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { Apollo } from 'apollo-angular';
import { PhotoUploadService } from '@ets/shared';
import type { Scalars } from '@common/back-gql/graphql';
import {
	GET_REFUND_CHAT_MESSAGES,
	MARK_REFUND_REQUEST_CHAT_AS_READ,
	SEND_REFUND_CHAT_MESSAGE,
} from '../../../graphql';
import { environment } from '@environments/environment';
import { AuthenticationService } from '../../../../../core/services/authentication.service';
import { REFUND_SITE_FILE_UPLOAD_FOLDER } from '@common/refund-file-upload.constants';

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
	/** Legacy-вложения из siteapi; для кнопки «скачать всё» достаточно id */
	attachments?: { id: number }[] | null;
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

interface DraftChatAttachmentGroup {
	key: string;
	label: string;
	required: boolean;
	multiple: boolean;
	description?: string;
}

interface DraftChatAttachmentEntry {
	localId: string;
	file: File;
	uploadedId: string | null;
	uploading: boolean;
	error: boolean;
}

@Component({
	selector: 'ets-refund-chat',
	standalone: true,
	imports: [CommonModule, FormsModule, ButtonModule, TooltipModule],
	templateUrl: './refund-chat.component.html',
	styleUrl: './refund-chat.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RefundChatComponent implements OnInit, AfterViewChecked, OnDestroy {
	private static readonly CHAT_REFRESH_INTERVAL_MS = 10_000;
	private readonly apollo = inject(Apollo);
	private readonly uploadService = inject(PhotoUploadService);
	private readonly authService = inject(AuthenticationService);

	readonly refundRequestId = input.required<RefundRequestId>();
	readonly mode = input<RefundChatViewerMode>('client');
	/** true — клиентский draft: чат ещё не открыт, показываем заглушку */
	readonly draftMode = input<boolean>(false);
	/** true — заявка закрыта, отправка заблокирована */
	readonly locked = input<boolean>(false);
	readonly draftAttachmentGroups = input<DraftChatAttachmentGroup[]>([]);
	readonly draftAttachmentsState = input<Record<string, DraftChatAttachmentEntry[]>>({});
	readonly draftAttachmentAccept = input('image/*,.pdf,.doc,.docx,.xls,.xlsx,.zip,.rar,.txt');
	readonly draftSubmitLoading = input(false);
	readonly draftSubmitError = input<string | null>(null);
	readonly draftDownloadDocumentsLoading = input(false);
	readonly draftDownloadDocumentsError = input<string | null>(null);

	readonly draftFilesSelected = output<{ groupKey: string; event: Event }>();
	readonly draftDownloadDocumentsRequested = output<void>();
	readonly draftAttachmentRemoved = output<{ groupKey: string; localId: string }>();
	readonly draftSubmitRequested = output<void>();

	readonly messages = signal<RefundChatMessage[]>([]);
	readonly loading = signal(true);
	readonly error = signal<string | null>(null);
	readonly sending = signal(false);
	readonly sendError = signal<string | null>(null);
	readonly zipDownloading = signal(false);
	readonly zipDownloadError = signal<string | null>(null);

	readonly pendingFiles = signal<PendingFile[]>([]);

	/** Вложения только в сообщениях клиента (для архива на бэке). */
	readonly hasCustomerChatAttachments = computed(() =>
		this.messages().some(
			m =>
				m.isClient &&
				((m.files?.length ?? 0) > 0 ||
					(m.fileIds?.length ?? 0) > 0 ||
					(m.attachments?.length ?? 0) > 0),
		),
	);

	readonly draftHasAnyAttachments = computed(() =>
		this.draftAttachmentGroups().some(group => {
			const entries = this.draftAttachmentsState()[group.key] ?? [];
			return entries.length > 0;
		}),
	);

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
			const result = await this.uploadService.uploadFile(entry.file, REFUND_SITE_FILE_UPLOAD_FOLDER);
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

	downloadCustomerChatAttachmentsZip(): void {
		if (this.mode() !== 'manager' || this.zipDownloading()) {
			return;
		}
		const id = this.refundRequestId();
		const base = (environment.apiUrl ?? '').replace(/\/$/, '');
		const url = `${base}/refund/chat/${id}/customer-attachments-zip`;
		const rawToken = this.authService.getAccessToken();
		const token = rawToken?.replace(/^"|"$/g, '') ?? '';

		this.zipDownloading.set(true);
		this.zipDownloadError.set(null);

		fetch(url, {
			headers: token ? { Authorization: `Bearer ${token}` } : {},
			credentials: 'include',
		})
			.then(r => {
				if (r.status === 404) {
					throw new Error('Нет вложений от клиента в переписке');
				}
				if (!r.ok) {
					throw new Error('Не удалось скачать архив');
				}
				return r.blob();
			})
			.then(blob => {
				const objectUrl = URL.createObjectURL(blob);
				const a = document.createElement('a');
				a.href = objectUrl;
				a.download = 'Вложения_клиента_чат.zip';
				a.click();
				URL.revokeObjectURL(objectUrl);
			})
			.catch((e: unknown) => {
				this.zipDownloadError.set(e instanceof Error ? e.message : 'Ошибка загрузки');
			})
			.finally(() => {
				this.zipDownloading.set(false);
			});
	}
}
