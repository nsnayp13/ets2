import { render } from '@testing-library/angular';
import { CompComponent } from './comp.component';

describe('CompComponent', () => {
	it('должен создаваться', async () => {
		const result = await render(CompComponent);
		expect(result.container).toBeTruthy();
	});
});
