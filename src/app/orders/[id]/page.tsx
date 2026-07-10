"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { AuditEvent, ORDER_STATUS_LABEL, SalesOrder } from "@/types/domain";
import {
  updateOrderStatus,
  getOrderById,
  listAuditEvents,
  BusinessRuleError,
} from "@/services/api";
import { getNextStatus } from "@/utils/business-rules";
import { useAppData } from "@/context/AppDataContext";
import { StatusBadge } from "@/components/StatusBadge";
import { Alert } from "@/components/Alert";

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { getCustomerById, getTransportTypeById, getItemById } = useAppData();

  const [order, setOrder] = useState<SalesOrder | null | undefined>(undefined);
  const [history, setHistory] = useState<AuditEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  const load = useCallback(async () => {
    const [o, events] = await Promise.all([
      getOrderById(params.id),
      listAuditEvents(params.id),
    ]);
    setOrder(o ?? null);
    setHistory(events);
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAdvanceStatus() {
    if (!order) return;
    const target = getNextStatus(order.status);
    if (!target) return;

    setUpdating(true);
    setError(null);
    try {
      const updated = await updateOrderStatus(order.id, target);
      setOrder(updated);
      const events = await listAuditEvents(order.id);
      setHistory(events);
    } catch (e) {
      setError(
        e instanceof BusinessRuleError
          ? e.message
          : "Erro ao atualizar status.",
      );
    } finally {
      setUpdating(false);
    }
  }

  if (order === undefined) return <p>Carregando...</p>;
  if (order === null)
    return <div className="empty-state">Ordem de Venda nao encontrada.</div>;

  const customer = getCustomerById(order.customerId);
  const transportType = getTransportTypeById(order.transportTypeId);
  const target = getNextStatus(order.status);
  const targetLabel = target ? ORDER_STATUS_LABEL[target] : null;

  return (
    <div>
      <div className="page-header">
        <h1>Ordem de Venda {order.id}</h1>
        <p>Detalhes, itens, agendamento e historico de auditoria.</p>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <div className="card">
        <div className="form-grid">
          <div>
            <strong>Cliente:</strong> {customer?.name ?? order.customerId}
          </div>
          <div>
            <strong>Transporte:</strong>{" "}
            {transportType?.name ?? order.transportTypeId}
          </div>
          <div>
            <strong>Status atual:</strong> <StatusBadge status={order.status} />
          </div>
          <div>
            <strong>Criada em:</strong>{" "}
            {new Date(order.createdAt).toLocaleString("pt-BR")}
          </div>
        </div>

        <div className="form-actions">
          {target ? (
            <button
              className="btn"
              onClick={handleAdvanceStatus}
              disabled={updating}
            >
              {updating ? "Atualizando..." : `Avançar para "${targetLabel}"`}
            </button>
          ) : (
            <span style={{ fontSize: 13, color: "#6b7280" }}>
              Ordem finalizada - nenhuma transicao disponivel.
            </span>
          )}
        </div>
      </div>

      <div className="card">
        <div className="section-title">Itens</div>
        <table className="table">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Item</th>
              <th>Quantidade</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((i, idx) => {
              const item = getItemById(i.itemId);
              return (
                <tr key={idx}>
                  <td>{item?.sku ?? i.itemId}</td>
                  <td>{item?.name ?? "-"}</td>
                  <td>{i.quantity}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="card">
        <div className="section-title">Agendamento</div>
        {order.scheduling ? (
          <p>
            Entrega em{" "}
            <strong>
              {new Date(order.scheduling.deliveryDate).toLocaleDateString(
                "pt-BR",
              )}
            </strong>
            , janela {order.scheduling.windowStart} -{" "}
            {order.scheduling.windowEnd}.{" "}
            {order.scheduling.confirmed
              ? "Confirmado."
              : "Aguardando confirmacao."}
          </p>
        ) : (
          <p>
            Nenhum agendamento definido ainda. Utilize a Central de Agendamento.
          </p>
        )}
      </div>

      <div className="card">
        <div className="section-title">Historico de auditoria</div>
        {history.length === 0 ? (
          <p>Sem eventos registrados.</p>
        ) : (
          <ul className="timeline">
            {history.map((h) => (
              <li key={h.id}>
                <strong>{new Date(h.timestamp).toLocaleString("pt-BR")}</strong>{" "}
                - {h.actionType}
                {h.previousState && h.newState && (
                  <span>
                    {" "}
                    ({h.previousState} &rarr; {h.newState})
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
