<div align="center">

<img src="public/icons/icon-128.png" width="72" alt="">

# Accesa

**Auditor de accesibilidad para tu navegador.**
Revisa cualquier página contra WCAG 2.2 en milisegundos y te señala, sobre la propia página,
cada imagen sin descripción, cada texto ilegible y cada botón sin nombre.

[![CI](https://github.com/HugoDavidRS/accesa/actions/workflows/ci.yml/badge.svg)](https://github.com/HugoDavidRS/accesa/actions/workflows/ci.yml)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-4338ca)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Chrome · Edge · Firefox](https://img.shields.io/badge/Chrome%20·%20Edge%20·%20Firefox-compatible-0f172a)
![Licencia](https://img.shields.io/badge/licencia-MIT-blue)

<img src="docs/img/captura.png" alt="Accesa analizando una tienda en línea: la página con los problemas marcados y el popup con la puntuación" width="860">

</div>

## ¿Por qué?

En México y en el mundo, millones de personas navegan con lector de pantalla, con baja visión o
solo con teclado. La mayoría de los problemas que les impiden comprar o llenar un formulario son
fáciles de corregir, pero difíciles de ver si no los buscas. Accesa los busca por ti:

- **13 reglas basadas en WCAG 2.2**, incluido el nuevo criterio 2.5.8 de tamaño táctil.
- **Contraste real**: calcula el color de fondo efectivo mezclando transparencias y opacidad de
  todos los ancestros, como lo vería el usuario.
- **Te lleva al problema**: «Ver» desplaza la página hasta el elemento y oscurece lo demás;
  «Resaltar todo» numera cada hallazgo sobre la página.
- **Explica cómo corregirlo**, en español o inglés según tu navegador.
- **Exporta** el reporte en Markdown (listo para un issue) o JSON.
- **Privada por diseño**: solo pide `activeTab` y `scripting`. No puede leer ninguna página
  hasta que haces clic en el ícono y no envía nada a ningún servidor.

## Instalación

### Desde un release (recomendado)
1. Descarga `accesa-chrome-vX.Y.Z.zip` de [Releases](https://github.com/HugoDavidRS/accesa/releases/latest) y descomprímelo.
2. Abre `chrome://extensions` (o `edge://extensions`) y activa el **Modo de desarrollador**.
3. Clic en **Cargar descomprimida** y elige la carpeta.

En Firefox usa `accesa-firefox-vX.Y.Z.zip` desde `about:debugging` → *Cargar complemento temporal*.

### Desde el código
```powershell
git clone https://github.com/HugoDavidRS/accesa.git
cd accesa
npm ci
npm run build          # Chrome y Edge -> dist\
npm run build:firefox  # Firefox -> dist-firefox\
```

## Uso

Abre cualquier página y haz clic en el ícono de Accesa (o presiona **Alt+Shift+A**).

| Popup (modo oscuro) | «Ver» un problema concreto |
| --- | --- |
| <img src="docs/img/popup-oscuro.png" width="300" alt="Popup en modo oscuro"> | <img src="docs/img/ver-problema.png" width="520" alt="La página oscurecida con el enlace de contraste insuficiente resaltado"> |

La puntuación (0-100) es el porcentaje de reglas que pasan, ponderado por gravedad
(crítico 10, grave 6, moderado 3, menor 1), igual que Lighthouse: una regla falla con un caso o
con cuarenta, y el número de casos se ve en el detalle.

## Reglas

| Regla | WCAG | Gravedad | Qué revisa |
| --- | --- | --- | --- |
| `image-alt` | 1.1.1 | Crítico | `<img>`, `input[type=image]`, `area` y `svg[role=img]` sin texto alternativo (`alt=""` decorativo es válido) |
| `form-label` | 4.1.2 | Crítico | Campos sin etiqueta, o con solo `placeholder` |
| `button-name` | 4.1.2 | Crítico | Botones vacíos o con solo un ícono |
| `color-contrast` | 1.4.3 | Grave | Texto por debajo de 4.5:1 (3:1 si es grande) |
| `link-name` | 2.4.4 | Grave | Enlaces vacíos o genéricos («clic aquí», «leer más») |
| `html-lang` | 3.1.1 | Grave | `<html lang>` ausente o inválido |
| `document-title` | 2.4.2 | Grave | `<title>` vacío |
| `aria-hidden-focus` | 4.1.2 | Grave | Elementos enfocables dentro de `aria-hidden="true"` |
| `duplicate-id` | 1.3.1 | Grave | Ids repetidos que se usan en `for` o `aria-*` |
| `heading-order` | 1.3.1 | Moderado | Encabezados que saltan niveles (h2 → h4) |
| `page-has-h1` | 2.4.6 | Moderado | Página sin `<h1>` visible |
| `tabindex-positive` | 2.4.3 | Moderado | `tabindex` mayor que 0 |
| `target-size` | 2.5.8 | Moderado | Objetivos menores a 24 × 24 px (salvo enlaces dentro de un párrafo) |

> Las pruebas automáticas encuentran solo una parte de los problemas de accesibilidad. Úsala
> como primer filtro y prueba también con teclado y con un lector de pantalla (NVDA es gratis).

## Arquitectura

```mermaid
flowchart LR
    P[Popup<br/>popup.ts + view.ts] -- "scripting.executeScript<br/>(clic del usuario = activeTab)" --> C
    subgraph Pestaña activa · mundo aislado
        C[content/audit.ts] --> M[core/audit.ts]
        M --> R[13 reglas<br/>core/rules]
        R --> D[core/dom.ts<br/>nombre accesible · visibilidad]
        R --> K[core/color.ts<br/>contraste WCAG]
        C --> O[overlay.ts<br/>Shadow DOM]
    end
    C -- "Report (JSON)" --> P
    P --> E[export.ts<br/>Markdown · JSON]
```

- **`src/core`** no usa ninguna API de la extensión: recibe un `Document` y devuelve un reporte.
  Por eso se prueba con jsdom y se podría reutilizar en un CLI o en CI.
- El script de contenido corre en el **mundo aislado** de la extensión: la página no puede leer
  ni alterar la API ni el reporte (la prueba e2e lo verifica).
- El resaltado vive en un **Shadow DOM**: los estilos de la página no lo rompen y él no rompe la
  página.
- Todo texto que viene de la página se pinta con `textContent`, nunca con `innerHTML`.

## Desarrollo

```powershell
npm ci
npm run check      # tipos + ESLint + 42 pruebas + build
npm run coverage   # cobertura (mínimo 90 % de líneas, 85 % de ramas)
npm run build; npm run e2e   # carga la extensión real en Chromium con Playwright
npm run zip        # accesa-chrome-vX.zip y accesa-firefox-vX.zip
npm run watch      # recompila al guardar
```

`demo/tienda.html` es una tienda de café con 9 tipos de problema puestos a propósito; es la que
usa la prueba de punta a punta (puntuación esperada: 27/100).

Cada versión se publicó con su propio pull request; el historial está en
[CHANGELOG.md](CHANGELOG.md) y en [Releases](https://github.com/HugoDavidRS/accesa/releases).

## Licencia

[MIT](LICENSE) © Hugo David Rosas Labra
