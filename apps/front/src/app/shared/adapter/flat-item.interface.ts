// flat-item.interface.ts
//TODO: demo interface

// Базовый интерфейс
interface BaseFlatItem {
	id: string;
	name: string;
	parentId?: string | null;
	level: number;
	orderIndex?: number;
}

// Конкретные типы
export interface CompanyFlatItem extends BaseFlatItem {
	type: 'company';
	properties: {
		inn: string;
		kpp?: string;
		ogrn?: string;
		legalAddress: string;
		director: string;
	};
}

export interface DepartmentFlatItem extends BaseFlatItem {
	type: 'department';
	properties: {
		city: string;
		address?: string;
		responsiblePerson: string;
		phone?: string;
		email?: string;
	};
}

export interface ClientFlatItem extends BaseFlatItem {
	type: 'client';
	properties: {
		reg: string;
		contacts: string;
		address: string;
		contractors: string;
		notes?: string;
		phone?: string;
		email?: string;
	};
}

export interface AccountFlatItem extends BaseFlatItem {
	type: 'account';
	properties: {
		email: string;
		username: string;
		lastLogin?: Date;
		role: string;
		isActive: boolean;
	};
}

// Union тип
export type FlatItem = CompanyFlatItem | DepartmentFlatItem | ClientFlatItem | AccountFlatItem;
