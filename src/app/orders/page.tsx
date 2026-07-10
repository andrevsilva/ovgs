'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { OrderFilters as OrderFiltersType, SalesOrder } from '@/types/domain';
import { listOrders } from '@/services/api';
import { OrderFilters } from '@/components/OrderFilters';
import { OrdersTable } from '@/components/OrdersTable';
import { Alert } from '@/components/Alert';

export default function OrdersPage() {
  const [filters, setFilters] = useState<OrderFiltersType>({});
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    listOrders(filters)
      .then(setOrders)
      .catch(() => setError('Nao foi possivel carregar as Ordens de Venda.'))
      .finally(() => setLoading(false));
  }, [filters]);

  return (
    <div>
      <div className="page-header page-header--actions">
        <div>
          <h1>Ordens de Venda</h1>
          <p>Criacao e acompanhamento das Ordens de Venda.</p>
        </div>
        <Link href="/orders/new" className="btn">
          + Nova Ordem de Venda
        </Link>
      </div>

      <div className="card">
        <OrderFilters filters={filters} onChange={setFilters} />
        {error && <Alert type="error">{error}</Alert>}
        {loading ? <p>Carregando...</p> : <OrdersTable orders={orders} />}
      </div>
    </div>
  );
}
