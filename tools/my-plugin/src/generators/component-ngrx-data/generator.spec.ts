import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { Tree, readProjectConfiguration } from '@nx/devkit';

import { componentNgrxDataGenerator } from './generator';
import { ComponentNgrxDataGeneratorSchema } from './schema';

describe('component-ngrx_data generator', () => {
	let tree: Tree;
	const options: ComponentNgrxDataGeneratorSchema = { name: 'test' };

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
	});

	it('should run successfully', async () => {
		await componentNgrxDataGenerator(tree, options);
		const config = readProjectConfiguration(tree, 'test');
		expect(config).toBeDefined();
	});
});
