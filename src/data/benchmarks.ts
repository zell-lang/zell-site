// Benchmark results for /performance: the TechEmpower-style service in
// benchmarks/techempower of zell-lang/zell, one full run on a dedicated server.
// Replace the whole set only from a new full run on that server (run.sh, 3 rounds),
// never by editing single numbers.
import { REPO } from "../site";

export type Rt = "Zell" | "Go" | ".NET";

export const RTS: Rt[] = ["Zell", "Go", ".NET"];

export const src = (dir: string) => `${REPO}/tree/master/benchmarks/${dir}`;

export const RUN = {
  date: "2026-11-02",
  machine: "AMD EPYC 9554, 32 vCPU, Ubuntu 26.04 (Linux 7.0), PostgreSQL 18.6 on the same host.",
  pinning: "Service on CPUs 0–15, PostgreSQL on 16–23, wrk on 24–31.",
  load: "wrk, 8 threads, 256 connections: 5 s warm-up, then 15 s measured; 3 rounds, services interleaved; medians.",
  versions: [
    { rt: "Zell" as Rt, what: "Zell 0.2.0 release toolchain, zell build --release, std net.http + database.sql (PostgreSQL driver)" },
    { rt: "Go" as Rt, what: "Go 1.27.3, net/http + pgx/v5 pgxpool, encoding/json" },
    { rt: ".NET" as Rt, what: ".NET 10.0.114, ASP.NET Core minimal API (Kestrel) + Npgsql, System.Text.Json" },
  ],
  pool: "64 database connections per service.",
};

/** One scenario: requests per second (median) and p99 latency in ms per runtime. */
export interface Scenario {
  id: string;
  title: string;
  what: string;
  rps: Record<Rt, number>;
  p99: Partial<Record<Rt, number>>;
  note?: string;
}

export const SCENARIOS: Scenario[] = [
  {
    id: "plaintext", title: "Plaintext", what: "GET /plaintext, a 13-byte body, one request per write",
    rps: { Zell: 634719, Go: 464026, ".NET": 519953 }, p99: { Zell: 0.45, Go: 4.3, ".NET": 1.41 },
  },
  {
    id: "pipelined", title: "Plaintext, pipelined", what: "The same, 16 requests per write, as in TechEmpower's plaintext test",
    rps: { Zell: 1204827, Go: 595086, ".NET": 3005547 }, p99: { Zell: 5.86, Go: 107.9 },
    note: "wrk reports no latency for .NET in this mode.",
  },
  {
    id: "json", title: "JSON", what: "GET /json, one small object serialized per request",
    rps: { Zell: 634187, Go: 454004, ".NET": 533364 }, p99: { Zell: 0.44, Go: 4.45, ".NET": 1.05 },
  },
  {
    id: "db", title: "Single query", what: "GET /db, one row by a random key",
    rps: { Zell: 204173, Go: 180964, ".NET": 213369 }, p99: { Zell: 2.73, Go: 3.77, ".NET": 2.64 },
  },
  {
    id: "queries", title: "Multiple queries", what: "GET /queries?queries=20, 20 rows one query at a time",
    rps: { Zell: 12573, Go: 12001, ".NET": 11613 }, p99: { Zell: 21.4, Go: 24.2, ".NET": 24.2 },
  },
  {
    id: "fortunes", title: "Fortunes", what: "GET /fortunes, all rows, sort, HTML escaping and a page",
    rps: { Zell: 178992, Go: 129290, ".NET": 190491 }, p99: { Zell: 1.96, Go: 4.57, ".NET": 2.85 },
  },
  {
    id: "updates", title: "Updates", what: "GET /updates?queries=20, 20 reads and 20 writes",
    rps: { Zell: 5128, Go: 4864, ".NET": 4768 }, p99: { Zell: 53.0, Go: 60.8, ".NET": 58.0 },
  },
  {
    id: "cached", title: "Cached queries", what: "GET /cached-queries?count=20, 20 random rows from memory",
    rps: { Zell: 131860, Go: 339542, ".NET": 496087 }, p99: { Zell: 3.98, Go: 8.01, ".NET": 2.39 },
  },
];

/** Peak resident memory of each service in MB (VmHWM), before and after the database scenarios. */
export const MEMORY: { label: string; mb: Record<Rt, number> }[] = [
  { label: "Plaintext and JSON only", mb: { Zell: 18, Go: 56, ".NET": 164 } },
  { label: "The whole run, with the database", mb: { Zell: 146, Go: 56, ".NET": 187 } },
];

/** Hello-world sizes; Zell measured with zell 0.1.5 `build --release`, Go from bench-size.sh (stripped). */
export const SIZES: { label: string; kb: number; zell: boolean }[] = [
  { label: "Zell, linux-amd64", kb: 45, zell: true },
  { label: "Zell, linux-arm64", kb: 47, zell: true },
  { label: "Zell, windows-amd64", kb: 101, zell: true },
  { label: "Zell, macos-arm64", kb: 105, zell: true },
  { label: "Go, linux-amd64, stripped", kb: 1404, zell: false },
];

/** Where Zell is behind in this run, why, and what is planned. Shown at the top of the page. */
export const BEHIND: { what: string; why: string }[] = [
  { what: "Cached queries: 2.6× fewer requests than Go, 3.8× fewer than .NET", why: "Each request draws twenty random numbers, and random.IntN takes one process-wide lock that sixteen threads contend for. The likely fix is a per-thread generator; not yet confirmed by a profile." },
  { what: "Pipelined plaintext: 2.5× fewer requests than .NET (still 2× Go)", why: "net.http appears to write each response separately instead of gathering the responses to one batch of pipelined requests into one write. Under investigation." },
  { what: "Single query (4%) and fortunes (6%) behind .NET", why: "Close to parity after the database work in 0.2.0; Go is behind on both. The service was built without LTO, which the release toolchain does not yet bundle." },
  { what: "Memory with the database: 146 MB against Go's 56 MB", why: "Without the database the service peaks at 18 MB. Where the growth under database load goes has not been profiled yet." },
];
