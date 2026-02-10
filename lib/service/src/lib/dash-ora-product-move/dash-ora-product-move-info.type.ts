/** Структура JSON поля info в dash_ora_product_move */
export interface DashOraProductMoveInfo {
	/** Сумма документа */
	sumDoc: number;
	/** Дата документа (ISO строка) */
	dateDoc: string;
	/** Приоритет */
	priority: number | null;
	/** Номер документа */
	numberDoc: string;
	/** Комментарий */
	description: string | null;
	/** Ответственный */
	responsible: string;
	/** Срок исполнения (ISO строка) */
	dateExecution: string | null;
	/** ID ответственного */
	responsibleId: number;
	/** ID документа в 1С (UUID) */
	documentIdOnec: string;
	/** Склад отправитель */
	warehouseSource: string;
	/** Склад получатель */
	warehouseTarget: string;
	/** ID склада отправителя */
	warehouseSourceId: number;
	/** ID склада получателя */
	warehouseTargetId: number;
	/** ID подразделения-отправителя */
	sourceDepartmentId?: number;
	/** ID подразделения-получателя */
	targetDepartmentId?: number;
}
