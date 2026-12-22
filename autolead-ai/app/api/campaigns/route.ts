import { getState } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await getState();
    return Response.json({ campaigns: state.campaigns });
  } catch (error) {
    console.error("Campaign list failed:", error);
    return Response.json({ error: "Campaign data is unavailable." }, { status: 503 });
  }
}