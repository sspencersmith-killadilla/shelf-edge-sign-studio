import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { filterSignIcons, ICON_CATEGORIES, SIGN_ICONS } from "@/lib/signage/icons";

export function IconPicker({ value, customIcon, onSelect }: { value: string; customIcon: string | null | undefined; onSelect: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const icons = filterSignIcons(query, category);
  const selected = value === "custom" ? "Uploaded icon" : SIGN_ICONS.find((icon) => icon.id === value)?.label;
  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
        <Input aria-label="Search icons" placeholder="Search icons" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-8" />
      </div>
      <Select value={category} onValueChange={setCategory}>
        <SelectTrigger aria-label="Icon category"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All categories</SelectItem>
          {ICON_CATEGORIES.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
        </SelectContent>
      </Select>
      <div className="flex flex-wrap justify-between gap-x-2 text-xs text-muted-foreground">
        <span>{icons.length} icons</span><span>{selected}</span>
      </div>
      <TooltipProvider delayDuration={200}>
        <div aria-label="Library icons" className="grid max-h-64 grid-cols-6 gap-1.5 overflow-y-auto p-1">
          {customIcon && <Tooltip><TooltipTrigger asChild>
            <Button type="button" variant="outline" aria-label="Use uploaded icon" aria-pressed={value === "custom"} onClick={() => onSelect("custom")} className={`aspect-square h-auto w-full p-2 ${value === "custom" ? "border-primary bg-accent" : ""}`}>
              <img src={customIcon} alt="" className="size-5 object-contain" />
            </Button>
          </TooltipTrigger><TooltipContent>Uploaded icon</TooltipContent></Tooltip>}
          {icons.map(({ id, label, component: Icon }) => (
            <Tooltip key={id}><TooltipTrigger asChild>
              <Button type="button" variant="outline" aria-label={label} aria-pressed={value === id} onClick={() => onSelect(id)} className={`aspect-square h-auto w-full p-2 ${value === id ? "border-primary bg-accent text-primary" : "text-muted-foreground"}`}>
                <Icon className="size-5" />
              </Button>
            </TooltipTrigger><TooltipContent>{label}</TooltipContent></Tooltip>
          ))}
        </div>
      </TooltipProvider>
      {icons.length === 0 && <p role="status" className="py-2 text-center text-xs text-muted-foreground">No matching icons.</p>}
    </div>
  );
}