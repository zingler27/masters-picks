import { MastersApp } from "@/components/MastersApp";
import { loadState, kvConfigured } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const state = await loadState();
  return <MastersApp initialState={state} kvConfigured={kvConfigured()} />;
}
