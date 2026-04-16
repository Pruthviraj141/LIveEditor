"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  type LocalAudioTrack,
  type Participant,
  type RemoteTrack,
  type RemoteParticipant,
  Room,
  RoomEvent,
  Track
} from "livekit-client";

import { safeUuid } from "@/lib/utils";

export interface ChatMessage {
  id: string;
  senderName: string;
  text: string;
  timestamp: string;
}

interface CallTokenResponse {
  token: string;
  url: string;
}

interface ChatPayload {
  type: "chat";
  text: string;
  senderName: string;
  timestamp: string;
}

interface UseCallRoomResult {
  isJoined: boolean;
  isConnecting: boolean;
  participants: Participant[];
  activeSpeakers: string[];
  chatMessages: ChatMessage[];
  isMuted: boolean;
  join: () => Promise<void>;
  leave: () => Promise<void>;
  sendMessage: (text: string) => Promise<void>;
  toggleMute: () => Promise<void>;
}

function stopParticipantAudioTracks(participant: Participant) {
  for (const publication of participant.audioTrackPublications.values()) {
    const track = publication.track as LocalAudioTrack | undefined;
    if (track && typeof track.stop === "function") {
      track.stop();
    }
  }
}

export function useCallRoom(documentId: string): UseCallRoomResult {
  const [isJoined, setIsJoined] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [activeSpeakers, setActiveSpeakers] = useState<string[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isMuted, setIsMuted] = useState(false);

  const roomRef = useRef<Room | null>(null);
  const audioElementsRef = useRef<HTMLAudioElement[]>([]);
  const audioTracksRef = useRef<Map<string, RemoteTrack>>(new Map());
  const listenersRef = useRef<{
    participantChange: () => void;
    dataReceived: (payload: Uint8Array, participant?: RemoteParticipant) => void;
    trackSubscribed: (track: RemoteTrack) => void;
    trackUnsubscribed: (track: RemoteTrack) => void;
    activeSpeakersChanged: (speakers: Participant[]) => void;
  } | null>(null);

  const removeAudioElement = useCallback((element: HTMLAudioElement) => {
    element.pause();
    element.srcObject = null;
    element.remove();
  }, []);

  const cleanupAudio = useCallback(() => {
    for (const track of audioTracksRef.current.values()) {
      const detached = track.detach();
      for (const element of detached) {
        removeAudioElement(element as HTMLAudioElement);
      }
    }

    for (const element of audioElementsRef.current) {
      if (element.isConnected) {
        removeAudioElement(element);
      }
    }

    audioTracksRef.current.clear();
    audioElementsRef.current = [];
  }, [removeAudioElement]);

  const resetState = useCallback(() => {
    setIsJoined(false);
    setIsConnecting(false);
    setParticipants([]);
    setActiveSpeakers([]);
    setChatMessages([]);
    setIsMuted(false);
  }, []);

  const syncParticipants = useCallback(() => {
    const room = roomRef.current;
    if (!room) {
      setParticipants([]);
      return;
    }

    setParticipants([room.localParticipant, ...Array.from(room.remoteParticipants.values())]);
  }, []);

  const removeListeners = useCallback(() => {
    const room = roomRef.current;
    const listeners = listenersRef.current;

    if (!room || !listeners) {
      return;
    }

    room.off(RoomEvent.ParticipantConnected, listeners.participantChange);
    room.off(RoomEvent.ParticipantDisconnected, listeners.participantChange);
    room.off(RoomEvent.TrackMuted, listeners.participantChange);
    room.off(RoomEvent.TrackUnmuted, listeners.participantChange);
    room.off(RoomEvent.LocalTrackPublished, listeners.participantChange);
    room.off(RoomEvent.LocalTrackUnpublished, listeners.participantChange);
    room.off(RoomEvent.DataReceived, listeners.dataReceived);
    room.off(RoomEvent.TrackSubscribed, listeners.trackSubscribed);
    room.off(RoomEvent.TrackUnsubscribed, listeners.trackUnsubscribed);
    room.off(RoomEvent.ActiveSpeakersChanged, listeners.activeSpeakersChanged);

    listenersRef.current = null;
  }, []);

  const cleanup = useCallback(async () => {
    const room = roomRef.current;

    removeListeners();
    cleanupAudio();

    if (room) {
      for (const participant of room.remoteParticipants.values()) {
        stopParticipantAudioTracks(participant);
      }

      stopParticipantAudioTracks(room.localParticipant);
      room.disconnect();
    }

    roomRef.current = null;
    resetState();
  }, [cleanupAudio, removeListeners, resetState]);

  const join = useCallback(async () => {
    if (!documentId || isJoined || isConnecting) {
      return;
    }

    setIsConnecting(true);

    try {
      const tokenResponse = await fetch("/api/call/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ documentId })
      });

      const payload = (await tokenResponse.json().catch(() => ({}))) as Partial<CallTokenResponse> & { error?: string };

      if (!tokenResponse.ok || !payload.token || !payload.url) {
        throw new Error(payload.error ?? "Unable to join call");
      }

      const room = new Room();
      roomRef.current = room;

      const participantChange = () => {
        syncParticipants();
      };

      const trackSubscribed = (track: RemoteTrack) => {
        if (track.kind !== Track.Kind.Audio) {
          return;
        }

        const audioEl = track.attach() as HTMLAudioElement;
        audioEl.style.display = "none";
        document.body.appendChild(audioEl);
        audioElementsRef.current.push(audioEl);
        if (track.sid) {
          audioTracksRef.current.set(track.sid, track);
        }
      };

      const trackUnsubscribed = (track: RemoteTrack) => {
        if (track.kind !== Track.Kind.Audio) {
          return;
        }

        const detached = track.detach();
        for (const element of detached) {
          removeAudioElement(element as HTMLAudioElement);
          audioElementsRef.current = audioElementsRef.current.filter((item) => item !== element);
        }

        if (track.sid) {
          audioTracksRef.current.delete(track.sid);
        }
      };

      const dataReceived = (rawPayload: Uint8Array, participant?: RemoteParticipant) => {
        try {
          const decoded = new TextDecoder().decode(rawPayload);
          const parsed = JSON.parse(decoded) as Partial<ChatPayload>;

          if (parsed.type !== "chat" || typeof parsed.text !== "string" || typeof parsed.timestamp !== "string") {
            return;
          }

          const text = parsed.text;
          const timestamp = parsed.timestamp;

          const senderName = typeof parsed.senderName === "string"
            ? parsed.senderName
            : (participant?.name || participant?.identity || "Guest");

          setChatMessages((current) => [
            ...current,
            {
              id: safeUuid(),
              senderName,
              text,
              timestamp
            }
          ]);
        } catch {
          // Ignore malformed data packet
        }
      };

      const activeSpeakersChanged = (speakers: Participant[]) => {
        setActiveSpeakers(speakers.map((speaker) => speaker.identity));
      };

      room.on(RoomEvent.ParticipantConnected, participantChange);
      room.on(RoomEvent.ParticipantDisconnected, participantChange);
      room.on(RoomEvent.TrackMuted, participantChange);
      room.on(RoomEvent.TrackUnmuted, participantChange);
      room.on(RoomEvent.LocalTrackPublished, participantChange);
      room.on(RoomEvent.LocalTrackUnpublished, participantChange);
      room.on(RoomEvent.DataReceived, dataReceived);
      room.on(RoomEvent.TrackSubscribed, trackSubscribed);
      room.on(RoomEvent.TrackUnsubscribed, trackUnsubscribed);
      room.on(RoomEvent.ActiveSpeakersChanged, activeSpeakersChanged);

      listenersRef.current = {
        participantChange,
        dataReceived,
        trackSubscribed,
        trackUnsubscribed,
        activeSpeakersChanged
      };

      await room.connect(payload.url, payload.token, { autoSubscribe: true });

      if (room.state !== "connected") {
        throw new Error("Unable to establish call connection");
      }

      await room.localParticipant.setMicrophoneEnabled(true);

      setIsMuted(false);
      setIsJoined(true);
      syncParticipants();
    } catch {
      await cleanup();
    } finally {
      setIsConnecting(false);
    }
  }, [cleanup, documentId, isConnecting, isJoined, syncParticipants]);

  const leave = useCallback(async () => {
    await cleanup();
  }, [cleanup]);

  const sendMessage = useCallback(async (text: string) => {
    const room = roomRef.current;
    const normalized = text.trim();

    if (!room || !isJoined || !normalized) {
      return;
    }

    const senderName = room.localParticipant.name || room.localParticipant.identity || "You";
    const timestamp = new Date().toISOString();

    const payload: ChatPayload = {
      type: "chat",
      text: normalized,
      senderName,
      timestamp
    };

    await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(payload)), {
      reliable: true,
      topic: "chat"
    });

    setChatMessages((current) => [
      ...current,
      {
        id: safeUuid(),
        senderName,
        text: normalized,
        timestamp
      }
    ]);
  }, [isJoined]);

  const toggleMute = useCallback(async () => {
    const room = roomRef.current;

    if (!room || !isJoined) {
      return;
    }

    const nextEnabled = isMuted;
    await room.localParticipant.setMicrophoneEnabled(nextEnabled);
    setIsMuted(!nextEnabled);
    syncParticipants();
  }, [isJoined, isMuted, syncParticipants]);

  useEffect(() => {
    return () => {
      if (roomRef.current?.state !== "connected") {
        void cleanup();
      }
    };
  }, [cleanup]);

  return {
    isJoined,
    isConnecting,
    participants,
    activeSpeakers,
    chatMessages,
    isMuted,
    join,
    leave,
    sendMessage,
    toggleMute
  };
}
