"use client";

import { Mic, MicOff, Volume2 } from "lucide-react";
import type { Participant } from "livekit-client";

interface CallParticipantsProps {
  participants: Participant[];
  activeSpeakers: string[];
}

function initials(name: string) {
  const trimmed = name.trim();
  if (!trimmed) {
    return "U";
  }

  return trimmed
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function CallParticipants({ participants, activeSpeakers }: CallParticipantsProps) {
  const remoteParticipants = participants.filter((participant) => {
    const maybeLocal = participant as Participant & { isLocal?: boolean };
    return !maybeLocal.isLocal;
  });

  const isMuted = (participant: Participant) => {
    const audioPublications = Array.from(participant.audioTrackPublications.values());

    if (audioPublications.length === 0) {
      return true;
    }

    return audioPublications.every((publication) => publication.isMuted);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">Participants</h4>
        <span className="text-xs text-muted-foreground">{participants.length}</span>
      </div>

      {remoteParticipants.length === 0 ? (
        <p className="rounded-md border border-dashed border-border/70 bg-background/70 px-3 py-2 text-xs text-muted-foreground">
          No one else is here yet
        </p>
      ) : null}

      <div className="space-y-2">
        {participants.map((participant) => {
          const displayName = participant.name || participant.identity || "Guest";
          const isSpeaking = activeSpeakers.includes(participant.identity);
          const muted = isMuted(participant);
          const maybeLocal = participant as Participant & { isLocal?: boolean };
          const isLocal = Boolean(maybeLocal.isLocal);

          return (
            <div key={participant.identity} className="flex items-center justify-between rounded-md border border-border/70 bg-background px-2.5 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <div className="relative">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full bg-muted text-[11px] font-semibold ${
                      isSpeaking ? "ring-2 ring-emerald-500 ring-offset-1" : ""
                    }`}
                  >
                    {initials(displayName)}
                  </span>
                  {isSpeaking ? <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 animate-pulse" /> : null}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-medium">{displayName}</span>
                    {isLocal ? <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">You</span> : null}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    {muted ? <MicOff className="h-3 w-3" /> : <Mic className="h-3 w-3" />}
                    <span>{muted ? "Muted" : "Unmuted"}</span>
                    {isSpeaking && !muted ? (
                      <>
                        <span>·</span>
                        <Volume2 className="h-3 w-3" />
                        <span>Speaking</span>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled
                aria-label={muted ? "Muted" : "Unmuted"}
                className={`inline-flex h-7 min-w-20 items-center justify-center rounded-md border px-2 text-[11px] font-medium ${
                  muted ? "border-border/80 text-muted-foreground" : "border-emerald-300/70 text-emerald-700"
                }`}
              >
                {muted ? "Muted" : "Live"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
