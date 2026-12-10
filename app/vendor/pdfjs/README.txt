pdf.js (pdfjs-dist 6.5.438 from npm, Apache-2.0, https://github.com/mozilla/pdf.js), unmodified.
Files: build/pdf.min.mjs, build/pdf.worker.min.mjs, LICENSE; wasm/ holds only the no-wasm JavaScript fallbacks for JPEG 2000 and JBIG2 images with their licences (no .wasm files, so the app needs no wasm-unsafe-eval).
Loaded by src/app/pdf.js only after a PDF is dropped. Counted against the vendor cap (2.5 MB), not the code budget.
