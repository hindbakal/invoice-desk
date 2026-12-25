import type { InvoiceStatus } from '../../core/types';
import { useT } from '../context';

export function StatusBadge({ status, overdue }: { status: InvoiceStatus; overdue?: boolean }) {
  const { t } = useT();
  if (overdue) return <span className="badge overdue">{t('overdue')}</span>;
  return <span className={`badge ${status}`}>{t(status)}</span>;
}
