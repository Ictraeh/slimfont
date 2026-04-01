"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  CHARACTER_SETS,
  type CharacterSetId,
  collectSelectedChars,
} from "@/lib/character-sets";
import { subsetFontToArrayBuffer, ttfToWoff2 } from "@/lib/subset-font";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

type Phase = "idle" | "processing" | "done";

type ToastTone = "neutral" | "error" | "warning";

export default function FontFileCompressor() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [originalBuffer, setOriginalBuffer] = useState<ArrayBuffer | null>(
    null
  );
  const [selectedSets, setSelectedSets] = useState<Set<CharacterSetId>>(
    () => new Set()
  );
  const [customChars, setCustomChars] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [woff2Buffer, setWoff2Buffer] = useState<ArrayBuffer | null>(null);
  const [savedBytes, setSavedBytes] = useState(0);
  const [reductionPct, setReductionPct] = useState(0);
  const [toast, setToast] = useState<{
    message: string;
    tone: ToastTone;
  } | null>(null);
  const [shake, setShake] = useState(false);
  const [showTrimTooltip, setShowTrimTooltip] = useState(false);
  const dismissToast = useCallback(() => setToast(null), []);

  const showCorruptedToast = useCallback(() => {
    setToast({
      message: "This font file seems corrupted. Try another one!",
      tone: "error",
    });
    window.setTimeout(dismissToast, 5000);
  }, [dismissToast]);

  const onPickFile = useCallback(
    async (file: File | null) => {
      if (!file) return;
      const lower = file.name.toLowerCase();
      if (!lower.endsWith(".ttf") && !lower.endsWith(".otf")) {
        setToast({
          message: "Please upload a .ttf or .otf file.",
          tone: "warning",
        });
        window.setTimeout(dismissToast, 4000);
        return;
      }
      try {
        const buf = await file.arrayBuffer();
        const opentype = await import("opentype.js");
        try {
          opentype.parse(buf);
        } catch {
          showCorruptedToast();
          return;
        }
        setOriginalBuffer(buf);
        setFileName(file.name.replace(/\.(ttf|otf)$/i, ""));
        setPhase("idle");
        setWoff2Buffer(null);
        setProgress(0);
      } catch {
        showCorruptedToast();
      }
    },
    [dismissToast, showCorruptedToast]
  );

  const charsToKeep = useMemo(
    () => collectSelectedChars(selectedSets, customChars),
    [selectedSets, customChars]
  );

  const invalidateResultIfDone = useCallback(() => {
    setPhase((p) => {
      if (p === "done") {
        setWoff2Buffer(null);
        setProgress(0);
        return "idle";
      }
      return p;
    });
  }, []);

  const toggleSet = useCallback(
    (id: CharacterSetId) => {
      invalidateResultIfDone();
      setSelectedSets((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [invalidateResultIfDone]
  );

  const triggerShake = useCallback(() => {
    setShake(true);
    setShowTrimTooltip(true);
    window.setTimeout(() => setShake(false), 500);
    window.setTimeout(() => setShowTrimTooltip(false), 3500);
  }, []);

  const onCompress = useCallback(async () => {
    if (!originalBuffer) return;
    if (charsToKeep.length === 0) {
      triggerShake();
      return;
    }

    setPhase("processing");
    setProgress(10);
    setWoff2Buffer(null);

    try {
      await new Promise((r) => requestAnimationFrame(r));
      setProgress(35);
      const ttfSubset = await subsetFontToArrayBuffer(
        originalBuffer,
        charsToKeep
      );
      setProgress(65);
      await new Promise((r) => setTimeout(r, 50));
      const woff2 = await ttfToWoff2(ttfSubset);
      setProgress(100);

      const before = originalBuffer.byteLength;
      const after = woff2.byteLength;
      const saved = Math.max(0, before - after);
      const pct = before > 0 ? Math.round((saved / before) * 100) : 0;

      setSavedBytes(saved);
      setReductionPct(pct);
      setWoff2Buffer(woff2);
      setPhase("done");
    } catch {
      setToast({
        message: "This font file seems corrupted. Try another one!",
        tone: "error",
      });
      window.setTimeout(dismissToast, 5000);
      setPhase("idle");
      setProgress(0);
    }
  }, [originalBuffer, charsToKeep, dismissToast, triggerShake]);

  const downloadWoff2 = useCallback(() => {
    if (!woff2Buffer || !fileName) return;
    const blob = new Blob([new Uint8Array(woff2Buffer)], {
      type: "font/woff2",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName}-compressed.woff2`;
    a.click();
    URL.revokeObjectURL(url);
  }, [woff2Buffer, fileName]);

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f]">
      {toast && (
        <div
          role="alert"
          className={`fixed bottom-6 left-1/2 z-50 max-w-md -translate-x-1/2 rounded-xl px-5 py-3 text-sm font-medium shadow-lg ${
            toast.tone === "error"
              ? "border-2 border-[var(--color-error)] bg-white text-[#1d1d1f]"
              : toast.tone === "warning"
                ? "border-2 border-[var(--color-warning)] bg-white text-[#1d1d1f]"
                : "border border-[#e8e8ed] bg-[#1d1d1f] text-white"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="text-[#1d1d1f]">{toast.message}</span>
            <button
              type="button"
              onClick={dismissToast}
              className={
                toast.tone === "neutral"
                  ? "rounded-md px-2 py-0.5 text-[#e8e8ed] hover:bg-white/10"
                  : "rounded-md px-2 py-0.5 text-[var(--color-link)] hover:bg-[var(--color-link)]/10"
              }
            >
              OK
            </button>
          </div>
        </div>
      )}

      <header className="border-b border-[#e8e8ed] bg-white">
        <div className="mx-auto max-w-3xl px-6 py-5">
          <h1 className="font-display text-2xl tracking-tight text-[#000000]">
            Font File Compressor
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#424245]">
            Reduce the size of TrueType (.ttf) and OpenType (.otf) fonts by
            keeping only the characters you need, then export a compressed
            WOFF2 file for faster web pages and smaller downloads.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-12">
        <div className="rounded-2xl border border-[#e8e8ed] bg-white p-8 shadow-sm">
          {!originalBuffer ? (
            <div className="text-center">
              <h2 className="font-display mb-3 text-xl text-[#1d1d1f] md:text-2xl">
                Upload a font to compress
              </h2>
              <p className="mx-auto mb-6 max-w-lg text-sm leading-relaxed text-[#86868b]">
                Step 1: Choose a TTF or OTF file. Step 2: Pick character sets
                and optional custom glyphs. Step 3: Generate a smaller WOFF2 you
                can use on the web.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".ttf,.otf,font/ttf,font/otf,application/x-font-ttf,application/x-font-opentype"
                className="hidden"
                onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl border-2 border-dashed border-[#e8e8ed] bg-[#fafafa] px-10 py-14 text-base font-medium text-[#424245] transition hover:border-[var(--color-link)] hover:bg-[#f5f3ff] hover:text-[#1d1d1f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-brand)]"
              >
                Select .ttf or .otf file
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8e8ed] pb-6">
                <div>
                  <p className="text-sm font-medium text-[#424245]">
                    Source font
                  </p>
                  <p className="font-mono text-sm text-[#86868b]">
                    {fileName}
                    .ttf/.otf · {formatBytes(originalBuffer.byteLength)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOriginalBuffer(null);
                    setFileName(null);
                    setPhase("idle");
                    setWoff2Buffer(null);
                    setProgress(0);
                  }}
                  className="text-sm font-medium text-[var(--color-link)] hover:text-[var(--color-link-hover)]"
                >
                  Choose another file
                </button>
              </div>

              <div>
                <h2 className="font-display mb-1 text-lg text-[#1d1d1f]">
                  Characters to include in the output
                </h2>
                <p className="mb-4 text-sm text-[#86868b]">
                  Unused glyphs are removed to shrink the file. Select sets below
                  and add any extra characters in the box.
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {CHARACTER_SETS.map((set) => {
                    const on = selectedSets.has(set.id as CharacterSetId);
                    return (
                      <button
                        key={set.id}
                        type="button"
                        onClick={() => toggleSet(set.id as CharacterSetId)}
                        className={`rounded-xl border px-4 py-4 text-left transition ${
                          on
                            ? "border-[var(--color-link)] bg-[#f5f3ff] shadow-[0_0_0_2px_rgba(104,89,232,0.2)]"
                            : "border-[#e8e8ed] bg-[#fafafa] hover:border-[#d1d1d6]"
                        }`}
                      >
                        <span className="block font-medium text-[#1d1d1f]">
                          {set.label}
                        </span>
                        <span className="mt-1 block text-xs text-[#86868b]">
                          {set.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="custom-chars"
                  className="mb-2 block text-sm font-medium text-[#424245]"
                >
                  Additional characters (optional)
                </label>
                <textarea
                  id="custom-chars"
                  rows={3}
                  value={customChars}
                  onChange={(e) => {
                    invalidateResultIfDone();
                    setCustomChars(e.target.value);
                  }}
                  placeholder="Add symbols or letters not covered by the sets above, e.g. © € ™"
                  className="w-full resize-y rounded-xl border border-[#e8e8ed] bg-white px-4 py-3 text-sm text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[var(--color-link)] focus:outline-none focus:ring-2 focus:ring-[var(--ring-brand)]"
                />
              </div>

              <div className="relative flex flex-col items-center gap-4 pt-2">
                {showTrimTooltip && (
                  <p
                    role="tooltip"
                    className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-[var(--color-warning)] bg-[var(--color-warning-muted)] px-3 py-2 text-xs font-medium text-[#424245] shadow-md"
                  >
                    You need to select at least one character to keep!
                  </p>
                )}
                <button
                  type="button"
                  onClick={onCompress}
                  disabled={phase === "processing"}
                  className={`relative rounded-xl bg-[var(--color-cta)] px-8 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-[var(--color-cta-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-brand)] disabled:cursor-not-allowed disabled:opacity-70 ${
                    shake ? "animate-shake" : ""
                  }`}
                >
                  Compress &amp; export WOFF2
                </button>
              </div>

              {phase === "processing" && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-[#86868b]">
                    <span>Removing unused glyphs and encoding WOFF2…</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#e8e8ed]">
                    <div
                      className="h-full rounded-full bg-[var(--color-link)] transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              {phase === "done" && woff2Buffer && (
                <div className="space-y-6 rounded-xl border border-[#e8e8ed] border-l-4 border-l-[var(--color-success)] bg-[var(--color-success-muted)] p-6 shadow-sm">
                  <p className="font-display text-center text-2xl text-[var(--color-success)] md:text-3xl">
                    Saved {formatBytes(savedBytes)} ({reductionPct}% smaller)
                  </p>
                  <p className="text-center text-sm text-[#86868b]">
                    Compressed file: {formatBytes(woff2Buffer.byteLength)} · WOFF2
                    format
                  </p>
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={downloadWoff2}
                      className="rounded-xl bg-[#000000] px-8 py-3.5 text-base font-semibold text-white transition hover:bg-[#424245]"
                    >
                      Download .woff2
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <p className="mt-8 text-center text-xs leading-relaxed text-[#86868b]">
          Processing runs entirely in your browser. Font files are not sent to a
          server.
        </p>
      </main>
    </div>
  );
}
