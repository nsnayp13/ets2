import {
  Tree,
    formatFiles,
    generateFiles,
    joinPathFragments,
    names
} from '@nx/devkit';

interface ISchema {
  name: string,
  nameEndpoint: string,
  crud: true,
  withEffects?: boolean
}

export default async function (tree: Tree, schema: ISchema) {
  const outputPath = joinPathFragments('apps/front/src/app/components/customs', schema.name);

  // Получение утилит именования
  const nameUtils = names(schema.name);
  const className = nameUtils.className;

  // Собираем все параметры для шаблона
  const templateOptions = {
    ...schema,
    ...nameUtils, // dasherized, camelized, classified и т.д.
    tmpl: '', // Необходимо для правильной работы шаблонов
    effectsEnabled: schema.withEffects ?? true,
  };

  // Генерация файлов с учётом всех параметров
  generateFiles(
    tree,
    joinPathFragments(__dirname, './files'),
    outputPath,
    templateOptions
  );

  // Применяем форматирование файлов
  await formatFiles(tree);
}
