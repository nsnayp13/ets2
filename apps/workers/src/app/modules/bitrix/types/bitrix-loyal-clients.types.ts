export type BitrixClientDealSnapshot = Readonly<{
	dealId: string;
	departmentValue: number | null;
	assignedById: number;
	clientTypeValue: number | null;
	potential: number;
	monthsWithSales: number;
	opportunity: number;
	stageId: string;
}>;
