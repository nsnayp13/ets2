import { formatFiles, generateFiles, joinPathFragments, names, Tree } from '@nx/devkit';
import { existsSync } from 'fs';

interface ISchema {
	name: string;
	entityName: string;
	entityOutputType: string;
	entityCreateInputType?: string;
	entityUpdateInputType?: string;
	entityDeleteInputType?: string;
	gqlQueryName: string;
	gqlQueryConst: string;
	gqlCreateMutationName?: string;
	gqlCreateMutationConst?: string;
	gqlUpdateMutationName?: string;
	gqlUpdateMutationConst?: string;
	gqlDeleteMutationName?: string;
	gqlDeleteMutationConst?: string;
	responseField: string;
	useHasura?: boolean;
	canCreate?: boolean;
	canUpdate?: boolean;
	canDelete?: boolean;
	entityDisplayName: string;
	dest?: string;
}

export default async function (tree: Tree, schema: ISchema) {
	const outputBase = schema.dest || 'apps/front/src/app/components/admin/client-panel';
	const outputPath = joinPathFragments(outputBase, schema.name);

	// Проверка существования базовой директории (не конечной, т.к. она будет создана)
	const baseDirExists = tree.exists(outputBase) || existsSync(outputBase);
	if (!baseDirExists) {
		throw new Error(`Базовая директория ${outputBase} не существует. Создайте её перед запуском генератора.`);
	}

	// Получение утилит именования
	const nameUtils = names(schema.name);
	const className = nameUtils.className;
	const entityNameUtils = names(schema.entityName);
	const entityClassName = entityNameUtils.className;

	// Собираем все параметры для шаблона
	const templateOptions = {
		...schema,
		...nameUtils, // dasherized, camelized, classified и т.д.
		...entityNameUtils,
		fileName: nameUtils.fileName,
		className: nameUtils.className,
		selectorName: `ets-${nameUtils.fileName}`,
		entityClassName: entityClassName,
		entityFileName: entityNameUtils.fileName,
		tmpl: '', // для ejs-шаблонов
		canCreate: schema.canCreate ?? false,
		canUpdate: schema.canUpdate ?? true,
		canDelete: schema.canDelete ?? false,
		useHasura: schema.useHasura ?? false,
		// Убеждаемся что опциональные поля определены (даже если undefined)
		entityCreateInputType: schema.entityCreateInputType,
		entityUpdateInputType: schema.entityUpdateInputType,
		entityDeleteInputType: schema.entityDeleteInputType,
		gqlCreateMutationName: schema.gqlCreateMutationName,
		gqlCreateMutationConst: schema.gqlCreateMutationConst,
		gqlUpdateMutationName: schema.gqlUpdateMutationName,
		gqlUpdateMutationConst: schema.gqlUpdateMutationConst,
		gqlDeleteMutationName: schema.gqlDeleteMutationName,
		gqlDeleteMutationConst: schema.gqlDeleteMutationConst,
	} as any;

	// Генерация файлов с учётом всех параметров
	generateFiles(tree, joinPathFragments(__dirname, './files'), outputPath, templateOptions);

	// Применяем форматирование файлов
	await formatFiles(tree);
}

