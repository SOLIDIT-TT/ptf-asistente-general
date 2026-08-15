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

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Tus otras configuraciones aquí
  turbopack: {},
  allowedDevOrigins: ['192.168.100.2'],

};

export default withSerwist(nextConfig);