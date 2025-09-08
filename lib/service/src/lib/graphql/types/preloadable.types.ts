import { Abstract } from '@nestjs/common';

export type ClassType = Abstract<any> | (new (...args: any[]) => any);

export interface PreloadableConfig {
	target: ClassType;
	propertyKey: string;
	fieldName: string;
	entityName?: string;
}
