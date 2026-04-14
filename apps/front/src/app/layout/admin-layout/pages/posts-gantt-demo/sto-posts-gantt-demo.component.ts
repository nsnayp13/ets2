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
import {
	DEFAULT_POSTS,
	HALF_WORKDAY_SLOTS,
	HOURS_PER_DAY,
	RESERVATION_CHECK_INTERVAL_MS,
	START_HOUR,
	STO_DEMO_ANCHOR_DATE,
	STO_DEMO_FORWARD_BUSINESS_DAYS,
	STO_DEMO_PAST_BUSINESS_DAYS,
} from './sto-posts-gantt.constants';
import {
	applyJobDrop,
	buildJobTooltip,
	buildKanbanStripBlueReservedBackground,
	buildKanbanStripYellowReservedBackground,
	buildReservedBlockBackground,
	buildStagePreview,
	buildStageTooltip,
	canDropJob,
	canResizeStage,
	commitStagePreview,
	compareJobs,
	createBusinessDaysAroundAnchor,
	createJobId,
	createStage,
	expireReservations,
	findDiagnosticRepairChainForPost,
	findDiagnosticRepairChainsAllPostsSortedByRepairEnd,
	getFirstPlannableSlotIndex,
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
	getStageCaption,
	handleJobAction,
	isLockedStage,
	kanbanJobDraggableToGantt,
	localDateKey,
	slotToMeta,
	type StageInteractionState,
} from './sto-posts-gantt.logic';
import bitrixDealsSnapshot from './sto-bitrix24-deals-cat22.snapshot.json';
import { applyStoBitrixDemoSchedule } from './sto-bitrix-demo-schedule';
import {
	createJobsFromBitrixDealsSnapshot,
	type BitrixDealsSnapshotPayload,
} from './sto-bitrix-deals-to-jobs';
import { REPAIR_KANBAN_COLUMNS } from './sto-repair-kanban.columns';
import type { GanttModel, Job, PostDef, Stage, StageEntry } from './sto-posts-gantt.types';

interface QuickNearestPostRow {
	postId: string;
	postName: string;
	diagnosticLine: string;
	repairLine: string;
	missingChain: boolean;
}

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
	imports: [CommonModule, FormsModule],
	templateUrl: './sto-posts-gantt-demo.component.html',
	styleUrl: './sto-posts-gantt-demo.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StoPostsGanttDemoComponent implements OnInit, AfterViewInit, OnDestroy {
	private readonly sanitizer = inject(DomSanitizer);
	private readonly ngZone = inject(NgZone);

	readonly gridRoot = viewChild<ElementRef<HTMLElement>>('gridRoot');
	readonly boardScroll = viewChild<ElementRef<HTMLElement>>('boardScroll');

	readonly HOURS_PER_DAY = HOURS_PER_DAY;
	readonly halfWorkdaySlots = HALF_WORKDAY_SLOTS;

	readonly model: GanttModel = (() => {
		// Не createBusinessDays(PLANNING_DAYS): нужен якорь 13.04.2026 и «прошлые» рабочие дни до него.
		const days = createBusinessDaysAroundAnchor(
			STO_DEMO_ANCHOR_DATE,
			STO_DEMO_PAST_BUSINESS_DAYS,
			STO_DEMO_FORWARD_BUSINESS_DAYS,
		);
		const jobs = createJobsFromBitrixDealsSnapshot(bitrixDealsSnapshot as BitrixDealsSnapshotPayload);
		applyStoBitrixDemoSchedule(jobs, { days, posts: DEFAULT_POSTS }, STO_DEMO_PAST_BUSINESS_DAYS);
		return {
			posts: DEFAULT_POSTS,
			days,
			jobs,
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
	quickSelectedPostId = DEFAULT_POSTS[0]?.id ?? 'post-1';
	quickDuration = '4';
	quickFastAgreement = false;
	readonly quickHintSafeHtml = signal<SafeHtml | null>(null);
	readonly quickHintWarn = signal(false);
	readonly quickNearestPostRows = signal<QuickNearestPostRow[]>([]);
	readonly quickCanConfirmCreate = signal(false);

	readonly diagramCompact = signal(false);

	readonly nowLineLeftPx = signal<number | null>(null);

	private initialTodayScrollDone = false;
	private nowLineIntervalId: number | null = null;

	ngOnInit(): void {
		this.ngZone.runOutsideAngular(() => {
			window.setInterval(() => {
				this.ngZone.run(() => {
					expireReservations(this.model);
					this.touch();
				});
			}, RESERVATION_CHECK_INTERVAL_MS);
			this.nowLineIntervalId = window.setInterval(() => {
				this.ngZone.run(() => this.syncNowLineAndScroll());
			}, 60_000);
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

	toggleDiagramCompact(): void {
		this.diagramCompact.update(c => !c);
		this.initialTodayScrollDone = false;
		this.touch();
	}

	private syncNowLineAndScroll(): void {
		const grid = this.gridRoot()?.nativeElement;
		const scrollEl = this.boardScroll()?.nativeElement;
		if (!grid || !scrollEl) {
			return;
		}

		const firstPostId = this.model.posts[0]?.id;
		if (!firstPostId) {
			this.nowLineLeftPx.set(null);
			return;
		}

		const cell0 = grid.querySelector<HTMLElement>(`[data-slot-post="${firstPostId}"][data-slot-i="0"]`);
		const cell1 = grid.querySelector<HTMLElement>(`[data-slot-post="${firstPostId}"][data-slot-i="1"]`);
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
		const todayKey = localDateKey(new Date());
		const dayIndex = this.model.days.findIndex(d => d.dateKey === todayKey);
		if (dayIndex < 0) {
			this.nowLineLeftPx.set(null);
			this.initialTodayScrollDone = true;
			return;
		}

		const now = new Date();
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

		if (!this.initialTodayScrollDone) {
			const firstSlotIndex = dayIndex * HOURS_PER_DAY;
			const firstDaySlot = grid.querySelector<HTMLElement>(
				`[data-slot-post="${firstPostId}"][data-slot-i="${firstSlotIndex}"]`,
			);
			if (firstDaySlot) {
				const sRect = scrollEl.getBoundingClientRect();
				const slotRect = firstDaySlot.getBoundingClientRect();
				const nextScrollLeft = scrollEl.scrollLeft + (slotRect.left - sRect.left) - 12;
				scrollEl.scrollLeft = Math.max(0, nextScrollLeft);
			}
			this.initialTodayScrollDone = true;
		}
	}

	readonly kanbanColumnsWithJobs = computed(() => {
		this.refreshTick();
		return REPAIR_KANBAN_COLUMNS.map(col => ({
			...col,
			jobs: this.model.jobs.filter(j => j.repairKanbanColumnId === col.id).sort(compareJobs),
		}));
	});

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
		return getReservationCountdown(job);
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
			const cd = getReservationCountdown(job);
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
		handleJobAction(this.model, jobId, action);
		this.touch();
	}

	onAllowCrossPost(checked: boolean): void {
		this.model.allowCrossPostRepair = checked;
		this.touch();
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
			this.draggedJobId() ||
			(event.dataTransfer?.getData('text/plain') || '').trim() ||
			null;
		const job = dragId ? getJob(this.model, dragId) : undefined;
		if (!job || !canDropJob(job, postId, slotIndex, this.model)) {
			return;
		}
		applyJobDrop(job, postId, slotIndex, this.model);
		this.draggedJobId.set(null);
		this.touch();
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
		this.showTooltip(buildJobTooltip(job, this.model), event.clientX, event.clientY);
	}

	onBlockEnter(event: MouseEvent, entry: StageEntry): void {
		if (this.interaction()) {
			return;
		}
		this.showTooltip(
			buildStageTooltip(entry.job, entry.stage, this.model),
			event.clientX,
			event.clientY,
		);
	}

	onBlockLeave(): void {
		if (!this.interaction()) {
			this.hideTooltip();
		}
	}

	onBlockPointerDown(event: PointerEvent, entry: StageEntry): void {
		const el = event.target as HTMLElement;
		const handle = el.closest('.sto-resize-handle');
		if (handle && !canResizeStage(entry.stage)) {
			return;
		}
		const mode: 'move' | 'resize-left' | 'resize-right' = handle
			? handle.classList.contains('sto-left')
				? 'resize-left'
				: 'resize-right'
			: 'move';
		if (!handle && isLockedStage(entry.stage)) {
			return;
		}
		event.preventDefault();
		event.stopPropagation();

		const intr: InteractionInternal = {
			pointerId: event.pointerId,
			mode,
			jobId: entry.job.id,
			stageKey: entry.stageKey,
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
			if (current?.preview.valid) {
				commitStagePreview(current, this.model);
			}
			this.interaction.set(null);
			this.touch();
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
		const cell = this.getSlotFromPoint(clientX, clientY);
		if (!cell) {
			this.interaction.update(i =>
				i ? { ...i, preview: { ...i.original, valid: false } } : null,
			);
			this.hideTooltip();
			this.touch();
			return;
		}
		const postId = cell.dataset['slotPost'] ?? '';
		const slotIndex = Number(cell.dataset['slotI']);
		const preview = buildStagePreview(intr, postId, slotIndex, this.model);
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

	private getSlotFromPoint(clientX: number, clientY: number): HTMLElement | null {
		const target = document.elementFromPoint(clientX, clientY);
		const el = target?.closest('.sto-slot');
		return el instanceof HTMLElement ? el : null;
	}

	private layoutBlocks(): void {
		const grid = this.gridRoot()?.nativeElement;
		if (!grid) {
			return;
		}
		const gridRect = grid.getBoundingClientRect();
		const intr = this.interaction();
		const compact = this.diagramCompact();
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
						? getReservationCountdown(job)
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

	clearAllJobs(): void {
		if (this.model.jobs.length === 0) {
			return;
		}
		if (!confirm('Удалить все заявки? Диаграмма и Kanban очистятся.')) {
			return;
		}
		this.model.jobs.length = 0;
		this.interaction.set(null);
		this.draggedJobId.set(null);
		this.dropHover.set(null);
		this.hideTooltip();
		this.closeQuickModal();
		this.touch();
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
		this.quickDuration = '4';
		this.quickFastAgreement = false;
	}

	closeQuickModal(): void {
		this.quickModalOpen.set(false);
		this.quickNearestPostRows.set([]);
		this.quickCanConfirmCreate.set(false);
	}

	onModalBackdrop(event: MouseEvent): void {
		if (event.target === event.currentTarget) {
			this.closeQuickModal();
		}
	}

	private syncQuickCreateNearestSlots(): void {
		const requested = this.getRequestedQuickDuration();
		const now = new Date();
		const minSlot = getFirstPlannableSlotIndex(this.model, now);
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
		const now = new Date();
		const minSlot = getFirstPlannableSlotIndex(this.model, now);
		if (!this.model.posts.some((p: PostDef) => p.id === this.quickSelectedPostId)) {
			this.quickSelectedPostId = this.model.posts[0]?.id ?? this.quickSelectedPostId;
		}

		if (minSlot >= this.totalSlots) {
			this.quickCanConfirmCreate.set(false);
			this.quickHintWarn.set(true);
			this.quickHintSafeHtml.set(
				this.sanitizer.bypassSecurityTrustHtml('Нет доступных слотов.'),
			);
			return;
		}

		const chain = findDiagnosticRepairChainForPost(
			this.model,
			this.quickSelectedPostId,
			diagnosticRequested,
			this.quickFastAgreement,
			{ minDiagnosticStartSlotIndex: minSlot },
		);
		this.quickCanConfirmCreate.set(chain != null);

		if (!chain) {
			const postName = getPostName(this.model, this.quickSelectedPostId);
			this.quickHintWarn.set(true);
			this.quickHintSafeHtml.set(
				this.sanitizer.bypassSecurityTrustHtml(`«${postName}»: нет окна под дефектовку ${diagnosticRequested} ч и ремонт 8 ч.`),
			);
			return;
		}

		const repairKind = this.quickFastAgreement
			? 'Резерв сразу после дефектовки'
			: `Резерв через ${HALF_WORKDAY_SLOTS} ч`;
		const diagLine = formatPlacement(chain.diagnostic, diagnosticRequested, this.model, {
			omitPost: true,
		});
		const repLine = formatPlacement(chain.repair, 8, this.model, { omitPost: true });
		const postName = getPostName(this.model, this.quickSelectedPostId);
		const summary = `«${postName}». Дефектовка: ${diagLine}. ${repairKind}. Ремонт: ${repLine}.`;
		this.quickHintWarn.set(false);
		this.quickHintSafeHtml.set(this.sanitizer.bypassSecurityTrustHtml(summary));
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
		const job: Job = {
			id: createJobId(this.model.jobs),
			name: this.quickName.trim() || `Новая КПП ${this.model.jobs.length + 1}`,
			car: '',
			colorId: getNextColorId(this.model.jobs),
			repairKanbanColumnId: 'repair-request',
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
		const minSlot = getFirstPlannableSlotIndex(this.model, new Date());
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
		job.repairReservedAt = Date.now();
		job.repairApprovalExpiresAt = null;
		job.repairConfirmedAt = undefined;

		this.model.jobs.unshift(job);
		this.closeQuickModal();
		this.touch();
	}

	@HostListener('window:resize')
	onWindowResize(): void {
		this.scheduleLayout();
	}
}
