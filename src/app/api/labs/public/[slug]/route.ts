import { NextRequest, NextResponse } from "next/server";
import { getDB } from "@/lib/cloudflare";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const cleanSlug = slug.trim().toLowerCase();

    const db = await getDB();
    const lab = await db
      .prepare(
        `SELECT slug, name, tagline, logo_data_url, primary_color
         FROM labs
         WHERE slug = ? AND status = 'active'`
      )
      .bind(cleanSlug)
      .first<{
        slug: string;
        name: string;
        tagline: string | null;
        logo_data_url: string | null;
        primary_color: string;
      }>();

    if (!lab) {
      return NextResponse.json({ error: "Lab not found." }, { status: 404 });
    }

    return NextResponse.json({ lab });
  } catch (err) {
    console.error("Public lab lookup error:", err);
    return NextResponse.json(
      { error: "Unable to load lab details." },
      { status: 500 }
    );
  }
}
