import {
	computeKpiPlanCorrectionEmployee,
	computeKpiPlanCorrectionTeam,
	distributeIntegerByWeights,
	kpiPlanCorrectionMonthKey,
	remainingSalesTargetAfterFixedMonths,
	resolveEmployeeYearlyTarget,
} from './kpi-plan-correction.util';

/** 12 одинаковых рабочих дней (упрощение тестов). */
const WD12: number[] = Array(12).fill(20);

function zeros12(): number[] {
	return Array(12).fill(0);
}

describe('kpi-plan-correction.util', () => {
	describe('resolveEmployeeYearlyTarget', () => {
		it('явный employeeYearlyTarget имеет приоритет', () => {
			expect(
				resolveEmployeeYearlyTarget({
					divisionYearlyPlan: 1_000_000,
					approvedMonthlyPlan: WD12.map(() => 100),
					employeeYearlyTarget: 500_000,
				}),
			).toBe(500_000);
		});

		it('сумма 12 утверждённых планов, если все заданы', () => {
			const plans = [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 50];
			expect(
				resolveEmployeeYearlyTarget({
					divisionYearlyPlan: 1e6,
					approvedMonthlyPlan: plans,
				}),
			).toBe(1150);
		});

		it('пропорция от дивизиона по плану текущего месяца (доля сотрудника в команде)', () => {
			expect(
				resolveEmployeeYearlyTarget({
					divisionYearlyPlan: 1_200_000,
					approvedMonthlyPlan: zeros12(),
					employeeCurrentMonthPlan: 300_000,
					teamCurrentMonthPlan: 900_000,
				}),
			).toBe(400_000);
		});

		it('пропорция от дивизиона по fixed-суммам команды (если в текущем месяце нет плана команды)', () => {
			expect(
				resolveEmployeeYearlyTarget({
					divisionYearlyPlan: 1_200_000,
					approvedMonthlyPlan: zeros12(),
					teamCurrentMonthPlan: 0,
					employeeFixedApprovedSum: 100_000,
					teamFixedApprovedSum: 400_000,
				}),
			).toBe(300_000);
		});
	});

	describe('remainingSalesTargetAfterFixedMonths', () => {
		it('остаток = год − факт с января по текущий месяц включительно', () => {
			const fact = zeros12();
			fact[0] = 50_000;
			fact[1] = 30_000;
			fact[2] = 20_000;
			expect(remainingSalesTargetAfterFixedMonths(1_000_000, fact, 2)).toBe(900_000);
		});

		it('для прошлого отчётного года суммируются все 12 месяцев', () => {
			const fact = Array.from({ length: 12 }, (_, i) => (i + 1) * 10_000);
			expect(remainingSalesTargetAfterFixedMonths(1_000_000, fact, 12)).toBe(220_000);
		});
	});

	describe('distributeIntegerByWeights', () => {
		it('сохраняет сумму после округления', () => {
			const w = [1, 2, 1];
			const out = distributeIntegerByWeights(100, w);
			expect(out.reduce((a, b) => a + b, 0)).toBe(100);
		});
	});

	describe('computeKpiPlanCorrectionEmployee', () => {
		it('нулевой годовой план — нулевая траектория и рекомендации', () => {
			const approved = zeros12();
			const fact = zeros12();
			const r = computeKpiPlanCorrectionEmployee({
				year: 2026,
				currentMonthIndex0: 3,
				divisionYearlyPlan: 0,
				workDaysPerMonth: WD12,
				approvedMonthlyPlan: approved,
				factMonthlySales: fact,
				employeeYearlyTarget: 0,
			});
			expect(r.yearlyTargetUsed).toBe(0);
			expect(r.rows.every((row) => row.monthlyTrajectoryTarget === 0)).toBe(true);
			expect(r.rows.every((row) => row.recommendedMonthlyPlan === 0)).toBe(true);
		});

		it('месяц с нулём рабочих дней: дневная рекомендация 0, доля траектории 0', () => {
			const wd = [...WD12];
			wd[5] = 0;
			const approved = zeros12();
			const fact = zeros12();
			const r = computeKpiPlanCorrectionEmployee({
				year: 2026,
				currentMonthIndex0: 0,
				divisionYearlyPlan: 120,
				workDaysPerMonth: wd,
				approvedMonthlyPlan: approved,
				factMonthlySales: fact,
				employeeYearlyTarget: 120,
			});
			const june = r.rows[5];
			expect(june.workDaysInMonth).toBe(0);
			expect(june.monthlyTrajectoryTarget).toBe(0);
			expect(june.recommendedDailyPlan).toBe(0);
		});

		it('отставание: остаток года распределяется только на месяцы после текущего', () => {
			const approved = zeros12();
			const fact = zeros12();
			fact[0] = 10_000;
			fact[1] = 10_000;
			const r = computeKpiPlanCorrectionEmployee({
				year: 2026,
				currentMonthIndex0: 2,
				divisionYearlyPlan: 1_000_000,
				workDaysPerMonth: WD12,
				approvedMonthlyPlan: approved,
				factMonthlySales: fact,
				employeeYearlyTarget: 1_000_000,
			});
			const futureSum = r.rows.slice(3).reduce((s, row) => s + row.recommendedMonthlyPlan, 0);
			expect(futureSum).toBe(980_000);
			expect(r.rows[0].recommendedMonthlyPlan).toBe(0);
			expect(r.rows[1].recommendedMonthlyPlan).toBe(0);
			expect(r.rows[2].recommendedMonthlyPlan).toBe(0);
		});

		it('опережение: остаток к году меньше оставшейся траектории', () => {
			const approved = zeros12();
			const fact = zeros12();
			fact[0] = 400_000;
			fact[1] = 400_000;
			const r = computeKpiPlanCorrectionEmployee({
				year: 2026,
				currentMonthIndex0: 2,
				divisionYearlyPlan: 1_000_000,
				workDaysPerMonth: WD12,
				approvedMonthlyPlan: approved,
				factMonthlySales: fact,
				employeeYearlyTarget: 1_000_000,
			});
			const futureSum = r.rows.slice(3).reduce((s, row) => s + row.recommendedMonthlyPlan, 0);
			expect(futureSum).toBe(200_000);
			const feb = r.rows[1];
			expect(feb.cumulativeGapVsTrajectory).toBeGreaterThan(0);
			const futureRow = r.rows[11];
			expect(futureRow.cumulativeGapVsTrajectory).toBeNull();
		});
	});

	describe('computeKpiPlanCorrectionTeam', () => {
		it('пропорциональный сплит по плану текущего месяца (после текущего — перераспределение)', () => {
			const u1 = zeros12();
			const u2 = zeros12();
			u1[2] = 400_000;
			u2[2] = 200_000;
			const f1 = zeros12();
			const f2 = zeros12();
			f1[0] = 250_000;
			f1[1] = 80_000;
			f2[0] = 80_000;
			f2[1] = 70_000;
			const r = computeKpiPlanCorrectionTeam({
				year: 2026,
				currentMonthIndex0: 2,
				divisionYearlyPlan: 2_000_000,
				workDaysPerMonth: WD12,
				approvedByUser: { a: u1, b: u2 },
				factByUser: { a: f1, b: f2 },
				memberUserIds: ['a', 'b'],
			});
			const mar = r.rows.find((row) => row.monthKey === kpiPlanCorrectionMonthKey(2026, 2));
			expect(mar).toBeDefined();
			expect(mar!.recommendedMonthlyPlan).toBe(mar!.approvedMonthlyPlan);
			const apr = r.rows.find((row) => row.monthKey === kpiPlanCorrectionMonthKey(2026, 3));
			expect(apr).toBeDefined();
			const total = apr!.recommendedMonthlyPlan;
			const pa = apr!.perUserRecommendedMonthlyPlan['a'];
			const pb = apr!.perUserRecommendedMonthlyPlan['b'];
			expect(pa + pb).toBe(total);
			/* веса в марте (текущий): a = 400k, b = 200k → 2:1 */
			expect(pa).toBeGreaterThan(pb);
			const ratio = pa / pb;
			expect(ratio).toBeGreaterThan(1.9);
			expect(ratio).toBeLessThan(2.1);
		});

		it('при нулевом плане в текущем месяце — равные доли между участниками на месяцах после текущего', () => {
			const z = zeros12();
			const r = computeKpiPlanCorrectionTeam({
				year: 2026,
				currentMonthIndex0: 6,
				divisionYearlyPlan: 120_000,
				workDaysPerMonth: WD12,
				approvedByUser: { x: z, y: z },
				factByUser: { x: z, y: z },
				memberUserIds: ['x', 'y'],
			});
			const aug = r.rows[7];
			expect(aug.perUserRecommendedMonthlyPlan['x']).toBe(aug.perUserRecommendedMonthlyPlan['y']);
			expect(aug.perUserRecommendedMonthlyPlan['x'] + aug.perUserRecommendedMonthlyPlan['y']).toBe(
				aug.recommendedMonthlyPlan,
			);
		});
	});
});
