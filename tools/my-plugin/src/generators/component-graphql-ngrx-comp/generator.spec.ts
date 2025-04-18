import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { Tree, readProjectConfiguration } from '@nx/devkit';

import { componentGraphqlNgrxCompGenerator } from './generator';
import { ComponentGraphqlNgrxCompGeneratorSchema } from './schema';

describe('component-graphql-ngrx-comp generator', () => {
	let tree: Tree;
	const options: ComponentGraphqlNgrxCompGeneratorSchema = { name: 'test' };

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
	});

	it('should run successfully', async () => {
		await componentGraphqlNgrxCompGenerator(tree, options);
		const config = readProjectConfiguration(tree, 'test');
		expect(config).toBeDefined();
	});
});
