import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import SectionHead from "./SectionHead";

interface Metric {
  title: string;
  sub: string;
  higherIsBetter?: boolean;
  unit: string;
  rows: [lang: string, value: number][];
}

const METRICS: Metric[] = [
  { title: "JSON", sub: "Requests per second, TechEmpower /json · higher is better", higherIsBetter: true, unit: "",
    rows: [["Zell", 635859], ["Go", 451573], [".NET", 536267], ["actix-web", 578854], ["axum", 626430]] },
  { title: "p99 latency, plaintext", sub: "Milliseconds at 256 connections", unit: " ms",
    rows: [["Zell", 0.44], ["Go", 4.26], [".NET", 1.39], ["actix-web", 0.45], ["axum", 0.71]] },
  { title: "Fortunes", sub: "Requests per second: query, sort, HTML page · higher is better", higherIsBetter: true, unit: "",
    rows: [["Zell", 178745], ["Go", 129111], [".NET", 190812], ["actix-web", 229501], ["axum", 222376]] },
  { title: "Memory, whole run with PostgreSQL", sub: "Peak resident memory of the service, MB", unit: " MB",
    rows: [["Zell", 43], ["Go", 57], [".NET", 195], ["actix-web", 21], ["axum", 26]] },
];

/** Bars are scaled to the largest value in each metric. */
export default function Benchmarks() {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { setOn(true); o.disconnect(); } }, { threshold: 0.3 });
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);

  return (
    <section className="band" id="performance">
      <div className="wrap">
        <SectionHead eyebrow="Performance" title="Measured against Go, .NET and Rust">
          The TechEmpower scenarios as an ordinary web service on each stack's usual HTTP server and PostgreSQL driver,
          Zell 0.2.1, one short round on a dedicated 32-vCPU server. Lower is better unless marked.
        </SectionHead>
        <div className={on ? "bench on" : "bench"} ref={ref}>
          {METRICS.map(m => {
            const max = Math.max(...m.rows.map(r => r[1]));
            return (
              <div className="metric" key={m.title}>
                <h3>{m.title}</h3>
                <p className="sub">{m.sub}</p>
                {m.rows.map(([lang, v]) => (
                  <div className={lang === "Zell" ? "row z" : "row"} key={lang}>
                    <span className="lbl">{lang}</span>
                    <div className="track">
                      <div className="fill" style={{ "--w": `${(v / max) * 100}%` } as CSSProperties} />
                    </div>
                    <span className="val">{v.toLocaleString("en-US")}{m.unit}</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        <p className="bench-note">
          Rust is ahead with the database (fortunes +24–28%, memory 21–26 MB) and actix-web on pipelined plaintext (2.7×).{" "}
          <Link to="/performance">Every scenario, including where Zell is behind, with the machine and the method →</Link>
        </p>
      </div>
    </section>
  );
}
