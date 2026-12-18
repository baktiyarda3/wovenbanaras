import { useState } from "react";

export function useAutoSave<T>(
  data: T,
  saveFn: (data: T) => Promise<void>,
  delayMs: number = 10000
) {
  // Disabled auto-save for optimization. One Save = One Firestore Write.
  const [status] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [error] = useState<string | null>(null);

  return { autoSaveStatus: status, autoSaveError: error };
}
