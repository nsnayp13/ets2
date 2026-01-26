// Базовый snapshot с общими полями
type BaseSnapshot = {
	dealId: string;
	categoryId: number; // ID воронки (16 или 12)
	departmentValue: number | null;
	assignedById: number;
	clientTypeValue: number | null;
	potential: number;
	stageId: string;
};

// Snapshot для воронки 12 - включает все поля включая monthsWithSales и opportunity
export type BitrixClientDealSnapshotFunnel12 = BaseSnapshot & {
	categoryId: 12;
	monthsWithSales: number;
	opportunity: number;
	responsibleMonths: number; // Количество месяцев ответственности менеджера
	lastSuccessfulCallDate: string | null; // Дата последнего успешного звонка (YYYY-MM-DD)
	monthsWithoutPurchaseSinceResponsible: number; // Количество месяцев без покупок с момента назначения ответственного (UF_CRM_1769434491152)
	monthsWithoutPurchase: number; // Общее количество месяцев без покупок (не отправляется в Bitrix, только для БД)
};

// Snapshot для воронки 16 - НЕ включает monthsWithSales и opportunity
export type BitrixClientDealSnapshotFunnel16 = BaseSnapshot & {
	categoryId: 16;
};

// Объединенный тип для использования в коде
export type BitrixClientDealSnapshot =
	| BitrixClientDealSnapshotFunnel12
	| BitrixClientDealSnapshotFunnel16;

// Тип-гвард для проверки воронки
export const isFunnel12 = (
	snapshot: BitrixClientDealSnapshot,
): snapshot is BitrixClientDealSnapshotFunnel12 => {
	return snapshot.categoryId === 12;
};

export const isFunnel16 = (
	snapshot: BitrixClientDealSnapshot,
): snapshot is BitrixClientDealSnapshotFunnel16 => {
	return snapshot.categoryId === 16;
};
