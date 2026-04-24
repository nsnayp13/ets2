import { gql } from 'apollo-angular';
import type {
	CallFilterInput,
	ClientFilterInput,
	ManagerReportFilterInput,
	RealizationFilterInput,
	RealizationSummaryFilterInput,
	RealizationSummaryFilterInputClientCtx,
	CallOutput,
	ClientOutput,
	ManagerSalesPlanSnapshotOutput,
	RealizationOutput,
	SaleSummary,
	TaskOutput,
	TaskFilterInput,
	UserOutput,
} from '@common/back-gql/graphql';
import { GroupBy, Period } from '@common/back-gql/graphql';

const MGR_DASH_METRIC = gql`
	fragment MgrDashMetricValues on ManagerKpiMetricValuesOutput {
		planAmount
		factAmount
		forecastFact
		forecastPercent
		normPlanPercent
		normFactPercent
		factAbcBreakdown
		normMet
	}
`;

/**
 * Тот же запрос, что `KPI_ALLOWED_SECTION_IDS` в KPI New — для шага 4 (маскирование сумм).
 * Дублируем документ здесь, чтобы страница менеджера не тянула весь модуль KPI New.
 */
export const MANAGER_DASHBOARD_KPI_ALLOWED_SECTION_IDS = gql`
	query ManagerDashboardKpiAllowedSectionIds {
		managerKpiAllowedSectionIds
	}
`;

/**
 * Один запрос: снимок KPI, списки разрешённых секций, звонки за сегодня (локальный день),
 * клиенты портфеля с продажами сегодня, summary YTD по месяцам, реализации за сегодня,
 * fallback `user` если снимок пуст.
 */
export const MANAGER_DASHBOARD_PAGE_DATA = gql`
	${MGR_DASH_METRIC}
	query ManagerDashboardPageData(
		$userId: Int!
		$snapshotFilter: ManagerReportFilterInput
		$callsFilter: CallFilterInput!
		$clientsFilter: ClientFilterInput!
		$clientIncludeSummaryFilters: [RealizationSummaryFilterInputClientCtx!]!
		$summaryYtdFilter: RealizationSummaryFilterInput!
		$realizationsTodayFilter: RealizationFilterInput!
	) {
		managerSalesPlanSnapshots(filter: $snapshotFilter) {
			userId
			kpiBase {
				salesFactTodayAmount
				salesDailyPlanAmount
				salesCatchUpTodayPlanAmount
				salesMonthlyPlanAmount
				salesMonthlyFactAmount
				salesForecastAmount
				callsCurrentBasePlanCount
				callsCurrentBaseFactCount
				meetingsCurrentMonthAbcPlanCount
				meetingsCurrentMonthAbcFactCount
				meetingsCurrentMonthAbcFactAbcBreakdown
			}
			kpiMetrics {
				salesMonthly {
					...MgrDashMetricValues
				}
				callsCurrentBase {
					...MgrDashMetricValues
				}
				meetingsCurrentMonthAbc {
					...MgrDashMetricValues
				}
			}
			manager {
				id
				fullName
				lastName
				name
				email
				photoFile {
					filepath
				}
				section {
					id
					title
					parentId
				}
			}
		}
		managerKpiAllowedSectionIds
		calls(filter: $callsFilter) {
			id
			duration
			dateCreate
			phoneNumber
			linkRecord
			client {
				id
				company {
					name
				}
			}
		}
		clients(filter: $clientsFilter, includeSummaryFilters: $clientIncludeSummaryFilters) {
			id
			companyId
			potential
			lastActive
			purchaseFrequency
			monthsSinceCreation
			monthsWithoutPurchase
			callLastDate
			company {
				id
				name
			}
		}
		summary(filter: $summaryYtdFilter) {
			month
			sum
			profit
		}
		realizations(filter: $realizationsTodayFilter) {
			id
			docName
			debit
			period
			client {
				id
				company {
					name
				}
			}
		}
		user(id: $userId) {
			id
			fullName
			lastName
			name
			email
			photoFile {
				filepath
			}
			section {
				id
				title
				parentId
			}
		}
	}
`;

/** Форма ответа `MANAGER_DASHBOARD_PAGE_DATA` — только типы из codegen. */
export type ManagerDashboardPageQueryData = {
	managerSalesPlanSnapshots: ManagerSalesPlanSnapshotOutput[];
	managerKpiAllowedSectionIds: number[];
	calls: CallOutput[];
	clients: ClientOutput[];
	summary: SaleSummary[];
	realizations: RealizationOutput[];
	user: UserOutput | null | undefined;
};

export type ManagerDashboardPageVariables = {
	userId: number;
	snapshotFilter: ManagerReportFilterInput;
	callsFilter: CallFilterInput;
	clientsFilter: ClientFilterInput;
	clientIncludeSummaryFilters: RealizationSummaryFilterInputClientCtx[];
	summaryYtdFilter: RealizationSummaryFilterInput;
	realizationsTodayFilter: RealizationFilterInput;
};

export type ManagerDashboardOpenTasksVariables = {
	filter: TaskFilterInput;
};

/**
 * Заказы клиентов портфеля менеджера за сегодня.
 * Запрашивается отдельным эффектом после загрузки clients (нужны clientIds).
 */
export const MANAGER_DASHBOARD_ORDERS_TODAY = gql`
	query ManagerDashboardOrdersToday($filter: OrderFilterInput) {
		orders(filter: $filter) {
			id
			dateCreate
			sum
			comment
			clientCompanyName
			itemsCount
		}
	}
`;

/**
 * Отдельный запрос звонков для виджета с возможностью смены периода (вчера, 7 дней).
 * Включает linkRecord для кнопки воспроизведения.
 */
export const MANAGER_DASHBOARD_CALLS_WIDGET = gql`
	query ManagerDashboardCallsWidget($filter: CallFilterInput!) {
		calls(filter: $filter) {
			id
			duration
			dateCreate
			phoneNumber
			linkRecord
			client {
				id
				company {
					name
				}
			}
		}
	}
`;

export const MANAGER_DASHBOARD_OPEN_TASKS = gql`
	query ManagerDashboardOpenTasks($filter: TaskFilterInput) {
		tasks(filter: $filter) {
			id
			title
			content
			shortDescription
			dateDeadline
			outOfDate
			clientName
			entityId
			entityTypeId
			user {
				id
				name
				secondName
				lastName
				shortName
			}
			owner {
				id
				name
				secondName
				lastName
				shortName
			}
		}
	}
`;

export type ManagerDashboardOpenTasksQueryData = {
	tasks: TaskOutput[];
};

/** Границы календарного «сегодня» в локальной TZ браузера (ISO UTC для GraphQL DateTime). */
export function getLocalCalendarDayBoundsIso(): { startIso: string; endIso: string } {
	const now = new Date();
	const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
	const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
	return { startIso: start.toISOString(), endIso: end.toISOString() };
}

export function buildManagerDashboardPageVariables(userId: number): ManagerDashboardPageVariables {
	const { startIso, endIso } = getLocalCalendarDayBoundsIso();
	return {
		userId,
		snapshotFilter: { userIds: [userId] },
		callsFilter: {
			userIds: [userId],
			period: [startIso, endIso],
			limit: 500,
		},
		clientsFilter: { responsibleIds: [userId] },
		/** Пустой массив — все клиенты портфеля; узкий список «с отгрузкой сегодня» берётся из `realizations`. */
		clientIncludeSummaryFilters: [],
		summaryYtdFilter: {
			authorIds: [userId],
			groupBy: [GroupBy.Month],
			periodType: Period.ThisYear,
		},
		realizationsTodayFilter: {
			authorIds: [userId],
			periodType: Period.Today,
		},
	};
}
