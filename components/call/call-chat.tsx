"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import type { ChatMessage } from "@/hooks/use-call-room";

interface CallChatProps {
  messages: ChatMessage[];
  onSend: (text: string) => void | Promise<void>;
}

export function CallChat({ messages, onSend }: CallChatProps) {
  const [value, setValue] = useState("");
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) {
      return;
    }

    list.scrollTop = list.scrollHeight;
  }, [messages]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const text = value.trim();
    if (!text) {
      return;
    }

    await onSend(text);
    setValue("");
  };

  const onComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();

      const text = value.trim();
      if (!text) {
        return;
      }

      void onSend(text);
      setValue("");
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div ref={listRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {messages.length === 0 ? (
          <p className="text-xs text-muted-foreground">No messages yet. Say hi!</p>
        ) : (
          messages.map((message) => (
            <div key={message.id} className="rounded-md border border-border/70 bg-background p-2 text-xs">
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="font-semibold">{message.senderName}</span>
                <time dateTime={message.timestamp} className="text-[11px] text-muted-foreground">
                  {new Date(message.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </time>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm text-foreground">{message.text}</p>
            </div>
          ))
        )}
      </div>

      <div className="border-t border-border/70 bg-background/95 p-3">
        <form onSubmit={(event) => void submit(event)} className="flex items-end gap-2">
          <textarea
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={onComposerKeyDown}
            placeholder="Type a message"
            rows={2}
            className="min-h-[40px] w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          />
          <Button type="submit" size="sm" disabled={!value.trim()}>
            Send
          </Button>
        </form>
      </div>
    </div>
  );
}
