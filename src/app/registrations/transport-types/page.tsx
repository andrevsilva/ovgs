'use client';

import { useState } from 'react';
import { TransportType } from '@/types/domain';
import { useAppData } from '@/context/AppDataContext';
import { createTransportType, updateTransportType } from '@/services/api';
import { Alert } from '@/components/Alert';

interface FormState {
  id: string | null;
  name: string;
  description: string;
  active: boolean;
}

const EMPTY_FORM: FormState = { id: null, name: '', description: '', active: true };

export default function TransportTypesPage() {
  const { transportTypes, loading, reload } = useAppData();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function edit(t: TransportType) {
    setForm({ id: t.id, name: t.name, description: t.description ?? '', active: t.active });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.name) {
      setError('Informe o nome do tipo de transporte.');
      return;
    }

    setSaving(true);
    try {
      if (form.id) {
        await updateTransportType(form.id, { name: form.name, description: form.description, active: form.active });
      } else {
        await createTransportType({ name: form.name, description: form.description, active: form.active });
      }
      setForm(EMPTY_FORM);
      await reload();
    } catch {
      setError('Erro ao salvar tipo de transporte.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Tipos de Transporte</h1>
        <p>Cadastro de modalidades de transporte. Novos tipos nao exigem alteracao das regras existentes.</p>
      </div>

      <form className="card" onSubmit={handleSubmit}>
        <div className="section-title">{form.id ? `Editando ${form.id}` : 'Novo tipo de transporte'}</div>
        {error && <Alert type="error">{error}</Alert>}
        <div className="form-grid">
          <div className="field">
            <label htmlFor="name">Nome</label>
            <input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="description">Descricao</label>
            <input
              id="description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="active">Ativo</label>
            <select
              id="active"
              value={form.active ? '1' : '0'}
              onChange={(e) => setForm({ ...form, active: e.target.value === '1' })}
            >
              <option value="1">Sim</option>
              <option value="0">Nao</option>
            </select>
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={saving}>
            {saving ? 'Salvando...' : form.id ? 'Salvar alteracoes' : 'Cadastrar'}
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
                <th>Descricao</th>
                <th>Ativo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {transportTypes.map((t) => (
                <tr key={t.id}>
                  <td>{t.name}</td>
                  <td>{t.description}</td>
                  <td>{t.active ? 'Sim' : 'Nao'}</td>
                  <td>
                    <button className="btn btn--secondary" onClick={() => edit(t)}>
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
