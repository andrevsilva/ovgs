'use client';

import { useState } from 'react';
import { useAppData } from '@/context/AppDataContext';
import { createItem } from '@/services/api';
import { Alert } from '@/components/Alert';

const EMPTY_FORM = { sku: '', name: '', unit: '', unitPrice: '' };

export default function ItemsPage() {
  const { items, loading, reload } = useAppData();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.sku || !form.name || !form.unit) {
      setError('Preencha SKU, nome e unidade.');
      return;
    }
    if (items.some((i) => i.sku === form.sku)) {
      setError('Ja existe um item cadastrado com este SKU.');
      return;
    }

    setSaving(true);
    try {
      await createItem({
        sku: form.sku,
        name: form.name,
        unit: form.unit,
        unitPrice: Number(form.unitPrice) || 0,
      });
      setForm(EMPTY_FORM);
      await reload();
    } catch {
      setError('Erro ao cadastrar item.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Itens</h1>
        <p>Itens previamente cadastrados, disponiveis para vinculacao as Ordens de Venda.</p>
      </div>

      <form className="card" onSubmit={handleSubmit}>
        <div className="section-title">Novo item</div>
        {error && <Alert type="error">{error}</Alert>}
        <div className="form-grid">
          <div className="field">
            <label htmlFor="sku">SKU</label>
            <input id="sku" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="name">Nome</label>
            <input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="unit">Unidade</label>
            <input id="unit" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="unit-price">Preco unitario</label>
            <input
              id="unit-price"
              type="number"
              step="0.01"
              value={form.unitPrice}
              onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
            />
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={saving}>
            {saving ? 'Salvando...' : 'Cadastrar item'}
          </button>
        </div>
      </form>

      <div className="card">
        {loading ? (
          <p>Carregando...</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Nome</th>
                <th>Unidade</th>
                <th>Preco unitario</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td>{i.sku}</td>
                  <td>{i.name}</td>
                  <td>{i.unit}</td>
                  <td>{i.unitPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
