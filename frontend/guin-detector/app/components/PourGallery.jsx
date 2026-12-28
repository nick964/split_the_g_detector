"use client";

import { useState } from "react";
import { Clock, MapPin, Trophy, ImageOff, ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

function PourPhoto({ pour, full = false }) {
  const [failed, setFailed] = useState([]);
  const src = [pour.url, pour.imageUrl, pour.processedUrl].find(url => url && !failed.includes(url));
  if (!src) return (
    <span className="flex h-full items-center justify-center flex-col gap-2 text-sm text-stone-600">
      <ImageOff />Photo unavailable
    </span>
  );
  return <img src={src} alt={`Guinness split by ${pour.userName}`} loading={full ? "eager" : "lazy"}
    onError={() => setFailed(previous => [...previous, src])} />;
}

function score(pour) {
  return `${(pour.score * 100).toFixed(1)}%`;
}

function duration(pour) {
  const time = pour.sipLength ?? pour.time;
  return time > 0 ? `${(time / 1000).toFixed(2)}s` : null;
}

export default function PourGallery({ pours }) {
  const [index, setIndex] = useState(null);
  const current = pours[index];
  function step(delta) {
    setIndex(i => (i + delta + pours.length) % pours.length);
  }
  return (
    <>
      <ol className="pour-grid">
        {pours.map((pour, i) => (
          <li key={pour.id}>
            <button className="pour-print" onClick={() => setIndex(i)}
              aria-label={`Open split ranked ${i + 1}, ${pour.userName}, ${score(pour)}`}>
              <span className="pour-photo">
                <PourPhoto pour={pour} />
                <span className="place-tag">{i === 0 && <Trophy size={16} />}#{i + 1}</span>
              </span>
              <span className="pour-details">
                <span className="flex items-center justify-between gap-1">
                  <strong className="display">{score(pour)}</strong>
                  {pour.letterGrade && <span className="grade-mark">{pour.letterGrade}</span>}
                </span>
                <span className="block font-bold truncate">{pour.userName}</span>
                {pour.barName && <span className="pour-note"><MapPin /><span className="truncate">{pour.barName}</span></span>}
                <span className="pour-note">
                  {duration(pour) && <><Clock />{duration(pour)}</>}
                  {pour.timestamp && <span className="ml-auto">{new Date(pour.timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <Dialog open={!!current} onOpenChange={open => { if (!open) setIndex(null); }}>
        {current && (
          <DialogContent className="w-[94vw] rounded-xl max-h-[94dvh] overflow-y-auto p-4"
            onKeyDown={event => {
              if (event.key === "ArrowLeft") step(-1);
              if (event.key === "ArrowRight") step(1);
            }}>
            <DialogTitle className="pr-8 text-2xl break-words">#{index + 1} · {current.userName}</DialogTitle>
            <div className="pour-full">
              <PourPhoto pour={current} key={current.id} full />
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="display text-2xl">{score(current)} {current.letterGrade && `· ${current.letterGrade}`}</p>
                <DialogDescription className="break-words">
                  {[current.barName, duration(current), current.timestamp && new Date(current.timestamp).toLocaleString()].filter(Boolean).join(" · ")}
                </DialogDescription>
              </div>
              {pours.length > 1 && <>
                <button className="round-action" aria-label="Previous photo" onClick={() => step(-1)}><ChevronLeft /></button>
                <button className="round-action" aria-label="Next photo" onClick={() => step(1)}><ChevronRight /></button>
              </>}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
