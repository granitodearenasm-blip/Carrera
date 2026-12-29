import { CircleCheck } from 'lucide-react';
import { comoCodigo } from '../../shared/format';
import { TextField } from '../../shared/ui/fields';
import { hayNube } from '../../services/supabase/client';
import { validarCodigo } from '../../services/supabase/equipo';
import type { Formulario } from './useFormulario';

/** Resultado de revisar `texto`; si la persona ya escribió otra cosa, deja de valer. */
export type RevisionCodigo = { texto: string; valido: boolean; de?: string };

/** Comprueba un código. null = no hay nada que revisar o no hubo conexión: no estorba a la inscripción. */
export async function revisarCodigo(texto: string): Promise<RevisionCodigo | null> {
  if (!texto.trim() || !hayNube) return null;
  const codigo = comoCodigo(texto);
  if (codigo.length < 3) return { texto, valido: false };
  try {
    const de = await validarCodigo(codigo);
    return de ? { texto, valido: true, de } : { texto, valido: false };
  } catch (e) {
    console.error('[codigo]', e);
    return null;
  }
}

/** Pregunta opcional del paso 4: el código del negocio o la persona que vendió la inscripción. */
export function CampoCodigo({ f, revision, alRevisar }: { f: Formulario; revision: RevisionCodigo | null; alRevisar: (r: RevisionCodigo | null) => void }) {
  const actual = revision?.texto === f.codigo ? revision : null;
  return (
    <div className="mt-8 rounded-lg bg-surface p-5 contorno-fino sm:p-6">
      <TextField
        id="codigo-invitacion"
        label="¿Tienes un código de invitación?"
        hint="Es opcional. Si te invitó un negocio o alguien del equipo, escribe su código para que le contemos tu inscripción."
        autoComplete="off"
        maxLength={40}
        value={f.codigo}
        onChangeText={f.setCodigo}
        onBlur={() => void revisarCodigo(f.codigo).then(alRevisar)}
        error={actual && !actual.valido ? 'No encontramos ese código. Revísalo con quien te lo dio o borra el campo para seguir sin él.' : undefined}
        className="max-w-md"
      />
      <p role="status" className="text-small font-semibold text-success">
        {actual?.valido ? (
          <span className="mt-2 flex items-center gap-2">
            <CircleCheck size={18} aria-hidden="true" /> Te invitó {actual.de}
          </span>
        ) : null}
      </p>
    </div>
  );
}
