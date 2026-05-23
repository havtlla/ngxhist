export type Bucket = "minute" | "hour";

export interface Options {
  file: string;
  by: Bucket;
}

const USAGE = "usage: ngxhist <access.log|-> [--by minute|hour]";

export function parseArgs(argv: string[]): Options {
  let file = "";
  let by: Bucket = "minute";

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--by") {
      const value = argv[i + 1];
      if (value !== "minute" && value !== "hour") {
        throw new Error(USAGE);
      }
      by = value;
      i += 1;
    } else if (arg === "--help" || arg === "-h") {
      throw new Error(USAGE);
    } else if (arg.startsWith("-") && arg !== "-") {
      throw new Error(USAGE);
    } else if (file === "") {
      file = arg;
    } else {
      throw new Error(USAGE);
    }
  }

  if (file === "") {
    throw new Error(USAGE);
  }

  return { file, by };
}

export function usage(): string {
  return USAGE;
}
