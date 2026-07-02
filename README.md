# ngxhist

Read nginx access logs as a stream and emit status-code counts per minute
or hour as JSONL. Invalid lines are skipped and counted on stderr.

```sh
node --experimental-strip-types src/cli.ts access.log --by minute
```

Sample output:

```json
{"bucket":"2024-05-01T12:34Z","status":"200","count":3}
```

Use `--by hour` for hourly buckets, or pass `-` to read stdin.
Tests: `npm test`.
