import { spawn } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const uiDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const desktopDirectory = path.resolve(uiDirectory, "..");
const tauriScript = path.join(uiDirectory, "node_modules", "@tauri-apps", "cli", "tauri.js");
const cargoDirectory = path.join(os.homedir(), ".cargo", "bin");
process.env.PATH = `${cargoDirectory}${path.delimiter}${process.env.PATH ?? ""}`;

const child = spawn(process.execPath, [tauriScript, ...process.argv.slice(2)], {
  cwd: desktopDirectory,
  stdio: "inherit",
});

child.on("error", (error) => {
  console.error(`Could not start Tauri CLI: ${error.message}`);
  process.exitCode = 1;
});

child.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
