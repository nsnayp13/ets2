import { render } from '@testing-library/angular';
import { DxgridComponent } from './dxgrid.component';

describe('DxgridComponent', () => {
	it('должен создаваться', async () => {
		const result = await render(DxgridComponent);
		expect(result.container).toBeTruthy();
	});
});
