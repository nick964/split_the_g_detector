"use client";

import { useEffect, useRef, useState } from "react";
import { Star, Timer } from "lucide-react";
import Pint from "../components/Pint";
import styles from "./result.module.css";

const COUNT_MS = 740;
const GRADE_DELAY = 100;
const CELEBRATION_DELAY = 250;

function Confetti() {
  const canvas = useRef(null);

  useEffect(() => {
    const surface = canvas.current;
    const ctx = surface.getContext("2d");
    if (!ctx) return;
    const { width, height } = surface.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio, 2);
    surface.width = width * ratio;
    surface.height = height * ratio;
    ctx.scale(ratio, ratio);

    const colors = ["#077244", "#ffb517", "#fff8d7", "#fa7748", "#65d599", "#153e30"];
    const spread = Math.min(width * 0.8, 620);
    const pieces = Array.from({ length: width < 640 ? 85 : 145 }, (_, i) => ({
      color: colors[i % colors.length],
      x: width / 2 + (Math.random() - 0.5) * 115,
      vx: (i % 2 ? 1 : -1) * (0.12 + Math.random()) * spread,
      vy: -(0.25 + Math.random() * 0.85) * Math.min(height, 850),
      spin: 6 + Math.random() * 14,
      size: 6 + Math.random() * 6,
    }));

    let frame;
    const start = performance.now();
    function draw(now) {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);
      for (const piece of pieces) {
        const x = piece.x + piece.vx * (1 - Math.exp(-2 * t)) + 12 * Math.sin(t * piece.spin);
        const y = height / 2 + piece.vy * t + 580 * t * t;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(piece.spin * t);
        ctx.scale(1, Math.cos(piece.spin * t * 0.75));
        ctx.fillStyle = piece.color;
        ctx.fillRect(-piece.size / 2, -3, piece.size, 6);
        ctx.restore();
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvas} className={styles.confetti} />;
}

function Celebration({ onEnd }) {
  return (
    <div className={styles.celebration} aria-hidden="true"
      onAnimationEnd={event => { if (event.target === event.currentTarget) onEnd(); }}>
      <Confetti />
      <div className={styles.prize}>
        <div className={styles.medal}>
          <div className={styles.stars}>
            <Star size={15} /><Star size={22} /><Star size={15} />
          </div>
          <span className="display">A</span>
        </div>
        <Pint className={styles.leftPint} />
        <Pint className={styles.rightPint} />
        <svg className={styles.spark} viewBox="0 0 48 32" stroke="#fffbea" strokeWidth="4" strokeLinecap="round">
          <path d="M24 4v12M5 13l9 9M43 13l-9 9" />
        </svg>
        <div className={`display ${styles.banner}`}>You got the A!</div>
      </div>
    </div>
  );
}

export default function ScoreReveal({ score, grade, time }) {
  const [value, setValue] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const won = grade === "A";

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame;
    let timer;
    const start = performance.now();

    function dismiss() {
      clearTimeout(timer);
      setCelebrating(false);
    }

    function finish() {
      cancelAnimationFrame(frame);
      setValue(score);
      setRevealed(true);
      dismiss();
    }

    function reveal() {
      setRevealed(true);
      if (won) timer = setTimeout(() => setCelebrating(true), CELEBRATION_DELAY);
    }

    function tick(now) {
      const progress = Math.max(0, (now - start) / COUNT_MS);
      if (progress >= 1) {
        setValue(score);
        timer = setTimeout(reveal, GRADE_DELAY);
        return;
      }
      setValue(score * (1 - (1 - progress) ** 2));
      frame = requestAnimationFrame(tick);
    }

    if (motion.matches) {
      finish();
      return;
    }
    frame = requestAnimationFrame(tick);
    motion.addEventListener("change", finish);
    window.addEventListener("pointerdown", finish, { once: true });
    window.addEventListener("keydown", finish, { once: true });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      motion.removeEventListener("change", finish);
      window.removeEventListener("pointerdown", finish);
      window.removeEventListener("keydown", finish);
    };
  }, [score, won]);

  return (
    <div>
      <h1>{revealed && won ? "You got the A!" : "Your split"}</h1>
      <div className={styles.score} aria-hidden="true">
        <strong className={`display ${styles.count}`}>{(value * 100).toFixed(1)}%</strong>
        {revealed && <span className={`grade-mark ${styles.stamp}`}>{grade}</span>}
      </div>
      <span className="sr-only" role="status">{revealed && `${(score * 100).toFixed(1)}%, grade ${grade}`}</span>
      <p className="flex items-center gap-1.5 text-sm font-medium"><Timer size={17} />{time}</p>
      {celebrating && <Celebration onEnd={() => setCelebrating(false)} />}
    </div>
  );
}
