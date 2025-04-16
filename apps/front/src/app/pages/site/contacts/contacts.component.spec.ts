import { render } from '@testing-library/angular';
import { ContactsComponent } from './contacts.component';

describe('ContactsComponent', () => {
	it('должен создаваться', async () => {
		const result = await render(ContactsComponent);
		expect(result.container).toBeTruthy();
	});
});
