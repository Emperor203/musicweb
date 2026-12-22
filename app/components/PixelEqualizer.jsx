"use client";

import { useEffect, useRef } from "react";

const BAR_COUNT = 16;
const SEGMENTS = 7;

export default function PixelEqualizer({ audioRef, isPlaying }) {
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const peaksRef = useRef(new Array(BAR_COUNT).fill(0));
  const phaseRef = useRef(0);

  useEffect(() => {
    if (!isPlaying || !audioRef?.current) return;
    if (analyserRef.current) {
      if (ctxRef.current?.state === "suspended") {
        ctxRef.current.resume().catch(() => {});
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const audioCtx = new AudioCtx();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;

      const source = audioCtx.createMediaElementSource(audioRef.current);
      source.connect(analyser);
      analyser.connect(audioCtx.destination);

      ctxRef.current = audioCtx;
      analyserRef.current = analyser;
      sourceRef.current = source;
    } catch {
      // Fallback visualizer runs cleanly if Web Audio node cannot attach
    }
  }, [isPlaying, audioRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const freqData = new Uint8Array(32);

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const styles = getComputedStyle(document.documentElement);
      const bgInset = styles.getPropertyValue("--bg-inset").trim() || "#120e0c";
      const accent = styles.getPropertyValue("--accent").trim() || "#e0963e";
      const accentHi = styles.getPropertyValue("--accent-hi").trim() || "#f0ae58";
      const ink = styles.getPropertyValue("--ink").trim() || "#f1e7da";
      const unlit = styles.getPropertyValue("--bg-panel").trim() || "#26201c";

      // Theme-aware inset LCD backing
      ctx.fillStyle = bgInset;
      ctx.fillRect(0, 0, w, h);

      let hasLiveSignal = false;
      if (isPlaying && analyserRef.current) {
        analyserRef.current.getByteFrequencyData(freqData);
        for (let i = 0; i < BAR_COUNT; i += 1) {
          if (freqData[i] > 2) {
            hasLiveSignal = true;
            break;
          }
        }
      }

      phaseRef.current += isPlaying ? 0.14 : 0.02;

      const padX = 6;
      const padY = 5;
      const gapX = 3;
      const gapY = 2;
      const barW = Math.floor((w - padX * 2 - gapX * (BAR_COUNT - 1)) / BAR_COUNT);
      const segH = Math.floor((h - padY * 2 - gapY * (SEGMENTS - 1)) / SEGMENTS);

      for (let i = 0; i < BAR_COUNT; i += 1) {
        let level = 0;
        if (isPlaying) {
          if (hasLiveSignal) {
            const raw = freqData[i + 1] || 0;
            level = Math.round((raw / 255) * SEGMENTS);
          } else {
            // Retro fallback pulse if stream doesn't expose PCM frequency bins
            const wave =
              Math.sin(phaseRef.current + i * 0.55) * 0.4 +
              Math.cos(phaseRef.current * 1.4 - i * 0.35) * 0.35 +
              0.45;
            level = Math.max(1, Math.min(SEGMENTS, Math.round(wave * SEGMENTS)));
          }
        }

        if (level >= peaksRef.current[i]) {
          peaksRef.current[i] = level;
        } else {
          peaksRef.current[i] = Math.max(0, peaksRef.current[i] - 0.14);
        }

        const x = padX + i * (barW + gapX);
        const peakSeg = Math.floor(peaksRef.current[i]);

        for (let s = 0; s < SEGMENTS; s += 1) {
          const y = h - padY - (s + 1) * segH - s * gapY;
          const isLit = s < level;
          const isPeak = isPlaying && s === peakSeg - 1 && peakSeg > 0;

          if (isLit) {
            // Theme-matched monochrome / accent LED bars
            if (s >= SEGMENTS - 1) {
              ctx.fillStyle = ink;
            } else if (s >= SEGMENTS - 3) {
              ctx.fillStyle = accentHi;
            } else {
              ctx.fillStyle = accent;
            }
          } else if (isPeak) {
            ctx.fillStyle = ink;
          } else {
            ctx.fillStyle = unlit;
          }

          ctx.fillRect(x, y, barW, segH);
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  return (
    <canvas
      ref={canvasRef}
      width={280}
      height={52}
      className="pixel-inset pixel-art-img block h-[52px] w-full"
      aria-label="Пиксельный эквалайзер"
    />
  );
}
