import { useState, type FormEvent } from 'react';
import { Hourglass, LogOut, RotateCw, Send } from 'lucide-react';
import { Alerta } from '../../shared/ui/Alerta';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';
import { EmptyState } from '../../shared/ui/EmptyState';
import { TextField } from '../../shared/ui/fields';
import { solicitarAcceso } from '../../services/supabase/accesos';
import { salir } from '../../services/supabase/auth';

// Lo que ve una cuenta que todavía no puede entrar al panel.

export function EnRevision({ correo, revisar }: { correo: string; revisar: () => void }) {
  return (
    <EmptyState
      icon={Hourglass}
      title="Tu solicitud está en revisión"
      action={
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button label="Revisar otra vez" icon={RotateCw} variant="secondary" size="sm" onPress={revisar} />
          <Button label="Salir" icon={LogOut} variant="quiet" size="sm" onPress={() => void salir()} />
        </div>
      }
    >
      Granito de Arena tiene que aprobar tu cuenta ({correo}). Avísales que ya la creaste; cuando la aprueben, entra aquí mismo.
    </EmptyState>
  );
}

export function PedirAcceso({ correo, nombreInicial, listo }: { correo: string; nombreInicial: string; listo: () => void }) {
  const [nombre, setNombre] = useState(nombreInicial);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (nombre.trim().length < 3) return setError('Escribe tu nombre completo, para que sepan quién eres.');
    setEnviando(true);
    setError('');
    solicitarAcceso(nombre)
      .then(listo)
      .catch(() => {
        setError('No pudimos mandar tu solicitud. Intenta de nuevo.');
        setEnviando(false);
      });
  }

  return (
    <Card className="mx-auto max-w-md p-6 sm:p-8">
      <h2 className="titulo">Pide tu acceso</h2>
      <p className="mt-2 text-small text-fg-muted">Tu cuenta ({correo}) todavía no puede ver el panel. Manda tu solicitud y Granito de Arena la revisa.</p>
      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
        <TextField label="Nombre completo" autoComplete="name" maxLength={80} value={nombre} onChangeText={setNombre} />
        <Alerta>{error}</Alerta>
        <Button label="Pedir acceso" icon={Send} type="submit" fullWidth loading={enviando} />
        <Button label="Salir" icon={LogOut} variant="quiet" fullWidth onPress={() => void salir()} />
      </form>
    </Card>
  );
}
