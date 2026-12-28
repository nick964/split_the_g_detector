"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Expand, MapPin, RotateCcw } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import BarSearch from "../components/BarSearch";
import ScoreReveal from "./ScoreReveal";
import styles from "./result.module.css";

export default function ScanResult({ result, time, onPost, onRetry, initialNearby, replay }) {
  const [posted, setPosted] = useState(null);
  const [posting, setPosting] = useState(false);
  const score = (result.score * 100).toFixed(1) + "%";

  // A tall upload preview can leave the window scrolled past the new score.
  useEffect(() => { window.scrollTo(0, 0); }, []);

  async function post(place) {
    setPosting(true);
    try {
      await onPost?.(place);
      setPosted(place);
    } finally {
      setPosting(false);
    }
  }

  return (
    <section className={styles.result} aria-label="Your scan result">
      <div className={styles.summary}>
        <Dialog>
          <DialogTrigger className={styles.photo} aria-label="Enlarge your split photo">
            <img src={result.processedUrl} alt="Foam line measured against the center of the G" />
            <span><Expand size={16} /></span>
          </DialogTrigger>
          <DialogContent className="w-[94vw] rounded-xl p-4" aria-describedby={undefined}>
            <DialogTitle className="pr-6 text-2xl">Your split · {score}</DialogTitle>
            <div className="pour-full"><img src={result.processedUrl} alt="Full split measurement" /></div>
          </DialogContent>
        </Dialog>
        <ScoreReveal key={replay} score={result.score} grade={result.letterGrade} time={time} />
      </div>

      <div className={styles.panel}>
        {posted ? (
          <div role="status" className="text-center">
            <h2><Check />{onPost ? "Added to the Bar Wall!" : "Preview complete"}</h2>
            <p className="my-3 font-semibold">{posted.displayName}</p>
            {onPost ? (
              <Link className="pub-button mx-auto" href={`/bar-wall?bar=${encodeURIComponent(posted.id)}`}>
                View Bar Wall <ArrowRight size={18} />
              </Link>
            ) : <p>Nothing was published. Try again to test another bar.</p>}
          </div>
        ) : (
          <>
            <h2><MapPin size={23} />Where was this pint?</h2>
            <BarSearch inline initialNearby={initialNearby} onConfirm={post} busy={posting} />
          </>
        )}
      </div>
      <button className="pub-link mx-auto py-3 text-sm" disabled={posting} onClick={onRetry}>
        <RotateCcw size={16} />Try again
      </button>
    </section>
  );
}
