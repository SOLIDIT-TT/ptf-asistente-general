import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";
 
const withSerwist = withSerwistInit({
  // Dónde escribiremos nuestro código del Service Worker
  swSrc: "app/sw.ts", 
  // Dónde lo compilará Next.js para que el navegador lo lea
  swDest: "public/sw.js",
  // Desactiva la PWA en desarrollo para evitar problemas de caché
  disable: process.env.NODE_ENV === "development",
  
});
 
const nextConfig: NextConfig = {
  // Empaqueta solo lo necesario para correr en producción — imágenes de
  // Docker mucho más chicas que con el output default de Next.js.
  output: 'standalone',
  turbopack: {},
  allowedDevOrigins: ['192.168.100.2'],
};
 
export default withSerwist(nextConfig);