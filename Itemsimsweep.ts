#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, rmSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";

interface Item {
  category: string;
  name: string;
  bytes: number;
  lastUsed: Date;
  remove: () => void;
}

const DEV = join(homedir(), "Library", "Developer");
const DAY = 86_400_000;

function sizeOf(path: string): number {
  try {
    const out = execFileSync("du", ["-sk", path], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    return Number(out.split("\t")[0]) * 1024;
  } catch {
    return 0;
  }
}

/** Each folder directly inside `root` is one removable item. */
function folders(category: string, root: string): Item[] {
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const path = join(root, entry.name);
      return {
        category,
        name: entry.name,
        bytes: sizeOf(path),
        lastUsed: statSync(path).mtime, // approximation of "last used"
        remove: () => rmSync(path, { recursive: true, force: true }),
      };
    });
}

interface Device {
  udid: string;
  name: string;
  state: string;
  dataPath: string;
  lastBootedAt?: string;
}

function simulators(): Item[] {
  let devices: Device[];
  try {
    const json = execFileSync("xcrun", ["simctl", "list", "devices", "--json"], { encoding: "utf8" });
    devices = Object.values(JSON.parse(json).devices as Record<string, Device[]>).flat();
  } catch {
    console.error("Skipping simulators: could not run simctl.");
    return [];
  }
  return devices
    .filter((d) => d.state === "Shutdown" && existsSync(d.dataPath))
    .map((d) => ({
      category: "Simulator",
      name: d.name,
      bytes: sizeOf(d.dataPath),
      lastUsed: d.lastBootedAt ? new Date(d.lastBootedAt) : statSync(d.dataPath).mtime,
      remove: () => void execFileSync("xcrun", ["simctl", "delete", d.udid]),
    }));
}

const gb = (bytes: number) => `${(bytes / 1e9).toFixed(1)} GB`;

function print(items: Item[]): void {
  for (const i of [...items].sort((a, b) => b.bytes - a.bytes)) {
    const age = Math.floor((Date.now() - i.lastUsed.getTime()) / DAY);
    console.log(`${i.category.padEnd(15)} ${gb(i.bytes).padStart(9)} ${`${age}d`.padStart(6)}  ${i.name}`);
  }
  console.log(`\nTotal: ${gb(items.reduce((sum, i) => sum + i.bytes, 0))}`);
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      "older-than": { type: "string", default: "30d" },
      "dry-run": { type: "boolean", default: false },
      "include-archives": { type: "boolean", default: false },
    },
  });

  const command = positionals[0];
  const match = /^(\d+)d$/.exec(values["older-than"]);
  if ((command !== "scan" && command !== "clean") || positionals.length > 1 || !match) {
    console.error("Usage: simsweep <scan|clean> [--older-than 30d] [--dry-run] [--include-archives]");
    process.exitCode = 2;
    return;
  }

  const items = [
    ...folders("DerivedData", join(DEV, "Xcode", "DerivedData")),
    ...folders("Device Support", join(DEV, "Xcode", "iOS DeviceSupport")),
    ...simulators(),
    // Archives can hold debug symbols for shipped apps.
    ...(command === "scan" || values["include-archives"]
      ? folders("Archives", join(DEV, "Xcode", "Archives"))
      : []),
  ];

  if (command === "scan") return print(items);

  const cutoff = Date.now() - Number(match[1]) * DAY;
  const stale = items.filter((i) => i.lastUsed.getTime() < cutoff);
  if (stale.length === 0) return console.log("Nothing to clean.");

  print(stale);
  if (values["dry-run"]) return console.log("Dry run: nothing was deleted.");

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question("Permanently delete these? (y/N) ");
  rl.close();
  if (answer.trim().toLowerCase() !== "y") return console.log("Nothing changed.");

  for (const item of stale) {
    try {
      item.remove();
    } catch {
      console.error(`Could not delete ${item.name}`);
      process.exitCode = 1;
    }
  }
  console.log("Done.");
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
