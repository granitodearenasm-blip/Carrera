import { useMemo, useState, type FormEvent } from 'react';
import { Bookmark, LockOpen, UserPlus } from 'lucide-react';
import { CONFIG } from '../../config';
import { plural } from '../../shared/format';
import { Alerta } from '../../shared/ui/Alerta';
import { Button } from '../../shared/ui/Button';
import { Dialog } from '../../shared/ui/Dialog';
import { EmptyState } from '../../shared/ui/EmptyState';
import { TextField } from '../../shared/ui/fields';
import { useToast } from '../../shared/ui/Toast';
import type { InscripcionPanel } from '../../services/supabase/panel';
import { liberarReservas, reservarNumeros, type Reserva } from '../../services/supabase/reservas';
import { AsignarDatos } from './AsignarDatos';
import { Bloque, Encabezado } from './Cifras';
import { agruparReservas, comoRangos, leerNumeros, ocupantesDe, type GrupoReservas, type Ocupante } from './reservas';
import { TableroPanel } from './TableroPanel';

const { minimo, maximo } = CONFIG.numeros;
const MAXIMO_POR_VEZ = 200;
const NINGUNO: number[] = [];

function Apartar({ ocupantes, recargar }: { ocupantes: Map<number, Ocupante>; recargar: () => void }) {
  const [para, setPara] = useState('');
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const toast = useToast();
  const nums = useMemo(() => leerNumeros(texto, minimo, maximo), [texto]);
  const elegidos = nums ?? NINGUNO;
  // El campo y el tablero son lo mismo: elegir en uno se ve en el otro
  const alternar = (n: number) => setTexto(comoRangos(elegidos.includes(n) ? elegidos.filter((x) => x !== n) : [...elegidos, n]));

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (para.trim().length < 2) return setError('Escribe para quién son: el patrocinador o la alianza.');
    if (!nums) return setError(`Escribe números del ${minimo} al ${maximo}, separados por comas o como rango. Por ejemplo: 1-10, 25.`);
    if (nums.length > MAXIMO_POR_VEZ) return setError(`Aparta máximo ${MAXIMO_POR_VEZ} números a la vez.`);
    setGuardando(true);
    setError('');
    reservarNumeros(nums, para)
      .then(() => {
        toast.show({ message: `${plural(nums.length, 'número apartado', 'números apartados')} para ${para.trim()}`, tone: 'success' });
        setTexto('');
        recargar();
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setGuardando(false));
  }

  return (
    <Bloque titulo="Apartar números">
      <form onSubmit={enviar} noValidate className="mt-3 grid gap-4 sm:grid-cols-2">
        <TextField label="Para quién" hint="El patrocinador o la alianza" value={para} onChangeText={setPara} maxLength={80} autoComplete="off" />
        <TextField
          label="Números"
          hint={nums ? plural(nums.length, 'número', 'números') : 'Elígelos en el tablero o escríbelos: 1-10, 25, 100'}
          value={texto}
          onChangeText={setTexto}
          maxLength={300}
          autoComplete="off"
        />
        <div className="min-w-0 sm:col-span-2">
          <TableroPanel ocupantes={ocupantes} elegidos={elegidos} alternar={alternar} />
        </div>
        <Alerta className="sm:col-span-2">{error}</Alerta>
        <div className="sm:col-span-2">
          <Button label={nums ? `Apartar ${plural(nums.length, 'número', 'números')}` : 'Apartar'} icon={Bookmark} type="submit" loading={guardando} />
        </div>
      </form>
    </Bloque>
  );
}

/** Números guardados para patrocinadores y alianzas; sus corredores se ponen cuando se sepan. */
export function Reservados({ reservas, lista, recargar }: { reservas: Reserva[]; lista: InscripcionPanel[]; recargar: () => void }) {
  const grupos = useMemo(() => agruparReservas(reservas, lista), [reservas, lista]);
  const ocupantes = useMemo(() => ocupantesDe(reservas, lista), [reservas, lista]);
  const [asignando, setAsignando] = useState<{ numero: number; para: string } | null>(null);
  const [soltando, setSoltando] = useState<{ nums: number[]; para: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const toast = useToast();

  const soltar = () => {
    if (!soltando) return;
    setOcupado(true);
    liberarReservas(soltando.nums)
      .then(() => {
        toast.show({ message: `${plural(soltando.nums.length, 'número quedó libre', 'números quedaron libres')}`, tone: 'success' });
        recargar();
      })
      .catch((e: Error) => toast.show({ message: e.message, tone: 'danger' }))
      .finally(() => {
        setOcupado(false);
        setSoltando(null);
      });
  };

  return (
    <div className="space-y-6">
      <Encabezado titulo="Reservados">
        Aparta números para patrocinadores y alianzas. En la página salen ocupados y no vencen; cuando sepas quién corre, ponle sus datos aquí.
      </Encabezado>
      <Apartar ocupantes={ocupantes} recargar={recargar} />
      {grupos.length ? (
        grupos.map((g) => <Grupo key={g.para} g={g} asignar={(numero) => setAsignando({ numero, para: g.para })} soltar={(nums) => setSoltando({ nums, para: g.para })} />)
      ) : (
        <EmptyState icon={Bookmark} title="Todavía no hay números reservados">
          Los que apartes aparecerán aquí, por patrocinador o alianza.
        </EmptyState>
      )}
      {asignando ? <AsignarDatos key={asignando.numero} {...asignando} cerrar={() => setAsignando(null)} recargar={recargar} /> : null}
      <Dialog open={soltando !== null} onClose={() => setSoltando(null)} title={soltando?.nums.length === 1 ? '¿Soltar este número?' : '¿Soltar estos números?'} width="28rem">
        <p>
          {soltando?.nums.map((n) => `#${n}`).join(', ')}, de {soltando?.para}. Cualquiera podrá elegirlos en la página.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button label="No, guardarlos" variant="quiet" onPress={() => setSoltando(null)} />
          <Button label="Sí, soltar" icon={LockOpen} variant="danger" loading={ocupado} onPress={soltar} />
        </div>
      </Dialog>
    </div>
  );
}

function Grupo({ g, asignar, soltar }: { g: GrupoReservas; asignar: (n: number) => void; soltar: (nums: number[]) => void }) {
  const conDatos = g.numeros.length - g.sinDatos.length;
  return (
    <Bloque titulo={g.para} ayuda={`${plural(g.numeros.length, 'número', 'números')}, ${conDatos} con corredor y ${g.sinDatos.length} por asignar.`}>
      <ul className="mt-3 divide-y divide-line">
        {g.numeros.map((n) => (
          <li key={n.numero} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
            <span className="w-16 cifra text-[1.3rem]">#{n.numero}</span>
            {n.corredor ? (
              <span className="min-w-40 flex-1">
                <span className="font-bold">{n.corredor.nombre}</span>
                <span className="block text-small text-fg-muted">
                  Folio {n.folio}, {n.corredor.categoria}, talla {n.corredor.talla}
                </span>
              </span>
            ) : (
              <>
                <span className="min-w-24 flex-1 text-small text-fg-muted">Sin corredor</span>
                <Button label="Poner datos" icon={UserPlus} variant="secondary" size="sm" onPress={() => asignar(n.numero)} />
                <Button label="Soltar" variant="quiet" size="sm" onPress={() => soltar([n.numero])} />
              </>
            )}
          </li>
        ))}
      </ul>
      {g.sinDatos.length > 1 ? (
        <Button label={`Soltar los ${g.sinDatos.length} vacíos`} icon={LockOpen} variant="link" size="sm" className="mt-2" onPress={() => soltar(g.sinDatos)} />
      ) : null}
    </Bloque>
  );
}
