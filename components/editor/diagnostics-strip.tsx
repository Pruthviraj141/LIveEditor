"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import { Button } from "@/components/ui/button";

interface DiagnosticsStripProps {
  collaboratorsOnline: number;
  collaborationStatus: "connected" | "reconnecting" | "offline" | "syncing" | "error";
  lastSyncedAt: number | null;
  callConnected: boolean;
}

function toWebSocketLabel(status: DiagnosticsStripProps["collaborationStatus"]) {
  if (status === "connected" || status === "syncing") {
    return "Connected";
  }

  if (status === "reconnecting") {
    return "Reconnecting";
  }

  return "Disconnected";
}

function formatRelativeTime(timestamp: number | null, nowTick: number) {
  if (!timestamp) {
    return { label: "Never", iso: null as string | null };
  }

  const elapsedMs = Math.max(0, nowTick - timestamp);
  const elapsedSeconds = Math.floor(elapsedMs / 1000);

  if (elapsedSeconds < 5) {
    return { label: "just now", iso: new Date(timestamp).toISOString() };
  }

  if (elapsedSeconds < 60) {
    return { label: `${elapsedSeconds} sec ago`, iso: new Date(timestamp).toISOString() };
  }

  const minutes = Math.floor(elapsedSeconds / 60);
  if (minutes < 60) {
    return { label: `${minutes} min ago`, iso: new Date(timestamp).toISOString() };
  }

  const hours = Math.floor(minutes / 60);
  return { label: `${hours}h ago`, iso: new Date(timestamp).toISOString() };
}

export function DiagnosticsStrip({ collaboratorsOnline, collaborationStatus, lastSyncedAt, callConnected }: DiagnosticsStripProps) {
  const [expanded, setExpanded] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    if (!expanded) {
      return;
    }

    const interval = setInterval(() => {
      setNowTick(Date.now());
    }, 5000);

    return () => {
      clearInterval(interval);
    };
  }, [expanded]);

  const wsLabel = useMemo(() => toWebSocketLabel(collaborationStatus), [collaborationStatus]);
  const lastSyncedLabel = useMemo(() => formatRelativeTime(lastSyncedAt, nowTick), [lastSyncedAt, nowTick]);

  return (
    <section className="rounded-lg border border-border/70 bg-background/80" role="status" aria-live="polite">
      <div className="flex h-8 items-center justify-between px-2">
        <div className="text-[11px] font-medium text-muted-foreground">Diagnostics</div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-6 w-6"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
          aria-label={expanded ? "Collapse diagnostics" : "Expand diagnostics"}
        >
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </Button>
      </div>

      {expanded ? (
        <div className="grid grid-cols-1 gap-2 border-t border-border/60 px-3 py-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-muted-foreground">Collaborators online</p>
            <p className="font-medium text-foreground">{collaboratorsOnline}</p>
          </div>
          <div>
            <p className="text-muted-foreground">WebSocket</p>
            <p className="font-medium text-foreground">{wsLabel}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Last synced</p>
            <p className="font-medium text-foreground">
              {lastSyncedLabel.iso ? <time dateTime={lastSyncedLabel.iso}>{lastSyncedLabel.label}</time> : lastSyncedLabel.label}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Call</p>
            <p className="font-medium text-foreground">{callConnected ? "Connected" : "Not joined"}</p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
