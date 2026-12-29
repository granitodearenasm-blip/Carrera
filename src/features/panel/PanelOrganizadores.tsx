import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Alerta } from '../../shared/ui/Alerta';
import { Spinner } from '../../shared/ui/Spinner';
import { listarEquipo, type Miembro } from '../../services/supabase/equipo';
import { listarGastos, listarPatrocinios, type Gasto, type Patrocinio } from '../../services/supabase/finanzas';
import { listarInscripciones, type InscripcionPanel } from '../../services/supabase/panel';
import { porRevisar, SIN_FILTROS, type Filtros } from './estadisticas';
import { Finanzas } from './Finanzas';
import { InicioPanel } from './InicioPanel';
import { esSeccion, Menu, type SeccionPanel } from './Menu';
import { PanelInscripciones } from './PanelInscripciones';
import { Vendedores } from './Vendedores';

type Datos = { lista: InscripcionPanel[]; equipo: Miembro[]; patrocinios: Patrocinio[]; gastos: Gasto[] };

/** A quién se le puede asignar una venta: los negocios, y las personas del equipo anterior solo si ya vendieron. */
const conVentas = ({ equipo, lista }: Datos) => equipo.filter((m) => m.tipo === 'negocio' || lista.some((i) => i.equipoId === m.id));

/** El panel ya con sesión de organizador: carga todo una vez y lo reparte en secciones (?ver=…). */
export function PanelOrganizadores({ correo }: { correo: string }) {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS);
  const [params, setParams] = useSearchParams();
  const ver = params.get('ver');
  const seccion = esSeccion(ver) ? ver : 'inicio';

  const cargar = useCallback(() => {
    Promise.all([listarInscripciones(), listarEquipo(), listarPatrocinios(), listarGastos()])
      .then(([lista, equipo, patrocinios, gastos]) => {
        setDatos({ lista, equipo, patrocinios, gastos });
        setError('');
      })
      .catch(() => setError('No pudimos cargar el panel. Revisa tu conexión y vuelve a intentarlo.'))
      .finally(() => setCargando(false));
  }, []);
  useEffect(cargar, [cargar]);

  const ir = (s: SeccionPanel) => {
    setParams(s === 'inicio' ? {} : { ver: s });
    window.scrollTo({ top: 0 });
  };
  const verInscripciones = (f: Partial<Filtros>) => {
    setFiltros({ ...SIN_FILTROS, ...f });
    ir('inscripciones');
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
      <Menu
        activa={seccion}
        ir={ir}
        porRevisar={datos?.lista.filter(porRevisar).length ?? 0}
        correo={correo}
        cargando={cargando}
        actualizar={() => {
          setCargando(true);
          cargar();
        }}
      />
      <div className="min-w-0">
        <Alerta className="mb-6">{error}</Alerta>
        {datos === null && !error ? (
          <p className="flex items-center gap-2 py-10 text-fg-muted">
            <Spinner /> Cargando…
          </p>
        ) : null}
        {datos ? (
          <>
            {seccion === 'inicio' ? <InicioPanel lista={datos.lista} equipo={datos.equipo} verInscripciones={verInscripciones} /> : null}
            {seccion === 'inscripciones' ? <PanelInscripciones lista={datos.lista} equipo={conVentas(datos)} filtros={filtros} setFiltros={setFiltros} recargar={cargar} /> : null}
            {seccion === 'negocios' ? (
              <Vendedores equipo={datos.equipo} lista={datos.lista} recargar={cargar} verInscripciones={(vendedor) => verInscripciones({ vendedor })} />
            ) : null}
            {seccion === 'finanzas' ? <Finanzas lista={datos.lista} patrocinios={datos.patrocinios} gastos={datos.gastos} recargar={cargar} /> : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
