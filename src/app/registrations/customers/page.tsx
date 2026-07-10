'use client';

import { useState } from 'react';
import { Customer } from '@/types/domain';
import { useAppData } from '@/context/AppDataContext';
import { createCustomer, updateCustomer } from '@/services/api';
import { Alert } from '@/components/Alert';

interface FormState {
  id: string | null;
  name: string;
  document: string;
  email: string;
  authorizedTransportTypes: string[];
}

const EMPTY_FORM: FormState = { id: null, name: '', document: '', email: '', authorizedTransportTypes: [] };

export default function CustomersPage() {
  const { customers, transportTypes, loading, reload } = useAppData();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function edit(customer: Customer) {
    setForm({
      id: customer.id,
      name: customer.name,
      document: customer.document,
      email: customer.email,
      authorizedTransportTypes: customer.authorizedTransportTypes,
    });
  }

  function toggleTransportType(id: string) {
    setForm((prev) => ({
      ...prev,
      authorizedTransportTypes: prev.authorizedTransportTypes.includes(id)
        ? prev.authorizedTransportTypes.filter((t) => t !== id)
        : [...prev.authorizedTransportTypes, id],
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.name || !form.document || !form.email) {
      setError('Preencha nome, documento e e-mail.');
      return;
    }

    setSaving(true);
    try {
      if (form.id) {
        await updateCustomer(form.id, {
          name: form.name,
          document: form.document,
          email: form.email,
          authorizedTransportTypes: form.authorizedTransportTypes,
        });
      } else {
        await createCustomer({
          name: form.name,
          document: form.document,
          email: form.email,
          authorizedTransportTypes: form.authorizedTransportTypes,
        });
      }
      setForm(EMPTY_FORM);
      await reload();
    } catch {
      setError('Erro ao salvar cliente.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Clientes</h1>
        <p>Cadastro de clientes e dos tipos de transporte autorizados para cada um.</p>
      </div>

      <form className="card" onSubmit={handleSubmit}>
        <div className="section-title">{form.id ? `Editando ${form.id}` : 'Novo cliente'}</div>
        {error && <Alert type="error">{error}</Alert>}
        <div className="form-grid">
          <div className="field">
            <label htmlFor="name">Nome</label>
            <input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="document">Documento (CNPJ/CPF)</label>
            <input
              id="document"
              value={form.document}
              onChange={(e) => setForm({ ...form, document: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input id="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
        </div>

        <div className="section-title">Transportes autorizados</div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {transportTypes.map((t) => (
            <label key={t.id} style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}>
              <input
                type="checkbox"
                checked={form.authorizedTransportTypes.includes(t.id)}
                onChange={() => toggleTransportType(t.id)}
              />
              {t.name}
            </label>
          ))}
        </div>

        <div className="form-actions">
          <button type="submit" className="btn" disabled={saving}>
            {saving ? 'Salvando...' : form.id ? 'Salvar alteracoes' : 'Cadastrar cliente'}
          </button>
          {form.id && (
            <button type="button" className="btn btn--secondary" onClick={() => setForm(EMPTY_FORM)}>
              Cancelar edicao
            </button>
          )}
        </div>
      </form>

      <div className="card">
        {loading ? (
          <p>Carregando...</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Documento</th>
                <th>E-mail</th>
                <th>Transportes autorizados</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.document}</td>
                  <td>{c.email}</td>
                  <td>
                    {c.authorizedTransportTypes
                      .map((id) => transportTypes.find((t) => t.id === id)?.name ?? id)
                      .join(', ') || '-'}
                  </td>
                  <td>
                    <button className="btn btn--secondary" onClick={() => edit(c)}>
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
