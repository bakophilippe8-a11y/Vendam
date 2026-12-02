import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vendam — La marketplace des entrepreneurs africains",
    short_name: "Vendam",
    description: "Créez votre boutique, vendez en ligne au Burkina Faso et en Afrique de l'Ouest.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAFAF7",
    theme_color: "#E8541A",
    lang: "fr",
    icons: [
      { src: "/favicon.ico", sizes: "any", type: "image/x-icon" },
    ],
  };
}
