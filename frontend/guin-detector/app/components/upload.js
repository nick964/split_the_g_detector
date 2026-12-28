"use client";

import { useState, useRef } from "react";

export default function Upload({ onImageUploaded, isLoading }) {
  const [imagePreview, setImagePreview] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleCapture = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleConfirm = () => {
    if (imagePreview) {
      onImageUploaded(imagePreview); // Pass the image data to the parent
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 p-4">
      <div className="w-full max-w-md">
        {imagePreview ? (
          <div className="relative">
            <img
              src={imagePreview}
              alt="Preview"
              className="w-full rounded-lg shadow-lg"
            />
            <button
              onClick={() => setImagePreview(null)}
              className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600"
            >
              ✕
            </button>
          </div>
        ) : (
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
            <p className="text-gray-500 mb-4">Photograph the G straight on</p>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleCapture}
              ref={fileInputRef}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current.click()}
              className="pub-button mx-auto transition-colors"
            >
              Take a photo
            </button>
          </div>
        )}
      </div>

      {imagePreview && (
        <button
          onClick={handleConfirm}
          disabled={isLoading}
          className={`pub-button mx-auto ${
            isLoading ? "opacity-50 cursor-not-allowed" : ""
          }`}
        >
           {isLoading ? "Uploading..." : "Score my split"}
        </button>
      )}
    </div>
  );
}
