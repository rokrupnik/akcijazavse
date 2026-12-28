// Posname vsa besedila igre Mesar na kolinah: node tools/glas-koline.mjs (ključ je na strežniku, glej glas.py)
import { allSpeech } from "../games/koline/data.js"; import { writeFileSync } from "node:fs"; import { spawnSync } from "node:child_process"; import { tmpdir } from "node:os"; import { join } from "node:path";
const f = join(tmpdir(), "glas-koline.json"); writeFileSync(f, JSON.stringify(allSpeech()));
process.exit(spawnSync("python3", [new URL("glas.py", import.meta.url).pathname, f, new URL("../assets/koline/glas", import.meta.url).pathname, ...process.argv.slice(2)], { stdio: "inherit" }).status);
