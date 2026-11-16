import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import {
  ambientAudioEngine,
  SOUNDSCAPE_PROFILES,
  type SoundscapeProfile,
} from "@/lib/ambient-audio";
import { cn } from "@/lib/utils";

interface AmbientSoundWidgetProps {
  widgetId: string;
  config: Record<string, any>;
  onRemove?: () => void;
}

const AmbientSoundWidget = ({ config }: AmbientSoundWidgetProps) => {
  const [activeProfile, setActiveProfile] = useState<SoundscapeProfile | null>(
    () => ambientAudioEngine.getActiveProfile()
  );
  const [selectedProfile, setSelectedProfile] = useState<SoundscapeProfile>(
    () => (config?.profile as SoundscapeProfile) || "coast_wind"
  );
  const [volume, setVolume] = useState(() =>
    Math.round(ambientAudioEngine.getVolume() * 100)
  );

  useEffect(() => {
    const sync = () => {
      setActiveProfile(ambientAudioEngine.getActiveProfile());
      setVolume(Math.round(ambientAudioEngine.getVolume() * 100));
    };
    sync();
    return ambientAudioEngine.subscribe(sync);
  }, []);

  const handleSelect = (profile: SoundscapeProfile) => {
    setSelectedProfile(profile);
    if (activeProfile === profile) {
      ambientAudioEngine.stop();
      setActiveProfile(null);
    } else {
      ambientAudioEngine.start(profile);
      setActiveProfile(profile);
    }
  };

  const handleVolumeChange = (pct: number) => {
    setVolume(pct);
    ambientAudioEngine.setVolume(pct / 100);
  };

  const playingMeta = SOUNDSCAPE_PROFILES.find(
    (p) => p.id === (activeProfile ?? selectedProfile)
  );

  return (
    <div className="echo-paper h-full w-full overflow-y-auto rounded-[calc(var(--radius)+6px)] border border-border p-4 flex flex-col justify-between gap-2.5">
      <div className="flex items-start justify-between gap-2 pr-12">
        <div>
          <div className="flex items-center gap-1.5">
            {activeProfile ? (
              <Volume2 className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
            )}
            <h3 className="font-display italic text-[19px] leading-tight text-foreground">
              Ambient Soundscape
            </h3>
          </div>
          <p className="font-body text-[10px] text-muted-foreground mt-0.5">
            {activeProfile ? `Playing: ${playingMeta?.label}` : "Generative sanctuary audio"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {SOUNDSCAPE_PROFILES.map((prof) => {
          const isPlayingThis = activeProfile === prof.id;
          return (
            <button
              key={prof.id}
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => handleSelect(prof.id)}
              aria-pressed={isPlayingThis}
              className={cn(
                "rounded-xl border px-2.5 py-2 text-left echo-fade",
                isPlayingThis
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/70 bg-background/70 text-foreground hover:border-primary/45"
              )}
            >
              <p className="font-body text-[11px] font-medium leading-tight">{prof.label}</p>
              <p
                className={cn(
                  "font-body text-[9px] mt-0.5 line-clamp-1",
                  isPlayingThis ? "opacity-85" : "text-muted-foreground"
                )}
              >
                {isPlayingThis ? "Playing · tap to mute" : prof.desc}
              </p>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 pt-1 border-t border-border/60">
        <span className="font-body text-[10px] text-muted-foreground shrink-0">Volume</span>
        <input
          type="range"
          min={5}
          max={100}
          value={volume}
          onMouseDown={(e) => e.stopPropagation()}
          onChange={(e) => handleVolumeChange(Number(e.target.value))}
          aria-label="Ambient sound volume"
          className="flex-1 accent-primary cursor-pointer"
        />
        <span className="font-body text-[10px] tabular-nums text-muted-foreground w-7 text-right">
          {volume}%
        </span>
      </div>
    </div>
  );
};

export default AmbientSoundWidget;
