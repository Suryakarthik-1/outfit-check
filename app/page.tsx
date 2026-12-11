import { headers } from "next/headers";
import OutfitCheck from "./outfit-check";
import { analysisConfig } from "./api/outfit-check/service";

export default async function Page() {
  const config = analysisConfig();
  const requestHeaders = await headers();
  return <OutfitCheck live={Boolean(config && requestHeaders.get("Host") === new URL(config.origin).host)} />;
}
