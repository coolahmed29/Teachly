/** Load and refresh the signed-in teacher's desk. */
"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/features/teacher/ui/api";
import type { TeacherDesk } from "@/features/teacher/types";

export function useDesk() {
  const [desk, setDesk] = useState<TeacherDesk | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const next = await api<TeacherDesk>("/api/teacher/dashboard");
      setDesk(next);
      setError("");
      return next;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Try again.");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { desk, error, loading, reload };
}
