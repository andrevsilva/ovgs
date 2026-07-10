import { ORDER_STATUS_LABEL, OrderStatus } from '@/types/domain';

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge badge--${status}`}>{ORDER_STATUS_LABEL[status]}</span>;
}
