import React from "react";
import { Sparkles } from "lucide-react";

export const PageLoadingFallback: React.FC = () => {
  return (
    <div className="w-full min-h-[60vh] flex flex-col items-center justify-center animate-fade-in">
      <div className="relative mb-6">
        <div className="absolute inset-0 bg-luxury-gold/10 rounded-full blur-xl animate-pulse"></div>
        <Sparkles size={32} className="text-luxury-gold/40 animate-spin-slow" />
      </div>
      <div className="flex flex-col items-center gap-2">
        <span className="text-[10px] tracking-[0.3em] text-luxury-gold uppercase font-semibold">
          Woven Banaras
        </span>
        <div className="w-32 h-[1px] bg-gray-100 overflow-hidden relative">
          <div className="absolute inset-y-0 left-0 bg-luxury-gold w-1/2 animate-loading-slide"></div>
        </div>
      </div>
    </div>
  );
};

export const SectionSkeleton: React.FC = () => {
  return (
    <div className="w-full space-y-4 animate-pulse">
      <div className="h-8 bg-gray-100 rounded w-1/3"></div>
      <div className="h-4 bg-gray-50 rounded w-1/2"></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="aspect-[3/4] bg-gray-100 rounded-xl"></div>
        ))}
      </div>
    </div>
  );
};
