import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { comoCodigo } from '../../shared/format';
import { Alerta } from '../../shared/ui/Alerta';
import { Button } from '../../shared/ui/Button';
import { TextField } from '../../shared/ui/fields';
import { useToast } from '../../shared/ui/Toast';
import { agregarNegocio } from '../../services/supabase/equipo';
import { Bloque } from './Cifras';
import { sugerirCodigo } from './cuentas';

/** Alta de un negocio: el código sale solo del nombre y se puede cambiar. */
export function AltaVendedor({ usados, alAgregar }: { usados: string[]; alAgregar: () => void }) {
  const [nombre, setNombre] = useState('');
  const [escrito, setEscrito] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const toast = useToast();
  const codigo = escrito === null ? sugerirCodigo(nombre, usados) : comoCodigo(escrito);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (nombre.trim().length < 2) return setError('Escribe el nombre del negocio.');
    if (codigo.length < 3) return setError('El código necesita al menos 3 letras o números.');
    setEnviando(true);
    try {
      await agregarNegocio(nombre, codigo);
      toast.show({ message: `Listo: el código de ${nombre.trim()} es ${codigo.toUpperCase()}`, tone: 'success' });
      setNombre('');
      setEscrito(null);
      setError('');
      alAgregar();
    } catch (err) {
      setError((err as Error).message === 'codigo-repetido' ? 'Ese código ya existe. Cámbialo un poco e intenta de nuevo.' : 'No pudimos guardarlo. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Bloque titulo="Crear el código de un negocio">
      <form onSubmit={enviar} className="mt-4 grid items-start gap-4 md:grid-cols-[1fr_1fr_auto]">
        <TextField label="Nombre del negocio" value={nombre} onChangeText={setNombre} maxLength={60} autoComplete="off" />
        <TextField
          label="Código"
          value={(escrito ?? codigo).toUpperCase()}
          onChangeText={(v) => setEscrito(v || null)}
          maxLength={30}
          autoComplete="off"
          hint="Se genera con el nombre. Puedes cambiarlo por uno más corto."
        />
        <Button label="Crear código" icon={Plus} type="submit" loading={enviando} className="md:mt-[1.4rem]" />
      </form>
      <Alerta className="mt-3">{error}</Alerta>
    </Bloque>
  );
}
