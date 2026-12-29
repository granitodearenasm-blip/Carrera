import { useCallback, useEffect, useMemo, useState } from 'react';
import { CircleCheck, LogOut, MessageCircle, Phone, RotateCw } from 'lucide-react';
import { fechaLarga, pesos, plural } from '../../shared/format';
import { Alerta } from '../../shared/ui/Alerta';
import { Badge } from '../../shared/ui/Badge';
import { Button } from '../../shared/ui/Button';
import { EmptyState } from '../../shared/ui/EmptyState';
import { TextField } from '../../shared/ui/fields';
import { Spinner } from '../../shared/ui/Spinner';
import { listarPorPagar, type PorPagar } from '../../services/supabase/apoyo';
import { salir } from '../../services/supabase/auth';
import { buscar, diasRestantes, recordatorio, textoPlazo } from './porPagar';

/** El panel de quienes apoyan: una sola lista de personas que faltan de pagar, para llamarles o escribirles. Solo consulta. */
export function PanelApoyo() {
  const [lista, setLista] = useState<PorPagar[] | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [texto, setTexto] = useState('');

  const cargar = useCallback(() => {
    listarPorPagar()
      .then((l) => {
        setLista(l);
        setError('');
      })
      .catch(() => setError('No pudimos cargar la lista. Revisa tu conexión y vuelve a intentarlo.'))
      .finally(() => setCargando(false));
  }, []);
  useEffect(cargar, [cargar]);

  const visibles = useMemo(() => buscar(lista ?? [], texto), [lista, texto]);
  const porContactar = visibles.filter((p) => !p.aviso);
  const avisaron = visibles.filter((p) => p.aviso);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="titulo">Faltan de pagar</h2>
          <p className="mt-2 max-w-[60ch] text-fg-muted">Ya apartaron su número, pero falta su pago. Escríbeles antes de que venza su plazo: si no pagan, su número se libera.</p>
        </div>
        <div className="flex gap-2">
          <Button
            label="Actualizar"
            icon={RotateCw}
            variant="quiet"
            size="sm"
            loading={cargando}
            onPress={() => {
              setCargando(true);
              cargar();
            }}
          />
          <Button label="Salir" icon={LogOut} variant="quiet" size="sm" onPress={() => void salir()} />
        </div>
      </div>
      <Alerta>{error}</Alerta>
      {lista === null ? (
        error ? null : (
          <p className="flex items-center gap-2 py-10 text-fg-muted">
            <Spinner /> Cargando…
          </p>
        )
      ) : lista.length === 0 ? (
        <EmptyState icon={CircleCheck} title="Nadie falta de pagar">
          Cuando alguien aparte un número, aparecerá aquí hasta que se confirme su pago.
        </EmptyState>
      ) : (
        <>
          <TextField label="Buscar" kind="search" placeholder="Nombre, número o teléfono" value={texto} onChangeText={setTexto} />
          <p aria-live="polite" className="font-semibold">
            {plural(porContactar.length, 'inscripción por contactar', 'inscripciones por contactar')}
          </p>
          <Personas lista={porContactar} />
          {avisaron.length ? (
            <section aria-labelledby="avisaron">
              <h3 id="avisaron" className="subtitulo">
                Ya avisaron que pagaron
              </h3>
              <p className="mt-1 mb-4 text-small text-fg-muted">No hace falta escribirles: un organizador está revisando su pago.</p>
              <Personas lista={avisaron} />
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

function Personas({ lista }: { lista: PorPagar[] }) {
  if (!lista.length) return null;
  return (
    <ul className="divide-y divide-line bg-surface contorno-fino">
      {lista.map((p) => (
        <Persona key={p.folio} p={p} />
      ))}
    </ul>
  );
}

function Persona({ p }: { p: PorPagar }) {
  const dias = diasRestantes(p);
  const link = `${window.location.origin}${import.meta.env.BASE_URL}mi-inscripcion?folio=${p.folio}`;
  return (
    <li className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h4 className="text-[1.125rem] font-extrabold">{p.nombre}</h4>
          {p.grupo ? <p className="text-small text-fg-muted">Responsable del grupo {p.grupo}</p> : null}
        </div>
        {p.aviso ? <Badge tone="info">Avisó que pagó</Badge> : <Badge tone={dias <= 1 ? 'danger' : 'sand'}>{textoPlazo(dias)}</Badge>}
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {p.corredores.map((c) => (
          <li key={c.numero} className="bg-sunken px-3 py-1.5 text-small">
            <strong className="tabular-nums">#{c.numero}</strong>
            {p.corredores.length > 1 ? ` ${c.nombre}` : ''}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-small text-fg-muted">
        Debe <strong className="text-fg">{pesos(p.total)}</strong>, a más tardar el {fechaLarga(p.pagarAntesDe)}. Folio {p.folio}.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {p.aviso ? null : (
          <Button
            label="Recordar por WhatsApp"
            icon={MessageCircle}
            variant="secondary"
            size="sm"
            href={`https://wa.me/52${p.telefono}?text=${encodeURIComponent(recordatorio(p, link))}`}
          />
        )}
        <Button label={p.telefono} icon={Phone} variant="quiet" size="sm" href={`tel:+52${p.telefono}`} />
      </div>
    </li>
  );
}
