import { Mail } from 'lucide-react';
import { CONFIG, EMAIL } from '../../config';
import { fechaConDia } from '../../shared/format';
import { Button } from '../../shared/ui/Button';
import { Manchas } from '../../shared/ui/decoracion';
import { Seccion } from '../layout/Seccion';
import { DorsalPatrocinador } from './DorsalPatrocinador';
import { agruparPatrocinadores } from './nivelesPatrocinio';

const CORREO = `mailto:${EMAIL}?subject=Quiero%20patrocinar%20HANGUK%20RUN`;
// Cada nivel, más chico que el anterior (el dorsal escala con la fuente). El nombre del nivel no se publica: el tamaño y el orden ya lo dicen.
const TAMANO = {
  platino: { lista: 'sm:grid-cols-2 lg:grid-cols-3', dorsal: 'text-[15px] sm:text-[16px]', logo: 'h-24 sm:h-28' },
  oro: { lista: 'sm:grid-cols-2 lg:grid-cols-3', dorsal: 'text-[13px]', logo: 'h-20' },
  plata: { lista: 'grid-cols-2 lg:grid-cols-4', dorsal: 'text-[10px] sm:text-[12px]', logo: 'h-14 sm:h-16' },
  // Bronce: dorsal más angosto que plata, pero con alto suficiente para logos redondos o con letra fina (40 px no se leían)
  bronce: { lista: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5', dorsal: 'text-[10px]', logo: 'h-20' },
} as const;

/** Los patrocinadores, en grande: sin ellos no hay carrera. Y la invitación a sumarse. */
export function Patrocinadores() {
  const grupos = agruparPatrocinadores().filter((g) => g.patrocinadores.length > 0);
  // Un solo recuadro libre en toda la sección, en el nivel más bajo que tenga lugar, sin decir cuántos quedan
  const conLugar = grupos.findLast((g) => g.libres > 0)?.id;
  return (
    <Seccion
      id="patrocinadores"
      ko="후원"
      titulo="Ellos hacen posible la carrera"
      entrada="Empresas y aliados que respaldan a la delegación. Cuando elijas dónde comprar o qué usar, acuérdate de quién nos apoyó."
    >
      <div className="mt-12 space-y-8">
        {grupos.map((g) => (
          <ul key={g.id} className={`grid gap-6 sm:gap-8 ${TAMANO[g.id].lista}`}>
            {g.patrocinadores.map((p) => (
              <li key={p.nombre}>
                <DorsalPatrocinador p={p} alto={TAMANO[g.id].logo} className={TAMANO[g.id].dorsal} />
              </li>
            ))}
            {g.id === conLugar ? (
              <li>
                <a
                  href={CORREO}
                  className="flex size-full min-h-24 items-center justify-center rounded-[1.4em] border-[2.5px] border-dashed border-line-strong p-4 text-center font-bold text-fg-muted transition-colors hover:border-outline hover:bg-sand/40 hover:text-fg"
                >
                  Tu marca aquí
                </a>
              </li>
            ) : null}
          </ul>
        ))}
      </div>

      {/* Invitación a patrocinar, solo con datos verdaderos */}
      <div className="relative mt-16 overflow-hidden bg-ink p-5 text-on-ink estampa-lg sm:p-10">
        <Manchas className="text-on-ink/10" manchas={[{ x: 95, y: 20, size: 30, forma: 1 }]} />
        <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <h3 className="titulo">Patrocina HANGUK RUN</h3>
            <ul className="mt-4 space-y-2">
              <li>
                Hasta {CONFIG.numeros.maximo} corredores y sus familias, el {fechaConDia(new Date(CONFIG.salida)).toLowerCase()}, en la salida y la meta de la hacienda.
              </li>
              <li>Una causa juvenil de San Martín Texmelucan con alcance internacional.</li>
              <li>Tu marca en esta página, que acompaña cada inscripción, y en cada confirmación que reciben los corredores.</li>
            </ul>
          </div>
          <div className="lg:col-span-5 lg:justify-self-end">
            <Button label="Quiero patrocinar" icon={Mail} variant="ink" size="lg" href={CORREO} />
            <p className="mt-3 text-small">O escríbenos a {EMAIL}</p>
          </div>
        </div>
      </div>
    </Seccion>
  );
}
