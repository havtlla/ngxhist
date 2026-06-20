import test from "node:test";
import assert from "node:assert/strict";
import { Histogram, bucketKey, parseLogLine, parseNginxDate } from "../src/histogram.ts";

const LINE = '127.0.0.1 - - [10/Oct/2023:13:55:36 +0000] "GET / HTTP/1.1" 200 612 "-" "curl/8"';

test("parse nginx date", () => {
  const at = parseNginxDate("10/Oct/2023:13:55:36 +0000");
  assert.ok(at);
  assert.equal(at.toISOString(), "2023-10-10T13:55:36.000Z");
});

test("apply positive offset", () => {
  const at = parseNginxDate("10/Oct/2023:13:55:36 +0230");
  assert.ok(at);
  assert.equal(at.toISOString(), "2023-10-10T11:25:36.000Z");
});

test("reject bad date", () => {
  assert.equal(parseNginxDate("10/Foo/2023:13:55:36 +0000"), null);
  assert.equal(parseNginxDate("not a date"), null);
});

test("bucket minute and hour", () => {
  const at = new Date("2023-10-10T13:55:36.000Z");
  assert.equal(bucketKey(at, "minute"), "2023-10-10T13:55Z");
  assert.equal(bucketKey(at, "hour"), "2023-10-10T13:00Z");
});

test("parse log line", () => {
  const entry = parseLogLine(LINE);
  assert.ok(entry);
  assert.equal(entry.status, "200");
  assert.equal(entry.at.toISOString(), "2023-10-10T13:55:36.000Z");
});

test("ignore malformed lines", () => {
  assert.equal(parseLogLine("garbage"), null);
  assert.equal(parseLogLine('1.2.3.4 - - [bad] "GET /" 200 1'), null);
});

test("count status codes", () => {
  const histogram = new Histogram();
  assert.equal(histogram.addLine(LINE, "minute"), true);
  assert.equal(histogram.addLine(LINE, "minute"), true);
  assert.deepEqual(histogram.records(), [
    { bucket: "2023-10-10T13:55Z", status: "200", count: 2 },
  ]);
});

test("sort records by bucket and status", () => {
  const histogram = new Histogram();
  histogram.addLine(LINE, "hour");
  histogram.addLine(LINE.replace(" 200 ", " 404 "), "hour");
  histogram.addLine(LINE.replace("13:55:36", "14:05:36"), "hour");
  assert.deepEqual(
    histogram.records().map((record) => `${record.bucket} ${record.status}`),
    ["2023-10-10T13:00Z 200", "2023-10-10T13:00Z 404", "2023-10-10T14:00Z 200"],
  );
});
