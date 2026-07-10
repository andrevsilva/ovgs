'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/', label: 'Monitoramento' },
  { href: '/orders', label: 'Ordens de Venda' },
  { href: '/scheduling', label: 'Central de Agendamento' },
  { href: '/registrations/customers', label: 'Clientes' },
  { href: '/registrations/transport-types', label: 'Tipos de Transporte' },
  { href: '/registrations/items', label: 'Itens' },
  { href: '/audit', label: 'Auditoria' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <div className="sidebar__title">OVGS</div>
      <div className="sidebar__subtitle">Gestao de Ordens de Venda</div>
      <nav className="sidebar__nav">
        {LINKS.map((link) => {
          const isActive = link.href === '/' ? pathname === '/' : pathname?.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`sidebar__link${isActive ? ' sidebar__link--active' : ''}`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
