'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppData } from '@/context/AppDataContext';
import { createOrder, BusinessRuleError } from '@/services/api';
import { OrderItem } from '@/types/domain';
import { Alert } from '@/components/Alert';

interface ItemRow {
  itemId: string;
  quantity: string;
}

export default function NewOrderPage() {
  const router = useRouter();
  const { customers, transportTypes, items, loading } = useAppData();

  const [customerId, setCustomerId] = useState('');
  const [transportTypeId, setTransportTypeId] = useState('');
  const [rows, setRows] = useState<ItemRow[]>([{ itemId: '', quantity: '1' }]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedCustomer = customers.find((c) => c.id === customerId);

  const availableTransportTypes = useMemo(() => {
    if (!selectedCustomer) return transportTypes;
    return transportTypes.filter((t) => selectedCustomer.authorizedTransportTypes.includes(t.id));
  }, [selectedCustomer, transportTypes]);

  function updateRow(idx: number, field: keyof ItemRow, value: string) {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  }

  function addRow() {
    setRows((prev) => [...prev, { itemId: '', quantity: '1' }]);
  }

  function removeRow(idx: number) {
    setRows((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleCustomerChange(id: string) {
    setCustomerId(id);
    setTransportTypeId('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const validItems: OrderItem[] = rows
      .filter((r) => r.itemId)
      .map((r) => ({ itemId: r.itemId, quantity: Number(r.quantity) || 0 }));

    if (!customerId) {
      setError('Selecione um cliente.');
      return;
    }
    if (!transportTypeId) {
      setError('Selecione um tipo de transporte autorizado para o cliente.');
      return;
    }
    if (validItems.length === 0) {
      setError('Adicione ao menos um item com quantidade valida.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await createOrder({ customerId, transportTypeId, items: validItems });
      router.push(`/orders/${order.id}`);
    } catch (e) {
      if (e instanceof BusinessRuleError) {
        setError(e.message);
      } else {
        setError('Ocorreu um erro inesperado ao criar a Ordem de Venda.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p>Carregando dados de referencia...</p>;

  return (
    <div>
      <div className="page-header">
        <h1>Nova Ordem de Venda</h1>
        <p>O tipo de transporte disponivel depende dos transportes autorizados para o cliente selecionado.</p>
      </div>

      <form className="card" onSubmit={handleSubmit}>
        {error && <Alert type="error">{error}</Alert>}

        <div className="form-grid">
          <div className="field">
            <label htmlFor="customer">Cliente</label>
            <select id="customer" value={customerId} onChange={(e) => handleCustomerChange(e.target.value)}>
              <option value="">Selecione...</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="transport-type">Tipo de transporte</label>
            <select
              id="transport-type"
              value={transportTypeId}
              onChange={(e) => setTransportTypeId(e.target.value)}
              disabled={!customerId}
            >
              <option value="">Selecione...</option>
              {availableTransportTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            {selectedCustomer && availableTransportTypes.length === 0 && (
              <span style={{ fontSize: 12, color: '#c0392b' }}>
                Este cliente nao possui tipos de transporte autorizados.
              </span>
            )}
          </div>
        </div>

        <div className="section-title">Itens</div>
        {rows.map((row, idx) => (
          <div className="item-row" key={idx}>
            <div className="field item-row__item">
              <label htmlFor={`item-${idx}`}>Item</label>
              <select id={`item-${idx}`} value={row.itemId} onChange={(e) => updateRow(idx, 'itemId', e.target.value)}>
                <option value="">Selecione...</option>
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.sku} - {i.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field item-row__qty">
              <label htmlFor={`qty-${idx}`}>Quantidade</label>
              <input
                id={`qty-${idx}`}
                type="number"
                min={1}
                value={row.quantity}
                onChange={(e) => updateRow(idx, 'quantity', e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => removeRow(idx)}
              disabled={rows.length === 1}
            >
              Remover
            </button>
          </div>
        ))}
        <button type="button" className="btn btn--secondary" onClick={addRow}>
          + Adicionar item
        </button>

        <div className="form-actions">
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? 'Salvando...' : 'Criar Ordem de Venda'}
          </button>
        </div>
      </form>
    </div>
  );
}
