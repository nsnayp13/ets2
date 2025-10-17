import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { Tree, readProjectConfiguration } from '@nx/devkit';

import { graphqlEntityGenerator } from './generator';
import { GraphqlEntityGeneratorSchema } from './schema';

describe('graphql-entity generator', () => {
	let tree: Tree;
	const options: GraphqlEntityGeneratorSchema = { name: 'test' };

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
	});

	it('should run successfully', async () => {
		await graphqlEntityGenerator(tree, options);
		const config = readProjectConfiguration(tree, 'test');
		expect(config).toBeDefined();
	});
});

