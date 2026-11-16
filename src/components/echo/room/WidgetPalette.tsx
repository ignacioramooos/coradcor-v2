import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { WIDGET_TYPES, type WidgetType } from "./widgetTypes";

interface WidgetPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (type: WidgetType) => void;
}

const WidgetPalette = ({ open, onOpenChange, onAdd }: WidgetPaletteProps) => {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} modal={false}>
      <SheetContent
        side="right"
        className="w-[360px] sm:w-[400px] bg-background border-l border-border p-0 flex flex-col"
      >
        <SheetHeader className="p-6 pb-3 border-b border-border">
          <SheetTitle className="font-display italic text-[22px] text-foreground">
            Add to your room
          </SheetTitle>
          <SheetDescription className="font-body text-[12px] text-muted-foreground">
            Pick a widget. You can rearrange or remove anything later.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-4">
          <ul className="flex flex-col gap-2">
            {WIDGET_TYPES.map(({ type, label, desc, Icon }) => (
              <li key={type}>
                <button
                  onClick={() => onAdd(type)}
                  className="w-full flex items-start gap-3 rounded-xl border border-border bg-card/60 p-3 text-left hover:bg-muted/60 transition-colors duration-150 group"
                >
                  <span className="shrink-0 mt-0.5 h-8 w-8 rounded-lg bg-muted flex items-center justify-center text-foreground group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-[13px] text-foreground">{label}</p>
                    <p className="font-body text-[11px] text-muted-foreground mt-0.5">{desc}</p>
                  </div>
                  <span className="shrink-0 self-center font-body text-[11px] text-muted-foreground group-hover:text-foreground">+</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export type { WidgetType };
export { WidgetPalette };
