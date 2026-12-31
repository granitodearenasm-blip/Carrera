import { useState, type FormEvent } from 'react';
import { CONFIG } from '../../config';
import { soloDigitos } from '../../shared/format';
import { Alerta } from '../../shared/ui/Alerta';
import { Button } from '../../shared/ui/Button';
import { Dialog } from '../../shared/ui/Dialog';
import { Select, TextField } from '../../shared/ui/fields';
import { useToast } from '../../shared/ui/Toast';
import { asignarReserva, type DatosReserva } from '../../services/supabase/reservas';
import { CORREDOR_VACIO, errorDeCampo, REGLAS_CONTACTO, REGLAS_CORREDOR } from '../registro/datos';

const REGLAS = { ...REGLAS_CORREDOR, correo: REGLAS_CONTACTO.correo, telefono: REGLAS_CONTACTO.telefono };
const CAMPOS = Object.keys(REGLAS) as (keyof DatosReserva)[];
const opciones = (lista: readonly string[]) => lista.map((x) => ({ value: x, label: x }));

/** Pone corredor a un número reservado: crea su inscripción de cortesía. */
export function AsignarDatos({ numero, para, cerrar, recargar }: { numero: number; para: string; cerrar: () => void; recargar: () => void }) {
  const [d, setD] = useState<DatosReserva>({ ...CORREDOR_VACIO, correo: '', telefono: '' });
  const [revisado, setRevisado] = useState(false);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const toast = useToast();

  const props = (k: keyof DatosReserva) => ({ value: d[k], required: true, error: revisado ? errorDeCampo(d[k], REGLAS[k]) : '' });
  const poner = (k: keyof DatosReserva) => (v: string) => setD((antes) => ({ ...antes, [k]: v }));
  const texto = (k: keyof DatosReserva) => ({ ...props(k), onChangeText: poner(k), autoComplete: 'off' });
  const lista = (k: keyof DatosReserva) => ({ ...props(k), onChange: poner(k) });

  function guardar(e: FormEvent) {
    e.preventDefault();
    setRevisado(true);
    if (CAMPOS.some((k) => errorDeCampo(d[k], REGLAS[k]))) return setError('Revisa los campos marcados.');
    setGuardando(true);
    setError('');
    asignarReserva(numero, { ...d, edad: d.edad.trim(), telefono: soloDigitos(d.telefono), emergenciaTelefono: soloDigitos(d.emergenciaTelefono) })
      .then((folio) => {
        toast.show({ message: `#${numero} asignado, folio ${folio}`, tone: 'success' });
        recargar();
        cerrar();
      })
      .catch((err: Error) => {
        setError(err.message);
        setGuardando(false);
      });
  }

  return (
    <Dialog open onClose={cerrar} title={`Número ${numero}`} width="44rem">
      <p className="text-fg-muted">
        Cortesía de {para}: queda inscrito sin costo y aparece en Inscripciones. Su carta responsiva no queda aceptada aquí: que la firme al recoger su kit.
      </p>
      <form onSubmit={guardar} noValidate className="mt-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField {...texto('nombre')} label="Nombre completo" className="sm:col-span-2" />
          <TextField {...texto('edad')} label="Edad" kind="number" hint={`De ${CONFIG.edadMinima} a ${CONFIG.edadMaxima} años`} />
          <Select {...lista('sexo')} label="Rama" options={opciones(CONFIG.sexos)} />
          <Select {...lista('categoria')} label="Distancia" options={CONFIG.categorias.map((c) => ({ value: c.id, label: c.nombre }))} />
          <Select {...lista('talla')} label="Talla de playera" options={opciones(CONFIG.tallas)} />
          <TextField {...texto('correo')} label="Correo" kind="email" hint="Si no lo tienes, usa el del patrocinador" />
          <TextField {...texto('telefono')} label="WhatsApp" kind="tel" hint="10 dígitos" />
          <TextField {...texto('emergenciaNombre')} label="Contacto de emergencia" />
          <TextField {...texto('emergenciaTelefono')} label="Teléfono de emergencia" kind="tel" hint="10 dígitos" />
        </div>
        <Alerta className="mt-5">{error}</Alerta>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button label="Ahora no" variant="quiet" onPress={cerrar} />
          <Button label="Guardar corredor" type="submit" loading={guardando} />
        </div>
      </form>
    </Dialog>
  );
}
