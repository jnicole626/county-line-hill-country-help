import detail1After from "@/assets/detail-1-after.jpg";
import detail1Before from "@/assets/detail-1-before.jpg";
import detail2After from "@/assets/detail-2-after.jpg";
import detail2Before from "@/assets/detail-2-before.jpg";
import lawn1After from "@/assets/lawn-1-after.jpg";
import lawn1Before from "@/assets/lawn-1-before.jpg";
import lawn2After from "@/assets/lawn-2-after.jpg";
import lawn2Before from "@/assets/lawn-2-before.jpg";
import mower1After from "@/assets/mower-1-after.jpg";
import mower1Before from "@/assets/mower-1-before.jpg";
import mower2After from "@/assets/mower-2-after.jpg";
import mower2Before from "@/assets/mower-2-before.jpg";
import repair1After from "@/assets/repair-1-after.jpg";
import repair1Before from "@/assets/repair-1-before.jpg";
import repair2After from "@/assets/repair-2-after.jpg";
import repair2Before from "@/assets/repair-2-before.jpg";

export const WORK_CATEGORIES = ["lawncare", "detailing", "repairs", "mowers"] as const;
export type WorkCategory = (typeof WORK_CATEGORIES)[number];

/** Short chip labels on the homepage. */
export const HOME_CATEGORY_LABELS: Record<WorkCategory, string> = {
  lawncare: "Lawncare",
  detailing: "Detailing",
  repairs: "Repairs",
  mowers: "Mowers",
};

/** Full tab labels on the gallery page. */
export const GALLERY_CATEGORY_LABELS: Record<WorkCategory, string> = {
  lawncare: "Lawncare",
  detailing: "Detailing",
  repairs: "Repairs",
  mowers: "Mowers & Small Engines",
};

export type Project = {
  id: string;
  category: WorkCategory;
  title: string;
  place: string;
  summary: string;
  before: string;
  after: string;
};

export const PROJECTS: Project[] = [
  {
    id: "lawn-front-yard",
    category: "lawncare",
    title: "Front lawn mow, edge & cleanup",
    place: "Johnson City",
    summary: "Overgrown front yard brought back with a mow, crisp walkway edges and branch haul-off.",
    before: lawn1Before,
    after: lawn1After,
  },
  {
    id: "lawn-hillside-brush",
    category: "lawncare",
    title: "Hillside brush clearing",
    place: "Round Mountain",
    summary: "Cedar brush and scrub cleared off a steep slope, keeping the healthy live oaks.",
    before: lawn2Before,
    after: lawn2After,
  },
  {
    id: "detail-ranch-truck",
    category: "detailing",
    title: "Ranch truck full detail",
    place: "Blanco",
    summary: "Caked red mud washed off, paint waxed, wheels and tires cleaned and dressed.",
    before: detail1Before,
    after: detail1After,
  },
  {
    id: "detail-atv",
    category: "detailing",
    title: "ATV wash & detail",
    place: "Hye",
    summary: "Pressure wash, degrease and plastics restore after a wet season on the ranch.",
    before: detail2Before,
    after: detail2After,
  },
  {
    id: "repair-porch-boards",
    category: "repairs",
    title: "Porch board repair & clean",
    place: "Stonewall",
    summary: "Split board replaced, mildew scrubbed off and the cedar cleaned back to bright wood.",
    before: repair1Before,
    after: repair1After,
  },
  {
    id: "repair-ranch-gate",
    category: "repairs",
    title: "Ranch gate rebuild",
    place: "Johnson City",
    summary: "Sagging gate rebuilt with new cedar boards, a diagonal brace and heavy hinges.",
    before: repair2Before,
    after: repair2After,
  },
  {
    id: "mower-tune-up",
    category: "mowers",
    title: "Push mower tune-up & sharpen",
    place: "Johnson City",
    summary: "Deck scraped and painted, blade sharpened and balanced, carb cleaned and new plug.",
    before: mower1Before,
    after: mower1After,
  },
  {
    id: "chainsaw-service",
    category: "mowers",
    title: "Chainsaw service & new chain",
    place: "Blanco",
    summary: "Cleaned housing and filter, bar dressed, and a fresh sharpened chain fitted.",
    before: mower2Before,
    after: mower2After,
  },
];
