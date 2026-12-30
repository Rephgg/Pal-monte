import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Miniatura from '../components/Miniatura';
import { diaLargo, fechaCorta, kilometros, nombreCorto } from '../lib/rodadas';
import { cambiarTema, useTema } from '../lib/tema';
import { getPerfil, updatePassword, updatePerfil } from '../services/auth';
import { getEventos } from '../services/eventos';

const TEMAS = [['auto', 'Automático'], ['claro', 'Claro'], ['oscuro', 'Oscuro']];
const NIVELES = [['principiante', 'Principiante'], ['intermedio', 'Intermedio'], ['avanzado', 'Avanzado']];

const centroDe = (el) => {
  const { left, top, width, height } = el.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

function Apariencia() {
  const { eleccion } = useTema();
  return (
    <fieldset className="apariencia">
      <legend>Apariencia</legend>
      <div>
        {TEMAS.map(([valor, nombre]) => (
          <label key={valor}>
            <input type="radio" name="tema" value={valor} checked={eleccion === valor} onChange={(e) => cambiarTema(valor, centroDe(e.target.parentElement))} />
            {nombre}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Formulario con su propio estado de envio y aviso de resultado. */
function Formulario({ guardar, boton, children }) {
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState(null);

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setAviso(null);
    try {
      setAviso({ bien: true, texto: await guardar() });
    } catch (err) {
      setAviso({ bien: false, texto: err.response?.data?.msg || err.message || 'No pudimos guardar. Inténtalo de nuevo.' });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar}>
      {children}
      {aviso && <p className={aviso.bien ? 'aviso-bien' : 'aviso-error'} role="status">{aviso.texto}</p>}
      <button type="submit" className="boton" disabled={enviando}>{enviando ? 'Guardando…' : boton}</button>
    </form>
  );
}

function MisDatos({ inicial, usuario, onGuardado }) {
  const [datos, setDatos] = useState(inicial);
  const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });

  const guardar = async () => {
    await updatePerfil(usuario, { nombre: datos.nombre, telefono: datos.telefono, nivel: datos.nivel });
    onGuardado(datos);
    return 'Tus datos quedaron guardados.';
  };

  return (
    <Formulario guardar={guardar} boton="Guardar mis datos">
      <label className="campo">Nombre<input name="nombre" autoComplete="name" required value={datos.nombre} onChange={cambiar} /></label>
      <label className="campo">Teléfono<input name="telefono" type="tel" autoComplete="tel" value={datos.telefono} onChange={cambiar} /></label>
      <label className="campo">
        Nivel
        <select name="nivel" value={datos.nivel} onChange={cambiar}>
          {NIVELES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
        </select>
      </label>
      <p className="apagado">Tu correo es {datos.email}</p>
    </Formulario>
  );
}

const VACIA = { password_actual: '', password_nueva: '', repetida: '' };

function Contrasena({ usuario }) {
  const [datos, setDatos] = useState(VACIA);
  const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });

  const guardar = async () => {
    if (datos.password_nueva !== datos.repetida) throw new Error('Las dos contraseñas nuevas no son iguales.');
    await updatePassword(usuario, { password_actual: datos.password_actual, password_nueva: datos.password_nueva });
    setDatos(VACIA);
    return 'Tu contraseña quedó cambiada.';
  };

  const campos = [['password_actual', 'Contraseña actual', 'current-password'], ['password_nueva', 'Contraseña nueva', 'new-password'], ['repetida', 'Repite la nueva', 'new-password']];
  return (
    <Formulario guardar={guardar} boton="Cambiar contraseña">
      {campos.map(([nombre, texto, tipo]) => (
        <label key={nombre} className="campo">{texto}<input name={nombre} type="password" autoComplete={tipo} required value={datos[nombre]} onChange={cambiar} /></label>
      ))}
    </Formulario>
  );
}

/** Una montana por ruta hecha, con la fecha mas reciente. */
const montanasDe = (historial) => [...new Map([...historial].reverse().map((r) => [r.id, r])).values()].reverse();

export default function Perfil() {
  const { user, setUser, logout } = useAuth();
  const [perfil, setPerfil] = useState(null);
  const [fallo, setFallo] = useState(false);
  const [porSubir, setPorSubir] = useState(null);

  useEffect(() => {
    if (!user?.id) return;
    getPerfil(user.id).then(setPerfil).catch(() => setFallo(true));
    getEventos().then((lista) => setPorSubir(lista.filter((r) => r.inscrito && r.ruta))).catch(() => setPorSubir([]));
  }, [user?.id]);

  if (fallo) return <p className="pagina apagado">No pudimos cargar tu perfil. Revisa tu conexión e inténtalo de nuevo.</p>;
  if (!perfil || !porSubir) return <p className="pagina apagado" role="status">Cargando…</p>;

  const montanas = montanasDe(perfil.historial);
  const siguiente = porSubir.find((r) => !montanas.some((m) => m.id === r.ruta.id));
  const cuantas = montanas.length === 0 ? 'Aún no has subido montañas' : montanas.length === 1 ? 'una montaña' : `${montanas.length} montañas`;

  const guardado = (datos) => {
    setPerfil({ ...perfil, nombre: datos.nombre, telefono: datos.telefono, nivel_ciclista: datos.nivel });
    const nuevo = { ...user, nombre: datos.nombre, telefono: datos.telefono, nivel: datos.nivel };
    setUser(nuevo);
    localStorage.setItem('user', JSON.stringify(nuevo));
  };

  return (
    <div className="pagina perfil">
      <div className="titulo-pagina"><h1>{perfil.nombre}</h1></div>
      <p className="apagado">{montanas.length ? `Llevas ${kilometros(perfil.km_recorridos)} km y ${cuantas}` : cuantas}</p>

      <div className="repisa">
        {montanas.map((r) => (
          <Link key={r.id} to={`/rutas/${r.id}`}>
            <Miniatura ruta={r} ancho={158} alto={122} />
            <strong>{nombreCorto(r.nombre)}</strong>
            <span>{fechaCorta(r.fecha)}</span>
          </Link>
        ))}
        {siguiente ? (
          <Link to={`/eventos/${siguiente.id}`}>
            <Miniatura ruta={siguiente.ruta} ancho={158} alto={122} vacia />
            <strong>{nombreCorto(siguiente.ruta.nombre)}</strong>
            <span>Te espera el {diaLargo(siguiente.dia).toLowerCase()}</span>
          </Link>
        ) : (
          <Link to="/rutas">
            <Miniatura ruta={null} ancho={158} alto={122} vacia />
            <strong>{montanas.length ? 'La próxima' : 'La primera'}</strong>
            <span>Escoge una ruta</span>
          </Link>
        )}
      </div>

      <div className="menu-perfil">
        <Link to="/rutas-realizadas">Mis salidas <span>{perfil.historial.length}</span></Link>
        <Link to="/favoritos">Rutas favoritas <span>{perfil.favoritos.length}</span></Link>
        <details>
          <summary>Mis datos</summary>
          <MisDatos
            usuario={user.id}
            inicial={{ nombre: perfil.nombre || '', telefono: perfil.telefono || '', email: perfil.email, nivel: perfil.nivel_ciclista || 'principiante' }}
            onGuardado={guardado}
          />
        </details>
        <details>
          <summary>Cambiar contraseña</summary>
          <Contrasena usuario={user.id} />
        </details>
      </div>

      <Apariencia />
      <button type="button" className="boton claro" onClick={logout}>Cerrar sesión</button>
    </div>
  );
}
