import { CommonModule } from '@angular/common';
import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	computed,
	ElementRef,
	HostListener,
	inject,
	NgZone,
	OnDestroy,
	OnInit,
	signal,
	viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { DrawerModule } from 'primeng/drawer';
import {
	DEFAULT_POSTS,
	HALF_WORKDAY_SLOTS,
	HOURS_PER_DAY,
	POSTS_GANTT_DAYS_BEFORE_TODAY,
	POSTS_GANTT_VISIBLE_DAY_COUNT,
	RESERVATION_CHECK_INTERVAL_MS,
	START_HOUR,
} from './sto-posts-gantt.constants';
import {
	applyJobDrop,
	buildJobTooltip,
	buildKanbanStripBlueReservedBackground,
	buildKanbanStripYellowReservedBackground,
	buildReservedBlockBackground,
	buildStagePreview,
	buildStageTooltip,
	canPlaceStage,
	canDropJob,
	canResizeStage,
	commitStagePreview,
	compareJobs,
	createCalendarDaysFromDate,
	createJobId,
	createStage,
	expireReservations,
	formatDateTimeLabel,
	findRepairPlacementAfter,
	findDiagnosticRepairChainForPost,
	findDiagnosticRepairChainsAllPostsSortedByRepairEnd,
	getFirstPlannableSlotIndex,
	getRepairPlanningSearchStartSlot,
	formatHour,
	formatPlacement,
	formatWindow,
	getColor,
	getDayLoadText,
	getDaySummary,
	getJob,
	getJobStatus,
	getPostName,
	getNextColorId,
	getOccupyingEntry,
	getReservationCountdown,
	getSlotStartDate,
	getStageCaption,
	handleJobAction,
	hexToRgba,
	isLockedStage,
	kanbanJobDraggableToGantt,
	localDateKey,
	normalizeRepairApprovalTimer,
	slotToMeta,
	type StageInteractionState,
} from './sto-posts-gantt.logic';
import {
	buildOperatorBoardProjection,
	type OperatorActionId,
} from './sto-operator-board.projection';
import { REPAIR_KANBAN_COLUMNS } from './sto-repair-kanban.columns';
import { StoRepairBoardService } from './sto-repair-board.service';
import type { GanttModel, Job, PostDef, Stage, StageEntry } from './sto-posts-gantt.types';

interface QuickNearestPostRow {
	postId: string;
	postName: string;
	diagnosticLine: string;
	repairLine: string;
	missingChain: boolean;
}

interface RepairPlanRow {
	postId: string;
	postName: string;
	repairLine: string;
	missingPlacement: boolean;
	placementStartSlot: number | null;
	placementActualDuration: number | null;
}

type StageFormAction = 'mark-warehouse-in' | 'mark-delivered-to-repair' | 'mark-warehouse-return';

interface BlockLayout {
	trackId: string;
	entry: StageEntry;
	left: number;
	top: number;
	width: number;
	background: string;
	done: boolean;
	reserved: boolean;
	dragging: boolean;
	resizing: boolean;
	reserveTimer: { label: string; tone: '' | 'warn' | 'danger' } | null;
}

type InteractionInternal = StageInteractionState & { pointerId: number };

@Component({
	selector: 'ets-sto-posts-gantt-demo',
	standalone: true,
	imports: [CommonModule, FormsModule, DrawerModule],
	templateUrl: './sto-posts-gantt-demo.component.html',
	styleUrl: './sto-posts-gantt-demo.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StoPostsGanttDemoComponent implements OnInit, AfterViewInit, OnDestroy {
	private readonly sanitizer = inject(DomSanitizer);
	private readonly ngZone = inject(NgZone);
	private readonly stoRepairBoardService = inject(StoRepairBoardService);

	readonly gridRoot = viewChild<ElementRef<HTMLElement>>('gridRoot');
	readonly boardScroll = viewChild<ElementRef<HTMLElement>>('boardScroll');

	readonly HOURS_PER_DAY = HOURS_PER_DAY;
	readonly halfWorkdaySlots = HALF_WORKDAY_SLOTS;
	readonly quickArrivalHourOptions = Array.from(
		{ length: HOURS_PER_DAY },
		(_, i) => START_HOUR + i,
	);

	readonly model: GanttModel = (() => {
		const startDate = new Date();
		startDate.setHours(0, 0, 0, 0);
		startDate.setDate(startDate.getDate() - POSTS_GANTT_DAYS_BEFORE_TODAY);
		const days = createCalendarDaysFromDate(startDate, POSTS_GANTT_VISIBLE_DAY_COUNT);
		return {
			posts: [...DEFAULT_POSTS],
			days,
			jobs: [],
			allowCrossPostRepair: false,
		};
	})();

	private readonly refreshTick = signal(0);

	readonly slotRange = computed(() => {
		this.refreshTick();
		return Array.from({ length: this.model.days.length * HOURS_PER_DAY }, (_, i) => i);
	});

	readonly totalSlots = this.model.days.length * HOURS_PER_DAY;

	readonly draggedJobId = signal<string | null>(null);
	readonly dropHover = signal<{ postId: string; slotIndex: number } | null>(null);

	readonly interaction = signal<InteractionInternal | null>(null);

	readonly blockLayouts = signal<BlockLayout[]>([]);

	readonly tooltipVisible = signal(false);
	readonly tooltipX = signal(16);
	readonly tooltipY = signal(16);
	readonly tooltipSafeHtml = signal<SafeHtml | null>(null);

	readonly quickModalOpen = signal(false);
	readonly quickModalTitle = signal('');
	quickName = '';
	quickNameplate = '';
	quickPlannedPickupDate = '';
	quickSelectedPostId = DEFAULT_POSTS[0]?.id ?? 'post-1';
	quickDuration = '4';
	quickFastAgreement = false;
	quickArrivalDate = '';
	quickArrivalHour = String(START_HOUR);
	readonly quickNearestPostRows = signal<QuickNearestPostRow[]>([]);
	readonly quickCanConfirmCreate = signal(false);
	readonly repairPlanModalOpen = signal(false);
	readonly repairPlanModalTitle = signal('');
	readonly repairPlanJobId = signal<string | null>(null);
	repairPlanSelectedPostId = '';
	readonly repairPlanHintSafeHtml = signal<SafeHtml | null>(null);
	readonly repairPlanHintWarn = signal(false);
	readonly repairPlanRows = signal<RepairPlanRow[]>([]);
	readonly repairPlanCanConfirm = signal(false);
	readonly stageFormModalOpen = signal(false);
	readonly stageFormTitle = signal('');
	readonly stageFormJobId = signal<string | null>(null);
	stageFormAction: StageFormAction | null = null;
	stageFormDateLabel = '';
	stageFormDriverLabel = '';
	stageFormDate = '';
	stageFormDriverName = '';
	/** Только для `mark-delivered-to-repair`: склад и ремзона в одной форме. */
	stageFormWarehouseDate = '';
	stageFormWarehouseDriverName = '';
	stageFormRepairDate = '';
	stageFormRepairDriverName = '';
	readonly currentTimeMs = signal(Date.now());
	readonly detailDrawerJobId = signal<string | null>(null);
	readonly selectedJobForDrawer = computed(() => {
		const jobId = this.detailDrawerJobId();
		return jobId ? this.model.jobs.find(job => job.id === jobId) ?? null : null;
	});
	readonly detailDrawerVisible = computed(() => this.selectedJobForDrawer() !== null);

	readonly nowLineLeftPx = signal<number | null>(null);
	readonly hoveredJobId = signal<string | null>(null);

	private initialTodayScrollDone = false;
	private nowLineIntervalId: number | null = null;
	private boardSyncChain: Promise<void> = Promise.resolve();

	ngOnInit(): void {
		void this.loadBoard().catch(error => console.error('Failed to load STO board', error));
		this.ngZone.runOutsideAngular(() => {
			window.setInterval(() => {
				this.ngZone.run(() => {
					this.setCurrentTimeMs(this.currentTimeMs() + 60_000);
				});
			}, RESERVATION_CHECK_INTERVAL_MS);
		});
	}

	ngAfterViewInit(): void {
		this.scheduleLayout();
	}

	ngOnDestroy(): void {
		if (this.nowLineIntervalId != null) {
			window.clearInterval(this.nowLineIntervalId);
		}
	}

	private async loadBoard(): Promise<void> {
		const board = await this.stoRepairBoardService.loadBoard();
		this.model.posts = board.posts;
		this.model.jobs = board.jobs;
		this.model.allowCrossPostRepair = board.allowCrossPostRepair;
		this.model.jobs.forEach((job: Job) => normalizeRepairApprovalTimer(job, this.model));

		if (!this.model.posts.some((post: PostDef) => post.id === this.quickSelectedPostId)) {
			this.quickSelectedPostId = this.model.posts[0]?.id ?? this.quickSelectedPostId;
		}
		if (
			this.detailDrawerJobId() != null &&
			!this.model.jobs.some(job => job.id === this.detailDrawerJobId())
		) {
			this.detailDrawerJobId.set(null);
		}

		this.touch();
	}

	private cloneJob(job: Job): Job {
		return {
			...job,
			stageDiagnostic: job.stageDiagnostic ? { ...job.stageDiagnostic } : null,
			stageRepair: job.stageRepair ? { ...job.stageRepair } : null,
		};
	}

	private queueBoardSync(): void {
		this.model.jobs.forEach((job: Job) => normalizeRepairApprovalTimer(job, this.model));
		const jobsSnapshot = this.model.jobs.map(job => this.cloneJob(job));

		this.boardSyncChain = this.boardSyncChain
			.then(() => this.stoRepairBoardService.saveJobs(jobsSnapshot))
			.catch(async error => {
				console.error('Failed to sync STO board', error);
				try {
					await this.loadBoard();
				} catch (reloadError) {
					console.error('Failed to reload STO board after sync error', reloadError);
				}
			});
	}

	private touch(): void {
		this.refreshTick.update(v => v + 1);
		this.scheduleLayout();
	}

	private scheduleLayout(): void {
		queueMicrotask(() => {
			requestAnimationFrame(() => {
				this.layoutBlocks();
				requestAnimationFrame(() => this.syncNowLineAndScroll());
			});
		});
	}

	private setCurrentTimeMs(nextNowMs: number): void {
		this.currentTimeMs.set(nextNowMs);
		const didExpireReservation = expireReservations(this.model, nextNowMs);
		if (didExpireReservation) {
			this.queueBoardSync();
		}
		this.touch();
	}

	private currentTimeFromFractionalSlotIndex(fractionalSlotIndex: number): Date | null {
		const total = this.model.days.length * HOURS_PER_DAY;
		const clamped = Math.max(0, Math.min(total, fractionalSlotIndex));
		if (clamped >= total) {
			const lastBoundary = getSlotStartDate(total, this.model);
			if (lastBoundary) {
				return lastBoundary;
			}
			const lastSlot = getSlotStartDate(Math.max(0, total - 1), this.model);
			return lastSlot ? new Date(lastSlot.getTime() + 60 * 60 * 1000) : null;
		}
		const dayIndex = Math.floor(clamped / HOURS_PER_DAY);
		const hourOffset = clamped - dayIndex * HOURS_PER_DAY;
		const dayKey = this.model.days[dayIndex]?.dateKey;
		const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey ?? '');
		if (!m) {
			return null;
		}
		const totalMinutes = Math.max(0, Math.min(HOURS_PER_DAY * 60, Math.round(hourOffset * 60)));
		const minutesFromStart = Math.min(totalMinutes, HOURS_PER_DAY * 60 - 1);
		return new Date(
			Number(m[1]),
			Number(m[2]) - 1,
			Number(m[3]),
			START_HOUR + Math.floor(minutesFromStart / 60),
			minutesFromStart % 60,
			0,
			0,
		);
	}

	private updateCurrentTimeFromClientX(clientX: number): void {
		const grid = this.gridRoot()?.nativeElement;
		const firstPostId = this.model.posts[0]?.id;
		if (!grid || !firstPostId) {
			return;
		}
		const firstCell = grid.querySelector<HTMLElement>(
			`[data-slot-post="${firstPostId}"][data-slot-i="0"]`,
		);
		const secondCell = grid.querySelector<HTMLElement>(
			`[data-slot-post="${firstPostId}"][data-slot-i="1"]`,
		);
		if (!firstCell || !secondCell) {
			return;
		}
		const slotWidth =
			secondCell.getBoundingClientRect().left - firstCell.getBoundingClientRect().left;
		if (slotWidth <= 0) {
			return;
		}
		const fractionalSlotIndex = (clientX - firstCell.getBoundingClientRect().left) / slotWidth;
		const nextDate = this.currentTimeFromFractionalSlotIndex(fractionalSlotIndex);
		if (!nextDate) {
			return;
		}
		this.setCurrentTimeMs(nextDate.getTime());
		this.showTooltip(`Текущее время: ${formatDateTimeLabel(nextDate)}`, clientX, 32);
	}

	onNowLinePointerDown(event: PointerEvent): void {
		event.preventDefault();
		const pointerId = event.pointerId;
		this.updateCurrentTimeFromClientX(event.clientX);
		const onMove = (ev: PointerEvent): void => {
			if (ev.pointerId !== pointerId) {
				return;
			}
			this.updateCurrentTimeFromClientX(ev.clientX);
		};
		const onUp = (ev: PointerEvent): void => {
			if (ev.pointerId !== pointerId) {
				return;
			}
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerup', onUp);
			this.hideTooltip();
		};
		window.addEventListener('pointermove', onMove);
		window.addEventListener('pointerup', onUp);
	}

	private syncNowLineAndScroll(): void {
		const grid = this.gridRoot()?.nativeElement;
		if (!grid) {
			return;
		}

		const firstPostId = this.model.posts[0]?.id;
		if (!firstPostId) {
			this.nowLineLeftPx.set(null);
			return;
		}

		const cell0 = grid.querySelector<HTMLElement>(
			`[data-slot-post="${firstPostId}"][data-slot-i="0"]`,
		);
		const cell1 = grid.querySelector<HTMLElement>(
			`[data-slot-post="${firstPostId}"][data-slot-i="1"]`,
		);
		const rowLabel = grid.querySelector<HTMLElement>('.sto-row-label');
		if (!cell0 || !cell1 || !rowLabel) {
			this.nowLineLeftPx.set(null);
			return;
		}

		const slotWidth = cell1.getBoundingClientRect().left - cell0.getBoundingClientRect().left;
		if (slotWidth <= 0) {
			return;
		}

		const rowLabelWidth = rowLabel.getBoundingClientRect().width;
		const now = this.currentTimeDate();
		const todayKey = localDateKey(now);
		const dayIndex = this.model.days.findIndex(
			(d: GanttModel['days'][number]) => d.dateKey === todayKey,
		);
		if (dayIndex < 0) {
			this.nowLineLeftPx.set(null);
			this.initialTodayScrollDone = true;
			return;
		}

		const dayDecimal = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
		let hoursFromChartStart = dayDecimal - START_HOUR;
		if (hoursFromChartStart < 0) {
			hoursFromChartStart = 0;
		}
		if (hoursFromChartStart > HOURS_PER_DAY) {
			hoursFromChartStart = HOURS_PER_DAY;
		}

		const fractionalSlotIndex = dayIndex * HOURS_PER_DAY + hoursFromChartStart;
		this.nowLineLeftPx.set(rowLabelWidth + fractionalSlotIndex * slotWidth);

		this.initialTodayScrollDone = true;
	}

	readonly kanbanColumnsWithJobs = computed(() => {
		this.refreshTick();
		return REPAIR_KANBAN_COLUMNS.map(col => ({
			...col,
			jobs: this.model.jobs
				.filter((j: Job) => j.repairKanbanColumnId === col.id)
				.sort(compareJobs),
		}));
	});

	readonly operatorBoard = computed(() => {
		this.refreshTick();
		return buildOperatorBoardProjection(this.model, this.currentTimeDate());
	});

	private currentTimeDate(): Date {
		return new Date(this.currentTimeMs());
	}

	dayHeadColumn(dayIndex: number): string {
		const start = 2 + dayIndex * HOURS_PER_DAY;
		return `${start} / span ${HOURS_PER_DAY}`;
	}

	hourLabel(slotIndex: number): string {
		const meta = slotToMeta(slotIndex, this.model);
		if (!meta) {
			return '';
		}
		const hour = 9 + meta.hourOffset;
		return `${String(hour).padStart(2, '0')}:00`;
	}

	isDayEndSlot(slotIndex: number): boolean {
		const meta = slotToMeta(slotIndex, this.model);
		return meta ? meta.hourOffset === HOURS_PER_DAY - 1 : false;
	}

	dayLoadText(dayIndex: number): string {
		return getDayLoadText(dayIndex, this.model);
	}

	slotOccupied(postId: string, slotIndex: number): boolean {
		return getOccupyingEntry(postId, slotIndex, this.model) !== null;
	}

	slotDropAllowed(postId: string, slotIndex: number): boolean {
		const dragId = this.draggedJobId();
		if (!dragId || this.interaction()) {
			return false;
		}
		const job = getJob(this.model, dragId);
		return canDropJob(job, postId, slotIndex, this.model);
	}

	slotDropActive(postId: string, slotIndex: number): boolean {
		const h = this.dropHover();
		return h !== null && h.postId === postId && h.slotIndex === slotIndex;
	}

	slotResizePreview(postId: string, slotIndex: number): boolean {
		const intr = this.interaction();
		if (!intr?.preview.valid) {
			return false;
		}
		const { postId: pp, startSlot, duration } = intr.preview;
		if (pp !== postId) {
			return false;
		}
		return slotIndex >= startSlot && slotIndex < startSlot + duration;
	}

	slotBlocked(postId: string, slotIndex: number): boolean {
		const intr = this.interaction();
		if (!intr || intr.preview.valid) {
			return false;
		}
		const { postId: pp, startSlot, duration } = intr.preview;
		if (pp !== postId) {
			return false;
		}
		return slotIndex >= startSlot && slotIndex < startSlot + duration;
	}

	colorFor(colorId: string): string {
		return getColor(colorId);
	}

	isKanbanRefusal(job: Job): boolean {
		return job.repairKanbanColumnId === 'repair-refusal';
	}

	kanbanCardDraggable(job: Job): boolean {
		return kanbanJobDraggableToGantt(job);
	}

	reservationCountdown(job: Job) {
		return getReservationCountdown(job, this.currentTimeMs());
	}

	repairReserveTimerActive(job: Job): boolean {
		return Boolean(
			job.repairApprovalExpiresAt != null &&
				(job.stageDiagnostic?.status === 'done' || job.diagnosticDone),
		);
	}

	kanbanStripRepairReservedBackground(job: Job): string | null {
		if (this.isKanbanRefusal(job) || job.stageRepair?.status !== 'reserved') {
			return null;
		}
		return this.repairReserveTimerActive(job)
			? buildKanbanStripYellowReservedBackground()
			: buildKanbanStripBlueReservedBackground();
	}

	kanbanStripAriaLabel(job: Job): string {
		const prefix = job.repairKanbanColumnId === 'repair-refusal' ? 'Отказ от ремонта. ' : '';
		const d = job.stageDiagnostic
			? `Дефектовка ${job.stageDiagnostic.status === 'done' ? 'сделана' : 'запланирована'}, ${this.formatWindowFor(job.stageDiagnostic)}`
			: 'Дефектовка не запланирована';
		if (!job.stageRepair) {
			const cd = getReservationCountdown(job, this.currentTimeMs());
			const tail = cd ? ` Согласование: ${cd.label}.` : ' Ремонт в графике не стоит.';
			return `${prefix}${d}.${tail}`;
		}
		const r =
			job.stageRepair.status === 'reserved'
				? `ремонт в резерве, ${this.formatWindowFor(job.stageRepair)}`
				: job.stageRepair.status === 'confirmed'
					? `ремонт в плане, ${this.formatWindowFor(job.stageRepair)}`
					: `ремонт выполнен, ${this.formatWindowFor(job.stageRepair)}`;
		return `${prefix}${d}. ${r}.`;
	}

	formatWindowFor(stage: Stage): string {
		return formatWindow(stage, this.model);
	}

	stageCaptionUi(stage: Stage): string {
		return getStageCaption(stage);
	}

	canResizeStageUi(stage: Stage): boolean {
		return canResizeStage(stage);
	}

	jobColorById(jobId: string): string {
		return getColor(getJob(this.model, jobId)?.colorId ?? 'indigo');
	}

	openJobDrawer(jobId: string): void {
		if (!this.model.jobs.some(job => job.id === jobId)) {
			return;
		}
		this.detailDrawerJobId.set(jobId);
	}

	onDetailDrawerVisibleChange(visible: boolean): void {
		if (!visible) {
			this.detailDrawerJobId.set(null);
		}
	}

	jobStatusLabel(job: Job): string {
		return getJobStatus(job).label;
	}

	kanbanColumnLabel(columnId: Job['repairKanbanColumnId']): string {
		return REPAIR_KANBAN_COLUMNS.find(column => column.id === columnId)?.title ?? columnId;
	}

	formatOptionalDateTime(value?: number | null): string {
		return value != null ? formatDateTimeLabel(new Date(value)) : '—';
	}

	formatOptionalDate(value?: number | null): string {
		return value != null ? localDateKey(new Date(value)) : '—';
	}

	formatText(value?: string | null): string {
		return value?.trim() || '—';
	}

	formatStagePlacement(stage: Stage | null): string {
		if (!stage) {
			return '—';
		}
		return `${getPostName(this.model, stage.postId)} • ${formatWindow(stage, this.model)}`;
	}

	formatStageStatus(stage: Stage | null): string {
		if (!stage) {
			return '—';
		}
		switch (stage.status) {
			case 'planned':
				return 'Запланирован';
			case 'done':
				return 'Выполнен';
			case 'reserved':
				return 'В резерве';
			case 'confirmed':
				return 'Подтвержден';
			default:
				return stage.status;
		}
	}

	blockBackgroundFor(colorId: string, status: Stage['status'], highlighted: boolean): string {
		if (highlighted) {
			return status === 'reserved'
				? buildReservedBlockBackground(colorId)
				: getColor(colorId);
		}
		const neutral = '#94a3b8';
		if (status === 'reserved') {
			return `repeating-linear-gradient(135deg, ${hexToRgba(neutral, 0.92)} 0, ${hexToRgba(neutral, 0.92)} 8px, ${hexToRgba(neutral, 0.62)} 8px, ${hexToRgba(neutral, 0.62)} 16px)`;
		}
		return `linear-gradient(180deg, ${hexToRgba(neutral, 0.92)} 0%, ${hexToRgba(neutral, 0.82)} 100%)`;
	}

	jobActions(job: Job): { label: string; action: string; variant?: 'danger' }[] {
		const status = getJobStatus(job).code;
		const actions: { label: string; action: string; variant?: 'danger' }[] = [];

		/* Пока разбор не завершён — всегда показываем кнопку, даже если ремонт уже в резерве (статус тогда `repair-reserved`). */
		if (job.stageDiagnostic?.status === 'planned') {
			actions.push({ label: 'Дефектовка сделана', action: 'finish-diagnostic' });
		}

		/* Подтверждение резерва — только после дефектовки, чтобы не обходить запуск таймера. */
		if (status === 'repair-reserved' && job.stageDiagnostic?.status === 'done') {
			actions.push({ label: 'Подтвердить', action: 'confirm-repair' });
			actions.push({ label: 'Снять ремонт', action: 'cancel-repair', variant: 'danger' });
		}

		if (status === 'repair-confirmed') {
			actions.push({ label: 'Ремонт сделан', action: 'finish-repair' });
			actions.push({ label: 'Отказ от ремонта', action: 'cancel-repair', variant: 'danger' });
		}

		if (status === 'needs-replan' && !job.stageDiagnostic) {
			actions.push({ label: 'Сбросить флаг', action: 'clear-replan', variant: 'danger' });
		}

		return actions;
	}

	runJobAction(jobId: string, action: string): void {
		handleJobAction(this.model, jobId, action, {
			now: this.currentTimeDate(),
			nowMs: this.currentTimeMs(),
		});
		const job = getJob(this.model, jobId);
		if (job) {
			this.syncWorkflowAfterJobAction(job, action);
		}
		this.touch();
		this.queueBoardSync();
	}

	private openStageForm(job: Job, action: StageFormAction): void {
		this.stageFormAction = action;
		this.stageFormJobId.set(job.id);

		if (action === 'mark-warehouse-in') {
			this.stageFormTitle.set(`Поступление на склад: ${job.name}`);
			this.stageFormDateLabel = 'Дата поступления на склад';
			this.stageFormDriverLabel = 'Водитель';
			this.stageFormDate = this.formatDateInput(job.warehouseReceivedAt);
			this.stageFormDriverName = job.warehouseDriverName ?? '';
		} else if (action === 'mark-delivered-to-repair') {
			this.stageFormTitle.set(`Доставка на СТО: ${job.name}`);
			this.stageFormDateLabel = '';
			this.stageFormDriverLabel = '';
			this.stageFormDate = '';
			this.stageFormDriverName = '';
			this.stageFormWarehouseDate = this.formatDateInput(job.warehouseReceivedAt);
			this.stageFormWarehouseDriverName = job.warehouseDriverName ?? '';
			this.stageFormRepairDate = this.formatDateInput(job.repairDispatchedAt);
			this.stageFormRepairDriverName = job.repairDriverName ?? '';
		} else {
			this.stageFormTitle.set(`Возврат на склад: ${job.name}`);
			this.stageFormDateLabel = 'Дата возвращения на склад';
			this.stageFormDriverLabel = 'Водитель (возвращение на склад)';
			this.stageFormDate = this.formatDateInput(job.returnedToWarehouseAt);
			this.stageFormDriverName = job.returnDriverName ?? '';
		}

		this.stageFormModalOpen.set(true);
	}

	closeStageForm(): void {
		this.stageFormModalOpen.set(false);
		this.stageFormTitle.set('');
		this.stageFormJobId.set(null);
		this.stageFormAction = null;
		this.stageFormDateLabel = '';
		this.stageFormDriverLabel = '';
		this.stageFormDate = '';
		this.stageFormDriverName = '';
		this.stageFormWarehouseDate = '';
		this.stageFormWarehouseDriverName = '';
		this.stageFormRepairDate = '';
		this.stageFormRepairDriverName = '';
	}

	onStageFormBackdrop(event: MouseEvent): void {
		if (event.target === event.currentTarget) {
			this.closeStageForm();
		}
	}

	onStageFormSubmit(event: Event): void {
		event.preventDefault();
		const jobId = this.stageFormJobId();
		const action = this.stageFormAction;
		const job = jobId ? getJob(this.model, jobId) : undefined;
		if (!job || !action) {
			return;
		}

		if (action === 'mark-delivered-to-repair') {
			if (
				!this.stageFormWarehouseDate ||
				!this.stageFormWarehouseDriverName.trim() ||
				!this.stageFormRepairDate ||
				!this.stageFormRepairDriverName.trim()
			) {
				return;
			}
			const warehouseMs = this.parseDateInput(this.stageFormWarehouseDate);
			const repairMs = this.parseDateInput(this.stageFormRepairDate);
			if (warehouseMs == null || repairMs == null) {
				return;
			}
			job.warehouseReceivedAt = warehouseMs;
			job.warehouseDriverName = this.stageFormWarehouseDriverName.trim();
			job.repairDispatchedAt = repairMs;
			job.repairDriverName = this.stageFormRepairDriverName.trim();
			job.repairKanbanColumnId = 'delivery-to-repair';
			this.closeStageForm();
			this.touch();
			this.queueBoardSync();
			return;
		}

		if (!this.stageFormDate || !this.stageFormDriverName.trim()) {
			return;
		}

		const dateMs = this.parseDateInput(this.stageFormDate);
		const driverName = this.stageFormDriverName.trim();
		if (dateMs == null) {
			return;
		}

		if (action === 'mark-warehouse-in') {
			job.warehouseReceivedAt = dateMs;
			job.warehouseDriverName = driverName;
			job.repairKanbanColumnId = 'warehouse-in';
		} else if (action === 'mark-warehouse-return') {
			job.returnedToWarehouseAt = dateMs;
			job.returnDriverName = driverName;
			job.repairKanbanColumnId = 'warehouse-return';
		}

		this.closeStageForm();
		this.touch();
		this.queueBoardSync();
	}

	runOperatorAction(jobId: string, action: OperatorActionId): void {
		const job = getJob(this.model, jobId);
		if (!job) {
			return;
		}

		switch (action) {
			case 'confirm-diagnostic-complete':
				this.runJobAction(jobId, 'finish-diagnostic');
				return;
			case 'confirm-repair-plan':
				this.runJobAction(jobId, 'confirm-repair');
				return;
			case 'release-repair-reservation':
				this.runJobAction(jobId, 'release-repair-reservation');
				return;
			case 'confirm-repair-complete':
				this.runJobAction(jobId, 'finish-repair');
				return;
			case 'cancel-repair':
				this.runJobAction(jobId, 'cancel-repair');
				return;
			case 'delete-job':
				this.requestDeleteJob(jobId);
				return;
			case 'mark-warehouse-in':
				this.openStageForm(job, 'mark-warehouse-in');
				return;
			case 'mark-delivered-to-repair':
				this.openStageForm(job, 'mark-delivered-to-repair');
				return;
			case 'mark-warehouse-return':
				this.openStageForm(job, 'mark-warehouse-return');
				return;
			case 'mark-delivered-to-client':
				job.repairKanbanColumnId = 'delivered-to-client';
				break;
			case 'extend-diagnostic':
				this.extendStageDuration(job, 'stageDiagnostic');
				break;
			case 'extend-repair':
				this.extendStageDuration(job, 'stageRepair');
				break;
			case 'schedule-repair':
			case 'replan-repair':
				this.openRepairPlanModal(job);
				return;
		}

		this.touch();
		this.queueBoardSync();
	}

	requestDeleteJob(jobId: string): void {
		void this.deleteJobQueued(jobId);
	}

	private async deleteJobQueued(jobId: string): Promise<void> {
		const job = getJob(this.model, jobId);
		if (!job) {
			return;
		}

		if (!window.confirm(`Удалить заявку "${job.name}"?`)) {
			return;
		}

		this.model.jobs = this.model.jobs.filter((item: Job) => item.id !== jobId);
		if (this.repairPlanJobId() === jobId) {
			this.closeRepairPlanModal();
		}
		this.touch();

		this.boardSyncChain = this.boardSyncChain
			.then(async () => {
				const deleted = await this.stoRepairBoardService.deleteJob(jobId);
				if (!deleted) {
					await this.loadBoard();
				}
			})
			.catch(async error => {
				console.error('Failed to delete STO job', error);
				try {
					await this.loadBoard();
				} catch (reloadError) {
					console.error('Failed to reload STO board after delete error', reloadError);
				}
			});
	}

	private async deleteJob(jobId: string): Promise<void> {
		const job = getJob(this.model, jobId);
		if (!job) {
			return;
		}

		if (!window.confirm(`Удалить заявку "${job.name}"?`)) {
			return;
		}

		const deleted = await this.stoRepairBoardService.deleteJob(jobId);
		if (!deleted) {
			await this.loadBoard();
			return;
		}

		this.model.jobs = this.model.jobs.filter((item: Job) => item.id !== jobId);
		if (this.repairPlanJobId() === jobId) {
			this.closeRepairPlanModal();
		}
		this.touch();
	}

	private syncWorkflowAfterJobAction(job: Job, action: string): void {
		if (action === 'finish-diagnostic') {
			job.repairKanbanColumnId = 'approval';
			return;
		}

		if (action === 'confirm-repair') {
			job.repairKanbanColumnId = 'repair';
			return;
		}

		if (action === 'finish-repair') {
			job.repairKanbanColumnId = 'repair';
			return;
		}

		if (action === 'release-repair-reservation') {
			job.repairKanbanColumnId = 'approval';
			return;
		}

		if (action === 'cancel-repair') {
			job.repairKanbanColumnId = 'repair-refusal';
		}
	}

	private extendStageDuration(job: Job, stageKey: 'stageDiagnostic' | 'stageRepair'): void {
		const stage = job[stageKey];
		if (!stage) {
			return;
		}

		const nextDuration = stage.duration + 1;
		if (
			stageKey === 'stageDiagnostic' &&
			job.stageRepair &&
			stage.startSlot + nextDuration > job.stageRepair.startSlot
		) {
			alert('Нельзя продлить дефектовку: она пересечется с уже запланированным ремонтом.');
			return;
		}

		if (
			!canPlaceStage(
				job.id,
				stageKey,
				stage.postId,
				stage.startSlot,
				nextDuration,
				this.model,
			)
		) {
			alert('Нельзя продлить этап в этой позиции. Нужен перенос или перепланирование.');
			return;
		}

		stage.duration = nextDuration;
	}

	private replanRepair(job: Job): void {
		this.openRepairPlanModal(job);
	}

	private getRepairPlanPostIds(job: Job): string[] {
		if (!job.stageDiagnostic) {
			return [];
		}
		return this.model.allowCrossPostRepair
			? this.model.posts.map((post: PostDef) => post.id)
			: [job.stageDiagnostic.postId];
	}

	private buildRepairPlanRows(job: Job): RepairPlanRow[] {
		if (!job.stageDiagnostic) {
			return [];
		}
		const planningStartSlot = getRepairPlanningSearchStartSlot(
			job,
			this.model,
			this.currentTimeDate(),
			{ noLagBeforeRepairSlotSearch: true },
		);
		const searchModel: GanttModel = { ...this.model, allowCrossPostRepair: false };
		return this.getRepairPlanPostIds(job)
			.map((postId: string) => {
				const placement = findRepairPlacementAfter(
					postId,
					planningStartSlot,
					8,
					searchModel,
					{
						skipStartAtLastHourOfDay: true,
					},
				);
				return {
					postId,
					postName: getPostName(this.model, postId),
					repairLine: placement
						? formatPlacement(placement, 8, this.model, { omitPost: true })
						: '—',
					missingPlacement: placement == null,
					placementStartSlot: placement?.startSlot ?? null,
					placementActualDuration: placement?.actualDuration ?? null,
				};
			})
			.sort((left: RepairPlanRow, right: RepairPlanRow) => {
				if (left.missingPlacement !== right.missingPlacement) {
					return left.missingPlacement ? 1 : -1;
				}
				if (
					left.placementStartSlot != null &&
					right.placementStartSlot != null &&
					left.placementStartSlot !== right.placementStartSlot
				) {
					return left.placementStartSlot - right.placementStartSlot;
				}
				return left.postName.localeCompare(right.postName, 'ru');
			});
	}

	private getRepairPlanSelectedRow(): RepairPlanRow | null {
		return (
			this.repairPlanRows().find(
				(row: RepairPlanRow) => row.postId === this.repairPlanSelectedPostId,
			) ?? null
		);
	}

	openRepairPlanModal(job: Job): void {
		if (!job.stageDiagnostic || job.stageDiagnostic.status !== 'done') {
			alert('Запланировать ремонт можно только после завершенной дефектовки.');
			return;
		}
		this.repairPlanModalTitle.set(`Запланировать время ремонта: ${job.name}`);
		this.repairPlanJobId.set(job.id);
		this.repairPlanSelectedPostId = this.getRepairPlanPostIds(job)[0] ?? '';
		this.repairPlanModalOpen.set(true);
		this.syncRepairPlanPreview();
	}

	closeRepairPlanModal(): void {
		this.repairPlanModalOpen.set(false);
		this.repairPlanJobId.set(null);
		this.repairPlanSelectedPostId = '';
		this.repairPlanRows.set([]);
		this.repairPlanCanConfirm.set(false);
		this.repairPlanHintSafeHtml.set(null);
	}

	onRepairPlanBackdrop(event: MouseEvent): void {
		if (event.target === event.currentTarget) {
			this.closeRepairPlanModal();
		}
	}

	syncRepairPlanPreview(): void {
		const jobId = this.repairPlanJobId();
		const job = jobId ? getJob(this.model, jobId) : undefined;
		if (!job || !job.stageDiagnostic) {
			this.repairPlanRows.set([]);
			this.repairPlanCanConfirm.set(false);
			this.repairPlanHintWarn.set(true);
			this.repairPlanHintSafeHtml.set(
				this.sanitizer.bypassSecurityTrustHtml(
					'Заявка больше недоступна для перепланирования ремонта.',
				),
			);
			return;
		}

		const rows = this.buildRepairPlanRows(job);
		this.repairPlanRows.set(rows);
		if (!rows.length) {
			this.repairPlanCanConfirm.set(false);
			this.repairPlanHintWarn.set(true);
			this.repairPlanHintSafeHtml.set(
				this.sanitizer.bypassSecurityTrustHtml(
					'Для этой заявки нет доступных постов под планирование ремонта.',
				),
			);
			return;
		}

		if (!rows.some((row: RepairPlanRow) => row.postId === this.repairPlanSelectedPostId)) {
			this.repairPlanSelectedPostId = rows[0]?.postId ?? '';
		}

		const selectedRow = this.getRepairPlanSelectedRow();
		const canConfirm =
			selectedRow != null &&
			selectedRow.placementStartSlot != null &&
			selectedRow.placementActualDuration != null;
		this.repairPlanCanConfirm.set(canConfirm);

		if (!selectedRow || !canConfirm) {
			this.repairPlanHintWarn.set(true);
			this.repairPlanHintSafeHtml.set(
				this.sanitizer.bypassSecurityTrustHtml(
					'Свободное окно ремонта в текущем горизонте не найдено. Можно оставить заявку без слота или оформить отказ клиента.',
				),
			);
			return;
		}

		this.repairPlanHintWarn.set(false);
		this.repairPlanHintSafeHtml.set(
			this.sanitizer.bypassSecurityTrustHtml(
				`Точное время ремонта для «${job.name}»: ${selectedRow.repairLine}. После постановки заявка сразу перейдет в подтвержденный ремонт.`,
			),
		);
	}

	onRepairPlanSubmit(event: Event): void {
		event.preventDefault();
		const jobId = this.repairPlanJobId();
		const job = jobId ? getJob(this.model, jobId) : undefined;
		const selectedRow = this.getRepairPlanSelectedRow();
		if (
			!job ||
			!job.stageDiagnostic ||
			!selectedRow ||
			selectedRow.placementStartSlot == null ||
			selectedRow.placementActualDuration == null
		) {
			this.syncRepairPlanPreview();
			return;
		}

		job.stageRepair = createStage(
			'repair',
			'confirmed',
			selectedRow.postId,
			selectedRow.placementStartSlot,
			selectedRow.placementActualDuration,
		);
		job.repairReservedAt = undefined;
		job.repairConfirmedAt = this.currentTimeMs();
		job.repairApprovalExpiresAt = null;
		job.needsReplan = false;
		job.repairKanbanColumnId = 'repair';

		this.closeRepairPlanModal();
		this.touch();
		this.queueBoardSync();
	}

	onDayHeadEnter(event: MouseEvent, dayIndex: number): void {
		const day = this.model.days[dayIndex];
		const summary = getDaySummary(dayIndex, this.model);
		this.showTooltip(
			`${day.longLabel}<br>Занято: ${summary.busy} из ${summary.capacity} ч<br>Свободно под дефектовку: ${summary.freeDiagnostic}<br>Свободно под ремонт: ${summary.freeRepair}`,
			event.clientX,
			event.clientY,
		);
	}

	onJobDragStart(event: DragEvent, jobId: string): void {
		const job = getJob(this.model, jobId);
		if (!job || !kanbanJobDraggableToGantt(job)) {
			event.preventDefault();
			return;
		}
		this.draggedJobId.set(jobId);
		event.dataTransfer?.setData('text/plain', jobId);
		if (event.dataTransfer) {
			event.dataTransfer.effectAllowed = 'move';
		}
	}

	onJobDragEnd(): void {
		/* drop на сетке может прийти после dragend в части окружений — откладываем сброс id. */
		setTimeout(() => {
			this.draggedJobId.set(null);
			this.dropHover.set(null);
		}, 0);
	}

	onSlotDragEnter(event: DragEvent, postId: string, slotIndex: number): void {
		const dragId = this.draggedJobId();
		if (!dragId) {
			return;
		}
		event.preventDefault();
		const job = getJob(this.model, dragId);
		if (canDropJob(job, postId, slotIndex, this.model)) {
			this.dropHover.set({ postId, slotIndex });
		}
	}

	onSlotDragOver(event: DragEvent, postId: string, slotIndex: number): void {
		const dragId = this.draggedJobId();
		if (!dragId) {
			return;
		}
		const job = getJob(this.model, dragId);
		if (!canDropJob(job, postId, slotIndex, this.model)) {
			return;
		}
		event.preventDefault();
		this.dropHover.set({ postId, slotIndex });
	}

	onSlotDragLeave(event: DragEvent): void {
		const related = event.relatedTarget as Node | null;
		if (related && (event.currentTarget as HTMLElement).contains(related)) {
			return;
		}
		this.dropHover.set(null);
	}

	onSlotDrop(event: DragEvent, postId: string, slotIndex: number): void {
		event.preventDefault();
		this.dropHover.set(null);
		const dragId =
			this.draggedJobId() || (event.dataTransfer?.getData('text/plain') || '').trim() || null;
		const job = dragId ? getJob(this.model, dragId) : undefined;
		if (!job || !canDropJob(job, postId, slotIndex, this.model)) {
			return;
		}
		applyJobDrop(job, postId, slotIndex, this.model, this.currentTimeMs());
		this.draggedJobId.set(null);
		this.touch();
		this.queueBoardSync();
	}

	onSlotDblClick(postId: string, slotIndex: number): void {
		if (getOccupyingEntry(postId, slotIndex, this.model)) {
			return;
		}
		this.openBoardQuickModal(postId);
	}

	onSlotEnter(event: MouseEvent, postId: string, slotIndex: number): void {
		if (this.interaction()) {
			this.updateInteractionFromPoint(event.clientX, event.clientY);
			return;
		}
		const meta = slotToMeta(slotIndex, this.model);
		if (!meta) {
			return;
		}
		const occ = getOccupyingEntry(postId, slotIndex, this.model);
		const postName = this.model.posts.find((p: PostDef) => p.id === postId)?.name ?? postId;
		const dayLong = this.model.days[meta.dayIndex].longLabel;
		let text = `${postName}<br>${dayLong}, ${formatHour(meta.hourOffset)}<br>Свободно`;
		if (occ) {
			text =
				occ.stage.status === 'reserved'
					? `${postName}<br>${dayLong}, ${formatHour(meta.hourOffset)}<br>Резерв: ${occ.job.name}`
					: `${postName}<br>${dayLong}, ${formatHour(meta.hourOffset)}<br>Занято: ${occ.job.name}`;
		}
		this.showTooltip(text, event.clientX, event.clientY);
	}

	onSlotLeave(): void {
		if (!this.interaction()) {
			this.hideTooltip();
		}
	}

	onJobCardEnter(event: MouseEvent, job: Job): void {
		this.showTooltip(
			buildJobTooltip(job, this.model, this.currentTimeMs()),
			event.clientX,
			event.clientY,
		);
	}

	onOperatorCardEnter(jobId: string): void {
		this.hoveredJobId.set(jobId);
	}

	onOperatorCardLeave(): void {
		this.hoveredJobId.set(null);
	}

	onBlockEnter(event: MouseEvent, entry: StageEntry): void {
		if (this.interaction()) {
			return;
		}
		this.hoveredJobId.set(entry.job.id);
		this.showTooltip(
			buildStageTooltip(entry.job, entry.stage, this.model, this.currentTimeMs()),
			event.clientX,
			event.clientY,
		);
	}

	onBlockLeave(): void {
		this.hoveredJobId.set(null);
		if (!this.interaction()) {
			this.hideTooltip();
		}
	}

	onBlockPointerDown(event: PointerEvent, entry: StageEntry): void {
		const el = event.target as HTMLElement;
		const blockEl = event.currentTarget as HTMLElement;
		const handle = el.closest('.sto-resize-handle');
		const canResize = canResizeStage(entry.stage);
		if (handle && !canResize) {
			return;
		}

		let mode: 'move' | 'resize-left' | 'resize-right' = 'move';
		if (handle) {
			mode = handle.classList.contains('sto-left') ? 'resize-left' : 'resize-right';
		} else if (canResize) {
			const rect = blockEl.getBoundingClientRect();
			const edgeThreshold = Math.max(10, Math.min(16, rect.width * 0.18));
			if (event.clientX - rect.left <= edgeThreshold) {
				mode = 'resize-left';
			} else if (rect.right - event.clientX <= edgeThreshold) {
				mode = 'resize-right';
			}
		}

		if (mode === 'move' && isLockedStage(entry.stage)) {
			return;
		}
		event.preventDefault();
		event.stopPropagation();

		const blockRect = blockEl.getBoundingClientRect();
		const relativeX = Math.max(0, Math.min(blockRect.width, event.clientX - blockRect.left));
		const pointerSlotOffset =
			mode === 'move'
				? Math.max(
						0,
						Math.min(
							entry.stage.duration - 1,
							Math.floor(
								(relativeX / Math.max(blockRect.width, 1)) * entry.stage.duration,
							),
						),
					)
				: 0;

		const intr: InteractionInternal = {
			pointerId: event.pointerId,
			mode,
			jobId: entry.job.id,
			stageKey: entry.stageKey,
			pointerSlotOffset,
			original: {
				postId: entry.stage.postId,
				startSlot: entry.stage.startSlot,
				duration: entry.stage.duration,
			},
			preview: {
				postId: entry.stage.postId,
				startSlot: entry.stage.startSlot,
				duration: entry.stage.duration,
				valid: true,
			},
		};
		this.interaction.set(intr);
		this.hideTooltip();

		const onMove = (ev: PointerEvent): void => {
			if (ev.pointerId !== intr.pointerId) {
				return;
			}
			this.updateInteractionFromPoint(ev.clientX, ev.clientY);
		};
		const onUp = (ev: PointerEvent): void => {
			if (ev.pointerId !== intr.pointerId) {
				return;
			}
			window.removeEventListener('pointermove', onMove);
			window.removeEventListener('pointerup', onUp);
			const current = this.interaction();
			let didCommitPreview = false;
			if (current?.preview.valid) {
				commitStagePreview(current, this.model);
				didCommitPreview = true;
			}
			this.interaction.set(null);
			this.touch();
			if (didCommitPreview) {
				this.queueBoardSync();
			}
		};
		window.addEventListener('pointermove', onMove);
		window.addEventListener('pointerup', onUp);
		this.updateInteractionFromPoint(event.clientX, event.clientY);
		this.touch();
	}

	private updateInteractionFromPoint(clientX: number, clientY: number): void {
		const intr = this.interaction();
		if (!intr) {
			return;
		}

		const point = this.getSlotPointFromClient(clientX, clientY, intr);
		if (!point) {
			this.interaction.update(i =>
				i ? { ...i, preview: { ...i.original, valid: false } } : null,
			);
			this.hideTooltip();
			this.touch();
			return;
		}
		const preview = buildStagePreview(intr, point.postId, point.slotIndex, this.model);
		this.interaction.update(i => (i ? { ...i, preview } : null));

		if (preview.valid) {
			const modeLabel = intr.mode === 'move' ? 'Перенос' : 'Изменение длительности';
			const baseStage = getJob(this.model, intr.jobId)?.[intr.stageKey];
			const previewStage: Stage = {
				kind: baseStage?.kind ?? 'diagnostic',
				status: baseStage?.status ?? 'planned',
				postId: preview.postId,
				startSlot: preview.startSlot,
				duration: preview.duration,
			};
			this.showTooltip(
				`${modeLabel}<br>${this.model.posts.find((p: PostDef) => p.id === preview.postId)?.name ?? preview.postId}<br>${formatWindow(previewStage, this.model)}`,
				clientX,
				clientY,
			);
		} else {
			this.showTooltip('Нельзя разместить этап в этой позиции', clientX, clientY);
		}
		this.touch();
	}

	private getSlotPointFromClient(
		clientX: number,
		clientY: number,
		intr: InteractionInternal,
	): { postId: string; slotIndex: number } | null {
		const grid = this.gridRoot()?.nativeElement;
		const firstPostId = this.model.posts[0]?.id;
		if (!grid || !firstPostId) {
			return null;
		}

		const firstCell = grid.querySelector<HTMLElement>(
			`[data-slot-post="${firstPostId}"][data-slot-i="0"]`,
		);
		const secondCell = grid.querySelector<HTMLElement>(
			`[data-slot-post="${firstPostId}"][data-slot-i="1"]`,
		);
		if (!firstCell || !secondCell) {
			return null;
		}

		const firstRect = firstCell.getBoundingClientRect();
		const secondRect = secondCell.getBoundingClientRect();
		const slotWidth = secondRect.left - firstRect.left;
		if (slotWidth <= 0) {
			return null;
		}

		const rawSlot = Math.floor((clientX - firstRect.left) / slotWidth);
		const slotIndex = Math.max(0, Math.min(this.totalSlots - 1, rawSlot));

		if (intr.mode !== 'move') {
			return {
				postId: intr.original.postId,
				slotIndex,
			};
		}

		let bestPostId: string | null = null;
		let bestDistance = Number.POSITIVE_INFINITY;
		for (const post of this.model.posts) {
			const rowCell = grid.querySelector<HTMLElement>(
				`[data-slot-post="${post.id}"][data-slot-i="${slotIndex}"]`,
			);
			if (!rowCell) {
				continue;
			}
			const rect = rowCell.getBoundingClientRect();
			if (clientY >= rect.top && clientY <= rect.bottom) {
				return { postId: post.id, slotIndex };
			}
			const centerY = rect.top + rect.height / 2;
			const distance = Math.abs(clientY - centerY);
			if (distance < bestDistance) {
				bestDistance = distance;
				bestPostId = post.id;
			}
		}

		return bestPostId ? { postId: bestPostId, slotIndex } : null;
	}

	private layoutBlocks(): void {
		const grid = this.gridRoot()?.nativeElement;
		if (!grid) {
			return;
		}
		const gridRect = grid.getBoundingClientRect();
		const intr = this.interaction();
		const compact = true;
		const padL = compact ? 2 : 4;
		const padT = compact ? 2 : 6;
		const padW = compact ? 4 : 8;

		const layouts: BlockLayout[] = [];
		for (const job of this.model.jobs) {
			const entries: StageEntry[] = [];
			if (job.stageDiagnostic) {
				entries.push({ job, stage: job.stageDiagnostic, stageKey: 'stageDiagnostic' });
			}
			if (job.stageRepair) {
				entries.push({ job, stage: job.stageRepair, stageKey: 'stageRepair' });
			}
			for (const entry of entries) {
				const { stage } = entry;
				const startCell = grid.querySelector(
					`[data-slot-post="${stage.postId}"][data-slot-i="${stage.startSlot}"]`,
				);
				const endCell = grid.querySelector(
					`[data-slot-post="${stage.postId}"][data-slot-i="${stage.startSlot + stage.duration - 1}"]`,
				);
				if (!(startCell instanceof HTMLElement) || !(endCell instanceof HTMLElement)) {
					continue;
				}
				const startRect = startCell.getBoundingClientRect();
				const endRect = endCell.getBoundingClientRect();
				const dragging =
					intr != null &&
					intr.jobId === entry.job.id &&
					intr.stageKey === entry.stageKey &&
					intr.mode === 'move';
				const resizing =
					intr != null &&
					intr.jobId === entry.job.id &&
					intr.stageKey === entry.stageKey &&
					intr.mode !== 'move';

				const reserveTimer =
					entry.stageKey === 'stageRepair' && stage.status === 'reserved'
						? getReservationCountdown(job, this.currentTimeMs())
						: null;

				layouts.push({
					trackId: `${entry.job.id}-${entry.stageKey}`,
					entry,
					left: startRect.left - gridRect.left + padL,
					top: startRect.top - gridRect.top + padT,
					width: endRect.right - startRect.left - padW,
					background:
						stage.status === 'reserved'
							? buildReservedBlockBackground(job.colorId)
							: getColor(job.colorId),
					done: isLockedStage(stage),
					reserved: stage.status === 'reserved',
					dragging,
					resizing,
					reserveTimer,
				});
			}
		}
		this.blockLayouts.set(layouts);
	}

	private showTooltip(html: string, x: number, y: number): void {
		this.tooltipSafeHtml.set(this.sanitizer.bypassSecurityTrustHtml(html));
		this.tooltipX.set(Math.min(x + 14, window.innerWidth - 290));
		this.tooltipY.set(Math.max(y + 14, 16));
		this.tooltipVisible.set(true);
	}

	hideTooltip(): void {
		this.tooltipVisible.set(false);
	}

	private openBoardQuickModal(postId: string): void {
		this.resetQuickForm();
		this.quickSelectedPostId = postId;
		this.quickModalTitle.set('Новая заявка');
		this.quickModalOpen.set(true);
		this.syncQuickCreatePreview();
	}

	private resetQuickForm(): void {
		this.quickName = '';
		this.quickNameplate = '';
		this.quickDuration = '4';
		this.quickFastAgreement = false;
		const firstPlannableSlot = Math.min(
			getFirstPlannableSlotIndex(this.model, this.currentTimeDate()),
			Math.max(0, this.totalSlots - 1),
		);
		const firstPlannableDate =
			getSlotStartDate(firstPlannableSlot, this.model) ?? this.currentTimeDate();
		this.quickPlannedPickupDate = localDateKey(firstPlannableDate);
		this.quickArrivalDate = localDateKey(firstPlannableDate);
		this.quickArrivalHour = String(firstPlannableDate.getHours());
	}

	closeQuickModal(): void {
		this.quickModalOpen.set(false);
		this.quickNearestPostRows.set([]);
		this.quickCanConfirmCreate.set(false);
	}

	openQuickModalFromPlannedColumn(): void {
		const firstPostId = this.model.posts[0]?.id;
		if (!firstPostId) {
			return;
		}
		this.openBoardQuickModal(firstPostId);
	}

	onModalBackdrop(event: MouseEvent): void {
		if (event.target === event.currentTarget) {
			this.closeQuickModal();
		}
	}

	private syncQuickCreateNearestSlots(): void {
		const requested = this.getRequestedQuickDuration();
		const minSlot = getFirstPlannableSlotIndex(this.model, this.getQuickArrivalReferenceDate());
		const rowData = findDiagnosticRepairChainsAllPostsSortedByRepairEnd(
			this.model,
			requested,
			this.quickFastAgreement,
			{ minDiagnosticStartSlotIndex: minSlot },
		);

		this.quickNearestPostRows.set(
			rowData.map(r => ({
				postId: r.postId,
				postName: getPostName(this.model, r.postId),
				missingChain: r.chain == null,
				diagnosticLine: r.chain
					? formatPlacement(r.chain.diagnostic, requested, this.model, { omitPost: true })
					: '—',
				repairLine: r.chain
					? formatPlacement(r.chain.repair, 8, this.model, { omitPost: true })
					: '—',
			})),
		);
	}

	syncQuickCreatePreview(): void {
		this.syncQuickCreateNearestSlots();
		if (!this.quickModalOpen()) {
			return;
		}
		const diagnosticRequested = this.getRequestedQuickDuration();
		const arrivalReference = this.getQuickArrivalReferenceDate();
		const minSlot = getFirstPlannableSlotIndex(this.model, arrivalReference);
		if (!this.model.posts.some((p: PostDef) => p.id === this.quickSelectedPostId)) {
			this.quickSelectedPostId = this.model.posts[0]?.id ?? this.quickSelectedPostId;
		}

		if (minSlot >= this.totalSlots) {
			this.quickCanConfirmCreate.set(false);
			return;
		}

		const chain = findDiagnosticRepairChainForPost(
			this.model,
			this.quickSelectedPostId,
			diagnosticRequested,
			this.quickFastAgreement,
			{ minDiagnosticStartSlotIndex: minSlot },
		);
		this.quickCanConfirmCreate.set(
			chain != null && Boolean(this.quickPlannedPickupDate) && Boolean(this.quickNameplate.trim()),
		);
	}

	private getQuickArrivalReferenceDate(): Date {
		const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(this.quickArrivalDate);
		const hour = Number(this.quickArrivalHour);
		const fallback = this.currentTimeDate();
		if (!match || !Number.isFinite(hour)) {
			return fallback;
		}

		const candidate = new Date(
			Number(match[1]),
			Number(match[2]) - 1,
			Number(match[3]),
			hour,
			0,
			0,
			0,
		);
		if (!Number.isFinite(candidate.getTime())) {
			return fallback;
		}

		return candidate.getTime() < fallback.getTime() ? fallback : candidate;
	}

	private formatQuickArrivalReference(date: Date): string {
		return `${localDateKey(date)} ${String(date.getHours()).padStart(2, '0')}:00`;
	}

	private formatDateInput(value?: number | null): string {
		return value != null ? localDateKey(new Date(value)) : '';
	}

	private parseDateInput(value: string): number | null {
		const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
		if (!match) {
			return null;
		}

		return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 0, 0, 0, 0).getTime();
	}

	private getRequestedQuickDuration(): number {
		const value = Number(this.quickDuration);
		if (Number.isFinite(value) && value > 0) {
			return Math.floor(value);
		}
		return 4;
	}

	onQuickSubmit(event: Event): void {
		event.preventDefault();
		const arrivalReference = this.getQuickArrivalReferenceDate();
		const plannedPickupAt = this.parseDateInput(this.quickPlannedPickupDate);
		if (plannedPickupAt == null || !this.quickNameplate.trim()) {
			return;
		}
		const job: Job = {
			id: createJobId(this.model.jobs),
			name: this.quickName.trim() || `Новая КПП ${this.model.jobs.length + 1}`,
			car: '',
			colorId: getNextColorId(this.model.jobs),
			plannedPickupAt,
			nameplate: this.quickNameplate.trim(),
			warehouseReceivedAt: null,
			warehouseDriverName: null,
			repairDispatchedAt: null,
			repairDriverName: null,
			returnedToWarehouseAt: null,
			returnDriverName: null,
			repairKanbanColumnId: 'repair-request',
			arrivalToStoAt: arrivalReference.getTime(),
			stageDiagnostic: null,
			stageRepair: null,
			diagnosticDone: false,
			needsReplan: false,
			repairApprovalExpiresAt: null,
		};

		if (!this.quickModalOpen()) {
			return;
		}

		const diagnosticRequested = this.getRequestedQuickDuration();
		const minSlot = getFirstPlannableSlotIndex(this.model, arrivalReference);
		const chain = findDiagnosticRepairChainForPost(
			this.model,
			this.quickSelectedPostId,
			diagnosticRequested,
			this.quickFastAgreement,
			{ minDiagnosticStartSlotIndex: minSlot },
		);
		if (!chain) {
			this.syncQuickCreatePreview();
			return;
		}

		const diag = chain.diagnostic;
		const repairPlacement = chain.repair;

		job.stageDiagnostic = createStage(
			'diagnostic',
			'planned',
			diag.postId,
			diag.startSlot,
			diag.actualDuration,
		);

		job.stageRepair = createStage(
			'repair',
			'reserved',
			repairPlacement.postId,
			repairPlacement.startSlot,
			repairPlacement.actualDuration,
		);
		job.repairReservedAt = this.currentTimeMs();
		job.repairApprovalExpiresAt = null;
		job.repairConfirmedAt = undefined;

		this.model.jobs.unshift(job);
		this.closeQuickModal();
		this.touch();
		this.queueBoardSync();
	}

	@HostListener('window:resize')
	onWindowResize(): void {
		this.scheduleLayout();
	}
}
