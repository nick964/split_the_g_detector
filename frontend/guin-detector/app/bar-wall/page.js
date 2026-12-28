"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check, Copy, Dices, Expand, Globe, Loader2, Map, MapPin, Phone, Plus,
  ScanLine, Search, Trophy, X,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "@/components/ui/use-toast";
import BarSearch from "../components/BarSearch";
import PourGallery from "../components/PourGallery";
import { addToBarWall, pickPub, wallStats } from "@/lib/bar-wall";
import styles from "./wall.module.css";

const BarMap = dynamic(
  () => import("../components/BarMap").then(mod => mod.BarMap),
  { ssr: false, loading: () => <Loading /> }
);

function Loading() {
  return <p role="status" className="flex items-center justify-center gap-2 py-16">
    <Loader2 className="animate-spin" size={20} /> Loading bars…
  </p>;
}

function PubPhoto({ bar }) {
  const [failed, setFailed] = useState(false);
  if (!bar.photoUrl || failed) {
    return <div className={styles.illustration}><img src="/cheers.webp" alt="" /></div>;
  }

  return (
    <Dialog>
      <DialogTrigger className={styles.photo} aria-label={`Enlarge photo of ${bar.name}`}>
        <img src={bar.photoUrl} alt={bar.name} onError={() => setFailed(true)} />
        <span><Expand size={17} /></span>
      </DialogTrigger>
      <DialogContent className="w-[94vw] max-w-2xl rounded-xl p-4" aria-describedby={undefined}>
        <DialogTitle className="pr-7 text-2xl">{bar.name}</DialogTitle>
        <img className="w-full max-h-[72dvh] object-contain rounded-lg" src={bar.photoUrl} alt={bar.name} />
      </DialogContent>
    </Dialog>
  );
}

function PubSpotlight({ bar, pours, stats }) {
  const [copied, setCopied] = useState(false);
  const { record, grades } = stats;
  const limited = bar.pourCount > pours.length && pours.length === 100;
  const address = bar.formattedAddress || bar.address;

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(timeout);
  }, [copied]);

  async function copyLink() {
    try {
      const url = new URL("/bar-wall", window.location.origin);
      url.searchParams.set("bar", bar.id);
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
    } catch {
      toast({ title: "Couldn’t copy the link", description: "Copy the address from your browser to share this wall." });
    }
  }

  return (
    <section className={styles.spotlight} aria-labelledby="pub-name">
      <PubPhoto bar={bar} />
      <div className={styles.details}>
        <h2 id="pub-name" aria-live="polite">{bar.name}</h2>
        {address && <p className={styles.address}><MapPin size={17} />{address}</p>}
        {(bar.phone || bar.website) && (
          <div className="flex gap-4 mt-2 text-sm">
            {bar.phone && <span className="flex items-center gap-1"><Phone size={15} />{bar.phone}</span>}
            {bar.website && <a href={bar.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 underline">
              <Globe size={15} />Website
            </a>}
          </div>
        )}
        {record ? (
          <dl className={styles.stats}>
            <div className={styles.record}>
              <dt><Trophy aria-hidden="true" size={30} />House record</dt>
              <dd className="display">{(record.score * 100).toFixed(1)}%</dd>
            </div>
            <div><dt>{limited ? "Shown" : pours.length === 1 ? "Split" : "Splits"}</dt><dd className="display">{pours.length}</dd></div>
            <div><dt>{grades === 1 ? "A grade" : "A grades"}</dt><dd className="display">{grades}</dd></div>
          </dl>
        ) : <p className="my-5 font-semibold">First split sets the house record.</p>}
        <div className={styles.actions}>
          <Link className="pub-button" href="/scan"><ScanLine size={19} />Add your split</Link>
          <button className="pub-link" onClick={copyLink} aria-live="polite">
            {copied ? <><Check size={17} />Copied!</> : <><Copy size={17} />Copy link</>}
          </button>
        </div>
      </div>
    </section>
  );
}

function findText(text = "") {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’]/g, "");
}

function WallSearch({ bars, select, addBar }) {
  const [query, setQuery] = useState("");
  const term = findText(query.trim());
  const results = term && bars.filter(bar => findText(bar.name).includes(term) ||
    findText(bar.formattedAddress).includes(term)).slice(0, 10);

  return (
    <div className={styles.search} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setQuery("");
    }} onKeyDown={event => { if (event.key === "Escape") setQuery(""); }}>
      <Search size={18} />
      <input aria-label="Search bars by name or location" value={query} onChange={e => setQuery(e.target.value)}
        placeholder={bars.length ? `Search ${bars.length.toLocaleString("en-US")} bars` : "Find a pub"} />
      {query && <button aria-label="Clear search" onClick={() => setQuery("")}><X size={17} /></button>}
      {term && (
        <div className={styles.results} onMouseDown={event => event.preventDefault()}>
          {results.length ? results.map(bar => (
            <button key={bar.id} onClick={() => { setQuery(""); select(bar.id); }}>
              <MapPin size={17} />
              <span className="min-w-0"><strong className="block truncate">{bar.name}</strong>
                <span className="block truncate text-sm text-stone-600">{bar.formattedAddress}</span>
              </span>
            </button>
          )) : <button onClick={() => { setQuery(""); addBar(); }}><Plus size={17} />No match. Add a bar</button>}
        </div>
      )}
    </div>
  );
}

function setBarUrl(id, replace = false) {
  const url = new URL(window.location.href);
  if (url.searchParams.get("bar") === id) return;
  url.searchParams.set("bar", id);
  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
}

function BarWallContent() {
  const barId = useSearchParams().get("bar");
  const [wall, setWall] = useState(null);
  const [bars, setBars] = useState(null);
  const [listError, setListError] = useState(false);
  const [wallError, setWallError] = useState("");
  const [retry, setRetry] = useState(0);
  const [showMap, setShowMap] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [adding, setAdding] = useState(false);

  const loadBars = useCallback(async (refresh = false) => {
    setListError(false);
    try {
      const response = await fetch(refresh ? `/api/bars?t=${Date.now()}` : "/api/bars");
      if (!response.ok) throw new Error();
      const data = await response.json();
      setBars(data.bars);
    } catch {
      setListError(true);
    }
  }, []);

  useEffect(() => { loadBars(); }, [loadBars]);

  useEffect(() => {
    if (!barId && bars?.length) setBarUrl(pickPub(bars).id, true);
  }, [bars, barId]);

  useEffect(() => {
    if (!barId) return;
    const controller = new AbortController();
    const { signal } = controller;
    setWallError("");
    async function loadWall() {
      try {
        const response = await fetch(`/api/bar-wall?barId=${encodeURIComponent(barId)}`, { signal });
        if (!response.ok) throw new Error(response.status === 404 ? "Bar not found." : "Couldn’t load this wall.");
        const data = await response.json();
        if (!signal.aborted) setWall(data);
      } catch (error) {
        if (!signal.aborted) setWallError(error.message);
      }
    }
    loadWall();
    return () => controller.abort();
  }, [barId, retry]);

  function selectBar(id) {
    setShowMap(false);
    setBarUrl(id);
  }

  async function handleAddBar(place) {
    setAdding(true);
    try {
      if (!bars?.some(bar => bar.id === place.id)) {
        await addToBarWall(place);
        toast({ title: "Added to Bar Wall", description: place.displayName });
        await loadBars(true);
      }
      setShowAdd(false);
      selectBar(place.id);
    } finally {
      setAdding(false);
    }
  }

  const current = wall?.bar.id === barId ? wall : null;
  const stats = current && wallStats(current.pours);
  return (
    <div className={`wrap ${styles.page}`}>
      <div className={styles.toolbar}>
        <h1>Bar Wall</h1>
        <WallSearch bars={bars ?? []} select={selectBar} addBar={() => setShowAdd(true)} />
        <button className={`${styles.tool} ${styles.mapToggle}`} aria-expanded={showMap} aria-controls="bar-map" onClick={() => setShowMap(!showMap)}>
          <Map size={17} />Map
        </button>
        <Dialog open={showAdd} onOpenChange={open => !adding && setShowAdd(open)}>
          <DialogTrigger className={`${styles.tool} ${styles.add}`}><Plus size={17} />Add a bar</DialogTrigger>
          <DialogContent className="w-[94vw] max-w-md max-h-[90dvh] rounded-xl overflow-y-auto" onOpenAutoFocus={e => e.preventDefault()}>
            <DialogTitle className="text-2xl">Add a bar</DialogTitle>
            <DialogDescription>Find a pub nearby or search for one by name.</DialogDescription>
            <BarSearch onConfirm={handleAddBar} busy={adding} actionLabel="Add or open bar" />
          </DialogContent>
        </Dialog>
        <button className={`${styles.tool} ${styles.hop}`} title="Visit another pub at random" disabled={!bars || bars.length < 2}
          onClick={() => selectBar(pickPub(bars, barId).id)}>
          <Dices size={18} />Pub hop
        </button>
      </div>

      {listError && <p role="alert" className="mb-5">Couldn’t load the bar list. <button className="underline" onClick={() => loadBars(true)}>Retry</button></p>}
      {showMap && <div className={styles.map} id="bar-map">
        <BarMap bars={bars ?? []} onBarSelect={selectBar} selectedBarId={barId} />
      </div>}
      {wallError ? (
        <p role="alert" className="py-10 text-center">{wallError} <button className="underline" onClick={() => setRetry(n => n + 1)}>Retry</button></p>
      ) : current ? (
        <>
          <PubSpotlight bar={current.bar} pours={current.pours} stats={stats} key={barId} />
          {current.pours.length > 0 && <>
            <div className={styles.sectionTitle}>
              <h2>{current.pours.length === 100 ? "Top 100 splits" : "Top splits"}</h2>
              {stats.tied > 1 && <span>{stats.tied} tied for first</span>}
            </div>
            <PourGallery pours={current.pours} />
          </>}
        </>
      ) : !barId && bars?.length === 0 ? (
        <p className="py-10 text-center">Add the first pub to get the wall started.</p>
      ) : !listError && <Loading />}
    </div>
  );
}

export default function BarWallPage() {
  return <Suspense fallback={<Loading />}><BarWallContent /></Suspense>;
}
