import { render } from '@testing-library/angular';
import { ContactsComp2Component } from './contacts-comp2.component';

describe('ContactsComp2Component', () => {
	it('должен создаваться', async () => {
		const result = await render(ContactsComp2Component);
		expect(result.container).toBeTruthy();
	});
});
