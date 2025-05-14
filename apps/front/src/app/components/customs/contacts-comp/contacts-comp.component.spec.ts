import { render } from '@testing-library/angular';
import { ContactsCompComponent } from './contacts-comp.component';

describe('ContactsCompComponent', () => {
	it('должен создаваться', async () => {
		const result = await render(ContactsCompComponent);
		expect(result.container).toBeTruthy();
	});
});
