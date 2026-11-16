import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";

export interface Message {
  id: string;
  session_id: string;
  sender_id: string;
  content: string;
  sent_at: string;
  flagged: boolean;
}

export function mergeMessages(current: Message[], incoming: Message[]) {
  const byId = new Map<string, Message>();
  current.forEach((message) => byId.set(message.id, message));
  incoming.forEach((message) => byId.set(message.id, message));

  return Array.from(byId.values()).sort(
    (a, b) => new Date(a.sent_at).getTime() - new Date(b.sent_at).getTime()
  );
}

export function useRealtimeMessages(sessionId: string | undefined) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const sessionIdRef = useRef(sessionId);

  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  const appendMessage = useCallback((message: Message) => {
    setMessages((prev) => mergeMessages(prev, [message]));
  }, []);

  const reloadMessages = useCallback(async () => {
    const activeSessionId = sessionIdRef.current;
    if (!activeSessionId) return;

    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("session_id", activeSessionId)
      .order("sent_at", { ascending: true });

    if (error) throw error;
    setMessages((prev) => mergeMessages(prev, (data ?? []) as Message[]));
  }, []);

  useEffect(() => {
    if (!sessionId) {
      setMessages([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setMessages([]);

    const safeReload = async () => {
      try {
        await reloadMessages();
      } catch (err) {
        console.error("Failed to load messages:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const channel = supabase
      .channel(`messages:${sessionId}`, { config: { private: true } })
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `session_id=eq.${sessionId}`,
        },
        (payload: RealtimePostgresChangesPayload<Message>) => {
          appendMessage(payload.new as Message);
        }
      )
      .subscribe((status, err) => {
        if (err) console.error("Message subscription error:", err);
        if (status === "SUBSCRIBED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          void safeReload();
        }
      });

    const handleVisibility = () => {
      if (document.visibilityState === "visible") void safeReload();
    };
    window.addEventListener("online", safeReload);
    document.addEventListener("visibilitychange", handleVisibility);

    void safeReload();

    return () => {
      cancelled = true;
      window.removeEventListener("online", safeReload);
      document.removeEventListener("visibilitychange", handleVisibility);
      supabase.removeChannel(channel);
    };
  }, [appendMessage, reloadMessages, sessionId]);

  return { messages, loading, appendMessage, reloadMessages };
}

interface Session {
  id: string;
  seeker_id: string;
  listener_id: string | null;
  status: string;
  topic_snippet: string | null;
  created_at: string;
  timer_end_at: string | null;
  extensions_used: number;
  extend_votes: string[];
  flagged?: boolean | null;
}

export function useRealtimeSession(sessionId: string | undefined) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const sessionIdRef = useRef(sessionId);

  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  const reloadSession = useCallback(async () => {
    const activeSessionId = sessionIdRef.current;
    if (!activeSessionId) return;

    const { data, error } = await supabase
      .from("sessions")
      .select("*")
      .eq("id", activeSessionId)
      .maybeSingle();

    if (error) throw error;
    if (data) setSession(data as unknown as Session);
  }, []);

  useEffect(() => {
    if (!sessionId) {
      setSession(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const safeReload = async () => {
      try {
        await reloadSession();
      } catch (err) {
        console.error("Failed to load session:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const channel = supabase
      .channel(`session:${sessionId}`, { config: { private: true } })
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "sessions",
          filter: `id=eq.${sessionId}`,
        },
        (payload: RealtimePostgresChangesPayload<Session>) => {
          if (!cancelled) setSession(payload.new as unknown as Session);
        }
      )
      .subscribe((status, err) => {
        if (err) console.error("Session subscription error:", err);
        if (status === "SUBSCRIBED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          void safeReload();
        }
      });

    const handleVisibility = () => {
      if (document.visibilityState === "visible") void safeReload();
    };
    window.addEventListener("online", safeReload);
    document.addEventListener("visibilitychange", handleVisibility);

    void safeReload();

    return () => {
      cancelled = true;
      window.removeEventListener("online", safeReload);
      document.removeEventListener("visibilitychange", handleVisibility);
      supabase.removeChannel(channel);
    };
  }, [reloadSession, sessionId]);

  return { session, loading, reloadSession };
}
