"use client";

import { useSession } from "next-auth/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import Upload from "../components/upload";
import GuinnessTimer from "../components/GuinnessTimer";
import AnalysisLoader from "../components/AnalysisLoader";
import { XCircle, Timer } from "lucide-react";
import ScanResult from "./ScanResult";
import { addToBarWall } from "@/lib/bar-wall";

function ProcessPageContent() {
  const { data: session, status } = useSession();
  const [isRecording, setIsRecording] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const formatTime = (time) => {
    const seconds = Math.floor(time / 1000);
    const milliseconds = Math.floor((time % 1000) / 10);
    return `${seconds}.${milliseconds.toString().padStart(2, '0')}s`;
  };

  const handleTryAgain = () => {
    setIsRecording(false);
    setShowUpload(false);
    setAnalysisResult(null);
    setError(null);
  };

  const handleStart = () => {
    setCurrentTime(0);
    setIsRecording(true);
    setShowUpload(false);
    setAnalysisResult(null);
    setError(null);
  };

  const handleStop = () => {
    setIsRecording(false);
    setShowUpload(true);
  };

  const handleImageUploaded = async (imageData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/process", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          image: imageData,
          userId: session?.user?.email,
          time: currentTime, // Include the timer value
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to process image');
      }

      if (result.analyzeResult?.score == null) {
        throw new Error('Invalid analysis result received');
      }

      setAnalysisResult(result.analyzeResult);
      setShowUpload(false);
    } catch (error) {
      console.error("Error analyzing image:", error);
      setError(error.message || 'Failed to process image. Please try again')
      setShowUpload(true);
      setAnalysisResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleDismissError = () => {
    setError(null);
  };

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#FFC107]"></div>
      </div>
    );
  }

  if (!session) {
    return (
      <section className="wrap page-pad text-center">
        <img className="mx-auto w-52" src="/cheers.webp" alt="" />
        <h1 className="page-title">Go for the A.</h1>
        <p className="my-5 mx-auto max-w-sm text-stone-600">Sign in to scan your Guinness, save your score and join Daily Champs.</p>
        <Link className="pub-button mx-auto" href="/auth/signin?next=scan">Sign in to split the G</Link>
      </section>
    );
  }

  if (analysisResult) {
    const post = place => addToBarWall(place, {
      userId: session.user.email,
      userName: session.user.name || "Anonymous",
      guinnessId: analysisResult.guinnessDocId,
      score: analysisResult.score,
      letterGrade: analysisResult.letterGrade,
      time: currentTime,
      imageUrl: analysisResult.processedUrl,
    });
    return <ScanResult result={analysisResult} time={formatTime(currentTime)} onPost={post} onRetry={handleTryAgain} />;
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
        {loading && <AnalysisLoader/>}
        {error && (
          <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg flex items-center justify-between">
            <div className="flex items-center">
              <XCircle className="h-5 w-5 mr-2" />
              <span>{error}</span>
            </div>
            <button
              onClick={handleDismissError}
              className="text-red-700 hover:text-red-900"
            >
              ×
            </button>
          </div>
        )}
      <Card className="w-full rounded-2xl shadow-sm">
        <CardHeader className="text-center">
          {!isRecording && !showUpload && (
            <img src="/cheers.webp" className="mx-auto w-36" alt="" />
          )}
          <CardTitle className="display text-4xl">
            {showUpload ? "Snap your pint" : isRecording ? "Aim for the G" : "Split the G"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {!isRecording && !showUpload && (
            <div className="text-center">
              <p className="text-stone-600 mx-auto max-w-sm mb-6">
                Start the timer as you lift your pint. Aim for the center of the G, then snap a photo to get your grade.
              </p>
              <button onClick={handleStart} className="pub-button mx-auto">
                <Timer size={20} />Start Recording
              </button>
            </div>
          )}

          {isRecording && (
            <div className="text-center space-y-4">
                <GuinnessTimer 
                  isRecording={isRecording} 
                  onTimeUpdate={setCurrentTime}
                />
                <p className="text-gray-600">Stop the timer when you set your pint down.</p>
                <Button 
                  onClick={handleStop}
                  className="bg-red-500 hover:bg-red-600 text-white"
                >
                Stop Recording
              </Button>
            </div>
          )}

          {showUpload && (
            <div className="space-y-4">
              <div className="text-center">
                <p className="text-lg font-semibold mb-2">
                  Time: {formatTime(currentTime)}
                </p>
                <p className="text-gray-600">
                  Keep the glass upright and the full Guinness logo in view.
                </p>
              </div>
              <Upload onImageUploaded={handleImageUploaded} 
                      isLoading={loading}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ProcessPage() {
  return <ProcessPageContent />;
}
