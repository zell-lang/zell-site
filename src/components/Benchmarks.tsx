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
    rows: [["Zell", 634187], ["Go", 454004], [".NET", 533364]] },
  { title: "Multiple queries", sub: "Requests per second, 20 PostgreSQL queries each · higher is better", higherIsBetter: true, unit: "",
    rows: [["Zell", 12573], ["Go", 12001], [".NET", 11613]] },
  { title: "p99 latency, plaintext", sub: "Milliseconds at 256 connections", unit: " ms",
    rows: [["Zell", 0.45], ["Go", 4.3], [".NET", 1.41]] },
  { title: "Memory, plaintext and JSON", sub: "Peak resident memory of the service, MB", unit: " MB",
    rows: [["Zell", 18], ["Go", 56], [".NET", 164]] },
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
        <SectionHead eyebrow="Performance" title="Measured against Go and .NET">
          The TechEmpower scenarios as an ordinary web service on each language's standard stack and PostgreSQL,
          Zell 0.2.0, medians of three rounds on a dedicated 32-vCPU server. Lower is better unless marked.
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
          .NET is ahead on pipelined plaintext (2.5×) and cached queries (3.8×, Go 2.6×).{" "}
          <Link to="/performance">Every scenario, including where Zell is behind, with the machine and the method →</Link>
        </p>
      </div>
    </section>
  );
}
