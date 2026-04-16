"use client";

import { useEffect, useState } from "react";

import { EditorShell } from "@/components/editor/editor-shell";
import { useMediaQuery } from "@/hooks/use-media-query";

interface EditorPageClientProps {
  documentId?: string;
}

export function EditorPageClient({ documentId }: EditorPageClientProps) {
  const [mounted, setMounted] = useState(false);
  const prefersReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className={`${prefersReducedMotion ? "" : "transition-opacity duration-200"} ${mounted ? "opacity-100" : "opacity-0"}`}>
      <EditorShell documentId={documentId} canWrite={true} canSaveMetadata={true} />
    </div>
  );
}
