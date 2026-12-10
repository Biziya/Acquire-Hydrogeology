export type LithologyType = "sand" | "clay" | "mineralizedSand";

/**
 * Depths are numbers, matching the API's `decimal?` columns. They were
 * previously typed as strings so the editor could bind them straight to text
 * inputs, which meant the diagram had to re-parse them on every render and a
 * half-typed value was sent to the server verbatim.
 */
export interface LithologyLayer {
  id: string;
  drillHoleId: string;
  fromDepth: number | null;
  toDepth: number | null;
  lithologyType: LithologyType;
  description: string;
}
