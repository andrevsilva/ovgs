import { Customer, OrderItem, OrderStatus } from '@/types/domain';

export const STATUS_FLOW: OrderStatus[] = [
  OrderStatus.CREATED,
  OrderStatus.PLANNED,
  OrderStatus.SCHEDULED,
  OrderStatus.IN_TRANSIT,
  OrderStatus.DELIVERED,
];

export function getNextStatus(current: OrderStatus): OrderStatus | null {
  const idx = STATUS_FLOW.indexOf(current);
  if (idx === -1 || idx === STATUS_FLOW.length - 1) return null;
  return STATUS_FLOW[idx + 1];
}

export function isValidTransition(current: OrderStatus, next: OrderStatus): boolean {
  if (!STATUS_FLOW.includes(current) || !STATUS_FLOW.includes(next)) return false;
  return getNextStatus(current) === next;
}

export class InvalidStatusTransitionError extends Error {
  constructor(current: OrderStatus, next: OrderStatus) {
    super(
      `Invalid status transition: cannot go from "${current}" to "${next}". ` +
        `Expected flow: ${STATUS_FLOW.join(' -> ')}.`
    );
    this.name = 'InvalidStatusTransitionError';
  }
}

export function ensureValidTransition(current: OrderStatus, next: OrderStatus): void {
  if (!isValidTransition(current, next)) {
    throw new InvalidStatusTransitionError(current, next);
  }
}

export function isTransportAuthorizedForCustomer(
  customer: Pick<Customer, 'authorizedTransportTypes'>,
  transportTypeId: string
): boolean {
  return customer.authorizedTransportTypes.includes(transportTypeId);
}

export interface OrderValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateOrderCreation(
  customer: Customer | undefined,
  transportTypeId: string,
  items: OrderItem[]
): OrderValidationResult {
  const errors: string[] = [];

  if (!customer) {
    errors.push('Cliente informado nao foi encontrado.');
  } else if (!isTransportAuthorizedForCustomer(customer, transportTypeId)) {
    errors.push('O tipo de transporte selecionado nao esta autorizado para este cliente.');
  }

  if (!items || items.length === 0) {
    errors.push('A Ordem de Venda deve conter ao menos um item.');
  } else if (items.some((i) => i.quantity <= 0)) {
    errors.push('Todos os itens devem ter quantidade maior que zero.');
  }

  return { valid: errors.length === 0, errors };
}
