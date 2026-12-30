const TRAZOS = {
  inicio: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  rodadas: 'M9 16.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0zM22 16.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0zM5.5 16.5 9 9h6l3.5 7.5M9 9l3.5 7.5L15 9M14 6h2.5',
  lugares: 'M12 21s7-6 7-11.5a7 7 0 0 0-14 0C5 15 12 21 12 21zM14.5 9.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  perfil: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21c0-4.5 3.5-7 8-7s8 2.5 8 7',
  sol: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  luna: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z',
  atras: 'M15 5l-7 7 7 7',
  adelante: 'M9 5l7 7-7 7',
  estrella: 'M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z',
  corazon: 'M12 20S3.500 14.800 3.500 9A4.500 4.500 0 0 1 12 6.900 4.500 4.500 0 0 1 20.500 9C20.500 14.800 12 20 12 20z',
  ayuda: 'M14.7 6.3a4 4 0 0 0-5.4 5.1L3.6 17a2 2 0 0 0 0 2.8l.6.6a2 2 0 0 0 2.8 0l5.6-5.7a4 4 0 0 0 5.1-5.4l-2.5 2.5-2.6-.4-.4-2.6z',
};

/** Icono decorativo: siempre va acompanado de texto o de un aria-label. */
export default function Icono({ nombre, tamano = 24, lleno = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamano}
      height={tamano}
      fill={lleno ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={TRAZOS[nombre]} />
    </svg>
  );
}
