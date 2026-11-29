
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingBag, Trash2, ArrowLeft, Loader2,
  CheckCircle2, CreditCard, ShieldCheck, MapPin
} from "lucide-react";
import { formatPrix } from "@/lib/constants";
import PublicHeader from "@/components/layout/PublicHeader";
import { createClient } from "@/lib/supabase/client";

type CartItem = {
  id: string;
  titre: string;
  prix: number;
  photo: string;
  boutiqueId: string;
  boutiqueNom: string;
  boutiqueSlug: string;
  quantity: number;
};

export default function CartPage() {
  const router = useRouter();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [successOrder, setSuccessOrder] = useState<string | null>(null);

  const [form, setForm] = useState({
    nomComplet: "",
    email: "",
    telephone: "",
    ville: "Ouagadougou",
    adresse: "",
    notes: "",
  });

  const [moyenPaiement, setMoyenPaiement] = useState("orange_money");
  const [error, setError] = useState("");

  useEffect(() => {
    const storedCart = JSON.parse(localStorage.getItem("vendam_cart") ?? "[]");
    setCart(storedCart);
    setLoading(false);

    // Auto-fill form if user is logged in
    loadUserProfile();
  }, []);

  async function loadUserProfile() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("utilisateurs")
        .select("nom_complet, email, telephone, ville")
        .eq("id", user.id)
        .single();

      if (profile) {
        setForm((prev) => ({
          ...prev,
          nomComplet: profile.nom_complet ?? "",
          email: profile.email ?? "",
          telephone: profile.telephone ?? "",
          ville: profile.ville ?? "Ouagadougou",
        }));
      }
    }
  }

  const handleQuantity = (id: string, nextQty: number) => {
    if (nextQty < 1) return;
    const nextCart = cart.map((item) =>
      item.id === id ? { ...item, quantity: nextQty } : item
    );
    setCart(nextCart);
    localStorage.setItem("vendam_cart", JSON.stringify(nextCart));
  };

  const handleRemove = (id: string) => {
    const nextCart = cart.filter((item) => item.id !== id);
    setCart(nextCart);
    localStorage.setItem("vendam_cart", JSON.stringify(nextCart));
  };

  const updateForm = (k: string, v: string) => {
    setForm((prev) => ({ ...prev, [k]: v }));
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setPlacingOrder(true);
    setError("");

    const supabase = createClient();
    let userId: string | null = null;

    // Check if user is logged in, else sign up anonymously or return error
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      userId = user.id;
    } else {
      // For anonymous orders, we ask them to login/register or we create a guest order
      // Let's create an anonymous auth or just ask them to login. To make checkout conversion high:
      // We will sign them up as a guest or just create the order (for simplicity, we enforce login)
      setError("Veuillez vous connecter pour valider votre commande.");
      setPlacingOrder(false);
      return;
    }

    const subtotal = cart.reduce((acc, item) => acc + item.prix * item.quantity, 0);
    const commission = subtotal * 0.10; // 10% commission

    try {
      // 1. Create order
      const { data: order, error: orderErr } = await supabase
        .from("commandes")
        .insert({
          client_id: userId,
          statut: "en_attente",
          statut_paiement: "en_attente",
          montant_total: subtotal,
          commission_vendam: commission,
          adresse_livraison: [
            form.nomComplet,
            form.telephone,
            form.email,
            `${form.ville}, ${form.adresse}`,
          ].filter(Boolean).join("\n"),
          notes: [
            `Contact: ${form.nomComplet} | ${form.telephone} | ${form.email}`,
            form.notes,
          ].filter(Boolean).join("\n"),
        })
        .select("id")
        .single();

      if (orderErr || !order) {
        throw new Error(orderErr?.message ?? "Erreur lors de la création de la commande.");
      }

      // 2. Create order items
      const orderItems = cart.map((item) => ({
        commande_id: order.id,
        produit_id: item.id,
        boutique_id: item.boutiqueId,
        quantite: item.quantity,
        prix_unitaire: item.prix,
        montant_commercant: Math.round(item.prix * item.quantity * 0.90), // seller share on total item amount
      }));

      const { error: itemsErr } = await supabase.from("commande_items").insert(orderItems);

      if (itemsErr) {
        throw new Error(itemsErr.message);
      }

      // 3. Record a pending transaction only; real payment confirmation must happen server-side via provider webhook.
      const { error: txErr } = await supabase.from("transactions").insert({
        commande_id: order.id,
        provider: "test",
        reference_externe: order.id,
        statut: "en_attente",
        montant: subtotal,
      });

      if (txErr) {
        throw new Error(txErr.message);
      }

      // Clear cart
      localStorage.removeItem("vendam_cart");
      setCart([]);
      setSuccessOrder(order.id);
    } catch (err: any) {
      setError(err.message ?? "Une erreur est survenue.");
    } finally {
      setPlacingOrder(false);
    }
  };

  const subtotal = cart.reduce((acc, item) => acc + item.prix * item.quantity, 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFFBF8]">
        <div className="spinner border-orange-300 border-t-orange-600" style={{ width: 36, height: 36, borderWidth: 3 }} />
      </div>
    );
  }

  if (successOrder) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFFBF8] p-4 text-center">
        <div className="card p-8 max-w-md shadow-2xl border-0 flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-green-100 text-green-500 flex items-center justify-center mb-6">
            <CheckCircle2 size={36} />
          </div>
          <h1 className="text-2xl font-bold text-[#1A1730] mb-2" style={{ fontFamily: "var(--font-syne)" }}>Commande validée !</h1>
          <p className="text-gray-500 text-sm mb-4 leading-relaxed">
            Votre commande numéro <strong className="text-gray-800 font-mono">#{successOrder.slice(0, 8)}</strong> a bien été enregistrée.
          </p>
          <div className="p-4 bg-orange-50 border border-orange-100 rounded-xl text-left text-xs text-orange-800 leading-relaxed mb-6">
            💡 <strong>Prochaine étape :</strong> Le commerçant a été notifié de votre commande. Vous serez contacté(e) sous peu au numéro <strong>{form.telephone}</strong> pour organiser la livraison.
          </div>
          <div className="flex flex-col gap-2 w-full">
            <Link href="/catalogue" className="btn btn-primary no-underline justify-center">Retourner aux achats</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-16">
      <PublicHeader />

      <main className="container max-w-6xl mx-auto py-12 px-4 sm:px-6">
        {cart.length === 0 ? (
          <div className="card p-16 text-center max-w-lg mx-auto">
            <ShoppingBag size={64} className="text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-[#1A1730] mb-2" style={{ fontFamily: "var(--font-syne)" }}>Votre panier est vide</h2>
            <p className="text-gray-400 mb-6 text-sm">Découvrez nos commerçants locaux et ajoutez des produits au panier pour commander.</p>
            <Link href="/catalogue" className="btn btn-primary no-underline">Explorer les boutiques</Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8 items-start">
            
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-lg font-bold text-[#1A1730] mb-4" style={{ fontFamily: "var(--font-syne)" }}>Articles selectionnés</h2>
              {cart.map((item) => (
                <div key={item.id} className="card p-6 sm:p-7 bg-white border border-gray-200/80 shadow-md rounded-2xl flex items-center gap-6">
                  {/* Photo */}
                  <div className="w-20 h-20 bg-gray-100 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center text-2xl">
                    {item.photo ? (
                      <img src={item.photo} alt={item.titre} className="w-full h-full object-cover" />
                    ) : "📦"}
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-[#1A1730] text-sm truncate" style={{ fontFamily: "var(--font-syne)" }}>{item.titre}</h4>
                      <Link href={`/boutique/${item.boutiqueSlug}`} className="text-xs text-orange-500 font-semibold hover:underline no-underline mt-0.5 inline-block">
                        Store: {item.boutiqueNom}
                      </Link>
                    </div>

                    <div className="flex items-center justify-between gap-4 mt-2">
                      <div className="flex border border-gray-200 rounded-lg overflow-hidden">
                        <button onClick={() => handleQuantity(item.id, item.quantity - 1)} className="px-2 py-1 bg-gray-50 text-sm font-bold text-gray-500 hover:bg-gray-100 transition-colors">-</button>
                        <span className="px-3 py-1 text-sm bg-white font-bold text-gray-800 flex items-center">{item.quantity}</span>
                        <button onClick={() => handleQuantity(item.id, item.quantity + 1)} className="px-2 py-1 bg-gray-50 text-sm font-bold text-gray-500 hover:bg-gray-100 transition-colors">+</button>
                      </div>
                      <span className="font-extrabold text-[#1A1730] text-sm font-display">{formatPrix(item.prix * item.quantity)}</span>
                    </div>
                  </div>

                  {/* Remove */}
                  <button onClick={() => handleRemove(item.id)} className="text-gray-400 hover:text-red-500 p-2 self-start transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            {/* Checkout Form */}
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-[#1A1730] mb-4" style={{ fontFamily: "var(--font-syne)" }}>Détails de livraison</h2>
              
              <div className="card p-6 bg-white border-0 shadow-md">
                {error && <div className="alert alert-error mb-4">{error}</div>}

                <form onSubmit={handleSubmitOrder} className="space-y-4">
                  <div className="form-group mb-0">
                    <label className="form-label">Nom complet *</label>
                    <input type="text" className="form-input" placeholder="Fatima Ouédraogo" value={form.nomComplet} onChange={(e) => updateForm("nomComplet", e.target.value)} required />
                  </div>
                  
                  <div className="form-group mb-0">
                    <label className="form-label">Téléphone de livraison *</label>
                    <input type="tel" className="form-input" placeholder="+226 70 00 00 00" value={form.telephone} onChange={(e) => updateForm("telephone", e.target.value)} required />
                  </div>

                  <div className="form-group mb-0">
                    <label className="form-label">Ville *</label>
                    <select className="form-input form-select" value={form.ville} onChange={(e) => updateForm("ville", e.target.value)}>
                      {["Ouagadougou", "Bobo-Dioulasso", "Koudougou", "Banfora", "Ouahigouya", "Kaya", "Tenkodogo", "Autre"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group mb-0">
                    <label className="form-label">Adresse / Secteur de livraison *</label>
                    <input type="text" className="form-input" placeholder="Secteur 28, à côté de la pharmacie" value={form.adresse} onChange={(e) => updateForm("adresse", e.target.value)} required />
                  </div>

                  <div className="form-group mb-0">
                    <label className="form-label">Notes pour le livreur <span className="text-gray-400">(optionnel)</span></label>
                    <textarea className="form-input" style={{ minHeight: 60 }} placeholder="Ex: Livraison l'après-midi uniquement..." value={form.notes} onChange={(e) => updateForm("notes", e.target.value)} />
                  </div>

                  {/* Moyen de paiement */}
                  <div className="pt-4 mt-2">
                    <label className="form-label mb-3">Moyen de paiement (Via CinetPay)</label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className={`flex items-center justify-center p-3 border rounded-xl cursor-pointer transition-all ${moyenPaiement === 'orange_money' ? 'border-orange-500 bg-orange-50 ring-2 ring-orange-500/20' : 'border-gray-200 hover:bg-gray-50'}`}>
                        <input type="radio" name="paiement" checked={moyenPaiement === 'orange_money'} onChange={() => setMoyenPaiement('orange_money')} className="hidden" />
                        <span className="font-bold text-sm text-orange-600">Orange Money</span>
                      </label>
                      <label className={`flex items-center justify-center p-3 border rounded-xl cursor-pointer transition-all ${moyenPaiement === 'moov_money' ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500/20' : 'border-gray-200 hover:bg-gray-50'}`}>
                        <input type="radio" name="paiement" checked={moyenPaiement === 'moov_money'} onChange={() => setMoyenPaiement('moov_money')} className="hidden" />
                        <span className="font-bold text-sm text-blue-600">Moov Money</span>
                      </label>
                    </div>
                  </div>

                  <div className="border-t border-gray-100 pt-4 mt-6 space-y-2">
                    <div className="flex justify-between text-sm text-gray-500 font-medium">
                      <span>Sous-total</span>
                      <span>{formatPrix(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-gray-500 font-medium">
                      <span>Livraison</span>
                      <span className="text-green-500">À régler au livreur</span>
                    </div>
                    <div className="flex justify-between text-base font-extrabold text-[#1A1730] pt-2 border-t border-dashed border-gray-100">
                      <span>Total à payer</span>
                      <span className="text-orange-500 font-display text-lg">{formatPrix(subtotal)}</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={placingOrder}
                    className="btn btn-primary w-full justify-center py-3.5 mt-6"
                  >
                    {placingOrder ? <Loader2 size={18} className="animate-spin" /> : (
                      <><CreditCard size={18} /> Payer {formatPrix(subtotal)}</>
                    )}
                  </button>
                </form>
              </div>

              {/* Guarantees */}
              <div className="p-4 rounded-xl border border-orange-50 bg-orange-50/10 space-y-2.5 text-xs leading-relaxed text-gray-500">
                <div className="flex gap-2">
                  <ShieldCheck size={16} className="text-orange-500 flex-shrink-0" />
                  <p><strong>Paiement Mobile Money :</strong> Le commerçant vous contactera pour organiser le paiement et la livraison.</p>
                </div>
                <div className="flex gap-2">
                  <MapPin size={16} className="text-orange-500 flex-shrink-0" />
                  <p><strong>Achat Local :</strong> Vous achetez directement auprès d'un entrepreneur vérifié au Burkina Faso.</p>
                </div>
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}
