'use client';

import { useCallback, useEffect, useState } from 'react';
import { OrderStatus, SalesOrder } from '@/types/domain';
import { confirmScheduling, setScheduling, listOrders, BusinessRuleError } from '@/services/api';
import { useAppData } from '@/context/AppDataContext';
import { StatusBadge } from '@/components/StatusBadge';
import { Alert } from '@/components/Alert';

export default function SchedulingPage() {
  const { getCustomerById } = useAppData();
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deliveryDate, setDeliveryDate] = useState('');
  const [windowStart, setWindowStart] = useState('08:00');
  const [windowEnd, setWindowEnd] = useState('12:00');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const all = await listOrders();
    const eligible = all.filter(
      (o) => o.status === OrderStatus.PLANNED || o.status === OrderStatus.SCHEDULED
    );
    setOrders(eligible);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openForm(order: SalesOrder) {
    setSelectedId(order.id);
    setError(null);
    setSuccess(null);
    setDeliveryDate(order.scheduling?.deliveryDate ?? '');
    setWindowStart(order.scheduling?.windowStart ?? '08:00');
    setWindowEnd(order.scheduling?.windowEnd ?? '12:00');
  }

  async function handleSaveScheduling(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;

    if (!deliveryDate) {
      setError('Informe a data de entrega.');
      return;
    }
    if (windowEnd <= windowStart) {
      setError('A janela final deve ser posterior a janela inicial.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await setScheduling({ orderId: selectedId, deliveryDate, windowStart, windowEnd });
      setSuccess('Agendamento salvo com sucesso.');
      await load();
    } catch (e) {
      setError(e instanceof BusinessRuleError ? e.message : 'Erro ao salvar agendamento.');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirm(orderId: string) {
    setError(null);
    setSuccess(null);
    try {
      await confirmScheduling(orderId);
      setSuccess('Agendamento confirmado.');
      await load();
    } catch (e) {
      setError(e instanceof BusinessRuleError ? e.message : 'Erro ao confirmar agendamento.');
    }
  }

  const selectedOrder = orders.find((o) => o.id === selectedId);

  return (
    <div>
      <div className="page-header">
        <h1>Central de Agendamento</h1>
        <p>Definicao de data e janela de entrega, confirmacao e reagendamento das Ordens de Venda.</p>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      <div className="card">
        {loading ? (
          <p>Carregando...</p>
        ) : orders.length === 0 ? (
          <div className="empty-state">Nenhuma Ordem de Venda aguardando agendamento no momento.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Ordem</th>
                <th>Cliente</th>
                <th>Status</th>
                <th>Agendamento atual</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  <td>{getCustomerById(order.customerId)?.name ?? order.customerId}</td>
                  <td>
                    <StatusBadge status={order.status} />
                  </td>
                  <td>
                    {order.scheduling
                      ? `${new Date(order.scheduling.deliveryDate).toLocaleDateString('pt-BR')} (${order.scheduling.windowStart}-${order.scheduling.windowEnd}) ${
                          order.scheduling.confirmed ? '- confirmado' : '- pendente'
                        }`
                      : 'Sem agendamento'}
                  </td>
                  <td style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn--secondary" onClick={() => openForm(order)}>
                      {order.scheduling ? 'Reagendar' : 'Agendar'}
                    </button>
                    {order.scheduling && !order.scheduling.confirmed && (
                      <button className="btn" onClick={() => handleConfirm(order.id)}>
                        Confirmar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedOrder && (
        <form className="card" onSubmit={handleSaveScheduling}>
          <div className="section-title">
            {selectedOrder.scheduling ? 'Reagendar' : 'Definir agendamento'} - {selectedOrder.id}
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="delivery-date">Data de entrega</label>
              <input
                id="delivery-date"
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="window-start">Janela - inicio</label>
              <input
                id="window-start"
                type="time"
                value={windowStart}
                onChange={(e) => setWindowStart(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="window-end">Janela - fim</label>
              <input id="window-end" type="time" value={windowEnd} onChange={(e) => setWindowEnd(e.target.value)} />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar agendamento'}
            </button>
            <button type="button" className="btn btn--secondary" onClick={() => setSelectedId(null)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
