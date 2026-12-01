import { readFile } from "node:fs/promises";
import { relative } from "node:path";
import type { Plugin } from "vite";

function isEjsId(id: string): boolean {
    const path = id.split("?", 1)[0]!;
    return path.endsWith(".ejs");
}

export function ejsPlugin(): Plugin {
    return {
        name: "ejs",
        enforce: "pre",
        async load(id) {
            if (!isEjsId(id)) return;

            const file = id.split("?", 1)[0]!;
            const src = await readFile(file, "utf-8");
            const filename = relative(import.meta.dirname, file);

            // Never `compile().toString()` — that wrapper references `opts` and breaks in the browser.
            return `
import ejs from "ejs";
const __src = ${JSON.stringify(src)};
const __filename = ${JSON.stringify(filename)};
export default function ejsTemplate(data) {
  return ejs.render(__src, { env: data, ...data }, {
    strict: true,
    localsName: "env",
    filename: __filename,
    rmWhitespace: true,
  });
}
`;
        },
    };
}
