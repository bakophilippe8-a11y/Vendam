"use client";

import { useRef, useEffect, useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle, Share2, Bookmark, Music, Store, Package, X, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { useRouter } from "next/navigation";

type VideoProps = {
  video: {
    id: string;
    url_video: string;
    legende: string;
    type_lien: "produit" | "boutique";
    produit_id: string | null;
    boutiques: {
      id: string;
      nom: string;
      slug: string;
      logo_url: string | null;
    };
    produits?: {
      id: string;
      titre: string;
      prix: number;
    } | null;
  };
  isActive: boolean;
};

export default function VideoPlayer({ video, isActive }: VideoProps) {
  const supabase = createClient();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Ã‰tats d'interactions
  const [userId, setUserId] = useState<string | null>(null);
  const [likesCount, setLikesCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [savesCount, setSavesCount] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [commentsCount, setCommentsCount] = useState(0);
  const [isSubscribed, setIsSubscribed] = useState(false);
  
  // Ã‰tats du panneau de commentaires
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);

  useEffect(() => {
    if (isActive) {
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.play().catch(e => console.log("Auto-play prevented", e));
          setIsPlaying(true);
        }
      }, 150);
    } else {
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
        setIsPlaying(false);
        setShowComments(false);
      }
    }
  }, [isActive]);

  const fetchInteractionData = async () => {
    const { data: userData } = await supabase.auth.getUser();
    const uid = userData?.user?.id || null;
    setUserId(uid);

    // Likes
    const { count: likes } = await supabase.from("video_likes").select("*", { count: "exact", head: true }).eq("video_id", video.id);
    setLikesCount(likes || 0);
    if (uid) {
      const { data: liked } = await supabase.from("video_likes").select("id").eq("video_id", video.id).eq("utilisateur_id", uid).single();
      setIsLiked(!!liked);
    }

    // Saves
    const { count: saves } = await supabase.from("video_enregistrements").select("*", { count: "exact", head: true }).eq("video_id", video.id);
    setSavesCount(saves || 0);
    if (uid) {
      const { data: saved } = await supabase.from("video_enregistrements").select("id").eq("video_id", video.id).eq("utilisateur_id", uid).single();
      setIsSaved(!!saved);
    }

    // Comments count
    const { count: comms } = await supabase.from("video_commentaires").select("*", { count: "exact", head: true }).eq("video_id", video.id);
    setCommentsCount(comms || 0);

    // Subscription
    if (uid && video.boutiques.id) {
      const { data: sub } = await supabase.from("abonnements_boutique").select("id").eq("boutique_id", video.boutiques.id).eq("utilisateur_id", uid).single();
      setIsSubscribed(!!sub);
    }
  };

  useEffect(() => {
    void fetchInteractionData();
  }, [video.id]);

  const handleSubscribe = async (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigating to boutique
    e.stopPropagation();
    if (!userId) return router.push(`/login?redirect=/videos?id=${video.id}`);

    if (isSubscribed) {
      setIsSubscribed(false);
      await supabase.from("abonnements_boutique").delete().eq("boutique_id", video.boutiques.id).eq("utilisateur_id", userId);
    } else {
      setIsSubscribed(true);
      await supabase.from("abonnements_boutique").insert({ boutique_id: video.boutiques.id, utilisateur_id: userId });
    }
  };

  const handleLike = async () => {
    if (!userId) return router.push(`/login?redirect=/videos?id=${video.id}`);
    
    if (isLiked) {
      setIsLiked(false);
      setLikesCount(prev => Math.max(0, prev - 1));
      await supabase.from("video_likes").delete().eq("video_id", video.id).eq("utilisateur_id", userId);
    } else {
      setIsLiked(true);
      setLikesCount(prev => prev + 1);
      await supabase.from("video_likes").insert({ video_id: video.id, utilisateur_id: userId });
    }
  };

  const handleSave = async () => {
    if (!userId) return router.push(`/login?redirect=/videos?id=${video.id}`);
    
    if (isSaved) {
      setIsSaved(false);
      setSavesCount(prev => Math.max(0, prev - 1));
      await supabase.from("video_enregistrements").delete().eq("video_id", video.id).eq("utilisateur_id", userId);
    } else {
      setIsSaved(true);
      setSavesCount(prev => prev + 1);
      await supabase.from("video_enregistrements").insert({ video_id: video.id, utilisateur_id: userId });
    }
  };

  const loadComments = async () => {
    setLoadingComments(true);
    const { data } = await supabase
      .from("video_commentaires")
      .select(`
        id, 
        contenu, 
        created_at, 
        utilisateurs ( nom_complet )
      `)
      .eq("video_id", video.id)
      .order("created_at", { ascending: false });
    
    setComments(data || []);
    setLoadingComments(false);
  };

  const toggleComments = () => {
    if (!showComments) {
      loadComments();
    }
    setShowComments(!showComments);
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return router.push(`/login?redirect=/videos?id=${video.id}`);
    if (!newComment.trim()) return;

    const tempComment = newComment;
    setNewComment("");
    
    const { data: userData } = await supabase.from("utilisateurs").select("nom_complet").eq("id", userId).single();
    
    // Optimistic UI update
    const optimisticComment = {
      id: "temp-" + Date.now(),
      contenu: tempComment,
      created_at: new Date().toISOString(),
      utilisateurs: { nom_complet: userData?.nom_complet || "Moi" }
    };
    setComments([optimisticComment, ...comments]);
    setCommentsCount(prev => prev + 1);

    await supabase.from("video_commentaires").insert({
      video_id: video.id,
      utilisateur_id: userId,
      contenu: tempComment
    });
  };

  const handleShare = async () => {
    const url = window.location.origin + `/videos?id=${video.id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `VidÃ©o de ${video.boutiques.nom}`,
          text: video.legende || "DÃ©couvrez ce produit sur Vendam !",
          url: url,
        });
      } catch (err) {
        console.log("Erreur de partage:", err);
      }
    } else {
      // Fallback
      navigator.clipboard.writeText(url);
      alert("Lien copiÃ© dans le presse-papier !");
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const lienRedirection = video.type_lien === "produit" && video.produits
    ? `/boutique/${video.boutiques.slug}/produit/${video.produits.id}`
    : `/boutique/${video.boutiques.slug}`;

  return (
    <div className="relative w-full h-screen bg-black snap-start snap-always overflow-hidden flex items-center justify-center">
      {/* Video Element */}
      <video
        ref={videoRef}
        src={video.url_video}
        className="w-full h-full object-cover"
        loop
        playsInline
        onClick={togglePlay}
      />

      {/* Play/Pause overlay */}
      {!isPlaying && (
        <div 
          className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none"
        >
          <div className="w-16 h-16 bg-white/30 backdrop-blur-md rounded-full flex items-center justify-center">
            <div className="w-0 h-0 border-t-[10px] border-t-transparent border-l-[16px] border-l-white border-b-[10px] border-b-transparent ml-1" />
          </div>
        </div>
      )}

      {/* Gradient Overlay for text readability */}
      <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />

      {/* Bottom Info Section (Left) */}
      <div className="absolute bottom-6 left-4 right-16 z-10 flex flex-col gap-3 transition-all duration-300" style={{ transform: showComments ? 'translateY(-40vh)' : 'translateY(0)' }}>
        {/* Vendeur Info */}
        <Link href={`/boutique/${video.boutiques.slug}`} className="flex items-center gap-2 text-white no-underline w-fit">
          <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden border border-white/50">
            {video.boutiques.logo_url ? (
              <img loading="lazy" decoding="async" src={video.boutiques.logo_url} alt={video.boutiques.nom} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center">
                <Store size={16} className="text-white" />
              </div>
            )}
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-lg drop-shadow-md">{video.boutiques.nom}</span>
          </div>
        </Link>
        <div className="pointer-events-auto w-fit">
          <button 
            onClick={handleSubscribe}
            className={`px-4 py-1.5 rounded-full text-sm font-bold shadow-md transition-transform active:scale-95 ${
              isSubscribed ? "bg-white/20 text-white border border-white/40" : "bg-orange-500 text-white"
            }`}
          >
            {isSubscribed ? "AbonnÃ©" : "S'abonner"}
          </button>
        </div>

        {/* LÃ©gende */}
        {video.legende && (
          <p className="text-white text-sm drop-shadow-md line-clamp-3">
            {video.legende}
          </p>
        )}

        {/* Music ticker */}
        <div className="flex items-center gap-2 text-white/80 text-xs mt-1">
          <Music size={12} className="animate-spin-slow" />
          <span>Son original - {video.boutiques.nom}</span>
        </div>

        {/* Bouton Redirection */}
        <div className="mt-2 pointer-events-auto">
          <Link 
            href={lienRedirection}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-bold py-2.5 px-5 rounded-full shadow-lg transition-transform active:scale-95 no-underline text-sm border border-orange-400/30"
          >
            {video.type_lien === "produit" ? <Package size={16} /> : <Store size={16} />}
            {video.type_lien === "produit" ? "Voir le produit" : "Visiter la boutique"}
          </Link>
        </div>
      </div>

      {/* Interaction Column (Right) */}
      <div className="absolute bottom-6 right-2 z-10 flex flex-col items-center gap-5 transition-all duration-300" style={{ transform: showComments ? 'translateY(-40vh)' : 'translateY(0)' }}>
        
        {/* LIKE */}
        <button 
          onClick={handleLike} 
          className="flex flex-col items-center gap-1 text-white hover:scale-110 transition-transform active:scale-95 pointer-events-auto"
        >
          <div className="w-12 h-12 bg-black/20 backdrop-blur-sm rounded-full flex items-center justify-center">
            <Heart size={26} className={isLiked ? "fill-red-500 text-red-500" : "fill-transparent text-white"} />
          </div>
          <span className="text-xs font-semibold drop-shadow-md text-white/90">{likesCount}</span>
        </button>

        {/* COMMENTAIRES */}
        <button 
          onClick={toggleComments}
          className="flex flex-col items-center gap-1 text-white hover:scale-110 transition-transform active:scale-95 pointer-events-auto"
        >
          <div className="w-12 h-12 bg-black/20 backdrop-blur-sm rounded-full flex items-center justify-center">
            <MessageCircle size={26} className="fill-transparent text-white" />
          </div>
          <span className="text-xs font-semibold drop-shadow-md text-white/90">{commentsCount}</span>
        </button>

        {/* ENREGISTRER */}
        <button 
          onClick={handleSave} 
          className="flex flex-col items-center gap-1 text-white hover:scale-110 transition-transform active:scale-95 pointer-events-auto"
        >
          <div className="w-12 h-12 bg-black/20 backdrop-blur-sm rounded-full flex items-center justify-center">
            <Bookmark size={26} className={isSaved ? "fill-yellow-400 text-yellow-400" : "fill-transparent text-white"} />
          </div>
          <span className="text-xs font-semibold drop-shadow-md text-white/90">{savesCount}</span>
        </button>

        {/* PARTAGER */}
        <button 
          onClick={handleShare}
          className="flex flex-col items-center gap-1 text-white hover:scale-110 transition-transform active:scale-95 pointer-events-auto"
        >
          <div className="w-12 h-12 bg-black/20 backdrop-blur-sm rounded-full flex items-center justify-center">
            <Share2 size={26} className="fill-transparent text-white" />
          </div>
          <span className="text-xs font-semibold drop-shadow-md text-white/90">Partager</span>
        </button>
        
        {/* Animated Audio Disk */}
        <div className="mt-4 w-12 h-12 rounded-full border-2 border-gray-600 bg-[#222] flex items-center justify-center animate-[spin_4s_linear_infinite] shadow-lg pointer-events-none">
          <div className="w-8 h-8 rounded-full overflow-hidden">
             {video.boutiques.logo_url ? (
              <img loading="lazy" decoding="async" src={video.boutiques.logo_url} alt="audio" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-gray-700 to-gray-900" />
            )}
          </div>
        </div>
      </div>

      {/* Panneau de Commentaires (BottomSheet) */}
      <div 
        className={`absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl transition-transform duration-300 z-50 flex flex-col pointer-events-auto ${showComments ? 'translate-y-0' : 'translate-y-full'}`}
        style={{ height: '60vh' }}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h3 className="font-bold text-gray-900">{commentsCount} Commentaires</h3>
          <button onClick={() => setShowComments(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loadingComments ? (
            <div className="text-center text-gray-500 text-sm py-4">Chargement des commentaires...</div>
          ) : comments.length === 0 ? (
            <div className="text-center text-gray-500 text-sm py-8">Soyez le premier Ã  commenter !</div>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-gray-200 flex-shrink-0 flex items-center justify-center font-bold text-gray-500 text-xs">
                  {comment.utilisateurs?.nom_complet?.[0]?.toUpperCase() || "?"}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-gray-900">{comment.utilisateurs?.nom_complet || "Utilisateur"}</span>
                    <span className="text-xs text-gray-400">{formatDistanceToNow(new Date(comment.created_at), { addSuffix: true, locale: fr })}</span>
                  </div>
                  <p className="text-sm text-gray-700 mt-0.5">{comment.contenu}</p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Formulaire de commentaire */}
        <form onSubmit={submitComment} className="p-3 border-t border-gray-100 bg-gray-50 flex gap-2">
          <input
            type="text"
            placeholder={userId ? "Ajouter un commentaire..." : "Connectez-vous pour commenter"}
            disabled={!userId}
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            className="flex-1 bg-white border border-gray-200 rounded-full px-4 py-2 text-sm focus:outline-none focus:border-orange-500"
          />
          <button 
            type="submit" 
            disabled={!userId || !newComment.trim()}
            className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center text-white disabled:opacity-50 transition-colors"
          >
            <Send size={16} className="ml-1" />
          </button>
        </form>
      </div>

      {/* Overlay sombre quand les commentaires sont ouverts */}
      {showComments && (
        <div 
          className="absolute inset-0 bg-black/40 z-40"
          onClick={() => setShowComments(false)}
        />
      )}
    </div>
  );
}
