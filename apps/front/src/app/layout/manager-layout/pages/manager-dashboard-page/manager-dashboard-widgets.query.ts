import { gql } from 'apollo-angular';
import { GroupBy, Period } from '@common/back-gql/graphql';

export const MANAGER_DASHBOARD_METRIC_FRAGMENT = gql`
	fragment ManagerDashboardMetricValues on ManagerKpiMetricValuesOutput {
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

export const MANAGER_DASHBOARD_USER_FRAGMENT = gql`
	fragment ManagerDashboardUser on UserOutput {
		id
		fullName
		lastName
		name
		secondName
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
`;

export const MANAGER_DASHBOARD_SHELL_QUERY = gql`
	${MANAGER_DASHBOARD_USER_FRAGMENT}
	query ManagerDashboardShell($userId: Int!, $snapshotFilter: ManagerReportFilterInput) {
		managerKpiAllowedSectionIds
		managerSalesPlanSnapshots(filter: $snapshotFilter) {
			manager {
				...ManagerDashboardUser
			}
		}
		user(id: $userId) {
			...ManagerDashboardUser
		}
	}
`;

export const MANAGER_DASHBOARD_HEADER_QUERY = gql`
	${MANAGER_DASHBOARD_USER_FRAGMENT}
	${MANAGER_DASHBOARD_METRIC_FRAGMENT}
	query ManagerDashboardHeader($userId: Int!, $snapshotFilter: ManagerReportFilterInput) {
		managerSalesPlanSnapshots(filter: $snapshotFilter) {
			manager {
				...ManagerDashboardUser
			}
			kpiMetrics {
				salesMonthly {
					...ManagerDashboardMetricValues
				}
			}
		}
		user(id: $userId) {
			...ManagerDashboardUser
		}
	}
`;

export const MANAGER_DASHBOARD_KPI_STRIP_QUERY = gql`
	${MANAGER_DASHBOARD_METRIC_FRAGMENT}
	query ManagerDashboardKpiStrip($snapshotFilter: ManagerReportFilterInput) {
		managerSalesPlanSnapshots(filter: $snapshotFilter) {
			userId
			kpiBase {
				salesFactTodayAmount
				salesDailyPlanAmount
				salesMonthlyPlanAmount
				salesMonthlyFactAmount
				salesForecastAmount
				callsCurrentBasePlanCount
				callsCurrentBaseFactCount
				meetingsCurrentMonthAbcPlanCount
				meetingsCurrentMonthAbcFactCount
			}
			kpiMetrics {
				salesMonthly {
					...ManagerDashboardMetricValues
				}
			}
		}
	}
`;

export const MANAGER_DASHBOARD_CALLS_QUERY = gql`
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

export const MANAGER_DASHBOARD_CLIENTS_QUERY = gql`
	query ManagerDashboardClientsWidget($filter: ClientFilterInput!) {
		clients(filter: $filter) {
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
	}
`;

export const MANAGER_DASHBOARD_TASKS_QUERY = gql`
	query ManagerDashboardTasksWidget($filter: TaskFilterInput) {
		tasks(filter: $filter) {
			id
			title
			content
			shortDescription
			dateDeadline
			outOfDate
			clientName
		}
	}
`;

export const MANAGER_DASHBOARD_ORDERS_QUERY = gql`
	query ManagerDashboardOrdersWidget($filter: OrderFilterInput) {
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

export const MANAGER_DASHBOARD_SHIPMENTS_QUERY = gql`
	query ManagerDashboardShipmentsWidget($filter: RealizationFilterInput!) {
		realizations(filter: $filter) {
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
	}
`;

export const MANAGER_DASHBOARD_REFUNDS_QUERY = gql`
	query ManagerDashboardRefundsWidget($filter: RefundRequestFilterInput) {
		refundRequests(filter: $filter) {
			id
			uuid
			isDraft
			dateCreate
			documentNumber
			hasUnreadCustomerChat
			qty
			sumTotal
			status {
				id
				name
			}
			reason {
				id
				name
			}
			contractor {
				id
				title
			}
			responsible {
				id
				shortName
			}
			realizationAuthor {
				id
				shortName
			}
		}
	}
`;

export const MANAGER_DASHBOARD_MONTHLY_PERFORMANCE_QUERY = gql`
	${MANAGER_DASHBOARD_METRIC_FRAGMENT}
	query ManagerDashboardMonthlyPerformance(
		$snapshotFilter: ManagerReportFilterInput
		$summaryYtdFilter: RealizationSummaryFilterInput!
	) {
		managerSalesPlanSnapshots(filter: $snapshotFilter) {
			userId
			manager {
				section {
					id
					title
				}
			}
			kpiBase {
				salesMonthlyPlanAmount
				salesMonthlyFactAmount
				salesForecastAmount
			}
			kpiMetrics {
				salesMonthly {
					...ManagerDashboardMetricValues
				}
			}
		}
		summary(filter: $summaryYtdFilter) {
			month
			sum
			profit
		}
	}
`;

export function buildManagerDashboardSnapshotFilter(userId: number) {
	return { userIds: [userId] };
}

export function buildManagerDashboardSummaryYtdFilter(userId: number) {
	return {
		authorIds: [userId],
		groupBy: [GroupBy.Month],
		periodType: Period.ThisYear,
	};
}
