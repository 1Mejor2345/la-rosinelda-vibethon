import React from "react";

export default function Loading() {
  return (
    <div
      className="min-h-screen px-4 py-10 mx-auto max-w-6xl space-y-6"
      aria-busy="true"
      role="status"
      aria-label="Cargando La Rosinelda"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="h-11 w-48 rounded-2xl rosinelda-shimmer" />
        <div className="h-9 w-36 rounded-full rosinelda-shimmer" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">
        <div className="lg:col-span-6 space-y-4">
          <div className="h-10 w-3/4 rounded-2xl rosinelda-shimmer" />
          <div className="h-10 w-2/3 rounded-2xl rosinelda-shimmer" />
          <div className="h-5 w-full rounded-xl rosinelda-shimmer" />
          <div className="h-11 w-44 rounded-full rosinelda-shimmer" />
        </div>
        <div className="lg:col-span-6">
          <div className="aspect-[16/10] w-full rounded-3xl rosinelda-shimmer" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-4">
        <div className="h-56 rounded-2xl rosinelda-shimmer" />
        <div className="h-56 rounded-2xl rosinelda-shimmer" />
        <div className="h-56 rounded-2xl rosinelda-shimmer" />
      </div>
    </div>
  );
}
