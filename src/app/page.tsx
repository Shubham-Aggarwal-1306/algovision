import { Studio } from "@/components/studio";
import { isAiConfigured } from "@/lib/ai";
import { PRESET_CATALOG } from "@/lib/presets";

export default function Home() {
  return <Studio aiAvailable={isAiConfigured()} presets={PRESET_CATALOG} />;
}
