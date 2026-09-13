"use client";

import { useState } from "react";
import { MessageSquare, Search, Send, User, CheckCircle2 } from "lucide-react";

export default function MessagesPage() {
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [messageText, setMessageText] = useState("");
  const [messages, setMessages] = useState<{ id: string; sender: string; initials: string; text: string; time: string }[]>([]);
  const [conversations, setConversations] = useState<{ id: string; nom: string; dernierMsg: string; heure: string; nonLu: boolean }[]>([]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || !activeChat) return;
    const newMsg = {
      id: Date.now().toString(),
      sender: "seller",
      initials: "V",
      text: messageText,
      time: new Date().toLocaleTimeString("fr-BF", { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages((prev) => [...prev, newMsg]);
    setMessageText("");
  };

  return (
    <div className="space-y-12 max-w-7xl w-full mx-auto pb-16">
      {/* Header */}
      <div className="border-b border-gray-200/60 pb-8">
        <h1 style={{ fontFamily: "var(--font-syne)" }} className="text-3xl md:text-4xl font-extrabold text-[#1A1730] tracking-tight">
          Messagerie Client
        </h1>
        <p className="text-gray-500 text-base md:text-lg mt-2">
          Échangez en temps réel avec vos futurs clients pour répondre à leurs interrogations et finaliser vos ventes.
        </p>
      </div>

      {conversations.length === 0 ? (
        <div className="card border border-gray-200/80 shadow-sm p-12 md:p-20 text-center max-w-3xl mx-auto rounded-3xl bg-white">
          <div className="w-20 h-20 rounded-3xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto mb-6 shadow-sm border border-orange-100">
            <MessageSquare size={40} />
          </div>
          <h2 style={{ fontFamily: "var(--font-syne)" }} className="text-2xl md:text-3xl font-bold text-[#1A1730] mb-3">
            Aucun message client pour l&apos;instant
          </h2>
          <p className="text-gray-500 text-base md:text-lg leading-relaxed max-w-xl mx-auto mb-8">
            Votre boîte de réception est actuellement vierge. Au fur et à mesure que les visiteurs découvriront votre boutique et vous poseront des questions sur la disponibilité ou la livraison, vos discussions s&apos;afficheront ici en temps réel !
          </p>
          <div className="flex justify-center">
            <span className="badge bg-gray-100 text-gray-600 font-semibold px-4 py-2 rounded-full text-xs">
              🔒 100% sécurisé & connecté à votre catalogue
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 card overflow-hidden border border-gray-200/80 shadow-sm min-h-[550px]">
          {/* Liste des contacts */}
          <div className="border-r border-gray-200/80 bg-gray-50/50 flex flex-col">
            <div className="p-4 border-b border-gray-200/60">
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="Rechercher une conversation..." 
                  className="input pl-10 py-2.5 text-sm w-full bg-white border-gray-200"
                />
              </div>
            </div>

            <div className="divide-y divide-gray-100 flex-1 overflow-y-auto">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setActiveChat(conv.id)}
                  className={`w-full p-4 text-left flex items-start gap-3.5 transition-colors hover:bg-white cursor-pointer ${
                    activeChat === conv.id ? "bg-white border-l-4 border-l-[#E8541A] shadow-sm" : ""
                  }`}
                >
                  <div className="w-11 h-11 rounded-full bg-orange-100 text-orange-700 font-bold flex items-center justify-center flex-shrink-0 text-base">
                    {conv.nom[0]}
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-sm text-[#1A1730] truncate">{conv.nom}</span>
                      <span className="text-xs text-gray-400">{conv.heure}</span>
                    </div>
                    <p className="text-xs text-gray-600 truncate">{conv.dernierMsg}</p>
                  </div>
                  {conv.nonLu && <span className="w-2.5 h-2.5 rounded-full bg-[#E8541A] flex-shrink-0 mt-2" />}
                </button>
              ))}
            </div>
          </div>

          {/* Fenêtre de discussion */}
          <div className="md:col-span-2 flex flex-col bg-white">
            {activeChat && (
              <>
                <div className="p-5 border-b border-gray-100 flex items-center gap-3.5 bg-gray-50/20">
                  <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-700 font-bold flex items-center justify-center text-base">
                    💬
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-[#1A1730]">Client En Ligne</h3>
                    <span className="text-xs text-green-600 font-semibold flex items-center gap-1">
                      ● En ligne
                    </span>
                  </div>
                </div>

                <div className="flex-1 p-6 space-y-4 overflow-y-auto bg-slate-50/30">
                  {messages.map((msg) => (
                    <div key={msg.id} className={`flex gap-3 max-w-[80%] ${msg.sender === "seller" ? "ml-auto flex-row-reverse" : ""}`}>
                      <div className={`w-8 h-8 rounded-full font-bold flex items-center justify-center flex-shrink-0 text-xs ${
                        msg.sender === "seller" ? "bg-[#1A1730] text-white" : "bg-orange-100 text-orange-700"
                      }`}>
                        {msg.initials}
                      </div>
                      <div className={`p-4 rounded-2xl shadow-sm text-sm ${
                        msg.sender === "seller" 
                          ? "rounded-tr-none bg-orange-50/80 border border-orange-100 text-[#1A1730]" 
                          : "rounded-tl-none bg-white border border-gray-200/80 text-[#1A1730]"
                      }`}>
                        <p className="leading-relaxed">{msg.text}</p>
                        <span className={`text-[10px] block mt-1 text-right ${msg.sender === "seller" ? "text-orange-600/60" : "text-gray-400"}`}>{msg.time}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="px-4 pt-3 border-t border-gray-100 bg-white">
                  <p className="text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wider">Réponses rapides</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      "Bonjour ! Merci de votre intérêt 😊",
                      "Le produit est disponible ✅",
                      "Livraison sous 24–48h 🚚",
                      "Commandez directement sur notre boutique 🛒",
                      "Paiement Mobile Money accepté 💳",
                      "Je reviens vers vous très vite ⏳",
                    ].map((reply) => (
                      <button
                        key={reply}
                        type="button"
                        onClick={() => setMessageText(reply)}
                        className="text-xs px-3 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-orange-700 font-medium hover:bg-orange-100 transition-colors cursor-pointer"
                      >
                        {reply}
                      </button>
                    ))}
                  </div>
                </div>
                <form onSubmit={handleSend} className="p-4 flex items-center gap-3 bg-white">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Écrivez votre réponse ici..."
                    className="input flex-1 py-3 bg-gray-50 border-gray-200 rounded-xl text-sm"
                  />
                  <button type="submit" className="btn btn-primary px-5 py-3 rounded-xl shadow-md font-semibold active:scale-95 transition-all cursor-pointer">
                    <Send size={18} />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
