"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import VideoPlayer from "@/components/video/VideoPlayer";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";

export default function VideosFeedPage() {
  const supabase = createClient();
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);
  
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchPublicVideos = async () => {
    try {
      setLoading(true);
      
      // Parse URL pour voir s'il y a un ID de vidéo demandé
      const urlParams = new URLSearchParams(window.location.search);
      const requestedVideoId = urlParams.get('id');

      // Fetch only valid videos, in random or latest order
      const { data, error } = await supabase
        .from("videos")
        .select(`
          id,
          url_video,
          legende,
          type_lien,
          produit_id,
          created_at,
          boutiques (
            nom,
            slug,
            logo_url,
            id
          ),
          produits (
            id,
            titre,
            prix
          )
        `)
        .eq("statut_moderation", "valide")
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      
      const fetchedVideos = data || [];
      
      // Si une vidéo spécifique est demandée, on s'assure qu'elle est en premier
      if (requestedVideoId && fetchedVideos.length > 0) {
        const videoIndex = fetchedVideos.findIndex(v => v.id === requestedVideoId);
        if (videoIndex > 0) {
          // Déplacer la vidéo au début
          const video = fetchedVideos.splice(videoIndex, 1)[0];
          fetchedVideos.unshift(video);
        } else if (videoIndex === -1) {
          // La vidéo n'est pas dans les 20 premières, on la fetch spécifiquement
          const { data: specificVideo } = await supabase
            .from("videos")
            .select(`
              id,
              url_video,
              legende,
              type_lien,
              produit_id,
              created_at,
              boutiques (
                nom,
                slug,
                logo_url,
                id
              ),
              produits (
                id,
                titre,
                prix
              )
            `)
            .eq("id", requestedVideoId)
            .single();
            
          if (specificVideo) {
            fetchedVideos.unshift(specificVideo);
          }
        }
      }
      
      setVideos(fetchedVideos);
    } catch (err) {
      console.error("Erreur de récupération des vidéos:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchPublicVideos();
  }, []);

  // Intersection Observer for detecting which video is on screen
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = Number(entry.target.getAttribute("data-index"));
            setActiveVideoIndex(index);
          }
        });
      },
      {
        root: container,
        threshold: 0.6, // Trigger when 60% of the video is visible
      }
    );

    const videoElements = container.querySelectorAll(".video-container");
    videoElements.forEach((el) => observer.observe(el));

    return () => {
      videoElements.forEach((el) => observer.unobserve(el));
    };
  }, [videos]);

  if (loading) {
    return (
      <div className="w-full h-screen bg-black flex flex-col items-center justify-center text-white">
        <Loader2 size={48} className="animate-spin text-orange-500 mb-4" />
        <p className="font-bold" style={{ fontFamily: "var(--font-syne)" }}>Chargement du fil Vendam...</p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen bg-black sm:bg-gray-900 overflow-hidden">
      
      {/* Floating Header */}
      <div className="absolute top-0 left-0 right-0 p-4 z-50 flex items-center justify-between pointer-events-none">
        <Link 
          href="/" 
          className="w-10 h-10 bg-black/30 backdrop-blur-md rounded-full flex items-center justify-center text-white hover:bg-black/50 transition-colors pointer-events-auto shadow-sm border border-white/10"
        >
          <ArrowLeft size={20} />
        </Link>
        <div className="flex gap-4 drop-shadow-md">
          <span className="text-white font-bold text-lg opacity-60">Abonnements</span>
          <span className="text-white font-bold text-lg" style={{ fontFamily: "var(--font-syne)" }}>Pour Toi</span>
        </div>
        <div className="w-10 h-10" /> {/* Spacer */}
      </div>

      {videos.length === 0 ? (
        <div className="w-full h-full flex flex-col items-center justify-center text-white px-6 text-center">
          <div className="w-24 h-24 bg-white/10 rounded-full flex items-center justify-center mb-6">
            <span className="text-4xl">🎬</span>
          </div>
          <h2 className="text-2xl font-black mb-2" style={{ fontFamily: "var(--font-syne)" }}>Aucune vidéo</h2>
          <p className="text-gray-400 max-w-sm">Les créateurs n'ont pas encore publié de vidéos. Revenez très bientôt pour découvrir leurs nouveautés !</p>
          <Link href="/" className="mt-8 px-6 py-3 bg-white text-black font-bold rounded-full">
            Retour à l'accueil
          </Link>
        </div>
      ) : (
        /* Vertical Scroll Container */
        <div 
          ref={containerRef}
          className="w-full h-full max-w-[500px] mx-auto sm:border-x sm:border-white/10 bg-black overflow-y-scroll snap-y snap-mandatory scroll-smooth no-scrollbar"
        >
          {videos.map((video, index) => (
            <div 
              key={video.id} 
              className="video-container" 
              data-index={index}
            >
              <VideoPlayer 
                video={video} 
                isActive={index === activeVideoIndex} 
              />
            </div>
          ))}
        </div>
      )}
      
      <style dangerouslySetInnerHTML={{__html: `
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}} />
    </div>
  );
}
