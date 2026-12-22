import { Suspense } from "react";
import { LiveRun } from "@/components/LiveRun";

export const metadata = { title: "Generating a guide" };

export default function NewPage() {
  return (
    <div className="wrap run narrow">
      <Suspense fallback={<p className="muted">Starting…</p>}>
        <LiveRun />
      </Suspense>
    </div>
  );
}
