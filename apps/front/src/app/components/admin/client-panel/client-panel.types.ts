/**
 * Типы для архитектуры client-panel с единым LayoutState
 */

/** Типы узлов дерева */
export type TreeNodeType =
	| 'account'
	| 'client'
	| 'address'
	| 'contact'
	| 'contractor'
	| 'company'
	| 'level';

/** Единый тип экрана: панель + таб или действие из дерева. UPPER_SNAKE_CASE по принятому стилю. */
export enum PANEL_COMPONENT_NAME {
	TAB_ACCOUNT_INFO = 'tabAccountInfo',
	/** Создание аккаунта для выбранного клиента (clientId в props, id нет) */
	ACCOUNT_CREATE = 'accountCreate',
	TAB_ACCOUNT_PRICES = 'tabAccountPrices',
	TAB_CLIENT_INFO = 'tabClientInfo',
	TAB_CLIENT_MEETS = 'tabClientMeets',
	TAB_CLIENT_HISTORY = 'tabClientHistory',
	TAB_CLIENT_BONUSES = 'tabClientBonuses',
	TAB_CLIENT_REALIZATIONS = 'tabClientRealizations',
	/** @deprecated Вкладка «Оценка» удалена; оставлено для обратной совместиости (редирект на TAB_CLIENT_INFO) */
	TAB_CLIENT_RATING = 'tabClientRating',
	/** Создание контакта для выбранного клиента (clientId в props, id нет) */
	CONTACT_CREATE = 'contactCreate',
	/** Создание контрагента для выбранного клиента (clientId в props, id нет) */
	CONTRACTOR_CREATE = 'contractorCreate',
	CONTACT_FORM = 'contactForm',
	CONTRACTOR_FORM = 'contractorForm',
	ADDRESS_FORM = 'addressForm',
	DEPARTMENT_FORM = 'departmentForm',
	COPY_CLIENT_LINK = 'copyClientLink',
	MOVE_CONTRACTOR = 'moveContractor',
}

/**
 * Данные узла дерева - только для отображения
 * Без логики формирования компонентов и контекстного меню
 */
export interface TreeNodeData {
	id?: number;
	levelType: TreeNodeType;
	/** Любые другие данные для UI дерева */
	[key: string]: unknown;
}

/**
 * Событие клика по узлу дерева
 * Дерево эмитит простое событие, ClientPanel формирует из него LayoutState
 */
export interface TreeClickEvent {
	/** ID узла (undefined для создания новой сущности) */
	nodeId?: number;
	/** Тип узла */
	levelType: TreeNodeType;
	/** Тип действия */
	action: 'click' | 'create' | 'contextMenu';
	/** Название действия из контекстного меню */
	menuActionName?: PANEL_COMPONENT_NAME;
	/** Дополнительные данные (например, clientId при создании адреса) */
	additionalData?: Record<string, unknown>;
}

/**
 * Пропсы для компонентов - известные свойства + возможность добавить любые другие
 */
export interface ComponentProps {
	/** ID основной сущности (для редактирования) */
	id?: number;
	/** ID клиента (для связи с клиентом) */
	clientId?: number;
	/** ID компании (для связи с компанией) */
	companyId?: number;
	/** Любые другие дополнительные данные */
	[key: string]: unknown;
}

/**
 * LayoutState - единый источник правды для состояния UI
 * Определяет какой компонент показать справа и какой узел подсветить слева
 */
export interface LayoutState {
	/** Активный компонент справа */
	component: {
		/** Имя компонента/таба */
		name: PANEL_COMPONENT_NAME;
		/** Пропсы для компонента с типобезопасным доступом к основным свойствам */
		props: ComponentProps;
	};
	/** Какой узел подсветить в дереве (опционально) */
	highlightedNode?: {
		id?: number;
		levelType: TreeNodeType;
	};
}

/**
 * Пункт контекстного меню узла дерева
 */
export interface TreeNodeContextMenuAction {
	label: string;
	action: PANEL_COMPONENT_NAME;
}

// Старые типы для совместимости на время миграции (будут удалены позже)

/** @deprecated Используйте LayoutState.component */
export interface ComponentParams {
	name: PANEL_COMPONENT_NAME;
	data?: Record<string, unknown>;
}

/** @deprecated Старая версия TreeNodeData с componentParams - больше не используется */
export interface OldTreeNodeData extends TreeNodeData {
	componentParams?: ComponentParams;
	contextMenuActions?: TreeNodeContextMenuAction[];
	clientId?: number;
}

/** @deprecated Используйте TreeClickEvent */
export interface TreeNodeClickEvent {
	id?: number;
	levelType: TreeNodeType;
	isCreate?: boolean;
	clientId?: number;
}
