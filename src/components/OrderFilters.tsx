'use client';

import { OrderFilters as OrderFiltersType, ORDER_STATUS_LABEL, OrderStatus } from '@/types/domain';
import { useAppData } from '@/context/AppDataContext';

interface Props {
  filters: OrderFiltersType;
  onChange: (filters: OrderFiltersType) => void;
}

export function OrderFilters({ filters, onChange }: Props) {
  const { customers, transportTypes } = useAppData();

  return (
    <div className="filters" data-testid="order-filters">
      <div className="field">
        <label htmlFor="filter-status">Status</label>
        <select
          id="filter-status"
          value={filters.status ?? ''}
          onChange={(e) =>
            onChange({ ...filters, status: (e.target.value || undefined) as OrderStatus | undefined })
          }
        >
          <option value="">Todos</option>
          {Object.values(OrderStatus).map((s) => (
            <option key={s} value={s}>
              {ORDER_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="filter-customer">Cliente</label>
        <select
          id="filter-customer"
          value={filters.customerId ?? ''}
          onChange={(e) => onChange({ ...filters, customerId: e.target.value || undefined })}
        >
          <option value="">Todos</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="filter-transport">Tipo de transporte</label>
        <select
          id="filter-transport"
          value={filters.transportTypeId ?? ''}
          onChange={(e) => onChange({ ...filters, transportTypeId: e.target.value || undefined })}
        >
          <option value="">Todos</option>
          {transportTypes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="filter-start-date">De</label>
        <input
          id="filter-start-date"
          type="date"
          value={filters.startDate ?? ''}
          onChange={(e) => onChange({ ...filters, startDate: e.target.value || undefined })}
        />
      </div>

      <div className="field">
        <label htmlFor="filter-end-date">Ate</label>
        <input
          id="filter-end-date"
          type="date"
          value={filters.endDate ?? ''}
          onChange={(e) => onChange({ ...filters, endDate: e.target.value || undefined })}
        />
      </div>
    </div>
  );
}
