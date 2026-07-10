export enum OrderStatus {
  CREATED = 'CREATED',
  PLANNED = 'PLANNED',
  SCHEDULED = 'SCHEDULED',
  IN_TRANSIT = 'IN_TRANSIT',
  DELIVERED = 'DELIVERED',
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  [OrderStatus.CREATED]: 'Criada',
  [OrderStatus.PLANNED]: 'Planejada',
  [OrderStatus.SCHEDULED]: 'Agendada',
  [OrderStatus.IN_TRANSIT]: 'Em transporte',
  [OrderStatus.DELIVERED]: 'Entregue',
};

export interface TransportType {
  id: string;
  name: string;
  description?: string;
  active: boolean;
}

export interface Customer {
  id: string;
  name: string;
  document: string;
  email: string;
  authorizedTransportTypes: string[];
  createdAt: string;
}

export interface Item {
  id: string;
  sku: string;
  name: string;
  unit: string;
  unitPrice: number;
}

export interface OrderItem {
  itemId: string;
  quantity: number;
}

export interface Scheduling {
  orderId: string;
  deliveryDate: string;
  windowStart: string;
  windowEnd: string;
  confirmed: boolean;
  updatedAt: string;
}

export interface SalesOrder {
  id: string;
  customerId: string;
  transportTypeId: string;
  items: OrderItem[];
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  scheduling?: Scheduling;
}

export type AuditActionType =
  | 'ORDER_CREATED'
  | 'STATUS_CHANGED'
  | 'SCHEDULING_CHANGED'
  | 'TRANSPORT_CHANGED';

export interface AuditEvent {
  id: string;
  timestamp: string;
  actionType: AuditActionType;
  entity: string;
  entityId: string;
  previousState?: string;
  newState?: string;
}

export interface OrderFilters {
  status?: OrderStatus;
  customerId?: string;
  transportTypeId?: string;
  startDate?: string;
  endDate?: string;
}
