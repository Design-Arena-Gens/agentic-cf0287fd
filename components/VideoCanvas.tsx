"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createMusicNode } from "@/lib/music";

type RecordingState = "idle" | "recording" | "processing" | "done";

const WIDTH = 720;  // 9:16 vertical
const HEIGHT = 1280;
const FPS = 30;
const DURATION_SEC = 28; // 25?30s target

function easeInOut(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }

function drawAbacus(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, activeCol = -1, activeBead = -1) {
  const cols = 7;
  const rows = 5;
  const colGap = 36 * scale;
  const rowGap = 36 * scale;
  const beadR = 12 * scale;
  const frameW = (cols - 1) * colGap + 80 * scale;
  const frameH = (rows - 1) * rowGap + 160 * scale;

  ctx.save();
  ctx.translate(x, y);

  // Frame
  ctx.fillStyle = "#8B5A2B";
  ctx.fillRect(0, 0, frameW, 14 * scale);
  ctx.fillRect(0, frameH - 14 * scale, frameW, 14 * scale);
  ctx.fillRect(0, 0, 14 * scale, frameH);
  ctx.fillRect(frameW - 14 * scale, 0, 14 * scale, frameH);

  // Bars
  ctx.strokeStyle = "#C28C5C";
  ctx.lineWidth = 6 * scale;
  for (let r = 0; r < rows; r++) {
    const ry = 50 * scale + r * rowGap;
    ctx.beginPath();
    ctx.moveTo(20 * scale, ry);
    ctx.lineTo(frameW - 20 * scale, ry);
    ctx.stroke();
  }

  // Beads
  for (let c = 0; c < cols; c++) {
    const cx = 40 * scale + c * colGap;
    for (let r = 0; r < rows; r++) {
      const ry = 50 * scale + r * rowGap;
      const hue = 20 + (c * 50) % 360;
      const isActive = c === activeCol && r === activeBead;
      ctx.fillStyle = `hsl(${hue} 80% ${isActive ? 45 : 55}% / 1)`;
      ctx.beginPath();
      ctx.arc(cx, ry, beadR, 0, Math.PI * 2);
      ctx.fill();
      // highlight
      ctx.fillStyle = "#ffffff88";
      ctx.beginPath();
      ctx.arc(cx - beadR / 2.2, ry - beadR / 2.2, beadR / 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawFloatingIcons(ctx: CanvasRenderingContext2D, t: number) {
  // Animated numbers, formulas, brain icons represented as shapes and glyphs
  const items = 20;
  for (let i = 0; i < items; i++) {
    const seed = i * 91.7;
    const phase = (t * 0.15 + i * 0.07) % 1;
    const y = lerp(HEIGHT + 80, -80, phase);
    const x = (seed * 73.3) % WIDTH;
    const rot = (seed % 360) * Math.PI / 180 + phase * Math.PI * 2;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    const kind = i % 4;
    if (kind === 0) {
      ctx.fillStyle = "#ffd166"; // brain icon simplified
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffa600";
      ctx.fillRect(-10, -3, 20, 6);
    } else if (kind === 1) {
      ctx.fillStyle = "#06d6a0"; // plus sign
      ctx.fillRect(-3, -16, 6, 32);
      ctx.fillRect(-16, -3, 32, 6);
    } else if (kind === 2) {
      ctx.fillStyle = "#118ab2"; // sigma-ish
      ctx.beginPath();
      ctx.moveTo(-16, -16);
      ctx.lineTo(16, -16);
      ctx.lineTo(8, -4);
      ctx.lineTo(16, 8);
      ctx.lineTo(-16, 8);
      ctx.lineTo(-8, -4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = "#ef476f"; // number glyph
      ctx.font = "bold 28px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const n = (i * 7) % 9 + 1;
      ctx.fillText(String(n), 0, 0);
    }

    ctx.restore();
  }
}

function drawKid(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, hue: number, smile = 0.6) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Face
  ctx.fillStyle = `hsl(${hue} 70% 70%)`;
  ctx.beginPath();
  ctx.arc(0, 0, 50, 0, Math.PI * 2);
  ctx.fill();
  // Eyes
  ctx.fillStyle = "#222";
  ctx.beginPath(); ctx.arc(-18, -10, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(18, -10, 6, 0, Math.PI * 2); ctx.fill();
  // Smile
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 5, 24, Math.PI * (0.1 + smile * 0.2), Math.PI * (0.9 - smile * 0.2));
  ctx.stroke();
  // Shirt
  ctx.fillStyle = `hsl(${(hue + 180) % 360} 80% 55%)`;
  ctx.beginPath();
  ctx.moveTo(-40, 50);
  ctx.lineTo(40, 50);
  ctx.lineTo(60, 110);
  ctx.lineTo(-60, 110);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTeacher(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Head
  ctx.fillStyle = "#f6c89f";
  ctx.beginPath(); ctx.arc(0, 0, 60, 0, Math.PI * 2); ctx.fill();
  // Hair
  ctx.fillStyle = "#47311f";
  ctx.beginPath(); ctx.arc(0, -20, 68, Math.PI * 0.1, Math.PI * 0.9); ctx.fill();
  // Body
  ctx.fillStyle = "#5e60ce";
  ctx.fillRect(-50, 60, 100, 120);
  // Pointer
  ctx.strokeStyle = "#333"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(30, 80); ctx.lineTo(140, 40); ctx.stroke();
  ctx.restore();
}

function drawTextCard(ctx: CanvasRenderingContext2D, title: string, emoji: string, t: number, index: number) {
  // t: 0..1 in for this card
  const alpha = easeInOut(Math.min(1, Math.max(0, t)));
  const y = lerp(HEIGHT * 0.66, HEIGHT * 0.5, alpha);
  const sx = lerp(0.9, 1.0, alpha);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(WIDTH / 2, y);
  ctx.scale(sx, sx);

  // Card background
  ctx.fillStyle = "#ffffffea";
  ctx.shadowColor = "#00000022";
  ctx.shadowBlur = 24;
  const w = WIDTH * 0.82;
  const h = 160;
  const r = 24;
  ctx.beginPath();
  ctx.moveTo(-w/2 + r, -h/2);
  ctx.lineTo(w/2 - r, -h/2);
  ctx.quadraticCurveTo(w/2, -h/2, w/2, -h/2 + r);
  ctx.lineTo(w/2, h/2 - r);
  ctx.quadraticCurveTo(w/2, h/2, w/2 - r, h/2);
  ctx.lineTo(-w/2 + r, h/2);
  ctx.quadraticCurveTo(-w/2, h/2, -w/2, h/2 - r);
  ctx.lineTo(-w/2, -h/2 + r);
  ctx.quadraticCurveTo(-w/2, -h/2, -w/2 + r, -h/2);
  ctx.closePath();
  ctx.fill();

  // Text
  ctx.fillStyle = "#0b132b";
  ctx.font = "bold 44px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${emoji} ${title}`, 0, 2);

  ctx.restore();
}

function drawEndCard(ctx: CanvasRenderingContext2D, t: number) {
  const alpha = easeInOut(Math.min(1, Math.max(0, t)));
  ctx.save();
  ctx.globalAlpha = alpha;

  // Background
  const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  grad.addColorStop(0, "#72efdd");
  grad.addColorStop(1, "#64dfdf");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Logo text
  ctx.fillStyle = "#073b4c";
  ctx.font = "900 64px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Genius Kids Academy", WIDTH / 2, HEIGHT * 0.33);

  // Tagline
  ctx.fillStyle = "#062c33";
  ctx.font = "600 40px system-ui, sans-serif";
  ctx.fillText("Smart Minds Start Here!", WIDTH / 2, HEIGHT * 0.43);

  // Contact
  ctx.fillStyle = "#073b4c";
  ctx.font = "500 30px system-ui, sans-serif";
  ctx.fillText("Call: +1 (555) 123-4567", WIDTH / 2, HEIGHT * 0.56);
  ctx.fillText("info@geniuskids.academy", WIDTH / 2, HEIGHT * 0.62);
  ctx.fillText("@geniuskidsacademy", WIDTH / 2, HEIGHT * 0.68);

  ctx.restore();
}

function drawBackground(ctx: CanvasRenderingContext2D, t: number) {
  const g = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  g.addColorStop(0, "#ffe29a");
  g.addColorStop(1, "#ffa99f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

export default function VideoCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [recordState, setRecordState] = useState<RecordingState>("idle");
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const timeline = useMemo(() => {
    // Define scene ranges in seconds
    return {
      intro: [0, 4],
      classScene: [4, 9],
      speedChallenge: [9, 13],
      abacusClose: [13, 17],
      benefits: [17, 25], // 4 cards inside
      outro: [25, DURATION_SEC],
    } as const;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const maybeCtx = canvas.getContext("2d");
    if (!maybeCtx) return;
    const ctx = maybeCtx as CanvasRenderingContext2D;

    let raf = 0;
    const startedAt = performance.now();

    function renderFrame(now: number) {
      const tSec = (now - startedAt) / 1000;
      const t = Math.min(tSec, DURATION_SEC);

      // Background base
      drawBackground(ctx, t);
      drawFloatingIcons(ctx, t);

      // Intro
      if (t >= timeline.intro[0] && t < timeline.intro[1]) {
        const local = (t - timeline.intro[0]) / (timeline.intro[1] - timeline.intro[0]);
        const a = easeInOut(local);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = "#1b263b";
        ctx.font = "900 64px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Abacus & Vedic Maths", WIDTH / 2, HEIGHT * 0.34);
        ctx.fillStyle = "#1b263b";
        ctx.font = "700 42px system-ui, sans-serif";
        ctx.fillText("Learn fast. Think smart. Have fun!", WIDTH / 2, HEIGHT * 0.43);
        ctx.restore();
      }

      // Class scene: teacher + kids + abacus
      if (t >= timeline.classScene[0] && t < timeline.classScene[1]) {
        const local = (t - timeline.classScene[0]) / (timeline.classScene[1] - timeline.classScene[0]);
        const bob = Math.sin(local * Math.PI * 2) * 6;
        drawTeacher(ctx, WIDTH * 0.3, HEIGHT * 0.45 + bob, 1.0);
        drawKid(ctx, WIDTH * 0.55, HEIGHT * 0.55 - bob, 0.9, 20);
        drawKid(ctx, WIDTH * 0.70, HEIGHT * 0.60 + bob, 1.0, 200, 0.8);
        drawAbacus(ctx, WIDTH * 0.12, HEIGHT * 0.65, 1.0, Math.floor(local * 6), Math.floor(local * 5) % 5);
      }

      // Speed challenge: numbers fly, kids cheering
      if (t >= timeline.speedChallenge[0] && t < timeline.speedChallenge[1]) {
        const local = (t - timeline.speedChallenge[0]) / (timeline.speedChallenge[1] - timeline.speedChallenge[0]);
        const nA = Math.floor(local * 30) % 50;
        const nB = Math.floor(local * 47) % 50;
        ctx.fillStyle = "#0b132b";
        ctx.font = "900 92px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${nA} + ${nB} = ${nA + nB}` , WIDTH / 2, HEIGHT * 0.32);
        drawKid(ctx, WIDTH * 0.32, HEIGHT * 0.62, 1.0, 320, 0.9);
        drawKid(ctx, WIDTH * 0.68, HEIGHT * 0.62, 1.0, 120, 0.9);
      }

      // Abacus close-up
      if (t >= timeline.abacusClose[0] && t < timeline.abacusClose[1]) {
        const local = (t - timeline.abacusClose[0]) / (timeline.abacusClose[1] - timeline.abacusClose[0]);
        const activeCol = Math.floor(local * 12) % 7;
        const activeBead = Math.floor(local * 15) % 5;
        drawAbacus(ctx, WIDTH * 0.15, HEIGHT * 0.42, 1.4, activeCol, activeBead);
      }

      // Benefits cards sequence (each ~2s)
      if (t >= timeline.benefits[0] && t < timeline.benefits[1]) {
        const total = timeline.benefits[1] - timeline.benefits[0];
        const local = (t - timeline.benefits[0]) / total; // 0..1
        const cardIdx = Math.floor(local * 4);
        const perStart = timeline.benefits[0] + cardIdx * (total / 4);
        const perEnd = perStart + total / 4;
        const perT = (t - perStart) / (perEnd - perStart);
        const items = [
          { title: "Boosts Concentration", emoji: "??" },
          { title: "Increases Calculation Speed", emoji: "?" },
          { title: "Enhances Memory", emoji: "??" },
          { title: "Builds Confidence", emoji: "??" },
        ];
        drawTextCard(ctx, items[cardIdx].title, items[cardIdx].emoji, perT, cardIdx);
      }

      // Outro
      if (t >= timeline.outro[0]) {
        const local = Math.min(1, (t - timeline.outro[0]) / 1.2);
        drawEndCard(ctx, local);
      }

      // Frame counter/progress bar (subtle)
      const progress = t / DURATION_SEC;
      ctx.fillStyle = "#00000026";
      ctx.fillRect(WIDTH * 0.1, HEIGHT - 26, WIDTH * 0.8, 8);
      ctx.fillStyle = "#06d6a0";
      ctx.fillRect(WIDTH * 0.1, HEIGHT - 26, WIDTH * 0.8 * progress, 8);

      if (t < DURATION_SEC) raf = requestAnimationFrame(renderFrame);
    }

    raf = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(raf);
  }, [timeline]);

  async function handleRecord() {
    if (recordState === "recording" || recordState === "processing") return;
    setDownloadUrl(null);
    setRecordState("recording");
    const canvas = canvasRef.current!;

    // Prepare audio via WebAudio
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const music = createMusicNode(audioCtx);
    const dest = audioCtx.createMediaStreamDestination();
    music.connect(dest);

    // Capture canvas stream
    const stream = (canvas as any).captureStream?.(FPS) as MediaStream;
    if (!stream) {
      alert("Canvas captureStream not supported in this browser.");
      setRecordState("idle");
      return;
    }
    // Add audio track
    dest.stream.getAudioTracks().forEach((track) => stream.addTrack(track));

    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
      ? "video/webm;codecs=vp9,opus"
      : "video/webm";
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000, audioBitsPerSecond: 160_000 });

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    recorder.onstop = () => {
      setRecordState("processing");
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
      setRecordState("done");
      // Close audio context after a short delay to let recorder finalize
      setTimeout(() => audioCtx.close(), 200);
    };

    recorder.start();
    // Stop after DURATION_SEC
    setTimeout(() => recorder.stop(), DURATION_SEC * 1000 + 150);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "center" }}>
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        style={{
          width: Math.min(360, typeof window !== 'undefined' ? window.innerWidth - 32 : 360),
          height: Math.min(640, typeof window !== 'undefined' ? window.innerHeight - 180 : 640),
          maxWidth: "90vw",
          borderRadius: 16,
          boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
          background: "#fff",
        }}
      />
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
        <button
          onClick={handleRecord}
          disabled={recordState === "recording" || recordState === "processing"}
          style={{
            padding: "12px 18px",
            borderRadius: 999,
            border: "none",
            background: recordState === "recording" ? "#ef476f" : "#06d6a0",
            color: "#fff",
            fontWeight: 700,
          }}
        >
          {recordState === "recording" ? "Recording..." : recordState === "processing" ? "Processing..." : "Export 28s Video"}
        </button>
        {downloadUrl && (
          <a
            href={downloadUrl}
            download="genius-kids-academy-promo.webm"
            style={{
              padding: "12px 18px",
              borderRadius: 999,
              background: "#118ab2",
              color: "#fff",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >Download Video</a>
        )}
      </div>
      <p style={{ color: "#14213d", margin: 0, fontWeight: 600 }}>
        Tip: Keep this tab visible while recording.
      </p>
    </div>
  );
}
