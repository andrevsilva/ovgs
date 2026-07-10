'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Customer, Item, TransportType } from '@/types/domain';
import { listCustomers, listItems, listTransportTypes } from '@/services/api';

interface AppDataContextValue {
  customers: Customer[];
  transportTypes: TransportType[];
  items: Item[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  getCustomerById: (id: string) => Customer | undefined;
  getTransportTypeById: (id: string) => TransportType | undefined;
  getItemById: (id: string) => Item | undefined;
}

const AppDataContext = createContext<AppDataContextValue | undefined>(undefined);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [transportTypes, setTransportTypes] = useState<TransportType[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, t, i] = await Promise.all([listCustomers(), listTransportTypes(), listItems()]);
      setCustomers(c);
      setTransportTypes(t);
      setItems(i);
    } catch {
      setError('Nao foi possivel carregar os dados de referencia.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const value = useMemo<AppDataContextValue>(
    () => ({
      customers,
      transportTypes,
      items,
      loading,
      error,
      reload: load,
      getCustomerById: (id) => customers.find((c) => c.id === id),
      getTransportTypeById: (id) => transportTypes.find((t) => t.id === id),
      getItemById: (id) => items.find((i) => i.id === id),
    }),
    [customers, transportTypes, items, loading, error, load]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData deve ser usado dentro de um AppDataProvider.');
  return ctx;
}
