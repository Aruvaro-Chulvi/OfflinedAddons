# 🔁 Conversor de archivos

*[Read in English](README.md)* · **Addon oficial de Offlined** · MIT

Convierte archivos dentro de Offlined, sin internet. Nada sale de tu ordenador y el original no se toca: cada
resultado es un archivo nuevo en *Offlined Exports*.

## Qué hace

| Desde | A |
|---|---|
| **Imágenes** (JPG, PNG, WebP, HEIC/HEIF de iPhone, AVIF, BMP, GIF, TIFF, ICO) | JPG, PNG, WebP, BMP o PDF, con calidad y tamaño máximo; un GIF animado, también a vídeo MP4 o WebM |
| **SVG** | PNG, JPG o WebP (al tamaño que elijas) |
| **Audio** (MP3, WAV, OGG, Opus, FLAC, M4A, AAC, WMA, AMR, AIFF) | MP3, WAV, OGG (Opus), FLAC o M4A (AAC) |
| **Vídeo** (MP4, MKV, MOV, AVI, WebM, WMV, FLV, 3GP, MPEG, TS) | MP4 (H.264), WebM (VP9), GIF animado, o solo el sonido en MP3/WAV; resolución 1080p/720p/480p |
| **Documentos** (Word, ODT, Markdown, HTML, TXT) | Word, ODT, PDF (diálogo de impresión), Markdown, HTML o texto |
| **Hojas de cálculo** (Excel, ODS, CSV, TSV) | Excel, ODS, CSV (primera hoja o una por hoja), TSV o HTML |
| **PDF** | PDF más pequeño, un PDF por página, imágenes PNG/JPG por página, Word o texto (solo el texto), o girado 90°/180°/270°; al separar y al pasar a imágenes o texto, solo las páginas que digas («1-3,5») |

- **Unir en un PDF**: los PDF y las imágenes de la lista, en ese orden (cámbialo con las flechas ▲▼ o arrastrando la
  miniatura). Las imágenes pueden ir a su tamaño o ajustadas a una hoja A4 o Carta, centradas y con márgenes.
- Varios archivos a la vez, con progreso y botón de cancelar en cada uno; al terminar, **Abrir en Archivos** lleva a
  Exportaciones con el resultado resaltado. Si sales del panel, Offlined te avisa cuando acaba.
- Miniatura y tamaño aproximado del resultado cuando se puede calcular (imágenes, audio, vídeo MP4).
- Recuerda, para cada usuario de Offlined, las opciones y el destino elegido para cada tipo de archivo. El botón ⚙
  de una fila cambia la calidad, el tamaño, la resolución o las páginas solo para ese archivo.
- Al convertir documentos y hojas, avisa de lo que se perderá (gráficos, fórmulas, notas al pie…).
- Dos botones para añadir: **desde Offlined** (una ventana con tus secciones —Vídeo, Música, Imágenes, Librería,
  Otros archivos y Exportaciones— para marcar varios archivos a la vez; no se suben, Offlined los lee en su sitio,
  así que un vídeo grande entra al momento) y **desde Windows** (el explorador de siempre, para cualquier carpeta
  o un USB).
- También puedes soltar archivos en el panel o hacer clic derecho en un archivo de *Archivos Offlined* →
  *Abrir con* → *Convertir…* (también desde la barra que aparece al arrastrar un archivo).

## Cómo funciona

El panel es el addon. El trabajo pesado lo hace el propio Offlined, con lo que ya trae:

- Imágenes, audio, vídeo y comprimir/separar/girar/unir PDF: el servicio de conversión de Offlined
  (`/api/converter/*`: Pillow, el ffmpeg incluido y pypdf), en segundo plano, como mucho dos a la vez. Las fotos
  HEIC/HEIF las abre el ffmpeg de Offlined (o pillow-heif, si está instalado).
- Documentos y hojas de cálculo: en el panel, con el código de importar/exportar de las apps *Documento de texto*
  y *Hoja de cálculo* de Offlined. Con Offlined 5.0 o posterior se conservan las notas al pie y las notas al final;
  los comentarios, entre Word y OpenDocument (los demás formatos no los guardan, y el panel lo avisa).
- PDF a imágenes o texto: en el panel, con el pdf.js de Offlined.
- SVG: en el panel, dibujado como imagen (sus scripts no se ejecutan).

## Dónde se guardan tus datos

Los archivos convertidos van a `Offlined Data/Exports` del usuario de Offlined que los convirtió. Las preferencias
(opciones y destino por tipo de archivo) se guardan en el almacén del addon, una sección por usuario.

## Requisitos y API de Offlined

Offlined 4.0 o posterior. El addon usa:

- `/api/converter/start`, `/status`, `/jobs`, `/cancel`, `/formats` y `/probe`: las conversiones que hace Offlined,
  la lista de formatos y los datos para el tamaño estimado.
- `/api/addons/file-converter/storage` y `/api/users/session`: las preferencias de cada usuario.
- `/api/media/thumb`: miniaturas de los archivos de Offlined.
- `/api/media/list`: para mostrar las carpetas de Offlined en *Añadir archivos desde Offlined* (solo lectura).
- `/api/media/file`: solo para leer un archivo de Offlined que el usuario eligió (para documentos, hojas y PDF que
  se convierten en el panel).
- `/api/exports/save-file`: para guardar los resultados hechos en el panel.
- `/addon-panels/notes/…`, `/addon-panels/spreadsheet/…` y `/pdfjs/…`: bibliotecas del propio Offlined (solo
  lectura).
