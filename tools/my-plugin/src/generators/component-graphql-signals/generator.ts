import { formatFiles, generateFiles, joinPathFragments, names, Tree } from '@nx/devkit';
import { existsSync } from 'fs';

interface ISchema {
    name: string;
    graphqlConst: string;
    operationName?: string;
    dataField: string;
    entityType: string;
    dest?: string;
    includeSessionRefetch?: boolean;
    addModelInterface?: boolean;
}

export default async function (tree: Tree, schema: ISchema) {
    const outputBase = schema.dest || 'apps/front/src/app/components/generates';
    const outputPath = joinPathFragments(outputBase, schema.name);

	// Получение утилит именования
	const nameUtils = names(schema.name);
	const className = nameUtils.className;

	// Собираем все параметры для шаблона
    const templateOptions = {
        ...schema,
        ...nameUtils, // dasherized, camelized, classified и т.д.
        fileName: nameUtils.fileName,
        className: nameUtils.className,
        selectorName: `ets-${nameUtils.fileName}`,
        tmpl: '', // для ejs-шаблонов
        includeSessionRefetch: schema.includeSessionRefetch ?? true,
    } as any;

	// Генерация файлов с учётом всех параметров
    generateFiles(tree, joinPathFragments(__dirname, './files'), outputPath, templateOptions);

    // Удаляем локальную модель, если пользователь не запросил её генерацию
    if (!schema.addModelInterface) {
        const modelPath = joinPathFragments(outputPath, `${nameUtils.fileName}.model.ts`);
        if (tree.exists(modelPath)) {
            tree.delete(modelPath);
        }
    }

	// Применяем форматирование файлов
    await formatFiles(tree);
}
