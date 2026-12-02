# 🔁 Conversor de archivos

*[Read in English](README.md)* · **Addon oficial de Offlined** · MIT

Convierte archivos dentro de Offlined, sin internet. Nada sale de tu ordenador y el original no se toca: cada
resultado es un archivo nuevo en *Offlined Exports*.

## Qué hace

| Desde | A |
|---|---|
| **Imágenes** (JPG, PNG, WebP, BMP, GIF, TIFF, ICO) | JPG, PNG, WebP, BMP o PDF, con calidad y tamaño máximo |
| **Audio** (MP3, WAV, OGG, Opus, FLAC, M4A, AAC, WMA, AMR, AIFF) | MP3, WAV, OGG (Opus), FLAC o M4A (AAC) |
| **Vídeo** (MP4, MKV, MOV, AVI, WebM, WMV, FLV, 3GP, MPEG, TS) | MP4 (H.264), WebM (VP9), GIF animado, o solo el sonido en MP3/WAV; resolución 1080p/720p/480p |
| **Documentos** (Word, ODT, Markdown, HTML, TXT) | Word, ODT, PDF (diálogo de impresión), Markdown, HTML o texto |
| **Hojas de cálculo** (Excel, ODS, CSV) | Excel, ODS, CSV (primera hoja) o HTML |
| **PDF** | PDF más pequeño, un PDF por página, imágenes PNG/JPG por página, Word o texto (solo el texto) |

- **Unir en un PDF**: los PDF y las imágenes de la lista, en ese orden.
- Varios archivos a la vez, con progreso y botón de cancelar en cada uno.
- Dos botones para añadir: **desde Offlined** (una ventana con tus secciones —Vídeo, Música, Imágenes, Librería,
  Otros archivos y Exportaciones— para marcar varios archivos a la vez; no se suben, Offlined los lee en su sitio,
  así que un vídeo grande entra al momento) y **desde Windows** (el explorador de siempre, para cualquier carpeta
  o un USB).
- También puedes soltar archivos en el panel o hacer clic derecho en un archivo de *Archivos Offlined* →
  *Abrir con* → *Convertir…* (también desde la barra que aparece al arrastrar un archivo).

## Cómo funciona

El panel es el addon. El trabajo pesado lo hace el propio Offlined, con lo que ya trae:

- Imágenes, audio, vídeo y comprimir/separar/unir PDF: el servicio de conversión de Offlined (`/api/converter/*`:
  Pillow, el ffmpeg incluido y pypdf), en segundo plano, como mucho dos a la vez.
- Documentos y hojas de cálculo: en el panel, con el código de importar/exportar de las apps *Documento de texto*
  y *Hoja de cálculo* de Offlined.
- PDF a imágenes o texto: en el panel, con el pdf.js de Offlined.

## Dónde se guardan tus datos

El addon no guarda nada. Los archivos convertidos van a `Offlined Data/Exports` del usuario de Offlined que los
convirtió.

## Requisitos y API de Offlined

Offlined 4.0 o posterior. El addon usa:

- `/api/converter/start`, `/api/converter/status`, `/api/converter/cancel`: las conversiones que hace Offlined.
- `/api/media/list`: para mostrar las carpetas de Offlined en *Añadir archivos desde Offlined* (solo lectura).
- `/api/media/file`: solo para leer un archivo de Offlined que el usuario eligió (para documentos, hojas y PDF que
  se convierten en el panel).
- `/api/exports/save-file`: para guardar los resultados hechos en el panel.
- `/addon-panels/notes/…`, `/addon-panels/spreadsheet/…` y `/pdfjs/…`: bibliotecas del propio Offlined (solo
  lectura).
