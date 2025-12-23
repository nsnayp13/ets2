export type BitrixClientDealSnapshot = Readonly<{
	dealId: string;
	categoryId: number; // ID воронки (16 или 12)
	departmentValue: number | null;
	assignedById: number;
	clientTypeValue: number | null;
	potential: number;
	monthsWithSales: number;
	opportunity: number;
	stageId: string;
}>;
