"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";

export default function FileUploader() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setIsUploading(true);
    setError("");

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/upload", { method: "POST", body: formData });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "업로드 실패");
      setIsUploading(false);
      return;
    }

    router.push(`/analysis/${data.id}`);
  }

  function handleFile(file: File) {
    upload(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  return (
    <div
      onClick={() => !isUploading && inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`
        border-2 border-dashed rounded-xl p-16 text-center cursor-pointer transition-colors
        ${isDragging ? "border-blue-500 bg-blue-500/10" : "border-gray-700 hover:border-gray-500"}
        ${isUploading ? "pointer-events-none opacity-50" : ""}
      `}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".log,.txt,.csv"
        className="hidden"
        onChange={handleChange}
      />

      <div className="text-4xl mb-4">📄</div>

      {isUploading ? (
        <p className="text-gray-300 text-sm">업로드 중...</p>
      ) : (
        <>
          <p className="text-white text-sm font-medium mb-1">
            파일을 드래그하거나 클릭해서 선택
          </p>
          <p className="text-gray-500 text-xs">.log, .txt, .csv · 최대 5MB</p>
        </>
      )}

      {error && <p className="text-red-400 text-sm mt-4">{error}</p>}
    </div>
  );
}
