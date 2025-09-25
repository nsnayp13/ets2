export interface SaleSummaryInterface {
	authorId?: number;
	brandId?: number;
	productId?: number;
	departmentId?: number;
	groupId?: number;
	day?: string;
	month?: string;
	year?: string;
	sum: number;
	margin: number;
	costsum: number;
	profit: number;
}
