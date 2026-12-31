"use client";

import {
  Compass,
  Eye,
  EyeOff,
  MapPin,
  Moon,
  Orbit,
  RotateCcw,
  Sun,
  Sunrise,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import {
  DIORAMA_SPOTS,
  type DioramaSpot,
  type LightingMode,
} from "@/data/dioramaSpots";

const NamdinhDioramaCanvas = dynamic(() => import("./NamdinhDioramaCanvas"), {
  ssr: false,
  loading: () => (
    <div
      className="flex h-full w-full items-center justify-center text-slate-900"
      style={{
        background:
          "radial-gradient(circle at 50% 44%, #fae0c8 0%, #f3c4a2 56%, #e7ae88 100%)",
      }}
    >
      <div className="rounded-2xl bg-white/80 px-5 py-3 text-sm font-semibold shadow-lg backdrop-blur">
        Đang khởi tạo phối cảnh 3D Nam Định...
      </div>
    </div>
  ),
});

const LIGHTING_BUTTONS: {
  mode: LightingMode;
  label: string;
  Icon: typeof Sunrise;
}[] = [
  { mode: "sunset", label: "Hoàng hôn", Icon: Sunrise },
  { mode: "day", label: "Ban ngày", Icon: Sun },
  { mode: "night", label: "Ban đêm", Icon: Moon },
];

export function DioramaViewer() {
  const [activeSpot, setActiveSpot] = useState<DioramaSpot>(DIORAMA_SPOTS[0]);
  const [lightingMode, setLightingMode] = useState<LightingMode>("sunset");
  const [flyNonce, setFlyNonce] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showHud, setShowHud] = useState(true);

  const selectSpot = (spot: DioramaSpot) => {
    setActiveSpot(spot);
    setFlyNonce((n) => n + 1);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none">
      <NamdinhDioramaCanvas
        activeSpot={activeSpot}
        lightingMode={lightingMode}
        flyNonce={flyNonce}
        autoRotate={autoRotate}
      />

      {/* Minimal Floating Toggle when HUD is hidden */}
      {!showHud && (
        <button
          type="button"
          onClick={() => setShowHud(true)}
          className="fixed top-4 right-4 z-30 flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-slate-950/75 px-3 py-2 text-xs font-medium text-white shadow-xl backdrop-blur-md transition hover:bg-slate-900"
          title="Hiện giao diện điều khiển"
        >
          <Eye size={14} />
          <span>Hiện HUD</span>
        </button>
      )}

      {/* HUD Overlay */}
      {showHud && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
          {/* Top Bar */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/15 bg-slate-950/80 px-4 py-3 text-white shadow-xl backdrop-blur-md">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
                <Compass size={19} />
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight">
                  NamdinhCity3D
                </h1>
                <p className="text-xs text-slate-300">
                  Phối cảnh Isometric Sa bàn Thành phố Nam Định
                </p>
              </div>
            </div>

            {/* Lighting Switcher & Controls */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-950/80 p-1.5 shadow-xl backdrop-blur-md">
              {LIGHTING_BUTTONS.map(({ mode, label, Icon }) => {
                const active = lightingMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setLightingMode(mode)}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                      active
                        ? "bg-amber-500 font-semibold text-slate-950"
                        : "text-slate-200 hover:bg-white/10"
                    }`}
                  >
                    <Icon size={14} />
                    <span>{label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                  autoRotate
                    ? "bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50"
                    : "bg-white/10 text-white hover:bg-white/20"
                }`}
                title="Bật/tắt tự động xoay nhẹ"
              >
                <Orbit size={14} />
                <span>Tự xoay</span>
              </button>

              <button
                type="button"
                onClick={() => selectSpot(DIORAMA_SPOTS[0])}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/20"
                title="Về góc nhìn toàn cảnh"
              >
                <RotateCcw size={14} />
                <span>Toàn cảnh</span>
              </button>

              <button
                type="button"
                onClick={() => setShowHud(false)}
                className="flex cursor-pointer items-center gap-1 rounded-xl bg-white/10 px-2.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/20"
                title="Ẩn giao diện để ngắm toàn màn hình"
              >
                <EyeOff size={14} />
              </button>
            </div>
          </div>

          {/* Bottom Area: Detail Card + Spot Selector */}
          <div className="flex flex-col gap-3">
            <div className="pointer-events-auto max-w-md rounded-2xl border border-white/15 bg-slate-950/82 p-4 text-white shadow-2xl backdrop-blur-md">
              <div className="flex items-center gap-2">
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  style={{
                    backgroundColor: `${activeSpot.color}28`,
                    color: activeSpot.color,
                  }}
                >
                  {activeSpot.tag}
                </span>
                <span className="flex items-center gap-1 text-[11px] text-slate-400">
                  <MapPin size={11} /> TP. Nam Định
                </span>
              </div>

              <h2 className="mt-1.5 text-base font-bold">{activeSpot.name}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {activeSpot.description}
              </p>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {activeSpot.details.map((item) => (
                  <span
                    key={item}
                    className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-300"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-2 overflow-x-auto rounded-2xl border border-white/15 bg-slate-950/80 p-2 shadow-xl backdrop-blur-md">
              {DIORAMA_SPOTS.map((spot) => {
                const selected = activeSpot.id === spot.id;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => selectSpot(spot)}
                    className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                      selected
                        ? "border-amber-400 bg-amber-500/20 text-white"
                        : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:bg-white/10"
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: spot.color }}
                    />
                    <span>{spot.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
