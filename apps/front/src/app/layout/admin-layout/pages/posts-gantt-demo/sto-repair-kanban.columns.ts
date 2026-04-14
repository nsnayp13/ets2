import type { RepairKanbanColumnId } from './sto-posts-gantt.types';

export interface RepairKanbanColumnDef {
	id: RepairKanbanColumnId;
	title: string;
	/** Акцент колонки (верхняя полоса + метки). */
	accent: string;
}

/**
 * Порядок слева направо — как в Bitrix (`data-id` C22:…): основная цепочка, затем рекламация и отказ
 * (в карточке могут быть скрыты, но STAGE_ID те же). `WON` в интерфейсе у вас — «Доставлен клиенту».
 */
export const REPAIR_KANBAN_COLUMNS: readonly RepairKanbanColumnDef[] = [
	{ id: 'repair-request', title: 'Заявка на ремонт', accent: '#5b6b7a' },
	{ id: 'warehouse-in', title: 'Поступление на склад', accent: '#0d9488' },
	{ id: 'delivery-to-repair', title: 'Доставлено в ремонт', accent: '#2563eb' },
	{ id: 'approval', title: 'Согласование', accent: '#d97706' },
	{ id: 'repair', title: 'В ремонте', accent: '#059669' },
	{ id: 'warehouse-return', title: 'Возвращена на склад', accent: '#64748b' },
	{ id: 'delivered-to-client', title: 'Доставлен клиенту', accent: '#65a30d' },
	{ id: 'reclamation', title: 'Рекламация', accent: '#dc2626' },
	{ id: 'repair-refusal', title: 'Отказ от ремонта', accent: '#b45309' },
] as const;
