import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";

interface Message {
  id: string;
  session_id: string;
  sender_id: string;
  content: string;
  sent_at: string;
  flagged: boolean;
}

export function useRealtimeMessages(sessionId: string | undefined) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) {
      setMessages([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setMessages([]);

    // Subscribe FIRST so we don't miss messages that arrive during the initial fetch.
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
          const newMsg = payload.new as Message;
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [...prev, newMsg].sort(
              (a, b) => new Date(a.sent_at).getTime() - new Date(b.sent_at).getTime()
            );
          });
        }
      )
      .subscribe((status, err) => {
        if (err) console.error("Message subscription error:", err);
      });

    // Then load the existing history and merge it in.
    (async () => {
      try {
        const { data, error } = await supabase
          .from("messages")
          .select("*")
          .eq("session_id", sessionId)
          .order("sent_at", { ascending: true });
        if (error) throw error;
        if (cancelled) return;
        if (data) {
          setMessages((prev) => {
            const byId = new Map<string, Message>();
            (data as Message[]).forEach((m) => byId.set(m.id, m));
            prev.forEach((m) => byId.set(m.id, m));
            return Array.from(byId.values()).sort(
              (a, b) => new Date(a.sent_at).getTime() - new Date(b.sent_at).getTime()
            );
          });
        }
      } catch (err) {
        console.error("Failed to load messages:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

  return { messages, loading };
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
}

export function useRealtimeSession(sessionId: string | undefined) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) {
      setSession(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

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
      });

    (async () => {
      try {
        const { data, error } = await supabase
          .from("sessions")
          .select("*")
          .eq("id", sessionId)
          .maybeSingle();
        if (error) throw error;
        if (!cancelled && data) setSession(data as unknown as Session);
      } catch (err) {
        console.error("Failed to load session:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

  return { session, loading };
}
