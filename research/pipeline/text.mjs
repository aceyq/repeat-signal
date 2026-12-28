// Reads PDFs with the same copy of PDF.js the study tool uses: node text.mjs <pdf folder> <text folder>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const vendor = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "study", "vendor");
globalThis.DOMMatrix ??= class {}; // Only drawing needs it, and nothing is drawn here.
globalThis.Path2D ??= class {};
globalThis.ImageData ??= class {};
const warn = console.log;
console.log = () => {}; // PDF.js suggests another build for Node. This one reads text correctly.
const pdfjs = await import(pathToFileURL(path.join(vendor, "pdf.min.mjs")));
console.log = warn;
pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(path.join(vendor, "pdf.worker.min.mjs")).href;

const [from, to] = process.argv.slice(2);
fs.mkdirSync(to, { recursive: true });
let done = 0, bad = 0;
for (const f of fs.readdirSync(from).filter((x) => x.endsWith(".pdf")).sort()) {
  const out = path.join(to, f.replace(/\.pdf$/, ".json"));
  if (fs.existsSync(out)) continue;
  try {
    const d = await pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(path.join(from, f))), isEvalSupported: false, verbosity: 0 }).promise;
    const pages = [];
    for (let n = 1; n <= d.numPages; n++) {
      const p = await d.getPage(n);
      const c = await p.getTextContent();
      pages.push(c.items.map((i) => i.str + (i.hasEOL ? "\n" : "")).join(""));
      p.cleanup();
    }
    fs.writeFileSync(out + ".part", JSON.stringify(pages));
    fs.renameSync(out + ".part", out);
    await d.destroy();
    if (++done % 25 === 0) console.log(`${done} read`);
  } catch (e) {
    bad++;
    console.log(`${f}: ${e.message}`);
  }
}
console.log(`${done} read, ${bad} could not be opened`);
process.exit(bad ? 1 : 0);
