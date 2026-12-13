import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';

import LoadingIndicator, { Spinner } from './LoadingIndicator';

describe('LoadingIndicator', () => {
  it('renders the default label', () => {
    render(<LoadingIndicator />);
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('renders a custom label', () => {
    render(<LoadingIndicator label="Loading conversations…" />);
    expect(screen.getByText('Loading conversations…')).toBeInTheDocument();
  });

  it('omits the label when none is provided', () => {
    render(<LoadingIndicator label="" />);
    expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
  });
});

describe('Spinner', () => {
  it('is decorative (hidden from assistive tech)', () => {
    const { container } = render(<Spinner size={20} />);
    expect(container.querySelector('.spinner')).toHaveAttribute('aria-hidden', 'true');
  });
});
