import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera, Clover, ScanLine, Timer, Trophy } from "lucide-react";

import { PhotoStack, WorldGallery } from "./components/WorldGallery";
import { getFeaturedPours } from "@/lib/featured-pours";

export const revalidate = 21600;

const steps = [
  { icon: Timer, title: "Take a sip", copy: "Start the timer as you lift your pint. Aim for the middle of the G and stop the timer when you set it down." },
  { icon: Camera, title: "Snap the glass", copy: "Hold your phone level with the Guinness logo. Get the whole G and the foam line in the shot." },
  { icon: Trophy, title: "Get your grade", copy: "The closer the foam line is to dead center, the higher your score. Hit 80% or better for an A." },
];

export default async function Home() {
  const { pours, venues } = await getFeaturedPours().catch(() => {
    console.error("Could not load featured Bar Wall posts");
    return { pours: [], venues: null };
  });
  const showStack = pours.length >= 3;
  return (
    <>
      <section className="wrap hero">
        <div className="hero-copy">
          <p className="eyebrow"><Clover fill="currentColor" size={18} /> The Guinness Challenge</p>
          <h1>Split the G.<br /><span>Get your Score
            <svg aria-hidden="true" viewBox="0 0 340 28" preserveAspectRatio="none">
              <path fill="currentColor" d="M1 19Q109 -6 318 7L313 9 339 13Q170 6 17 28L22 23Z" />
            </svg>
          </span></h1>
          <p className="hero-lead">Take a sip. Snap your Guinness. Our AI scores how close the foam comes to the middle of the G. Hit 80% for an A.</p>
          <div className="hero-links">
            <Link className="pub-button" href="/scan"><ScanLine size={21} />Start a split</Link>
            <Link className="pub-link" href="/crawl/rankings">Daily Champs <ArrowRight size={18} /></Link>
          </div>
        </div>
        {showStack ? <PhotoStack pours={pours.slice(0, 3)} /> : <Image className="hero-art" src="/cheers.webp" alt="Two creamy pints of Guinness clinking together"
          width={1312} height={1199} priority unoptimized />}
      </section>
      <section className="stats-band" aria-label="Split the G worldwide">
        <dl className="wrap world-stats">
          <div><dt>Guinnesses scored</dt><dd>100,000+</dd></div>
          <div><dt>Bars on the map</dt><dd>{venues?.toLocaleString("en-US") ?? "1,300+"}</dd></div>
          <div><dt>Countries</dt><dd>50</dd></div>
        </dl>
      </section>
      {pours.length > 3 && <WorldGallery pours={pours.slice(3)} />}
      <section className="how">
        <div className="wrap">
          <h2 className="section-title">How to split the G</h2>
          <ol className="steps">
            {steps.map(({ title, icon: Icon, copy }, index) => (
              <li key={title}>
                <div className="step-icon"><Icon size={32} strokeWidth={2} /><span>{index + 1}</span></div>
                <div><h3>{title}</h3><p>{copy}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="wrap pub-invite">
        {showStack && <Image src="/cheers.webp" alt="" width={175} height={160} unoptimized />}
        <div className="flex-1">
          <h2>Best split in the pub?</h2>
          <p>Pin your score to your local and see who else got an A.</p>
        </div>
        <Link href="/bar-wall" className="pub-button gold">Find your bar <ArrowRight size={19} /></Link>
      </section>
    </>
  );
}
