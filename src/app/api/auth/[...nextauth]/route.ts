import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { Session } from "next-auth";
import { JWT } from "next-auth/jwt";

const NESTJS_API_URL = process.env.NESTJS_API_URL || "http://localhost:3000";

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credenciales",
      credentials: {
        email: { label: "Email", type: "text", placeholder: "usuario@ejemplo.com" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const loginUrl = `${NESTJS_API_URL}/auth/login`;

        try {
          const res = await fetch(loginUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: credentials.email, password: credentials.password }),
          });

          const data = await res.json();
          
          if (!res.ok || !data) {
            console.error('❌ Error en login:', data);
            return null;
          }

          console.log('✅ Login exitoso, expires_in recibido:', data.backend_tokens.expires_in, 'segundos');
          
          return {
            id: data.user.id,
            email: data.user.email,
            nombre: data.user.nombre,
            role: data.user.role,
            access_token: data.backend_tokens.access_token,
            refresh_token: data.backend_tokens.refresh_token,
            // Convertir expires_in (segundos) a timestamp absoluto en milisegundos
            expires_in: Date.now() + (data.backend_tokens.expires_in * 1000),
          };
        } catch (error) {
          console.error('❌ Error en authorize:', error);
          return null;
        }
      },
    }),
  ],

  session: { 
    strategy: "jwt" as const,
    maxAge: 30 * 24 * 60 * 60, // 30 días (debe ser mayor que el refresh token del backend)
  },

  callbacks: {
    // token puede venir sin 'user' cuando ya existe sesión
    async jwt({ token, user }: { token: JWT; user?: any }) {
      // Si es login inicial (user presente), asignar datos
      if (user) {
        console.log('🔑 Nuevo login, expires_in:', new Date(user.expires_in).toLocaleString());
        token.id = user.id;
        token.email = user.email;
        token.role = user.role;
        token.nombre = user.nombre;
        token.backend_tokens = {
          access_token: user.access_token,
          refresh_token: user.refresh_token,
          expires_in: user.expires_in,
        };
        return token;
      }

      // Si no hay backend_tokens, algo está mal
      if (!token.backend_tokens) {
        console.error('❌ No hay backend_tokens en el token JWT');
        return null;
      }

      // Verificar si necesita refresh automático (con margen de 5 minutos)
      const now = Date.now();
      const expiresAt = token.backend_tokens.expires_in;
      const timeUntilExpiry = expiresAt - now;
      const fiveMinutes = 5 * 60 * 1000;

      // Log para debug (solo cada 10 verificaciones aprox)
      if (Math.random() < 0.1) {
        console.log('⏰ Token expira en:', Math.round(timeUntilExpiry / 1000 / 60), 'minutos');
      }

      if (timeUntilExpiry < fiveMinutes) {
        console.log('🔄 Token está por expirar o ya expiró, intentando refresh...');
        try {
          const res = await fetch(`${NESTJS_API_URL}/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refresh_token: token.backend_tokens.refresh_token }),
          });
          
          if (!res.ok) {
            console.error('❌ Error al refrescar token, status:', res.status);
            const errorData = await res.json().catch(() => ({}));
            console.error('❌ Error data:', errorData);
            throw new Error('No se pudo refrescar el token');
          }
          
          const data = await res.json();
          console.log('✅ Token refrescado exitosamente, nuevo expires_in:', data.expires_in, 'segundos');
          
          // Actualizar tokens (el backend puede devolver nuevo refresh_token o no)
          token.backend_tokens = {
            access_token: data.access_token,
            refresh_token: data.refresh_token || token.backend_tokens.refresh_token,
            expires_in: Date.now() + (data.expires_in * 1000),
          };
          
          console.log('✅ Nuevo token expira en:', new Date(token.backend_tokens.expires_in).toLocaleString());
        } catch (error) {
          console.error('❌ Error refrescando token:', error);
          // Importante: retornar null para forzar re-login
          return null;
        }
      }

      return token;
    },

    async session({ session, token }: { session: Session & any; token: JWT & any }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.nombre = token.nombre as string;
        session.backend_tokens = token.backend_tokens;
      }
      return session;
    },
  },

  pages: { 
    signIn: "/auth/login",
    signOut: "/auth/login"
  },
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
