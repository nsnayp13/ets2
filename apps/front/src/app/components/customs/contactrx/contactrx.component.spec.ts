import { render } from '@testing-library/angular';
import { ContactrxComponent } from './contactrx.component';

describe('ContactrxComponent', () => {
	it('должен создаваться', async () => {
		const result = await render(ContactrxComponent);
		expect(result.container).toBeTruthy();
	});
});
