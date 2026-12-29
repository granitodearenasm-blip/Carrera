import { useState, type FormEvent } from 'react';
import { MailCheck, UserPlus } from 'lucide-react';
import { Alerta } from '../../shared/ui/Alerta';
import { Button } from '../../shared/ui/Button';
import { Card } from '../../shared/ui/Card';
import { EmptyState } from '../../shared/ui/EmptyState';
import { TextField } from '../../shared/ui/fields';
import { crearCuenta } from '../../services/supabase/accesos';
import { useCaptcha } from '../registro/useCaptcha';

const MINIMO = 8;

/** Registro de quien quiere apoyar: crea su cuenta y deja la solicitud para que la aprueben. */
export function CrearCuenta({ volver, registrando }: { volver: () => void; registrando: (v: boolean) => void }) {
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [porConfirmar, setPorConfirmar] = useState(false);
  const captcha = useCaptcha();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (nombre.trim().length < 3) return setError('Escribe tu nombre completo, para que sepan quién eres.');
    if (!/^\S+@\S+\.\S+$/.test(correo.trim())) return setError('Escribe un correo válido.');
    if (contrasena.length < MINIMO) return setError(`La contraseña debe tener al menos ${MINIMO} caracteres.`);
    setEnviando(true);
    setError('');
    // La sesión se abre antes de que exista la solicitud: el panel espera a que termine
    registrando(true);
    try {
      const captchaToken = await captcha.getToken();
      if ((await crearCuenta({ nombre, correo, contrasena, captchaToken })) === 'confirmar') setPorConfirmar(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
      registrando(false);
    }
  }

  if (porConfirmar)
    return (
      <EmptyState icon={MailCheck} title="Confirma tu correo" action={<Button label="Ir a entrar" variant="secondary" onPress={volver} />}>
        Te mandamos un correo a {correo.trim()}. Abre el enlace que trae y después entra aquí para pedir tu acceso.
      </EmptyState>
    );

  return (
    <Card className="mx-auto max-w-md p-6 sm:p-8">
      <h2 className="titulo">Crea tu cuenta</h2>
      <p className="mt-2 text-small text-fg-muted">Para quienes apoyan en la carrera. Granito de Arena revisa tu solicitud y te da acceso.</p>
      <form onSubmit={(e) => void onSubmit(e)} noValidate className="mt-6 space-y-4">
        <TextField label="Nombre completo" autoComplete="name" maxLength={80} value={nombre} onChangeText={setNombre} />
        <TextField label="Correo" kind="email" autoComplete="username" value={correo} onChangeText={setCorreo} />
        <TextField
          label="Contraseña"
          kind="password"
          autoComplete="new-password"
          hint={`Al menos ${MINIMO} caracteres. No uses la de tu correo.`}
          value={contrasena}
          onChangeText={setContrasena}
        />
        {captcha.element}
        <Alerta>{error}</Alerta>
        <Button label="Pedir acceso" icon={UserPlus} type="submit" fullWidth loading={enviando} />
      </form>
      <p className="mt-5 text-small">
        ¿Ya tienes cuenta? <Button label="Entrar" variant="link" size="sm" onPress={volver} />
      </p>
    </Card>
  );
}
