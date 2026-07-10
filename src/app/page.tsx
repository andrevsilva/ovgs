'use client';

import { useEffect, useState } from 'react';
import { OrderFilters as OrderFiltersType, OrderStatus, SalesOrder } from '@/types/domain';
import { listOrders } from '@/services/api';
import { OrderFilters } from '@/components/OrderFilters';
import { OrdersTable } from '@/components/OrdersTable';
import { Alert } from '@/components/Alert';

function useCountByStatus(orders: SalesOrder[]) {
  return Object.values(OrderStatus).map((status) => ({
    status,
    total: orders.filter((o) => o.status === status).length,
  }));
}

export default function MonitoringPage() {
  const [filters, setFilters] = useState<OrderFiltersType>({});
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [allOrders, setAllOrders] = useState<SalesOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listOrders().then(setAllOrders).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    listOrders(filters)
      .then(setOrders)
      .catch(() => setError('Nao foi possivel carregar as Ordens de Venda.'))
      .finally(() => setLoading(false));
  }, [filters]);

  const countByStatus = useCountByStatus(allOrders);

  return (
    <div>
      <div className="page-header">
        <h1>Monitoramento Operacional</h1>
        <p>Visao consolidada do fluxo de Ordens de Venda, com filtros por status, cliente, transporte e data.</p>
      </div>

      <div className="card" style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        {countByStatus.map((c) => (
          <div key={c.status}>
            <div style={{ fontSize: 22, fontWeight: 700 }}>{c.total}</div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>{c.status}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <OrderFilters filters={filters} onChange={setFilters} />
        {error && <Alert type="error">{error}</Alert>}
        {loading ? <p>Carregando...</p> : <OrdersTable orders={orders} />}
      </div>
    </div>
  );
}
