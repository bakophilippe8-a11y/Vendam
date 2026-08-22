import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const origin = requestUrl.origin;

  if (code) {
    // ── Étape 1 : échanger le code OAuth contre une session Supabase ──
    const cookieStore = await cookies();

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              );
            } catch {
              // Ignoré si appelé depuis un Server Component sans middleware
            }
          },
        },
      }
    );

    // Échange le code Google pour une session (crée les cookies de session)
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      console.error("OAuth exchange error:", error.message);
      return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(error.message)}`, origin));
    }

    // ── Étape 2 : récupérer le profil utilisateur et créer si inexistant ──
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.redirect(new URL("/login", origin));
    }

    // Créer le profil utilisateur s'il n'existe pas encore (premier login Google)
    const generateCode = () => "VENDAM-" + Math.random().toString(36).substring(2, 6).toUpperCase();

    const { data: existingProfile } = await supabase
      .from("utilisateurs")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!existingProfile) {
      // Première connexion Google : créer le profil avec le rôle "client" par défaut
      await supabase.from("utilisateurs").insert({
        id: user.id,
        email: user.email,
        nom_complet: user.user_metadata?.full_name || user.email?.split("@")[0] || "Utilisateur",
        telephone: "Non renseigné",
        ville: "Ouagadougou",
        role: "client",
        code_parrainage: generateCode(),
      });
    }

    const role = existingProfile?.role ?? "client";

    // ── Étape 3 : rediriger selon le rôle ──
    if (role === "commercant") {
      return NextResponse.redirect(new URL("/dashboard", origin));
    } else if (role === "admin") {
      return NextResponse.redirect(new URL("/admin", origin));
    } else {
      return NextResponse.redirect(new URL("/catalogue", origin));
    }
  }

  // Pas de code → retour à la connexion
  return NextResponse.redirect(new URL("/login", origin));
}
