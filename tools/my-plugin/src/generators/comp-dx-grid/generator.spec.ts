import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { Tree, readProjectConfiguration } from '@nx/devkit';

import { compDxGridGenerator } from './generator';
import { CompDxGridGeneratorSchema } from './schema';

describe('comp-dx-grid generator', () => {
	let tree: Tree;
	const options: CompDxGridGeneratorSchema = { name: 'test' };

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
	});

	it('should run successfully', async () => {
		await compDxGridGenerator(tree, options);
		const config = readProjectConfiguration(tree, 'test');
		expect(config).toBeDefined();
	});
});
