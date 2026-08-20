"use client";

import { useSession } from "next-auth/react";
import { useState, useEffect, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Beer, MapPin, Clock, Trophy, User, Star, Search, Loader2, Navigation, Hash, Phone, Globe, X } from "lucide-react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { db, storage } from "@/lib/firebase";
import { collection, getDocs, doc, getDoc, query, orderBy, limit, where, documentId, startAt } from "firebase/firestore";
import { getDownloadURL, ref } from "firebase/storage";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import dynamic from "next/dynamic";

// Load mapbox-gl (~large bundle) in its own chunk after the page renders
const BarMap = dynamic(
  () => import("@/app/components/BarMap").then((mod) => mod.BarMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center bg-gray-100">
        <Loader2 className="h-8 w-8 animate-spin text-[#FFC107]" />
      </div>
    ),
  }
);
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function formatTime(time) {
  if (!time) return "N/A";
  const seconds = Math.floor(time / 1000);
  const milliseconds = Math.floor((time % 1000) / 10);
  return `${seconds}.${milliseconds.toString().padStart(2, '0')}s`;
}

function formatDate(timestamp) {
  if (!timestamp) return "Unknown date";
  try {
    // Handle Firestore Timestamp by converting to JS Date
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch (error) {
    console.error("Error formatting date:", error);
    return "Invalid date";
  }
}

function BarWallContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [barResults, setBarResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBar, setSelectedBar] = useState(null);
  const [availableBars, setAvailableBars] = useState([]);
  const [loadingBars, setLoadingBars] = useState(true);
  const [barPhoto, setBarPhoto] = useState(null);
  const [barPours, setBarPours] = useState([]);
  const [selectedPour, setSelectedPour] = useState(null);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [pourCount, setPourCount] = useState(0);
  const [searchValue, setSearchValue] = useState('');
  const [isAddBarOpen, setIsAddBarOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedBarToAdd, setSelectedBarToAdd] = useState(null);
  const [isAddingBar, setIsAddingBar] = useState(false);
  const [addBarSearchQuery, setAddBarSearchQuery] = useState('');
  const [addBarResults, setAddBarResults] = useState([]);

  const filteredBars = useMemo(() => {
    const term = searchValue.trim().toLowerCase();
    if (!term) return [];

    const matches = availableBars.filter((bar) => {
      const nameMatch = bar.name?.toLowerCase().includes(term);
      const addressMatch = bar.formattedAddress?.toLowerCase().includes(term);
      return nameMatch || addressMatch;
    });

    return matches.slice(0, 10);
  }, [searchValue, availableBars]);

  const fetchBarDetails = useCallback(async (barId) => {
    try {
      setLoading(true);

      const barDoc = await getDoc(doc(db, "bars", barId));

      if (!barDoc.exists()) {
        console.error("No bar found with ID:", barId);
        toast({
          title: "Error",
          description: "Bar not found.",
          variant: "destructive",
        });
        return;
      }

      const barData = { id: barDoc.id, ...barDoc.data() };
      setSelectedBar(barData);
      setBarPhoto(barData.photoUrl || null);
    } catch (error) {
      console.error("Error fetching bar details:", error);
      toast({
        title: "Error",
        description: "Failed to load bar details. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const summarizeBar = (docSnapshot) => {
    const data = docSnapshot.data();

    const latitude = typeof data?.latitude === "number" ? data.latitude : null;
    const longitude = typeof data?.longitude === "number" ? data.longitude : null;

    return {
      id: docSnapshot.id,
      name: data?.name || "Unknown Bar",
      formattedAddress: data?.formattedAddress || data?.address || "",
      latitude,
      longitude,
      hasPhoto: Boolean(data?.photoUrl),
    };
  };

  // Get barId from URL or select random bar on component mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const barId = params.get('bar');
    
    if (barId) {
      fetchBarDetails(barId);
    } else {
      // If no bar ID in URL, fetch all bars and select a random one
      const fetchRandomBar = async () => {
        try {
          setLoadingBars(true);
          const barsCollectionRef = collection(db, "bars");

          const randomFirestoreId = () => {
            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
            let id = '';
            for (let i = 0; i < 20; i++) {
              id += chars.charAt(Math.floor(Math.random() * chars.length));
            }
            return id;
          };

          // Firestore document IDs for auto-generated docs are uniformly distributed.
          // Generate a random possible ID and start the query from there.
          const randomDocId = randomFirestoreId();

          const randomQuery = query(
            barsCollectionRef,
            orderBy(documentId()),
            startAt(randomDocId),
            limit(1)
          );

          let barsSnapshot = await getDocs(randomQuery);

          // If no document exists after that ID, wrap to the first document.
          if (barsSnapshot.empty) {
            const fallbackQuery = query(
              barsCollectionRef,
              orderBy(documentId()),
              limit(1)
            );
            barsSnapshot = await getDocs(fallbackQuery);
          }

          if (!barsSnapshot.empty) {
            const docSnapshot = barsSnapshot.docs[0];
            const randomBar = {
              id: docSnapshot.id,
              ...docSnapshot.data(),
            };

            const url = new URL(window.location);
            url.searchParams.set('bar', randomBar.id);
            window.history.pushState({}, '', url);

            fetchBarDetails(randomBar.id);
          } else {
            toast({
              title: "Error",
              description: "No bars available to select.",
              variant: "destructive",
            });
          }
        } catch (error) {
          console.error("Error fetching random bar:", error);
          toast({
            title: "Error",
            description: "Failed to load a random bar. Please try again.",
            variant: "destructive",
          });
        } finally {
          setLoadingBars(false);
        }
      };
      
      fetchRandomBar();
    }
  }, [fetchBarDetails]);

  // Fetch all available bars from Firebase
  useEffect(() => {
    const fetchBars = async () => {
      try {
        setLoadingBars(true);
        const barsCollection = collection(db, "bars");
        const barsQuery = query(barsCollection, orderBy("name"));
        const barsSnapshot = await getDocs(barsQuery);
        
        if (!barsSnapshot.empty) {
          const barsData = barsSnapshot.docs
            .map(summarizeBar)
            .filter(bar => bar.latitude !== null && bar.longitude !== null);

          setAvailableBars(barsData);
        }
      } catch (error) {
        console.error("Error fetching bars:", error);
      } finally {
        setLoadingBars(false);
      }
    };
    
    fetchBars();
  }, []);

  const handleSearchInputChange = useCallback((e) => {
    const value = e.target.value;
    setSearchValue(value);
  }, []);

  const handleBarChange = useCallback((barId) => {
    if (!barId) {
      setSelectedBar(null);
      setBarPours([]);
      setSearchValue('');
      window.history.pushState({}, '', pathname);
      return;
    }

    const bar = availableBars.find(b => b.id === barId);
    if (bar) {
      setSelectedBar(bar);
      setSearchValue('');
      
      // Update URL with the selected bar ID
      const url = new URL(window.location);
      url.searchParams.set('bar', barId);
      window.history.pushState({}, '', url);
      
      // Fetch bar details
      fetchBarDetails(barId);
    }
  }, [availableBars, pathname, fetchBarDetails]);

  // Fetch Guinness pours for the selected bar
  useEffect(() => {
    async function fetchBarGuinnesses() {
      if (!selectedBar) return;
      
      try {
        setLoading(true);
        
        // Get the bar document reference
        const barDocRef = doc(db, "bars", selectedBar.id);
        
        // Get the guinnesses subcollection
        const guinnessesCollection = collection(barDocRef, "guinnesses");
        
        // Create a query to sort by score (highest first)
        const guinnessesQuery = query(guinnessesCollection, orderBy("score", "desc"));
        
        const guinnessesSnapshot = await getDocs(guinnessesQuery);
        
        if (!guinnessesSnapshot.empty) {
          const guinnessesData = guinnessesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            barLocation: selectedBar.name
          }));
          
          console.log("Guinnesses data:", guinnessesData);  
          setBarResults(guinnessesData);
        } else {
          setBarResults([]);
        }
      } catch (error) {
        console.error("Error fetching guinnesses for bar:", error);
        setBarResults([]);
      } finally {
        setLoading(false);
      }
    }
    
    fetchBarGuinnesses();
  }, [selectedBar]);

  const handlePourClick = (pour) => {
    setSelectedPour(pour);
    if (pour.imageUrl) {
      setSelectedImage(pour.imageUrl);
      setImageModalOpen(true);
    }
  };

  const handleImageModalClose = () => {
    setImageModalOpen(false);
    setSelectedImage(null);
    setImageLoading(false);
  };

  const handleAddBarSearch = async (query) => {
    if (!query || query.trim().length < 3) {
      setAddBarResults([]);
      return;
    }

    try {
      setIsSearching(true);
      const response = await fetch(`/api/search-bars?keyWord=${encodeURIComponent(query)}`);
      
      if (response.status === 404) {
        setAddBarResults([]);
        return;
      }
      
      if (!response.ok) {
        throw new Error('Failed to search bars');
      }
      
      const data = await response.json();
      setAddBarResults(data);
    } catch (error) {
      console.error("Error searching bars:", error);
      setAddBarResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddBar = async () => {
    if (!selectedBarToAdd) return;

    try {
      setIsAddingBar(true);

      const response = await fetch('/api/add-to-bar-noguin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          barId: selectedBarToAdd.id,
          barName: selectedBarToAdd.displayName,
          photoName: selectedBarToAdd.photoName,
          latitude: selectedBarToAdd.latitude,
          longitude: selectedBarToAdd.longitude,
          formattedAddress: selectedBarToAdd.formattedAddress
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to add bar');
      }

      const data = await response.json();
      const newBarId = data.barId;

      toast({
        title: "Success",
        description: "Bar added successfully!",
      });

      // Close dialog and reset state
      setIsAddBarOpen(false);
      setSelectedBarToAdd(null);
      setAddBarResults([]);

      // Refresh the available bars list
      const barsCollection = collection(db, "bars");
      const barsQuery = query(barsCollection, orderBy("name"));
      const barsSnapshot = await getDocs(barsQuery);
      
      if (!barsSnapshot.empty) {
        const barsData = barsSnapshot.docs
          .map(summarizeBar)
          .filter(bar => bar.latitude !== null && bar.longitude !== null);

        setAvailableBars(barsData);
        
        // Select the newly added bar
        const newBar = barsData.find(bar => bar.id === newBarId);
        if (newBar) {
          handleBarChange(newBarId);
          setSearchValue(newBar.name);
        }
      }

    } catch (error) {
      console.error("Error adding bar:", error);
      toast({
        title: "Error",
        description: "Failed to add bar. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsAddingBar(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#FFC107] mb-4"></div>
          <p className="text-[#0D3B1A] font-semibold">Loading bar data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">

      {/* Header */}
      <div className="mb-6 text-center">
        <h1 className="text-4xl font-bold mb-2 flex items-center justify-center gap-3">
          <Beer className="h-9 w-9 text-[#FFC107]" />
          Wall of Fame
        </h1>
        <p className="text-gray-500">
          The best Guinness splits at bars around the world{availableBars.length > 0 && ` · ${availableBars.length} bars`}
        </p>
      </div>

      {/* Map — full-bleed on mobile, taller for easier navigation */}
      <div className="relative h-[62vh] min-h-[420px] md:h-[540px] -mx-4 sm:mx-0 sm:rounded-2xl overflow-hidden border-y sm:border border-gray-200 shadow-md mb-5">
        <BarMap
          bars={availableBars}
          onBarSelect={handleBarChange}
          selectedBarId={selectedBar?.id}
        />
        {loadingBars && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 bg-white/90 rounded-full px-4 py-1.5 text-sm text-gray-600 shadow">
            <Loader2 className="h-4 w-4 animate-spin text-[#FFC107]" />
            Loading bars…
          </div>
        )}
      </div>

      {/* Search + Add Bar row */}
      <div className="mb-6">
        <div className="relative">
          <div className="flex gap-2">
            {/* Search input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
              <Input
                type="text"
                placeholder="Search bars by name or location..."
                value={searchValue}
                onChange={handleSearchInputChange}
                className="pl-10 pr-10 h-12 text-base rounded-xl border-gray-300 focus-visible:ring-[#FFC107]"
              />
              {searchValue && (
                <button
                  onClick={() => setSearchValue('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            {/* Add Bar – visible on sm+ */}
            <Button
              variant="outline"
              className="h-12 px-4 rounded-xl shrink-0 hidden sm:flex items-center gap-2 border-gray-300 hover:border-[#FFC107] hover:text-[#FFC107]"
              onClick={() => setIsAddBarOpen(prev => !prev)}
            >
              <MapPin className="h-4 w-4" />
              Add a Bar
            </Button>
          </div>

          {/* Dropdown results */}
          {searchValue && (
            <div className="absolute top-full left-0 right-0 z-20 mt-1 bg-white rounded-xl border border-gray-200 shadow-xl overflow-hidden">
              {filteredBars.length > 0 ? (
                filteredBars.map(bar => (
                  <button
                    key={bar.id}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors border-l-4 ${
                      selectedBar?.id === bar.id
                        ? 'bg-amber-50 border-[#FFC107]'
                        : 'hover:bg-gray-50 border-transparent'
                    }`}
                    onClick={() => handleBarChange(bar.id)}
                  >
                    <MapPin className="h-4 w-4 text-[#FFC107] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 truncate">{bar.name}</div>
                      {bar.formattedAddress && (
                        <div className="text-sm text-gray-500 truncate">{bar.formattedAddress}</div>
                      )}
                    </div>
                  </button>
                ))
              ) : (
                <div className="px-4 py-4 text-sm text-gray-500 text-center">
                  No bars found matching &quot;{searchValue}&quot;
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile: Add Bar button */}
        <div className="mt-2 sm:hidden">
          <Button
            variant="outline"
            size="sm"
            className="w-full flex items-center justify-center gap-2 text-gray-600 rounded-xl"
            onClick={() => setIsAddBarOpen(prev => !prev)}
          >
            <MapPin className="h-4 w-4" />
            Can&apos;t find your bar? Add it
          </Button>
        </div>

        {/* Currently viewing indicator */}
        {selectedBar && !searchValue && (
          <div className="mt-2 flex items-center gap-2 text-sm text-gray-500">
            <span>Viewing:</span>
            <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-full px-3 py-1 font-medium">
              <MapPin className="h-3 w-3" />
              {selectedBar.name}
            </span>
          </div>
        )}
      </div>

      {/* Add Bar expanded panel */}
      {isAddBarOpen && (
        <div className="mb-6 p-5 bg-white rounded-2xl shadow-md border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-900">Add a New Bar</h3>
            <button
              className="text-gray-400 hover:text-gray-600"
              onClick={() => {
                setIsAddBarOpen(false);
                setAddBarSearchQuery('');
                setAddBarResults([]);
                setSelectedBarToAdd(null);
              }}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative mb-3">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <Input
              value={addBarSearchQuery}
              onChange={(e) => {
                const value = e.target.value;
                setAddBarSearchQuery(value);
                handleAddBarSearch(value);
              }}
              placeholder="Search for a bar to add..."
              className="pl-9"
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-2.5 h-4 w-4 animate-spin text-gray-400" />
            )}
          </div>

          {addBarResults.length > 0 && (
            <div className="max-h-52 overflow-auto rounded-lg border border-gray-200 bg-white">
              {addBarResults.map((bar) => (
                <div
                  key={bar.id}
                  onClick={() => setSelectedBarToAdd(bar)}
                  className={`flex items-center gap-2 px-4 py-2.5 cursor-pointer transition-colors border-l-4 ${
                    selectedBarToAdd?.id === bar.id
                      ? 'bg-amber-50 border-[#FFC107]'
                      : 'hover:bg-gray-50 border-transparent'
                  }`}
                >
                  <MapPin className="h-4 w-4 text-gray-400 shrink-0" />
                  <div>
                    <div className="font-medium text-sm">{bar.displayName}</div>
                    <div className="text-xs text-gray-500">{bar.formattedAddress}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedBarToAdd && (
            <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl">
              <div className="font-medium text-sm text-gray-900">{selectedBarToAdd.displayName}</div>
              <div className="text-xs text-gray-500 mb-3">{selectedBarToAdd.formattedAddress}</div>
              <Button
                className="w-full bg-[#FFC107] text-black hover:bg-[#ffd454] font-semibold"
                onClick={handleAddBar}
                disabled={isAddingBar}
              >
                {isAddingBar ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Adding Bar...
                  </>
                ) : (
                  'Confirm & Add Bar'
                )}
              </Button>
            </div>
          )}

          {addBarSearchQuery && addBarSearchQuery.length >= 3 && !isSearching && addBarResults.length === 0 && (
            <div className="text-sm text-gray-500 text-center py-3">
              No bars found for &quot;{addBarSearchQuery}&quot;
            </div>
          )}
        </div>
      )}

      {/* Bar Info Card */}
      {selectedBar && (
        <div className="mb-8">
          <Card className="overflow-hidden border-0 shadow-md rounded-2xl">
            <div className="flex flex-col sm:flex-row">
              <div className="sm:w-1/3 relative h-48 sm:h-auto bg-gray-100 shrink-0">
                {barPhoto ? (
                  <img
                    src={barPhoto}
                    alt={selectedBar.name}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.target.src = '/placeholder-bar.jpg'; }}
                  />
                ) : (
                  <div className="flex items-center justify-center h-full bg-gray-900">
                    <Beer className="h-20 w-20 text-[#FFC107] opacity-30" />
                  </div>
                )}
              </div>
              <div className="p-5 sm:w-2/3">
                <div className="flex items-start justify-between mb-3 gap-2">
                  <h3 className="text-xl font-bold text-gray-900">{selectedBar.name}</h3>
                  <Badge className="bg-[#FFC107] text-black font-semibold shrink-0">
                    {loading ? '…' : barResults.length} pours
                  </Badge>
                </div>
                <div className="space-y-2 text-sm text-gray-600">
                  {selectedBar.formattedAddress && (
                    <p className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-red-400 mt-0.5 shrink-0" />
                      {selectedBar.formattedAddress}
                    </p>
                  )}
                  {selectedBar.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-gray-400 shrink-0" />
                      {selectedBar.phone}
                    </p>
                  )}
                  {selectedBar.website && (
                    <a
                      href={selectedBar.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-blue-600 hover:underline"
                    >
                      <Globe className="h-4 w-4 shrink-0" />
                      Visit Website
                    </a>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Brick Wall */}
      <div className="relative p-6 rounded-2xl" style={{
        backgroundImage: "url('https://www.transparenttextures.com/patterns/brick-wall.png')",
        backgroundColor: "#8B4513",
        boxShadow: "inset 0 0 15px rgba(0,0,0,0.5)"
      }}>
        <div className="absolute inset-0 bg-black opacity-10 rounded-2xl pointer-events-none" />

        {/* Bar Name Sign */}
        {selectedBar && (
          <div className="relative mb-8 mx-auto w-fit p-6 bg-[#2e1a0e] text-[#FFC107] border-4 border-[#8B4513] rounded shadow-lg transform -rotate-1" style={{
            boxShadow: "0 4px 8px rgba(0,0,0,0.5)"
          }}>
            <h2 className="text-2xl md:text-3xl font-bold text-center font-serif tracking-wide" style={{
              textShadow: "2px 2px 4px rgba(0,0,0,0.3)",
              fontFamily: "Playfair Display, Georgia, serif",
              letterSpacing: "0.05em"
            }}>
              {selectedBar.name}
            </h2>
            <div className="absolute -top-3 -left-3 w-6 h-6 rounded-full bg-[#5c3a21] border-2 border-[#8B4513]" style={{ boxShadow: "2px 2px 4px rgba(0,0,0,0.2)" }} />
            <div className="absolute -top-3 -right-3 w-6 h-6 rounded-full bg-[#5c3a21] border-2 border-[#8B4513]" style={{ boxShadow: "2px 2px 4px rgba(0,0,0,0.2)" }} />
            <div className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-[#FFC107] opacity-40" />
            <div className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-[#FFC107] opacity-40" />
            <div className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-[#FFC107] opacity-40" />
            <div className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-[#FFC107] opacity-40" />
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex justify-center items-center py-12">
            <div className="flex flex-col items-center">
              <Loader2 className="h-12 w-12 animate-spin text-white mb-4" />
              <p className="text-white">Loading Guinness pours...</p>
            </div>
          </div>
        )}

        {/* Pour Grid */}
        {!loading && barResults.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 relative">
            {barResults.map((result) => (
              <Card
                key={result.id}
                className="bg-[#2e1a0e] border-0 transform hover:-translate-y-1 transition-all duration-300 cursor-pointer"
                style={{ boxShadow: "0 8px 16px rgba(0,0,0,0.4)" }}
                onClick={() => handlePourClick(result)}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-xl flex justify-between items-center text-[#FFC107]">
                    <span className="flex items-center min-w-0">
                      <Trophy className={`h-5 w-5 mr-2 shrink-0 ${
                        result.letterGrade === "A+" ? "text-yellow-500" :
                        result.letterGrade?.startsWith("A") ? "text-yellow-400" :
                        result.letterGrade?.startsWith("B") ? "text-blue-500" :
                        "text-gray-500"
                      }`} />
                      <span className="truncate">{result.userName || "Anonymous"}</span>
                    </span>
                    <div className="relative w-14 h-14 flex items-center justify-center shrink-0 ml-2">
                      <div className="absolute inset-0 bg-[#FFC107] rounded-full transform rotate-12 opacity-20" />
                      <span className="relative text-3xl font-bold font-serif z-10" style={{ textShadow: "2px 2px 4px rgba(0,0,0,0.3)" }}>
                        {result.letterGrade || "?"}
                      </span>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="relative p-3 bg-[#5c3a21] rounded-lg shadow-inner mb-3" style={{
                    boxShadow: "inset 0 0 10px rgba(0,0,0,0.5), 0 4px 8px rgba(0,0,0,0.3)"
                  }}>
                    <div className="aspect-[3/4] overflow-hidden rounded-md" style={{
                      border: "8px solid #8B4513",
                      boxShadow: "inset 0 0 10px rgba(0,0,0,0.5)"
                    }}>
                      <img
                        src={result.imageUrl || result.url || result.processedUrl || '/placeholder-guinness.jpg'}
                        alt="Guinness pour"
                        className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-300"
                        onError={(e) => { e.target.src = '/placeholder-guinness.jpg'; }}
                      />
                    </div>
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-gray-600 rounded-full" style={{ boxShadow: "0 2px 4px rgba(0,0,0,0.3)" }} />
                  </div>
                  <div className="space-y-1.5 text-sm text-[#FFC107]">
                    <p className="flex items-center bg-[#1a0f07] px-3 py-1.5 rounded">
                      <Star className="h-4 w-4 mr-2 text-yellow-500 shrink-0" />
                      <span className="font-semibold mr-2">Score:</span>
                      <span className="font-mono">{(result.score * 100).toFixed(1)}%</span>
                    </p>
                    <p className="flex items-center bg-[#1a0f07] px-3 py-1.5 rounded">
                      <Clock className="h-4 w-4 mr-2 text-gray-400 shrink-0" />
                      <span className="font-semibold mr-2">Time:</span>
                      <span className="font-mono">{formatTime(result.time)}</span>
                    </p>
                  </div>
                </CardContent>
                <CardFooter className="pt-0 text-xs text-[#FFC107] opacity-70 italic">
                  Poured on {formatDate(result.timestamp)}
                </CardFooter>
              </Card>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && barResults.length === 0 && selectedBar && (
          <div className="text-center py-12 relative">
            <div className="bg-[#2e1a0e] p-8 rounded-lg inline-block transform -rotate-1" style={{ boxShadow: "0 4px 8px rgba(0,0,0,0.3)" }}>
              <p className="text-[#FFC107] text-xl font-serif mb-3">No pours at {selectedBar.name} yet!</p>
              <p className="text-[#FFC107] opacity-80 mb-6 text-sm">Be the first to add your pour to the wall.</p>
              <Link href="/scan">
                <Button className="bg-[#FFC107] text-black hover:bg-[#ffd454]">
                  Record Your Pour
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Add Pour CTA */}
      <div className="mt-8 text-center">
        <Link href="/scan">
          <Button className="bg-[#FFC107] text-black hover:bg-[#ffd454] text-lg px-8 py-3 rounded-xl font-semibold">
            Add Your Pour to the Wall
          </Button>
        </Link>
      </div>

      {/* Image Modal */}
      {imageModalOpen && selectedImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4"
          onClick={handleImageModalClose}
        >
          <div className="relative max-w-3xl max-h-[90vh] w-full">
            {imageLoading && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-white" />
              </div>
            )}
            <Image
              src={selectedImage}
              alt="Guinness pour"
              width={800}
              height={800}
              className="object-contain w-full h-auto max-h-[90vh]"
              onLoadingComplete={() => setImageLoading(false)}
              onLoadStart={() => setImageLoading(true)}
            />
            <button
              className="absolute top-2 right-2 bg-black bg-opacity-60 hover:bg-opacity-80 text-white rounded-full w-9 h-9 flex items-center justify-center transition-colors"
              onClick={handleImageModalClose}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BarWallPage() {
  return <BarWallContent />;
} 