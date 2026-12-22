import { getState } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const state = await getState();
    return Response.json({ leads: state.leads });
  } catch (error) {
    console.error("Lead list failed:", error);
    return Response.json({ error: "Lead data is unavailable." }, { status: 503 });
  }
}