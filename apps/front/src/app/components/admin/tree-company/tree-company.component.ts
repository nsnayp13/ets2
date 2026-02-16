import {
	ChangeDetectionStrategy,
	Component,
	effect,
	ElementRef,
	EventEmitter,
	HostListener,
	input,
	Output,
	signal,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Tree } from 'primeng/tree';
import type { TreeNode } from 'primeng/api';
import { PrimeTemplate } from 'primeng/api';
import { TooltipModule } from 'primeng/tooltip';
import { ButtonModule } from 'primeng/button';
import { Popover } from 'primeng/popover';
import {
	TreeNodeData,
	TreeNodeType,
	TreeClickEvent,
	PANEL_COMPONENT_NAME,
	TreeNodeContextMenuAction,
} from '../client-panel/client-panel.types';
import { PhoneFormatPipe } from '../../../shared/pipes/phone-format.pipe';

export interface ClientTreeNode extends TreeNode {
	data: TreeNodeData;
	children: TreeNode<TreeNodeData>[];
}

// Оставляем для обратной совместимости, но теперь это просто алиас
export type TreeCompanyPanel = ClientTreeNode;

// Локальная конфигурация контекстного меню для каждого типа узла
type NodeLevelType = 'account' | 'client' | 'contact' | 'contractor' | 'address';

const NODE_TYPE_CONTEXT_MENU_CONFIG: Record<NodeLevelType, TreeNodeContextMenuAction[]> = {
	client: [
		{ label: 'Открыть клиента', action: PANEL_COMPONENT_NAME.TAB_CLIENT_INFO },
		{ label: 'Добавить аккаунт', action: PANEL_COMPONENT_NAME.ACCOUNT_CREATE },
		{ label: 'Добавить контакт', action: PANEL_COMPONENT_NAME.CONTACT_CREATE },
		{ label: 'Копировать ссылку', action: PANEL_COMPONENT_NAME.COPY_CLIENT_LINK },
		// Создание подразделения перенесено в верхнее меню компании
	],
	address: [
		{ label: 'Открыть адрес', action: PANEL_COMPONENT_NAME.ADDRESS_FORM },
		{ label: 'Перенести в другую компанию', action: PANEL_COMPONENT_NAME.MOVE_CONTRACTOR },
	],
	contact: [
		{ label: 'Открыть контакт', action: PANEL_COMPONENT_NAME.CONTACT_FORM },
		{ label: 'Перенести в другую компанию', action: PANEL_COMPONENT_NAME.MOVE_CONTRACTOR },
	],
	account: [
		{ label: 'Открыть регистрацию', action: PANEL_COMPONENT_NAME.TAB_ACCOUNT_INFO },
		{ label: 'Перенести в другую компанию', action: PANEL_COMPONENT_NAME.MOVE_CONTRACTOR },
	],
	contractor: [
		{
			label: 'Перенести в другую компанию',
			action: PANEL_COMPONENT_NAME.MOVE_CONTRACTOR,
		},
	],
};

@Component({
	selector: 'ets-tree-company',
	standalone: true,
	imports: [
		CommonModule,
		Tree,
		PrimeTemplate,
		TooltipModule,
		ButtonModule,
		Popover,
		PhoneFormatPipe,
	],
	templateUrl: './tree-company.component.html',
	styleUrl: './tree-company.component.css',
	host: { class: 'text-xs' },
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeAdminComponent {
	treeData = input<ClientTreeNode[]>([]); // Массив клиентов (первый уровень)

	// Отображать ли ID элементов рядом с их названием
	showIds = input<boolean>(false);

	@ViewChild(Tree) treeComponent!: Tree;

	selectedNode: TreeNode | null = null;
	selectedClient: unknown = null;

	// Текущее открытое контекстное меню (по ключу узла)
	private contextMenuKey: string | null = null;

	// Текущий узел для popover
	private currentPopoverNode: TreeNode | null = null;

	// Сохраняем состояние раскрытых узлов по их ключам
	private expandedKeys: Set<string> = new Set();

	// Эмитит упрощенное событие клика - ClientPanel формирует из него LayoutState
	@Output() nodeClick = new EventEmitter<TreeClickEvent>();

	// Флаг для отслеживания первой загрузки
	private isFirstLoad = true;

	// Внутренний сигнал для хранения данных дерева с обновленным состоянием expanded
	internalTreeData = signal<ClientTreeNode[]>([]);

	// Эффект для обновления внутренних данных при изменении входных данных
	private readonly updateTreeDataEffect = effect(() => {
		const data = this.treeData();
		if (data.length > 0) {
			if (this.isFirstLoad) {
				// При первой загрузке раскрываем все узлы используя иммутабельный подход
				const expandedData = data.map(node => this.expandRecursive(node, true));
				this.internalTreeData.set(expandedData);
				// Сохраняем все ключи в expandedKeys
				this.collectAllKeys(expandedData);
				this.isFirstLoad = false;
			} else {
				// При последующих загрузках восстанавливаем сохраненное состояние
				const restoredData = data.map(node => this.restoreExpandedRecursive(node));
				this.internalTreeData.set(restoredData);
			}
		} else {
			this.internalTreeData.set([]);
		}
	});

	/**
	 * Закрываем контекстное меню при клике вне дерева
	 */
	@HostListener('document:click')
	onDocumentClick(): void {
		if (this.contextMenuKey !== null) {
			this.contextMenuKey = null;
		}
	}

	// Инициализируйте onDefaultClick правильно
	onDefaultClick() {
		// console.log('Default click:', node.label);
	}

	/**
	 * Открывает/закрывает контекстное меню для произвольного узла (кроме level)
	 */
	toggleContextMenu(
		node: TreeNode,
		event: MouseEvent,
		buttonRef: HTMLElement | ElementRef<HTMLElement> | { el?: ElementRef<HTMLElement> },
		popoverRef: Popover,
	): void {
		event.stopPropagation();
		event.preventDefault();

		const key =
			node.key ??
			JSON.stringify({
				id: (node.data as TreeNodeData | undefined)?.id,
				type: node.type,
				label: node.label,
			});

		if (!popoverRef) {
			return;
		}

		// Устанавливаем target для popover
		// Поддерживаем разные типы: HTMLElement, ElementRef, или PrimeNG Button компонент
		let buttonElement: HTMLElement | null = null;
		if (buttonRef instanceof HTMLElement) {
			buttonElement = buttonRef;
		} else if (buttonRef instanceof ElementRef) {
			buttonElement = buttonRef.nativeElement;
		} else if (buttonRef && typeof buttonRef === 'object' && 'el' in buttonRef) {
			// PrimeNG Button компонент имеет свойство el типа ElementRef
			buttonElement = buttonRef.el?.nativeElement || null;
		}

		if (buttonElement) {
			popoverRef.target = buttonElement;
		}

		this.currentPopoverNode = node;
		popoverRef.toggle(event);
		this.contextMenuKey = this.contextMenuKey === key ? null : key;
	}

	/**
	 * Проверяет, открыто ли контекстное меню для указанного узла
	 */
	isContextMenuOpen(node: TreeNode): boolean {
		const key =
			node.key ??
			JSON.stringify({
				id: (node.data as TreeNodeData | undefined)?.id,
				type: node.type,
				label: node.label,
			});
		return this.contextMenuKey === key;
	}

	// Доп. событие для действий контекстного меню (отправляем в client-panel)
	@Output() menuAction = new EventEmitter<{
		action: string;
		nodeData: TreeNodeData;
	}>();

	/**
	 * Обработчик пунктов контекстного меню
	 */
	onNodeMenuAction(
		action: string,
		node: TreeNode,
		event: MouseEvent,
		popoverRef?: Popover,
	): void {
		event.stopPropagation();
		event.preventDefault();
		this.contextMenuKey = null;
		this.currentPopoverNode = null;

		// Закрываем popover
		if (popoverRef) {
			popoverRef.hide();
		}

		const nodeData = node.data as TreeNodeData | undefined;
		if (!nodeData) {
			return;
		}

		// Эмитим упрощенное событие через nodeClick
		this.nodeClick.emit({
			nodeId: nodeData.id,
			levelType: nodeData.levelType,
			action: 'contextMenu',
			menuActionName: action as PANEL_COMPONENT_NAME,
		});

		// Старый формат для обратной совместимости (можно удалить позже)
		this.menuAction.emit({
			action,
			nodeData,
		});
	}

	onNodeClick(node: TreeNode, event: MouseEvent) {
		event.stopPropagation();
		event.preventDefault();

		// Сохраняем выбранный узел
		this.selectedNode = node;

		// console.log('Клик по узлу:', {
		// 	label: node.label,
		// 	type: node.type,
		// 	data: node.data,
		// 	level: this.getNodeLevel(node),
		// });

		switch (node.type) {
			case 'company':
				this.onCompanyClick(node);
				break;
			case 'client':
				this.onClientClick(node);
				break;
			case 'level':
				this.onLevelClick(node);
				break;
			default:
				this.onDefaultClick();
		}

		// Эмитим событие с данными узла только если это новый узел
		const nodeData = node.data as TreeNodeData;
		if (nodeData && nodeData.id != null && nodeData.levelType) {
			// Проверяем, не эмитили ли мы уже событие для этого узла
			if (
				this._lastEmittedId !== nodeData.id ||
				this._lastEmittedLevelType !== nodeData.levelType
			) {
				this._lastEmittedId = nodeData.id;
				this._lastEmittedLevelType = nodeData.levelType;
				this.nodeClick.emit({
					nodeId: nodeData.id,
					levelType: nodeData.levelType,
					action: 'click',
				});
			}
		}
	}

	// onDefaultClick(node: TreeNode<any>) {
	//   throw new Error('Method not implemented.');
	// }

	private getNodeLevel(node: TreeNode): number {
		let level = 0;
		let parent = node.parent;
		while (parent) {
			level++;
			parent = parent.parent;
		}
		return level;
	}

	// Обработчики для разных типов
	onCompanyClick(node: TreeNode) {
		// console.log('Клик по компании:', node.data?.name);
		// Переключить раскрытие
		node.expanded = !node.expanded;
		// Сохраняем состояние
		this.saveExpandedState(node);
	}

	/**
	 * Собирает состояние всех раскрытых узлов из дерева
	 */
	private collectExpandedState(nodes: TreeNode[]): void {
		for (const node of nodes) {
			if (node.key && node.expanded) {
				this.expandedKeys.add(node.key);
			} else if (node.key && !node.expanded) {
				this.expandedKeys.delete(node.key);
			}
			// Рекурсивно собираем состояние дочерних узлов
			if (node.children) {
				this.collectExpandedState(node.children);
			}
		}
	}

	/**
	 * Сохраняет состояние раскрытых узлов для одного узла
	 */
	private saveExpandedState(node: TreeNode): void {
		if (node.key) {
			if (node.expanded) {
				this.expandedKeys.add(node.key);
			} else {
				this.expandedKeys.delete(node.key);
			}
		}
		// Рекурсивно сохраняем состояние дочерних узлов
		if (node.children) {
			for (const child of node.children) {
				if (child.expanded && child.key) {
					this.expandedKeys.add(child.key);
				}
			}
		}
	}

	/**
	 * Рекурсивно раскрывает или сворачивает узел и все его дочерние узлы (иммутабельный подход)
	 */
	private expandRecursive<T extends TreeNode>(node: T, isExpand: boolean): T {
		return {
			...node,
			expanded: isExpand,
			children: node.children
				? node.children.map(child => this.expandRecursive(child, isExpand))
				: node.children,
		} as T;
	}

	/**
	 * Рекурсивно восстанавливает состояние expanded на основе expandedKeys (иммутабельный подход)
	 */
	private restoreExpandedRecursive<T extends TreeNode>(node: T): T {
		const shouldExpand = node.key ? this.expandedKeys.has(node.key) : false;
		return {
			...node,
			expanded: shouldExpand,
			children: node.children
				? node.children.map(child => this.restoreExpandedRecursive(child))
				: node.children,
		} as T;
	}

	/**
	 * Собирает все ключи узлов, которые должны быть раскрыты
	 */
	private collectAllKeys(nodes: TreeNode[]): void {
		for (const node of nodes) {
			if (node.key && node.expanded) {
				this.expandedKeys.add(node.key);
			}
			if (node.children) {
				this.collectAllKeys(node.children);
			}
		}
	}

	/**
	 * Раскрывает все узлы дерева рекурсивно
	 */
	private expandAllNodes(nodes: TreeNode[]): void {
		for (const node of nodes) {
			// Раскрываем узел, если у него есть дочерние элементы
			if (node.children && node.children.length > 0) {
				// Принудительно устанавливаем expanded = true
				node.expanded = true;
				// Сохраняем состояние в expandedKeys
				if (node.key) {
					this.expandedKeys.add(node.key);
				}
				// Рекурсивно обрабатываем дочерние узлы
				this.expandAllNodes(node.children);
			}
		}
	}

	onClientClick(node: TreeNode) {
		// console.log('Клик по клиенту:', node.data?.name);
		this.selectedClient = node.data;
		this.selectedNode = node;
		// Сохраняем состояние раскрытых узлов
		if (this.treeComponent?.value) {
			this.collectExpandedState(this.treeComponent.value);
		}
	}

	onLevelClick(node: TreeNode) {
		// Переключаем раскрытие для level-узлов (Адреса, Контакты и т.д.)
		node.expanded = !node.expanded;
		// Сохраняем состояние
		this.saveExpandedState(node);
		// Также сохраняем общее состояние дерева
		if (this.treeComponent?.value) {
			this.collectExpandedState(this.treeComponent.value);
		}
	}

	// onAddressClick(node: TreeNode) {
	// 	// console.log('Клик по адресу:', node.data?.address);
	// 	// Показать на карте
	// }

	// onContactClick(node: TreeNode) {
	// 	// console.log('Клик по контакту:', node.data?.name);
	// 	// Позвонить или написать
	// }

	// Флаг для предотвращения двойного эмита события
	private _lastEmittedId: number | undefined;
	private _lastEmittedLevelType: TreeNodeType | undefined;

	// Обработчик клика
	handleClick(type: string, node: TreeNode, event: MouseEvent) {
		event.stopPropagation();
		event.preventDefault();

		// Общий обработчик - сохраняем выбранный узел
		this.selectedNode = node;

		// Сохраняем состояние раскрытых узлов перед любыми изменениями
		if (this.treeComponent?.value) {
			this.collectExpandedState(this.treeComponent.value);
		}

		// Эмитим событие с данными узла только если это новый узел
		const nodeData = node.data as TreeNodeData;
		if (nodeData && typeof nodeData.id === 'number' && nodeData.levelType) {
			// Проверяем, не эмитили ли мы уже событие для этого узла
			if (
				this._lastEmittedId !== nodeData.id ||
				this._lastEmittedLevelType !== nodeData.levelType
			) {
				this._lastEmittedId = nodeData.id;
				this._lastEmittedLevelType = nodeData.levelType;
				this.nodeClick.emit({
					nodeId: nodeData.id,
					levelType: nodeData.levelType,
					action: 'click',
				});
			}
		}
	}

	/**
	 * Проверяет, является ли узел выбранным
	 */
	isNodeSelected(node: TreeNode): boolean {
		if (!this.selectedNode || !node) {
			return false;
		}
		// Сравниваем по ключу или по данным
		if (node.key && this.selectedNode.key) {
			return node.key === this.selectedNode.key;
		}
		// Если нет ключей, сравниваем по данным
		const nodeData = node.data as TreeNodeData;
		const selectedData = this.selectedNode.data as TreeNodeData;
		if (nodeData && selectedData) {
			return nodeData.id === selectedData.id && nodeData.levelType === selectedData.levelType;
		}
		return false;
	}

	// Метод, который эмитит событие (вызывается PrimeNG Tree при выборе узла)
	onNodeSelect(event: { node: TreeNode }) {
		// Сохраняем выбранный узел
		this.selectedNode = event.node;

		// Сохраняем состояние раскрытых узлов
		if (this.treeComponent?.value) {
			this.collectExpandedState(this.treeComponent.value);
		}

		const nodeData = event.node.data as TreeNodeData;
		if (nodeData && typeof nodeData.id === 'number' && nodeData.levelType) {
			// Проверяем, не эмитили ли мы уже событие для этого узла
			// (handleClick мог уже эмитить событие)
			if (
				this._lastEmittedId !== nodeData.id ||
				this._lastEmittedLevelType !== nodeData.levelType
			) {
				this._lastEmittedId = nodeData.id;
				this._lastEmittedLevelType = nodeData.levelType;
				this.nodeClick.emit({
					nodeId: nodeData.id,
					levelType: nodeData.levelType,
					action: 'click',
				});
			}
		}
	}

	// Обработчик клика на иконку добавления
	handleAddClick(node: TreeNode, event: MouseEvent) {
		event.stopPropagation();
		event.preventDefault();

		// Определяем тип сущности для создания на основе label узла
		const label = node.label?.toLowerCase() || '';
		let levelType: TreeNodeType = 'contractor';

		if (label.includes('контрагент')) {
			levelType = 'contractor';
		} else if (label.includes('контакт')) {
			levelType = 'contact';
		} else if (label.includes('адрес')) {
			levelType = 'address';
		} else if (label.includes('регистрац')) {
			levelType = 'account';
		}

		// clientId, companyId заданы в данных узла при построении дерева (client-panel)
		const nodeData = node.data as TreeNodeData | undefined;
		const additionalData: Record<string, unknown> = nodeData ? { ...nodeData } : {};

		// Сбрасываем флаги для событий создания (так как id = undefined)
		this._lastEmittedId = undefined;
		this._lastEmittedLevelType = undefined;

		// Эмитим событие создания без nodeId (undefined означает создание)
		this.nodeClick.emit({
			nodeId: undefined,
			levelType,
			action: 'create',
			additionalData,
		});
	}

	/**
	 * Форматирование даты для отображения
	 */
	formatDate(date: string | Date | null | undefined): string {
		if (!date) {
			return '—';
		}

		const dateObj = typeof date === 'string' ? new Date(date) : date;
		if (isNaN(dateObj.getTime())) {
			return '—';
		}

		const now = new Date();
		const diffMs = now.getTime() - dateObj.getTime();
		const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

		// Сегодня
		if (diffDays === 0) {
			return 'Сегодня';
		}

		// Вчера
		if (diffDays === 1) {
			return 'Вчера';
		}

		// Старше - форматируем как "15 окт 2024"
		return dateObj.toLocaleDateString('ru-RU', {
			day: 'numeric',
			month: 'short',
			year: 'numeric',
		});
	}

	/**
	 * Форматирование даты последнего звонка с префиксом "Созвон"
	 */
	formatCallDate(date: string | Date | null | undefined): string {
		if (!date) {
			return '—';
		}

		const dateObj = typeof date === 'string' ? new Date(date) : date;
		if (isNaN(dateObj.getTime())) {
			return '—';
		}

		const now = new Date();
		const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
		const callDate = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
		const diffMs = callDate.getTime() - today.getTime();
		const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

		// Сегодня
		if (diffDays === 0) {
			return 'Последний созвон сегодня';
		}

		// Завтра
		if (diffDays === 1) {
			return 'Последний созвон завтра';
		}

		// Вчера
		if (diffDays === -1) {
			return 'Последний созвон вчера';
		}

		// Позавчера
		if (diffDays === -2) {
			return 'Последний созвон позавчера';
		}

		// Будущие даты (больше завтра)
		if (diffDays > 1) {
			return `Последний созвон ${dateObj.toLocaleDateString('ru-RU', {
				day: 'numeric',
				month: 'short',
			})}`;
		}

		// Прошлые даты (больше позавчера) - форматируем как "Созвон X дней назад"
		const daysAgo = Math.abs(diffDays);
		const daysWord = this.getDaysWord(daysAgo);
		return `Последний созвон ${daysAgo} ${daysWord} назад`;
	}

	/**
	 * Получить правильное склонение слова "день" в зависимости от числа
	 */
	private getDaysWord(days: number): string {
		const lastDigit = days % 10;
		const lastTwoDigits = days % 100;

		// Исключения для 11-14
		if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
			return 'дней';
		}

		// 1, 21, 31 и т.д. - "день"
		if (lastDigit === 1) {
			return 'день';
		}

		// 2, 3, 4, 22, 23, 24 и т.д. - "дня"
		if (lastDigit >= 2 && lastDigit <= 4) {
			return 'дня';
		}

		// Остальные - "дней"
		return 'дней';
	}

	/**
	 * Форматирование числа с пробелами для разделения тысяч
	 */
	formatNumber(value: number | null | undefined): string {
		if (value == null) {
			return '—';
		}
		return value.toLocaleString('ru-RU');
	}

	/**
	 * Получить классы для индикации длительности звонков
	 * 0 - красный, до 5 мин - красный, 5-10 - желтый, 10+ - зеленый
	 */
	getCallDurationClasses(minutes: number | null | undefined): string {
		const minutesValue = minutes ?? 0;
		if (minutesValue === 0) {
			return 'bg-red-50 text-red-700';
		}
		if (minutesValue < 5) {
			return 'bg-red-50 text-red-700';
		}
		if (minutesValue < 10) {
			return 'bg-yellow-50 text-yellow-700';
		}
		return 'bg-green-50 text-green-700';
	}

	/**
	 * Получить классы для индикации даты последнего звонка
	 * сегодня - 1 неделя - зеленый, 1-3 недели - желтый, более 3 недель - красный
	 */
	getCallLastDateClasses(date: string | Date | null | undefined): string {
		if (!date) {
			return 'bg-gray-100';
		}

		const dateObj = typeof date === 'string' ? new Date(date) : date;
		if (isNaN(dateObj.getTime())) {
			return 'bg-gray-100';
		}

		const now = new Date();
		const diffMs = now.getTime() - dateObj.getTime();
		const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
		const diffWeeks = Math.floor(diffDays / 7);

		if (diffDays <= 7) {
			return 'bg-green-50 text-green-700';
		}
		if (diffWeeks <= 3) {
			return 'bg-yellow-50 text-yellow-700';
		}
		return 'bg-red-50 text-red-700';
	}

	/**
	 * Получить классы для индикации месяцев без продаж
	 * 0-2 - зеленый, 2-4 - желтый, 4+ - красный
	 */
	getMonthsWithoutPurchaseClasses(months: number | null | undefined): string {
		if (months == null) {
			return 'bg-gray-100';
		}
		if (months < 2) {
			return 'bg-green-50 text-green-700';
		}
		if (months < 4) {
			return 'bg-yellow-50 text-yellow-700';
		}
		return 'bg-red-50 text-red-700';
	}

	/**
	 * Получить классы для индикации потенциала
	 * меньше 150к - красный, 150-500к - желтый, 500к+ - зеленый
	 */
	getPotentialClasses(potential: number | null | undefined): string {
		if (potential == null) {
			return 'bg-gray-100';
		}
		if (potential < 150000) {
			return 'bg-red-50 text-red-700';
		}
		if (potential < 500000) {
			return 'bg-yellow-50 text-yellow-700';
		}
		return 'bg-green-50 text-green-700';
	}

	/**
	 * Получить классы для индикации динамики продаж
	 * -2% и меньше - красный, от -2% до +2% - желтый, +2% и больше - зеленый
	 */
	getSalesDynamicsClasses(dynamics: number | null | undefined): string {
		if (dynamics == null) {
			return 'bg-gray-100';
		}
		if (dynamics <= -2) {
			return 'bg-gray-100 text-red-700';
		}
		if (dynamics < 2) {
			return 'bg-gray-100 text-yellow-700';
		}
		return 'bg-gray-100 text-green-700';
	}

	/**
	 * Форматирование периодичности покупок
	 * Показывает "X из Y", где Y - количество месяцев с момента создания клиента (но не более 12)
	 * Обе цифры приходят с бэкенда
	 */
	formatPurchaseFrequency(
		frequency: number | null | undefined,
		monthsSinceCreation: number | null | undefined,
	): string {
		if (frequency == null) {
			return '—';
		}

		if (monthsSinceCreation == null) {
			return `${frequency} из 12`;
		}

		return `${frequency} из ${monthsSinceCreation}`;
	}

	/**
	 * Получить действия контекстного меню для узла (из локальной конфигурации)
	 */
	getContextMenuActions(node: TreeNode): TreeNodeContextMenuAction[] {
		const nodeData = node.data as TreeNodeData | undefined;
		if (!nodeData?.levelType) return [];

		const levelType = nodeData.levelType as NodeLevelType;
		const actions = NODE_TYPE_CONTEXT_MENU_CONFIG[levelType];
		if (!actions?.length) return [];

		return actions;
	}
}
