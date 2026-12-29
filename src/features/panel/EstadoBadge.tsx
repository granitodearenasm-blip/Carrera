import { Badge } from '../../shared/ui/Badge';
import type { InscripcionPanel } from '../../services/supabase/panel';
import { vencida } from './estadisticas';

/** Estado de pago con texto (nunca solo color). Una pendiente con aviso de pago va primero (hay que revisarla); si no, avisa si venció. */
export function EstadoBadge({ ins }: { ins: InscripcionPanel }) {
  if (ins.estadoPago === 'pagado') return <Badge tone="success">Pagado</Badge>;
  if (ins.estadoPago === 'cancelado') return <Badge>Cancelado</Badge>;
  if (ins.reporte) return <Badge tone="info">Avisó que pagó</Badge>;
  return vencida(ins) ? <Badge tone="danger">Pago vencido</Badge> : <Badge tone="sand">Sin pagar</Badge>;
}
