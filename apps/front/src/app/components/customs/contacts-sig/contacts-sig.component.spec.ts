import { render } from '@testing-library/angular';
import { ContactsSigComponent } from './contacts-sig.component';

describe('ContactsSigComponent', () => {
	it('должен создаваться', async () => {
		const result = await render(ContactsSigComponent);
		expect(result.container).toBeTruthy();
	});
});
