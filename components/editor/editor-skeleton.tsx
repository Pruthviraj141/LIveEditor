"use client";

export function EditorSkeleton() {
  const widths = ["w-4/5", "w-[95%]", "w-[70%]", "w-[88%]", "w-[60%]"];

  return (
    <section className="space-y-4" role="status" aria-busy="true" aria-label="Loading document...">
      <style>{`
        @keyframes wfEditorSkeletonPulse {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
        .wf-editor-skeleton-pulse {
          animation: wfEditorSkeletonPulse 1.4s ease-in-out infinite;
        }
      `}</style>

      <div className="h-12 rounded-xl border border-border/70 bg-muted/50 wf-editor-skeleton-pulse" aria-hidden="true" />

      <div className="rounded-xl border border-border/70 bg-card p-6 md:p-10">
        <div className="space-y-3">
          {widths.map((width, index) => (
            <div
              key={`${width}-${index}`}
              className={`h-[14px] rounded ${width} bg-secondary wf-editor-skeleton-pulse`}
              aria-hidden="true"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
