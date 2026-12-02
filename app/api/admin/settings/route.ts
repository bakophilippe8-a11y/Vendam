import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth/admin";
import { adminService } from "@/lib/services/admin-service";

export async function GET() {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  try {
    return NextResponse.json(await adminService.getSettings(user.id));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Erreur" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  try {
    const body = await req.json();
    const settings = {
      seuil_retrait_min: Number(body.seuil_retrait_min),
      seuil_alerte_retrait: Number(body.seuil_alerte_retrait),
      seuil_frais_retrait: Number(body.seuil_frais_retrait),
      taux_frais_retrait: Number(body.taux_frais_retrait),
      regles_confiance_auto: Boolean(body.regles_confiance_auto),
    };
    if (Object.values(settings).some((v) => typeof v === "number" && (!Number.isFinite(v) || v < 0))) {
      return NextResponse.json({ error: "Valeurs invalides" }, { status: 400 });
    }
    await adminService.saveSettings(settings, user.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Erreur" }, { status: 500 });
  }
}
