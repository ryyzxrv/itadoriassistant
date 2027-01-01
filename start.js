// Jalankan bot lewat file ini (node start.js) supaya .restart menyalakan ulang bot
import { spawn } from "child_process";

let child;
function run(restarted) {
  child = spawn(process.execPath, ["--max-http-header-size=65536", "index.js"], {
    stdio: "inherit",
    env: { ...process.env, SUPERVISED: "1", ...(restarted && { RESTARTED: "true", RESTART_TIME: String(Date.now()) }) },
  });
  child.on("exit", (code) => {
    if (code === 42) return setTimeout(() => run(true), 1500);
    process.exit(code ?? 1);
  });
}
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
run(false);
