import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth/admin";
import { adminService } from "@/lib/services/admin-service";

export async function GET() {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  try {
    return NextResponse.json(await adminService.getAuditLogs(user.id));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Erreur" }, { status: 500 });
  }
}
