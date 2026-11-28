// Hook PostToolUse de Claude Code: pasa ESLint y Prettier por el archivo editado.
// React/JS/TS: eslint --fix y despues prettier --write. Markdown: prettier --write.
// Exit 2: quedan errores que Claude debe ver y corregir.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, relative, resolve, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

const CODE = new Set([".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs"]);
const MARKDOWN = new Set([".md", ".mdx"]);
const SKIP = new Set(["node_modules", ".next", "references", ".claude", ".agents"]);

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

const input = JSON.parse(readFileSync(0, "utf8"));
const filePath = input.tool_input?.file_path;
if (!filePath) process.exit(0);

const file = resolve(root, filePath);
const rel = relative(root, file);
const ext = extname(file).toLowerCase();

const outside = rel.startsWith("..") || isAbsolute(rel);
if (outside || rel.split(sep).some((part) => SKIP.has(part))) process.exit(0);
if (!CODE.has(ext) && !MARKDOWN.has(ext)) process.exit(0);
if (!existsSync(file)) process.exit(0);

const errors = [];

function run(name, bin, args) {
  const script = resolve(root, "node_modules", bin);
  if (!existsSync(script)) {
    console.error(`${name} no esta instalado: ejecuta "npm install".`);
    process.exit(1);
  }
  const result = spawnSync(process.execPath, [script, ...args, rel], {
    cwd: root,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
    errors.push(`${name} (${rel}):\n${output || result.error?.message}`);
  }
}

// Espacios sobrantes que Prettier conserva (p. ej. dentro de comentarios).
// Ambas reglas respetan el contenido de las plantillas de texto.
const WHITESPACE_RULES = [
  "no-trailing-spaces: error",
  "no-multiple-empty-lines: [error, { max: 1, maxBOF: 0, maxEOF: 0 }]",
];

if (CODE.has(ext)) {
  run("ESLint", "eslint/bin/eslint.js", [
    "--fix",
    "--no-warn-ignored",
    ...WHITESPACE_RULES.flatMap((rule) => ["--rule", rule]),
  ]);
}
run("Prettier", "prettier/bin/prettier.cjs", ["--write", "--log-level=warn"]);

if (errors.length > 0) {
  console.error(errors.join("\n\n"));
  process.exit(2);
}
