import type { IManager } from '../models';
import type { SectionForStatMonitor } from '../sections.query';

/** Элемент списка секций для StatMonitor (id, parentId для совместимости с деревом, title). */
export interface StatMonitorSection {
	id: number;
	parentId: number;
	title: string;
}

/** Минимальный тип пользователя из GQL GetUsers (поля, используемые в StatMonitor). */
export interface UserForStatMonitor {
	id: number;
	fullName?: string | null;
	lastName?: string | null;
	name?: string | null;
	secondName?: string | null;
	email?: string | null;
	phoneWork?: string | null;
	departmentId?: number | null;
	department?: { id: number } | null;
	sectionId?: number | null;
	section?: { id: number; title?: string | null } | null;
	active?: boolean | null;
	photoFile?: { filepath?: string | null } | null;
}

/**
 * Маппинг Section (GQL) в StatMonitorSection.
 */
export function mapSectionToStatMonitor(s: SectionForStatMonitor): StatMonitorSection {
	return {
		id: s.id,
		parentId: 0,
		title: s.title ?? '',
	};
}

/**
 * Маппинг пользователя из GQL (GetUsers) в IManager для StatMonitor.
 */
export function mapUserToManager(u: UserForStatMonitor): IManager {
	const fullName =
		u.fullName ??
		([u.lastName, u.name, u.secondName].filter(Boolean).join(' ') || 'Менеджер ' + u.id);
	return {
		id: u.id,
		partner: u.departmentId ?? 0,
		cid: u.id,
		isSaleDepartment: false,
		email: u.email ?? '',
		icq: '',
		lastName: u.lastName ?? '',
		name: u.name ?? '',
		phone: u.phoneWork ?? '',
		position: '',
		secondName: u.secondName ?? '',
		skype: '',
		visible_in_contacts: false,
		fullName,
		active: u.active ?? undefined,
		departmentId: u.departmentId ?? undefined,
		userDepartmentId: u.department?.id ?? u.departmentId ?? undefined,
		userSectionId: u.section?.id ?? u.sectionId ?? undefined,
		photoFile: u.photoFile ?? undefined,
	};
}
