import { describe, expect, it } from "vitest";
import { mergeMessages, type Message } from "./use-realtime-chat";

const message = (id: string, sentAt: string, content = id): Message => ({
  id,
  session_id: "session-1",
  sender_id: "user-1",
  content,
  sent_at: sentAt,
  flagged: false,
});

describe("mergeMessages", () => {
  it("deduplicates realtime and local insert echoes by id", () => {
    const first = message("message-1", "2026-07-01T10:00:00.000Z", "local");
    const realtime = message("message-1", "2026-07-01T10:00:00.000Z", "realtime");

    expect(mergeMessages([first], [realtime])).toEqual([realtime]);
  });

  it("keeps messages in sent_at order", () => {
    const late = message("message-2", "2026-07-01T10:01:00.000Z");
    const early = message("message-1", "2026-07-01T10:00:00.000Z");

    expect(mergeMessages([late], [early]).map((msg) => msg.id)).toEqual([
      "message-1",
      "message-2",
    ]);
  });
});
