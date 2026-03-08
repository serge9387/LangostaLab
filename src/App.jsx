import { useState, useEffect, useRef, useCallback } from "react";

// ─── ESTILOS GLOBALES ───────────────────────────────────────────────────────
const GLOBAL_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Outfit:wght@400;500;600;700;800&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #080912; }
  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: #0d0f1e; }
  ::-webkit-scrollbar-thumb { background: #2a2d4a; border-radius: 3px; }
  ::-webkit-scrollbar-thumb:hover { background: #7c83f7; }
  .terminal-line { animation: fadeSlide 0.15s ease-out; }
  @keyframes fadeSlide { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
  .blink { animation: blink 1s step-end infinite; }
  @keyframes blink { 50% { opacity: 0; } }
  .scenario-btn { transition: all 0.2s; }
  .scenario-btn:hover { transform: translateY(-1px); }
  .badge-pulse { animation: pulse 2s infinite; }
  @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.6; } }
  textarea:focus { outline: none; }
  input:focus { outline: none; }
  .lbst-pulse { animation: lbstPulse 2.5s ease-in-out infinite; }
  @keyframes lbstPulse { 0%,100%{opacity:1} 50%{opacity:0.72} }
  .lbst-spin { animation: lbstSpin 8s linear infinite; }
  @keyframes lbstSpin { from{transform-origin:center;transform:rotate(0deg)} to{transform:rotate(360deg)} }
`;

// ─── DATOS DE ESCENARIOS ───────────────────────────────────────────────────
const SCENARIOS = [
  {
    id: 1, emoji: "🔴", title: "El Gateway no inicia",
    difficulty: "Básico", diffColor: "#4ade80",
    symptom: "LOBO no responde. Intentas iniciar el Gateway y aparece un error extraño.",
    context: "Un proceso anterior no se cerró bien y está bloqueando el puerto 18789.",
    brokenFile: ".env / config",
    brokenConfig: `# ~/.openclaw/openclaw.json
{
  "gateway": { "port": 18789 },
  "channels": {
    "telegram": {
      "token": "BOT_TOKEN",
      "allowFrom": ["sergio_colombia"]
    }
  }
}`,
    hint: "Pista 💡: Corre primero openclaw gateway status y después openclaw doctor",
    fixKeywords: ["gateway stop", "gateway stop"],
    solution: {
      command: "openclaw gateway stop",
      explanation: "El proceso anterior del Gateway quedó zombie y no liberó el puerto 18789. Al correr openclaw gateway stop, le mandamos la señal para que muera limpiamente. Después, openclaw gateway puede iniciar sin conflicto."
    },
    commands: {
      "openclaw gateway": {
        type: "error",
        lines: ["Error: listen EADDRINUSE: address already in use :::18789","     at Server.setupListenHandle [as _listen2]","Gateway failed to start — port already in use."]
      },
      "openclaw gateway status": {
        type: "warn",
        lines: ["⚠️  Gateway: NOT RUNNING","   Status: Failed to bind port 18789","   Reason: EADDRINUSE — another process owns this port","","   Posibles causas:","   - Gateway anterior no se cerró bien","   - Otro proceso usa el puerto 18789"]
      },
      "openclaw doctor": {
        type: "warn",
        lines: ["🔍 OpenClaw Doctor — Diagnóstico completo","","   ✅ Config: OK","   ✅ Workspace: OK","   ✅ API Key (Anthropic): OK","   ❌ Gateway port 18789: BLOQUEADO","      Otro proceso ocupa el puerto","","   💊 Solución sugerida:","      → openclaw gateway stop","      → openclaw gateway"]
      },
      "openclaw gateway stop": {
        type: "success",
        lines: ["🛑 Enviando señal de parada...","   → SIGTERM enviado al proceso zombie","   → Puerto 18789 liberado","   ✅ Gateway detenido correctamente","","   Ahora puedes correr: openclaw gateway"]
      },
    }
  },
  {
    id: 2, emoji: "🔑", title: "API Key faltante",
    difficulty: "Básico", diffColor: "#4ade80",
    symptom: "El Gateway arranca bien y Telegram está conectado, pero LOBO no responde ningún mensaje.",
    context: "La línea ANTHROPIC_API_KEY en el .env fue comentada accidentalmente con un #.",
    brokenFile: "~/.openclaw/.env",
    brokenConfig: `# ~/.openclaw/.env

TELEGRAM_BOT_TOKEN=7654321:AAHxxxxxxxxxxx

# ANTHROPIC_API_KEY=sk-ant-xxxxx   ← ¡COMENTADA!
# La línea tiene # al inicio, así que no se carga`,
    hint: "Pista 💡: Corre openclaw logs --follow, luego manda un mensaje y observa qué aparece",
    fixKeywords: ["nano ~/.openclaw/.env", "nano .env", ".env"],
    solution: {
      command: "nano ~/.openclaw/.env",
      explanation: "La API key estaba 'comentada' — tenía un # al inicio de la línea, lo que hace que bash la ignore completamente. El Gateway arrancaba bien porque no necesita la key para iniciar, solo cuando el agente intenta responder. Al quitar el #, la key queda activa."
    },
    commands: {
      "openclaw gateway status": {
        type: "success",
        lines: ["✅ Gateway: RUNNING","   Puerto: 18789 | Uptime: 5m 22s","   Telegram: connected ✅"]
      },
      "openclaw doctor": {
        type: "error",
        lines: ["🔍 OpenClaw Doctor","","   ✅ Gateway: Running","   ✅ Workspace: OK","   ✅ Telegram: Connected","   ❌ Anthropic API Key: FALTANTE","      ANTHROPIC_API_KEY no está en el entorno","      Sin esta key el agente no puede llamar a Claude","","   💊 Fix: Revisa ~/.openclaw/.env","      Descomenta o agrega: ANTHROPIC_API_KEY=sk-ant-..."]
      },
      "openclaw logs --follow": {
        type: "error",
        lines: ["[08:14:22] INFO  Gateway started on port 18789","[08:14:23] INFO  Telegram channel connected","[08:15:01] INFO  Mensaje de @sergio_colombia: 'hola'","[08:15:01] ERROR Auth: ANTHROPIC_API_KEY is not configured","[08:15:01] ERROR Agent run failed: missing credentials","[08:15:01] WARN  Mensaje descartado (sin respuesta enviada)"]
      },
      "cat ~/.openclaw/.env": {
        type: "output",
        lines: ["TELEGRAM_BOT_TOKEN=7654321:AAHxxxxxxxxxxx","","# ANTHROPIC_API_KEY=sk-ant-xxxxx   ← tiene # al inicio!","# Eso hace que bash ignore la línea completamente"]
      },
      "nano ~/.openclaw/.env": {
        type: "success",
        lines: ["[Editor nano abierto]","","   Antes: # ANTHROPIC_API_KEY=sk-ant-xxxxx","   Después: ANTHROPIC_API_KEY=sk-ant-xxxxx","","   ✅ Línea descomentada (quitaste el #)","   Guarda: Ctrl+O → Enter → Ctrl+X","   Luego reinicia: openclaw gateway stop && openclaw gateway"]
      }
    }
  },
  {
    id: 3, emoji: "⏰", title: "Cron Job roto",
    difficulty: "Intermedio", diffColor: "#fbbf24",
    symptom: "Configuraste un reporte automático a las 7am pero nunca llega. El cron parece estar activo.",
    context: "La expresión cron tiene 4 campos en lugar de 5. Un campo obligatorio está faltando.",
    brokenFile: "openclaw.json → cron",
    brokenConfig: `// En ~/.openclaw/openclaw.json
{
  "cron": {
    "jobs": [
      {
        "id": "reporte-matutino",
        "schedule": "0 7 * *",
        ↑ Solo 4 campos. Falta el 5to (día de semana)
        "task": "Envíame resumen del portafolio",
        "enabled": true
      }
    ]
  }
}

// Formato correcto: MIN HORA DÍA-MES MES DÍA-SEMANA
// Correcto sería: "0 7 * * *"`,
    hint: "Pista 💡: Corre openclaw cron list para ver el estado real de los cron jobs",
    fixKeywords: ["0 7 * * *", "cron", "schedule"],
    solution: {
      command: 'Cambia "0 7 * *" → "0 7 * * *" en openclaw.json',
      explanation: 'Una expresión cron siempre necesita 5 campos: [minuto] [hora] [día-del-mes] [mes] [día-de-semana]. Con solo 4 campos, OpenClaw no puede interpretar el schedule y desactiva el job silenciosamente. El quinto asterisco (*) significa "cualquier día de la semana".'
    },
    commands: {
      "openclaw cron list": {
        type: "warn",
        lines: ["📋 Cron Jobs (1 configurado)","","   ID: reporte-matutino","   Schedule: \"0 7 * *\"  ← ⚠️ INVÁLIDO","   Estado: DISABLED (sintaxis incorrecta)","   Último run: nunca","   Error: se esperaban 5 campos, se recibieron 4","","   Formato: [min] [hora] [día-mes] [mes] [día-semana]","   Tuyo:    \"0 7 * *\"  ← le falta el día-semana"]
      },
      "openclaw cron status": {
        type: "warn",
        lines: ["⏰ Cron Scheduler: RUNNING","   Jobs activos: 0","   Jobs inválidos: 1","","   ⚠️ reporte-matutino: expresión cron inválida"]
      },
      "openclaw doctor": {
        type: "warn",
        lines: ["🔍 OpenClaw Doctor","","   ✅ Gateway, API Keys, Workspace: OK","   ⚠️ Cron Jobs: 1 inválido","      reporte-matutino: \"0 7 * *\" — faltan 5 campos","","   💊 Corrección: cambia schedule a \"0 7 * * *\"","   Valida en: https://crontab.guru"]
      }
    }
  },
  {
    id: 4, emoji: "🚫", title: "Telegram ignorado",
    difficulty: "Básico", diffColor: "#4ade80",
    symptom: "Le escribes a LOBO en Telegram y no responde. El Gateway está corriendo perfectamente.",
    context: "Tu username no está en la lista allowFrom. Los mensajes se descartan en silencio.",
    brokenFile: "openclaw.json → channels",
    brokenConfig: `// En ~/.openclaw/openclaw.json
{
  "channels": {
    "telegram": {
      "token": "BOT_TOKEN_AQUI",
      "allowFrom": [
        "otro_usuario",
        "admin_empresa"
        // ↑ sergio_colombia NO está aquí
        // Los mensajes de usuarios no listados
        // se ignoran sin ninguna respuesta
      ]
    }
  }
}`,
    hint: "Pista 💡: Corre openclaw logs --follow y manda un mensaje a LOBO para ver qué registra el sistema",
    fixKeywords: ["allowfrom", "allow", "pairing add", "sergio_colombia"],
    solution: {
      command: 'Agrega "sergio_colombia" al array allowFrom en openclaw.json',
      explanation: 'El Gateway recibe todos los mensajes de Telegram pero solo procesa los que vienen de usuarios en allowFrom. Los demás se ignoran en completo silencio — sin error, sin respuesta, sin log visible a simple vista. Es una medida de seguridad. Debes agregar tu propio username a la lista.'
    },
    commands: {
      "openclaw gateway status": {
        type: "success",
        lines: ["✅ Gateway: RUNNING","   Puerto: 18789 | Telegram: connected ✅"]
      },
      "openclaw logs --follow": {
        type: "warn",
        lines: ["[09:01:15] INFO  Mensaje de @sergio_colombia: 'hola'","[09:01:15] WARN  Acceso denegado: @sergio_colombia no está en allowFrom","[09:01:15] INFO  Mensaje descartado silenciosamente","[09:01:15] INFO  Usuarios permitidos: [\"otro_usuario\", \"admin_empresa\"]"]
      },
      "openclaw pairing list telegram": {
        type: "warn",
        lines: ["📱 Telegram — Usuarios autorizados","","   otro_usuario     ← autorizado ✅","   admin_empresa    ← autorizado ✅","","   ⚠️ @sergio_colombia NO está en la lista","","   Para agregar: edita allowFrom en openclaw.json","   O usa: openclaw pairing add telegram sergio_colombia"]
      },
      "openclaw doctor": {
        type: "warn",
        lines: ["🔍 OpenClaw Doctor","","   ✅ Gateway, API Keys: OK","   ⚠️ Control de acceso: tu usuario puede no estar autorizado","      Verifica allowFrom en channels.telegram"]
      }
    }
  },
  {
    id: 5, emoji: "🌐", title: "Búsqueda web rota",
    difficulty: "Intermedio", diffColor: "#fbbf24",
    symptom: "Le pides a LOBO que busque el precio de MELI y da datos viejos de meses atrás.",
    context: "BRAVE_API_KEY no está configurada. web_search falla silenciosamente y LOBO usa datos de entrenamiento.",
    brokenFile: "~/.openclaw/.env",
    brokenConfig: `# ~/.openclaw/.env

ANTHROPIC_API_KEY=sk-ant-tu-clave-ok
TELEGRAM_BOT_TOKEN=7654321:AAHxxx

# BRAVE_API_KEY no está aquí
# Sin esta key, web_search falla en silencio
# LOBO usa entonces su entrenamiento (datos viejos)`,
    hint: "Pista 💡: Corre openclaw doctor y también openclaw logs --follow mientras le preguntas algo a LOBO",
    fixKeywords: ["brave_api_key", "brave", ".env", "nano ~/.openclaw/.env"],
    solution: {
      command: "Agrega BRAVE_API_KEY=BSA-tukey al archivo ~/.openclaw/.env",
      explanation: 'La tool web_search aparece "disponible" pero falla silenciosamente sin la key. El agente detecta el fallo y en lugar de dar error, usa su conocimiento de entrenamiento. Para precios de acciones o noticias recientes, eso produce datos incorrectos de meses atrás. La key gratuita de Brave Search se obtiene en brave.com/search/api/'
    },
    commands: {
      "openclaw doctor": {
        type: "warn",
        lines: ["🔍 OpenClaw Doctor","","   ✅ Gateway: Running","   ✅ Anthropic API: OK","   ✅ Telegram: Connected","   ⚠️ Web Search: DESACTIVADO","      BRAVE_API_KEY no está en el entorno","      La tool web_search fallará silenciosamente","","   💊 Obtén key gratis en: brave.com/search/api/","   Luego agrega al .env: BRAVE_API_KEY=BSA-xxxxx"]
      },
      "openclaw logs --follow": {
        type: "warn",
        lines: ["[09:15:33] INFO  Usuario: 'busca el precio de MELI hoy'","[09:15:33] INFO  Agente: invocando web_search","[09:15:33] ERROR web_search: BRAVE_API_KEY no configurada","[09:15:33] WARN  web_search devolvió 0 resultados","[09:15:34] WARN  Agente: usando datos de entrenamiento (pueden estar desactualizados)","[09:15:34] INFO  Respondiendo con datos de entrenamiento..."]
      },
      "cat ~/.openclaw/.env": {
        type: "output",
        lines: ["ANTHROPIC_API_KEY=sk-ant-tu-clave-ok","TELEGRAM_BOT_TOKEN=7654321:AAHxxx","","# No hay BRAVE_API_KEY en este archivo"]
      }
    }
  },
  {
    id: 6, emoji: "📂", title: "Workspace fantasma",
    difficulty: "Avanzado", diffColor: "#f87171",
    symptom: "LOBO funciona pero no recuerda su personalidad. Responde de forma genérica sin seguir el SOUL.md.",
    context: "El config apunta a ~/openclaw/workspace (no existe) en lugar de ~/.openclaw/workspace.",
    brokenFile: "openclaw.json → agents",
    brokenConfig: `// En ~/.openclaw/openclaw.json
{
  "agents": {
    "defaults": {
      "workspace": "~/openclaw/workspace"
      //  ↑ Esta ruta NO EXISTE
      //  La correcta es: "~/.openclaw/workspace"
      //  ~/openclaw → carpeta en tu home (no existe)
      //  ~/.openclaw → carpeta OCULTA en tu home (existe)
      //  La diferencia es el punto: . antes de openclaw
    }
  }
}`,
    hint: "Pista 💡: Corre openclaw doctor y después ls ~/openclaw/workspace para ver si la ruta existe",
    fixKeywords: ["~/.openclaw/workspace", ".openclaw", "workspace"],
    solution: {
      command: 'Cambia workspace a "~/.openclaw/workspace" (agrega el punto)',
      explanation: 'En Linux/Mac, las carpetas que empiezan con punto (.) son ocultas. ~/openclaw es una carpeta normal en tu home (que no existe). ~/.openclaw es la carpeta oculta de OpenClaw (que sí existe con todos tus archivos). La diferencia es solo un punto, pero apunta a lugares completamente distintos. OpenClaw arranca sin error porque trata el workspace inexistente como vacío.'
    },
    commands: {
      "openclaw doctor": {
        type: "error",
        lines: ["🔍 OpenClaw Doctor","","   ✅ Gateway: Running","   ✅ API Keys: OK","   ❌ Workspace: RUTA INCORRECTA","      Configurado: ~/openclaw/workspace","      Correcto:    ~/.openclaw/workspace","","      Archivos no encontrados:","      - SOUL.md (not found)","      - AGENTS.md (not found)","      - USER.md (not found)","","   💊 Fix: corrige agents.defaults.workspace en openclaw.json"]
      },
      "ls ~/openclaw/workspace": {
        type: "error",
        lines: ["ls: no se puede acceder a '/home/sergio/openclaw/workspace': No existe el fichero o el directorio","","¡Esta ruta no existe!"]
      },
      "ls ~/.openclaw/workspace": {
        type: "success",
        lines: ["total 48","drwxr-xr-x  SOUL.md      ← tu personalidad de LOBO","drwxr-xr-x  AGENTS.md    ← instrucciones de operación","drwxr-xr-x  USER.md      ← quién eres tú","drwxr-xr-x  IDENTITY.md","drwxr-xr-x  HEARTBEAT.md","drwxr-xr-x  memory/","drwxr-xr-x  skills/","","Todo está aquí. Solo apuntaba a la ruta equivocada."]
      },
      "openclaw logs --follow": {
        type: "warn",
        lines: ["[10:22:11] WARN  SOUL.md no encontrado en ~/openclaw/workspace/SOUL.md","[10:22:11] WARN  AGENTS.md no encontrado — usando defaults vacíos","[10:22:11] WARN  USER.md no encontrado — agente sin contexto del usuario","[10:22:11] INFO  Sesión iniciada SIN archivos de workspace"]
      }
    }
  }
];

// ─── COMANDOS UNIVERSALES ──────────────────────────────────────────────────
const UNIVERSAL_COMMANDS = {
  "help": {
    type: "info",
    lines: [
      "📖 Comandos disponibles en este simulador:",
      "",
      "  Diagnóstico:",
      "    openclaw gateway             → Iniciar el Gateway",
      "    openclaw gateway status      → Estado del Gateway",
      "    openclaw gateway stop        → Detener el Gateway",
      "    openclaw doctor              → Diagnóstico completo",
      "    openclaw logs --follow       → Ver logs en tiempo real",
      "",
      "  Configuración:",
      "    openclaw config get          → Ver configuración activa",
      "    cat ~/.openclaw/.env         → Ver variables de entorno",
      "    nano ~/.openclaw/.env        → Editar variables de entorno",
      "",
      "  Canales:",
      "    openclaw channels status     → Estado de los canales",
      "    openclaw pairing list telegram → Usuarios autorizados",
      "",
      "  Automatización:",
      "    openclaw cron list           → Ver cron jobs",
      "    openclaw cron status         → Estado del scheduler",
      "",
      "  Terminal:",
      "    clear                        → Limpiar pantalla",
      "    help                         → Ver esta ayuda",
      "",
      "  💡 Tip: Usa ↑↓ para navegar el historial de comandos"
    ]
  },
  "openclaw config get": {
    type: "output",
    dynamic: true // will be filled with current scenario config
  },
  "clear": { type: "clear", lines: [] }
};

// ─── UTILIDADES ────────────────────────────────────────────────────────────
const now = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`;
};

const nowFull = () => {
  const d = new Date();
  return d.toLocaleDateString('es-CO', { weekday:'short', day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
};

// ─── LANGOSTA: MAPA DE PARTES ──────────────────────────────────────────────
const LOBSTER_PARTS = [
  { key: "antenas", label: "Antenas", emoji: "📡", desc: "Telegram conectado y autorizado", scenarios: [1, 4] },
  { key: "ojos",   label: "Ojos",    emoji: "👁️",  desc: "API key de Claude configurada",  scenarios: [2] },
  { key: "pinzas", label: "Pinzas",  emoji: "⚙️",  desc: "Cron jobs activos",              scenarios: [3] },
  { key: "cola",   label: "Cola",    emoji: "🌐",  desc: "Web search / memoria activa",    scenarios: [5] },
  { key: "cuerpo", label: "Cuerpo",  emoji: "🏠",  desc: "Workspace inicializado",          scenarios: [6] },
];

// ─── LANGOSTA SVG ──────────────────────────────────────────────────────────
function LobsterSVG({ state }) {
  const on  = (hex) => hex;
  const off = "#1e2244";
  const onStroke  = "#fdba74";
  const offStroke = "#252848";

  const ac = (key) => state[key];   // is part active?
  const dim = state.antenasDim && !state.antenas; // dim antenas

  const aStroke = state.antenas ? "#fb923c" : dim ? "#7c3a10" : offStroke;
  const aFilter = state.antenas ? "url(#lbGlow)" : "none";

  return (
    <svg viewBox="0 0 200 314" xmlns="http://www.w3.org/2000/svg"
      style={{ width: "100%", maxWidth: 158, height: "auto", display: "block", margin: "0 auto" }}>
      <defs>
        <filter id="lbGlow" x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur stdDeviation="3.5" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="lbGlow2" x="-70%" y="-70%" width="240%" height="240%">
          <feGaussianBlur stdDeviation="6" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <linearGradient id="lbBodyOn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fb923c"/>
          <stop offset="100%" stopColor="#c2410c"/>
        </linearGradient>
        <linearGradient id="lbBodyOff" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#252848"/>
          <stop offset="100%" stopColor="#151728"/>
        </linearGradient>
      </defs>

      {/* ── ANTENAS ── */}
      <g className={state.antenas ? "lbst-pulse" : ""}>
        {/* Long left antenna */}
        <path d="M 82 96 Q 56 66 18 14"
          stroke={aStroke} strokeWidth="2.5" fill="none" strokeLinecap="round"
          filter={aFilter}/>
        {/* Long right antenna */}
        <path d="M 118 96 Q 144 66 182 14"
          stroke={aStroke} strokeWidth="2.5" fill="none" strokeLinecap="round"
          filter={aFilter}/>
        {/* Short left antennule */}
        <path d="M 86 100 Q 68 82 52 74"
          stroke={state.antenas ? "#fdba74" : dim ? "#4a2010" : "#1e2244"}
          strokeWidth="1.5" fill="none" strokeLinecap="round"/>
        {/* Short right antennule */}
        <path d="M 114 100 Q 132 82 148 74"
          stroke={state.antenas ? "#fdba74" : dim ? "#4a2010" : "#1e2244"}
          strokeWidth="1.5" fill="none" strokeLinecap="round"/>
      </g>

      {/* ── OJOS ── */}
      <g className={ac("ojos") ? "lbst-pulse" : ""}>
        {/* Eye stalks */}
        <line x1="88" y1="108" x2="78" y2="95"
          stroke={ac("ojos") ? "#f97316" : offStroke} strokeWidth="2" strokeLinecap="round"/>
        <line x1="112" y1="108" x2="122" y2="95"
          stroke={ac("ojos") ? "#f97316" : offStroke} strokeWidth="2" strokeLinecap="round"/>
        {/* Left eye */}
        <circle cx="76" cy="93" r="7"
          fill={ac("ojos") ? "#f97316" : off}
          stroke={ac("ojos") ? onStroke : offStroke} strokeWidth="1.2"
          filter={ac("ojos") ? "url(#lbGlow)" : "none"}/>
        {/* Right eye */}
        <circle cx="124" cy="93" r="7"
          fill={ac("ojos") ? "#f97316" : off}
          stroke={ac("ojos") ? onStroke : offStroke} strokeWidth="1.2"
          filter={ac("ojos") ? "url(#lbGlow)" : "none"}/>
        {/* Pupils (active only) */}
        {ac("ojos") && <>
          <circle cx="74" cy="91" r="2.5" fill="#fff7ed"/>
          <circle cx="122" cy="91" r="2.5" fill="#fff7ed"/>
        </>}
      </g>

      {/* ── CUERPO (carapace) ── */}
      <g>
        {/* Main oval */}
        <ellipse cx="100" cy="158" rx="53" ry="68"
          fill={ac("cuerpo") ? "url(#lbBodyOn)" : "url(#lbBodyOff)"}
          stroke={ac("cuerpo") ? onStroke : offStroke} strokeWidth="1.5"
          filter={ac("cuerpo") ? "url(#lbGlow)" : "none"}
          className={ac("cuerpo") ? "lbst-pulse" : ""}/>
        {/* Rostrum (head spike) */}
        <polygon points="100,90 88,110 112,110"
          fill={ac("cuerpo") ? "#ea580c" : "#1e2244"}
          stroke={ac("cuerpo") ? onStroke : offStroke} strokeWidth="1"/>
        {/* Body grooves */}
        <path d="M 66 148 Q 100 153 134 148"
          stroke={ac("cuerpo") ? "#c2410c" : "#151728"} strokeWidth="1" fill="none"/>
        <path d="M 62 166 Q 100 171 138 166"
          stroke={ac("cuerpo") ? "#c2410c" : "#151728"} strokeWidth="1" fill="none"/>
        <path d="M 64 184 Q 100 188 136 184"
          stroke={ac("cuerpo") ? "#c2410c" : "#151728"} strokeWidth="1" fill="none"/>
        {/* Dorsal line */}
        <line x1="100" y1="110" x2="100" y2="222"
          stroke={ac("cuerpo") ? "#c2410c" : "#151728"} strokeWidth="1"/>
        {/* Walking legs (3 pairs) */}
        {[-1,1].map(s => [134,152,170].map((y,i) => (
          <line key={`wl${s}${i}`}
            x1={100+s*51} y1={y} x2={100+s*82} y2={y+9}
            stroke={ac("cuerpo") ? "#c2410c" : "#1a1c35"} strokeWidth="1.5" strokeLinecap="round"/>
        )))}
      </g>

      {/* ── PINZAS (chelipeds) ── */}
      <g className={ac("pinzas") ? "lbst-pulse" : ""}>
        {/* Left arm */}
        <path d="M 49 130 C 35 120 20 120 12 132"
          stroke={ac("pinzas") ? "#f97316" : offStroke}
          strokeWidth="7" fill="none" strokeLinecap="round"
          filter={ac("pinzas") ? "url(#lbGlow)" : "none"}/>
        {/* Left upper finger */}
        <path d="M 12 132 C 2 119 4 106 17 108 C 26 110 36 121 38 130"
          fill={ac("pinzas") ? "#f97316" : off}
          stroke={ac("pinzas") ? onStroke : offStroke} strokeWidth="1"/>
        {/* Left lower finger */}
        <path d="M 12 132 C 2 145 6 160 19 157 C 30 155 38 142 38 130"
          fill={ac("pinzas") ? "#ea580c" : "#151728"}
          stroke={ac("pinzas") ? onStroke : offStroke} strokeWidth="1"/>

        {/* Right arm */}
        <path d="M 151 130 C 165 120 180 120 188 132"
          stroke={ac("pinzas") ? "#f97316" : offStroke}
          strokeWidth="7" fill="none" strokeLinecap="round"
          filter={ac("pinzas") ? "url(#lbGlow)" : "none"}/>
        {/* Right upper finger */}
        <path d="M 188 132 C 198 119 196 106 183 108 C 174 110 164 121 162 130"
          fill={ac("pinzas") ? "#f97316" : off}
          stroke={ac("pinzas") ? onStroke : offStroke} strokeWidth="1"/>
        {/* Right lower finger */}
        <path d="M 188 132 C 198 145 194 160 181 157 C 170 155 162 142 162 130"
          fill={ac("pinzas") ? "#ea580c" : "#151728"}
          stroke={ac("pinzas") ? onStroke : offStroke} strokeWidth="1"/>
      </g>

      {/* ── COLA (abdomen + tail fan) ── */}
      <g className={ac("cola") ? "lbst-pulse" : ""}>
        {/* Abdomen segments */}
        {[0,1,2,3,4].map(i => {
          const w = 43 - i * 5;
          const y = 226 + i * 13;
          return (
            <rect key={`seg${i}`} x={100 - w/2} y={y} width={w} height={11} rx={5}
              fill={ac("cola") ? `rgba(249,115,22,${0.92 - i * 0.13})` : off}
              stroke={ac("cola") ? onStroke : offStroke} strokeWidth="0.5"/>
          );
        })}
        {/* Tail fan — 5 uropods */}
        <ellipse cx="100" cy="296" rx="14" ry="10"
          fill={ac("cola") ? "#f97316" : off}
          stroke={ac("cola") ? onStroke : offStroke} strokeWidth="0.5"
          filter={ac("cola") ? "url(#lbGlow)" : "none"}/>
        <ellipse cx="78"  cy="293" rx="13" ry="9" transform="rotate(-18,78,293)"
          fill={ac("cola") ? "#ea580c" : "#151728"}
          stroke={ac("cola") ? "#fb923c" : offStroke} strokeWidth="0.5"/>
        <ellipse cx="122" cy="293" rx="13" ry="9" transform="rotate(18,122,293)"
          fill={ac("cola") ? "#ea580c" : "#151728"}
          stroke={ac("cola") ? "#fb923c" : offStroke} strokeWidth="0.5"/>
        <ellipse cx="58"  cy="287" rx="12" ry="8" transform="rotate(-36,58,287)"
          fill={ac("cola") ? "#c2410c" : "#151728"}
          stroke={ac("cola") ? "#fb923c" : offStroke} strokeWidth="0.5"/>
        <ellipse cx="142" cy="287" rx="12" ry="8" transform="rotate(36,142,287)"
          fill={ac("cola") ? "#c2410c" : "#151728"}
          stroke={ac("cola") ? "#fb923c" : offStroke} strokeWidth="0.5"/>
      </g>
    </svg>
  );
}

// ─── COMPONENTE PRINCIPAL ──────────────────────────────────────────────────
export default function OpenClawSimulator() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [termLines, setTermLines] = useState([
    { type: "system", text: "🐺 OpenClaw Simulator — Entorno seguro de aprendizaje", ts: "" },
    { type: "system", text: "Escribe 'help' para ver comandos disponibles.", ts: "" },
    { type: "separator", text: "", ts: "" }
  ]);
  const [input, setInput] = useState("");
  const [cmdHistory, setCmdHistory] = useState([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [rightTab, setRightTab] = useState("log");
  const [sessionLog, setSessionLog] = useState([]);
  const [journalText, setJournalText] = useState("");
  const [savedJournals, setSavedJournals] = useState([]);
  const [completed, setCompleted] = useState(new Set());
  const [showSolution, setShowSolution] = useState(false);
  const [explainer, setExplainer] = useState(null);
  const [scenarioFixed, setScenarioFixed] = useState(false);
  const [hints, setHints] = useState(0);

  const termRef = useRef(null);
  const inputRef = useRef(null);
  const scenario = SCENARIOS[activeIdx];

  // Lobster state derived from completed scenarios
  const lobsterState = {
    antenas:     completed.has(1) && completed.has(4), // Gateway + Telegram autorizado
    antenasDim:  completed.has(1) || completed.has(4), // at least one
    ojos:        completed.has(2),   // API key
    pinzas:      completed.has(3),   // Cron jobs
    cola:        completed.has(5),   // Web search / memoria
    cuerpo:      completed.has(6),   // Workspace
  };
  const lobsterActiveCount = [lobsterState.antenas, lobsterState.ojos, lobsterState.pinzas, lobsterState.cola, lobsterState.cuerpo].filter(Boolean).length;
  const lobsterHealth = lobsterActiveCount === 0 ? { label: "Sin configurar", color: "#4a5080", dot: "⚫" }
    : lobsterActiveCount < 2 ? { label: "Iniciando...",        color: "#f87171", dot: "🔴" }
    : lobsterActiveCount < 4 ? { label: "Configuración parcial", color: "#fbbf24", dot: "🟡" }
    : lobsterActiveCount < 5 ? { label: "Casi listo",          color: "#60a5fa", dot: "🔵" }
    : { label: "LOBO completamente configurado 🎉", color: "#4ade80", dot: "🟢" };

  // Load journals from storage
  useEffect(() => {
    const load = async () => {
      try {
        const r = await window.storage.get("lobo_journals");
        if (r) setSavedJournals(JSON.parse(r.value));
      } catch {}
      try {
        const r = await window.storage.get("lobo_completed");
        if (r) setCompleted(new Set(JSON.parse(r.value)));
      } catch {}
    };
    load();
  }, []);

  useEffect(() => {
    if (termRef.current) termRef.current.scrollTop = termRef.current.scrollHeight;
  }, [termLines]);

  // Switch scenario
  const switchScenario = (idx) => {
    setActiveIdx(idx);
    setScenarioFixed(false);
    setShowSolution(false);
    setExplainer(null);
    setHints(0);
    setTermLines([
      { type: "system", text: `🐺 OpenClaw Simulator — Entorno seguro de aprendizaje`, ts: "" },
      { type: "system", text: `Escenario cargado: ${SCENARIOS[idx].title}`, ts: "" },
      { type: "separator", text: "", ts: "" }
    ]);
    addLog(`Iniciaste el escenario "${SCENARIOS[idx].title}"`, "scenario");
  };

  const addLog = (msg, type = "action") => {
    setSessionLog(prev => [...prev, { msg, type, ts: nowFull() }]);
  };

  const addLines = (lines) => {
    setTermLines(prev => [...prev, ...lines]);
  };

  const checkFix = (cmd) => {
    const lower = cmd.toLowerCase();
    const fixed = scenario.fixKeywords.some(k => lower.includes(k.toLowerCase()));
    if (fixed && !scenarioFixed) {
      setScenarioFixed(true);
      const newCompleted = new Set([...completed, scenario.id]);
      setCompleted(newCompleted);
      window.storage.set("lobo_completed", JSON.stringify([...newCompleted])).catch(()=>{});
      addLog(`✅ Resolviste "${scenario.title}"`, "success");
      setTimeout(() => {
        setExplainer({
          type: "success",
          title: "🎉 ¡Problema resuelto!",
          body: scenario.solution.explanation,
          fix: scenario.solution.command
        });
        addLines([
          { type: "separator", text: "", ts: "" },
          { type: "success", text: "══════════════════════════════════════════════", ts: "" },
          { type: "success", text: "  ✅ ¡ESCENARIO RESUELTO! — Bien hecho 🐺", ts: "" },
          { type: "success", text: "══════════════════════════════════════════════", ts: "" },
        ]);
      }, 600);
    }
  };

  const runCommand = (cmd) => {
    const trimmed = cmd.trim();
    if (!trimmed) return;

    // Add to history
    setCmdHistory(prev => [trimmed, ...prev.slice(0, 49)]);
    setHistIdx(-1);

    // Add input line
    addLines([{ type: "input", text: `$ ${trimmed}`, ts: now() }]);
    addLog(`Ejecutaste: ${trimmed}`, "command");

    if (trimmed === "clear") {
      setTermLines([
        { type: "system", text: "🐺 OpenClaw Simulator — pantalla limpiada", ts: "" },
        { type: "separator", text: "", ts: "" }
      ]);
      return;
    }

    // Scenario commands first
    const scCmd = scenario.commands[trimmed];
    if (scCmd) {
      setTimeout(() => {
        addLines(scCmd.lines.map(l => ({ type: scCmd.type, text: l, ts: "" })));
        addLines([{ type: "separator", text: "", ts: "" }]);
        if (scCmd.type === "error") {
          setExplainer({
            type: "error",
            title: "❌ Error detectado",
            body: getErrorExplanation(trimmed, scCmd.lines),
            fix: scenario.hint
          });
        }
        checkFix(trimmed);
      }, 150);
      return;
    }

    // Universal commands
    if (trimmed === "help") {
      setTimeout(() => {
        addLines(UNIVERSAL_COMMANDS.help.lines.map(l => ({ type: "info", text: l, ts: "" })));
        addLines([{ type: "separator", text: "", ts: "" }]);
      }, 100);
      return;
    }

    if (trimmed === "openclaw config get") {
      setTimeout(() => {
        const lines = ["# Configuración activa (escenario simulado):", ""];
        scenario.brokenConfig.split("\n").forEach(l => lines.push(l));
        addLines(lines.map(l => ({ type: "output", text: l, ts: "" })));
        addLines([{ type: "separator", text: "", ts: "" }]);
      }, 100);
      return;
    }

    if (trimmed === "openclaw channels status") {
      setTimeout(() => {
        addLines([
          { type: "success", text: "📡 Estado de Canales:", ts: "" },
          { type: "success", text: "   Telegram: ✅ connected", ts: "" },
          { type: "output",  text: "   WhatsApp: not configured", ts: "" },
          { type: "output",  text: "   Discord:  not configured", ts: "" },
          { type: "separator", text: "", ts: "" }
        ]);
      }, 100);
      return;
    }

    // Check if command contains fix keywords
    checkFix(trimmed);

    // Unknown command
    setTimeout(() => {
      addLines([
        { type: "warn", text: `Comando no reconocido: ${trimmed}`, ts: "" },
        { type: "info", text: `Escribe 'help' para ver comandos disponibles en este simulador.`, ts: "" },
        { type: "separator", text: "", ts: "" }
      ]);
    }, 100);
  };

  const getErrorExplanation = (cmd, lines) => {
    const errorLine = lines.find(l => l.includes("Error") || l.includes("error") || l.includes("EADDR"));
    if (cmd.includes("gateway") && lines.some(l => l.includes("EADDRINUSE"))) {
      return "El puerto 18789 está siendo usado por otro proceso. Esto pasa cuando el Gateway anterior no se cerró correctamente. Necesitas detener ese proceso primero.";
    }
    if (lines.some(l => l.includes("API_KEY"))) {
      return "Falta una API key necesaria. Sin ella, el sistema no puede autenticarse con el servicio. Necesitas agregarla al archivo .env.";
    }
    return errorLine || "Ocurrió un error. Revisa el output completo para más detalles.";
  };

  const handleKey = (e) => {
    if (e.key === "Enter") {
      runCommand(input);
      setInput("");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const next = Math.min(histIdx + 1, cmdHistory.length - 1);
      setHistIdx(next);
      setInput(cmdHistory[next] || "");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = Math.max(histIdx - 1, -1);
      setHistIdx(next);
      setInput(next === -1 ? "" : cmdHistory[next]);
    }
  };

  const saveJournal = async () => {
    if (!journalText.trim()) return;
    const entry = { date: nowFull(), text: journalText, scenario: scenario.title };
    const updated = [entry, ...savedJournals].slice(0, 20);
    setSavedJournals(updated);
    setJournalText("");
    try {
      await window.storage.set("lobo_journals", JSON.stringify(updated));
    } catch {}
    addLog("Guardaste una nota en el journal", "journal");
  };

  const lineColor = (type) => {
    switch(type) {
      case "error":   return "#f87171";
      case "success": return "#4ade80";
      case "warn":    return "#fbbf24";
      case "info":    return "#60a5fa";
      case "input":   return "#a78bfa";
      case "system":  return "#7c83f7";
      case "output":  return "#e2e8f0";
      case "separator": return "#1e2040";
      default:        return "#94a3b8";
    }
  };

  const logIcon = (type) => {
    if (type === "success") return "✅";
    if (type === "command") return "›";
    if (type === "scenario") return "📌";
    if (type === "journal") return "📝";
    return "•";
  };

  const progress = (completed.size / SCENARIOS.length) * 100;

  return (
    <>
      <style>{GLOBAL_STYLE}</style>
      <div style={{
        fontFamily: "'Outfit', system-ui, sans-serif",
        background: "#080912",
        minHeight: "100vh",
        color: "#e2e8f0",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden"
      }}>

        {/* ── HEADER ── */}
        <div style={{
          background: "linear-gradient(135deg, #0d0f1e 0%, #111328 100%)",
          borderBottom: "1px solid #1e2040",
          padding: "12px 20px",
          display: "flex",
          alignItems: "center",
          gap: "16px",
          flexWrap: "wrap"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{
              width: 36, height: 36,
              background: "linear-gradient(135deg, #4a4fff, #7c83f7)",
              borderRadius: 10,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18
            }}>🐺</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15, color: "#fff", lineHeight: 1.2 }}>
                OpenClaw <span style={{ color: "#7c83f7" }}>Simulator</span>
              </div>
              <div style={{ fontSize: 11, color: "#4a5080" }}>Entorno seguro de aprendizaje</div>
            </div>
          </div>

          {/* Progress */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
            <span style={{ fontSize: 12, color: "#4a5080" }}>Progreso:</span>
            <div style={{ width: 100, height: 6, background: "#1e2040", borderRadius: 3 }}>
              <div style={{
                width: `${progress}%`, height: "100%",
                background: "linear-gradient(90deg, #4ade80, #7c83f7)",
                borderRadius: 3, transition: "width 0.5s ease"
              }} />
            </div>
            <span style={{ fontSize: 12, color: "#7c83f7", fontWeight: 700 }}>
              {completed.size}/{SCENARIOS.length}
            </span>
          </div>
        </div>

        {/* ── SCENARIO TABS ── */}
        <div style={{
          background: "#0a0c1a",
          borderBottom: "1px solid #1a1c30",
          padding: "8px 16px",
          display: "flex",
          gap: 6,
          overflowX: "auto"
        }}>
          {SCENARIOS.map((s, i) => (
            <button
              key={s.id}
              className="scenario-btn"
              onClick={() => switchScenario(i)}
              style={{
                background: i === activeIdx
                  ? "linear-gradient(135deg, #1a1c35, #252840)"
                  : "transparent",
                border: i === activeIdx
                  ? "1px solid #7c83f7"
                  : "1px solid #1e2040",
                borderRadius: 8,
                padding: "6px 12px",
                cursor: "pointer",
                color: i === activeIdx ? "#fff" : "#4a5080",
                fontSize: 12,
                fontFamily: "'Outfit', sans-serif",
                fontWeight: i === activeIdx ? 600 : 400,
                display: "flex",
                alignItems: "center",
                gap: 6,
                whiteSpace: "nowrap",
                position: "relative"
              }}
            >
              {completed.has(s.id) && (
                <span style={{ color: "#4ade80", fontSize: 11 }}>✓</span>
              )}
              <span>{s.emoji}</span>
              <span>{s.title}</span>
              <span style={{
                fontSize: 10, background: s.diffColor + "22",
                color: s.diffColor, borderRadius: 4, padding: "1px 5px"
              }}>{s.difficulty}</span>
            </button>
          ))}
        </div>

        {/* ── MAIN LAYOUT ── */}
        <div style={{ flex: 1, display: "flex", overflow: "hidden", minHeight: 0 }}>

          {/* ── LEFT: SCENARIO INFO + TERMINAL ── */}
          <div style={{ flex: "0 0 62%", display: "flex", flexDirection: "column", borderRight: "1px solid #1a1c30" }}>

            {/* Scenario info banner */}
            <div style={{
              background: "linear-gradient(135deg, #0f1020, #111428)",
              borderBottom: "1px solid #1a1c30",
              padding: "12px 16px",
              display: "flex",
              gap: 12,
              alignItems: "flex-start"
            }}>
              <div style={{ fontSize: 28 }}>{scenario.emoji}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: "#fff", marginBottom: 4 }}>
                  {scenario.title}
                  <span style={{
                    marginLeft: 8, fontSize: 11,
                    background: scenario.diffColor + "22",
                    color: scenario.diffColor,
                    borderRadius: 4, padding: "2px 7px"
                  }}>{scenario.difficulty}</span>
                  {scenarioFixed && <span style={{ marginLeft: 8, fontSize: 11, color: "#4ade80" }}>✅ Resuelto</span>}
                </div>
                <div style={{ fontSize: 12, color: "#8890c0", lineHeight: 1.5 }}>
                  <span style={{ color: "#f87171" }}>🚨 Síntoma:</span> {scenario.symptom}
                </div>
                <div style={{ fontSize: 12, color: "#8890c0", marginTop: 2 }}>
                  <span style={{ color: "#fbbf24" }}>📁 Archivo afectado:</span>{" "}
                  <code style={{ color: "#a78bfa", fontFamily: "'JetBrains Mono', monospace" }}>{scenario.brokenFile}</code>
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                <button onClick={() => { setHints(h => h+1); addLog("Pediste una pista", "hint"); setExplainer({ type: "hint", title: "💡 Pista", body: scenario.hint, fix: "" }); }}
                  style={{ background: "#1e2040", border: "1px solid #2a2d4a", borderRadius: 6, padding: "5px 10px", color: "#fbbf24", cursor: "pointer", fontSize: 11, fontFamily: "'Outfit', sans-serif" }}>
                  Pista {hints > 0 ? `(${hints})` : ""}
                </button>
                <button onClick={() => { setShowSolution(!showSolution); addLog("Viste la solución", "hint"); }}
                  style={{ background: "#1e2040", border: "1px solid #2a2d4a", borderRadius: 6, padding: "5px 10px", color: "#7c83f7", cursor: "pointer", fontSize: 11, fontFamily: "'Outfit', sans-serif" }}>
                  {showSolution ? "Ocultar" : "Ver solución"}
                </button>
              </div>
            </div>

            {/* Solution panel */}
            {showSolution && (
              <div style={{
                background: "#0a1a0a", borderBottom: "1px solid #1a3020",
                padding: "10px 16px", fontSize: 12
              }}>
                <div style={{ color: "#4ade80", fontWeight: 700, marginBottom: 4 }}>
                  ✅ Solución:
                </div>
                <code style={{ color: "#a78bfa", fontFamily: "'JetBrains Mono', monospace", display: "block", marginBottom: 4 }}>
                  {scenario.solution.command}
                </code>
                <div style={{ color: "#6a8060", lineHeight: 1.5 }}>
                  {scenario.solution.explanation}
                </div>
              </div>
            )}

            {/* Terminal */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#060810", overflow: "hidden" }}>
              <div style={{
                background: "#0a0c18", borderBottom: "1px solid #1a1c30",
                padding: "6px 12px", display: "flex", alignItems: "center", gap: 6
              }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#f87171" }} />
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#fbbf24" }} />
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#4ade80" }} />
                <span style={{ marginLeft: 8, fontSize: 11, color: "#3a3d5a", fontFamily: "'JetBrains Mono', monospace" }}>
                  user@lobo-vps:~  —  simulador
                </span>
              </div>

              {/* Lines */}
              <div ref={termRef} style={{ flex: 1, overflowY: "auto", padding: "12px 16px", fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, lineHeight: 1.6 }}>
                {termLines.map((line, i) => (
                  line.type === "separator"
                    ? <div key={i} style={{ height: 8 }} />
                    : (
                      <div key={i} className="terminal-line" style={{ color: lineColor(line.type), display: "flex", gap: 8 }}>
                        {line.ts && <span style={{ color: "#2a2d4a", flexShrink: 0 }}>{line.ts}</span>}
                        <span style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{line.text}</span>
                      </div>
                    )
                ))}
              </div>

              {/* Input row */}
              <div style={{
                borderTop: "1px solid #1a1c30",
                padding: "8px 12px",
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "#070910"
              }} onClick={() => inputRef.current?.focus()}>
                <span style={{ color: "#4ade80", fontFamily: "'JetBrains Mono', monospace", fontSize: 13, flexShrink: 0 }}>$</span>
                <input
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  autoFocus
                  placeholder="Escribe un comando y presiona Enter..."
                  style={{
                    flex: 1,
                    background: "transparent",
                    border: "none",
                    color: "#a78bfa",
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 13,
                    caretColor: "#7c83f7"
                  }}
                />
                <span className="blink" style={{ color: "#7c83f7", fontFamily: "monospace" }}>▋</span>
              </div>
            </div>
          </div>

          {/* ── RIGHT PANEL ── */}
          <div style={{ flex: "0 0 38%", display: "flex", flexDirection: "column", overflow: "hidden" }}>

            {/* Right tabs */}
            <div style={{
              background: "#0a0c1a",
              borderBottom: "1px solid #1a1c30",
              display: "flex"
            }}>
              {[
                { id: "langosta", label: "🦞 Langosta" },
                { id: "log", label: "📋 Log" },
                { id: "journal", label: "📝 Journal" },
                { id: "config", label: "⚙️ Config" }
              ].map(t => (
                <button key={t.id} onClick={() => setRightTab(t.id)} style={{
                  flex: 1,
                  background: rightTab === t.id ? "#111328" : "transparent",
                  border: "none",
                  borderBottom: rightTab === t.id ? "2px solid #7c83f7" : "2px solid transparent",
                  padding: "10px 4px",
                  color: rightTab === t.id ? "#fff" : "#4a5080",
                  cursor: "pointer",
                  fontSize: 11,
                  fontFamily: "'Outfit', sans-serif",
                  fontWeight: rightTab === t.id ? 600 : 400
                }}>{t.label}</button>
              ))}
            </div>

            {/* Session Log tab */}
            {rightTab === "log" && (
              <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                <div style={{ padding: "10px 14px", borderBottom: "1px solid #1a1c30", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 11, color: "#4a5080" }}>
                    {sessionLog.length} acciones registradas
                  </span>
                  <button onClick={() => setSessionLog([])} style={{
                    background: "transparent", border: "none",
                    color: "#f87171", cursor: "pointer", fontSize: 11, fontFamily: "'Outfit', sans-serif"
                  }}>Limpiar</button>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "8px 0" }}>
                  {sessionLog.length === 0 ? (
                    <div style={{ padding: "20px 16px", color: "#2a2d4a", fontSize: 12, textAlign: "center" }}>
                      El log de sesión aparecerá aquí.<br />Empieza escribiendo comandos en la terminal.
                    </div>
                  ) : (
                    [...sessionLog].reverse().map((entry, i) => (
                      <div key={i} style={{
                        padding: "6px 14px",
                        borderBottom: "1px solid #0f1020",
                        display: "flex",
                        gap: 8,
                        alignItems: "flex-start"
                      }}>
                        <span style={{
                          fontSize: 13,
                          color: entry.type === "success" ? "#4ade80" : entry.type === "command" ? "#7c83f7" : "#4a5080",
                          flexShrink: 0
                        }}>{logIcon(entry.type)}</span>
                        <div>
                          <div style={{ fontSize: 12, color: "#c8d0e8", lineHeight: 1.4 }}>{entry.msg}</div>
                          <div style={{ fontSize: 10, color: "#2a3050", marginTop: 1 }}>{entry.ts}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Journal tab */}
            {rightTab === "journal" && (
              <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                <div style={{ padding: "10px 14px", borderBottom: "1px solid #1a1c30" }}>
                  <div style={{ fontSize: 11, color: "#4a5080", marginBottom: 6 }}>
                    Escenario actual: <span style={{ color: "#7c83f7" }}>{scenario.title}</span>
                  </div>
                  <textarea
                    value={journalText}
                    onChange={e => setJournalText(e.target.value)}
                    placeholder="¿Qué aprendiste hoy? ¿Qué fue difícil? ¿Qué descubriste?&#10;&#10;Escribe tus notas aquí y guárdalas..."
                    style={{
                      width: "100%",
                      height: 90,
                      background: "#0a0c1a",
                      border: "1px solid #1e2040",
                      borderRadius: 6,
                      color: "#c8d0e8",
                      fontSize: 12,
                      fontFamily: "'Outfit', sans-serif",
                      padding: "8px 10px",
                      resize: "none",
                      lineHeight: 1.5
                    }}
                  />
                  <button onClick={saveJournal} style={{
                    marginTop: 6,
                    background: "linear-gradient(135deg, #4a4fff, #7c83f7)",
                    border: "none",
                    borderRadius: 6,
                    padding: "7px 16px",
                    color: "#fff",
                    cursor: "pointer",
                    fontSize: 12,
                    fontFamily: "'Outfit', sans-serif",
                    fontWeight: 600
                  }}>💾 Guardar nota</button>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "8px 0" }}>
                  {savedJournals.length === 0 ? (
                    <div style={{ padding: "20px 16px", color: "#2a2d4a", fontSize: 12, textAlign: "center" }}>
                      Tu journal aparecerá aquí.<br />Las notas se guardan entre sesiones.
                    </div>
                  ) : (
                    savedJournals.map((j, i) => (
                      <div key={i} style={{
                        margin: "6px 12px",
                        background: "#0d0f1e",
                        border: "1px solid #1e2040",
                        borderRadius: 8,
                        padding: "10px 12px"
                      }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                          <span style={{ fontSize: 10, color: "#7c83f7" }}>{j.scenario}</span>
                          <span style={{ fontSize: 10, color: "#2a3050" }}>{j.date}</span>
                        </div>
                        <div style={{ fontSize: 12, color: "#94a3b8", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                          {j.text}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Config tab */}
            {rightTab === "config" && (
              <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                <div style={{ padding: "10px 14px", borderBottom: "1px solid #1a1c30" }}>
                  <div style={{ fontSize: 11, color: "#f87171" }}>
                    ⚠️ Config con el error del escenario actual
                  </div>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "12px 14px" }}>
                  <pre style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 11,
                    color: "#8898aa",
                    lineHeight: 1.7,
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word"
                  }}>
                    {scenario.brokenConfig.split("\n").map((line, i) => {
                      const isError = line.includes("←") || line.includes("↑") || line.includes("ERROR") || line.includes("!!");
                      const isComment = line.trim().startsWith("#") || line.trim().startsWith("//");
                      return (
                        <span key={i} style={{
                          color: isError ? "#f87171" : isComment ? "#4a5080" : "#c8d0e8",
                          background: isError ? "#2a0a0a" : "transparent",
                          display: "block",
                          padding: isError ? "0 4px" : "0",
                          borderRadius: 2
                        }}>{line + "\n"}</span>
                      );
                    })}
                  </pre>
                </div>
              </div>
            )}

            {/* ── LANGOSTA tab ── */}
            {rightTab === "langosta" && (
              <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                {/* Header */}
                <div style={{ padding: "10px 14px", borderBottom: "1px solid #1a1c30", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ fontSize: 11, color: "#4a5080" }}>Estado de LOBO</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: lobsterHealth.color }}>
                    {lobsterHealth.dot} {lobsterHealth.label}
                  </div>
                </div>
                {/* Scroll area */}
                <div style={{ flex: 1, overflowY: "auto", padding: "14px 12px" }}>

                  {/* SVG lobster */}
                  <LobsterSVG state={lobsterState} />

                  {/* Parts legend */}
                  <div style={{ marginTop: 14 }}>
                    <div style={{ fontSize: 10, color: "#2a3050", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6, textAlign: "center" }}>
                      Partes del bot
                    </div>
                    {LOBSTER_PARTS.map(({ key, label, emoji, desc, scenarios }) => {
                      const active = lobsterState[key];
                      const partial = key === "antenas" && lobsterState.antenasDim && !active;
                      return (
                        <div key={key} style={{
                          display: "flex", alignItems: "center", gap: 8,
                          padding: "6px 4px", borderBottom: "1px solid #0f1020"
                        }}>
                          {/* Status dot */}
                          <div style={{
                            width: 8, height: 8, borderRadius: "50%", flexShrink: 0,
                            background: active ? "#f97316" : partial ? "#7c3a10" : "#1e2244",
                            boxShadow: active ? "0 0 8px #f97316" : partial ? "0 0 4px #7c3a10" : "none",
                            transition: "all 0.5s"
                          }} />
                          {/* Info */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{
                              fontSize: 12, fontWeight: 600,
                              color: active ? "#fb923c" : partial ? "#7c3a10" : "#4a5080"
                            }}>
                              {emoji} {label}
                              {partial && <span style={{ fontSize: 10, color: "#7c3a10", marginLeft: 4 }}>parcial</span>}
                            </div>
                            <div style={{ fontSize: 10, color: "#2a3050", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{desc}</div>
                          </div>
                          {/* Badge */}
                          <div style={{
                            fontSize: 10, flexShrink: 0,
                            color: active ? "#4ade80" : partial ? "#fbbf24" : "#2a3050",
                            background: active ? "#0a2010" : partial ? "#1a1400" : "#0f1020",
                            border: `1px solid ${active ? "#1a4020" : partial ? "#2a2000" : "#1e2040"}`,
                            borderRadius: 4, padding: "1px 5px"
                          }}>
                            {active ? "✓ listo" : `Esc. ${scenarios.join("+")}`}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Tip / call-to-action */}
                  <div style={{
                    marginTop: 14,
                    background: "#0a0c1a",
                    border: "1px solid #1e2040",
                    borderRadius: 8,
                    padding: "10px 12px",
                    fontSize: 11,
                    color: "#4a5080",
                    lineHeight: 1.6,
                    textAlign: "center"
                  }}>
                    {lobsterActiveCount === 0
                      ? "Resuelve escenarios para ver la langosta cobrar vida 🦞"
                      : lobsterActiveCount < 5
                      ? `${5 - lobsterActiveCount} parte${5 - lobsterActiveCount > 1 ? "s" : ""} más para completar a LOBO`
                      : "🎉 ¡LOBO está completamente configurado!"
                    }
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── ERROR EXPLAINER DRAWER ── */}
        {explainer && (
          <div style={{
            position: "fixed",
            bottom: 0, left: 0, right: 0,
            background: explainer.type === "success"
              ? "linear-gradient(135deg, #0a1a0a, #0d2010)"
              : explainer.type === "hint"
              ? "linear-gradient(135deg, #1a1400, #201800)"
              : explainer.type === "error"
              ? "linear-gradient(135deg, #1a0a0a, #200d0d)"
              : "linear-gradient(135deg, #0a0c1a, #111328)",
            borderTop: `2px solid ${explainer.type === "success" ? "#4ade80" : explainer.type === "hint" ? "#fbbf24" : "#f87171"}`,
            padding: "14px 20px 16px",
            zIndex: 50,
            display: "flex",
            alignItems: "flex-start",
            gap: 14,
            boxShadow: "0 -8px 32px rgba(0,0,0,0.5)"
          }}>
            <div style={{ flex: 1 }}>
              <div style={{
                fontWeight: 700,
                fontSize: 13,
                marginBottom: 4,
                color: explainer.type === "success" ? "#4ade80" : explainer.type === "hint" ? "#fbbf24" : "#f87171"
              }}>{explainer.title}</div>
              <div style={{ fontSize: 12, color: "#94a3b8", lineHeight: 1.6, marginBottom: explainer.fix ? 6 : 0 }}>
                {explainer.body}
              </div>
              {explainer.fix && (
                <div style={{ fontSize: 11, color: "#4a5080", fontStyle: "italic" }}>
                  {explainer.fix}
                </div>
              )}
            </div>
            <button onClick={() => setExplainer(null)} style={{
              background: "transparent",
              border: "1px solid #2a2d4a",
              borderRadius: 6,
              padding: "4px 10px",
              color: "#4a5080",
              cursor: "pointer",
              fontSize: 12,
              fontFamily: "'Outfit', sans-serif",
              flexShrink: 0
            }}>✕</button>
          </div>
        )}
      </div>
    </>
  );
}
