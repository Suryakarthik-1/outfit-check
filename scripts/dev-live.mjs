import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const port = process.argv[2] ?? "3000";
if (process.argv.length > 3 || !/^\d{1,5}$/.test(port) || Number(port) < 1024 || Number(port) > 65535 || String(Number(port)) !== port) {
  console.error("Usage: npm run dev:live -- [port between 1024 and 65535]");
  process.exit(1);
}

const cli = createRequire(import.meta.url).resolve("next/dist/bin/next");
const hostname = "127.0.0.1";
const child = spawn(process.execPath, [cli, "dev", "--hostname", hostname, "--port", port], {
  stdio: "inherit",
  env: { ...process.env, NODE_ENV: "development", OUTFIT_LOOPBACK_LAUNCH: "1", OUTFIT_AI_ORIGIN: `http://${hostname}:${port}` },
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("error", (error) => { console.error(error.message); process.exitCode = 1; });
child.on("exit", (code) => { process.exitCode = code ?? 0; });
