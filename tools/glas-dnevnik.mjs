// Posname vsa besedila igre Andrejev dnevnik živali: node tools/glas-dnevnik.mjs (ključ je na strežniku, glej glas.py)
import { allSpeech } from "../games/dnevnik/data.js"; import { writeFileSync } from "node:fs"; import { spawnSync } from "node:child_process"; import { tmpdir } from "node:os"; import { join } from "node:path";
const f = join(tmpdir(), "glas-dnevnik.json"); writeFileSync(f, JSON.stringify(allSpeech()));
process.exit(spawnSync("python3", [new URL("glas.py", import.meta.url).pathname, f, new URL("../assets/dnevnik-zivali/glas", import.meta.url).pathname, ...process.argv.slice(2)], { stdio: "inherit" }).status);
