import { Type } from '@nestjs/common';
import { RelationType } from './data-preloader.service';

export interface PreloadableConfig {
	target: Type<any>;
	propertyKey: string;
	fieldName: string;
	entityName?: string;
	options?: PreloadableOptions;
}

export interface PreloadableOptions {
	relationType?: RelationType;
	foreignKey?: string;
}

const preloadableRegistry: PreloadableConfig[] = [];

export function registerPreloadable(config: PreloadableConfig): void {
	preloadableRegistry.push(config);
}

export function getPreloadableConfigs(target: Type<any>): PreloadableConfig[] {
	return preloadableRegistry.filter(config => config.target === target);
}
