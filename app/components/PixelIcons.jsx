"use client";

export function PixelLogoMark({ className = "h-10 w-10" }) {
  // Crisp 12x12 monochrome + warm amber pixel-art emblem (zero rainbow)
  return (
    <svg
      viewBox="0 0 12 12"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect width="12" height="12" fill="#2c2521" />
      {/* Pixelated arch / A silhouette in warm cream & amber */}
      <rect x="5" y="1" width="2" height="1" fill="#e0963e" />
      <rect x="4" y="2" width="1" height="1" fill="#f1e7da" />
      <rect x="5" y="2" width="2" height="1" fill="#e0963e" />
      <rect x="7" y="2" width="1" height="1" fill="#f1e7da" />
      <rect x="3" y="3" width="6" height="1" fill="#f1e7da" />
      <rect x="3" y="4" width="6" height="1" fill="#d9cbb8" />
      <rect x="2" y="5" width="8" height="1" fill="#c7b8a5" />
      <rect x="2" y="6" width="2" height="1" fill="#b5a798" />
      <rect x="4" y="6" width="1" height="1" fill="#e0963e" />
      <rect x="7" y="6" width="1" height="1" fill="#e0963e" />
      <rect x="8" y="6" width="2" height="1" fill="#b5a798" />
      <rect x="2" y="7" width="2" height="1" fill="#9e9082" />
      <rect x="8" y="7" width="2" height="1" fill="#9e9082" />
      <rect x="1" y="8" width="3" height="1" fill="#b5a798" />
      <rect x="8" y="8" width="3" height="1" fill="#b5a798" />
      <rect x="1" y="9" width="2" height="1" fill="#d9cbb8" />
      <rect x="9" y="9" width="2" height="1" fill="#d9cbb8" />
      <rect x="0" y="10" width="2" height="1" fill="#f1e7da" />
      <rect x="10" y="10" width="2" height="1" fill="#f1e7da" />
    </svg>
  );
}

export function PixelPlayIcon({ className = "h-5 w-5" }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" fill="currentColor">
      <rect x="2" y="1" width="2" height="10" />
      <rect x="4" y="2" width="2" height="8" />
      <rect x="6" y="3" width="2" height="6" />
      <rect x="8" y="4" width="2" height="4" />
      <rect x="10" y="5" width="1" height="2" />
    </svg>
  );
}

export function PixelPauseIcon({ className = "h-5 w-5" }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" fill="currentColor">
      <rect x="2" y="1" width="3" height="10" />
      <rect x="7" y="1" width="3" height="10" />
    </svg>
  );
}

export function PixelPrevIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" fill="currentColor">
      <rect x="1" y="2" width="2" height="8" />
      <rect x="9" y="2" width="2" height="8" />
      <rect x="7" y="3" width="2" height="6" />
      <rect x="5" y="4" width="2" height="4" />
      <rect x="3" y="5" width="2" height="2" />
    </svg>
  );
}

export function PixelNextIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" fill="currentColor">
      <rect x="9" y="2" width="2" height="8" />
      <rect x="1" y="2" width="2" height="8" />
      <rect x="3" y="3" width="2" height="6" />
      <rect x="5" y="4" width="2" height="4" />
      <rect x="7" y="5" width="2" height="2" />
    </svg>
  );
}

export function PixelShuffleIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" fill="currentColor">
      <rect x="1" y="3" width="3" height="1" />
      <rect x="4" y="4" width="1" height="1" />
      <rect x="5" y="5" width="2" height="2" />
      <rect x="7" y="7" width="1" height="1" />
      <rect x="8" y="8" width="3" height="1" />
      <rect x="10" y="7" width="1" height="3" />
      <rect x="1" y="8" width="3" height="1" />
      <rect x="4" y="7" width="1" height="1" />
      <rect x="7" y="4" width="1" height="1" />
      <rect x="8" y="3" width="3" height="1" />
      <rect x="10" y="2" width="1" height="3" />
    </svg>
  );
}

export function PixelRepeatIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" fill="currentColor">
      <rect x="2" y="2" width="7" height="2" />
      <rect x="8" y="1" width="2" height="4" />
      <rect x="10" y="2" width="1" height="2" />
      <rect x="1" y="3" width="2" height="4" />
      <rect x="3" y="8" width="7" height="2" />
      <rect x="2" y="7" width="2" height="4" />
      <rect x="1" y="8" width="1" height="2" />
      <rect x="9" y="5" width="2" height="4" />
    </svg>
  );
}

export function PixelHeartIcon({ filled = false, className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" fill="currentColor">
      {filled ? (
        <>
          <rect x="2" y="2" width="3" height="1" />
          <rect x="7" y="2" width="3" height="1" />
          <rect x="1" y="3" width="10" height="3" />
          <rect x="2" y="6" width="8" height="2" />
          <rect x="3" y="8" width="6" height="1" />
          <rect x="4" y="9" width="4" height="1" />
          <rect x="5" y="10" width="2" height="1" />
        </>
      ) : (
        <>
          <rect x="2" y="2" width="3" height="1" />
          <rect x="7" y="2" width="3" height="1" />
          <rect x="1" y="3" width="1" height="3" />
          <rect x="5" y="3" width="2" height="1" />
          <rect x="10" y="3" width="1" height="3" />
          <rect x="2" y="6" width="1" height="2" />
          <rect x="9" y="6" width="1" height="2" />
          <rect x="3" y="8" width="1" height="1" />
          <rect x="8" y="8" width="1" height="1" />
          <rect x="4" y="9" width="1" height="1" />
          <rect x="7" y="9" width="1" height="1" />
          <rect x="5" y="10" width="2" height="1" />
        </>
      )}
    </svg>
  );
}

export function PixelVolumeIcon({ muted = false, className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" fill="currentColor">
      <rect x="1" y="4" width="2" height="4" />
      <rect x="3" y="3" width="1" height="6" />
      <rect x="4" y="2" width="2" height="8" />
      {muted ? (
        <>
          <rect x="7" y="4" width="1" height="1" />
          <rect x="8" y="5" width="2" height="2" />
          <rect x="10" y="4" width="1" height="1" />
          <rect x="7" y="7" width="1" height="1" />
          <rect x="10" y="7" width="1" height="1" />
        </>
      ) : (
        <>
          <rect x="8" y="4" width="1" height="4" />
          <rect x="10" y="2" width="1" height="8" />
        </>
      )}
    </svg>
  );
}

export function PixelSearchIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" fill="currentColor">
      <rect x="3" y="1" width="4" height="1" />
      <rect x="2" y="2" width="1" height="1" />
      <rect x="7" y="2" width="1" height="1" />
      <rect x="1" y="3" width="1" height="4" />
      <rect x="8" y="3" width="1" height="4" />
      <rect x="2" y="7" width="1" height="1" />
      <rect x="7" y="7" width="2" height="2" />
      <rect x="3" y="8" width="4" height="1" />
      <rect x="9" y="9" width="2" height="2" />
    </svg>
  );
}

export function PixelDiscIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" fill="currentColor">
      <rect x="3" y="1" width="6" height="1" />
      <rect x="2" y="2" width="8" height="1" />
      <rect x="1" y="3" width="10" height="2" />
      <rect x="1" y="5" width="4" height="2" />
      <rect x="7" y="5" width="4" height="2" />
      <rect x="1" y="7" width="10" height="2" />
      <rect x="2" y="9" width="8" height="1" />
      <rect x="3" y="10" width="6" height="1" />
    </svg>
  );
}

export function PixelRadioIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" fill="currentColor">
      <rect x="2" y="1" width="1" height="2" />
      <rect x="3" y="2" width="2" height="1" />
      <rect x="5" y="3" width="2" height="1" />
      <rect x="1" y="4" width="10" height="7" />
      <rect x="2" y="5" width="4" height="4" fill="#171311" />
      <rect x="7" y="5" width="3" height="1" fill="#171311" />
      <rect x="7" y="7" width="3" height="1" fill="#171311" />
      <rect x="7" y="9" width="2" height="1" fill="#171311" />
    </svg>
  );
}

export function PixelLyricsIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" fill="currentColor">
      <rect x="1" y="2" width="10" height="2" />
      <rect x="1" y="5" width="7" height="2" />
      <rect x="1" y="8" width="9" height="2" />
    </svg>
  );
}
