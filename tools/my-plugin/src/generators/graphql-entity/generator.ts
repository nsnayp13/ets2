import { formatFiles, generateFiles, joinPathFragments, names, Tree } from '@nx/devkit';
import { GraphqlEntityGeneratorSchema } from './schema';

/**
 * Добавляет импорт в начало файла после существующих импортов
 */
function addImportToFile(tree: Tree, filePath: string, importStatement: string): void {
	if (!tree.exists(filePath)) {
		console.warn(`File ${filePath} does not exist, skipping import addition`);
		return;
	}

	const content = tree.read(filePath, 'utf-8');
	if (!content) return;

	// Проверяем, не добавлен ли уже такой импорт
	if (content.includes(importStatement)) {
		return;
	}

	// Находим последний импорт
	const lines = content.split('\n');
	let lastImportIndex = -1;

	for (let i = 0; i < lines.length; i++) {
		if (lines[i].trim().startsWith('import ') || lines[i].trim().startsWith('} from ')) {
			lastImportIndex = i;
		}
	}

	// Вставляем новый импорт после последнего
	if (lastImportIndex >= 0) {
		lines.splice(lastImportIndex + 1, 0, importStatement);
		tree.write(filePath, lines.join('\n'));
	}
}

/**
 * Добавляет элемент в массив в файле
 */
function addToArray(tree: Tree, filePath: string, arrayName: string, newElement: string): void {
	if (!tree.exists(filePath)) {
		console.warn(`File ${filePath} does not exist, skipping array addition`);
		return;
	}

	const content = tree.read(filePath, 'utf-8');
	if (!content) return;

	// Проверяем, не добавлен ли уже такой элемент
	const escapedElement = newElement.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const checkPattern = new RegExp(`export const ${arrayName}\\s*=\\s*\\[[\\s\\S]*?${escapedElement}[\\s\\S]*?\\]`);
	if (checkPattern.test(content)) {
		return;
	}

	// Находим массив и добавляем элемент
	// Паттерн: export const ARRAY_NAME = [ ... ];
	const arrayPattern = new RegExp(
		`(export const ${arrayName}\\s*=\\s*\\[)([\\s\\S]*?)(\\n\\];)`,
		'm'
	);
	
	const match = content.match(arrayPattern);

	if (match) {
		const [fullMatch, opening, arrayContent, closing] = match;
		// Добавляем элемент в конец массива перед закрывающей скобкой
		const updatedArrayContent = arrayContent.trimEnd() + `\n\t${newElement},`;
		const updatedMatch = opening + updatedArrayContent + closing;
		const updatedContent = content.replace(fullMatch, updatedMatch);
		tree.write(filePath, updatedContent);
	} else {
		console.warn(`Could not find ${arrayName} array in ${filePath}`);
	}
}

/**
 * Добавляет элемент в providers/exports массивы в @Module декораторе
 */
function addToModuleArray(tree: Tree, filePath: string, arrayName: 'providers' | 'exports', newElement: string): void {
	if (!tree.exists(filePath)) {
		console.warn(`File ${filePath} does not exist, skipping module array addition`);
		return;
	}

	const content = tree.read(filePath, 'utf-8');
	if (!content) return;

	// Проверяем, не добавлен ли уже такой элемент в массиве
	const checkPattern = new RegExp(`${arrayName}:\\s*\\[[\\s\\S]*?${newElement.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?\\]`);
	if (checkPattern.test(content)) {
		return;
	}

	// Ищем массив providers или exports
	// Паттерн: arrayName: [ ... ],
	const arrayPattern = new RegExp(
		`(${arrayName}:\\s*\\[)([\\s\\S]*?)(\\n\\s*\\],?)`,
		'm'
	);
	
	const match = content.match(arrayPattern);
	
	if (match) {
		const [fullMatch, opening, arrayContent, closing] = match;
		// Добавляем элемент в конец массива
		const updatedArrayContent = arrayContent.trimEnd() + `\n\t\t${newElement},`;
		const updatedMatch = opening + updatedArrayContent + closing;
		const updatedContent = content.replace(fullMatch, updatedMatch);
		tree.write(filePath, updatedContent);
	} else {
		console.warn(`Could not find ${arrayName} array in ${filePath}`);
	}
}

export default async function (tree: Tree, schema: GraphqlEntityGeneratorSchema) {
	// Получение утилит именования
	const nameUtils = names(schema.name);

	// Собираем все параметры для шаблона
	const templateOptions = {
		...schema,
		...nameUtils, // fileName, className, propertyName, constantName
		tmpl: '', // Необходимо для правильной работы шаблонов
	};

	// Путь для backend файлов (apps/back)
	const backendOutputPath = joinPathFragments('apps/back/src/app/api', nameUtils.fileName);

	// Путь для service файлов (lib/service)
	const serviceOutputPath = joinPathFragments('lib/service/src/lib', nameUtils.fileName);

	// Генерация файлов backend (resolver, output, inputs, mapper)
	generateFiles(
		tree,
		joinPathFragments(__dirname, './files-backend'),
		backendOutputPath,
		templateOptions,
	);

	// Генерация файлов service (entity, types, repository, service)
	generateFiles(
		tree,
		joinPathFragments(__dirname, './files-service'),
		serviceOutputPath,
		templateOptions,
	);

	console.log('\n✅ Файлы успешно созданы!\n');

	// === Регистрация в lib/service/src/lib/index.ts ===
	const serviceIndexPath = 'lib/service/src/lib/index.ts';
	console.log('📝 Добавляем экспорт в lib/service/src/lib/index.ts...');
	addImportToFile(
		tree,
		serviceIndexPath,
		`\n// ${nameUtils.className} module\nexport * from './${nameUtils.fileName}';`
	);

	// === Регистрация в lib/service/src/lib/entities.ts ===
	const entitiesPath = 'lib/service/src/lib/entities.ts';
	console.log('📝 Добавляем Entity в lib/service/src/lib/entities.ts...');
	addImportToFile(
		tree,
		entitiesPath,
		`import { ${nameUtils.className}Entity } from './${nameUtils.fileName}';`
	);
	addToArray(tree, entitiesPath, 'ALL_ENTITIES', `${nameUtils.className}Entity`);

	// === Регистрация в lib/service/src/lib/service.module.ts ===
	const serviceModulePath = 'lib/service/src/lib/service.module.ts';
	console.log('📝 Добавляем Service в lib/service/src/lib/service.module.ts...');
	addImportToFile(
		tree,
		serviceModulePath,
		`import { ${nameUtils.className}Service } from './${nameUtils.fileName}';`
	);
	addToModuleArray(tree, serviceModulePath, 'providers', `${nameUtils.className}Service`);
	addToModuleArray(tree, serviceModulePath, 'exports', `${nameUtils.className}Service`);

	// === Регистрация в apps/back/src/app/app.module.ts ===
	const appModulePath = 'apps/back/src/app/app.module.ts';
	console.log('📝 Добавляем Resolver и Mapper в apps/back/src/app/app.module.ts...');
	addImportToFile(
		tree,
		appModulePath,
		`import { ${nameUtils.className}Resolver, ${nameUtils.className}OutputMapper } from './api/${nameUtils.fileName}';`
	);
	addToModuleArray(tree, appModulePath, 'providers', `${nameUtils.className}Resolver`);
	addToModuleArray(tree, appModulePath, 'providers', `${nameUtils.className}OutputMapper`);

	console.log('\n✅ Регистрация в модулях завершена!\n');
	console.log('📋 Следующие шаги:');
	console.log(`   1. Добавьте поля в lib/service/src/lib/${nameUtils.fileName}/${nameUtils.fileName}.entity.ts`);
	console.log(`   2. Обновите типы в lib/service/src/lib/${nameUtils.fileName}/${nameUtils.fileName}.types.ts`);
	console.log(`   3. Добавьте поля в apps/back/src/app/api/${nameUtils.fileName}/model/*.ts`);
	console.log(`   4. Обновите маппер в apps/back/src/app/api/${nameUtils.fileName}/mappers/${nameUtils.fileName}-output.mapper.ts`);
	console.log(`   5. Создайте миграцию: nx create migrations && nx up migrations\n`);

	// Применяем форматирование файлов
	await formatFiles(tree);
}

