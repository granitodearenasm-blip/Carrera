import { ArrowLeft } from 'lucide-react';
import { Button } from '../../shared/ui/Button';
import { Contenedor, Saekdong } from '../../shared/ui/decoracion';
import { ThemeSwitch } from '../../shared/ui/ThemeSwitch';

/** Encabezado de las páginas fuera de la portada (panel, mi inscripción): volver, título y tema. */
export function EncabezadoSimple({ titulo }: { titulo: string }) {
  return (
    <header className="border-b-[3px] border-outline bg-ink text-on-ink">
      <Contenedor className="flex h-16 items-center justify-between gap-3">
        <Button label="Volver al sitio" icon={ArrowLeft} variant="link" to="/" className="text-on-ink" />
        <span className="hidden font-display text-[1.3rem] font-bold sm:inline">{titulo}</span>
        <ThemeSwitch />
      </Contenedor>
      <Saekdong className="h-1.5" />
    </header>
  );
}
