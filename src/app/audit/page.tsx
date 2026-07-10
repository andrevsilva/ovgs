'use client';

import { useEffect, useState } from 'react';
import { AuditEvent } from '@/types/domain';
import { listAuditEvents } from '@/services/api';

export default function AuditPage() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listAuditEvents()
      .then(setEvents)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1>Auditoria</h1>
        <p>Registro das principais alteracoes realizadas no sistema, para fins de rastreabilidade.</p>
      </div>

      <div className="card">
        {loading ? (
          <p>Carregando...</p>
        ) : events.length === 0 ? (
          <div className="empty-state">Nenhum evento registrado.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Data/hora</th>
                <th>Acao</th>
                <th>Entidade</th>
                <th>Estado anterior</th>
                <th>Estado posterior</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td>{new Date(e.timestamp).toLocaleString('pt-BR')}</td>
                  <td>{e.actionType}</td>
                  <td>
                    {e.entity} ({e.entityId})
                  </td>
                  <td>{e.previousState ?? '-'}</td>
                  <td>{e.newState ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
