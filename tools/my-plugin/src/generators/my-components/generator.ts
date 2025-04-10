import {
  Tree,
    formatFiles,
    generateFiles,
    joinPathFragments,
    names,
} from '@nx/devkit';

export default async function (tree: Tree, schema: { name: string }) {
  // const outputPath = joinPathFragments('libs', schema.name);
  const outputPath = joinPathFragments('apps/front/src/app/components/customs', schema.name);
  const nameUtils = names(schema.name);

  generateFiles(
    tree,
    joinPathFragments(__dirname, './files'),
    outputPath,
    {
      ...schema,
      ...nameUtils, // <-- dasherized, camelized, classified и т.д.
    }
  );

  await formatFiles(tree);
}
