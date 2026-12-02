import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth/admin";
import { adminService } from "@/lib/services/admin-service";

export async function GET() {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  try {
    return NextResponse.json(await adminService.getVerificationDocuments(user.id));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Erreur" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  try {
    const { id, statut, motif_rejet } = await req.json();
    if (!id || !["valide", "rejete"].includes(statut)) {
      return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
    }
    await adminService.updateVerificationDocumentStatus(id, statut, user.id, motif_rejet);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Erreur" }, { status: 500 });
  }
}
