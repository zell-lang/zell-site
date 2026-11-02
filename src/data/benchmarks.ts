// Benchmark results for /performance: the TechEmpower-style service in
// benchmarks/techempower of zell-lang/zell, all services in one run on the dedicated
// server (currently a short one: run.sh 1 with D=10, RUN.rounds says so on the page).
// Replace the whole set from a new run of all services, never by editing single numbers.
import { REPO } from "../site";

export type Rt = "Zell" | "Go" | ".NET" | "actix-web" | "axum";

export const RTS: Rt[] = ["Zell", "Go", ".NET", "actix-web", "axum"];

export const src = (dir: string) => `${REPO}/tree/master/benchmarks/${dir}`;

export const RUN = {
  date: "2026-11-02",
  rounds: "One short round (10 s per scenario after a 5 s warm-up): differences under about 5% are noise.",
  machine: "AMD EPYC 9554, 32 vCPU, Ubuntu 26.04 (Linux 7.0), PostgreSQL 18.6 on the same host.",
  pinning: "Service on CPUs 0–15, PostgreSQL on 16–23, wrk on 24–31.",
  load: "wrk, 8 threads, 256 connections: 5 s warm-up, then 10 s measured; one round, services one after another.",
  versions: [
    { rt: "Zell" as Rt, what: "Zell 0.2.1 release toolchain, zell build --release (no LTO), std net.http + database.sql (PostgreSQL driver)" },
    { rt: "Go" as Rt, what: "Go 1.27.3, net/http + pgx/v5 pgxpool, encoding/json" },
    { rt: ".NET" as Rt, what: ".NET 10.0.114, ASP.NET Core minimal API (Kestrel) + Npgsql, System.Text.Json" },
    { rt: "actix-web" as Rt, what: "Rust 1.99.1, actix-web 4.18 + tokio-postgres 0.7 through deadpool-postgres 0.14, serde_json; release profile with LTO" },
    { rt: "axum" as Rt, what: "Rust 1.99.1, axum 0.8.9 (Tokio 1.54, hyper 1.12) with the same database code as actix-web" },
  ],
  pool: "64 database connections per service.",
  caveat: "The Rust services hold one pooled connection for a whole request; the Zell, Go and .NET services take one from the pool per query, which matters for multiple queries and updates.",
};

/** One scenario: requests per second and p99 latency in ms per runtime. */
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
    rps: { Zell: 635585, Go: 465124, ".NET": 520610, "actix-web": 580768, axum: 627452 },
    p99: { Zell: 0.444, Go: 4.26, ".NET": 1.39, "actix-web": 0.454, axum: 0.713 },
  },
  {
    id: "pipelined", title: "Plaintext, pipelined", what: "The same, 16 requests per write, as in TechEmpower's plaintext test",
    rps: { Zell: 2500521, Go: 597639, ".NET": 2995441, "actix-web": 6787760, axum: 1414599 },
    p99: { Zell: 2.83, Go: 119.5, axum: 5.2 },
    note: "wrk reports no latency for .NET and actix-web in this mode.",
  },
  {
    id: "json", title: "JSON", what: "GET /json, one small object serialized per request",
    rps: { Zell: 635859, Go: 451573, ".NET": 536267, "actix-web": 578854, axum: 626430 },
    p99: { Zell: 0.441, Go: 4.46, ".NET": 1.01, "actix-web": 0.457, axum: 0.724 },
  },
  {
    id: "db", title: "Single query", what: "GET /db, one row by a random key",
    rps: { Zell: 209351, Go: 181201, ".NET": 212982, "actix-web": 236335, axum: 234729 },
    p99: { Zell: 1.6, Go: 3.75, ".NET": 2.6, "actix-web": 1.6, axum: 1.31 },
  },
  {
    id: "queries", title: "Multiple queries", what: "GET /queries?queries=20, 20 rows one query at a time",
    rps: { Zell: 12581, Go: 12009, ".NET": 11607, "actix-web": 12115, axum: 12856 },
    p99: { Zell: 21.4, Go: 24.2, ".NET": 24.1, "actix-web": 23.0, axum: 21.6 },
  },
  {
    id: "fortunes", title: "Fortunes", what: "GET /fortunes, all rows, sort, HTML escaping and a page",
    rps: { Zell: 178745, Go: 129111, ".NET": 190812, "actix-web": 229501, axum: 222376 },
    p99: { Zell: 1.95, Go: 4.52, ".NET": 2.93, "actix-web": 1.54, axum: 1.4 },
  },
  {
    id: "updates", title: "Updates", what: "GET /updates?queries=20, 20 reads and 20 writes",
    rps: { Zell: 5142, Go: 4935, ".NET": 4772, "actix-web": 4898, axum: 5169 },
    p99: { Zell: 52.6, Go: 55.8, ".NET": 57.9, "actix-web": 56.5, axum: 53.6 },
  },
  {
    id: "cached", title: "Cached queries", what: "GET /cached-queries?count=20, 20 random rows from memory",
    rps: { Zell: 558741, Go: 343972, ".NET": 495261, "actix-web": 586391, axum: 594483 },
    p99: { Zell: 0.91, Go: 7.54, ".NET": 2.44, "actix-web": 0.454, axum: 0.806 },
  },
];

/** Peak resident memory of each service in MB (VmHWM), before and after the database scenarios. */
export const MEMORY: { label: string; mb: Record<Rt, number> }[] = [
  { label: "Plaintext and JSON only", mb: { Zell: 20, Go: 57, ".NET": 168, "actix-web": 19, axum: 18 } },
  { label: "The whole run, with the database", mb: { Zell: 43, Go: 57, ".NET": 195, "actix-web": 21, axum: 26 } },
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
  { what: "Pipelined plaintext: actix-web serves 2.7× more, .NET 1.2× more (Zell is 1.8× axum and 4× Go)", why: "Responses to a batch already leave in one write (0.2.1). What remains is per-request work: reference counting through the handler chain (about 40% of the profile), a header map and request objects allocated per request. Borrowed arguments in the compiler are the planned fix." },
  { what: "Fortunes: actix-web 28% ahead, axum 24%, .NET 7%; single query: both Rust servers 12–13% ahead", why: "Plain HTTP is not the gap (Zell leads plaintext and JSON), so the cost is on the path from a database row to the response: the driver's row decoding, allocations and reference counts. Not profiled yet; the service is also built without LTO." },
  { what: "Memory with the database: 43 MB against 21–26 MB for Rust (Go 57 MB, .NET 195 MB)", why: "Without the database Zell is level with Rust at 18–20 MB. 0.2.1 already cut this from 150 MB (dead objects of cyclic types were kept in the cycle collector's buffers); the rest is not profiled yet." },
  { what: "Cached queries: axum 6% ahead, actix-web 5%", why: "Close to parity after 0.2.1 gave every thread its own random generator (it was 3.8× behind .NET in 0.2.0)." },
];
