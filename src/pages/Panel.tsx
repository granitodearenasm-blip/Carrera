import { useCallback, useEffect, useState } from 'react';
import { Cloud, RotateCw, WifiOff } from 'lucide-react';
import { Button } from '../shared/ui/Button';
import { Contenedor } from '../shared/ui/decoracion';
import { EmptyState } from '../shared/ui/EmptyState';
import { Spinner } from '../shared/ui/Spinner';
import { hayNube } from '../services/supabase/client';
import { miAcceso, useSesion, type Acceso } from '../services/supabase/auth';
import { PanelApoyo } from '../features/apoyo/PanelApoyo';
import { EncabezadoSimple } from '../features/layout/EncabezadoSimple';
import { Login } from '../features/panel/Login';
import { PanelOrganizadores } from '../features/panel/PanelOrganizadores';
import { EnRevision, PedirAcceso } from '../features/panel/SinAcceso';

/** /panel: entrada, comprobación de la cuenta y su panel: el completo (organizadores), el sencillo (apoyo) o la solicitud de acceso. */
export default function Panel() {
  const sesion = useSesion();
  // Las sesiones anónimas (visitantes que se inscribieron) no cuentan como cuenta del panel
  const cuenta = sesion && !sesion.user.is_anonymous ? sesion : null;
  const id = cuenta?.user.id;
  const correo = cuenta?.user.email ?? '';
  // Qué puede ver cada cuenta; mientras no llega la respuesta de la cuenta actual, es undefined
  const [revisado, setRevisado] = useState<{ id: string; acceso: Acceso | null | 'error' } | null>(null);
  // Mientras se crea una cuenta ya hay sesión, pero todavía no su solicitud
  const [registrando, setRegistrando] = useState(false);
  const acceso = id && revisado?.id === id ? revisado.acceso : undefined;

  useEffect(() => {
    document.title = 'Panel, HANGUK RUN';
  }, []);
  const revisar = useCallback(() => {
    if (!id || registrando) return;
    miAcceso()
      .then((a) => setRevisado({ id, acceso: a }))
      .catch(() => setRevisado({ id, acceso: 'error' }));
  }, [id, registrando]);
  useEffect(revisar, [revisar]);

  let contenido;
  if (!hayNube)
    contenido = (
      <EmptyState icon={Cloud} title="Falta conectar Supabase">
        Agrega VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY (ver docs/publicar.md) y vuelve a publicar el sitio.
      </EmptyState>
    );
  else if (registrando || sesion === null || (sesion && !cuenta)) contenido = <Login registrando={setRegistrando} />;
  else if (!cuenta || acceso === undefined)
    contenido = (
      <p className="flex items-center justify-center gap-2 py-20 text-fg-muted">
        <Spinner /> Revisando tu sesión…
      </p>
    );
  else if (acceso === 'apoyo') contenido = <PanelApoyo />;
  else if (acceso === 'pendiente') contenido = <EnRevision correo={correo} revisar={revisar} />;
  else if (acceso === 'error')
    contenido = (
      <EmptyState icon={WifiOff} title="No pudimos revisar tu cuenta" action={<Button label="Intentar de nuevo" icon={RotateCw} variant="secondary" onPress={revisar} />}>
        Revisa tu conexión a internet.
      </EmptyState>
    );
  else if (!acceso) contenido = <PedirAcceso correo={correo} nombreInicial={String(cuenta.user.user_metadata?.nombre ?? '')} listo={revisar} />;
  else contenido = <PanelOrganizadores correo={correo} principal={acceso === 'principal'} />;

  return (
    <div className="min-h-dvh bg-page">
      <EncabezadoSimple titulo="Hanguk Run, panel" />
      <main id="contenido" className="py-10">
        <h1 className="sr-only">Panel de HANGUK RUN</h1>
        <Contenedor>{contenido}</Contenedor>
      </main>
    </div>
  );
}
