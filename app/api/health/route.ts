import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("parametres_admin").select("cle").limit(1);
    if (error) throw error;
    return NextResponse.json({ status: "ok", database: "connected", time: new Date().toISOString() });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        database: "unavailable",
        message: error instanceof Error ? error.message : "Erreur inconnue",
      },
      { status: 503 }
    );
  }
}
