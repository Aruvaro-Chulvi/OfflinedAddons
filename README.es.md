# Offlined Addons

[English](README.md) · **Español**

**Addons para [Offlined](https://www.offlined.org): herramientas nuevas para la biblioteca y el espacio de trabajo sin conexión, hechas por la
comunidad, revisadas y firmadas antes de llegar al ordenador de nadie.**

[![Check addons](https://github.com/Aruvaro-Chulvi/OfflinedAddons/actions/workflows/check.yml/badge.svg)](https://github.com/Aruvaro-Chulvi/OfflinedAddons/actions/workflows/check.yml)
[![Último catálogo](https://img.shields.io/github/v/release/Aruvaro-Chulvi/OfflinedAddons?label=cat%C3%A1logo)](https://github.com/Aruvaro-Chulvi/OfflinedAddons/releases/latest)
[![SDK](https://img.shields.io/badge/docs-Addon%20SDK-5649ff)](docs/sdk/es/README.md)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-informational)](LICENSE)

Offlined guarda Wikipedia, mapas, tus archivos, correo, calendario y una IA local en tu propio ordenador, sin
necesidad de internet. Un **addon** le añade una herramienta más: una pequeña página web que Offlined abre en su
menú **Addons**. Todos los addons de este repositorio se pueden instalar desde dentro de Offlined con un clic, en
**Addons → Gestionar addons → Addons disponibles**.

## Addons disponibles

| | Addon | Qué hace | |
|---|---|---|---|
| 🔢 | **[Classic Games Sudoku](addons/sudoku/)** | Sudoku clásico con ocho niveles, de muy fácil a mortal, generador propio, pistas que explican cada técnica, sonido y efectos. | Oficial |
| ♟️ | **[Classic Games Ajedrez](addons/chess/)** | Ajedrez contra el ordenador: cuatro niveles, reloj opcional, pistas, piezas que se deslizan con sonido y motor propio. | Oficial |
| ⭕ | **[Classic Games Circuito](addons/circuit/)** | Dibuja un único circuito cerrado alrededor de los números (tipo Slitherlink): seis niveles, generador propio, sonido y efectos. | Oficial |
| 💣 | **[Classic Games Buscaminas](addons/minesweeper/)** | Despeja el tablero sin pisar minas: cuatro niveles, tableros que se resuelven sin adivinar, sonido y efectos. | Oficial |
| 🧮 | **[Classic Games Calcudoku](addons/calcudoku/)** | Números sin repetir y jaulas con + − × ÷: seis niveles que se distinguen por la técnica que piden, de 4×4 a 9×9. | Oficial |
| 🔳 | **[Generador de QR](addons/qr-generator/)** | Códigos QR de enlaces, Wi‑Fi, contactos, eventos y más: colores, formas, logo, PNG/SVG y hojas de etiquetas. | Oficial |
| 🔁 | **[Conversor de archivos](addons/file-converter/)** | Convierte imágenes, audio, vídeo, documentos, hojas de cálculo y PDF; comprime, separa o une PDF. Todo en tu ordenador. | Oficial |
| ✈️ | **[Arcade Flow Sky Defender](addons/sky-guardians/)** | Survival de combate aéreo sobre una gran ciudad de dibujos animados: defiende una torre de comunicaciones gigante de un ataque sin pausas y mira cuánto tiempo aguanta en pie. | Oficial |
| 🏁 | **[Arcade Flow Offlined Karts](addons/offlined-karts/)** | Carreras de karts en familia por 24 circuitos en 16 escenarios de dibujo animado: solo o todos juntos, con el móvil de mando. Medallas, fantasmas y copas. | Oficial |
| 🎉 | **[Edu Games Wiki Party](addons/wikiparty/)** | Un concurso familiar para el salón: la tele o el ordenador muestra el tablero y hasta 8 móviles son los pulsadores, sin internet. O juega solo contra Michael Knowledge. | Oficial |
| 🔗 | **[Edu Games Wiki Links](addons/wiki-links/)** | Llega de un artículo de Wikipedia a otro usando solo sus enlaces, en tu Wikipedia descargada: contrarreloj, mínimos saltos o partida libre. | Oficial |
| 🌍 | **[Edu Games Aprende Geografía](addons/learn-geography/)** | Países, capitales, banderas, ríos y maravillas del mundo sobre un mapa atlas, con repaso espaciado, retos y logros. | Oficial |
| 🔭 | **[Edu Games Aprende Astronomía](addons/learn-astronomy/)** | Constelaciones, estrellas, planetas y objetos Messier en un cielo interactivo, con repaso espaciado, retos y logros. | Oficial |

Las apps de oficina (hoja de cálculo, documentos de texto, pizarra y notas de audio) vienen integradas en Offlined 4,
así que ya no son addons; sus últimas versiones como addon se conservan en el historial de git
([etiqueta `addons-2026-12-03d`](https://github.com/Aruvaro-Chulvi/OfflinedAddons/tree/addons-2026-12-03d/withdrawn)).

La lista completa y actualizada está en [`catalog.json`](catalog.json); los paquetes firmados están en la
[última versión publicada](https://github.com/Aruvaro-Chulvi/OfflinedAddons/releases/latest).

### Novedades del 2 de enero de 2027 (para Offlined 5)

- **Edu Games Wiki Party (nuevo):** un concurso familiar en el que hasta 8 móviles de casa son los pulsadores. También se puede jugar solo.
- **Arcade Flow Offlined Karts (nuevo):** carreras de karts en 24 circuitos, cada uno conduciendo con su móvil.
- **Arcade Flow Sky Defender 3.0:** una ciudad de dibujos animados, un único ataque sin pausas y partidas en familia para hasta 4 personas con sus móviles.
- En los tres, la tele puede ser la pantalla sin cables: abre en su navegador la dirección que enseña la sala.
- **Compartir en la red local** vuelve a formar parte de Offlined (menú Archivos), así que deja de ser un addon.
- Estos tres juegos necesitan **Offlined 5.0.0**. Los demás addons siguen funcionando desde Offlined 4.

### Novedades del 1 de diciembre de 2026

- **Conversor de archivos 1.0 (nuevo):** el conversor del menú Oficina de Offlined 4 pasa a ser un addon, así que
  solo lo instala quien lo quiere. Una vez instalado, vuelve *Convertir…* al clic derecho de Archivos Offlined.
- **Compartir en la red local 1.0 (nuevo):** compartir con Jellyfin, del menú Archivos de Offlined 4, pasa a ser un
  addon. Desinstalarlo apaga Jellyfin y guarda su configuración; al volver a instalarlo, todo sigue como estaba.
- **Escoba y Mus, retirados por ahora:** volverán cuando estén mucho más mejorados. Las copias ya instaladas siguen
  funcionando; su código está en el historial de git
  ([etiqueta `addons-2026-12-03d`](https://github.com/Aruvaro-Chulvi/OfflinedAddons/tree/addons-2026-12-03d/withdrawn)).

### Novedades del 27 de noviembre de 2026

- **Escoba 1.2 y Mus 1.2** (retirados desde el 1 de diciembre): las cartas se mueven con su sonido: el reparto, las capturas, los descartes y las cartas
  que se destapan al final de la mano.
- **Sudoku, Calcudoku, Circuito, Buscaminas y Ajedrez 1.1:** ajuste de sonido y efectos (las filas completas se
  iluminan, las aperturas se propagan en onda, las piezas de ajedrez se deslizan). Cada pista cuenta una sola vez por
  posición, la pista explica la técnica y los récords solo cuentan las partidas sin pistas.
- **Calcudoku 1.1:** técnicas nuevas (pares ocultos, suma de la línea, tríos desnudos, X-Wing); cada nivel pide su
  propio razonamiento, no solo un tablero más grande.
- **Arcade Flow Sky Defender 1.4:** menús con mando o teclado, enemigos élite y un jefe que crece, una racha más
  justa, la opción «Reducir efectos» y un entrenamiento más completo.
- **Generador de QR 1.2.1:** correcciones en los eventos de día completo y en el logo.

## Crea el tuyo

Si sabes escribir una página web, sabes escribir un addon: sin paso de compilación, sin framework, sin código de servidor.

1. Lee el **[SDK de addons](docs/sdk/es/README.md)**: diez minutos hasta tu primer addon.
2. Copia [`templates/hello-world`](templates/hello-world/) a `addons/<tu-id>/`.
3. Pruébalo en Offlined: `python tools/package.py addons/<tu-id>` y luego instala el `.zip`.
4. Abre una pull request. Consulta **[CONTRIBUTING.es.md](CONTRIBUTING.es.md)**.

## Cómo llega un addon a Offlined

```
pull request ──► comprobación automática ──► revisión del mantenedor ──► merge ──► versión firmada ──► Offlined
```

- **Comprobación automática**: [`tools/validate.py`](tools/validate.py) se ejecuta en cada pull request: el
  manifiesto, los archivos, que no use internet, el aumento de versión y una lista de los datos de Offlined que
  usa el addon. También construye un paquete de prueba para que lo pruebes.
- **Revisión**: una persona lee el código y prueba el addon ([guía de revisión](docs/REVIEW.es.md)). Solo el
  mantenedor puede hacer el merge.
- **Firma**: los addons aprobados se empaquetan y se firman con la clave de Offlined, sin conexión, en el
  ordenador del mantenedor. Offlined instala los addons firmados sin avisos y rechaza cualquier paquete que se
  haya modificado después de firmarlo.
- **Catálogo**: cada versión publicada incluye todos los addons aprobados y `catalog.json`. Offlined lee la más reciente.

Los addons que no están en el catálogo se pueden compartir igualmente como archivos `.zip`; Offlined los instala
tras mostrar un aviso y los marca como «No verificado».

## Qué hay aquí

| | |
|---|---|
| [`addons/`](addons/) | Una carpeta por cada addon aprobado: `addon.json`, `frontend/`, `README.md`. |
| [`docs/sdk/`](docs/sdk/es/README.md) | El SDK de addons: manifiesto, panel, almacenamiento y API, publicación, seguridad. |
| [`templates/`](templates/) | Puntos de partida para addons nuevos. |
| [`tools/`](tools/) | `validate.py` (la comprobación), `package.py` (paquetes de prueba), `publish.py` (versión firmada, solo para el mantenedor). |
| [`catalog.json`](catalog.json) | El catálogo de la última versión publicada ([formato](docs/catalog-format.md)). |

## Licencia

Las herramientas, la documentación y la plantilla están bajo la [licencia MIT](LICENSE). Cada addon tiene su propia
licencia abierta, indicada en su `addon.json` (los oficiales son MIT). `catalog.json` es CC0.

Offlined, y el nombre y el logotipo de Offlined, pertenecen a Álvaro C. Chulvi.

## Parte del ecosistema Offlined

Offlined es una app de escritorio que se nutre de varios repositorios abiertos; la [página del ecosistema](https://www.offlined.org/es/ecosistema/) muestra cómo encajan.

- [Offlined](https://github.com/Aruvaro-Chulvi/OFFLINED) — la propia app de escritorio (README y avisos de problemas).
- [Offlined Addons](https://github.com/Aruvaro-Chulvi/OfflinedAddons) (este repositorio) — addons y su SDK, para el menú **Addons** de la app.
- [Offlined Guided Tours](https://github.com/Aruvaro-Chulvi/OfflinedTours) — tours guiados para **Mapas 3D en vuelo**.
- [Offlined Landmarks 3D](https://github.com/Aruvaro-Chulvi/OfflinedLandmarks3D) — monumentos en 3D para **Mapas 3D en vuelo**.
- [Offlined Sea 3D Models](https://github.com/Aruvaro-Chulvi/OfflinedSea3DModels) — pecios y arrecifes en 3D para **Wiki Submarino**.
- [Offlined Sea Charts](https://github.com/Aruvaro-Chulvi/OfflinedSeaCharts) — faros, boyas y balizas de OpenStreetMap para **Mares y Océanos**.
- [Offlined Seafloor](https://github.com/Aruvaro-Chulvi/OfflinedSeafloor) — relieve del fondo marino de GEBCO para **Mares y Océanos**.
- [WikiClassroom](https://github.com/Aruvaro-Chulvi/OfflinedWikiClassroom) — cursos escolares interactivos para **WikiAula**.
- [WikiTrees](https://github.com/Aruvaro-Chulvi/OfflinedWikiTrees) — árboles de temas de Wikipedia para **WikiÁrboles**.
- [offlined.org](https://www.offlined.org/) — la web: descargas, guías y novedades.
