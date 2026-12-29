import { useState } from 'react';
import { Check, Copy, UserX } from 'lucide-react';
import { fechaCorta } from '../../shared/format';
import { Badge } from '../../shared/ui/Badge';
import { Button } from '../../shared/ui/Button';
import { Dialog } from '../../shared/ui/Dialog';
import { Select } from '../../shared/ui/fields';
import { useToast } from '../../shared/ui/Toast';
import { cambiarAcceso, type CuentaPanel, type Permiso } from '../../services/supabase/accesos';
import { Bloque, Encabezado } from './Cifras';

const PERMISOS: { value: Permiso; label: string }[] = [
  { value: 'apoyo', label: 'Solo consulta' },
  { value: 'organizador', label: 'Todo el panel' },
];

type Cambio = { cuenta: CuentaPanel; nuevo: Permiso | 'ninguno' };

/** Qué se confirma antes de cambiar: dar todo el panel, rechazar o quitar. */
function textos({ cuenta, nuevo }: Cambio) {
  if (nuevo === 'organizador')
    return {
      titulo: '¿Darle todo el panel?',
      texto: `${cuenta.nombre} verá lo mismo que tú: datos de todos los corredores, negocios y finanzas. También podrá marcar pagos, cancelar inscripciones y borrar gastos. Solo no podrá aprobar cuentas.`,
      si: 'Sí, dar todo el panel',
    };
  if (cuenta.acceso === 'pendiente')
    return {
      titulo: '¿Rechazar la solicitud?',
      texto: `${cuenta.nombre} (${cuenta.correo}) no podrá ver nada del panel. Si fue un error, puede volver a pedirlo.`,
      si: 'Sí, rechazar',
    };
  return {
    titulo: '¿Quitarle el acceso?',
    texto: `${cuenta.nombre} (${cuenta.correo}) dejará de ver el panel. Para volver, tendría que pedirlo otra vez.`,
    si: 'Sí, quitar acceso',
  };
}

function Quien({ cuenta }: { cuenta: CuentaPanel }) {
  return (
    <div className="min-w-48 flex-1">
      <p className="font-bold">{cuenta.nombre || 'Sin nombre'}</p>
      <p className="text-small [overflow-wrap:anywhere] text-fg-muted">{cuenta.correo}</p>
    </div>
  );
}

/** Quién entra al panel y qué ve. Solo la abre una cuenta principal. */
export function Accesos({ cuentas, recargar }: { cuentas: CuentaPanel[]; recargar: () => void }) {
  const [porConfirmar, setPorConfirmar] = useState<Cambio | null>(null);
  const [guardando, setGuardando] = useState<string | null>(null);
  const toast = useToast();
  const pendientes = cuentas.filter((c) => c.acceso === 'pendiente');
  const activas = cuentas.filter((c) => c.acceso !== 'pendiente');
  const pregunta = porConfirmar ? textos(porConfirmar) : null;

  const aplicar = ({ cuenta, nuevo }: Cambio) => {
    setGuardando(cuenta.id);
    cambiarAcceso(cuenta.id, nuevo)
      .then(() => {
        toast.show({ message: nuevo === 'ninguno' ? `${cuenta.nombre} no tiene acceso` : `${cuenta.nombre} ya puede entrar`, tone: 'success' });
        recargar();
      })
      .catch((e: Error) => toast.show({ message: e.message, tone: 'danger' }))
      .finally(() => {
        setGuardando(null);
        setPorConfirmar(null);
      });
  };
  const copiar = () =>
    navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}`).then(
      () => toast.show({ message: 'Link copiado', tone: 'success' }),
      () => toast.show({ message: 'No se pudo copiar. Cópialo de la barra del navegador.', tone: 'danger' }),
    );

  return (
    <div className="space-y-6">
      <Encabezado titulo="Accesos" accion={<Button label="Copiar link de registro" icon={Copy} variant="secondary" size="sm" onPress={() => void copiar()} />}>
        Manda el link a quien te va a apoyar. Ahí pulsa «Crear cuenta» y su solicitud aparece aquí para que la apruebes.
      </Encabezado>

      <Bloque titulo="Por aprobar" ayuda="Aprueba solo a quien conozcas: verá nombres y teléfonos de corredores.">
        <ul className="mt-3 divide-y divide-line">
          {pendientes.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
              <Quien cuenta={c} />
              <span className="text-small text-fg-muted">Lo pidió el {fechaCorta(c.creado)}</span>
              <div className="flex gap-2">
                <Button label="Aprobar" icon={Check} variant="ink" size="sm" loading={guardando === c.id} onPress={() => aplicar({ cuenta: c, nuevo: 'apoyo' })} />
                <Button label="Rechazar" variant="quiet" size="sm" disabled={guardando === c.id} onPress={() => setPorConfirmar({ cuenta: c, nuevo: 'ninguno' })} />
              </div>
            </li>
          ))}
          {pendientes.length === 0 ? <li className="py-3 text-small text-fg-muted">No hay solicitudes por aprobar.</li> : null}
        </ul>
      </Bloque>

      <Bloque titulo="Pueden entrar" ayuda="«Solo consulta» ve quiénes faltan de pagar, con su número y teléfono. «Todo el panel» ve lo mismo que tú.">
        <ul className="mt-3 divide-y divide-line">
          {activas.map((c) => (
            <li key={c.id} className="flex flex-wrap items-end gap-3 py-3">
              <Quien cuenta={c} />
              {c.acceso === 'principal' ? (
                <Badge tone="sand">Cuenta principal</Badge>
              ) : (
                <>
                  <Select
                    label={`Permiso de ${c.nombre}`}
                    value={c.acceso}
                    options={PERMISOS}
                    disabled={guardando === c.id}
                    className="w-full sm:w-60"
                    onChange={(v) => {
                      if (v === 'organizador') setPorConfirmar({ cuenta: c, nuevo: v });
                      else if (v === 'apoyo') aplicar({ cuenta: c, nuevo: v });
                    }}
                  />
                  <Button
                    label="Quitar acceso"
                    icon={UserX}
                    variant="quiet"
                    size="sm"
                    disabled={guardando === c.id}
                    onPress={() => setPorConfirmar({ cuenta: c, nuevo: 'ninguno' })}
                  />
                </>
              )}
            </li>
          ))}
        </ul>
      </Bloque>

      <Dialog open={porConfirmar !== null} onClose={() => setPorConfirmar(null)} title={pregunta?.titulo ?? ''} width="30rem">
        <p>{pregunta?.texto}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button label="No, dejarlo así" variant="quiet" onPress={() => setPorConfirmar(null)} />
          <Button
            label={pregunta?.si ?? ''}
            variant={porConfirmar?.nuevo === 'ninguno' ? 'danger' : 'primary'}
            loading={guardando !== null}
            onPress={() => porConfirmar && aplicar(porConfirmar)}
          />
        </div>
      </Dialog>
    </div>
  );
}
