"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import ScanResult from "../ScanResult";

const sample = [
  { id: "ChIJp08IV4pUv4kRK1oFkOIcawc", displayName: "Delaney's Irish Pub And Grill",
    formattedAddress: "400 Washington St, Cape May, NJ 08204, USA", distanceMeters: 11 },
  { id: "sample", displayName: "Cape May Fish Market", formattedAddress: "Cape May, NJ", distanceMeters: 18 },
];

export default function Preview({ result, time }) {
  const [live, setLive] = useState(false);
  const [run, setRun] = useState(0);
  const [replay, setReplay] = useState(0);
  const [example, setExample] = useState("A");
  const examples = {
    A: [result.letterGrade === "A" ? result.score : 0.869, "A"],
    B: [0.734, "B"],
    C: [0.526, "C"],
    F: [0.218, "F"],
    "100%": [1, "A"],
  };
  const [score, letterGrade] = examples[example];
  return (
    <>
      <div className="bg-emerald-950 text-white py-2 px-2 text-center text-sm">
        Preview only · Nothing will be posted.{" "}
        <button className="font-bold underline" onClick={() => setLive(!live)}>
          {live ? "Simulate Delaney’s" : "Try real location"}
        </button>
        <div className="mt-2 flex flex-wrap justify-center gap-1.5" role="group" aria-label="Simulate a score">
          {Object.keys(examples).map(label => (
            <button key={label} aria-pressed={label === example}
              className="h-9 min-w-9 rounded-full px-2 font-bold border border-white/50 aria-pressed:bg-amber-400 aria-pressed:text-emerald-950"
              onClick={() => { setExample(label); setReplay(value => value + 1); }}>
              {label}
            </button>
          ))}
          <button className="flex items-center gap-1 px-1 font-bold" onClick={() => setReplay(value => value + 1)}>
            <RotateCcw size={15} />Replay
          </button>
        </div>
      </div>
      <ScanResult key={`${live}-${run}`} result={{ ...result, score, letterGrade }} time={time}
        replay={replay} initialNearby={live ? undefined : sample}
        onRetry={() => setRun(run + 1)} />
    </>
  );
}
