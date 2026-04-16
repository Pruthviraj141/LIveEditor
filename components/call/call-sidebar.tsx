"use client";

import { useEffect, useRef } from "react";
import { Loader2, Mic, MicOff, PhoneOff, X } from "lucide-react";

import { CallChat } from "@/components/call/call-chat";
import { CallParticipants } from "@/components/call/call-participants";
import { Button } from "@/components/ui/button";
import { useCallRoom } from "@/hooks/use-call-room";
import { useMediaQuery } from "@/hooks/use-media-query";

interface CallSidebarProps {
  documentId: string;
  isOpen: boolean;
  callActive: boolean;
  onCallActiveChange: (active: boolean) => void;
  onOpen: () => void;
  onClose: () => void;
}

export function CallSidebar({ documentId, isOpen, callActive, onCallActiveChange, onOpen, onClose }: CallSidebarProps) {
  const { isJoined, isConnecting, participants, activeSpeakers, chatMessages, isMuted, join, leave, sendMessage, toggleMute } = useCallRoom(documentId);
  const isMobile = useMediaQuery("(max-width: 768px)");
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (callActive !== isJoined) {
      onCallActiveChange(isJoined);
    }
  }, [callActive, isJoined, onCallActiveChange]);

  const leaveCall = async () => {
    await leave();
  };

  const roomLabel = `call-${documentId.slice(0, 8)}`;

  useEffect(() => {
    if (!isOpen) {
      triggerRef.current?.focus();
      return;
    }

    if (typeof document !== "undefined") {
      const active = document.activeElement;
      if (active instanceof HTMLElement) {
        triggerRef.current = active;
      }
    }

    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen && !isJoined) {
    return null;
  }

  return (
    <>
      {!isOpen && isJoined ? (
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full border border-border/70 bg-background px-3 py-2 shadow-lg">
          <span className="text-xs font-medium">📞 In Call · {participants.length}</span>
          <Button type="button" variant="outline" size="sm" className="h-11 px-3 text-xs sm:h-7" onClick={onOpen}>
            Open
          </Button>
          <Button type="button" variant="destructive" size="sm" className="h-11 px-3 text-xs sm:h-7" onClick={() => void leaveCall()}>
            Leave
          </Button>
        </div>
      ) : null}

      {isMobile && isOpen ? <button type="button" className="fixed inset-0 z-40 bg-black/30" aria-label="Close call panel backdrop" onClick={onClose} /> : null}

      <aside
        id="call-sidebar-panel"
        role="dialog"
        aria-modal={isMobile && isOpen}
        aria-labelledby="call-sidebar-title"
        className={`fixed right-0 top-0 z-50 flex h-screen w-full flex-col border-l border-border/70 bg-background shadow-2xl transition-transform ease-out sm:w-[320px] ${
          isOpen ? "translate-x-0" : "translate-x-full"
        } ${isOpen ? "pointer-events-auto" : "pointer-events-none"}`}
        style={{ transitionDuration: "250ms" }}
      >
        <header className="flex items-center justify-between border-b border-border/70 px-4 py-3">
          <div className="min-w-0">
            <h3 id="call-sidebar-title" className="truncate text-sm font-semibold">Document Call</h3>
            <p className="truncate text-[11px] text-muted-foreground">Room: {roomLabel}</p>
          </div>
          <div className="flex items-center gap-1">
            {isJoined ? (
              <Button type="button" variant="destructive" size="sm" className="h-11 px-3 text-xs sm:h-8" onClick={() => void leaveCall()}>
                <PhoneOff className="h-4 w-4" />
                Leave
              </Button>
            ) : null}
            <Button type="button" variant="ghost" size="icon" className="h-11 w-11 sm:h-9 sm:w-9" onClick={onClose} aria-label="Close call panel" ref={closeButtonRef}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {!isJoined ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
            <p className="text-sm text-muted-foreground">Join the audio room for this document.</p>
            <Button type="button" variant="secondary" className="h-11 px-4" onClick={() => void join()} disabled={isConnecting || !documentId}>
              {isConnecting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isConnecting ? "Starting..." : "Start call"}
            </Button>
            <p className="text-xs text-muted-foreground">Audio + chat with collaborators</p>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col px-4 py-3">
            <div className="rounded-lg border border-border/70 bg-muted/20 p-3">
              <CallParticipants participants={participants} activeSpeakers={activeSpeakers} />
            </div>

            <div className="my-3 h-px bg-border/70" />

            <div className="min-h-0 flex-1 rounded-lg border border-border/70 bg-card/60">
              <CallChat messages={chatMessages} onSend={sendMessage} />
            </div>

            <div className="mt-3 flex items-center gap-2 pb-2">
              <Button type="button" variant="outline" size="sm" className="h-11 px-3 text-xs sm:h-8" onClick={() => void toggleMute()}>
                {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {isMuted ? "Unmute" : "Mute"}
              </Button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
