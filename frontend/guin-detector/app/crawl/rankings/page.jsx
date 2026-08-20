"use client";

import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collectionGroup, getDocs, getDoc, query, where, Timestamp, doc } from "firebase/firestore";
import { Beer, Trophy, Calendar, Loader2, Clock, Award, X, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

const MEDAL_EMOJI = ["🏆", "🥈", "🥉"];
// Visual podium order: 2nd | 1st | 3rd
const PODIUM_DISPLAY_ORDER = [1, 0, 2];
const PODIUM_HEIGHTS = ["h-36", "h-48", "h-28"];

function getMedalColor(rank) {
  if (rank === 0) return "text-yellow-400";
  if (rank === 1) return "text-gray-300";
  if (rank === 2) return "text-amber-600";
  return "text-gray-500";
}

const ImageModal = ({ isOpen, onClose, imageUrl, userName, barName, score, timestamp }) => {
  if (!isOpen) return null;

  const formatTimestamp = (ts) => {
    if (!ts) return "Unknown Date";
    const d = typeof ts.toDate === "function" ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative bg-[#0a0a0a] border border-white/10 p-4 rounded-2xl shadow-2xl max-w-3xl w-full mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="absolute right-4 top-4 text-gray-400 hover:text-white bg-white/10 hover:bg-white/20 rounded-full p-1.5 z-10 transition-colors"
          onClick={onClose}
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 rounded-xl overflow-hidden bg-black">
            <img
              src={imageUrl || "/placeholder-guinness.jpg"}
              alt={`Pour by ${userName}`}
              className="w-full h-auto max-h-[70vh] object-contain mx-auto"
              onError={(e) => { e.target.src = "/placeholder-guinness.jpg"; }}
            />
          </div>

          <div className="md:w-56 flex-shrink-0 bg-white/5 border border-white/10 p-4 rounded-xl space-y-4">
            <h3 className="font-bold text-lg text-white">{userName}'s Pour</h3>
            <div>
              <p className="text-xs text-gray-500 mb-1">Score</p>
              <p className="text-2xl font-black text-[#FFC107]">{(score * 100).toFixed(1)}%</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Location</p>
              <div className="flex items-center gap-1.5">
                <Beer className="h-3.5 w-3.5 text-emerald-400 flex-shrink-0" />
                <p className="text-sm text-gray-300">{barName || "Unknown Location"}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Date & Time</p>
              <p className="text-sm text-gray-300">{formatTimestamp(timestamp)}</p>
            </div>
            <p className="text-center text-emerald-400 text-sm font-semibold pt-2">Sláinte! ☘️</p>
          </div>
        </div>
      </div>
    </div>
  );
};

function DailyRankingsPage() {
  const [allRankings, setAllRankings] = useState([]);
  const [rankingsData, setRankingsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [displayCount, setDisplayCount] = useState(100);
  const [hasMore, setHasMore] = useState(false);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const formattedToday = today.toLocaleDateString("en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });

  useEffect(() => { fetchDailyRankings(); }, []);

  useEffect(() => {
    setRankingsData(allRankings.slice(0, displayCount));
    setHasMore(allRankings.length > displayCount);
  }, [allRankings, displayCount]);

  const fetchDailyRankings = async () => {
    setLoading(true);
    setError(null);
    try {
      const startOfDay = new Date(today);
      const endOfDay = new Date(today);
      endOfDay.setHours(23, 59, 59, 999);

      const guinnessQuery = query(
        collectionGroup(db, "guinness"),
        where("timestamp", ">=", Timestamp.fromDate(startOfDay)),
        where("timestamp", "<=", Timestamp.fromDate(endOfDay))
      );

      const snapshot = await getDocs(guinnessQuery);

      const results = await Promise.all(
        snapshot.docs.map(async (guinDoc) => {
          const data = guinDoc.data();
          const userDocRef = doc(db, guinDoc.ref.parent.parent.path);
          const userSnap = await getDoc(userDocRef);
          const userData = userSnap.exists() ? userSnap.data() : null;
          return {
            ...data,
            id: guinDoc.id,
            userName: userData?.name ?? "Unknown User",
            userImage: userData?.image ?? null,
          };
        })
      );

      setAllRankings(results.sort((a, b) => b.score - a.score));
    } catch (err) {
      console.error("Error fetching daily rankings:", err);
      setError("Failed to load daily rankings. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (time) => {
    if (!time) return "N/A";
    const seconds = Math.floor(time / 1000);
    const ms = Math.floor((time % 1000) / 10);
    return `${seconds}.${ms.toString().padStart(2, "0")}s`;
  };

  const openModal = (pour) => setSelectedImage({
    url: pour.url || pour.processedUrl || "/placeholder-guinness.jpg",
    userName: pour.userName,
    barName: pour.barName,
    score: pour.score,
    timestamp: pour.timestamp,
  });

  if (loading && allRankings.length === 0) {
    return (
      <main className="min-h-screen flex items-center justify-center" style={{ background: "radial-gradient(ellipse 90% 60% at 50% 0%, #003d1a 0%, #000000 60%, #0d0d0d 100%)" }}>
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <Loader2 className="h-14 w-14 animate-spin text-emerald-500" />
            <Beer className="h-7 w-7 text-[#FFC107] absolute top-3.5 left-3.5" />
          </div>
          <p className="text-gray-400">Loading today's champions…</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4" style={{ background: "radial-gradient(ellipse 90% 60% at 50% 0%, #003d1a 0%, #000000 60%, #0d0d0d 100%)" }}>
        <div className="bg-[#0a0a0a] border border-red-800 rounded-2xl p-8 text-center max-w-md w-full">
          <p className="text-red-400 mb-4">{error}</p>
          <Button onClick={fetchDailyRankings} className="bg-emerald-700 hover:bg-emerald-600 text-white">
            Try Again
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen" style={{ background: "radial-gradient(ellipse 90% 60% at 50% 0%, #003d1a 0%, #000000 60%, #0d0d0d 100%)" }}>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden pt-16 pb-10 px-4 text-center">
        <div className="absolute top-0 left-1/4 w-[400px] h-[400px] bg-emerald-700 rounded-full opacity-10 blur-3xl pointer-events-none" />
        <div className="absolute top-0 right-1/4 w-[300px] h-[300px] bg-amber-500 rounded-full opacity-[0.07] blur-3xl pointer-events-none" />

        {/* Irish tricolour stripe */}
        <div className="flex justify-center gap-2 mb-8">
          <div className="w-12 h-1.5 bg-[#169b62] rounded-full" />
          <div className="w-12 h-1.5 bg-white/50 rounded-full" />
          <div className="w-12 h-1.5 bg-[#ff883e] rounded-full" />
        </div>

        <div className="text-6xl mb-4 select-none">🏆</div>
        <h1 className="text-5xl md:text-7xl font-black text-white leading-none mb-3">
          Daily{" "}
          <span className="text-[#FFC107]" style={{ textShadow: "0 0 30px rgba(255,193,7,0.4)" }}>
            Champions
          </span>
        </h1>
        <div className="flex items-center justify-center gap-2 mt-3 text-gray-400 text-sm">
          <Calendar className="h-4 w-4 text-emerald-400" />
          <span>{formattedToday}</span>
        </div>
        <p className="text-gray-400 text-sm md:text-base max-w-xl mx-auto mt-4">
          The best Guinness splits of the day, ranked by score. Who's got the steadiest sip? 🍺
        </p>
        {allRankings.length > 0 && (
          <p className="text-gray-600 text-xs mt-2">
            {Math.min(displayCount, allRankings.length)} of {allRankings.length} competitors
          </p>
        )}
      </section>

      <section className="max-w-3xl mx-auto px-4 pb-16">
        {allRankings.length === 0 && !loading && (
          <div className="text-center py-24">
            <div className="text-7xl mb-4">🍺</div>
            <h2 className="text-2xl font-bold text-white mb-2">No splits yet today</h2>
            <p className="text-gray-500 text-sm">Be the first to claim the top spot!</p>
          </div>
        )}

        {allRankings.length > 0 && (
          <>
            {/* ── Podium ── */}
            <div className="flex items-end justify-center gap-3 mb-10">
              {PODIUM_DISPLAY_ORDER.map((rankIndex) => {
                const pour = allRankings[rankIndex];
                if (!pour) return null;
                return (
                  <div key={rankIndex} className="flex flex-col items-center flex-1 max-w-[120px]">
                    <div className="relative mb-2">
                      <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-emerald-700 shadow-lg">
                        <img
                          src={pour.userImage || "/placeholder-avatar.jpg"}
                          alt={pour.userName}
                          className="w-full h-full object-cover"
                          onError={(e) => { e.target.src = "/placeholder-avatar.jpg"; }}
                        />
                      </div>
                      <span className="absolute -top-2 -right-2 text-xl">{MEDAL_EMOJI[rankIndex]}</span>
                      {rankIndex === 0 && <span className="absolute -top-4 -left-1 text-lg">👑</span>}
                    </div>
                    <p className="text-white text-xs font-bold text-center truncate w-full mb-0.5">
                      {pour.userName.split(" ")[0]}
                    </p>
                    <p className={`text-sm font-black ${getMedalColor(rankIndex)}`}>
                      {(pour.score * 100).toFixed(1)}%
                    </p>
                    {/* Pour photo */}
                    <button
                      onClick={() => openModal(pour)}
                      className="w-full mt-2 rounded-lg overflow-hidden border border-white/10 shadow-lg group cursor-pointer"
                    >
                      <div className="aspect-[3/4] overflow-hidden bg-black">
                        <img
                          src={pour.url || pour.processedUrl || "/placeholder-guinness.jpg"}
                          alt={`${pour.userName}'s pour`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => { e.target.src = "/placeholder-guinness.jpg"; }}
                        />
                      </div>
                    </button>
                    <div className={`w-full ${PODIUM_HEIGHTS[rankIndex]} mt-2 rounded-t-lg bg-gradient-to-t from-[#0D3B1A] to-[#1a5c2a] flex items-end justify-center relative overflow-hidden`}>
                      <div className="absolute inset-0 flex items-center justify-center opacity-10 text-4xl select-none">☘️</div>
                      <span className="text-white font-bold mb-2 relative z-10">#{rankIndex + 1}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ── Full leaderboard ── */}
            <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl overflow-hidden">
              {/* Header */}
              <div className="bg-[#0D3B1A] px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-white font-bold">
                  <Award className="h-5 w-5 text-[#FFC107]" />
                  Today's Competitors
                </div>
                <span className="text-emerald-300 text-sm">
                  {allRankings.length} total
                </span>
              </div>

              {/* Column headers */}
              <div className="grid grid-cols-[3rem_1fr_5rem_5rem] px-4 py-2 border-b border-white/5 text-xs text-gray-500 font-semibold uppercase tracking-wide">
                <span>#</span>
                <span>Player</span>
                <span className="text-right">Time</span>
                <span className="text-right">Score</span>
              </div>

              <div className="divide-y divide-white/5">
                {rankingsData.map((pour, index) => (
                  <div
                    key={pour.id}
                    className="grid grid-cols-[3rem_1fr_5rem_5rem] items-center px-4 py-3 hover:bg-white/3 transition-colors cursor-pointer"
                    onClick={() => openModal(pour)}
                  >
                    {/* Rank */}
                    <div className="flex items-center">
                      {index < 3 ? (
                        <span className="text-xl">{MEDAL_EMOJI[index]}</span>
                      ) : (
                        <span className="text-gray-500 font-bold text-sm w-6 text-center">{index + 1}</span>
                      )}
                    </div>

                    {/* User */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full overflow-hidden border border-emerald-800 flex-shrink-0">
                        <img
                          src={pour.userImage || "/placeholder-avatar.jpg"}
                          alt={pour.userName}
                          className="w-full h-full object-cover"
                          onError={(e) => { e.target.src = "/placeholder-avatar.jpg"; }}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-white font-semibold text-sm truncate">{pour.userName}</p>
                        {pour.barName && (
                          <p className="text-gray-500 text-xs truncate flex items-center gap-1">
                            <Beer className="h-3 w-3 flex-shrink-0" />
                            {pour.barName}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Time */}
                    <div className="text-right">
                      <span className="text-gray-400 text-sm flex items-center justify-end gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTime(pour.sipLength || pour.time)}
                      </span>
                    </div>

                    {/* Score */}
                    <div className="text-right">
                      <span className={`font-black text-sm ${
                        index === 0 ? "text-yellow-400" :
                        index === 1 ? "text-gray-300" :
                        index === 2 ? "text-amber-600" :
                        "text-emerald-400"
                      }`}>
                        {(pour.score * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Load more */}
              {hasMore && (
                <div className="p-4 border-t border-white/5 flex justify-center">
                  <Button
                    onClick={() => setDisplayCount((c) => c + 100)}
                    variant="outline"
                    className="bg-transparent border-white/20 text-white hover:bg-white/10"
                    disabled={loading}
                  >
                    Load more
                  </Button>
                </div>
              )}
            </div>

            {/* Refresh */}
            <div className="flex justify-center mt-6">
              <Button
                onClick={fetchDailyRankings}
                variant="outline"
                className="bg-transparent border-white/20 text-white hover:bg-white/10 gap-2"
                disabled={loading}
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>
          </>
        )}

        <div className="text-center mt-12 text-gray-600 text-xs italic">
          ☘️ &nbsp;"May your Guinness always split the G." &nbsp; Sláinte! &nbsp; ☘️
        </div>
      </section>

      {selectedImage && (
        <ImageModal
          isOpen
          onClose={() => setSelectedImage(null)}
          imageUrl={selectedImage.url}
          userName={selectedImage.userName}
          barName={selectedImage.barName}
          score={selectedImage.score}
          timestamp={selectedImage.timestamp}
        />
      )}
    </main>
  );
}

export default function RankingsPage() {
  return <DailyRankingsPage />;
}
