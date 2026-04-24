import type {
	CallOutput,
	ClientOutput,
	ManagerKpiMetricValuesOutput,
	ManagerSalesPlanSnapshotOutput,
	TaskOutput,
	UserOutput,
} from '@common/back-gql/graphql';

export type Tone = 'success' | 'warn' | 'danger' | 'secondary' | 'contrast';
export type CallsPeriod = 'today' | 'yesterday' | 'last7';
export type PortfolioBucket = 'urgent' | 'monitor' | 'stable';
export type PortfolioFocus = 'all' | 'urgent' | 'monitor';

export type WidgetState<T> = {
	loading: boolean;
	error: string | null;
	data: T | null;
};

export type ManagerDashboardProfile = {
	user: UserOutput | null;
	sectionId: number | null;
	canShowAbsoluteSums: boolean;
};

export type ManagerDashboardShellState = WidgetState<ManagerDashboardProfile>;

export type ManagerDashboardKpiCardVm = {
	id: string;
	label: string;
	value: number | null;
	displayValue: string;
	detail: string;
	percent: number | null;
	tone: Tone;
	masked: boolean;
	mode: 'money' | 'number';
};

export type ManagerDashboardTaskVm = {
	id: string;
	title: string;
	clientName: string;
	shortDescription: string;
	deadlineLabel: string;
	outOfDate: boolean;
	priorityTone: Tone;
};

export type ManagerDashboardPortfolioVm = {
	id: number;
	name: string;
	potentialLetter: 'a' | 'b' | 'c' | null;
	bucket: PortfolioBucket;
	bucketLabel: string;
	tone: Tone;
	monthsWithoutPurchase: number;
	lastCallLabel: string;
	lastActiveLabel: string;
	isOnline: boolean;
	severityPct: number;
};

export type ManagerDashboardAttentionVm =
	| {
			type: 'tasks';
			title: string;
			subtitle: string;
			tone: Tone;
			tasks: ManagerDashboardTaskVm[];
	  }
	| {
			type: 'portfolio';
			title: string;
			subtitle: string;
			tone: Tone;
			clients: ManagerDashboardPortfolioVm[];
	  }
	| {
			type: 'clear';
			title: string;
			subtitle: string;
			tone: Tone;
	  };

export type ManagerDashboardCallsSummary = {
	count: number;
	totalDurationSec: number;
	avgDurationSec: number;
	latestCall: CallOutput | null;
};

export type ManagerDashboardMonthlyPerformanceVm = {
	snapshot: ManagerSalesPlanSnapshotOutput | null;
	salesMonthlyMetric: ManagerKpiMetricValuesOutput | null;
};

export type ManagerDashboardOrderRow = {
	id: number;
	dateCreate?: string | null;
	sum?: number | null;
	comment?: string | null;
	clientCompanyName?: string | null;
	itemsCount: number;
};

export type ManagerDashboardShipmentByClientRow = {
	clientId: number;
	name: string;
	sum: number;
	docCount: number;
};

export type ManagerDashboardShipmentByDocRow = {
	id: number;
	docName: string;
	clientName: string;
	sum: number;
	dateLabel: string;
};

export type ManagerDashboardShellQueryData = {
	managerKpiAllowedSectionIds: number[];
	managerSalesPlanSnapshots: Array<{
		manager?: UserOutput | null;
	}>;
	user: UserOutput | null;
};

export type ManagerDashboardKpiQueryData = {
	managerSalesPlanSnapshots: ManagerSalesPlanSnapshotOutput[];
};

export type ManagerDashboardHeaderQueryData = {
	managerSalesPlanSnapshots: ManagerSalesPlanSnapshotOutput[];
	user: UserOutput | null;
};

export type ManagerDashboardCallsQueryData = {
	calls: CallOutput[];
};

export type ManagerDashboardPortfolioQueryData = {
	clients: ClientOutput[];
};

export type ManagerDashboardTasksQueryData = {
	tasks: TaskOutput[];
};

export type ManagerDashboardOrdersQueryData = {
	orders: ManagerDashboardOrderRow[];
};

export type ManagerDashboardRefundRow = {
	id: number | string;
	uuid?: string | null;
	isDraft?: boolean;
	dateCreate?: string | null;
	documentNumber?: string | null;
	hasUnreadCustomerChat: boolean;
	qty: number;
	sumTotal: number;
	status?: { id?: number | string | null; name?: string | null } | null;
	reason?: { id?: number | string | null; name?: string | null } | null;
	contractor?: { id?: number | null; title?: string | null } | null;
	responsible?: { id?: number | null; shortName?: string | null } | null;
	realizationAuthor?: { id?: number | null; shortName?: string | null } | null;
};

export type ManagerDashboardRefundsQueryData = {
	refundRequests: ManagerDashboardRefundRow[];
};
