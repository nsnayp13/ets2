import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { Tree, readProjectConfiguration } from '@nx/devkit';

import { componentGraphqlSignalsGenerator } from './generator';
import { ComponentGraphqlSignalsGeneratorSchema } from './schema';

describe('component-graphql-signals generator', () => {
	let tree: Tree;
	const options: ComponentGraphqlSignalsGeneratorSchema = { name: 'test' };

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
	});

	it('should run successfully', async () => {
		await componentGraphqlSignalsGenerator(tree, options);
		const config = readProjectConfiguration(tree, 'test');
		expect(config).toBeDefined();
	});
});
