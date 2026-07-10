import {
  _resetForTests,
  updateOrderStatus,
  getOrderById,
  createOrder,
  listAuditEvents,
  listOrders,
  BusinessRuleError,
} from '@/services/api';
import { OrderStatus } from '@/types/domain';

describe('sales order integrated flow', () => {
  beforeEach(() => {
    _resetForTests();
  });

  it('creates a valid sales order, links items and logs an audit event', async () => {
    const order = await createOrder({
      customerId: 'cli-001',
      transportTypeId: 'tt-001',
      items: [{ itemId: 'item-001', quantity: 10 }],
    });

    expect(order.status).toBe(OrderStatus.CREATED);
    expect(order.items).toHaveLength(1);

    const found = await getOrderById(order.id);
    expect(found).toBeDefined();

    const events = await listAuditEvents(order.id);
    expect(events.some((e) => e.actionType === 'ORDER_CREATED')).toBe(true);
  });

  it('rejects order creation with a transport type not authorized for the customer', async () => {
    await expect(
      createOrder({
        customerId: 'cli-003',
        transportTypeId: 'tt-001',
        items: [{ itemId: 'item-001', quantity: 1 }],
      })
    ).rejects.toThrow(BusinessRuleError);
  });

  it('advances the order status following the flow and logs the audit history', async () => {
    const order = await createOrder({
      customerId: 'cli-002',
      transportTypeId: 'tt-001',
      items: [{ itemId: 'item-002', quantity: 5 }],
    });

    const planned = await updateOrderStatus(order.id, OrderStatus.PLANNED);
    expect(planned.status).toBe(OrderStatus.PLANNED);

    const scheduled = await updateOrderStatus(order.id, OrderStatus.SCHEDULED);
    expect(scheduled.status).toBe(OrderStatus.SCHEDULED);

    const events = await listAuditEvents(order.id);
    const statusChanges = events.filter((e) => e.actionType === 'STATUS_CHANGED');
    expect(statusChanges).toHaveLength(2);
  });

  it('rejects an out-of-sequence status transition and does not change the persisted state', async () => {
    const order = await createOrder({
      customerId: 'cli-002',
      transportTypeId: 'tt-001',
      items: [{ itemId: 'item-002', quantity: 5 }],
    });

    await expect(updateOrderStatus(order.id, OrderStatus.IN_TRANSIT)).rejects.toThrow(
      BusinessRuleError
    );

    const unchanged = await getOrderById(order.id);
    expect(unchanged?.status).toBe(OrderStatus.CREATED);
  });

  it('filters sales orders by status and by customer correctly', async () => {
    const created = await listOrders({ status: OrderStatus.CREATED });
    expect(created.every((o) => o.status === OrderStatus.CREATED)).toBe(true);

    const fromCustomer1 = await listOrders({ customerId: 'cli-001' });
    expect(fromCustomer1.every((o) => o.customerId === 'cli-001')).toBe(true);
  });
});
