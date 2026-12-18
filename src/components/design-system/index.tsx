/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { COLORS, TYPOGRAPHY } from "../../core/design-system/tokens";
import {
  X,
  Search,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  Image as ImageIcon
} from "lucide-react";

// ==========================================
// 1. BUTTONS (Material 3 + ZARA Style)
// ==========================================

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  icon?: React.ReactNode;
  isLoading?: boolean;
}

export const PrimaryButton: React.FC<ButtonProps> = ({
  children,
  icon,
  isLoading,
  className = "",
  disabled,
  ...props
}) => {
  return (
    <motion.button
      whileTap={{ scale: disabled || isLoading ? 1 : 0.98 }}
      className={`relative py-3.5 px-8 bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed font-sans text-[11px] font-bold tracking-[0.25em] uppercase border border-luxury-black flex items-center justify-center gap-2 rounded-none select-none cursor-pointer ${className}`}
      disabled={disabled || isLoading}
      {...(props as any)}
    >
      {isLoading ? (
        <Loader2 size={14} className="animate-spin" />
      ) : (
        <>
          {icon && <span className="text-current">{icon}</span>}
          {children}
        </>
      )}
    </motion.button>
  );
};

export const SecondaryButton: React.FC<ButtonProps> = ({
  children,
  icon,
  isLoading,
  className = "",
  disabled,
  ...props
}) => {
  return (
    <motion.button
      whileTap={{ scale: disabled || isLoading ? 1 : 0.98 }}
      className={`relative py-3.5 px-8 bg-luxury-gold text-luxury-black hover:bg-luxury-black hover:text-white hover:border-luxury-black transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed font-sans text-[11px] font-bold tracking-[0.25em] uppercase border border-luxury-gold flex items-center justify-center gap-2 rounded-none select-none cursor-pointer ${className}`}
      disabled={disabled || isLoading}
      {...(props as any)}
    >
      {isLoading ? (
        <Loader2 size={14} className="animate-spin" />
      ) : (
        <>
          {icon && <span className="text-current">{icon}</span>}
          {children}
        </>
      )}
    </motion.button>
  );
};

export const OutlinedButton: React.FC<ButtonProps> = ({
  children,
  icon,
  isLoading,
  className = "",
  disabled,
  ...props
}) => {
  return (
    <motion.button
      whileTap={{ scale: disabled || isLoading ? 1 : 0.98 }}
      className={`relative py-3.5 px-8 bg-transparent text-luxury-black hover:bg-luxury-black hover:text-white transition-all duration-300 border border-luxury-border hover:border-luxury-black disabled:opacity-40 disabled:cursor-not-allowed font-sans text-[11px] font-bold tracking-[0.2em] uppercase flex items-center justify-center gap-2 rounded-none select-none cursor-pointer ${className}`}
      disabled={disabled || isLoading}
      {...(props as any)}
    >
      {isLoading ? (
        <Loader2 size={14} className="animate-spin" />
      ) : (
        <>
          {icon && <span className="text-current">{icon}</span>}
          {children}
        </>
      )}
    </motion.button>
  );
};

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export const IconButton: React.FC<IconButtonProps> = ({
  children,
  className = "",
  ...props
}) => {
  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      className={`p-2.5 rounded-full hover:bg-luxury-cream transition-colors duration-200 border border-transparent hover:border-luxury-border text-luxury-black/80 hover:text-luxury-gold flex items-center justify-center cursor-pointer select-none ${className}`}
      {...(props as any)}
    >
      {children}
    </motion.button>
  );
};

// ==========================================
// 2. LOADERS (Material 3 Circular & Skeleton)
// ==========================================

export const CircularLoader: React.FC<{ size?: number; text?: string }> = ({
  size = 24,
  text
}) => {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-6">
      <Loader2 size={size} className="animate-spin text-luxury-gold" strokeWidth={1.5} />
      {text && (
        <span className="text-[10px] tracking-[0.25em] text-luxury-gold font-sans font-medium uppercase animate-pulse">
          {text}
        </span>
      )}
    </div>
  );
};

export const SkeletonLoader: React.FC<{
  variant?: "text" | "rectangular" | "circle";
  height?: string | number;
  width?: string | number;
  className?: string;
}> = ({ variant = "rectangular", height, width, className = "" }) => {
  const style: React.CSSProperties = {
    height: height !== undefined ? height : variant === "text" ? "1em" : "150px",
    width: width !== undefined ? width : "100%",
  };

  const roundedClass =
    variant === "circle"
      ? "rounded-full"
      : variant === "text"
      ? "rounded"
      : "rounded-none";

  return (
    <div
      style={style}
      className={`relative overflow-hidden bg-luxury-gray-light animate-pulse ${roundedClass} ${className}`}
    >
      <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent animate-[loading-slide_2.2s_infinite_ease-in-out]"></div>
    </div>
  );
};

export const LoadingWidget: React.FC<{ text?: string }> = ({
  text = "SELECTING BESPOKE DRAPES"
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 bg-white/50 border border-luxury-border/40 backdrop-blur-md">
      <CircularLoader size={32} text={text} />
    </div>
  );
};

// ==========================================
// 3. STATES (Empty, Error)
// ==========================================

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}> = ({ title, description, actionText, onAction, icon }) => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 max-w-md mx-auto py-16">
      <div className="mb-6 text-luxury-gold/60 p-4 border border-dashed border-luxury-border rounded-full">
        {icon || <Search size={28} strokeWidth={1} />}
      </div>
      <h3 className="text-sm tracking-[0.2em] font-serif text-luxury-black font-semibold uppercase mb-2">
        {title}
      </h3>
      <p className="text-xs text-gray-400 font-sans font-light leading-relaxed mb-8">
        {description}
      </p>
      {actionText && onAction && (
        <PrimaryButton onClick={onAction}>
          {actionText}
        </PrimaryButton>
      )}
    </div>
  );
};

export const ErrorState: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 max-w-md mx-auto py-16 border border-red-100/50 bg-red-50/10">
      <div className="mb-4 text-red-600">
        <AlertTriangle size={32} strokeWidth={1.5} />
      </div>
      <h3 className="text-sm tracking-[0.2em] font-serif text-red-700 font-semibold uppercase mb-2">
        ENCOUNTERED A DISCREPANCY
      </h3>
      <p className="text-xs text-red-500 font-sans leading-relaxed mb-6">
        {message}
      </p>
      {onRetry && (
        <OutlinedButton onClick={onRetry} className="border-red-200 text-red-700 hover:bg-red-700 hover:text-white hover:border-red-700">
          RETRY TRANSACTION
        </OutlinedButton>
      )}
    </div>
  );
};

// ==========================================
// 4. SNACKBAR & DIALOG MANAGER
// ==========================================

export interface SnackBarItem {
  id: string;
  message: string;
  type: "success" | "error" | "info" | "warning";
}

export const SnackBar: React.FC<{
  snackbar: SnackBarItem;
  onClose: (id: string) => void;
}> = ({ snackbar, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(snackbar.id);
    }, 2500);
    return () => clearTimeout(timer);
  }, [snackbar.id, onClose]);

  const icons = {
    success: <CheckCircle2 size={16} className="text-emerald-600" />,
    error: <AlertTriangle size={16} className="text-red-600" />,
    warning: <AlertTriangle size={16} className="text-amber-600" />,
    info: <Info size={16} className="text-blue-600" />
  };

  const bgColors = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-900 shadow-xl",
    error: "border-red-200 bg-red-50 text-red-900 shadow-xl",
    warning: "border-amber-200 bg-amber-50 text-amber-900 shadow-xl",
    info: "border-blue-200 bg-blue-50 text-blue-900 shadow-xl"
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -15, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={`flex items-center gap-3 px-4 py-3 border text-[11px] font-sans rounded-none ${bgColors[snackbar.type]} w-full max-w-sm pointer-events-auto`}
    >
      <div className="flex-shrink-0">{icons[snackbar.type]}</div>
      <div className="flex-grow font-medium leading-relaxed tracking-wide uppercase text-[10px]">
        {snackbar.message}
      </div>
      <button
        onClick={() => onClose(snackbar.id)}
        className="flex-shrink-0 text-gray-500 hover:text-luxury-black cursor-pointer"
      >
        <X size={14} />
      </button>
    </motion.div>
  );
};

// Global Floating SnackBar Container
export const SnackBarManager: React.FC<{
  snackbars: SnackBarItem[];
  onRemove: (id: string) => void;
}> = ({ snackbars, onRemove }) => {
  // Maximum one notification visible at a time. New notification replaces previous.
  const latestSnackbar = snackbars.length > 0 ? [snackbars[snackbars.length - 1]] : [];

  return (
    <div className="fixed top-16 sm:top-20 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0 z-50 flex flex-col items-center sm:items-end pointer-events-none w-[92%] max-w-sm">
      <div className="pointer-events-auto w-full flex flex-col items-center sm:items-end">
        <AnimatePresence mode="wait">
          {latestSnackbar.map(item => (
            <SnackBar key={item.id} snackbar={item} onClose={onRemove} />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export const DialogManager: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ isOpen, onClose, title, children, maxWidthClass = "max-w-md" }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-luxury-black/60 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ type: "spring", duration: 0.4 }}
            className={`relative bg-white w-full ${maxWidthClass} border border-luxury-border shadow-2xl overflow-hidden z-10 flex flex-col`}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-luxury-border/60">
              <h3 className="text-xs tracking-[0.2em] font-serif text-luxury-black font-semibold">
                {title}
              </h3>
              <button
                onClick={onClose}
                className="p-1 text-gray-400 hover:text-luxury-black hover:bg-luxury-gray-light transition-colors rounded cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-6 max-h-[80vh] overflow-y-auto font-sans text-xs text-gray-600 leading-relaxed font-light">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export const BottomSheet: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ isOpen, onClose, title, children }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-luxury-black/50 backdrop-blur-sm"
          />

          {/* Sheet */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 220 }}
            className="relative bg-white w-full max-w-lg border-t border-luxury-border shadow-2xl rounded-t-[20px] overflow-hidden z-10 flex flex-col max-h-[90vh]"
          >
            {/* Drag Handle ornament */}
            <div className="w-full flex justify-center pt-3 pb-1">
              <div className="w-12 h-1 bg-gray-200 rounded-full" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-5 pb-4 pt-1 border-b border-luxury-border/60">
              <h3 className="text-xs tracking-[0.2em] font-serif text-luxury-black font-semibold">
                {title}
              </h3>
              <button
                onClick={onClose}
                className="p-1.5 text-gray-400 hover:text-luxury-black hover:bg-luxury-gray-light rounded-full cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="p-6 overflow-y-auto font-sans text-xs text-gray-600 font-light leading-relaxed">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

// ==========================================
// 5. INPUT FIELDS (Search & Floating Form Text)
// ==========================================

interface SearchFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  onSearch?: (value: string) => void;
  onClear?: () => void;
}

export const SearchField: React.FC<SearchFieldProps> = ({
  value,
  onChange,
  onSearch,
  onClear,
  placeholder = "SEARCH OUR CHRONICLED WEAVES...",
  className = "",
  ...props
}) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && onSearch) {
      onSearch(e.currentTarget.value);
    }
  };

  return (
    <div className={`relative w-full ${className}`}>
      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
        <Search size={16} strokeWidth={1.5} />
      </span>
      <input
        type="text"
        value={value}
        onChange={onChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="w-full pl-11 pr-11 py-3.5 bg-luxury-gray-light text-luxury-black border border-transparent focus:border-luxury-gold focus:bg-white text-[11px] font-sans tracking-[0.1em] placeholder-gray-400 focus:outline-none transition-all duration-300 rounded-none uppercase"
        {...props}
      />
      {value && (
        <button
          onClick={onClear}
          type="button"
          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-luxury-black transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
};

interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  helperText?: string;
}

export const CustomTextField: React.FC<TextFieldProps> = ({
  label,
  error,
  helperText,
  value,
  onChange,
  className = "",
  placeholder,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const hasVal = value !== undefined && value !== null && String(value).length > 0;

  return (
    <div className={`relative flex flex-col gap-1 w-full ${className}`}>
      <div className="relative">
        <input
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          value={value}
          onChange={onChange}
          placeholder={placeholder || " "}
          className={`w-full pt-6 pb-2 px-3 bg-luxury-gray-light text-luxury-black text-xs font-sans tracking-wide border-b focus:outline-none transition-colors duration-200 rounded-none placeholder-transparent ${
            error
              ? "border-red-500 focus:border-red-500"
              : "border-luxury-border/60 focus:border-luxury-black"
          }`}
          {...props}
        />
        {/* Float Label */}
        <span
          className={`absolute left-3 pointer-events-none transition-all duration-200 text-gray-400 font-sans ${
            isFocused || hasVal
              ? "text-[9px] tracking-widest uppercase top-1 text-luxury-gold font-bold"
              : "text-xs top-4"
          }`}
        >
          {label}
        </span>
      </div>
      {error ? (
        <span className="text-[10px] text-red-600 font-sans tracking-wide mt-0.5 uppercase">
          {error}
        </span>
      ) : helperText ? (
        <span className="text-[10px] text-gray-400 font-sans tracking-wide mt-0.5">
          {helperText}
        </span>
      ) : null}
    </div>
  );
};

// ==========================================
// 6. IMAGE LOADERS (Standard & Cached Network)
// ==========================================

export const ImageLoader: React.FC<{
  src: string;
  alt: string;
  className?: string;
  aspectRatioClass?: string;
}> = ({ src, alt, className = "", aspectRatioClass = "aspect-[3/4]" }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-luxury-gray-light ${aspectRatioClass} ${className}`}>
      {isLoading && src && (
        <div className="absolute inset-0 flex items-center justify-center bg-luxury-gray-light z-10">
          <Loader2 size={20} className="animate-spin text-luxury-gold/50" />
        </div>
      )}
      {hasError || !src ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-luxury-gray-light p-4 text-center z-10">
          <ImageIcon size={18} className="text-gray-300 mb-1" />
          <span className="text-[8px] font-mono text-gray-400 uppercase tracking-widest">
            {!src ? "No image provided" : "Atelier Asset offline"}
          </span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          onLoad={() => setIsLoading(false)}
          onError={() => {
            setIsLoading(false);
            setHasError(true);
          }}
          className={`w-full h-full object-cover transition-all duration-700 ease-out ${
            isLoading ? "opacity-0 scale-98" : "opacity-100 scale-100"
          }`}
          referrerPolicy="no-referrer"
          loading="lazy"
        />
      )}
    </div>
  );
};

export const CachedNetworkImageWidget: React.FC<{
  src: string;
  alt: string;
  className?: string;
  aspectRatioClass?: string;
}> = ({ src, alt, className = "", aspectRatioClass = "aspect-[3/4]" }) => {
  // Leverages default browser caching with persistent storage optimization
  return (
    <div className="relative group">
      <ImageLoader
        src={src}
        alt={alt}
        className={className}
        aspectRatioClass={aspectRatioClass}
      />
      {/* Light Luxury Gold Border highlight */}
      <div className="absolute inset-0 border border-transparent group-hover:border-luxury-gold/20 transition-all pointer-events-none duration-500" />
    </div>
  );
};

// ==========================================
// 7. ORNAMENTAL / STRUCTURES
// ==========================================

export const Divider: React.FC<{
  text?: string;
  className?: string;
}> = ({ text, className = "" }) => {
  return (
    <div className={`flex items-center justify-center my-6 w-full ${className}`}>
      <div className="flex-grow h-[1px] bg-luxury-border/60"></div>
      {text && (
        <span className="px-4 text-[9px] font-serif tracking-[0.4em] uppercase text-luxury-gold font-light">
          {text}
        </span>
      )}
      <div className="flex-grow h-[1px] bg-luxury-border/60"></div>
    </div>
  );
};

export const SectionTitle: React.FC<{
  title: string;
  subtitle?: string;
  alignment?: "center" | "left";
}> = ({ title, subtitle, alignment = "center" }) => {
  return (
    <div className={`mb-12 ${alignment === "center" ? "text-center" : "text-left"}`}>
      {subtitle && (
        <span className="block text-luxury-gold text-[9px] sm:text-[10px] tracking-[0.4em] font-sans font-bold uppercase mb-2">
          {subtitle}
        </span>
      )}
      <h2 className="text-xl sm:text-2xl lg:text-3xl font-serif text-luxury-black tracking-[0.2em] font-medium leading-none">
        {title}
      </h2>
      <div className={`mt-4 flex items-center gap-1 ${alignment === "center" ? "justify-center" : "justify-start"}`}>
        <span className="h-[1px] w-6 bg-luxury-gold/50"></span>
        <span className="h-1 w-1 bg-luxury-gold rounded-full"></span>
        <span className="h-[1px] w-6 bg-luxury-gold/50"></span>
      </div>
    </div>
  );
};

// ==========================================
// 8. CARDS (Responsive & Categories & Banners)
// ==========================================

interface ResponsiveCardProps {
  imageUrl: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  price?: number;
  discountPrice?: number;
  onClick?: () => void;
  className?: string;
}

export const ResponsiveCard: React.FC<ResponsiveCardProps> = ({
  imageUrl,
  title,
  subtitle,
  badgeText,
  price,
  discountPrice,
  onClick,
  className = ""
}) => {
  return (
    <div
      onClick={onClick}
      className={`group flex flex-col bg-white border border-transparent hover:border-luxury-border/40 p-2 sm:p-3 transition-all duration-300 cursor-pointer ${className}`}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-luxury-gray-light">
        <CachedNetworkImageWidget src={imageUrl} alt={title} aspectRatioClass="h-full w-full" />
        
        {badgeText && (
          <span className="absolute top-3 left-3 bg-luxury-black text-white text-[8px] tracking-[0.2em] font-sans font-bold px-2.5 py-1 uppercase z-10">
            {badgeText}
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-col">
        {subtitle && (
          <span className="text-[9px] tracking-widest text-luxury-gold font-sans font-semibold uppercase">
            {subtitle}
          </span>
        )}
        <h3 className="text-xs sm:text-sm font-serif text-luxury-black tracking-widest font-semibold mt-1.5 leading-tight group-hover:text-luxury-gold transition-colors">
          {title}
        </h3>

        {price !== undefined && (
          <div className="flex items-center gap-2 mt-2 font-mono text-[11px] sm:text-xs">
            {discountPrice !== undefined ? (
              <>
                <span className="text-red-600 font-semibold">₹{discountPrice.toLocaleString()}</span>
                <span className="text-gray-400 line-through">₹{price.toLocaleString()}</span>
              </>
            ) : (
              <span className="font-semibold">₹{price.toLocaleString()}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const CategoryCard: React.FC<{
  imageUrl: string;
  title: string;
  count?: number;
  onClick?: () => void;
  className?: string;
}> = ({ imageUrl, title, count, onClick, className = "" }) => {
  return (
    <div
      onClick={onClick}
      className={`group relative aspect-[4/5] w-full overflow-hidden cursor-pointer select-none bg-luxury-black ${className}`}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={title}
          className="w-full h-full object-cover opacity-85 group-hover:opacity-65 transition-all duration-700 ease-out group-hover:scale-105"
          referrerPolicy="no-referrer"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center text-gray-500 opacity-40">
           <ImageIcon size={24} />
           <span className="text-[8px] mt-2 tracking-widest">NO ASSET</span>
        </div>
      )}
      {/* Light Overlay Gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-luxury-black/90 via-luxury-black/35 to-transparent"></div>
      
      {/* Absolute details */}
      <div className="absolute bottom-6 left-6 right-6 flex flex-col z-10 text-white">
        <h3 className="text-sm sm:text-base font-serif tracking-[0.25em] font-bold uppercase leading-tight group-hover:text-luxury-gold transition-colors">
          {title}
        </h3>
        {count !== undefined && (
          <span className="text-[9px] tracking-[0.2em] font-mono text-gray-300 mt-2 uppercase">
            {count} ATELIER DRAPES
          </span>
        )}
      </div>
    </div>
  );
};

export const BannerWidget: React.FC<{
  imageUrl: string;
  mobileImageUrl?: string;
  title: string;
  subtitle: string;
  linkText?: string;
  onClick?: () => void;
  className?: string;
  overlayColor?: string;
  overlayOpacity?: number;
  textAlignment?: "left" | "center" | "right";
  buttonStyle?: "primary" | "secondary" | "outline" | "ghost";
}> = ({ 
  imageUrl, 
  mobileImageUrl,
  title, 
  subtitle, 
  linkText = "DISCOVER CATALOGUE", 
  onClick, 
  className = "",
  overlayColor = "#000000",
  overlayOpacity = 0.4,
  textAlignment = "center",
  buttonStyle = "primary"
}) => {
  const alignmentClass = 
    textAlignment === 'left' ? 'items-start text-left' :
    textAlignment === 'right' ? 'items-end text-right' : 'items-center text-center';

  return (
    <div className={`relative w-full overflow-hidden bg-luxury-black ${className}`}>
      {/* Desktop Image */}
      {imageUrl && (
        <img
          src={imageUrl}
          alt={title}
          className={`w-full h-full object-cover object-center transition-transform duration-1000 scale-100 hover:scale-102 ${mobileImageUrl ? 'hidden sm:block' : ''}`}
          referrerPolicy="no-referrer"
          loading="lazy"
        />
      )}
      {/* Mobile Image */}
      {mobileImageUrl && (
        <img
          src={mobileImageUrl}
          alt={title}
          className="w-full h-full object-cover object-center sm:hidden"
          referrerPolicy="no-referrer"
          loading="lazy"
        />
      )}
      
      {/* Dynamic Overlay */}
      <div 
        className="absolute inset-0 z-[1]" 
        style={{ backgroundColor: overlayColor, opacity: overlayOpacity }}
      />
      
      {/* Gradient for depth */}
      <div className="absolute inset-0 bg-gradient-to-t from-luxury-black/60 via-transparent to-transparent z-[2]"></div>
      
      <div className={`absolute inset-0 flex flex-col justify-end pb-12 sm:pb-20 px-8 sm:px-20 z-10 max-w-7xl mx-auto ${alignmentClass}`}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="max-w-2xl"
        >
          <span className="text-luxury-gold text-[9px] sm:text-[10px] tracking-[0.4em] font-sans font-bold mb-4 block uppercase">
            {subtitle.split('\n')[0]}
          </span>
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-serif text-white tracking-[0.25em] font-bold mb-4 leading-tight uppercase">
            {title}
          </h2>
          <p className="text-[10px] sm:text-xs text-gray-300 font-sans font-light tracking-widest mb-8 leading-relaxed opacity-80">
            {subtitle.includes('\n') ? subtitle.split('\n').slice(1).join('\n') : subtitle}
          </p>
          
          {onClick && (
            <button
              onClick={onClick}
              className={`
                py-3.5 px-10 text-[9px] sm:text-[10px] tracking-[0.25em] font-bold transition-all cursor-pointer border
                ${buttonStyle === 'primary' ? 'bg-white text-luxury-black border-white hover:bg-luxury-gold hover:text-white hover:border-luxury-gold' : 
                  buttonStyle === 'secondary' ? 'bg-luxury-gold text-white border-luxury-gold hover:bg-white hover:text-luxury-black hover:border-white' :
                  buttonStyle === 'outline' ? 'bg-transparent text-white border-white hover:bg-white hover:text-luxury-black' :
                  'bg-transparent text-white border-transparent hover:text-luxury-gold underline underline-offset-8'}
              `}
            >
              {linkText}
            </button>
          )}
        </motion.div>
      </div>
    </div>
  );
};
