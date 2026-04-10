/**
 * KPI: рекомендации по коррекции месячных планов относительно годового плана подразделения (траектория).
 *
 * **Траектория (linear by working days):**
 * `workDaysYear = Σ workDaysPerMonth[m]`. Доля месяца `m` на год: `wd[m] / workDaysYear`.
 * Месячная цель по траектории: `monthlyTrajectory[m] = yearlyTarget * wd[m] / workDaysYear`.
 * Кумулятив к концу месяца `m`: `Σ monthlyTrajectory[0..m]`.
 *
 * **Зазор к перераспределению на будущие месяцы:**
 * Факт YTD для остатка года: `Σ fact[m]` для `m` от 0 до **текущего месяца включительно** (текущий — обычно MTD).
 * Остаток: `remainingForYear = yearlyTarget - этот_суммарный_факт`. Распределяем **только по месяцам после текущего**
 * (`m > currentMonthIndex0`) пропорционально `wd[m]`. **Текущий месяц** — план уже зафиксирован:
 * `recommended = approved` для `m <= currentMonthIndex0`.
 *
 * **Отклонение от траектории (gap):** только для `m <= currentMonthIndex0` (прошедшие и текущий); для будущих — `null`.
 *
 * **Команда, доли по сотрудникам:** вес = утверждённый план сотрудника в **текущем** месяце (как доля в плане команды на месяц).
 */

export type KpiPlanCorrectionMonthKey = string;

export type KpiPlanCorrectionMonthRow = {
	monthIndex0: number;
	monthKey: KpiPlanCorrectionMonthKey;
	isFixed: boolean;
	workDaysInMonth: number;
	approvedMonthlyPlan: number;
	factSales: number;
	/** Целевой месячный объём по траектории: yearlyTarget × (wd месяца / wd года). */
	monthlyTrajectoryTarget: number;
	/** Накопленная траектория с 1 янв. по конец этого месяца включительно. */
	cumulativeTrajectoryTarget: number;
	/** Накопленный факт с 1 янв. по конец этого месяца включительно. */
	cumulativeFactSales: number;
	/** cumulativeFactSales − cumulativeTrajectoryTarget; только для месяцев ≤ текущего, иначе null. */
	cumulativeGapVsTrajectory: number | null;
	/** Для прошлых месяцев совпадает с утверждённым планом; для текущего и будущих — рекомендация. */
	recommendedMonthlyPlan: number;
	/** recommendedMonthlyPlan / workDaysInMonth, округление как в KPI (Math.round); при wd=0 → 0. */
	recommendedDailyPlan: number;
};

export type KpiPlanCorrectionTeamMonthRow = KpiPlanCorrectionMonthRow & {
	/** Рекомендуемый месячный план по сотруднику (сумма по userId = recommendedMonthlyPlan строки команды). */
	perUserRecommendedMonthlyPlan: Record<string, number>;
};

/** Сотрудник: рекомендации на месяцы после текущего = доля от строки команды (план текущего месяца). */
export type KpiPlanCorrectionEmployeeAlignedWithTeamInput = {
	year: number;
	currentMonthIndex0: number;
	divisionYearlyPlan: number;
	workDaysPerMonth: readonly number[];
	approvedMonthlyPlan: readonly number[];
	factMonthlySales: readonly number[];
	/** Рекомендованный месячный план команды по каждому месяцу (12). */
	teamRecommendedMonthlyByMonth: readonly number[];
	/** План сотрудника и сумма планов команды в текущем месяце (доля для масштабирования). */
	employeeCurrentMonthPlan: number;
	teamCurrentMonthPlan: number;
	employeeYearlyTarget?: number | undefined;
	employeeFixedApprovedSum?: number | undefined;
	teamFixedApprovedSum?: number | undefined;
};

export type KpiPlanCorrectionEmployeeInput = {
	year: number;
	/** 0 = январь; «текущий» месяц и все раньше — зафиксированный план; перераспределение только на месяцы после. */
	currentMonthIndex0: number;
	divisionYearlyPlan: number;
	/** 12 значений; вызывающий код заполняет через PeriodService. */
	workDaysPerMonth: readonly number[];
	approvedMonthlyPlan: readonly number[];
	factMonthlySales: readonly number[];
	/** Явный годовой ориентир сотрудника; иначе выводится по правилам {@link resolveEmployeeYearlyTarget}. */
	employeeYearlyTarget?: number | undefined;
	/** Σ утверждённых планов сотрудника по зафиксированным месяцам (для пропорции от дивизиона). */
	employeeFixedApprovedSum?: number | undefined;
	/** Σ утверждённых планов команды по зафиксированным месяцам; знаменатель пропорции. */
	teamFixedApprovedSum?: number | undefined;
};

export type KpiPlanCorrectionEmployeeResult = {
	yearlyTargetUsed: number;
	workDaysInYear: number;
	rows: KpiPlanCorrectionMonthRow[];
};

export type KpiPlanCorrectionTeamInput = {
	year: number;
	currentMonthIndex0: number;
	divisionYearlyPlan: number;
	workDaysPerMonth: readonly number[];
	approvedByUser: Readonly<Record<string, readonly number[]>>;
	factByUser: Readonly<Record<string, readonly number[]>>;
	/** Порядок и состав участников для равного fallback; по умолчанию ключи из approvedByUser ∪ factByUser. */
	memberUserIds?: readonly string[] | undefined;
};

export type KpiPlanCorrectionTeamResult = {
	workDaysInYear: number;
	rows: KpiPlanCorrectionTeamMonthRow[];
};

const MONTHS = 12;

function assertLength12(name: string, arr: readonly number[] | undefined): void {
	if (!arr || arr.length !== MONTHS) {
		throw new Error(`${name}: ожидается массив длины ${MONTHS}`);
	}
}

export function kpiPlanCorrectionMonthKey(year: number, monthIndex0: number): KpiPlanCorrectionMonthKey {
	return `${year}-${String(monthIndex0 + 1).padStart(2, '0')}`;
}

/**
 * Годовой ориентир сотрудника:
 * 1) явный employeeYearlyTarget;
 * 2) иначе сумма всех 12 утверждённых планов, если все 12 заданы и сумма > 0;
 * 3) иначе divisionYearlyPlan × (employeeCurrentMonthPlan / teamCurrentMonthPlan), если teamCurrentMonthPlan > 0;
 * 4) иначе divisionYearlyPlan × (employeeFixedApprovedSum / teamFixedApprovedSum), если teamFixedApprovedSum > 0;
 * 5) иначе 0.
 */
export function resolveEmployeeYearlyTarget(input: {
	divisionYearlyPlan: number;
	approvedMonthlyPlan: readonly number[];
	employeeYearlyTarget?: number | undefined;
	employeeCurrentMonthPlan?: number | undefined;
	teamCurrentMonthPlan?: number | undefined;
	employeeFixedApprovedSum?: number | undefined;
	teamFixedApprovedSum?: number | undefined;
}): number {
	if (input.employeeYearlyTarget != null && Number.isFinite(input.employeeYearlyTarget)) {
		return Math.max(0, input.employeeYearlyTarget);
	}
	const plans = input.approvedMonthlyPlan;
	assertLength12('approvedMonthlyPlan', plans);
	const allTwelve = plans.every((v) => Number.isFinite(v));
	if (allTwelve) {
		const s = plans.reduce((a, b) => a + b, 0);
		if (s > 0) {
			return s;
		}
	}
	const teamCur = input.teamCurrentMonthPlan ?? 0;
	const empCur = input.employeeCurrentMonthPlan ?? 0;
	if (
		teamCur > 0 &&
		Number.isFinite(empCur) &&
		empCur >= 0 &&
		Number.isFinite(input.divisionYearlyPlan)
	) {
		return Math.max(0, (input.divisionYearlyPlan * empCur) / teamCur);
	}
	const team = input.teamFixedApprovedSum ?? 0;
	const emp = input.employeeFixedApprovedSum ?? 0;
	if (team > 0 && Number.isFinite(emp) && Number.isFinite(input.divisionYearlyPlan)) {
		return Math.max(0, (input.divisionYearlyPlan * emp) / team);
	}
	return 0;
}

function sumWorkDays(workDaysPerMonth: readonly number[]): number {
	let s = 0;
	for (let i = 0; i < MONTHS; i++) {
		s += Math.max(0, workDaysPerMonth[i] ?? 0);
	}
	return s;
}

/** Распределение целого total по весам (largest remainder), сумма результатов = total. */
export function distributeIntegerByWeights(total: number, weights: readonly number[]): number[] {
	const n = weights.length;
	if (n === 0) {
		return [];
	}
	const t = Math.round(total);
	const w = weights.map((x) => Math.max(0, x));
	const sumW = w.reduce((a, b) => a + b, 0);
	if (sumW <= 0) {
		const base = Math.trunc(t / n);
		let rem = t - base * n;
		return Array.from({ length: n }, (_, i) => base + (i < rem ? 1 : 0));
	}
	const raw = w.map((wi) => (t * wi) / sumW);
	const floors = raw.map((x) => Math.floor(x));
	let assigned = floors.reduce((a, b) => a + b, 0);
	let remainder = t - assigned;
	const fracOrder = raw
		.map((x, i) => ({ i, f: x - Math.floor(x) }))
		.sort((a, b) => b.f - a.f);
	const add = new Array(n).fill(0);
	for (let k = 0; k < remainder; k++) {
		add[fracOrder[k % n].i] += 1;
	}
	return floors.map((f, i) => f + add[i]);
}

function recommendedDailyFromMonthly(monthly: number, workDays: number): number {
	if (workDays <= 0) {
		return 0;
	}
	return Math.round(monthly / workDays);
}

function buildTrajectoryMonthly(
	yearlyTarget: number,
	workDaysPerMonth: readonly number[],
	workDaysInYear: number,
): number[] {
	if (workDaysInYear <= 0 || yearlyTarget <= 0) {
		return Array(MONTHS).fill(0);
	}
	return workDaysPerMonth.map((wd) => {
		const w = Math.max(0, wd);
		return (yearlyTarget * w) / workDaysInYear;
	});
}

function cumulativeSums(values: readonly number[]): number[] {
	const out: number[] = [];
	let s = 0;
	for (let i = 0; i < values.length; i++) {
		s += values[i] ?? 0;
		out.push(s);
	}
	return out;
}

/**
 * Остаток к цели на год: yearlyTarget − Σ fact с января по **текущий** месяц включительно
 * (факт за текущий месяц в БД — обычно MTD). Месяцы после текущего в сумму не входят.
 * Для прошлого отчётного года (`currentMonthIndex0 >= 12`) суммируются все 12 месяцев.
 * Отрицательный остаток (перевыполнение) → 0 для рекомендаций по будущим месяцам.
 */
export function remainingSalesTargetAfterFixedMonths(
	yearlyTarget: number,
	factMonthlySales: readonly number[],
	currentMonthIndex0: number,
): number {
	const upper =
		currentMonthIndex0 >= MONTHS ? MONTHS - 1 : Math.max(0, currentMonthIndex0);
	let knownFact = 0;
	for (let m = 0; m <= upper && m < MONTHS; m++) {
		knownFact += factMonthlySales[m] ?? 0;
	}
	const raw = yearlyTarget - knownFact;
	return raw > 0 ? raw : 0;
}

export type BuildRowsParams = {
	year: number;
	currentMonthIndex0: number;
	yearlyTarget: number;
	workDaysPerMonth: readonly number[];
	approvedMonthlyPlan: readonly number[];
	factMonthlySales: readonly number[];
	/** recommendedMonthly для каждого из 12 месяцев (уже согласованная сумма по будущим). */
	recommendedMonthlyByMonth: readonly number[];
};

function buildMonthRows(p: BuildRowsParams): KpiPlanCorrectionMonthRow[] {
	const workDaysInYear = sumWorkDays(p.workDaysPerMonth);
	const monthlyTraj = buildTrajectoryMonthly(p.yearlyTarget, p.workDaysPerMonth, workDaysInYear);
	const cumTraj = cumulativeSums(monthlyTraj);
	const cumFact = cumulativeSums(p.factMonthlySales);

	const rows: KpiPlanCorrectionMonthRow[] = [];
	for (let m = 0; m < MONTHS; m++) {
		const wd = Math.max(0, p.workDaysPerMonth[m] ?? 0);
		const isFixed = m <= p.currentMonthIndex0;
		const approved = p.approvedMonthlyPlan[m] ?? 0;
		const fact = p.factMonthlySales[m] ?? 0;
		const rec = p.recommendedMonthlyByMonth[m] ?? 0;
		const gap =
			m <= p.currentMonthIndex0 ? (cumFact[m] ?? 0) - (cumTraj[m] ?? 0) : null;
		rows.push({
			monthIndex0: m,
			monthKey: kpiPlanCorrectionMonthKey(p.year, m),
			isFixed,
			workDaysInMonth: wd,
			approvedMonthlyPlan: approved,
			factSales: fact,
			monthlyTrajectoryTarget: monthlyTraj[m] ?? 0,
			cumulativeTrajectoryTarget: cumTraj[m] ?? 0,
			cumulativeFactSales: cumFact[m] ?? 0,
			cumulativeGapVsTrajectory: gap,
			recommendedMonthlyPlan: rec,
			recommendedDailyPlan: recommendedDailyFromMonthly(rec, wd),
		});
	}
	return rows;
}

/**
 * Рекомендации для одного сотрудника (личная траектория и факт).
 */
export function computeKpiPlanCorrectionEmployee(
	input: KpiPlanCorrectionEmployeeInput,
): KpiPlanCorrectionEmployeeResult {
	assertLength12('workDaysPerMonth', input.workDaysPerMonth);
	assertLength12('approvedMonthlyPlan', input.approvedMonthlyPlan);
	assertLength12('factMonthlySales', input.factMonthlySales);

	const workDaysInYear = sumWorkDays(input.workDaysPerMonth);
	const yearlyTarget = resolveEmployeeYearlyTarget({
		divisionYearlyPlan: input.divisionYearlyPlan,
		approvedMonthlyPlan: input.approvedMonthlyPlan,
		employeeYearlyTarget: input.employeeYearlyTarget,
		employeeFixedApprovedSum: input.employeeFixedApprovedSum,
		teamFixedApprovedSum: input.teamFixedApprovedSum,
	});

	const remaining = remainingSalesTargetAfterFixedMonths(
		yearlyTarget,
		input.factMonthlySales,
		input.currentMonthIndex0,
	);

	const futureIndices: number[] = [];
	for (let m = input.currentMonthIndex0 + 1; m < MONTHS; m++) {
		futureIndices.push(m);
	}
	const futureWd = futureIndices.map((m) => Math.max(0, input.workDaysPerMonth[m] ?? 0));
	const futureRecommended = distributeIntegerByWeights(remaining, futureWd);

	const recommendedMonthlyByMonth = Array(MONTHS).fill(0) as number[];
	for (let i = 0; i < futureIndices.length; i++) {
		recommendedMonthlyByMonth[futureIndices[i]] = futureRecommended[i] ?? 0;
	}
	for (let m = 0; m <= input.currentMonthIndex0 && m < MONTHS; m++) {
		recommendedMonthlyByMonth[m] = input.approvedMonthlyPlan[m] ?? 0;
	}

	const rows = buildMonthRows({
		year: input.year,
		currentMonthIndex0: input.currentMonthIndex0,
		yearlyTarget,
		workDaysPerMonth: input.workDaysPerMonth,
		approvedMonthlyPlan: input.approvedMonthlyPlan,
		factMonthlySales: input.factMonthlySales,
		recommendedMonthlyByMonth,
	});

	return { yearlyTargetUsed: yearlyTarget, workDaysInYear, rows };
}

/**
 * Рекомендации сотрудника: после текущего месяца — доля от рекомендации команды
 * (`teamRecommended × (план сотрудника в текущем месяце / план команды в текущем месяце)`).
 */
export function computeKpiPlanCorrectionEmployeeAlignedWithTeam(
	input: KpiPlanCorrectionEmployeeAlignedWithTeamInput,
): KpiPlanCorrectionEmployeeResult {
	assertLength12('workDaysPerMonth', input.workDaysPerMonth);
	assertLength12('approvedMonthlyPlan', input.approvedMonthlyPlan);
	assertLength12('factMonthlySales', input.factMonthlySales);
	assertLength12('teamRecommendedMonthlyByMonth', input.teamRecommendedMonthlyByMonth);

	const yearlyTarget = resolveEmployeeYearlyTarget({
		divisionYearlyPlan: input.divisionYearlyPlan,
		approvedMonthlyPlan: input.approvedMonthlyPlan,
		employeeYearlyTarget: input.employeeYearlyTarget,
		employeeCurrentMonthPlan: input.employeeCurrentMonthPlan,
		teamCurrentMonthPlan: input.teamCurrentMonthPlan,
		employeeFixedApprovedSum: input.employeeFixedApprovedSum,
		teamFixedApprovedSum: input.teamFixedApprovedSum,
	});

	const share =
		input.teamCurrentMonthPlan > 0
			? Math.max(0, input.employeeCurrentMonthPlan) / input.teamCurrentMonthPlan
			: 0;

	const recommendedMonthlyByMonth = Array(MONTHS).fill(0) as number[];
	const cm = input.currentMonthIndex0;
	for (let m = 0; m < MONTHS; m++) {
		if (m <= cm) {
			recommendedMonthlyByMonth[m] = input.approvedMonthlyPlan[m] ?? 0;
		} else {
			recommendedMonthlyByMonth[m] = Math.round(
				(input.teamRecommendedMonthlyByMonth[m] ?? 0) * share,
			);
		}
	}

	const workDaysInYear = sumWorkDays(input.workDaysPerMonth);
	const rows = buildMonthRows({
		year: input.year,
		currentMonthIndex0: input.currentMonthIndex0,
		yearlyTarget,
		workDaysPerMonth: input.workDaysPerMonth,
		approvedMonthlyPlan: input.approvedMonthlyPlan,
		factMonthlySales: input.factMonthlySales,
		recommendedMonthlyByMonth,
	});

	return { yearlyTargetUsed: yearlyTarget, workDaysInYear, rows };
}

function aggregateTeamSeries(
	approvedByUser: Readonly<Record<string, readonly number[]>>,
	factByUser: Readonly<Record<string, readonly number[]>>,
): { approved: number[]; fact: number[]; userIds: string[] } {
	const ids = new Set<string>([...Object.keys(approvedByUser), ...Object.keys(factByUser)]);
	const userIds = [...ids];
	const approved = Array(MONTHS).fill(0);
	const fact = Array(MONTHS).fill(0);
	for (const uid of userIds) {
		const ap = approvedByUser[uid];
		const fc = factByUser[uid];
		if (ap) {
			assertLength12(`approvedByUser[${uid}]`, ap);
			for (let m = 0; m < MONTHS; m++) {
				approved[m] += ap[m] ?? 0;
			}
		}
		if (fc) {
			assertLength12(`factByUser[${uid}]`, fc);
			for (let m = 0; m < MONTHS; m++) {
				fact[m] += fc[m] ?? 0;
			}
		}
	}
	return { approved, fact, userIds };
}

function anyPlanInYear(approved: readonly number[]): boolean {
	return approved.some((v) => (v ?? 0) > 0);
}

/**
 * Команда: сводная строка по дивизиону + разбивка рекомендуемого месячного плана по сотрудникам.
 * Веса — план сотрудника в **текущем** месяце (доля в плане команды на месяц); при нулевых весах —
 * равные доли среди пользователей с ненулевым планом в году, иначе среди всех memberUserIds.
 */
export function computeKpiPlanCorrectionTeam(input: KpiPlanCorrectionTeamInput): KpiPlanCorrectionTeamResult {
	assertLength12('workDaysPerMonth', input.workDaysPerMonth);
	const { approved: approvedTeam, fact: factTeam, userIds: defaultMembers } = aggregateTeamSeries(
		input.approvedByUser,
		input.factByUser,
	);
	const members =
		input.memberUserIds && input.memberUserIds.length > 0 ? [...input.memberUserIds] : defaultMembers;

	const workDaysInYear = sumWorkDays(input.workDaysPerMonth);
	const yearlyTarget = Math.max(0, input.divisionYearlyPlan);

	const remaining = remainingSalesTargetAfterFixedMonths(
		yearlyTarget,
		factTeam,
		input.currentMonthIndex0,
	);

	const futureIndices: number[] = [];
	for (let m = input.currentMonthIndex0 + 1; m < MONTHS; m++) {
		futureIndices.push(m);
	}
	const futureWd = futureIndices.map((m) => Math.max(0, input.workDaysPerMonth[m] ?? 0));
	const futureTeamRecommended = distributeIntegerByWeights(remaining, futureWd);

	const recommendedTeamMonthlyByMonth = Array(MONTHS).fill(0) as number[];
	for (let i = 0; i < futureIndices.length; i++) {
		recommendedTeamMonthlyByMonth[futureIndices[i]] = futureTeamRecommended[i] ?? 0;
	}
	for (let m = 0; m <= input.currentMonthIndex0 && m < MONTHS; m++) {
		recommendedTeamMonthlyByMonth[m] = approvedTeam[m] ?? 0;
	}

	const baseRows = buildMonthRows({
		year: input.year,
		currentMonthIndex0: input.currentMonthIndex0,
		yearlyTarget,
		workDaysPerMonth: input.workDaysPerMonth,
		approvedMonthlyPlan: approvedTeam,
		factMonthlySales: factTeam,
		recommendedMonthlyByMonth: recommendedTeamMonthlyByMonth,
	});

	const cm = input.currentMonthIndex0;
	const weightByUser: Record<string, number> = {};
	for (const uid of members) {
		const ap = input.approvedByUser[uid];
		const w =
			ap != null && cm >= 0 && cm < MONTHS ? Math.max(0, ap[cm] ?? 0) : 0;
		weightByUser[uid] = w;
	}
	const hasPositiveWeight = members.some((u) => (weightByUser[u] ?? 0) > 0);

	const rows: KpiPlanCorrectionTeamMonthRow[] = baseRows.map((row) => {
		const m = row.monthIndex0;
		if (m <= input.currentMonthIndex0) {
			const perUser: Record<string, number> = {};
			for (const uid of members) {
				const ap = input.approvedByUser[uid];
				perUser[uid] = ap ? ap[m] ?? 0 : 0;
			}
			return { ...row, perUserRecommendedMonthlyPlan: perUser };
		}

		const total = row.recommendedMonthlyPlan;
		let recipientIds = members;
		let weights: number[];
		if (hasPositiveWeight) {
			weights = members.map((u) => weightByUser[u] ?? 0);
		} else {
			const withYearPlan = members.filter((u) => {
				const ap = input.approvedByUser[u];
				return ap && anyPlanInYear(ap);
			});
			recipientIds = withYearPlan.length > 0 ? withYearPlan : members;
			weights = recipientIds.map(() => 1);
		}
		const split = distributeIntegerByWeights(
			total,
			hasPositiveWeight ? weights : weights.slice(0, recipientIds.length),
		);
		const perUser: Record<string, number> = {};
		for (const u of members) {
			perUser[u] = 0;
		}
		for (let i = 0; i < recipientIds.length; i++) {
			perUser[recipientIds[i]] = split[i] ?? 0;
		}
		return { ...row, perUserRecommendedMonthlyPlan: perUser };
	});

	return { workDaysInYear, rows };
}
