import { CONFIG } from '../../config';
import { miles } from '../../shared/format';
import { Chip } from '../../shared/ui/Chip';
import { Select, TextField } from '../../shared/ui/fields';
import type { Miembro } from '../../services/supabase/equipo';
import type { InscripcionPanel } from '../../services/supabase/panel';
import { filtrar, SIN_CODIGO, type Filtros } from './estadisticas';

const ESTADOS: [Filtros['estado'], string][] = [
  ['todas', 'Todas'],
  ['revisar', 'Avisaron que pagaron'],
  ['pendiente', 'Sin pagar'],
  ['vencida', 'Vencidas'],
  ['pagado', 'Pagadas'],
  ['cancelado', 'Canceladas'],
];

/** Búsqueda, distancia, quién vendió y estado (con cuántas hay de cada uno según los demás filtros). */
export function FiltrosPanel({ lista, equipo, f, cambiar }: { lista: InscripcionPanel[]; equipo: Miembro[]; f: Filtros; cambiar: (f: Filtros) => void }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-[2fr_1fr_1fr]">
        <TextField label="Buscar" kind="search" placeholder="Nombre, folio, número, correo…" value={f.texto} onChangeText={(texto) => cambiar({ ...f, texto })} />
        <Select
          label="Distancia"
          placeholder="Todas"
          value={f.distancia}
          onChange={(distancia) => cambiar({ ...f, distancia })}
          options={CONFIG.categorias.map((c) => ({ value: c.id, label: c.id }))}
        />
        <Select
          label="Quién vendió"
          placeholder="Todos"
          value={f.vendedor}
          onChange={(vendedor) => cambiar({ ...f, vendedor })}
          options={[{ value: SIN_CODIGO, label: 'Sin código' }, ...equipo.map((m) => ({ value: m.id, label: m.nombre }))]}
        />
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Estado de pago">
        {ESTADOS.map(([estado, texto]) => (
          <Chip key={estado} pressed={f.estado === estado} onPress={() => cambiar({ ...f, estado })}>
            {texto} ({miles(filtrar(lista, { ...f, estado }).length)})
          </Chip>
        ))}
      </div>
    </div>
  );
}
