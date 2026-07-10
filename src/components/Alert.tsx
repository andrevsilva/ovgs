export function Alert({ type, children }: { type: 'error' | 'success'; children: React.ReactNode }) {
  return <div className={`alert alert--${type}`}>{children}</div>;
}
