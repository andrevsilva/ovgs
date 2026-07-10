import customersSeed from '@/mocks/customers.json';
import transportTypesSeed from '@/mocks/transportTypes.json';
import itemsSeed from '@/mocks/items.json';
import ordersSeed from '@/mocks/orders.json';
import auditLogSeed from '@/mocks/auditLog.json';
import {
  AuditActionType,
  AuditEvent,
  Customer,
  Item,
  OrderFilters,
  OrderItem,
  OrderStatus,
  SalesOrder,
  Scheduling,
  TransportType,
} from '@/types/domain';
import { ensureValidTransition, validateOrderCreation } from '@/utils/business-rules';

const LATENCY_MS = 300;

function delay<T>(value: T, ms = LATENCY_MS): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

function generateId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

let customers: Customer[] = JSON.parse(JSON.stringify(customersSeed));
let transportTypes: TransportType[] = JSON.parse(JSON.stringify(transportTypesSeed));
let items: Item[] = JSON.parse(JSON.stringify(itemsSeed));
let orders: SalesOrder[] = JSON.parse(JSON.stringify(ordersSeed));
let auditLog: AuditEvent[] = JSON.parse(JSON.stringify(auditLogSeed));

function logAuditEvent(
  actionType: AuditActionType,
  entity: string,
  entityId: string,
  previousState?: string,
  newState?: string
): AuditEvent {
  const event: AuditEvent = {
    id: generateId('aud'),
    timestamp: new Date().toISOString(),
    actionType,
    entity,
    entityId,
    previousState,
    newState,
  };
  auditLog = [event, ...auditLog];
  return event;
}

export class BusinessRuleError extends Error {}
export class NotFoundError extends Error {}

export async function listCustomers(): Promise<Customer[]> {
  return delay([...customers]);
}

export async function getCustomerById(id: string): Promise<Customer | undefined> {
  return delay(customers.find((c) => c.id === id));
}

export async function createCustomer(
  data: Omit<Customer, 'id' | 'createdAt'>
): Promise<Customer> {
  const created: Customer = { ...data, id: generateId('cli'), createdAt: new Date().toISOString() };
  customers = [...customers, created];
  return delay(created);
}

export async function updateCustomer(
  id: string,
  data: Partial<Omit<Customer, 'id' | 'createdAt'>>
): Promise<Customer> {
  const idx = customers.findIndex((c) => c.id === id);
  if (idx === -1) throw new NotFoundError('Cliente nao encontrado.');
  customers[idx] = { ...customers[idx], ...data };
  return delay(customers[idx]);
}

export async function listTransportTypes(): Promise<TransportType[]> {
  return delay([...transportTypes]);
}

export async function createTransportType(
  data: Omit<TransportType, 'id'>
): Promise<TransportType> {
  const created: TransportType = { ...data, id: generateId('tt') };
  transportTypes = [...transportTypes, created];
  return delay(created);
}

export async function updateTransportType(
  id: string,
  data: Partial<Omit<TransportType, 'id'>>
): Promise<TransportType> {
  const idx = transportTypes.findIndex((t) => t.id === id);
  if (idx === -1) throw new NotFoundError('Tipo de transporte nao encontrado.');
  transportTypes[idx] = { ...transportTypes[idx], ...data };
  return delay(transportTypes[idx]);
}

export async function listItems(): Promise<Item[]> {
  return delay([...items]);
}

export async function createItem(data: Omit<Item, 'id'>): Promise<Item> {
  const created: Item = { ...data, id: generateId('item') };
  items = [...items, created];
  return delay(created);
}

export async function listOrders(filters: OrderFilters = {}): Promise<SalesOrder[]> {
  let result = [...orders];

  if (filters.status) {
    result = result.filter((o) => o.status === filters.status);
  }
  if (filters.customerId) {
    result = result.filter((o) => o.customerId === filters.customerId);
  }
  if (filters.transportTypeId) {
    result = result.filter((o) => o.transportTypeId === filters.transportTypeId);
  }
  if (filters.startDate) {
    result = result.filter((o) => o.createdAt >= filters.startDate!);
  }
  if (filters.endDate) {
    result = result.filter((o) => o.createdAt <= filters.endDate!);
  }

  result.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return delay(result);
}

export async function getOrderById(id: string): Promise<SalesOrder | undefined> {
  return delay(orders.find((o) => o.id === id));
}

export interface CreateOrderInput {
  customerId: string;
  transportTypeId: string;
  items: OrderItem[];
}

export async function createOrder(input: CreateOrderInput): Promise<SalesOrder> {
  const customer = customers.find((c) => c.id === input.customerId);
  const validation = validateOrderCreation(customer, input.transportTypeId, input.items);

  if (!validation.valid) {
    throw new BusinessRuleError(validation.errors.join(' '));
  }

  const now = new Date().toISOString();
  const created: SalesOrder = {
    id: generateId('ov'),
    customerId: input.customerId,
    transportTypeId: input.transportTypeId,
    items: input.items,
    status: OrderStatus.CREATED,
    createdAt: now,
    updatedAt: now,
  };

  orders = [created, ...orders];
  logAuditEvent('ORDER_CREATED', 'SalesOrder', created.id, undefined, OrderStatus.CREATED);

  return delay(created);
}

export async function updateOrderStatus(
  id: string,
  newStatus: OrderStatus
): Promise<SalesOrder> {
  const idx = orders.findIndex((o) => o.id === id);
  if (idx === -1) throw new NotFoundError('Ordem de Venda nao encontrada.');

  const order = orders[idx];

  try {
    ensureValidTransition(order.status, newStatus);
  } catch (e) {
    throw new BusinessRuleError((e as Error).message);
  }

  const previousStatus = order.status;
  const updated: SalesOrder = {
    ...order,
    status: newStatus,
    updatedAt: new Date().toISOString(),
  };
  orders[idx] = updated;

  logAuditEvent('STATUS_CHANGED', 'SalesOrder', id, previousStatus, newStatus);

  return delay(updated);
}

export async function updateOrderTransport(
  id: string,
  newTransportTypeId: string
): Promise<SalesOrder> {
  const idx = orders.findIndex((o) => o.id === id);
  if (idx === -1) throw new NotFoundError('Ordem de Venda nao encontrada.');

  const order = orders[idx];
  const customer = customers.find((c) => c.id === order.customerId);

  if (!customer || !customer.authorizedTransportTypes.includes(newTransportTypeId)) {
    throw new BusinessRuleError(
      'O tipo de transporte selecionado nao esta autorizado para este cliente.'
    );
  }

  const previous = order.transportTypeId;
  const updated: SalesOrder = {
    ...order,
    transportTypeId: newTransportTypeId,
    updatedAt: new Date().toISOString(),
  };
  orders[idx] = updated;

  logAuditEvent('TRANSPORT_CHANGED', 'SalesOrder', id, previous, newTransportTypeId);

  return delay(updated);
}

export interface SetSchedulingInput {
  orderId: string;
  deliveryDate: string;
  windowStart: string;
  windowEnd: string;
}

export async function setScheduling(input: SetSchedulingInput): Promise<SalesOrder> {
  const idx = orders.findIndex((o) => o.id === input.orderId);
  if (idx === -1) throw new NotFoundError('Ordem de Venda nao encontrada.');

  const order = orders[idx];
  const previous = order.scheduling
    ? `${order.scheduling.deliveryDate} ${order.scheduling.windowStart}-${order.scheduling.windowEnd}`
    : 'sem agendamento';

  const scheduling: Scheduling = {
    orderId: input.orderId,
    deliveryDate: input.deliveryDate,
    windowStart: input.windowStart,
    windowEnd: input.windowEnd,
    confirmed: false,
    updatedAt: new Date().toISOString(),
  };

  orders[idx] = { ...order, scheduling };

  const newState = `${input.deliveryDate} ${input.windowStart}-${input.windowEnd}`;
  logAuditEvent('SCHEDULING_CHANGED', 'Scheduling', input.orderId, previous, newState);

  return delay(orders[idx]);
}

export async function confirmScheduling(orderId: string): Promise<SalesOrder> {
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx === -1) throw new NotFoundError('Ordem de Venda nao encontrada.');

  const order = orders[idx];
  if (!order.scheduling) {
    throw new BusinessRuleError('Nao ha agendamento definido para esta Ordem de Venda.');
  }

  orders[idx] = {
    ...order,
    scheduling: { ...order.scheduling, confirmed: true, updatedAt: new Date().toISOString() },
  };

  logAuditEvent('SCHEDULING_CHANGED', 'Scheduling', orderId, 'pendente', 'confirmado');

  return delay(orders[idx]);
}

export async function rescheduleOrder(input: SetSchedulingInput): Promise<SalesOrder> {
  return setScheduling(input);
}

export async function listAuditEvents(entityId?: string): Promise<AuditEvent[]> {
  const result = entityId ? auditLog.filter((a) => a.entityId === entityId) : [...auditLog];
  return delay(result);
}

export function _resetForTests(): void {
  customers = JSON.parse(JSON.stringify(customersSeed));
  transportTypes = JSON.parse(JSON.stringify(transportTypesSeed));
  items = JSON.parse(JSON.stringify(itemsSeed));
  orders = JSON.parse(JSON.stringify(ordersSeed));
  auditLog = JSON.parse(JSON.stringify(auditLogSeed));
}
