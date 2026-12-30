import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { cambiarTema, useTema } from '../lib/tema';
import Icono from './Icono';
import Marca from './Marca';

const SECCIONES = [
  { a: '/', texto: 'Inicio', icono: 'inicio' },
  { a: '/eventos', texto: 'Rodadas', icono: 'rodadas', incluye: ['/rutas'] },
  { a: '/comercios', texto: 'Lugares', icono: 'lugares' },
  { a: '/perfil', texto: 'Perfil', icono: 'perfil', incluye: ['/favoritos', '/rutas-realizadas'] },
];

/** Dice si la pagina abierta pertenece a la seccion del menu. */
const estaEn = (ruta, { a, incluye = [] }) =>
  [a, ...incluye].some((base) => ruta === base || (base !== '/' && ruta.startsWith(`${base}/`)));

function BotonTema() {
  const { tema } = useTema();
  const otro = tema === 'oscuro' ? 'claro' : 'oscuro';
  const cambiar = (e) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    cambiarTema(otro, { x: left + width / 2, y: top + height / 2 });
  };
  return (
    <button type="button" className="cabecera-tema" onClick={cambiar} aria-label={`Cambiar a modo ${otro}`}>
      <Icono nombre={tema === 'oscuro' ? 'sol' : 'luna'} tamano={22} />
    </button>
  );
}

export default function Layout({ children, completo = false }) {
  const { user } = useAuth();
  const { pathname } = useLocation();

  return (
    <div className={`app${user ? ' con-menu' : ''}`}>
      <header className="cabecera">
        <Marca />
        {user ? (
          <>
            <nav className="menu" aria-label="Principal">
              {SECCIONES.map((s) => (
                <Link key={s.a} to={s.a} aria-current={estaEn(pathname, s) ? 'page' : undefined}>
                  <Icono nombre={s.icono} />
                  <span>{s.texto}</span>
                </Link>
              ))}
            </nav>
            <Link to="/comercios?tipo=taller" className="cabecera-ayuda">
              <Icono nombre="ayuda" tamano={20} />
              Ayuda
            </Link>
          </>
        ) : (
          <div className="cabecera-entrar">
            <BotonTema />
            <Link to="/login">Entrar</Link>
            <Link to="/registro" className="boton">Crear cuenta</Link>
          </div>
        )}
      </header>
      <main className={completo ? 'contenido-completo' : 'main-content'}>{children}</main>
    </div>
  );
}
