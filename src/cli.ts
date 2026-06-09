#!/usr/bin/env node
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import { parseArgs, usage } from "./args.ts";
import { Histogram } from "./histogram.ts";

async function run(argv: string[]): Promise<number> {
  let options;
  try {
    options = parseArgs(argv);
  } catch {
    process.stderr.write(`${usage()}\n`);
    return 2;
  }

  const input = options.file === "-" ? process.stdin : createReadStream(options.file, "utf8");
  const lines = createInterface({ input, crlfDelay: Infinity });
  const histogram = new Histogram();
  let skipped = 0;

  for await (const line of lines) {
    if (line.trim() === "") continue;
    if (!histogram.addLine(line, options.by)) skipped += 1;
  }

  for (const record of histogram.records()) {
    process.stdout.write(`${JSON.stringify(record)}\n`);
  }

  if (skipped > 0) {
    process.stderr.write(`skipped ${skipped} line${skipped === 1 ? "" : "s"}\n`);
  }

  return 0;
}

export async function main(argv: string[]): Promise<number> {
  try {
    return await run(argv);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`ngxhist: ${message}\n`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
