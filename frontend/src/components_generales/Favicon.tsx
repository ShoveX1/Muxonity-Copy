import { useEffect } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

export function Favicon() {
  useEffect(() => {
    // Renderizamos un SVG que replique el estilo del logo del sistema (solo el cuadro slate rotado)
    const svg = renderToStaticMarkup(
      <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Cuadrado oscuro rotado (sin fondo blanco externo) */}
        <g transform="translate(32, 32) rotate(12)">
          <rect x="-26" y="-26" width="52" height="52" rx="10" fill="#0F172A"/>
          
          {/* Icono de edificio compensando la rotación */}
          <g transform="rotate(-12)">
            <path 
              d="M3 21h18M9 8h1m4 0h1m-5 4h1m4 0h1m-5 4h1m4 0h1M5 21V3a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v18" 
              transform="scale(1.4) translate(-12, -12)"
              stroke="#00A19A" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              fill="none"
            />
          </g>
        </g>
      </svg>
    );

    const href = `data:image/svg+xml,${encodeURIComponent(svg)}`;

    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = 'image/svg+xml';
    link.href = href;
  }, []);

  return null;
}


