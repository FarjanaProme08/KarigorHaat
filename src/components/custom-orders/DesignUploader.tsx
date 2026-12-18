"use client";

import { useState, useCallback } from "react";
import { X, Upload, Image as ImageIcon } from "lucide-react";
import Image from "next/image";

interface UploadedFile {
  url: string;
  publicId: string;
  originalFilename: string;
  preview?: string;
}

interface DesignUploaderProps {
  maxFiles?: number;
  onFilesChange: (files: UploadedFile[]) => void;
  initialFiles?: UploadedFile[];
}

export default function DesignUploader({
  maxFiles = 5,
  onFilesChange,
  initialFiles = [],
}: DesignUploaderProps) {
  const [files, setFiles] = useState<UploadedFile[]>(initialFiles);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async (fileList: FileList) => {
    const newFilesArray = Array.from(fileList);

    // Check file limit
    if (files.length + newFilesArray.length > maxFiles) {
      setError(`Maximum ${maxFiles} files allowed`);
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const uploadPromises = newFilesArray.map(async (file) => {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch("/api/upload/design", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Upload failed");
        }

        const data = await response.json();
        return {
          url: data.url,
          publicId: data.publicId,
          originalFilename: data.originalFilename,
          preview: URL.createObjectURL(file),
        };
      });

      const uploadedFiles = await Promise.all(uploadPromises);
      const updatedFiles = [...files, ...uploadedFiles];
      setFiles(updatedFiles);
      onFilesChange(updatedFiles);
    } catch (err: any) {
      setError(err.message || "Failed to upload files");
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleUpload(e.dataTransfer.files);
      }
    },
    [files]
  );

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleUpload(e.target.files);
    }
  };

  const removeFile = (index: number) => {
    const updatedFiles = files.filter((_, i) => i !== index);
    setFiles(updatedFiles);
    onFilesChange(updatedFiles);
  };

  return (
    <div className="space-y-4">
      {/* Upload Zone */}
      {files.length < maxFiles && (
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            dragActive
              ? "border-emerald-500 bg-emerald-50"
              : "border-gray-300 hover:border-emerald-400"
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            type="file"
            id="file-upload"
            className="hidden"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileInput}
            disabled={uploading}
          />

          <label htmlFor="file-upload" className="cursor-pointer block">
            <div className="flex flex-col items-center gap-3">
              <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
                <Upload className="h-8 w-8 text-emerald-600" />
              </div>

              <div>
                <p className="text-lg font-medium text-gray-900">
                  {uploading ? "Uploading..." : "Upload Reference Images"}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Drag and drop or click to browse
                </p>
              </div>

              <p className="text-xs text-gray-500">
                JPG, PNG, or WEBP (max 10MB each, {maxFiles} files max)
              </p>
            </div>
          </label>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Uploaded Files Grid */}
      {files.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {files.map((file, index) => (
            <div
              key={file.publicId || index}
              className="relative group aspect-square rounded-lg overflow-hidden border border-gray-200 hover:border-emerald-500 transition-colors"
            >
              <Image
                src={file.preview || file.url}
                alt={file.originalFilename}
                fill
                className="object-cover"
                unoptimized
              />

              {/* Delete Button */}
              <button
                type="button"
                onClick={() => removeFile(index)}
                className="absolute top-2 right-2 w-8 h-8 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                title="Remove image"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Filename overlay on hover */}
              <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-white p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <p className="text-xs truncate">{file.originalFilename}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Files counter */}
      {files.length > 0 && (
        <p className="text-sm text-gray-600">
          {files.length} / {maxFiles} files uploaded
        </p>
      )}
    </div>
  );
}
