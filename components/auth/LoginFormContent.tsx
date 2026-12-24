"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  Field,
  FormHeader,
  GoogleButton,
  LoginErrorBanner,
  OrSeparator,
  PasswordInput,
  StepBack,
  SubmitButton,
} from "./ui";

export function LoginFormContent({ onSwitchToRegister }: { onSwitchToRegister: () => void }) {
  const router = useRouter();
  useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });

    if (err) {
      setError(err.message === "Invalid login credentials" ? "Email ou mot de passe incorrect." : err.message);
      setLoading(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("utilisateurs")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role === "commercant") {
        router.push("/dashboard");
      } else if (profile?.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/catalogue");
      }
    }
  };

  return (
    <div className="w-full">
      <StepBack onBack={() => router.push("/")} label="Accueil" />
      <FormHeader
        title="Connexion"
        subtitle="Accédez à votre espace marchand ou client"
      />

      {error && <LoginErrorBanner error={error} />}

      {/* Formulaire de Connexion Pro & Épuré */}
      <form onSubmit={handleLogin} className="w-full">
        <div className="space-y-5">
          <Field
            label="Adresse email"
            type="email"
            placeholder="nom@exemple.com"
            value={email}
            onChange={setEmail}
            required
          />
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-bold text-gray-800">
                Mot de passe
              </label>
              <Link href="/forgot-password" className="text-xs font-semibold text-[#E8541A] hover:underline transition-colors">
                Mot de passe oublié ?
              </Link>
            </div>
            <PasswordInput
              value={password}
              onChange={setPassword}
              placeholder="••••••••••••"
              showPass={showPass}
              onToggle={() => setShowPass(!showPass)}
              required
            />
          </div>
        </div>

        {/* Bouton Se connecter */}
        <div style={{ marginTop: "28px" }}>
          <SubmitButton type="submit" disabled={loading}>
            {loading ? <Loader2 size={20} className="animate-spin" /> : "Se connecter"}
          </SubmitButton>
        </div>
      </form>

      {/* Séparateur + Bouton Google */}
      <div style={{ marginTop: "24px" }}>
        <OrSeparator className="mb-5" />
        <GoogleButton label="Continuer avec Google" />
      </div>

      {/* Switch vers inscription */}
      <p className="text-center text-sm text-gray-500 mt-6 font-medium">
        Pas encore de compte ?{" "}
        <button onClick={onSwitchToRegister} className="text-[#E8541A] font-bold hover:underline cursor-pointer bg-transparent border-none p-0 text-sm">
          Créer un compte
        </button>
      </p>
    </div>
  );
}
