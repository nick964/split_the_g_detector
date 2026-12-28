"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";

export function Print({ pour, hero = false }) {
  const [failed, setFailed] = useState(false);
  return (
    <Link href={`/bar-wall?bar=${encodeURIComponent(pour.barId)}`} className="snapshot"
      aria-label={`${pour.name}, ${pour.city}, ${(pour.score * 100).toFixed(1)}%. View Bar Wall`}>
      <img src={failed ? "/cheers.webp" : pour.imageUrl} alt={`Guinness at ${pour.name}`}
        onError={() => setFailed(true)} loading={hero ? "eager" : "lazy"} />
      <span className="print-caption">
        <span className="print-city"><MapPin size={17} />{pour.city}</span>
        <strong>{Number((pour.score * 100).toFixed(1))}%</strong>
      </span>
      {!hero && <span className="block truncate text-sm text-stone-600">{pour.name}</span>}
    </Link>
  );
}

export function PhotoStack({ pours }) {
  return (
    <div className="photo-stack">
      {pours.map(pour => <Print key={pour.barId} pour={pour} hero />)}
      {pours[0]?.letterGrade && (
        <div className="stamp" aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <polygon fill="currentColor" points={Array.from({ length: 36 }, (_, i) => {
              const angle = i * Math.PI / 18;
              const r = i % 2 ? 44 : 50;
              return [(50 + r * Math.cos(angle)).toFixed(2), (50 + r * Math.sin(angle)).toFixed(2)].join(",");
            }).join(" ")} />
            <circle cx="50" cy="50" r="38" fill="none" stroke="#113e31" strokeWidth="1.5" strokeDasharray="3 2" />
          </svg>
          <span className="display">{pours[0].letterGrade}</span>
        </div>
      )}
    </div>
  );
}

export function WorldGallery({ pours }) {
  const track = useRef(null);
  function move(direction) {
    const row = track.current;
    const gap = parseFloat(getComputedStyle(row).columnGap);
    const stride = row.firstElementChild.offsetWidth + gap;
    const end = row.scrollWidth - row.clientWidth;
    const next = row.scrollLeft + direction * stride * Math.max(1, Math.floor(row.clientWidth / stride));
    const wrap = direction > 0 ? row.scrollLeft >= end - 2 : row.scrollLeft <= 2;
    row.scrollTo({ left: wrap ? (direction > 0 ? 0 : end) : next });
  }
  return (
    <section className="world wrap" aria-label="Splits around the world">
      <div className="flex items-center justify-between gap-3 mb-6">
        <h2>One G, all over the world.</h2>
        <div className="flex gap-2">
          <button className="round-action" aria-label="Previous pubs" onClick={() => move(-1)}><ArrowLeft size={20} /></button>
          <button className="round-action" aria-label="Next pubs" onClick={() => move(1)}><ArrowRight size={20} /></button>
        </div>
      </div>
      <div className="world-track" ref={track}>
        {pours.map(pour => <Print pour={pour} key={pour.barId} />)}
      </div>
      <Link href="/bar-wall" className="pub-link mx-auto mt-4">Explore the Bar Wall <ArrowRight size={18} /></Link>
    </section>
  );
}
