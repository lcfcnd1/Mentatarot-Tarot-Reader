import { spawn, execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const url = "http://localhost:5173";
const state = ".wrangler/local.pid";
const log = ".wrangler/local.log";
const action = process.argv[2]?.toLowerCase();
mkdirSync(".wrangler", { recursive: true });

function active() {
  try {
    const pid = Number(readFileSync(state, "utf8"));
    process.kill(pid, 0); // Solo comprueba que el proceso existe.
    return pid;
  } catch { return null; }
}

async function serve() {
  const { createServer } = await import("vite");
  const server = await createServer({ server: { host: "localhost", port: 5173, strictPort: true } });
  await server.listen();
  const stop = ".wrangler/stop-" + process.pid;
  rmSync(stop, { force: true });
  writeFileSync(state, String(process.pid));
  while (!existsSync(stop)) await wait(350);
  await server.close();
  rmSync(stop, { force: true });
  rmSync(state, { force: true });
  process.exit(0);
}

function prepare() {
  if (!existsSync("node_modules/vite/bin/vite.js") || !existsSync("node_modules/wrangler/bin/wrangler.js")) {
    execFileSync("cmd.exe", ["/d", "/c", "npm.cmd ci"], { stdio: "inherit" });
  }
  if (!existsSync(".dev.vars")) {
    const vars = readFileSync(".dev.vars.example", "utf8")
      .replace(/^SESSION_SECRET=.*$/m, "SESSION_SECRET=" + randomBytes(32).toString("hex"));
    writeFileSync(".dev.vars", vars, { flag: "wx" });
  }
  mkdirSync("dist/client/client", { recursive: true });
  const latest = readdirSync("migrations").filter(name => name.endsWith(".sql")).sort().at(-1);
  const marker = ".wrangler/state/v3/d1/" + latest + ".ready";
  if (existsSync(marker)) return;
  console.log("Preparando la base local...");
  const wrangler = "node_modules/wrangler/bin/wrangler.js";
  const db = ["mentatarot-db", "--local"];
  execFileSync(process.execPath, [wrangler, "d1", "migrations", "apply", ...db], { stdio: ["ignore","inherit","inherit"] });
  writeFileSync(marker, "");
}

async function main() {
  if (action === "serve") return serve();
  const pid = active();
  if (action === "parar" && pid) {
    writeFileSync(".wrangler/stop-" + pid, "");
    for (let i = 0; i < 60 && active() === pid; i++) await wait(250);
    if (active() === pid) throw Error("No se pudo confirmar el cierre. Revisa " + log);
    console.log("MentaTarot se detuvo.");
    return;
  }
  if (action === "estado" || action === "parar" || pid) {
    console.log(pid ? "MentaTarot en marcha: " + url : "No hay una instancia activa iniciada desde el menu.");
    return;
  }
  if (action !== "iniciar") throw Error("Usa iniciar, parar o estado.");
  prepare();
  console.log("Iniciando MentaTarot...");
  const fd = openSync(log, "w");
  const child = spawn(process.execPath, [process.argv[1], "serve"], {
    detached: true, windowsHide: true, stdio: ["ignore", fd, fd],
  });
  child.unref();
  for (let i = 0; i < 120 && child.exitCode === null; i++) {
    await wait(500);
    if (active() !== child.pid) continue;
    try {
      const response = await fetch(url + "/api/health", { signal: AbortSignal.timeout(2000) });
      if ((await response.json()).ok) {
        console.log("MentaTarot listo: " + url);
        return;
      }
    } catch { /* El Worker todavia se esta iniciando. */ }
  }
  throw Error("No se pudo confirmar el inicio. Revisa " + log);
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
