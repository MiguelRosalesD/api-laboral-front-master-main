// api-laboral-front/next-auth.d.ts

import NextAuth, { DefaultSession } from "next-auth";
import { JWT } from "next-auth/jwt";

declare module "next-auth" {
  
  // Extiende la interfaz de Sesión
  interface Session {
    user: {
      id: string;
      role: string;
      nombre: string;
    } & DefaultSession["user"];
    backend_tokens?: {
      access_token: string;
      refresh_token: string;
      expires_in: number;
    };
  }

  
  // Extiende la interfaz de Usuario (el objeto que viene del backend)
  interface User {
    id: string;
    role: string;
    nombre: string;
    access_token: string;
    refresh_token: string;
    expires_in: number;
  }
}

declare module "next-auth/jwt" {
  
  // Extiende la interfaz de JWT
  interface JWT {
    id: string;
    role: string;
    nombre: string;
    backend_tokens?: {
      access_token: string;
      refresh_token: string;
      expires_in: number;
    };
  }
}