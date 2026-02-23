# API Laboral — Frontend

**Software de Gestión Laboral Interna** desarrollado con Next.js 15 y TypeScript. Forma parte de un sistema full-stack para la gestión de nóminas, distribuciones de personal en proyectos y análisis de costes laborales por empresa.

> Este repositorio contiene únicamente el **frontend**. El backend se desarrolló en **NestJS** y se comunica con esta aplicación a través de una API REST con autenticación JWT.

---

## Tabla de contenidos

- [Descripción general](#descripción-general)
- [Características principales](#características-principales)
- [Stack tecnológico](#stack-tecnológico)
- [Arquitectura del proyecto](#arquitectura-del-proyecto)
- [Instalación y puesta en marcha](#instalación-y-puesta-en-marcha)
- [Variables de entorno](#variables-de-entorno)
- [Scripts disponibles](#scripts-disponibles)
- [Estructura de carpetas](#estructura-de-carpetas)

---

## Descripción general

API Laboral es una aplicación web privada de gestión interna que permite:

- Registrar y consultar datos de nóminas de empleados (devengado, aportación, horas, empresa...).
- Gestionar la distribución del personal en distintos proyectos con porcentajes de dedicación.
- Realizar búsquedas avanzadas con múltiples filtros y visualizar los resultados desglosados por perfil, mes y proyecto.
- Importar datos masivamente desde archivos Excel.
- Controlar el acceso mediante roles (`admin` / `user`), restringiendo las operaciones de escritura a administradores.

---

## Características principales

### Análisis y cálculos
- **Búsqueda avanzada**: filtra registros por rango de fechas, perfiles, proyectos, empresa y tipo de contratación. Los resultados se muestran desglosados por perfil → mes → proyecto con totales acumulados.
- **Horas libres**: calcula el porcentaje de capacidad no asignada de un perfil en un periodo concreto.
- **Listado de registros**: tabla paginada de todos los registros laborales con acceso al detalle individual.

### Gestión de datos (CRUD completo)
- **Perfiles**: empleados con nombre y documento de identidad (DNI / NIE / Pasaporte).
- **Proyectos**: catálogo de proyectos disponibles para la asignación de personal.
- **Distribuciones**: asignación de un perfil a un proyecto en un periodo con un porcentaje de dedicación y estado (antiguo / nuevo).
- **Importación Excel**: carga masiva de registros de nómina a partir de hojas de cálculo `.xls` / `.xlsx`.

### Autenticación y seguridad
- Login con email y contraseña contra la API de NestJS.
- Sesiones gestionadas con **NextAuth.js** (estrategia JWT).
- **Refresco automático de token**: el frontend detecta la expiración inminente del access token y lo renueva de forma transparente usando el refresh token, sin interrumpir la sesión del usuario.
- Control de permisos basado en roles mediante hooks (`usePermissions`) y componentes de guarda (`CanEdit`, `CanCreate`, `CanDelete`, `OnlyAdmin`).

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Framework | [Next.js 15](https://nextjs.org/) (App Router) |
| Lenguaje | TypeScript 5 |
| Estilos | Tailwind CSS 3 |
| Autenticación | NextAuth.js 4 |
| Gráficas | Recharts 3 |
| Iconos | Lucide React |
| Notificaciones | React Hot Toast |
| Runtime | React 19 |

---

## Arquitectura del proyecto

La aplicación sigue una arquitectura en capas clara dentro del App Router de Next.js:

```
src/app/
├── api/auth/          → Endpoint de NextAuth (manejo de JWT + refresh automático)
├── auth/login/        → Página pública de inicio de sesión
├── (dashboard)/       → Route group protegida con layout compartido
│   └── gestion/       → Módulos funcionales (búsqueda, registros, perfiles, proyectos, distribuciones, importar)
├── components/        → Componentes reutilizables (Layout, Auth guards, Pagination...)
├── hooks/             → usePermissions — acceso al rol del usuario
├── lib/               → api.ts — cliente HTTP genérico con soporte para JWT
├── services/          → Una capa de servicio por entidad (registros, perfiles, proyectos, distribuciones, cálculos, importación)
└── types/             → Interfaces TypeScript de todas las entidades del dominio
```

**Flujo de autenticación:**

1. El usuario introduce sus credenciales en el formulario de login.
2. NextAuth llama al endpoint `/auth/login` del backend de NestJS.
3. El backend devuelve `access_token`, `refresh_token` y `expires_in`.
4. El token se almacena en la sesión JWT de NextAuth.
5. Antes de cada petición, si el token está a menos de 5 minutos de expirar, el frontend lo renueva automáticamente llamando a `/auth/refresh`.

---

## Instalación y puesta en marcha

### Requisitos previos

- Node.js 18+
- El backend de NestJS ejecutándose (por defecto en `http://localhost:3000`)

### Pasos

```bash
# 1. Clonar el repositorio
git clone https://github.com/tu-usuario/api-laboral-front.git
cd api-laboral-front

# 2. Instalar dependencias
npm install

# 3. Configurar las variables de entorno
cp .env.local.example .env.local
# Editar .env.local con los valores correctos

# 4. Iniciar el servidor de desarrollo (puerto 3001)
npm run dev
```

Abrir [http://localhost:3001](http://localhost:3001) en el navegador.

---

## Variables de entorno

Crear un archivo `.env.local` en la raíz del proyecto con las siguientes variables:

```env
# URL del backend NestJS (sin barra final)
NESTJS_API_URL=http://localhost:3000

# URL pública de la API accesible desde el navegador
NEXT_PUBLIC_API_URL=http://localhost:3000

# Secreto para firmar las sesiones de NextAuth (cualquier cadena larga y aleatoria)
NEXTAUTH_SECRET=tu_secreto_aqui

# URL base de la aplicación Next.js
NEXTAUTH_URL=http://localhost:3001
```

---

## Scripts disponibles

```bash
npm run dev      # Servidor de desarrollo en http://localhost:3001
npm run build    # Compilación para producción
npm run start    # Servidor de producción
npm run lint     # Análisis estático con ESLint
```

---

## Estructura de carpetas

```
api-laboral-front/
├── public/                     → Recursos estáticos (favicon, imágenes)
├── src/
│   └── app/
│       ├── (dashboard)/
│       │   └── gestion/
│       │       ├── busqueda-avanzada/  → Búsqueda con filtros + horas libres
│       │       ├── registros/          → Listado y detalle de registros
│       │       ├── perfiles/           → CRUD de perfiles de empleados
│       │       ├── proyectos/          → CRUD de proyectos
│       │       ├── distribuciones/     → CRUD de distribuciones
│       │       └── importar/           → Importación masiva desde Excel
│       ├── api/auth/[...nextauth]/     → Handler de NextAuth
│       ├── auth/login/                 → Página de login
│       ├── components/
│       │   ├── Auth/                   → CanEdit, CanCreate, CanDelete, SessionRefresher
│       │   ├── Common/                 → Pagination
│       │   └── Layout/                 → DashboardLayout, Sidebar
│       ├── hooks/                      → usePermissions
│       ├── lib/                        → api.ts (cliente HTTP)
│       ├── services/                   → Capa de servicios por entidad
│       └── types/                      → Interfaces TypeScript del dominio
├── .env.local                          → Variables de entorno (no incluido en el repo)
├── next.config.ts
├── tailwind.config.js
└── tsconfig.json
```
