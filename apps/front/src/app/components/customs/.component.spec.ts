import { render } from '@testing-library/angular';
import { Component } from './.component';

describe('Component', () => {
	it('должен создаваться', async () => {
		const result = await render(Component);
		expect(result.container).toBeTruthy();
	});
});
