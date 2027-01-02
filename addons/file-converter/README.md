# 🔁 File converter

*[Leer en español](README.es.md)* · **Official Offlined addon** · MIT

Convert files inside Offlined, offline. Nothing leaves your computer and the original is never changed: every
result is a new file in *Offlined Exports*.

## What it does

| From | To |
|---|---|
| **Images** (JPG, PNG, WebP, iPhone HEIC/HEIF, AVIF, BMP, GIF, TIFF, ICO) | JPG, PNG, WebP, BMP or PDF, with quality and maximum size; an animated GIF also to MP4 or WebM video |
| **SVG** | PNG, JPG or WebP (at the size you choose) |
| **Audio** (MP3, WAV, OGG, Opus, FLAC, M4A, AAC, WMA, AMR, AIFF) | MP3, WAV, OGG (Opus), FLAC or M4A (AAC) |
| **Video** (MP4, MKV, MOV, AVI, WebM, WMV, FLV, 3GP, MPEG, TS) | MP4 (H.264), WebM (VP9), animated GIF, or only its sound as MP3/WAV; resolution 1080p/720p/480p |
| **Documents** (Word, ODT, Markdown, HTML, TXT) | Word, ODT, PDF (print dialog), Markdown, HTML or text |
| **Spreadsheets** (Excel, ODS, CSV, TSV) | Excel, ODS, CSV (first sheet or one per sheet), TSV or HTML |
| **PDF** | Smaller PDF, one PDF per page, PNG/JPG images per page, Word or text (text only), or rotated 90°/180°/270°; when splitting or turning into images or text, only the pages you say ("1-3,5") |

- **Join into one PDF**: the PDFs and images of the list, in that order (change it with the ▲▼ arrows or by dragging
  the thumbnail). Images can keep their size or be fitted to an A4 or Letter page, centred and with margins.
- Several files at once, with progress and a cancel button for each; when done, **Open in Files** goes to Exports
  with the result highlighted. If you leave the panel, Offlined tells you when it finishes.
- Thumbnail and approximate size of the result when it can be worked out (images, audio, MP4 video).
- Remembers, for each Offlined user, the options and the target chosen for each type of file. The ⚙ button of a
  row changes quality, size, resolution or pages for that file only.
- When converting documents and sheets, it warns about what will be lost (charts, formulas, footnotes…).
- Two buttons to add files: **from Offlined** (a window with your sections — Video, Music, Images, Library, Other
  files and Exports — to tick several files at once; they are not uploaded, Offlined reads them where they are, so
  a big video goes in at once) and **from Windows** (the usual file dialog, for any folder or a USB stick).
- You can also drop files on the panel, or right-click a file in *Offlined Files* → *Open with* → *Convert…* (also
  from the drop bar when you drag a file).

## How it works

The panel is the addon. The heavy work is done by Offlined itself, with what it already carries:

- Images, audio, video and PDF compress/split/rotate/join: Offlined's converter service (`/api/converter/*`:
  Pillow, the bundled ffmpeg and pypdf), in the background, at most two at a time. HEIC/HEIF photos are opened by
  Offlined's ffmpeg (or pillow-heif, if installed).
- Documents and spreadsheets: in the panel, with the import/export code of Offlined's *Text document* and
  *Spreadsheet* apps. With Offlined 5.0 or later, footnotes and endnotes are kept; comments are kept between Word and
  OpenDocument (the other formats cannot store them, and the panel says so).
- PDF to images or text: in the panel, with Offlined's pdf.js.
- SVG: in the panel, drawn as an image (its scripts don't run).

## Where your data is kept

Converted files go to `Offlined Data/Exports` of the Offlined user who converted them. Preferences (options and
target per type of file) are kept in the addon's storage, one section per user.

## Requirements and Offlined API

Offlined 4.0 or later. The addon uses:

- `/api/converter/start`, `/status`, `/jobs`, `/cancel`, `/formats` and `/probe`: the conversions done by Offlined,
  the list of formats and the data for the estimated size.
- `/api/addons/file-converter/storage` and `/api/users/session`: each user's preferences.
- `/api/media/thumb`: thumbnails of Offlined files.
- `/api/media/list`: to show Offlined's folders in *Add files from Offlined* (read only).
- `/api/media/file`: only to read an Offlined file the user chose (for documents, sheets and PDFs converted in the
  panel).
- `/api/exports/save-file`: to save the results made in the panel.
- `/addon-panels/notes/…`, `/addon-panels/spreadsheet/…` and `/pdfjs/…`: Offlined's own libraries (read only).
