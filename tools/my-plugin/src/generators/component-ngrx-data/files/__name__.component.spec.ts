import { render } from '@testing-library/angular';
import { <%= className %>Component } from './<%= fileName %>.component';

describe('<%= className %>Component', () => {
  it('должен создаваться', async () => {
    const result = await render(<%= className %>Component);
    expect(result.container).toBeTruthy();
  });
});
