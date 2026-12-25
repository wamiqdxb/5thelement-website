import { WorkReel } from "@/components/motion/WorkReel";
import type { Homepage } from "@/lib/schemas";

/**
 * ACT V — WORK THAT MOVED. The showcase is an immersive, scroll-conducted
 * reel rather than a card grid: see WorkReel for the motion system.
 */
export function Work({ work }: { work: Homepage["work"] }) {
  return <WorkReel work={work} />;
}
