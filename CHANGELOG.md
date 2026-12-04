# Changelog

Todas las versiones siguen [Semantic Versioning](https://semver.org/lang/es/).

## [0.1.0] - 2026-12-04

### Agregado
- Extensión Manifest V3 para Chrome y Edge, con solo los permisos `activeTab` y `scripting`:
  no lee ninguna página hasta que haces clic en el ícono y no envía datos a ningún servidor.
- Motor con 13 reglas basadas en WCAG 2.2 (imágenes, formularios, botones, enlaces,
  contraste, idioma, título, encabezados, ids, tabindex, aria-hidden y tamaño táctil).
- Popup con puntuación, conteo por gravedad, problemas agrupados por regla con la
  explicación y cómo corregirlos, en español o inglés según el navegador.
- Resaltado en la página: «Ver» lleva al elemento y oscurece el resto; «Resaltar todo»
  marca todos los problemas con su número. Se dibuja en un Shadow DOM aislado.
- Tienda de ejemplo (`demo/tienda.html`) y prueba de punta a punta con Playwright.
