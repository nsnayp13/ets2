import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { Tree } from '@nx/devkit';
import generator from './generator';
import { readProjectConfiguration } from '@nx/devkit';

describe('gql-form generator', () => {
	let tree: Tree;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace({ layout: 'apps-libs' });
	});

	it('should generate form component files', async () => {
		await generator(tree, {
			name: 'test-form',
			entityName: 'Test',
			entityOutputType: 'TestOutput',
			gqlQueryName: 'test',
			gqlQueryConst: 'GET_TEST',
			responseField: 'test',
			entityDisplayName: 'теста',
		});

		expect(tree.exists('apps/front/src/app/components/admin/client-panel/test-form/test-form.component.ts')).toBeTruthy();
		expect(tree.exists('apps/front/src/app/components/admin/client-panel/test-form/test-form.graphql.ts')).toBeTruthy();
		expect(tree.exists('apps/front/src/app/components/admin/client-panel/test-form/test-form.component.html')).toBeTruthy();
	});
});













