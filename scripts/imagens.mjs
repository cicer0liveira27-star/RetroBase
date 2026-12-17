// As imagens ficam em texto (base64) em assets/ e viram arquivo antes do build.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
mkdirSync("public", { recursive: true });
for (const f of readdirSync("assets")) if (f.endsWith(".b64")) writeFileSync("public/" + f.slice(0, -4), Buffer.from(readFileSync("assets/" + f, "utf8"), "base64"));
