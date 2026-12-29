import { useEffect, useState } from 'react';
import { Cloud, ShieldX } from 'lucide-react';
import { Button } from '../shared/ui/Button';
import { Contenedor } from '../shared/ui/decoracion';
import { EmptyState } from '../shared/ui/EmptyState';
import { Spinner } from '../shared/ui/Spinner';
import { hayNube } from '../services/supabase/client';
import { miAcceso, salir, useSesion, type Acceso } from '../services/supabase/auth';
import { PanelApoyo } from '../features/apoyo/PanelApoyo';
import { EncabezadoSimple } from '../features/layout/EncabezadoSimple';
import { Login } from '../features/panel/Login';
import { PanelOrganizadores } from '../features/panel/PanelOrganizadores';

/** /panel: entrada, comprobación de la cuenta y su panel: el completo (organizadores) o el sencillo (apoyo). */
export default function Panel() {
  const sesion = useSesion();
  // Las sesiones anónimas (visitantes que se inscribieron) no cuentan como cuenta del panel
  const cuenta = sesion && !sesion.user.is_anonymous ? sesion : null;
  const id = cuenta?.user.id;
  // Qué puede ver cada cuenta; mientras no llega la respuesta de la cuenta actual, es undefined
  const [revisado, setRevisado] = useState<{ id: string; acceso: Acceso | null } | null>(null);
  const acceso = id && revisado?.id === id ? revisado.acceso : undefined;

  useEffect(() => {
    document.title = 'Panel, HANGUK RUN';
  }, []);
  useEffect(() => {
    if (!id) return;
    void miAcceso().then((a) => setRevisado({ id, acceso: a }));
  }, [id]);

  let contenido;
  if (!hayNube)
    contenido = (
      <EmptyState icon={Cloud} title="Falta conectar Supabase">
        Agrega VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY (ver docs/publicar.md) y vuelve a publicar el sitio.
      </EmptyState>
    );
  else if (sesion === undefined || (cuenta && acceso === undefined))
    contenido = (
      <p className="flex items-center justify-center gap-2 py-20 text-fg-muted">
        <Spinner /> Revisando tu sesión…
      </p>
    );
  else if (!cuenta) contenido = <Login />;
  else if (acceso === 'apoyo') contenido = <PanelApoyo />;
  else if (!acceso)
    contenido = (
      <EmptyState icon={ShieldX} title="Esta cuenta no tiene acceso al panel" action={<Button label="Salir" variant="secondary" onPress={() => void salir()} />}>
        Pide a Granito de Arena que le dé acceso a tu cuenta ({cuenta.user.email}).
      </EmptyState>
    );
  else contenido = <PanelOrganizadores correo={cuenta.user.email ?? ''} />;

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
