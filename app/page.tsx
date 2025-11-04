"use client";

import dynamic from "next/dynamic";
import "./globals.css";

const VideoCanvas = dynamic(() => import("@/components/VideoCanvas"), { ssr: false });

export default function Page() {
  return (
    <div style={{
      width: "100vw",
      height: "100vh",
      background: "linear-gradient(180deg, #fffbf0 0%, #f0f7ff 100%)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 16,
    }}>
      <VideoCanvas />
    </div>
  );
}
