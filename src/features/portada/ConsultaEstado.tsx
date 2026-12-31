import { INSTAGRAM_URL, WHATSAPP_URL } from '../../config';
import { Badge } from '../../shared/ui/Badge';
import { hayNube } from '../../services/supabase/client';
import { Seccion } from '../layout/Seccion';
import { ConsultaInscripcion } from '../pago/ConsultaInscripcion';

// Los mismos nombres que muestra la consulta (pago/EstadoInscripcion.tsx)
const ESTADOS = [
  { nombre: 'Pendiente de pago', tone: 'sand', texto: 'Tu número está apartado. Paga antes de la fecha límite y avísanos aquí mismo.' },
  { nombre: 'Pago en revisión', tone: 'info', texto: 'Recibimos tu aviso y estamos revisando tu pago.' },
  { nombre: 'Pago confirmado', tone: 'success', texto: 'Tu lugar en la carrera está asegurado.' },
] as const;

/** Para quien ya se inscribió: consulta su estado sin salir de la portada (la misma consulta que /mi-inscripcion). */
export function ConsultaEstado() {
  if (!hayNube) return null;
  return (
    <Seccion
      id="mi-inscripcion"
      ko="신청 확인"
      titulo="¿Ya te inscribiste?"
      entrada="Revisa cómo va tu inscripción con tu folio y tu correo: tu número, tu fecha límite y si ya confirmamos tu pago."
      tone="sunken"
    >
      <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
          <ConsultaInscripcion />
        </div>
        <div className="lg:col-span-5 lg:pl-4">
          <h3 className="subtitulo">Qué significa cada estado</h3>
          <dl className="mt-4 space-y-4">
            {ESTADOS.map((e) => (
              <div key={e.nombre}>
                <dt>
                  <Badge tone={e.tone}>{e.nombre}</Badge>
                </dt>
                <dd className="mt-1.5">{e.texto}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-small text-fg-muted">
            ¿No encuentras tu folio? Escríbenos por{' '}
            <a href={WHATSAPP_URL || INSTAGRAM_URL} target="_blank" rel="noreferrer" className="font-semibold text-link underline underline-offset-4">
              {WHATSAPP_URL ? 'WhatsApp' : 'Instagram'}
            </a>{' '}
            con tu nombre y tu número de corredor.
          </p>
        </div>
      </div>
    </Seccion>
  );
}
