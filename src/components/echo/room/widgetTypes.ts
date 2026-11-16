import {
  StickyNote,
  HeartPulse,
  Hash,
  PenLine,
  Cloud,
  Sparkles,
  Library,
  HandHeart,
  Wind,
  Quote,
  Compass,
  Activity,
  Volume2,
  Sun,
} from "lucide-react";

export const WIDGET_TYPES = [
  { type: "sticky_note", label: "Sticky Note", desc: "A note, a song, a quote. Anything.", Icon: StickyNote },
  { type: "mood_reflection", label: "Mood Reflection", desc: "How you feel, without needing words.", Icon: HeartPulse },
  { type: "counter", label: "Counter", desc: "Track what matters to you.", Icon: Hash },
  { type: "journal_quick", label: "Quick Journal", desc: "Write something. Anything.", Icon: PenLine },
  { type: "emotional_weather", label: "Emotional Weather", desc: "One metaphor for right now.", Icon: Cloud },
  { type: "today_i_am", label: "Today I Am", desc: "Three lines for today.", Icon: Sparkles },
  { type: "memory_shelf", label: "Memory Shelf", desc: "Things you want to keep.", Icon: Library },
  { type: "one_thing_helped", label: "One Thing That Helped", desc: "Small victories.", Icon: HandHeart },
  { type: "breathe", label: "Breathe", desc: "A quiet breathing cycle.", Icon: Wind },
  { type: "quote", label: "Quote", desc: "A thought to sit with. Refresh anytime.", Icon: Quote },
  { type: "grounding", label: "5-4-3-2-1 Grounding", desc: "Anchor to the present using five senses.", Icon: Compass },
  { type: "somatic_map", label: "Somatic Body Map", desc: "Tap where emotions live in your body.", Icon: Activity },
  { type: "ambient_sound", label: "Ambient Soundscape", desc: "Generative coast wind, rain, drone or library.", Icon: Volume2 },
  { type: "daily_ritual", label: "Daily Micro-Ritual", desc: "1-min morning intention or evening release.", Icon: Sun },
] as const;

export type WidgetType = (typeof WIDGET_TYPES)[number]["type"];
