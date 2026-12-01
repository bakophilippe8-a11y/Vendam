"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Play, Eye, MoreVertical, AlertCircle, Clock, CheckCircle, Users, Heart, Activity, MessageSquare } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { useRouter } from "next/navigation";

export default function VideosDashboardPage() {
  const router = useRouter();
  const supabase = createClient();
  
  const [videos, setVideos] = useState<any[]>([]);
  const [stats, setStats] = useState({ abonnés: 0, likes: 0, vues: 0 });
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showActivity, setShowActivity] = useState(false);

  const fetchVideos = async () => {
    try {
      setLoading(true);
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) return;

      const { data: commercant } = await supabase
        .from("commercants")
        .select("id")
        .eq("utilisateur_id", userData.user.id)
        .maybeSingle();

      if (!commercant) return;

      const { data: boutiqueData } = await supabase
        .from("boutiques")
        .select("id")
        .eq("commercant_id", commercant.id)
        .maybeSingle();

      const boutiqueId = boutiqueData?.id;

      // 1. Get Videos
      const { data: videosData, error } = await supabase
        .from("videos")
        .select(`
          *,
          produits (
            titre
          )
        `)
        .eq("commercant_id", commercant.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setVideos(videosData || []);
      
      const videoIds = videosData?.map(v => v.id) || [];
      const totalVues = videosData?.reduce((acc, v) => acc + (v.vues || 0), 0) || 0;

      // 2. Get Stats
      // Abonnés
      let totalAbonnes = 0;
      if (boutiqueId) {
        const { count: subsCount } = await supabase
          .from("abonnements_boutique")
          .select("*", { count: "exact", head: true })
          .eq("boutique_id", boutiqueId);
        totalAbonnes = subsCount || 0;
      }
      
      // Likes
      let totalLikes = 0;
      if (videoIds.length > 0) {
        const { count: likesCount } = await supabase
          .from("video_likes")
          .select("*", { count: "exact", head: true })
          .in("video_id", videoIds);
        totalLikes = likesCount || 0;
      }
      
      setStats({ abonnés: totalAbonnes, likes: totalLikes, vues: totalVues });

      // 3. Get Recent Activities
      const recentActivities: any[] = [];
      
      // Recent Comments
      if (videoIds.length > 0) {
        const { data: comments } = await supabase
          .from("video_commentaires")
          .select(`
            id, contenu, created_at, video_id,
            utilisateurs ( nom_complet )
          `)
          .in("video_id", videoIds)
          .order("created_at", { ascending: false })
          .limit(10);
          
        if (comments) {
          const formattedComments = comments.map(c => ({
            id: `comment-${c.id}`,
            type: "comment",
            titre: `Nouveau commentaire de ${(c.utilisateurs as any)?.nom_complet || "Utilisateur"}`,
            description: `"${c.contenu}"`,
            date: c.created_at,
            icon: <MessageSquare size={16} className="text-blue-500" />
          }));
          recentActivities.push(...formattedComments);
        }
      }
      
      // Recent Subscribers
      if (boutiqueId) {
        const { data: subs } = await supabase
          .from("abonnements_boutique")
          .select(`
            id, created_at, utilisateur_id,
            utilisateurs ( nom_complet )
          `)
          .eq("boutique_id", boutiqueId)
          .order("created_at", { ascending: false })
          .limit(10);
          
        if (subs) {
          const formattedSubs = subs.map(s => ({
            id: `sub-${s.id}`,
            type: "subscribe",
            titre: "Nouvel abonné !",
            description: `${(s.utilisateurs as any)?.nom_complet || "Un utilisateur"} s'est abonné à votre boutique.`,
            date: s.created_at,
            utilisateur_id: s.utilisateur_id,
            icon: <Users size={16} className="text-green-500" />
          }));
          recentActivities.push(...formattedSubs);
        }
      }
      
      // Sort all activities by date descending
      recentActivities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setActivities(recentActivities.slice(0, 10)); // Keep top 10

    } catch (err) {
      console.error("Erreur lors de la récupération des vidéos:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchVideos();
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "valide":
        return <span className="badge bg-green-100 text-green-700 px-2 py-1 text-xs rounded-full flex items-center gap-1"><CheckCircle size={12} /> Publié</span>;
      case "en_attente":
        return <span className="badge bg-orange-100 text-orange-700 px-2 py-1 text-xs rounded-full flex items-center gap-1"><Clock size={12} /> En révision</span>;
      case "rejete":
        return <span className="badge bg-red-100 text-red-700 px-2 py-1 text-xs rounded-full flex items-center gap-1"><AlertCircle size={12} /> Refusé</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-16">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-gray-200/60 pb-6 gap-5">
        <div>
          <h1 className="text-3xl font-black text-[#1A1730]" style={{ fontFamily: "var(--font-syne)" }}>Mes Vidéos</h1>
          <p className="text-gray-500 mt-1">Gérez vos vidéos courtes et attirez plus de clients grâce à un contenu dynamique.</p>
        </div>
        <Link href="/dashboard/videos/upload" className="btn btn-primary no-underline flex items-center gap-2 font-bold px-6 py-3 rounded-xl shadow-md">
          <Plus size={20} /> <span className="hidden sm:inline">Nouvelle vidéo</span>
        </Link>
      </div>

      {/* Statistiques (KPIs) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-6 bg-gradient-to-br from-indigo-50 to-white border border-indigo-100 shadow-sm flex items-center gap-4 rounded-2xl">
          <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center">
            <Users size={28} />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-500">Abonnés Boutique</p>
            <p className="text-3xl font-black text-indigo-900" style={{ fontFamily: "var(--font-syne)" }}>
              {loading ? "..." : stats.abonnés}
            </p>
          </div>
        </div>
        <div className="card p-6 bg-gradient-to-br from-rose-50 to-white border border-rose-100 shadow-sm flex items-center gap-4 rounded-2xl">
          <div className="w-14 h-14 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center">
            <Heart size={28} />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-500">Likes Cumulés</p>
            <p className="text-3xl font-black text-rose-900" style={{ fontFamily: "var(--font-syne)" }}>
              {loading ? "..." : stats.likes}
            </p>
          </div>
        </div>
        <div className="card p-6 bg-gradient-to-br from-emerald-50 to-white border border-emerald-100 shadow-sm flex items-center gap-4 rounded-2xl">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
            <Eye size={28} />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-500">Vues Totales</p>
            <p className="text-3xl font-black text-emerald-900" style={{ fontFamily: "var(--font-syne)" }}>
              {loading ? "..." : stats.vues}
            </p>
          </div>
        </div>
      </div>

      {/* Activité Récente — masquée par défaut, révélée au clic */}
      {!loading && activities.length > 0 && (
        <div>
          <button
            onClick={() => setShowActivity((v) => !v)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-gray-200 shadow-sm text-sm font-bold text-[#1A1730] hover:bg-gray-50 transition-all"
          >
            <Activity size={18} className="text-orange-500" />
            {showActivity ? "Masquer l'activité récente" : `Voir l'activité récente (${activities.length})`}
          </button>

          {showActivity && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm mt-4">
              <div className="flex items-center gap-2 mb-4">
                <Activity size={20} className="text-orange-500" />
                <h2 className="text-xl font-bold text-[#1A1730]">Activité Récente</h2>
              </div>
              <div className="space-y-4">
                {activities.map((act) => {
                  const isSubscriber = act.type === "subscribe" && act.utilisateur_id;
                  const content = (
                    <>
                      <div className="mt-1 w-10 h-10 rounded-full bg-gray-100 flex flex-shrink-0 items-center justify-center">
                        {act.icon}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{act.titre}</p>
                        <p className="text-sm text-gray-600">{act.description}</p>
                        <p className="text-xs text-gray-400 mt-1">{formatDistanceToNow(new Date(act.date), { addSuffix: true, locale: fr })}</p>
                        {isSubscriber && <span className="text-xs text-orange-600 font-semibold mt-0.5 inline-block">Voir le profil →</span>}
                      </div>
                    </>
                  );
                  return isSubscriber ? (
                    <Link key={act.id} href={`/utilisateur/${act.utilisateur_id}`} className="flex items-start gap-4 p-3 hover:bg-orange-50 rounded-xl transition-colors no-underline">
                      {content}
                    </Link>
                  ) : (
                    <div key={act.id} className="flex items-start gap-4 p-3 hover:bg-gray-50 rounded-xl transition-colors">
                      {content}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="animate-pulse bg-gray-100 rounded-3xl aspect-[9/16]" />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="card p-12 text-center flex flex-col items-center justify-center border-dashed border-2 border-gray-200">
          <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
            <Play size={32} className="text-gray-400" />
          </div>
          <h3 className="text-xl font-bold text-[#1A1730] mb-2">Aucune vidéo pour le moment</h3>
          <p className="text-gray-500 mb-6 max-w-md">Commencez à filmer vos produits en format vertical (façon TikTok/Reels) pour booster vos ventes !</p>
          <Link href="/dashboard/videos/upload" className="btn btn-primary no-underline font-bold rounded-xl px-8">
            Créer ma première vidéo
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {videos.map((video) => (
            <div key={video.id} className="group relative rounded-3xl overflow-hidden bg-black aspect-[9/16] shadow-md hover:shadow-xl transition-all cursor-pointer border border-gray-200">
              <video 
                src={video.url_video} 
                className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                preload="metadata"
                muted
                playsInline
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent pointer-events-none" />
              
              <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
                {getStatusBadge(video.statut_moderation)}
                <button className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/60 transition-colors">
                  <MoreVertical size={16} />
                </button>
              </div>

              <div className="absolute bottom-4 left-4 right-4 text-white">
                <div className="flex items-center gap-1.5 text-xs font-semibold mb-2 bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-full w-fit">
                  <Eye size={12} /> {video.vues} vues
                </div>
                <p className="text-sm line-clamp-2 leading-tight font-medium opacity-90">
                  {video.legende || "Sans description"}
                </p>
                <div className="mt-2 text-xs font-bold text-orange-400 bg-orange-500/10 backdrop-blur-md px-2 py-1 rounded-lg inline-block border border-orange-500/20">
                  🔗 Lien : {video.type_lien === "produit" && video.produits ? video.produits.titre : "Ma boutique"}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
