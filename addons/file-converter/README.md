# 🔁 File converter

*[Leer en español](README.es.md)* · **Official Offlined addon** · MIT

Convert files inside Offlined, offline. Nothing leaves your computer and the original is never changed: every
result is a new file in *Offlined Exports*.

## What it does

| From | To |
|---|---|
| **Images** (JPG, PNG, WebP, BMP, GIF, TIFF, ICO) | JPG, PNG, WebP, BMP or PDF, with quality and maximum size |
| **Audio** (MP3, WAV, OGG, Opus, FLAC, M4A, AAC, WMA, AMR, AIFF) | MP3, WAV, OGG (Opus), FLAC or M4A (AAC) |
| **Video** (MP4, MKV, MOV, AVI, WebM, WMV, FLV, 3GP, MPEG, TS) | MP4 (H.264), WebM (VP9), animated GIF, or only its sound as MP3/WAV; resolution 1080p/720p/480p |
| **Documents** (Word, ODT, Markdown, HTML, TXT) | Word, ODT, PDF (print dialog), Markdown, HTML or text |
| **Spreadsheets** (Excel, ODS, CSV) | Excel, ODS, CSV (first sheet) or HTML |
| **PDF** | Smaller PDF, one PDF per page, PNG/JPG images per page, Word or text (text only) |

- **Join into one PDF**: the PDFs and images of the list, in that order.
- Several files at once, with progress and a cancel button for each.
- Two buttons to add files: **from Offlined** (a window with your sections — Video, Music, Images, Library, Other
  files and Exports — to tick several files at once; they are not uploaded, Offlined reads them where they are, so
  a big video goes in at once) and **from Windows** (the usual file dialog, for any folder or a USB stick).
- You can also drop files on the panel, or right-click a file in *Offlined Files* → *Open with* → *Convert…* (also
  from the drop bar when you drag a file).

## How it works

The panel is the addon. The heavy work is done by Offlined itself, with what it already carries:

- Images, audio, video and PDF compress/split/join: Offlined's converter service (`/api/converter/*`: Pillow, the
  bundled ffmpeg and pypdf), in the background, at most two at a time.
- Documents and spreadsheets: in the panel, with the import/export code of Offlined's *Text document* and
  *Spreadsheet* apps.
- PDF to images or text: in the panel, with Offlined's pdf.js.

## Where your data is kept

The addon keeps nothing. Converted files go to `Offlined Data/Exports` of the Offlined user who converted them.

## Requirements and Offlined API

Offlined 4.0 or later. The addon uses:

- `/api/converter/start`, `/api/converter/status`, `/api/converter/cancel`: the conversions done by Offlined.
- `/api/media/list`: to show Offlined's folders in *Add files from Offlined* (read only).
- `/api/media/file`: only to read an Offlined file the user chose (for documents, sheets and PDFs converted in the
  panel).
- `/api/exports/save-file`: to save the results made in the panel.
- `/addon-panels/notes/…`, `/addon-panels/spreadsheet/…` and `/pdfjs/…`: Offlined's own libraries (read only).
