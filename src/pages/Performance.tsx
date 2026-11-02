import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import PageHead from "../components/PageHead";
import SectionHead from "../components/SectionHead";
import { usePageTitle } from "../components/Layout";
import { REPO } from "../site";
import { BEHIND, MEMORY, RTS, RUN, SCENARIOS, SIZES, src, type Scenario } from "../data/benchmarks";

const num = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: v < 10 ? 2 : v < 100 ? 1 : 0 });
const ms = (v?: number) => (v === undefined ? "—" : v < 1 ? `${(v * 1000).toFixed(0)} µs` : `${num(v)} ms`);

/** Who served the most requests, and by how much over the runner-up (or over Zell when Zell is not first). */
function verdict(s: Scenario) {
  const ranked = [...RTS].sort((a, b) => s.rps[b] - s.rps[a]);
  const first = ranked[0];
  if (first === "Zell") {
    const r = s.rps.Zell / s.rps[ranked[1]];
    return { cls: r < 1.05 ? "even" : "win", text: `Zell first, ${pct(r)} over ${ranked[1]}` };
  }
  const r = s.rps[first] / s.rps.Zell;
  return { cls: r < 1.05 ? "even" : "loss", text: `${first} ${r >= 1.95 ? `${r.toFixed(1)}×` : pct(r)} over Zell` };
}
const pct = (r: number) => (r >= 1.95 ? `${r.toFixed(1)}×` : `+${Math.round((r - 1) * 100)}%`);

/** Adds `on` to an element once it scrolls into view, which starts the bar animation. */
function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { setOn(true); o.disconnect(); } }, { threshold: 0.15 });
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return [ref, on] as const;
}

export default function Performance() {
  usePageTitle("Performance");
  return (
    <>
      <PageHead eyebrow="Performance" title="A web service in Zell, Go, .NET and Rust, losses included">
        <p>
          The scenarios of the TechEmpower Framework Benchmarks, written as an ordinary service on each stack's usual
          HTTP server and PostgreSQL driver (Rust twice: actix-web and axum), run on one dedicated server. Where Zell is
          slower, it says so first.
        </p>
        <nav className="toc" aria-label="Sections">
          <a href="#behind">Where Zell is behind</a>
          <a href="#throughput">Requests per second</a>
          <a href="#memory">Memory</a>
          <a href="#size">Binary size</a>
          <a href="#method">Method</a>
        </nav>
      </PageHead>

      <section className="band alt" id="behind">
        <div className="wrap">
          <SectionHead eyebrow="Honest numbers" title="Where Zell is behind today">
            The scenarios below where Zell is not first, with what is known about the cause.
          </SectionHead>
          <ul className="behind">
            {BEHIND.map(b => (
              <li key={b.what}><strong>{b.what}</strong><span>{b.why}</span></li>
            ))}
          </ul>
        </div>
      </section>

      <Throughput />
      <Memory />
      <SizeBand />

      <section className="band alt" id="method">
        <div className="wrap">
          <SectionHead eyebrow="Method" title="How these numbers were taken">
            One full run on {RUN.date}. Each service answers the same routes with the same response bodies.
          </SectionHead>
          <ul className="method-list">
            <li><strong>Machine.</strong> {RUN.machine} {RUN.pinning}</li>
            <li><strong>Load.</strong> {RUN.load}</li>
            {RUN.versions.map(v => <li key={v.rt}><strong>{v.rt}.</strong> {v.what}.</li>)}
            <li><strong>Database.</strong> The TechEmpower <code>hello_world</code> schema (10,000 rows of <code>world</code>, 12 fortunes). {RUN.pool}</li>
            <li><strong>Caveat.</strong> {RUN.caveat}</li>
            <li>
              To reproduce: the three services and <code>run.sh</code> are in{" "}
              <a href={src("techempower")}>benchmarks/techempower</a>, with build steps in its README. Microbenchmarks of
              the scheduler, the language core and the standard library are in <a href={`${REPO}/tree/master/benchmarks`}>benchmarks/</a>.
            </li>
          </ul>
          <p className="more"><Link to="/why">How the language features behind these numbers look in code →</Link></p>
        </div>
      </section>
    </>
  );
}

function Throughput() {
  const [ref, on] = useInView<HTMLDivElement>();
  return (
    <section className="band" id="throughput">
      <div className="wrap">
        <SectionHead eyebrow={`TechEmpower scenarios · ${RUN.date}`} title="Requests per second">
          {RUN.rounds} Higher is better; p99 latency under each card, lower is better.
        </SectionHead>
        <div ref={ref} className={on ? "bench on" : "bench"}>
          {SCENARIOS.map(s => <ScenarioCard key={s.id} s={s} />)}
        </div>
      </div>
    </section>
  );
}

function ScenarioCard({ s }: { s: Scenario }) {
  const max = Math.max(...RTS.map(rt => s.rps[rt]));
  const v = verdict(s);
  return (
    <div className="metric">
      <div className="metric-head">
        <h3>{s.title}</h3>
        <span className={`verdict ${v.cls}`}>{v.text}</span>
      </div>
      <p className="sub">{s.what}</p>
      {RTS.map(rt => (
        <div className={rt === "Zell" ? "row z" : "row"} key={rt}>
          <span className="lbl">{rt}</span>
          <div className="track"><div className="fill" style={{ "--w": `${(s.rps[rt] / max) * 100}%` } as CSSProperties} /></div>
          <span className="val">{num(s.rps[rt])}</span>
        </div>
      ))}
      <p className="note">p99: {RTS.map(rt => `${rt} ${ms(s.p99[rt])}`).join(" · ")}{s.note && <> — {s.note}</>}</p>
    </div>
  );
}

function Memory() {
  const [ref, on] = useInView<HTMLDivElement>();
  return (
    <section className="band alt" id="memory">
      <div className="wrap">
        <SectionHead eyebrow="Memory" title="Peak resident memory">
          The process's high-water mark (VmHWM) during the same run, lower is better.
        </SectionHead>
        <div ref={ref} className={on ? "bench on" : "bench"}>
          {MEMORY.map(m => {
            const max = Math.max(...RTS.map(rt => m.mb[rt]));
            return (
              <div className="metric" key={m.label}>
                <h3>{m.label}</h3>
                {RTS.map(rt => (
                  <div className={rt === "Zell" ? "row z" : "row"} key={rt}>
                    <span className="lbl">{rt}</span>
                    <div className="track"><div className="fill" style={{ "--w": `${(m.mb[rt] / max) * 100}%` } as CSSProperties} /></div>
                    <span className="val">{m.mb[rt]} MB</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function SizeBand() {
  const [ref, on] = useInView<HTMLDivElement>();
  const max = Math.max(...SIZES.map(s => s.kb));
  return (
    <section className="band" id="size">
      <div className="wrap">
        <SectionHead eyebrow="Binary size" title="Hello world, release build">
          No runtime to ship and no garbage collector to link: a Zell binary carries only the runtime pieces it reaches.
        </SectionHead>
        <p className="meta">
          Zell 0.1.5, <code>zell build --release --target …</code> of <code>examples/hello.zl</code>, cross-built from
          one Windows host. Go 1.24 with <code>-ldflags="-s -w"</code>, from <code>scripts/bench-size.sh</code>.
        </p>
        <div ref={ref} className={on ? "metric sizes on" : "metric sizes"}>
          {SIZES.map(s => (
            <div className={s.zell ? "row z" : "row"} key={s.label}>
              <span className="lbl">{s.label}</span>
              <div className="track"><div className="fill" style={{ "--w": `${Math.max((s.kb / max) * 100, 0.6)}%` } as CSSProperties} /></div>
              <span className="val">{num(s.kb)} KB</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
