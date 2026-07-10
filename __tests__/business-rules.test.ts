import {
  getNextStatus,
  isValidTransition,
  ensureValidTransition,
  InvalidStatusTransitionError,
  isTransportAuthorizedForCustomer,
  validateOrderCreation,
} from '@/utils/business-rules';
import { OrderStatus } from '@/types/domain';

describe('sales order status flow', () => {
  it('returns the correct next status for each step of the flow', () => {
    expect(getNextStatus(OrderStatus.CREATED)).toBe(OrderStatus.PLANNED);
    expect(getNextStatus(OrderStatus.PLANNED)).toBe(OrderStatus.SCHEDULED);
    expect(getNextStatus(OrderStatus.SCHEDULED)).toBe(OrderStatus.IN_TRANSIT);
    expect(getNextStatus(OrderStatus.IN_TRANSIT)).toBe(OrderStatus.DELIVERED);
  });

  it('returns null when the status is already the last step of the flow (DELIVERED)', () => {
    expect(getNextStatus(OrderStatus.DELIVERED)).toBeNull();
  });

  it('accepts valid sequential transitions', () => {
    expect(isValidTransition(OrderStatus.CREATED, OrderStatus.PLANNED)).toBe(true);
    expect(isValidTransition(OrderStatus.SCHEDULED, OrderStatus.IN_TRANSIT)).toBe(true);
  });

  it('rejects transitions that skip steps in the flow', () => {
    expect(isValidTransition(OrderStatus.CREATED, OrderStatus.SCHEDULED)).toBe(false);
    expect(isValidTransition(OrderStatus.CREATED, OrderStatus.DELIVERED)).toBe(false);
  });

  it('rejects transitions that move backwards in the flow', () => {
    expect(isValidTransition(OrderStatus.SCHEDULED, OrderStatus.PLANNED)).toBe(false);
    expect(isValidTransition(OrderStatus.DELIVERED, OrderStatus.CREATED)).toBe(false);
  });

  it('ensureValidTransition throws InvalidStatusTransitionError for an invalid transition', () => {
    expect(() => ensureValidTransition(OrderStatus.CREATED, OrderStatus.IN_TRANSIT)).toThrow(
      InvalidStatusTransitionError
    );
  });

  it('ensureValidTransition does not throw for a valid transition', () => {
    expect(() => ensureValidTransition(OrderStatus.CREATED, OrderStatus.PLANNED)).not.toThrow();
  });
});

describe('transport type authorization by customer', () => {
  const customer = { authorizedTransportTypes: ['tt-001', 'tt-002'] };

  it('returns true when the transport type is authorized for the customer', () => {
    expect(isTransportAuthorizedForCustomer(customer, 'tt-001')).toBe(true);
  });

  it('returns false when the transport type is not authorized for the customer', () => {
    expect(isTransportAuthorizedForCustomer(customer, 'tt-999')).toBe(false);
  });
});

describe('sales order creation validation', () => {
  const customer = {
    id: 'cli-001',
    name: 'Test Customer',
    document: '000',
    email: 'a@a.com',
    authorizedTransportTypes: ['tt-001'],
    createdAt: new Date().toISOString(),
  };

  it('is valid when the customer exists, the transport type is authorized and there are items', () => {
    const result = validateOrderCreation(customer, 'tt-001', [{ itemId: 'item-001', quantity: 2 }]);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('is invalid when the transport type is not authorized for the customer', () => {
    const result = validateOrderCreation(customer, 'tt-999', [{ itemId: 'item-001', quantity: 2 }]);
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toMatch(/nao esta autorizado/);
  });

  it('is invalid when there are no items', () => {
    const result = validateOrderCreation(customer, 'tt-001', []);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('ao menos um item'))).toBe(true);
  });

  it('is invalid when the customer does not exist', () => {
    const result = validateOrderCreation(undefined, 'tt-001', [{ itemId: 'item-001', quantity: 1 }]);
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toMatch(/nao foi encontrado/);
  });
});
