// Modo claro u oscuro. Sin una eleccion guardada, sigue al dispositivo.
import { useSyncExternalStore } from 'react';

const CLAVE = 'tema';
const raiz = document.documentElement;
const oscuroDelSistema = window.matchMedia('(prefers-color-scheme: dark)');
const oyentes = new Set();

function leer() {
  try {
    const valor = localStorage.getItem(CLAVE);
    return valor === 'claro' || valor === 'oscuro' ? valor : 'auto';
  } catch {
    return 'auto';
  }
}

let eleccion = leer();

const temaDe = (valor) => (valor === 'auto' ? (oscuroDelSistema.matches ? 'oscuro' : 'claro') : valor);

// Color de la barra del navegador en cada modo, igual a --bg.
const BARRA = { claro: '#e4ece6', oscuro: '#16211d' };

function aplicar() {
  raiz.dataset.tema = temaDe(eleccion);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BARRA[raiz.dataset.tema]);
  oyentes.forEach((avisar) => avisar());
}

oscuroDelSistema.addEventListener('change', aplicar);
aplicar();

/** Cambia el tema. Con `origen` ({x, y}), el nuevo se abre en circulo desde ese punto. */
export function cambiarTema(valor, origen) {
  eleccion = valor;
  try {
    if (valor === 'auto') localStorage.removeItem(CLAVE);
    else localStorage.setItem(CLAVE, valor);
  } catch {
    // Sin almacenamiento, la eleccion dura hasta cerrar la pagina.
  }

  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!origen || quieto || !document.startViewTransition || raiz.dataset.tema === temaDe(valor)) {
    aplicar();
    return;
  }
  const { x, y } = origen;
  const radio = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  raiz.classList.add('cambiando-tema');
  const cambio = document.startViewTransition(aplicar);
  cambio.ready
    .then(() =>
      raiz.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radio}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' }
      )
    )
    .catch(() => {});
  cambio.finished.finally(() => raiz.classList.remove('cambiando-tema'));
}

const suscribir = (avisar) => {
  oyentes.add(avisar);
  return () => oyentes.delete(avisar);
};

/** { eleccion: 'auto' | 'claro' | 'oscuro', tema: 'claro' | 'oscuro' } */
export function useTema() {
  const valor = useSyncExternalStore(suscribir, () => eleccion);
  const tema = useSyncExternalStore(suscribir, () => raiz.dataset.tema);
  return { eleccion: valor, tema };
}
