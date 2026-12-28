"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Trophy, ScanLine } from "lucide-react";
import Link from "next/link";
import PourGallery from "@/app/components/PourGallery";

export default function RankingsPage() {
  const [pours, setPours] = useState([]);
  const [today, setToday] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    setToday(start.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }));
    const params = new URLSearchParams({ start: start.toISOString(), end: end.toISOString() });
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError(false);
    async function load() {
      try {
        const response = await fetch(`/api/daily-champs?${params}`, { signal });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!signal.aborted) setPours(data.pours);
      } catch {
        if (!signal.aborted) setError(true);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }
    load();
    const midnight = setTimeout(() => setRefresh(value => value + 1), end.getTime() - Date.now() + 100);
    return () => { controller.abort(); clearTimeout(midnight); };
  }, [refresh]);

  return (
    <section className="wrap page-pad">
      <div className="gallery-heading">
        <div>
          <p className="eyebrow"><Trophy size={18} />{today}</p>
          <h1 className="page-title">Daily Champs</h1>
        </div>
        <div className="flex items-center gap-4">
          {pours.length > 0 && <span className="font-semibold text-sm">
            {pours.length} {pours.length === 1 ? "split" : "splits"} · {pours.filter(pour => pour.letterGrade === "A").length} graded A
          </span>}
          <button className="round-action" aria-label="Refresh scores" disabled={loading} onClick={() => setRefresh(value => value + 1)}>
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>
      {error && <div role="alert" className="my-5 text-center">Couldn’t refresh the scores.{" "}
        <button className="underline" onClick={() => setRefresh(value => value + 1)}>Try again</button>
      </div>}
      {loading && !pours.length && <div role="status" aria-label="Loading today's splits" className="pour-grid">
        {[1,2,3,4].map(n => <div key={n} className="aspect-[3/5] rounded-xl bg-amber-100/60 animate-pulse" />)}
      </div>}
      {!loading && !error && !pours.length && <h2 className="text-center text-3xl py-12">First pint of the day is up for grabs.</h2>}
      <PourGallery pours={pours} />
      <div className="flex justify-center mt-10">
        <Link href="/scan" className="pub-button"><ScanLine size={20} />Score your pint</Link>
      </div>
    </section>
  );
}
