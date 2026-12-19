# Vinttea 🍿📱

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.0.0-green.svg)](https://nodejs.org/)
[![WXT](https://img.shields.io/badge/Framework-WXT%20MV3-purple.svg)](https://wxt.dev/)
[![Preact](https://img.shields.io/badge/PWA-Preact%20%2B%20Vite-673ab8.svg)](https://preactjs.com/)

> Control remoto de plataformas de streaming para PC desde el celular a través de la red WiFi local, con latencia inferior a 100 ms y sin depender de servidores externos.

**Vinttea** convierte tu teléfono en un control remoto dedicado para el navegador de tu computadora. Nació para resolver una incomodidad cotidiana —controlar series, películas o música desde la cama o el sillón sin tocar el teclado ni el mouse— combinando una extensión de navegador Manifest V3, un servidor local en Node.js, una PWA móvil instalable y un lanzador nativo para Windows.

---

## 📑 Tabla de Contenidos

- [Características Principales](#-características-principales)
- [Decisiones Técnicas Destacadas](#-decisiones-técnicas-destacadas)
- [Arquitectura](#-arquitectura)
- [Estructura del Monorepo](#-estructura-del-monorepo)
- [Plataformas Soportadas](#-plataformas-soportadas)
- [Requisitos Previos](#-requisitos-previos)
- [Instalación y Puesta en Marcha](#-instalación-y-puesta-en-marcha)
- [Guía de Pruebas](#-guía-de-pruebas)
- [Solución de Problemas (FAQ)](#-solución-de-problemas-faq)
- [Roadmap](#-roadmap)
- [Licencia](#-licencia)

---

## ✨ Características Principales

- **Control de reproducción en tiempo real:** Play/Pausa, saltos de ±10 segundos, barra de progreso sincronizada, cambio de episodio (Anterior/Siguiente), botón inteligente de *Omitir intro/resumen* y pantalla completa.
- **Control del sistema desde el celular:** Ajuste de volumen del reproductor, volumen maestro de Windows (con *mute* y pasos rápidos), ocultamiento del cursor en la PC y apagado remoto con temporizador de seguridad.
- **PWA instalable y controles en pantalla de bloqueo:** La interfaz móvil puede instalarse en la pantalla de inicio (`manifest.webmanifest` + íconos PNG) y permite controlar la reproducción desde las notificaciones o la pantalla de bloqueo del teléfono.
- **Notificaciones personalizables:** Selector integrado para elegir si los botones secundarios de la notificación muestran *Episodios*, *±10 segundos* o *Ambos*.
- **Alertas de batería (PC y celular):** Monitoreo configurable con umbrales personalizados para evitar que la laptop se apague en mitad de una reproducción.
- **Emparejamiento instantáneo:** Escaneo de código QR generado en la interfaz de escritorio o en la terminal, conectado directamente por IP local.
- **Interfaz adaptativa y detalles visuales:** Tema oscuro pensado para uso nocturno, respuesta háptica (`Vibration API`) y temas dinámicos según la plataforma o serie en reproducción (incluidos *easter eggs* visuales como el aura Super Saiyajin).

---

## 🧠 Decisiones Técnicas Destacadas

- **Comunicación local de baja latencia:** Toda la mensajería viaja por WebSockets dentro de la red LAN mediante un protocolo tipado en `@vinttea/shared`, evitando demoras o dependencias de la nube. Si el socket entra en reposo mientras el teléfono está bloqueado, los comandos se encolan y se despachan automáticamente al reconectar.
- **Patrón Adaptador extensible (`SiteAdapter`):** Cada servicio de streaming encapsula sus selectores y particularidades (DOM, controles de salto, detección de carátula y episodios) detrás de una interfaz común, con un adaptador genérico HTML5 como respaldo.
- **Persistencia en segundo plano para móviles (`MediaSession API`):** Los navegadores móviles suspenden las pestañas en segundo plano cuando no detectan audio activo. Para garantizar controles confiables desde la pantalla de bloqueo en distintos dispositivos, el remoto implementa un motor *keep-alive* escalonado (audio PCM sub-audible de 20 Hz, respaldo en *data URI* y fallback con *Web Audio API*) junto con actualizaciones optimistas de la barra de progreso (`setPositionState`) al realizar *seek*.
- **Resiliencia en Manifest V3:** El *Service Worker* de la extensión mantiene la conexión viva mediante *heartbeat* (`ping/pong`) y reconexión automática frente a reinicios del servidor o suspensiones del navegador.

---

## 🏛️ Arquitectura

```text
Celular (PWA Preact + MediaSession) ◄── WebSocket (LAN) ──► Servidor Local (Fastify + ws)
                                                                      │   ▲
                                                      WebSocket / IPC │   │ Volumen / Apagado PC
                                                                      ▼   ▼
                                                       Extensión PC (WXT Manifest V3)
                                                                      │
                                                               Content Script
                                                                      │
                                                     SiteAdapter (YT / CR / NF / PV / MP / HTML5)
                                                                      │
                                                             Elemento <video> DOM
```

---

## 📁 Estructura del Monorepo

El proyecto está organizado con `pnpm workspaces`:

| Paquete | Responsabilidad | Tecnologías |
|---|---|---|
| [`@vinttea/shared`](packages/shared) | Contratos de mensajes WebSocket, tipos de estado, interfaz `SiteAdapter` y constantes | TypeScript |
| [`@vinttea/server`](packages/server) | Servidor HTTP/WebSocket local, detección de IP, hosting de la PWA, laboratorio `/test`, control de volumen de Windows y apagado remoto | Node.js, Fastify, `@fastify/websocket`, `ws` |
| [`@vinttea/extension`](packages/extension) | Extensión Manifest V3 con *Service Worker* persistente y *Content Scripts* por plataforma | WXT, Vite, Web Extensions API |
| [`@vinttea/remote`](packages/remote) | PWA móvil instalable, controles táctiles, `useMediaSession` multicapa y alertas de batería | Preact, Vite, Web Audio API |
| [`@vinttea/launcher`](packages/launcher) | Lanzador de escritorio para Windows con bandeja del sistema, QR interactivo, accesos rápidos y actualizador desde GitHub Releases | Windows / PowerShell / .NET |

---

## 📺 Plataformas Soportadas

- **YouTube** y **YouTube Music**
- **Crunchyroll**
- **Netflix**
- **Prime Video**
- **Mercado Play**
- **Cualquier reproductor web HTML5** (mediante el adaptador genérico)

---

## 📋 Requisitos Previos

- [Node.js](https://nodejs.org/) **v22.0.0** o superior
- [pnpm](https://pnpm.io/) **v10+** instalado globalmente:
  ```powershell
  npm install -g pnpm
  ```

*(Si utilizas el ejecutable `Vinttea.exe` en Windows, el propio lanzador verifica e instala estos requisitos de forma guiada.)*

---

## 🚀 Instalación y Puesta en Marcha

### 1. Clonar e instalar dependencias

```powershell
pnpm install
```

### 2. Compilar el monorepo

```powershell
pnpm build
```

Este comando compila `@vinttea/shared`, la extensión en `packages/extension/.output/chrome-mv3`, la PWA móvil en `packages/remote/dist` y el servidor en `packages/server/dist`.

### 3. Cargar la extensión en Chrome o Edge

1. Abre `chrome://extensions` (Chrome) o `edge://extensions` (Edge).
2. Activa el interruptor **Modo de desarrollador**.
3. Haz clic en **Cargar descomprimida** (*Load unpacked*).
4. Selecciona la carpeta:
   ```text
   packages/extension/.output/chrome-mv3
   ```

### 4. Iniciar Vinttea

- **Uso cotidiano (Windows):** abre `Vinttea.exe`. Desde el panel puedes iniciar/detener el servidor, minimizarlo a la bandeja del sistema, escanear el QR, crear un acceso directo y buscar actualizaciones en GitHub Releases.
- **Modo desarrollo:**
  ```powershell
  pnpm dev
  ```

---

## 🎮 Guía de Pruebas

### 1. Laboratorio de Video Integrado
1. Con el servidor activo, abre [`http://localhost:9876/test`](http://localhost:9876/test) en la PC.
2. Abre la PWA en tu celular escaneando el código QR.
3. Prueba **Play**, **Pausa**, **±10s**, volumen y bloqueo de pantalla para verificar la sincronización en tiempo real.

### 2. Prueba Automatizada (E2E)
Ejecuta la suite de verificación de protocolo de punta a punta:

```powershell
pnpm test
```

---

## 🛠️ Solución de Problemas (FAQ)

### El celular no logra conectarse al servidor
- **Misma red WiFi:** verifica que ambos dispositivos estén en la misma red local.
- **Firewall de Windows:** habilita el acceso para Node.js en redes privadas si Windows solicita confirmación.
- **Aislamiento de clientes (AP Isolation):** algunas redes públicas o routers restringen la comunicación entre dispositivos; en ese caso, puedes compartir zona WiFi (*Hotspot*) desde el celular hacia la PC.

### Los controles de pantalla de bloqueo no aparecen en el celular
- Toca cualquier parte de la interfaz de la PWA al menos una vez para habilitar la reproducción de audio en el navegador (política estándar de *autoplay* móvil).
- Verifica en **Ajustes** (ícono de engranaje en el remoto) que la opción **Controles multimedia del celular** esté activada.
- Para mejor estabilidad en segundo plano, instala la PWA en la pantalla de inicio desde el menú de tu navegador.

---

## 🗺️ Roadmap

- [x] **Fase 0 — Base:** Monorepo con `pnpm`, TypeScript y contratos compartidos en `@vinttea/shared`.
- [x] **Fase 1 — Núcleo en tiempo real:** Servidor Fastify + WebSockets, extensión WXT MV3 con reconexión y PWA en Preact.
- [x] **Fase 2 — Adaptadores por plataforma:** Soporte dedicado para YouTube, YouTube Music, Crunchyroll, Netflix, Prime Video, Mercado Play y HTML5 genérico.
- [x] **Fase 3 — Control de sistema y energía:** Volumen maestro de Windows, ocultamiento de cursor, apagado remoto y alertas de batería.
- [x] **Fase 4 — Lanzador Windows:** Aplicación nativa `Vinttea.exe` con bandeja del sistema, QR interactivo y actualizador automático.
- [x] **Fase 5 — PWA móvil y MediaSession:** PWA instalable, motor *keep-alive* multicapa para segundo plano, selector de botones en notificación y *seek* optimista.

---

## 📄 Licencia

Este proyecto está distribuido bajo la Licencia **MIT**. Consulta el archivo [LICENSE](LICENSE) para más información.
