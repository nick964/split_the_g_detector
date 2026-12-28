"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, Loader2, LocateFixed, MapPin, Search, Trophy } from "lucide-react";
import { locationPermission } from "@/lib/bar-wall";

function Distance({ meters }) {
  if (!Number.isFinite(meters)) return null;
  const feet = meters * 3.28084;
  return (
    <span className="shrink-0 text-xs text-gray-600">
      {feet < 528 ? `~${Math.round(feet)} ft` : `~${(feet / 5280).toFixed(1)} mi`}
    </span>
  );
}

async function loadPlaces(url, signal) {
  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Place lookup failed");
  return response.json();
}

function normalizeName(value) {
  return value.toLowerCase().replace(/['’]/g, "");
}

export default function BarSearch({ onConfirm, actionLabel = "Add to Bar Wall", busy, inline = false, initialNearby }) {
  const [location, setLocation] = useState(null);
  const [nearby, setNearby] = useState(initialNearby ?? []);
  const [editing, setEditing] = useState(false);
  const [nearbyError, setNearbyError] = useState("");
  const [attempt, setAttempt] = useState(inline ? 0 : 1);
  const [input, setInput] = useState("");
  const [matches, setMatches] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [choice, setChoice] = useState(null);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (!inline || initialNearby || attempt) return;
    let active = true;
    locationPermission(navigator).then(state => {
      if (!active) return;
      if (state === "granted") setAttempt(1);
      if (state === "denied" || state === "unavailable") {
        setNearbyError("Location is off. Search by name or city.");
      }
    });
    return () => { active = false; };
  }, [inline, initialNearby, attempt]);

  useEffect(() => {
    if (!attempt) return;
    const controller = new AbortController();
    const { signal } = controller;
    function unavailable() {
      if (!signal.aborted) setNearbyError("Location unavailable. Search by name or city.");
    }
    if (!navigator.geolocation) {
      unavailable();
      return;
    }

    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      if (signal.aborted) return;
      const params = new URLSearchParams({ lat: coords.latitude, lon: coords.longitude }).toString();
      setLocation(params);
      try {
        const places = await loadPlaces(`/api/nearby-bars?${params}`, signal);
        if (signal.aborted) return;
        setNearby(places);
        if (!places.length) setNearbyError("No bars or restaurants found nearby. Try a name or city.");
      } catch {
        if (!signal.aborted) setNearbyError("Couldn't load nearby places. Try searching by name.");
      }
    }, unavailable, { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 });

    return () => controller.abort();
  }, [attempt]);

  const query = input.trim();
  useEffect(() => {
    setMatches([]);
    setSearchError("");
    setSearching(query.length >= 2);
    if (query.length < 2) return;

    const controller = new AbortController();
    const { signal } = controller;
    const timeout = setTimeout(async () => {
      const params = new URLSearchParams(location || "");
      params.set("keyWord", query);
      try {
        const places = await loadPlaces(`/api/search-bars?${params}`, signal);
        if (!signal.aborted) setMatches(places);
      } catch {
        if (!signal.aborted) setSearchError("Search unavailable. Try again in a moment.");
      } finally {
        if (!signal.aborted) setSearching(false);
      }
    }, 300);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [query, location]);

  // Derive the default so a late GPS response can never replace a manual pick.
  const selected = query ? null : choice || nearby[0];
  const local = query
    ? nearby.filter(place => normalizeName(place.displayName).includes(normalizeName(query)))
    : nearby.filter(place => place.id !== selected?.id);
  const results = [...local, ...matches.filter(place => !local.some(item => item.id === place.id))];

  function editSearch(value) {
    setInput(value);
    if (!inline) setChoice(null);
    setSaveError("");
  }

  async function confirm() {
    setSaveError("");
    try {
      await onConfirm(selected);
    } catch (error) {
      setSaveError(error.message || "Couldn't save this place. Please try again.");
    }
  }

  function locate() {
    if (inline) setInput("");
    setNearbyError("");
    setAttempt(value => value + 1);
  }

  if (inline && selected && !editing) {
    return (
      <div className="text-center">
        <div className="rounded-xl border border-[#e7d4a0] bg-white px-3 py-3" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              {choice ? "Selected bar" : "Closest to you"}
            </span>
            <button type="button" className="text-sm font-semibold underline underline-offset-2"
              disabled={busy} onClick={() => { setEditing(true); setSaveError(""); }}>Change bar</button>
          </div>
          <p className="mt-1 text-left font-bold">{selected.displayName}</p>
          <div className="flex items-baseline justify-between gap-2 text-left text-sm text-stone-600">
            <span>{selected.formattedAddress}</span>
            <Distance meters={selected.distanceMeters} />
          </div>
        </div>
        <p className="my-3 text-sm text-stone-700">Share your name, pint photo and score on this bar’s public leaderboard.</p>
        <button type="button" disabled={busy} onClick={confirm} className="pub-button !w-full disabled:opacity-70">
          {busy ? <Loader2 className="animate-spin" size={19} /> : <Trophy size={19} />}
          {busy ? "Posting…" : "Post to Bar Wall"}
        </button>
        {saveError && <p role="alert" className="mt-3 text-sm text-red-700">{saveError}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-3 text-left text-gray-900">
      {inline && (
        <div className="text-center">
          {editing ? (
            <button type="button" className="text-sm font-semibold underline" onClick={() => {
              editSearch("");
              setEditing(false);
            }}>Keep {choice?.displayName || nearby[0]?.displayName}</button>
          ) : (
            <p className="text-sm text-stone-700">Find your bar to see how your split stacks up on the Bar Wall.</p>
          )}
          {!attempt && !nearby.length && !nearbyError && (
            <button type="button" className="pub-button mt-4 !w-full" onClick={locate}>
              <LocateFixed size={20} />Use my location
            </button>
          )}
        </div>
      )}
      {!inline && selected && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#0D3B1A]">
              {choice ? "Selected place" : "Closest to you"}
            </span>
            <Distance meters={selected.distanceMeters} />
          </div>
          <p className="mt-1 font-semibold">{selected.displayName}</p>
          <p className="text-sm text-gray-600">{selected.formattedAddress}</p>
          <Button type="button" disabled={busy} onClick={confirm}
            className="mt-3 w-full bg-[#FFC107] font-semibold text-black hover:bg-[#ffd454]">
            {busy ? <Loader2 className="animate-spin" /> : <Check />}
            {busy ? "Saving…" : actionLabel}
          </Button>
          {saveError && <p role="alert" className="mt-2 text-sm text-red-700">{saveError}</p>}
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
        <Input type="search" aria-label="Search bars and restaurants" autoComplete="off"
          value={input} disabled={busy} onChange={event => editSearch(event.target.value)}
          placeholder="Search by name or city" className={inline ? "rounded-full h-12 bg-white pl-10" : "pl-9"} />
      </div>

      {!query && !nearby.length && (!choice || editing) && (attempt > 0 || nearbyError) && (
        <div role="status" className="flex items-center gap-2 text-sm text-gray-600">
          {nearbyError ? (
            <>
              <span>{nearbyError}</span>
              <button type="button" className="shrink-0 font-medium underline" onClick={locate}>Retry</button>
            </>
          ) : (
            <><Loader2 className="h-4 w-4 animate-spin" /> Finding nearby bars and restaurants…</>
          )}
        </div>
      )}

      {query && (
        <p role="status" className="text-sm text-gray-600">
          {searching ? "Searching…" : searchError || (results.length ? "Matching places" :
            query.length < 2 ? "Enter at least two characters." : "No matches. Try adding the town or street.")}
        </p>
      )}
      {results.length > 0 && (
        <div>
          {!query && <h3 className="mb-2 text-sm font-medium text-gray-600">Other nearby places</h3>}
          <ul className="max-h-[30dvh] divide-y overflow-y-auto overscroll-contain rounded-lg border bg-white">
            {results.map(place => (
              <li key={place.id}>
                <button type="button" className="flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-amber-50"
                  disabled={busy} onClick={() => {
                    setChoice(place);
                    setEditing(false);
                    setInput("");
                    setMatches([]);
                    setSaveError("");
                  }}>
                  <MapPin className="h-4 w-4 shrink-0 text-[#0D3B1A]" />
                  <span className="flex-1">
                    <span className="block text-sm font-medium">{place.displayName}</span>
                    <span className="block text-xs text-gray-600">{place.formattedAddress}</span>
                  </span>
                  <Distance meters={place.distanceMeters} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
