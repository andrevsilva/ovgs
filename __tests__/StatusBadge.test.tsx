import { render, screen } from '@testing-library/react';
import { StatusBadge } from '@/components/StatusBadge';
import { OrderStatus } from '@/types/domain';

describe('StatusBadge', () => {
  it('displays the Portuguese label matching the status', () => {
    render(<StatusBadge status={OrderStatus.IN_TRANSIT} />);
    expect(screen.getByText('Em transporte')).toBeInTheDocument();
  });

  it('applies the CSS class matching the status', () => {
    render(<StatusBadge status={OrderStatus.DELIVERED} />);
    expect(screen.getByText('Entregue')).toHaveClass('badge--DELIVERED');
  });
});
