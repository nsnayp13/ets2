import {
	COLORS,
	HALF_WORKDAY_SLOTS,
	HOURS_PER_DAY,
	REPAIR_APPROVAL_AFTER_DIAGNOSTIC_WORK_HOURS,
	START_HOUR,
} from './sto-posts-gantt.constants';
import type {
	DayInfo,
	GanttModel,
	Job,
	JobStatusInfo,
	Placement,
	PostDef,
	Stage,
	StageEntry,
	StageInteractionOriginal,
	StageInteractionPreview,
	StageStatus,
} from './sto-posts-gantt.types';

export function localDateKey(d: Date): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

export function formatBusinessDayInfo(d: Date): DayInfo {
	const copy = new Date(d);
	return {
		longLabel: new Intl.DateTimeFormat('ru-RU', {
			day: 'numeric',
			month: 'long',
		}).format(copy),
		shortDateLabel: new Intl.DateTimeFormat('ru-RU', {
			day: '2-digit',
			month: '2-digit',
		}).format(copy),
		dayLabel: new Intl.DateTimeFormat('ru-RU', { weekday: 'short' })
			.format(copy)
			.replace('.', ''),
		dateKey: localDateKey(copy),
	};
}

export function createBusinessDays(count: number): DayInfo[] {
	const days: DayInfo[] = [];
	const cursor = new Date();
	cursor.setHours(0, 0, 0, 0);

	while (days.length < count) {
		const day = cursor.getDay();
		if (day !== 0 && day !== 6) {
			days.push(formatBusinessDayInfo(cursor));
		}
		cursor.setDate(cursor.getDate() + 1);
	}

	return days;
}

function startOfLocalDay(d: Date): Date {
	const x = new Date(d);
	x.setHours(0, 0, 0, 0);
	return x;
}

function addCalendarDays(d: Date, n: number): Date {
	const x = new Date(d);
	x.setDate(x.getDate() + n);
	return x;
}

function isWeekendLocal(d: Date): boolean {
	const day = d.getDay();
	return day === 0 || day === 6;
}

/**
 * Рабочие дни: сначала `pastBusinessDays` строго до календарного дня якоря, затем `forwardBusinessDays`
 * начиная с дня якоря (включительно), без выходных.
 */
export function createBusinessDaysAroundAnchor(
	anchor: Date,
	pastBusinessDays: number,
	forwardBusinessDays: number,
): DayInfo[] {
	const anchorStart = startOfLocalDay(anchor);
	const past: DayInfo[] = [];
	let cursor = new Date(anchorStart);
	while (past.length < pastBusinessDays) {
		cursor = addCalendarDays(cursor, -1);
		if (!isWeekendLocal(cursor)) {
			past.unshift(formatBusinessDayInfo(cursor));
		}
	}

	const forward: DayInfo[] = [];
	cursor = new Date(anchorStart);
	while (forward.length < forwardBusinessDays) {
		if (!isWeekendLocal(cursor)) {
			forward.push(formatBusinessDayInfo(cursor));
		}
		cursor = addCalendarDays(cursor, 1);
	}

	return [...past, ...forward];
}

/**
 * Подряд `dayCount` календарных дней, начиная с полуночи `start` (локально), включая выходные.
 */
export function createCalendarDaysFromDate(start: Date, dayCount: number): DayInfo[] {
	const out: DayInfo[] = [];
	let cursor = startOfLocalDay(start);
	for (let i = 0; i < dayCount; i += 1) {
		out.push(formatBusinessDayInfo(cursor));
		cursor = addCalendarDays(cursor, 1);
	}
	return out;
}

export function slotIndexFrom(dayIndex: number, hourOffset: number): number {
	return dayIndex * HOURS_PER_DAY + hourOffset;
}

export function slotToMeta(
	slotIndex: number,
	model: Pick<GanttModel, 'days'>,
): { dayIndex: number; hourOffset: number } | null {
	const total = model.days.length * HOURS_PER_DAY;
	if (slotIndex < 0 || slotIndex >= total) {
		return null;
	}
	return {
		dayIndex: Math.floor(slotIndex / HOURS_PER_DAY),
		hourOffset: slotIndex % HOURS_PER_DAY,
	};
}

export function getSlotStartDate(slotIndex: number, model: Pick<GanttModel, 'days'>): Date | null {
	const meta = slotToMeta(slotIndex, model);
	if (!meta) {
		return null;
	}
	const key = model.days[meta.dayIndex]?.dateKey;
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
	if (!m) {
		return null;
	}
	const y = Number(m[1]);
	const mo = Number(m[2]);
	const d = Number(m[3]);
	return new Date(y, mo - 1, d, START_HOUR + meta.hourOffset, 0, 0, 0);
}

export function getFirstPlannableSlotIndex(
	model: Pick<GanttModel, 'days'>,
	referenceNow: Date,
): number {
	const total = model.days.length * HOURS_PER_DAY;
	const t0 = referenceNow.getTime();
	for (let i = 0; i < total; i += 1) {
		const sd = getSlotStartDate(i, model);
		if (sd && sd.getTime() >= t0) {
			return i;
		}
	}
	return total;
}

export function slotBoundaryToMeta(
	boundarySlotIndex: number,
	model: Pick<GanttModel, 'days'>,
): { dayIndex: number; hourOffset: number } | null {
	const total = model.days.length * HOURS_PER_DAY;
	if (boundarySlotIndex < 0 || boundarySlotIndex > total) {
		return null;
	}
	if (boundarySlotIndex === total) {
		return {
			dayIndex: model.days.length - 1,
			hourOffset: HOURS_PER_DAY,
		};
	}
	return {
		dayIndex: Math.floor(boundarySlotIndex / HOURS_PER_DAY),
		hourOffset: boundarySlotIndex % HOURS_PER_DAY,
	};
}

export function formatHour(hourOffset: number): string {
	return `${String(START_HOUR + hourOffset).padStart(2, '0')}:00`;
}

export function formatDateTimeLabel(input: Date | number): string {
	const date = input instanceof Date ? input : new Date(input);
	const datePart = new Intl.DateTimeFormat('ru-RU', {
		day: '2-digit',
		month: '2-digit',
	}).format(date);
	const timePart = new Intl.DateTimeFormat('ru-RU', {
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
	}).format(date);
	return `${datePart}, ${timePart}`;
}

export function formatWindow(stage: Stage, model: GanttModel): string {
	const start = slotToMeta(stage.startSlot, model);
	const end = slotBoundaryToMeta(stage.startSlot + stage.duration, model);
	if (!start || !end) {
		return '';
	}

	if (start.dayIndex === end.dayIndex) {
		return `${formatHour(start.hourOffset)}-${formatHour(end.hourOffset)}`;
	}

	return `${model.days[start.dayIndex].dayLabel} ${formatHour(start.hourOffset)} - ${model.days[end.dayIndex].dayLabel} ${formatHour(end.hourOffset)}`;
}

export function formatStageDay(stage: Stage, model: GanttModel): string {
	const start = slotToMeta(stage.startSlot, model);
	const end = slotBoundaryToMeta(stage.startSlot + stage.duration, model);
	if (!start || !end) {
		return '';
	}

	if (start.dayIndex === end.dayIndex) {
		return model.days[start.dayIndex].longLabel;
	}

	return `${model.days[start.dayIndex].longLabel} - ${model.days[end.dayIndex].longLabel}`;
}

export function formatPlacement(
	placement: Placement,
	requestedDuration: number,
	model: GanttModel,
	options?: { omitPost?: boolean },
): string {
	const start = slotToMeta(placement.startSlot, model);
	const end = slotBoundaryToMeta(placement.startSlot + placement.actualDuration, model);
	if (!start || !end) {
		return 'нет окна';
	}
	const dateTimePart =
		start.dayIndex === end.dayIndex
			? `${model.days[start.dayIndex].longLabel}, ${formatHour(start.hourOffset)}–${formatHour(end.hourOffset)}`
			: `${model.days[start.dayIndex].longLabel}, ${formatHour(start.hourOffset)} — ${model.days[end.dayIndex].longLabel}, ${formatHour(end.hourOffset)}`;
	const durationNote =
		placement.actualDuration < requestedDuration
			? `, поместится только ${placement.actualDuration} ч`
			: '';
	const postNote =
		options?.omitPost || !placement.postId ? '' : `, ${getPostName(model, placement.postId)}`;
	return `${dateTimePart}${postNote}${durationNote}`;
}

export function isEarlierPlacement(
	candidate: Placement | null,
	baseline: Placement | null,
): boolean {
	if (!candidate || !baseline) {
		return Boolean(candidate && !baseline);
	}
	if (candidate.startSlot !== baseline.startSlot) {
		return candidate.startSlot < baseline.startSlot;
	}
	return candidate.postId !== baseline.postId;
}

export function getPostName(model: GanttModel, postId: string): string {
	return model.posts.find((p: PostDef) => p.id === postId)?.name ?? postId;
}

export function createStage(
	kind: Stage['kind'],
	status: StageStatus,
	postId: string,
	startSlot: number,
	duration: number,
): Stage {
	return { kind, status, postId, startSlot, duration };
}

export function getJob(model: GanttModel, jobId: string): Job | undefined {
	return model.jobs.find((j: Job) => j.id === jobId);
}

export function getStages(model: GanttModel): StageEntry[] {
	const stages: StageEntry[] = [];
	model.jobs.forEach((job: Job) => {
		if (job.stageDiagnostic) {
			stages.push({ job, stage: job.stageDiagnostic, stageKey: 'stageDiagnostic' });
		}
		if (job.stageRepair) {
			stages.push({ job, stage: job.stageRepair, stageKey: 'stageRepair' });
		}
	});
	return stages;
}

export function getJobStatus(job: Job): JobStatusInfo {
	if (job.stageRepair && job.stageRepair.status === 'done') {
		return { code: 'repair-done', label: 'ремонт сделан', tone: '' };
	}
	if (job.stageRepair && job.stageRepair.status === 'confirmed') {
		return { code: 'repair-confirmed', label: 'ремонт запланирован', tone: '' };
	}
	if (job.stageRepair && job.stageRepair.status === 'reserved') {
		return { code: 'repair-reserved', label: 'ремонт в резерве', tone: 'warn' };
	}
	if (job.needsReplan && job.stageDiagnostic) {
		return {
			code: 'needs-replan',
			label: 'нужно заново поставить ремонт',
			tone: 'danger',
		};
	}
	if (job.needsReplan) {
		return { code: 'needs-replan', label: 'нужно перепланировать', tone: 'danger' };
	}
	if (job.stageDiagnostic && job.stageDiagnostic.status === 'done') {
		return { code: 'diagnostic-done', label: 'дефектовка сделана', tone: '' };
	}
	if (job.stageDiagnostic) {
		return { code: 'diagnostic-planned', label: 'дефектовка заплан.', tone: '' };
	}
	return { code: 'new', label: 'новая', tone: '' };
}

export function compareJobs(a: Job, b: Job): number {
	const order: Record<string, number> = {
		'needs-replan': 0,
		'repair-reserved': 1,
		'diagnostic-done': 2,
		new: 3,
		'diagnostic-planned': 4,
		'repair-confirmed': 5,
	};
	const aCode = getJobStatus(a).code;
	const bCode = getJobStatus(b).code;
	if (order[aCode] !== order[bCode]) {
		return order[aCode] - order[bCode];
	}
	return a.id.localeCompare(b.id);
}

export function createJobId(jobs: Job[]): string {
	const maxId = jobs.reduce((max, job) => {
		const m = /^KPP-(\d+)$/.exec(String(job.id));
		const parsed = m ? Number(m[1]) : 0;
		return Math.max(max, parsed);
	}, 300);
	return `KPP-${maxId + 1}`;
}

export function getNextColorId(jobs: Job[]): string {
	const usage = new Map(COLORS.map(c => [c.id, 0]));
	jobs.forEach(job => {
		usage.set(job.colorId, (usage.get(job.colorId) || 0) + 1);
	});
	return [...usage.entries()].sort((l, r) => l[1] - r[1])[0][0];
}

export function getColor(colorId: string): string {
	return COLORS.find(c => c.id === colorId)?.value ?? '#4f46e5';
}

export function hexToRgba(hex: string, alpha: number): string {
	const value = hex.replace('#', '');
	const int = Number.parseInt(value, 16);
	const r = (int >> 16) & 255;
	const g = (int >> 8) & 255;
	const b = int & 255;
	return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function buildReservedBlockBackground(colorId: string): string {
	const color = getColor(colorId);
	return `repeating-linear-gradient(135deg, ${hexToRgba(color, 0.96)} 0, ${hexToRgba(color, 0.96)} 8px, ${hexToRgba(color, 0.62)} 8px, ${hexToRgba(color, 0.62)} 16px)`;
}

/** Один синий для полоски Kanban: сплошной и штриховка «резерв без отсчёта». */
export const KANBAN_STRIP_BLUE_HEX = '#2563eb';

/** Штриховка «резерв + идёт таймер согласования» (после дефектовки). */
export const KANBAN_STRIP_YELLOW_HEX = '#ca8a04';

export function buildKanbanStripBlueReservedBackground(): string {
	const color = KANBAN_STRIP_BLUE_HEX;
	return `repeating-linear-gradient(135deg, ${hexToRgba(color, 0.96)} 0, ${hexToRgba(color, 0.96)} 8px, ${hexToRgba(color, 0.62)} 8px, ${hexToRgba(color, 0.62)} 16px)`;
}

export function buildKanbanStripYellowReservedBackground(): string {
	const color = KANBAN_STRIP_YELLOW_HEX;
	return `repeating-linear-gradient(135deg, ${hexToRgba(color, 0.96)} 0, ${hexToRgba(color, 0.96)} 8px, ${hexToRgba(color, 0.62)} 8px, ${hexToRgba(color, 0.62)} 16px)`;
}

/** Таймер согласования ремонта ведём только после разбора: до этого слот может быть зарезервирован без отсчёта. */
function isDiagnosticComplete(job: Job): boolean {
	return job.stageDiagnostic?.status === 'done' || job.diagnosticDone;
}

function moveToNextWorkMoment(date: Date): Date {
	const next = new Date(date);
	const workdayEndHour = START_HOUR + HOURS_PER_DAY;

	if (next.getHours() >= workdayEndHour) {
		next.setDate(next.getDate() + 1);
		next.setHours(START_HOUR, 0, 0, 0);
		return next;
	}

	if (next.getHours() < START_HOUR) {
		next.setHours(START_HOUR, 0, 0, 0);
		return next;
	}

	return next;
}

export function addWorkingHours(from: Date, hours: number): Date {
	let cursor = moveToNextWorkMoment(from);
	let remainingMinutes = hours * 60;
	const workdayEndHour = START_HOUR + HOURS_PER_DAY;

	while (remainingMinutes > 0) {
		const workdayEnd = new Date(cursor);
		workdayEnd.setHours(workdayEndHour, 0, 0, 0);

		const availableMinutes = Math.max(
			0,
			Math.floor((workdayEnd.getTime() - cursor.getTime()) / (60 * 1000)),
		);
		if (availableMinutes === 0) {
			cursor.setDate(cursor.getDate() + 1);
			cursor.setHours(START_HOUR, 0, 0, 0);
			continue;
		}

		const usedMinutes = Math.min(remainingMinutes, availableMinutes);
		cursor = new Date(cursor.getTime() + usedMinutes * 60 * 1000);
		remainingMinutes -= usedMinutes;

		if (remainingMinutes > 0) {
			cursor.setDate(cursor.getDate() + 1);
			cursor.setHours(START_HOUR, 0, 0, 0);
		}
	}

	return cursor;
}

export function buildRepairApprovalExpiresAt(from: Date): number {
	return addWorkingHours(from, REPAIR_APPROVAL_AFTER_DIAGNOSTIC_WORK_HOURS).getTime();
}

export function getDiagnosticCompletionAt(job: Job, model: GanttModel): Date | null {
	if (!job.stageDiagnostic || job.stageDiagnostic.status !== 'done') {
		return null;
	}

	return getSlotStartDate(job.stageDiagnostic.startSlot + job.stageDiagnostic.duration, model);
}

export function normalizeRepairApprovalTimer(job: Job, model: GanttModel): boolean {
	const diagnosticCompletedAt = getDiagnosticCompletionAt(job, model);
	const shouldHaveTimer =
		diagnosticCompletedAt != null &&
		(job.stageRepair?.status === 'reserved' ||
			(!job.stageRepair && job.repairKanbanColumnId === 'approval'));

	if (!shouldHaveTimer) {
		if (job.repairApprovalExpiresAt != null) {
			job.repairApprovalExpiresAt = null;
			return true;
		}
		return false;
	}

	const nextExpiresAt = buildRepairApprovalExpiresAt(diagnosticCompletedAt);
	if (job.repairApprovalExpiresAt !== nextExpiresAt) {
		job.repairApprovalExpiresAt = nextExpiresAt;
		return true;
	}

	return false;
}

function formatReservationDeadline(expiresAt: number): string {
	const date = new Date(expiresAt);
	const weekday = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' })
		.format(date)
		.replace('.', '');
	const time = new Intl.DateTimeFormat('ru-RU', {
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
	})
		.format(date)
		.replace(':', ':');
	return `${weekday} ${time}`;
}

function reservationCountdownFromExpiry(
	expiresAt: number,
	expiredLabel: string,
	nowMs: number,
): {
	label: string;
	tone: '' | 'warn' | 'danger';
} {
	const remaining = expiresAt - nowMs;
	if (remaining <= 0) {
		return { label: expiredLabel, tone: 'danger' };
	}
	const hours = Math.floor(remaining / (60 * 60 * 1000));
	const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
	const tone =
		remaining < 4 * 60 * 60 * 1000 ? 'danger' : remaining < 12 * 60 * 60 * 1000 ? 'warn' : '';
	return {
		label: `до снятия ${hours}ч ${String(minutes).padStart(2, '0')}м, ${formatReservationDeadline(expiresAt)}`,
		tone,
	};
}

export function getReservationCountdown(
	job: Job,
	nowMs: number = Date.now(),
): {
	label: string;
	tone: '' | 'warn' | 'danger';
} | null {
	if (!job.repairApprovalExpiresAt || !isDiagnosticComplete(job)) {
		return null;
	}
	/* Резерв на графике */
	if (job.stageRepair?.status === 'reserved') {
		return reservationCountdownFromExpiry(job.repairApprovalExpiresAt, 'резерв истек', nowMs);
	}
	/* Нет слота ремонта: стадия согласования в Kanban, тот же отсчёт */
	if (!job.stageRepair && job.repairKanbanColumnId === 'approval') {
		return reservationCountdownFromExpiry(
			job.repairApprovalExpiresAt,
			'срок согласования истёк',
			nowMs,
		);
	}
	return null;
}

export function isLockedStage(stage: Stage): boolean {
	return stage.status === 'done';
}

export function canResizeStage(stage: Stage): boolean {
	return stage.status !== 'done' && stage.status !== 'reserved';
}

export function getStageCaption(stage: Stage): string {
	if (stage.kind === 'diagnostic') {
		return stage.status === 'done' ? 'дефектовка сделана' : 'дефектовка';
	}
	if (stage.status === 'done') {
		return 'ремонт сделан';
	}
	return stage.status === 'reserved' ? 'ремонт в резерве' : 'ремонт';
}

export function expireReservations(model: GanttModel, nowMs: number = Date.now()): boolean {
	let didReleaseAnyReservation = false;
	model.jobs.forEach((job: Job) => {
		normalizeRepairApprovalTimer(job, model);
		if (
			job.stageRepair &&
			job.stageRepair.status === 'reserved' &&
			job.repairApprovalExpiresAt &&
			nowMs > job.repairApprovalExpiresAt
		) {
			job.stageRepair = null;
			job.repairApprovalExpiresAt = null;
			job.repairConfirmedAt = undefined;
			job.repairReservedAt = undefined;
			job.needsReplan = true;
			job.diagnosticDone = true;
			didReleaseAnyReservation = true;
		} else if (
			!job.stageRepair &&
			job.repairApprovalExpiresAt &&
			nowMs > job.repairApprovalExpiresAt
		) {
			job.repairApprovalExpiresAt = null;
			job.needsReplan = true;
			didReleaseAnyReservation = true;
		}
	});
	if (didReleaseAnyReservation) {
		compactSchedule(model);
	}
	return didReleaseAnyReservation;
}

export function getCompactionPriority(entry: StageEntry): number {
	if (entry.stage.kind === 'repair' && entry.stage.status === 'confirmed') {
		return 0;
	}
	if (entry.stage.kind === 'diagnostic') {
		return 1;
	}
	if (entry.stage.kind === 'repair' && entry.stage.status === 'reserved') {
		return 2;
	}
	return 3;
}

export function getRepairStagePriorityStamp(job: Job): number {
	return job.repairConfirmedAt || job.repairReservedAt || Number.MAX_SAFE_INTEGER;
}

export function getAllowedPostsForStage(
	job: Job,
	stage: Stage,
	preferCurrentPostFirst: boolean,
	model: GanttModel,
): string[] {
	if (!model.allowCrossPostRepair) {
		if (stage.kind === 'repair' && job.stageDiagnostic) {
			return [job.stageDiagnostic.postId];
		}
		return [stage.postId];
	}

	if (stage.kind === 'repair' && !model.allowCrossPostRepair && job.stageDiagnostic) {
		return [job.stageDiagnostic.postId];
	}

	const currentPostFirst = preferCurrentPostFirst
		? [
				stage.postId,
				...model.posts
					.map((p: PostDef) => p.id)
					.filter((pid: string) => pid !== stage.postId),
			]
		: model.posts.map((p: PostDef) => p.id);

	return currentPostFirst;
}

export function getArrivalToStoMinSlot(job: Job, model: Pick<GanttModel, 'days'>): number {
	if (job.arrivalToStoAt == null) {
		return 0;
	}
	return getFirstPlannableSlotIndex(model, new Date(job.arrivalToStoAt));
}

export function getEarliestAllowedStartSlot(
	job: Job,
	stage: Stage,
	model: Pick<GanttModel, 'days'>,
): number {
	const arrivalStartSlot = getArrivalToStoMinSlot(job, model);
	if (stage.kind !== 'repair' || !job.stageDiagnostic) {
		return arrivalStartSlot;
	}

	return Math.max(arrivalStartSlot, job.stageDiagnostic.startSlot + job.stageDiagnostic.duration);
}

export interface PlacedStageEntry {
	job: Job;
	stageKey: 'stageDiagnostic' | 'stageRepair';
	stage: Stage;
}

export function findEarliestStagePlacement(
	entry: StageEntry,
	placedEntries: PlacedStageEntry[],
	model: GanttModel,
): { postId: string; startSlot: number } | null {
	const { job, stage, stageKey } = entry;
	const orderedPosts = getAllowedPostsForStage(job, stage, true, model);
	const earliestStartSlot = getEarliestAllowedStartSlot(job, stage, model);
	const totalSlots = model.days.length * HOURS_PER_DAY;

	for (let slotIndex = earliestStartSlot; slotIndex < totalSlots; slotIndex += 1) {
		for (const postId of orderedPosts) {
			if (
				canPlaceStageAgainstEntries(
					job.id,
					stageKey,
					postId,
					slotIndex,
					stage.duration,
					placedEntries,
					model,
				)
			) {
				return { postId, startSlot: slotIndex };
			}
		}
	}

	return null;
}

export function compactSchedule(
	model: GanttModel,
	options: { priorityRepairJobId?: string | null } = {},
): void {
	const { priorityRepairJobId = null } = options;
	const fixedEntries = getStages(model).filter(entry => {
		if (entry.stage.kind === 'repair' && entry.stage.status === 'reserved') {
			return false;
		}
		if (
			entry.stage.kind === 'repair' &&
			entry.stage.status === 'confirmed' &&
			entry.job.id === priorityRepairJobId
		) {
			return false;
		}
		return true;
	});
	const movableEntries = getStages(model)
		.filter(
			entry =>
				(entry.stage.kind === 'repair' && entry.stage.status === 'reserved') ||
				(entry.stage.kind === 'repair' &&
					entry.stage.status === 'confirmed' &&
					entry.job.id === priorityRepairJobId),
		)
		.sort((left, right) => {
			if (left.job.id === right.job.id && left.stage.kind !== right.stage.kind) {
				return left.stage.kind === 'diagnostic' ? -1 : 1;
			}
			const leftPriority = getCompactionPriority(left);
			const rightPriority = getCompactionPriority(right);
			if (leftPriority !== rightPriority) {
				return leftPriority - rightPriority;
			}
			if (left.stage.startSlot !== right.stage.startSlot) {
				return left.stage.startSlot - right.stage.startSlot;
			}
			if (left.stage.kind === 'repair' && right.stage.kind === 'repair') {
				const leftStamp = getRepairStagePriorityStamp(left.job);
				const rightStamp = getRepairStagePriorityStamp(right.job);
				if (leftStamp !== rightStamp) {
					return leftStamp - rightStamp;
				}
			}
			return left.job.id.localeCompare(right.job.id);
		});

	const placedEntries: PlacedStageEntry[] = fixedEntries.map(entry => ({
		job: entry.job,
		stageKey: entry.stageKey,
		stage: { ...entry.stage },
	}));

	movableEntries.forEach(entry => {
		const placement = findEarliestStagePlacement(entry, placedEntries, model);
		if (placement) {
			entry.stage.postId = placement.postId;
			entry.stage.startSlot = placement.startSlot;
			placedEntries.push({
				job: entry.job,
				stageKey: entry.stageKey,
				stage: { ...entry.stage },
			});
		}
	});
}

export function getOccupyingEntry(
	postId: string,
	slotIndex: number,
	model: GanttModel,
): StageEntry | null {
	return (
		getStages(model).find(
			entry =>
				entry.stage.postId === postId &&
				slotIndex >= entry.stage.startSlot &&
				slotIndex < entry.stage.startSlot + entry.stage.duration,
		) ?? null
	);
}

export function canPlaceStage(
	jobId: string,
	stageKey: string,
	postId: string,
	startSlot: number,
	duration: number,
	model: GanttModel,
): boolean {
	if (!fitsTimeline(startSlot, duration, model)) {
		return false;
	}

	const job = getJob(model, jobId);
	if (job) {
		const nextEndSlotExclusive = startSlot + duration;
		const arrivalStartSlot = getArrivalToStoMinSlot(job, model);
		if (startSlot < arrivalStartSlot) {
			return false;
		}
		if (stageKey === 'stageRepair' && job.stageDiagnostic) {
			const diagnosticEndSlotExclusive =
				job.stageDiagnostic.startSlot + job.stageDiagnostic.duration;
			if (startSlot < diagnosticEndSlotExclusive) {
				return false;
			}
		}
		if (stageKey === 'stageDiagnostic' && job.stageRepair) {
			if (nextEndSlotExclusive > job.stageRepair.startSlot) {
				return false;
			}
		}
	}

	if (!model.allowCrossPostRepair && stageKey === 'stageRepair') {
		if (job?.stageDiagnostic && job.stageDiagnostic.postId !== postId) {
			return false;
		}
	}

	for (let offset = 0; offset < duration; offset += 1) {
		const slotIndex = startSlot + offset;
		const collision = getStages(model).some(entry => {
			if (entry.job.id === jobId && entry.stageKey === stageKey) {
				return false;
			}
			return (
				entry.stage.postId === postId &&
				slotIndex >= entry.stage.startSlot &&
				slotIndex < entry.stage.startSlot + entry.stage.duration
			);
		});
		if (collision) {
			return false;
		}
	}

	return true;
}

export function canPlaceStageAgainstEntries(
	jobId: string,
	stageKey: string,
	postId: string,
	startSlot: number,
	duration: number,
	placedEntries: PlacedStageEntry[],
	model: GanttModel,
): boolean {
	if (!fitsTimeline(startSlot, duration, model)) {
		return false;
	}

	const job = getJob(model, jobId);
	if (job) {
		const nextEndSlotExclusive = startSlot + duration;
		const arrivalStartSlot = getArrivalToStoMinSlot(job, model);
		if (startSlot < arrivalStartSlot) {
			return false;
		}
		if (stageKey === 'stageRepair' && job.stageDiagnostic) {
			const diagnosticEndSlotExclusive =
				job.stageDiagnostic.startSlot + job.stageDiagnostic.duration;
			if (startSlot < diagnosticEndSlotExclusive) {
				return false;
			}
		}
		if (stageKey === 'stageDiagnostic' && job.stageRepair) {
			if (nextEndSlotExclusive > job.stageRepair.startSlot) {
				return false;
			}
		}
	}

	if (!model.allowCrossPostRepair && stageKey === 'stageRepair') {
		if (job?.stageDiagnostic && job.stageDiagnostic.postId !== postId) {
			return false;
		}
	}

	for (let offset = 0; offset < duration; offset += 1) {
		const slotIndex = startSlot + offset;
		const collision = placedEntries.some(
			entry =>
				!(entry.job.id === jobId && entry.stageKey === stageKey) &&
				entry.stage.postId === postId &&
				slotIndex >= entry.stage.startSlot &&
				slotIndex < entry.stage.startSlot + entry.stage.duration,
		);
		if (collision) {
			return false;
		}
	}

	return true;
}

export function isOccupied(postId: string, slotIndex: number, model: GanttModel): boolean {
	return getStages(model).some(
		({ stage }) =>
			stage.postId === postId &&
			slotIndex >= stage.startSlot &&
			slotIndex < stage.startSlot + stage.duration,
	);
}

export function isRangeFreeForEntries(
	postId: string,
	startSlot: number,
	duration: number,
	entries: PlacedStageEntry[],
	model: GanttModel,
): boolean {
	if (!fitsTimeline(startSlot, duration, model)) {
		return false;
	}
	for (let offset = 0; offset < duration; offset += 1) {
		const slotIndex = startSlot + offset;
		const collision = entries.some(
			entry =>
				entry.stage.postId === postId &&
				slotIndex >= entry.stage.startSlot &&
				slotIndex < entry.stage.startSlot + entry.stage.duration,
		);
		if (collision) {
			return false;
		}
	}
	return true;
}

export function getMaxFittableDurationForEntries(
	postId: string,
	startSlot: number,
	requestedDuration: number,
	entries: PlacedStageEntry[],
	model: GanttModel,
): number {
	let available = 0;
	const maxDuration = Math.max(requestedDuration, 1);
	for (let offset = 0; offset < maxDuration; offset += 1) {
		const slotIndex = startSlot + offset;
		if (
			!fitsTimeline(slotIndex, 1, model) ||
			!isRangeFreeForEntries(postId, slotIndex, 1, entries, model)
		) {
			break;
		}
		available += 1;
	}
	return available;
}

export function isRangeFree(
	postId: string,
	startSlot: number,
	duration: number,
	model: GanttModel,
): boolean {
	return canPlaceStage('__free__', '__free__', postId, startSlot, duration, model);
}

export function getMaxFittableDuration(
	postId: string,
	startSlot: number,
	requestedDuration: number,
	model: GanttModel,
): number {
	let available = 0;
	const maxDuration = Math.max(requestedDuration, 1);
	for (let offset = 0; offset < maxDuration; offset += 1) {
		const slotIndex = startSlot + offset;
		if (!fitsTimeline(slotIndex, 1, model) || isOccupied(postId, slotIndex, model)) {
			break;
		}
		available += 1;
	}
	return available;
}

export function fitsTimeline(
	startSlot: number,
	duration: number,
	model: Pick<GanttModel, 'days'>,
): boolean {
	if (startSlot < 0 || duration < 1) {
		return false;
	}
	return startSlot + duration <= model.days.length * HOURS_PER_DAY;
}

export function repairPlacementSearchStartAfterDiagnostic(
	diagnosticStartSlot: number,
	diagnosticDuration: number,
	noLagBeforeRepairSlotSearch: boolean,
): number {
	const afterDiag = diagnosticStartSlot + diagnosticDuration;
	return noLagBeforeRepairSlotSearch ? afterDiag : afterDiag + HALF_WORKDAY_SLOTS;
}

export function isLastHourSlotOfWorkday(slotIndex: number): boolean {
	return slotIndex % HOURS_PER_DAY === HOURS_PER_DAY - 1;
}

export function getNextSchedulableSlotIndex(
	model: Pick<GanttModel, 'days'>,
	referenceDate: Date,
): number {
	const totalSlots = model.days.length * HOURS_PER_DAY;
	let slotIndex = getFirstPlannableSlotIndex(model, referenceDate);
	while (slotIndex < totalSlots && isLastHourSlotOfWorkday(slotIndex)) {
		slotIndex += 1;
	}
	return Math.min(slotIndex, totalSlots);
}

export function getRepairPlanningSearchStartSlot(
	job: Job,
	model: Pick<GanttModel, 'days'>,
	now: Date,
	options?: { noLagBeforeRepairSlotSearch?: boolean },
): number {
	const arrivalStartSlot = getArrivalToStoMinSlot(job, model);
	const currentStartSlot = getNextSchedulableSlotIndex(model, now);
	if (!job.stageDiagnostic) {
		return Math.max(arrivalStartSlot, currentStartSlot);
	}
	const diagnosticDrivenStartSlot = repairPlacementSearchStartAfterDiagnostic(
		job.stageDiagnostic.startSlot,
		job.stageDiagnostic.duration,
		options?.noLagBeforeRepairSlotSearch ?? true,
	);
	return Math.max(arrivalStartSlot, currentStartSlot, diagnosticDrivenStartSlot);
}

export type FindRepairPlacementOptions = {
	skipStartAtLastHourOfDay?: boolean;
};

export function findRepairPlacementAfter(
	preferredPostId: string,
	startSlot: number,
	requestedDuration: number,
	model: GanttModel,
	options?: FindRepairPlacementOptions,
): Placement | null {
	const skipLastHour = options?.skipStartAtLastHourOfDay === true;
	const orderedPosts = model.allowCrossPostRepair
		? [
				preferredPostId,
				...model.posts
					.map((p: PostDef) => p.id)
					.filter((pid: string) => pid !== preferredPostId),
			]
		: [preferredPostId];
	let firstPartial: Placement | null = null;

	for (let slotIndex = startSlot; slotIndex < model.days.length * HOURS_PER_DAY; slotIndex += 1) {
		if (skipLastHour && isLastHourSlotOfWorkday(slotIndex)) {
			continue;
		}
		for (const postId of orderedPosts) {
			const available = getMaxFittableDuration(postId, slotIndex, requestedDuration, model);
			if (available >= requestedDuration) {
				return {
					postId,
					startSlot: slotIndex,
					actualDuration: requestedDuration,
				};
			}
			if (!firstPartial && available > 0) {
				firstPartial = {
					postId,
					startSlot: slotIndex,
					actualDuration: available,
				};
			}
		}
	}

	return firstPartial;
}

export function findEarliestDiagnosticPlacementForPost(
	postId: string,
	entries: StageEntry[],
	model: GanttModel,
): Placement | null {
	const placed: PlacedStageEntry[] = entries.map(e => ({
		job: e.job,
		stageKey: e.stageKey,
		stage: e.stage,
	}));
	let firstPartial: Placement | null = null;
	for (let slotIndex = 0; slotIndex < model.days.length * HOURS_PER_DAY; slotIndex += 1) {
		if (isLastHourSlotOfWorkday(slotIndex)) {
			continue;
		}
		const available = getMaxFittableDurationForEntries(postId, slotIndex, 4, placed, model);
		if (available >= 4) {
			return { postId, startSlot: slotIndex, actualDuration: 4 };
		}
		if (!firstPartial && available > 0) {
			firstPartial = { postId, startSlot: slotIndex, actualDuration: available };
		}
	}
	return firstPartial;
}

export type DiagnosticRepairChain = {
	postId: string;
	diagnostic: Placement;
	repair: Placement;
	repairEndExclusive: number;
};

export type DiagnosticRepairChainRow = {
	postId: string;
	chain: DiagnosticRepairChain | null;
};

const REPAIR_PLAN_HOURS = 8;

/** Последний занятый слот цепочки (ремонт) — для проверки «всё в один календарный день». */
function diagnosticRepairChainLastOccupiedSlot(chain: DiagnosticRepairChain): number {
	return chain.repairEndExclusive - 1;
}

/**
 * Дефектовка и ремонт укладываются в один календарный рабочий день (по индексу дня в сетке).
 */
export function diagnosticRepairChainOccupancyWithinSingleCalendarDay(
	chain: DiagnosticRepairChain,
): boolean {
	const lastOcc = diagnosticRepairChainLastOccupiedSlot(chain);
	if (lastOcc < 0) {
		return true;
	}
	const diagDay = Math.floor(chain.diagnostic.startSlot / HOURS_PER_DAY);
	const lastDay = Math.floor(lastOcc / HOURS_PER_DAY);
	return diagDay === lastDay;
}

/**
 * Конец ремонта — на границе 9:00 следующего календарного дня (exclusive boundary делится на длину дня).
 * Типичный случай: «ленточка» упирается в утро следующего дня при отображении.
 */
function diagnosticRepairChainEndsAtNextDayNineBoundary(chain: DiagnosticRepairChain): boolean {
	return chain.repairEndExclusive > 0 && chain.repairEndExclusive % HOURS_PER_DAY === 0;
}

function tryShiftDiagnosticRepairChainOneHourEarlier(
	chain: DiagnosticRepairChain,
	model: GanttModel,
	noLagBeforeRepairSlotSearch: boolean,
	minDiagnosticStartSlotIndex: number,
	diagnosticDuration: number,
): DiagnosticRepairChain | null {
	const newDiagStart = chain.diagnostic.startSlot - 1;
	if (newDiagStart < minDiagnosticStartSlotIndex) {
		return null;
	}
	if (isLastHourSlotOfWorkday(newDiagStart)) {
		return null;
	}
	if (!isRangeFree(chain.postId, newDiagStart, diagnosticDuration, model)) {
		return null;
	}
	const repairFrom = repairPlacementSearchStartAfterDiagnostic(
		newDiagStart,
		diagnosticDuration,
		noLagBeforeRepairSlotSearch,
	);
	const repair = findRepairPlacementAfter(chain.postId, repairFrom, REPAIR_PLAN_HOURS, model, {
		skipStartAtLastHourOfDay: true,
	});
	if (!repair || repair.actualDuration < REPAIR_PLAN_HOURS) {
		return null;
	}
	const newRepairEndExclusive = repair.startSlot + repair.actualDuration;
	if (newRepairEndExclusive >= chain.repairEndExclusive) {
		return null;
	}
	return {
		postId: chain.postId,
		diagnostic: {
			postId: chain.postId,
			startSlot: newDiagStart,
			actualDuration: diagnosticDuration,
		},
		repair,
		repairEndExclusive: newRepairEndExclusive,
	};
}

/**
 * Если цепочка упирается в 9:00 следующего дня, но тем же полным объёмом (без сжатия) можно
 * сдвинуть дефектовку раньше на целые часы и уложить занятость в один день — делаем это.
 * Правило «не начинать с 17:00» сохраняется через `isLastHourSlotOfWorkday` и findRepairPlacementAfter.
 */
export function optimizeDiagnosticRepairChainShiftEarlierForSameDay(
	chain: DiagnosticRepairChain | null,
	model: GanttModel,
	noLagBeforeRepairSlotSearch: boolean,
	minDiagnosticStartSlotIndex: number,
	diagnosticDuration: number,
): DiagnosticRepairChain | null {
	if (!chain) {
		return null;
	}
	const eligible =
		diagnosticRepairChainEndsAtNextDayNineBoundary(chain) &&
		!diagnosticRepairChainOccupancyWithinSingleCalendarDay(chain);
	if (!eligible) {
		return chain;
	}

	const original = chain;
	let current = chain;
	while (true) {
		const next = tryShiftDiagnosticRepairChainOneHourEarlier(
			current,
			model,
			noLagBeforeRepairSlotSearch,
			minDiagnosticStartSlotIndex,
			diagnosticDuration,
		);
		if (!next) {
			break;
		}
		const wasSingle = diagnosticRepairChainOccupancyWithinSingleCalendarDay(current);
		const nextSingle = diagnosticRepairChainOccupancyWithinSingleCalendarDay(next);
		if (wasSingle && !nextSingle) {
			break;
		}
		current = next;
	}

	return diagnosticRepairChainOccupancyWithinSingleCalendarDay(current) ? current : original;
}

export function findDiagnosticRepairChainsAllPostsSortedByRepairEnd(
	model: GanttModel,
	diagnosticRequested: number,
	noLagBeforeRepairSlotSearch: boolean,
	options?: { minDiagnosticStartSlotIndex?: number },
): DiagnosticRepairChainRow[] {
	const cap = Math.max(Math.floor(diagnosticRequested), 1);
	const skipLastHour = true;
	const total = model.days.length * HOURS_PER_DAY;
	const minSlot = Math.max(0, Math.min(options?.minDiagnosticStartSlotIndex ?? 0, total));

	const postOrder = new Map<string, number>(
		model.posts.map((p: PostDef, i: number) => [p.id, i] as const),
	);
	const rows: DiagnosticRepairChainRow[] = [];

	for (const post of model.posts) {
		let best: DiagnosticRepairChain | null = null;

		for (let slotIndex = minSlot; slotIndex < total; slotIndex += 1) {
			if (isLastHourSlotOfWorkday(slotIndex)) {
				continue;
			}
			const available = getMaxFittableDuration(post.id, slotIndex, cap, model);
			if (available < cap) {
				continue;
			}
			const actualDiag = cap;
			const repairFrom = repairPlacementSearchStartAfterDiagnostic(
				slotIndex,
				actualDiag,
				noLagBeforeRepairSlotSearch,
			);
			const repair = findRepairPlacementAfter(post.id, repairFrom, REPAIR_PLAN_HOURS, model, {
				skipStartAtLastHourOfDay: skipLastHour,
			});
			if (!repair || repair.actualDuration < REPAIR_PLAN_HOURS) {
				continue;
			}
			const repairEndExclusive = repair.startSlot + repair.actualDuration;
			if (!best) {
				best = {
					postId: post.id,
					diagnostic: {
						postId: post.id,
						startSlot: slotIndex,
						actualDuration: actualDiag,
					},
					repair,
					repairEndExclusive,
				};
				continue;
			}
			if (repairEndExclusive < best.repairEndExclusive) {
				best = {
					postId: post.id,
					diagnostic: {
						postId: post.id,
						startSlot: slotIndex,
						actualDuration: actualDiag,
					},
					repair,
					repairEndExclusive,
				};
			} else if (repairEndExclusive === best.repairEndExclusive) {
				if (slotIndex < best.diagnostic.startSlot) {
					best = {
						postId: post.id,
						diagnostic: {
							postId: post.id,
							startSlot: slotIndex,
							actualDuration: actualDiag,
						},
						repair,
						repairEndExclusive,
					};
				}
			}
		}

		const optimized =
			best != null
				? optimizeDiagnosticRepairChainShiftEarlierForSameDay(
						best,
						model,
						noLagBeforeRepairSlotSearch,
						minSlot,
						cap,
					)
				: null;
		rows.push({ postId: post.id, chain: optimized });
	}

	rows.sort((a, b) => {
		const ca = a.chain;
		const cb = b.chain;
		const aHas = ca != null;
		const bHas = cb != null;
		if (aHas && bHas && ca != null && cb != null) {
			if (ca.repairEndExclusive !== cb.repairEndExclusive) {
				return ca.repairEndExclusive - cb.repairEndExclusive;
			}
			if (ca.diagnostic.startSlot !== cb.diagnostic.startSlot) {
				return ca.diagnostic.startSlot - cb.diagnostic.startSlot;
			}
		}
		if (aHas && !bHas) {
			return -1;
		}
		if (!aHas && bHas) {
			return 1;
		}
		return (postOrder.get(a.postId) ?? 0) - (postOrder.get(b.postId) ?? 0);
	});

	return rows;
}

export function findDiagnosticRepairChainForPost(
	model: GanttModel,
	postId: string,
	diagnosticRequested: number,
	noLagBeforeRepairSlotSearch: boolean,
	options?: { minDiagnosticStartSlotIndex?: number },
): DiagnosticRepairChain | null {
	const rows = findDiagnosticRepairChainsAllPostsSortedByRepairEnd(
		model,
		diagnosticRequested,
		noLagBeforeRepairSlotSearch,
		options,
	);
	return rows.find(r => r.postId === postId)?.chain ?? null;
}

export function findRepairPlacementAfterInEntries(
	preferredPostId: string,
	startSlot: number,
	requestedDuration: number,
	entries: StageEntry[],
	model: GanttModel,
	options?: FindRepairPlacementOptions,
): Placement | null {
	const skipLastHour = options?.skipStartAtLastHourOfDay === true;
	const placed: PlacedStageEntry[] = entries.map(e => ({
		job: e.job,
		stageKey: e.stageKey,
		stage: e.stage,
	}));
	const orderedPosts = model.allowCrossPostRepair
		? [
				preferredPostId,
				...model.posts
					.map((p: PostDef) => p.id)
					.filter((pid: string) => pid !== preferredPostId),
			]
		: [preferredPostId];
	let firstPartial: Placement | null = null;

	for (let slotIndex = startSlot; slotIndex < model.days.length * HOURS_PER_DAY; slotIndex += 1) {
		if (skipLastHour && isLastHourSlotOfWorkday(slotIndex)) {
			continue;
		}
		for (const postId of orderedPosts) {
			const available = getMaxFittableDurationForEntries(
				postId,
				slotIndex,
				requestedDuration,
				placed,
				model,
			);
			if (available >= requestedDuration) {
				return {
					postId,
					startSlot: slotIndex,
					actualDuration: requestedDuration,
				};
			}
			if (!firstPartial && available > 0) {
				firstPartial = {
					postId,
					startSlot: slotIndex,
					actualDuration: available,
				};
			}
		}
	}

	return firstPartial;
}

export function findFirstFreeRepairSlot(model: GanttModel): {
	postId: string;
	startSlot: number;
} | null {
	for (let dayIndex = 0; dayIndex < model.days.length; dayIndex += 1) {
		for (const post of model.posts) {
			for (let hour = 0; hour <= HOURS_PER_DAY - 1; hour += 1) {
				const startSlot = slotIndexFrom(dayIndex, hour);
				if (isRangeFree(post.id, startSlot, 8, model)) {
					return { postId: post.id, startSlot };
				}
			}
		}
	}
	return null;
}

export function getPostLoad(postId: string, model: GanttModel): { busy: number; capacity: number } {
	const stages = getStages(model).filter(e => e.stage.postId === postId);
	return {
		busy: stages.reduce((sum, e) => sum + e.stage.duration, 0),
		capacity: model.days.length * HOURS_PER_DAY,
	};
}

export function getDaySummary(dayIndex: number, model: GanttModel) {
	const busy = model.posts.reduce((sum: number, post: PostDef) => {
		let local = 0;
		for (let hour = 0; hour < HOURS_PER_DAY; hour += 1) {
			if (isOccupied(post.id, slotIndexFrom(dayIndex, hour), model)) {
				local += 1;
			}
		}
		return sum + local;
	}, 0);

	const freeDiagnostic = model.posts.reduce((sum: number, post: PostDef) => {
		let local = 0;
		for (let hour = 0; hour <= HOURS_PER_DAY - 1; hour += 1) {
			if (isRangeFree(post.id, slotIndexFrom(dayIndex, hour), 4, model)) {
				local += 1;
			}
		}
		return sum + local;
	}, 0);

	const freeRepair = model.posts.reduce((sum: number, post: PostDef) => {
		let local = 0;
		for (let hour = 0; hour <= HOURS_PER_DAY - 1; hour += 1) {
			if (isRangeFree(post.id, slotIndexFrom(dayIndex, hour), 8, model)) {
				local += 1;
			}
		}
		return sum + local;
	}, 0);

	return {
		busy,
		capacity: model.posts.length * HOURS_PER_DAY,
		freeDiagnostic,
		freeRepair,
	};
}

export function getDayLoadText(dayIndex: number, model: GanttModel): string {
	const summary = getDaySummary(dayIndex, model);
	return `${Math.round((summary.busy / summary.capacity) * 100)}% занято`;
}

export function getDiagnosticForecastByPost(model: GanttModel) {
	const guaranteedEntries = getStages(model);
	const optimisticEntries = getStages(model).filter(
		e => !(e.stage.kind === 'repair' && e.stage.status === 'reserved'),
	);

	return model.posts.map((post: PostDef) => {
		const guaranteed = findEarliestDiagnosticPlacementForPost(
			post.id,
			guaranteedEntries,
			model,
		);
		const optimistic = findEarliestDiagnosticPlacementForPost(
			post.id,
			optimisticEntries,
			model,
		);
		return {
			postId: post.id,
			guaranteed,
			optimistic: isEarlierPlacement(optimistic, guaranteed) ? optimistic : null,
		};
	});
}

export function getRepairForecastByPost(model: GanttModel) {
	const guaranteedEntries = getStages(model);
	const optimisticEntries = getStages(model).filter(
		e => !(e.stage.kind === 'repair' && e.stage.status === 'reserved'),
	);

	return model.posts.map((post: PostDef) => {
		const diagnosticGuaranteed = findEarliestDiagnosticPlacementForPost(
			post.id,
			guaranteedEntries,
			model,
		);
		const diagnosticOptimistic = findEarliestDiagnosticPlacementForPost(
			post.id,
			optimisticEntries,
			model,
		);
		const guaranteed = diagnosticGuaranteed
			? findRepairPlacementAfterInEntries(
					post.id,
					diagnosticGuaranteed.startSlot + diagnosticGuaranteed.actualDuration,
					8,
					guaranteedEntries,
					model,
					{ skipStartAtLastHourOfDay: true },
				)
			: null;
		const optimistic = diagnosticOptimistic
			? findRepairPlacementAfterInEntries(
					post.id,
					diagnosticOptimistic.startSlot + diagnosticOptimistic.actualDuration,
					8,
					optimisticEntries,
					model,
					{ skipStartAtLastHourOfDay: true },
				)
			: null;

		return {
			postId: post.id,
			guaranteed,
			optimistic: isEarlierPlacement(optimistic, guaranteed) ? optimistic : null,
		};
	});
}

export function buildPostForecastText(
	postId: string,
	diagnostic: ReturnType<typeof getDiagnosticForecastByPost>[number] | undefined,
	repair: ReturnType<typeof getRepairForecastByPost>[number] | undefined,
	model: GanttModel,
): string {
	const diagnosticText = diagnostic?.guaranteed
		? `можем взять дефектовку ${formatPlacement(diagnostic.guaranteed, 4, model)}`
		: 'в текущем горизонте дефектовку поставить некуда';
	const repairText = repair?.guaranteed
		? `ремонт после нее прогнозируем ${formatPlacement(repair.guaranteed, 8, model)}`
		: 'ремонт после нее в текущем горизонте пока не прогнозируется';
	const earlyDiagnosticText = diagnostic?.optimistic
		? `Если один из резервов снимется, дефектовку можем начать раньше: ${formatPlacement(diagnostic.optimistic, 4, model)}.`
		: '';
	const earlyRepairText = repair?.optimistic
		? `Ремонт тоже может сдвинуться раньше: ${formatPlacement(repair.optimistic, 8, model)}.`
		: '';

	return `<strong>${getPostName(model, postId)}:</strong> ${diagnosticText}, ${repairText}. ${earlyDiagnosticText} ${earlyRepairText}`
		.replace(/\s+/g, ' ')
		.trim();
}

export function canDropJob(
	job: Job | undefined,
	postId: string,
	slotIndex: number,
	model: GanttModel,
): boolean {
	if (!job) {
		return false;
	}

	const status = getJobStatus(job).code;
	if (status === 'new') {
		return canPlaceStage(job.id, 'stageDiagnostic', postId, slotIndex, 4, model);
	}

	/**
	 * Дроп с Kanban на сетку ставит ремонт, только пока слота ремонта ещё нет
	 * (дефектовка уже на графике — `diagnostic-planned`, либо сняли резерв / нужен перенос).
	 */
	if (status === 'diagnostic-planned' && !job.stageRepair) {
		if (
			!model.allowCrossPostRepair &&
			job.stageDiagnostic &&
			job.stageDiagnostic.postId !== postId
		) {
			return false;
		}
		const maxDur = getMaxFittableDuration(postId, slotIndex, 8, model);
		const dur = Math.min(8, maxDur);
		if (dur < 1) {
			return false;
		}
		return canPlaceStage(job.id, 'stageRepair', postId, slotIndex, dur, model);
	}

	if (status === 'diagnostic-done' || status === 'needs-replan') {
		if (
			!model.allowCrossPostRepair &&
			job.stageDiagnostic &&
			job.stageDiagnostic.postId !== postId
		) {
			return false;
		}
		const maxDur = getMaxFittableDuration(postId, slotIndex, 8, model);
		const dur = Math.min(8, maxDur);
		if (dur < 1) {
			return false;
		}
		return canPlaceStage(job.id, 'stageRepair', postId, slotIndex, dur, model);
	}

	return false;
}

/** Перетаскивание с Kanban на сетку: только пока можно поставить дефектовку (`new`) или слот ремонта ещё не занят. */
export function kanbanJobDraggableToGantt(job: Job): boolean {
	const code = getJobStatus(job).code;
	return (
		code === 'new' ||
		code === 'diagnostic-planned' ||
		code === 'diagnostic-done' ||
		code === 'needs-replan'
	);
}

export function applyJobDrop(
	job: Job,
	postId: string,
	slotIndex: number,
	model: GanttModel,
	nowMs: number = Date.now(),
): void {
	const status = getJobStatus(job).code;

	if (status === 'new') {
		job.stageDiagnostic = createStage('diagnostic', 'planned', postId, slotIndex, 4);
		job.stageRepair = null;
		job.needsReplan = false;
		job.repairApprovalExpiresAt = null;
		return;
	}

	if (status === 'diagnostic-planned' && !job.stageRepair) {
		const maxDur = getMaxFittableDuration(postId, slotIndex, 8, model);
		const dur = Math.min(8, maxDur);
		job.stageRepair = createStage('repair', 'reserved', postId, slotIndex, dur);
		job.repairReservedAt = nowMs;
		job.repairApprovalExpiresAt = null;
		job.needsReplan = false;
		return;
	}

	if (status === 'diagnostic-done' || status === 'needs-replan') {
		const maxDur = getMaxFittableDuration(postId, slotIndex, 8, model);
		const dur = Math.min(8, maxDur);
		job.stageRepair = createStage('repair', 'confirmed', postId, slotIndex, dur);
		job.repairApprovalExpiresAt = null;
		job.repairConfirmedAt = nowMs;
		job.repairReservedAt = undefined;
		job.needsReplan = false;
	}
}

export function alignDoneStageToCurrentHour(
	job: Job,
	stageKey: 'stageDiagnostic' | 'stageRepair',
	now: Date,
	model: GanttModel,
): Date {
	const stage = job[stageKey];
	if (!stage) {
		return now;
	}

	const totalSlots = model.days.length * HOURS_PER_DAY;
	const originalDuration = stage.duration;
	const originalEndSlot = stage.startSlot + originalDuration;
	let targetBoundarySlot = getFirstPlannableSlotIndex(model, now);
	if (targetBoundarySlot >= totalSlots) {
		targetBoundarySlot = totalSlots;
	}
	targetBoundarySlot = Math.max(stage.startSlot + 1, targetBoundarySlot);

	for (
		let boundarySlot = targetBoundarySlot;
		boundarySlot >= stage.startSlot + 1;
		boundarySlot -= 1
	) {
		const nextDuration = boundarySlot - stage.startSlot;
		if (canPlaceStage(job.id, stageKey, stage.postId, stage.startSlot, nextDuration, model)) {
			stage.duration = nextDuration;
			return getSlotStartDate(boundarySlot, model) ?? now;
		}
	}

	stage.duration = originalDuration;
	return getSlotStartDate(originalEndSlot, model) ?? now;
}

export function handleJobAction(
	model: GanttModel,
	jobId: string,
	action: string,
	options?: { now?: Date; nowMs?: number },
): void {
	const job = getJob(model, jobId);
	if (!job) {
		return;
	}
	const now = options?.now ?? (options?.nowMs != null ? new Date(options.nowMs) : new Date());
	const nowMs = options?.nowMs ?? now.getTime();

	if (action === 'finish-diagnostic' && job.stageDiagnostic) {
		alignDoneStageToCurrentHour(job, 'stageDiagnostic', now, model);
		job.stageDiagnostic.status = 'done';
		job.diagnosticDone = true;

		if (!job.stageRepair) {
			const repairPlacement = findRepairPlacementAfter(
				job.stageDiagnostic.postId,
				getRepairPlanningSearchStartSlot(job, model, now, {
					noLagBeforeRepairSlotSearch: true,
				}),
				8,
				model,
				{ skipStartAtLastHourOfDay: true },
			);

			if (repairPlacement) {
				job.stageRepair = createStage(
					'repair',
					'reserved',
					repairPlacement.postId,
					repairPlacement.startSlot,
					repairPlacement.actualDuration,
				);
				job.repairReservedAt = nowMs;
			} else {
				job.repairKanbanColumnId = 'approval';
				job.needsReplan = true;
			}
		} else if (job.stageRepair.status === 'reserved' && job.repairApprovalExpiresAt == null) {
			/* Ремонт зарезервирован ещё при приёме; отсчёт для клиента — только после дефектовки. */
			job.repairReservedAt = job.repairReservedAt ?? nowMs;
		}
	}

	if (action === 'confirm-repair' && job.stageRepair) {
		job.stageRepair.status = 'confirmed';
		job.repairApprovalExpiresAt = null;
		job.repairConfirmedAt = job.repairConfirmedAt || nowMs;
		job.needsReplan = false;
	}

	if (action === 'finish-repair' && job.stageRepair) {
		alignDoneStageToCurrentHour(job, 'stageRepair', now, model);
		job.stageRepair.status = 'done';
		job.repairApprovalExpiresAt = null;
		job.needsReplan = false;
	}

	if (action === 'release-repair-reservation') {
		job.stageRepair = null;
		job.repairApprovalExpiresAt = null;
		job.repairConfirmedAt = undefined;
		job.repairReservedAt = undefined;
		job.diagnosticDone = true;
		job.needsReplan = true;
		compactSchedule(model);
	}

	if (action === 'cancel-repair') {
		job.stageRepair = null;
		job.repairApprovalExpiresAt = null;
		job.repairConfirmedAt = undefined;
		job.repairReservedAt = undefined;
		job.diagnosticDone = true;
		job.needsReplan = false;
		compactSchedule(model);
	}

	if (action === 'clear-replan') {
		job.needsReplan = false;
	}

	normalizeRepairApprovalTimer(job, model);
}

export function buildJobTooltip(job: Job, model: GanttModel, nowMs: number = Date.now()): string {
	const lines = [`<strong>${job.name}</strong>`, `Статус: ${getJobStatus(job).label}`];
	const car = (job.car ?? '').trim();
	if (car && car !== '—') {
		lines.splice(1, 0, car);
	}
	if (job.stageDiagnostic) {
		lines.push(
			`Дефектовка: ${getPostName(model, job.stageDiagnostic.postId)}, ${formatStageDay(job.stageDiagnostic, model)}, ${formatWindow(job.stageDiagnostic, model)}`,
		);
	}
	if (job.stageRepair) {
		lines.push(
			`${job.stageRepair.status === 'reserved' ? 'Резерв' : 'Ремонт'}: ${getPostName(model, job.stageRepair.postId)}, ${formatStageDay(job.stageRepair, model)}, ${formatWindow(job.stageRepair, model)}`,
		);
	}
	const countdown = getReservationCountdown(job, nowMs);
	if (countdown) {
		lines.push(countdown.label);
	}
	return lines.join('<br>');
}

export function buildStageTooltip(
	job: Job,
	stage: Stage,
	model: GanttModel,
	nowMs: number = Date.now(),
): string {
	const lines = [`<strong>${job.name}</strong>`];
	const car = (job.car ?? '').trim();
	if (car && car !== '—') {
		lines.push(car);
	}
	lines.push(
		getStageCaption(stage),
		`${getPostName(model, stage.postId)}, ${formatStageDay(stage, model)}, ${formatWindow(stage, model)}`,
	);
	const countdown = getReservationCountdown(job, nowMs);
	if (countdown && stage.kind === 'repair' && stage.status === 'reserved') {
		lines.push(countdown.label);
	}
	return lines.join('<br>');
}

export interface StageInteractionState {
	mode: 'move' | 'resize-left' | 'resize-right';
	jobId: string;
	stageKey: 'stageDiagnostic' | 'stageRepair';
	pointerSlotOffset: number;
	original: StageInteractionOriginal;
	preview: StageInteractionPreview;
}

export function buildStagePreview(
	interaction: StageInteractionState,
	postId: string,
	slotIndex: number,
	model: GanttModel,
): StageInteractionPreview {
	const { original } = interaction;

	if (interaction.mode === 'move') {
		const nextStartSlot = slotIndex - interaction.pointerSlotOffset;
		return {
			postId,
			startSlot: nextStartSlot,
			duration: original.duration,
			valid: canPlaceStage(
				interaction.jobId,
				interaction.stageKey,
				postId,
				nextStartSlot,
				original.duration,
				model,
			),
		};
	}

	if (postId !== original.postId) {
		return { ...original, valid: false };
	}

	const originalEnd = original.startSlot + original.duration - 1;

	if (interaction.mode === 'resize-left') {
		const nextDuration = originalEnd - slotIndex + 1;
		return {
			postId,
			startSlot: slotIndex,
			duration: nextDuration,
			valid: canResizeLeft(interaction, slotIndex, nextDuration, model),
		};
	}

	const nextDuration = slotIndex - original.startSlot + 1;
	return {
		postId,
		startSlot: original.startSlot,
		duration: nextDuration,
		valid: canResizeRight(interaction, slotIndex, nextDuration, model),
	};
}

export function canResizeLeft(
	interaction: StageInteractionState,
	nextStartSlot: number,
	nextDuration: number,
	model: GanttModel,
): boolean {
	if (nextDuration < 1) {
		return false;
	}
	return canPlaceStage(
		interaction.jobId,
		interaction.stageKey,
		interaction.original.postId,
		nextStartSlot,
		nextDuration,
		model,
	);
}

export function canResizeRight(
	interaction: StageInteractionState,
	nextEndSlot: number,
	nextDuration: number,
	model: GanttModel,
): boolean {
	if (nextDuration < 1) {
		return false;
	}
	void nextEndSlot;
	return canPlaceStage(
		interaction.jobId,
		interaction.stageKey,
		interaction.original.postId,
		interaction.original.startSlot,
		nextDuration,
		model,
	);
}

export function commitStagePreview(interaction: StageInteractionState, model: GanttModel): void {
	const job = getJob(model, interaction.jobId);
	if (!job) {
		return;
	}
	const stage = job[interaction.stageKey];
	if (!stage) {
		return;
	}

	stage.postId = interaction.preview.postId;
	stage.startSlot = interaction.preview.startSlot;
	stage.duration = interaction.preview.duration;
}

export function createDemoJobs(): Job[] {
	const demoArrivalAt = (dayOffset: number, hour: number): number => {
		const date = new Date();
		date.setHours(0, 0, 0, 0);
		date.setDate(date.getDate() + dayOffset);
		date.setHours(hour, 0, 0, 0);
		return date.getTime();
	};

	return [
		{
			id: 'KPP-304',
			name: 'КПП в дефектовке',
			car: 'Ford Focus',
			colorId: 'rose',
			repairKanbanColumnId: 'delivery-to-repair',
			warehouseReceivedAt: demoArrivalAt(0, 8),
			warehouseDriverName: 'Сидоров',
			repairDispatchedAt: demoArrivalAt(0, 10),
			repairDriverName: 'Козлов',
			arrivalToStoAt: demoArrivalAt(0, 9),
			stageDiagnostic: createStage('diagnostic', 'planned', 'post-1', slotIndexFrom(0, 0), 4),
			stageRepair: null,
			diagnosticDone: false,
			needsReplan: false,
			repairApprovalExpiresAt: null,
		},
		{
			id: 'KPP-305',
			name: 'КПП в резерве',
			car: 'Volvo XC60',
			colorId: 'emerald',
			repairKanbanColumnId: 'approval',
			warehouseReceivedAt: demoArrivalAt(1, 8),
			warehouseDriverName: 'Сидоров',
			repairDispatchedAt: demoArrivalAt(1, 9),
			repairDriverName: 'Козлов',
			arrivalToStoAt: demoArrivalAt(1, 9),
			stageDiagnostic: createStage('diagnostic', 'done', 'post-2', slotIndexFrom(1, 0), 4),
			stageRepair: createStage('repair', 'reserved', 'post-2', slotIndexFrom(1, 4), 8),
			diagnosticDone: true,
			needsReplan: false,
			repairApprovalExpiresAt: buildRepairApprovalExpiresAt(new Date()),
			repairReservedAt: Date.now(),
		},
		{
			id: 'KPP-306',
			name: 'КПП в ремонте',
			car: 'Nissan X-Trail',
			colorId: 'violet',
			repairKanbanColumnId: 'repair',
			warehouseReceivedAt: demoArrivalAt(0, 8),
			warehouseDriverName: 'Сидоров',
			repairDispatchedAt: demoArrivalAt(0, 10),
			repairDriverName: 'Козлов',
			arrivalToStoAt: demoArrivalAt(0, 13),
			stageDiagnostic: createStage('diagnostic', 'planned', 'post-1', slotIndexFrom(0, 4), 4),
			stageRepair: createStage('repair', 'confirmed', 'post-1', slotIndexFrom(1, 0), 8),
			diagnosticDone: false,
			needsReplan: false,
			repairApprovalExpiresAt: null,
			repairConfirmedAt: Date.now(),
		},
		// Доп. карточки для демо Kanban и прокрутки внутри колонки
		{
			id: 'KPP-307',
			name: 'Skoda Octavia — первичная заявка',
			car: 'Skoda Octavia',
			colorId: 'indigo',
			repairKanbanColumnId: 'repair-request',
			arrivalToStoAt: demoArrivalAt(0, 15),
			stageDiagnostic: null,
			stageRepair: null,
			diagnosticDone: false,
			needsReplan: false,
			repairApprovalExpiresAt: null,
		},
		{
			id: 'KPP-308',
			name: 'Kia Rio — звонок клиента',
			car: 'Kia Rio',
			colorId: 'cyan',
			repairKanbanColumnId: 'repair-request',
			arrivalToStoAt: demoArrivalAt(1, 10),
			stageDiagnostic: null,
			stageRepair: null,
			diagnosticDone: false,
			needsReplan: false,
			repairApprovalExpiresAt: null,
		},
		{
			id: 'KPP-309',
			name: 'VW Polo — ожидает приёмку',
			car: 'VW Polo',
			colorId: 'amber',
			repairKanbanColumnId: 'repair-request',
			arrivalToStoAt: demoArrivalAt(1, 14),
			stageDiagnostic: null,
			stageRepair: null,
			diagnosticDone: false,
			needsReplan: false,
			repairApprovalExpiresAt: null,
		},
		{
			id: 'KPP-310',
			name: 'Hyundai Solaris — черновик',
			car: 'Hyundai Solaris',
			colorId: 'rose',
			repairKanbanColumnId: 'repair-request',
			arrivalToStoAt: demoArrivalAt(2, 9),
			stageDiagnostic: null,
			stageRepair: null,
			diagnosticDone: false,
			needsReplan: false,
			repairApprovalExpiresAt: null,
		},
		{
			id: 'KPP-311',
			name: 'Mazda 6 — на складе',
			car: 'Mazda 6',
			colorId: 'emerald',
			repairKanbanColumnId: 'warehouse-in',
			warehouseReceivedAt: demoArrivalAt(0, 16),
			warehouseDriverName: 'Складов',
			arrivalToStoAt: demoArrivalAt(0, 16),
			stageDiagnostic: null,
			stageRepair: null,
			diagnosticDone: false,
			needsReplan: false,
			repairApprovalExpiresAt: null,
		},
		{
			id: 'KPP-312',
			name: 'Subaru Outback — приёмка',
			car: 'Subaru Outback',
			colorId: 'violet',
			repairKanbanColumnId: 'warehouse-in',
			warehouseReceivedAt: demoArrivalAt(1, 11),
			warehouseDriverName: 'Складов',
			arrivalToStoAt: demoArrivalAt(1, 11),
			stageDiagnostic: null,
			stageRepair: null,
			diagnosticDone: false,
			needsReplan: false,
			repairApprovalExpiresAt: null,
		},
		{
			id: 'KPP-313',
			name: 'BMW X3 — в пути в цех',
			car: 'BMW X3',
			colorId: 'indigo',
			repairKanbanColumnId: 'delivery-to-repair',
			warehouseReceivedAt: demoArrivalAt(0, 8),
			warehouseDriverName: 'Сидоров',
			repairDispatchedAt: demoArrivalAt(0, 12),
			repairDriverName: 'Козлов',
			arrivalToStoAt: demoArrivalAt(0, 12),
			stageDiagnostic: null,
			stageRepair: null,
			diagnosticDone: false,
			needsReplan: false,
			repairApprovalExpiresAt: null,
		},
		{
			id: 'KPP-314',
			name: 'Lada Vesta — возврат',
			car: 'Lada Vesta',
			colorId: 'cyan',
			repairKanbanColumnId: 'warehouse-return',
			warehouseReceivedAt: demoArrivalAt(0, 8),
			warehouseDriverName: 'Сидоров',
			repairDispatchedAt: demoArrivalAt(0, 10),
			repairDriverName: 'Козлов',
			returnedToWarehouseAt: demoArrivalAt(0, 17),
			returnDriverName: 'Возвратов',
			arrivalToStoAt: demoArrivalAt(0, 9),
			stageDiagnostic: null,
			stageRepair: null,
			diagnosticDone: false,
			needsReplan: false,
			repairApprovalExpiresAt: null,
		},
	];
}
