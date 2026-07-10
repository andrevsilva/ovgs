'use client';

import Link from 'next/link';
import { SalesOrder } from '@/types/domain';
import { useAppData } from '@/context/AppDataContext';
import { StatusBadge } from './StatusBadge';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR');
}

export function OrdersTable({ orders }: { orders: SalesOrder[] }) {
  const { getCustomerById, getTransportTypeById } = useAppData();

  if (orders.length === 0) {
    return <div className="empty-state">Nenhuma Ordem de Venda encontrada para os filtros aplicados.</div>;
  }

  return (
    <table className="table" data-testid="orders-table">
      <thead>
        <tr>
          <th>Ordem</th>
          <th>Cliente</th>
          <th>Transporte</th>
          <th>Itens</th>
          <th>Status</th>
          <th>Criada em</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {orders.map((order) => (
          <tr key={order.id}>
            <td>{order.id}</td>
            <td>{getCustomerById(order.customerId)?.name ?? order.customerId}</td>
            <td>{getTransportTypeById(order.transportTypeId)?.name ?? order.transportTypeId}</td>
            <td>{order.items.length}</td>
            <td>
              <StatusBadge status={order.status} />
            </td>
            <td>{formatDate(order.createdAt)}</td>
            <td>
              <Link href={`/orders/${order.id}`}>Detalhes</Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
