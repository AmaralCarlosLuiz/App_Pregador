(() => {
  'use strict';

  // =========================================================================
  // MÓDULO EXEGÉTICO AVANÇADO — LÉXICO TRILÍNGUE, ATLAS BÍBLICO HD & CONTEXTO
  // (Carregamento assíncrono leve, 100% compatível com PWA Offline + Projeção)
  // =========================================================================

  let _lexiconBase = null;
  let _contextData = null;

  const studyState = {
    lexMode: 'dictionary', // 'dictionary' | 'translator'
    lexLang: 'all', // 'all' | 'hebraico' | 'aramaico' | 'grego' | 'custom'
    lexQuery: '',
    lexExpanding: false,
    selectedLexId: null,
    transSourceLang: 'pt', // 'pt' | 'hebraico' | 'aramaico' | 'grego' | 'auto'
    transTargetLang: 'hebraico', // 'hebraico' | 'aramaico' | 'grego' | 'pt'
    transInput: '',
    transLoading: false,
    transResult: null,
    atlasMapId: 'jesus',
    atlasPinId: 'jerusalem',
    atlasCustomPlaceId: null, // quando exibindo um local pesquisado por IA/GPS ou gazeteer
    atlasQuery: '',
    atlasSearching: false,
    atlasZoom: 1,
    atlasRealZoom: 12,
    atlasMapLayer: 'terrain', // 'satellite' | 'hybrid' | 'terrain' | 'roadmap' | 'traffic' | 'transit'
    atlasViewMode: 'vector', // 'vector' | 'satellite'
    pauloRoutes: { r1: true, r2: true, r3: true, r4: true },
    contextTab: 'measures', // 'all' | 'measures' | 'feasts' | 'archaeology'
    contextQuery: '',
    contextExpanding: false,
    convUnitId: 'talento',
    convQty: 5,
  };

  let _studyAudioSyncBound = false;
  function ensureAudioBarSync() {
    if (_studyAudioSyncBound) return;
    _studyAudioSyncBound = true;
    window.addEventListener('pregador:study-audio-change', (ev) => {
      const bar = document.getElementById('lex-inline-audio-bar');
      if (!bar) return;
      const d = ev.detail || {};
      const statusEl = bar.querySelector('#lex-audio-status-txt');
      const pauseBtn = bar.querySelector('#lex-audio-pause-btn');
      const stopBtn = bar.querySelector('#lex-audio-stop-btn');
      const rateSel = bar.querySelector('#lex-audio-rate-sel');
      const engBtn = bar.querySelector('#lex-audio-engine-btn');
      const isActive = d.status && d.status !== 'idle';
      const isLoading = d.status === 'loading';
      const isPaused = d.status === 'paused';
      const chunkInfo = Array.isArray(d.chunks) && d.chunks.length > 1 ? ` (${(d.chunkIndex || 0) + 1}/${d.chunks.length})` : '';
      if (statusEl) {
        statusEl.textContent = isLoading
          ? `⏳ Preparando áudio: ${d.title || ''}${chunkInfo}...`
          : isPaused
          ? `⏸ Pausado: ${d.title || ''}${chunkInfo}`
          : isActive
          ? `${d.fromCache ? '⚡ Cache 0ms' : '🔊 Tocando'}: ${d.title || ''}${chunkInfo}`
          : '🎙️ Pronto • Selecione Pronúncia ou Ouvir Exegese abaixo';
      }
      if (pauseBtn) {
        pauseBtn.disabled = !isActive || isLoading;
        pauseBtn.textContent = isPaused ? '▶ Retomar' : '⏸ Pausar';
        pauseBtn.className = `btn btn-xs ${isPaused ? 'btn-emerald' : 'btn-gold'}`;
      }
      if (stopBtn) stopBtn.disabled = !isActive;
      if (rateSel && d.rate) {
        const matchOpt = Array.from(rateSel.options).find((o) => Math.abs(Number(o.value) - Number(d.rate)) < 0.04);
        if (matchOpt) rateSel.value = matchOpt.value;
      }
      if (engBtn && d.audioEngineMode) {
        const isInst = d.audioEngineMode === 'instant';
        engBtn.textContent = isInst ? '⚡ Rápida (<0.1s)' : '✨ Voz HD';
        engBtn.className = `chip ${isInst ? 'active' : ''}`;
      }
    });
  }

  async function ensureLexiconLoaded() {
    if (Array.isArray(_lexiconBase)) return _lexiconBase;
    try {
      const res = await fetch('data/biblical_lexicon.json');
      if (res.ok) {
        _lexiconBase = await res.json();
        return _lexiconBase;
      }
    } catch (_) {}
    _lexiconBase = [];
    return _lexiconBase;
  }

  async function ensureContextLoaded() {
    if (_contextData) return _contextData;
    try {
      const res = await fetch('data/biblical_context.json');
      if (res.ok) {
        _contextData = await res.json();
        return _contextData;
      }
    } catch (_) {}
    _contextData = { measures: [], feasts: [], archaeology: [] };
    return _contextData;
  }

  // =========================================================================
  // DADOS DO ATLAS BÍBLICO INTERATIVO EM ALTA RESOLUÇÃO (6 MAPAS + GPS REAL)
  // =========================================================================
  const ATLAS_MAPS = [
    {
      id: 'jesus',
      title: 'Terra Santa nos Dias de Jesus',
      subtitle: 'Galileia, Samaria, Judeia, Decápolis e Pereia (Século I d.C.)',
      period: 'c. 4 a.C. – 33 d.C.',
      viewBox: '0 0 800 560',
      centerLat: 32.15,
      centerLng: 35.3,
      defaultPin: 'jerusalem',
      svgBg: `
        <defs>
          <linearGradient id="seaGrad1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#8ecae6"/>
            <stop offset="60%" stop-color="#a2d5f2"/>
            <stop offset="100%" stop-color="#7ec4e8"/>
          </linearGradient>
          <linearGradient id="landGrad1" x1="0" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stop-color="#e3ebd3"/>
            <stop offset="45%" stop-color="#eee8d5"/>
            <stop offset="100%" stop-color="#e6d9be"/>
          </linearGradient>
          <linearGradient id="hillGrad1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#c9be9e" stop-opacity="0.72"/>
            <stop offset="50%" stop-color="#d7cdb0" stop-opacity="0.55"/>
            <stop offset="100%" stop-color="#bfb28e" stop-opacity="0.45"/>
          </linearGradient>
          <linearGradient id="riftValley1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#c8dfb9" stop-opacity="0.75"/>
            <stop offset="65%" stop-color="#e1d6b8" stop-opacity="0.6"/>
            <stop offset="100%" stop-color="#d7c49e" stop-opacity="0.75"/>
          </linearGradient>
          <filter id="softHill" x="-5%" y="-5%" width="110%" height="110%">
            <feGaussianBlur stdDeviation="3.5"/>
          </filter>
        </defs>
        <rect width="800" height="560" fill="url(#landGrad1)"/>
        <!-- Relevo Topográfico Natural (estilo Google Terrain) -->
        <path d="M510,0 L800,0 L800,560 L500,560 Q525,380 515,220 Z" fill="#e5dcc5" opacity="0.65"/>
        <path d="M295,60 Q380,45 430,115 Q425,215 412,310 Q408,425 368,515 Q300,490 278,390 Q282,275 298,170 Z" fill="url(#hillGrad1)" filter="url(#softHill)"/>
        <path d="M320,95 Q372,155 378,245 Q388,355 352,465 Q318,448 312,355 Q316,250 326,160 Z" fill="#bfb08d" opacity="0.42" filter="url(#softHill)"/>
        <!-- Planícies Férteis Costeiras & Vale de Jezreel -->
        <path d="M285,0 C272,65 256,125 236,195 C215,270 182,360 128,465 L85,560 L195,560 Q255,440 285,325 Q305,235 340,185 Q300,120 315,0 Z" fill="#d8e7c5" opacity="0.68"/>
        <path d="M315,175 Q375,180 438,200 Q415,225 342,212 Z" fill="#cde1b6" opacity="0.78"/>
        <!-- Depressão do Vale do Jordão (Rift Valley) -->
        <path d="M446,65 L486,65 L482,535 L420,535 L430,220 Z" fill="url(#riftValley1)"/>
        <!-- Mar Mediterrâneo + Batimetria Costeira -->
        <path d="M0,0 L285,0 C272,65 256,125 236,195 C215,270 182,360 128,465 L85,560 L0,560 Z" fill="url(#seaGrad1)"/>
        <path d="M285,0 C272,65 256,125 236,195 C215,270 182,360 128,465 L85,560" fill="none" stroke="#c8e7f8" stroke-width="5" opacity="0.75"/>
        <path d="M285,0 C272,65 256,125 236,195 C215,270 182,360 128,465 L85,560" fill="none" stroke="#5aa9d6" stroke-width="1.5"/>
        <!-- Grade Cartográfica Discreta -->
        <g stroke="#64748b" stroke-width="0.5" stroke-opacity="0.16">
          <line x1="0" y1="140" x2="800" y2="140"/><line x1="0" y1="280" x2="800" y2="280"/><line x1="0" y1="420" x2="800" y2="420"/>
          <line x1="200" y1="0" x2="200" y2="560"/><line x1="400" y1="0" x2="400" y2="560"/><line x1="600" y1="0" x2="600" y2="560"/>
        </g>
        <!-- Monte Hermom -->
        <polygon points="488,24 452,68 524,68" fill="#cbd5e1" stroke="#94a3b8" stroke-width="1"/>
        <polygon points="488,24 475,41 501,41" fill="#ffffff" opacity="0.9"/>
        <text x="488" y="17" fill="#334155" font-size="10.5" text-anchor="middle" font-weight="800">▲ Mt. Hermom (2.814m)</text>
        <!-- Mar da Galileia -->
        <path d="M460,124 C475,124 486,140 482,163 C478,181 467,192 455,190 C444,187 441,165 446,144 C449,130 454,124 460,124 Z" fill="#7fc3eb" stroke="#3b97cc" stroke-width="1.4"/>
        <!-- Rio Jordão (sinuoso) -->
        <path d="M467,72 Q471,98 463,125 M458,190 C452,218 466,246 456,276 C448,304 464,332 453,360 C448,374 452,382 451,390" fill="none" stroke="#4da6dc" stroke-width="3.2" stroke-linecap="round"/>
        <!-- Mar Morto (com Península de Lisan) -->
        <path d="M444,390 C464,390 473,416 470,455 C468,472 456,478 456,486 C456,494 466,502 462,520 C456,530 448,532 440,530 C429,527 424,492 428,452 C431,418 434,390 444,390 Z" fill="#77bde8" stroke="#3b97cc" stroke-width="1.4"/>
        <!-- Estradas Romanas / Rotas Bíblicas -->
        <path d="M158,518 Q220,415 265,305 Q315,215 395,180 Q440,152 475,122 Q525,85 595,45" fill="none" stroke="#d97706" stroke-width="2" stroke-dasharray="6,4" opacity="0.78"/>
        <text x="195" y="458" fill="#92400e" font-size="10.5" font-weight="700" font-style="italic" transform="rotate(-54 195 458)">Via Maris (Rota do Mar)</text>
        <path d="M350,495 Q365,420 374,365 Q384,300 375,245" fill="none" stroke="#b45309" stroke-width="1.8" stroke-dasharray="4,4" opacity="0.72"/>
        <!-- Rótulos Geográficos Limpos estilo Google Maps -->
        <text x="108" y="205" fill="#1e5a82" font-size="14" font-weight="800" letter-spacing="2.2" text-anchor="middle" opacity="0.85">MAR</text>
        <text x="108" y="224" fill="#1e5a82" font-size="14" font-weight="800" letter-spacing="2.2" text-anchor="middle" opacity="0.85">MEDITERRÂNEO</text>
        <text x="392" y="122" fill="#475569" font-size="12" font-weight="800" letter-spacing="2.2">GALILEIA</text>
        <text x="348" y="258" fill="#475569" font-size="12" font-weight="800" letter-spacing="2.2">SAMARIA</text>
        <text x="315" y="452" fill="#475569" font-size="12" font-weight="800" letter-spacing="2.2">JUDEIA</text>
        <text x="565" y="205" fill="#57534e" font-size="12" font-weight="800" letter-spacing="2">DECÁPOLIS</text>
        <text x="530" y="342" fill="#57534e" font-size="12" font-weight="800" letter-spacing="2">PEREIA</text>
        <text x="502" y="156" fill="#0369a1" font-size="10.5" font-weight="800">Mar da Galileia</text>
        <text x="502" y="169" fill="#0284c7" font-size="9.5" font-weight="700">(-212 m)</text>
        <text x="485" y="462" fill="#0369a1" font-size="10.5" font-weight="800">Mar Morto</text>
        <text x="485" y="475" fill="#0284c7" font-size="9.5" font-weight="700">(-430 m)</text>
        <!-- Escala Cartográfica -->
        <g transform="translate(24, 530)">
          <rect x="0" y="0" width="110" height="20" rx="5" fill="rgba(255,255,255,0.85)" stroke="#cbd5e1"/>
          <line x1="12" y1="13" x2="96" y2="13" stroke="#334155" stroke-width="2"/>
          <line x1="12" y1="9" x2="12" y2="14" stroke="#334155" stroke-width="2"/>
          <line x1="54" y1="10" x2="54" y2="14" stroke="#334155" stroke-width="1.5"/>
          <line x1="96" y1="9" x2="96" y2="14" stroke="#334155" stroke-width="2"/>
          <text x="54" y="8" fill="#334155" font-size="8.5" font-weight="800" text-anchor="middle">0 — 25 — 50 km</text>
        </g>
      `,
      pins: [
        {
          id: 'jerusalem',
          name: 'Jerusalém',
          original: 'יְרוּשָׁלַיִם (Yerushalayim) / Ἱεροσόλυμα',
          etymology: 'Fundação de Paz / Cidade da Paz',
          x: 376,
          y: 382,
          lat: 31.7767,
          lng: 35.2345,
          altitude: '+754 m acima do nível do mar',
          region: 'Montes da Judeia',
          summary: 'Capital espiritual de Israel, sede do Templo de Herodes e palco da crucificação, ressurreição de Jesus e do derramamento do Espírito no Pentecostes.',
          geography: 'Construída sobre cumes montanhosos cercados por vales profundos (Cedrom a leste, Hinom a sul/oeste), explicando por que a Bíblia sempre fala em "subir a Jerusalém" e por que Salmos 125:2 celebra os montes ao redor dela.',
          archaeology: 'Muro das Lamentações (muro de contenção de Herodes), Escadarias do Sul, Tanque de Betesda, Tanque de Siloé e Túnel de Ezequias.',
          verses: ['Salmos 122:1-6', 'Salmos 125:2', 'Mateus 21:1-11', 'Lucas 24:47', 'Atos 1:8'],
        },
        {
          id: 'cafarnaum',
          name: 'Cafarnaum',
          original: 'כְּפַר נַחוּם (Kefar Nachum)',
          etymology: 'Aldeia de Naum / Aldeia da Consolação',
          x: 465,
          y: 132,
          lat: 32.8803,
          lng: 35.5753,
          altitude: '-208 m abaixo do nível do mar',
          region: 'Margem Norte do Mar da Galileia',
          summary: 'Base operacional do ministério galileu de Jesus ("Sua própria cidade", Mt 9:1), residência de Pedro e André e local do chamado de Mateus na coletoria.',
          geography: 'Situada estrategicamente na Via Maris, rota internacional que ligava o Egito a Damasco. Essa posição explica a presença de um centurião romano (Lc 7) e de um posto aduaneiro (Mt 9:9).',
          archaeology: 'Fundações de basalto negro da sinagoga do 1º século onde Jesus pregou o Discurso do Pão da Vida (Jo 6:59) e a insula identificada como a casa da sogra de Pedro.',
          verses: ['Mateus 4:13', 'Marcos 1:21-34', 'Lucas 7:1-10', 'João 6:59'],
        },
        {
          id: 'nazare',
          name: 'Nazaré',
          original: 'נָצְרַת (Natsrat) / Ναζαρέτ',
          etymology: 'Renovo / Rebento (eco profético de Netser em Isaías 11:1)',
          x: 378,
          y: 175,
          lat: 32.7019,
          lng: 35.3035,
          altitude: '+350 m acima do nível do mar',
          region: 'Baixa Galileia',
          summary: 'Pequeno vilarejo agrícola onde o anjo Gabriel anunciou a encarnação a Maria e onde Jesus cresceu trabalhando como tekton (carpinteiro/construtor).',
          geography: 'Aninhada em uma bacia nas colinas a apenas 6 km da grandiosa cidade greco-romana de Séforis e com vista panorâmica do Vale de Jezreel.',
          archaeology: 'Escavações comprovaram habitações escavadas na rocha, lagares e cisternas agrícolas do século I d.C., estimando população entre 200 e 400 habitantes.',
          verses: ['Isaías 11:1', 'Lucas 1:26', 'Lucas 2:51', 'Lucas 4:16-30', 'João 1:46'],
        },
        {
          id: 'jerico',
          name: 'Jericó',
          original: 'יְרִיחוֹ (Yericho)',
          etymology: 'Cidade das Palmeiras / Fragrância / Lua',
          x: 432,
          y: 368,
          lat: 31.8667,
          lng: 35.45,
          altitude: '-258 m abaixo do nível do mar (uma das cidades mais baixas e antigas do mundo)',
          region: 'Vale do Jordão',
          summary: 'Oásis fértil no deserto da Judeia, palco da cura do cego Bartimeu e da conversão do publicano Zaqueu; cenário geográfico exato da Parábola do Bom Samaritano.',
          geography: 'A estrada de Jerusalém (+754m) para Jericó (-258m) despenca mais de 1.000 metros em apenas 27 km através de desfiladeiros áridos (Wadi Qelt), explicando "descia um homem de Jerusalém para Jericó e caiu nas mãos de salteadores" (Lc 10:30).',
          archaeology: 'Palácios de inverno de Herodes, o Grande (Jericó do NT), e muralhas antigas em Tel es-Sultan (Jericó de Josué).',
          verses: ['Josué 6:1-20', 'Lucas 10:30', 'Lucas 18:35-43', 'Lucas 19:1-10'],
        },
        {
          id: 'belem',
          name: 'Belém da Judeia',
          original: 'בֵּית לֶחֶם (Beit Lechem)',
          etymology: 'Casa do Pão',
          x: 368,
          y: 412,
          lat: 31.7054,
          lng: 35.2024,
          altitude: '+775 m acima do nível do mar',
          region: 'Montes da Judeia (9 km ao sul de Jerusalém)',
          summary: 'Cidade de Boaz e Rute, berço do rei Davi e local profetizado por Miqueias 5:2 para o nascimento de Jesus, o Pão Vivo que desceu do céu.',
          geography: 'Situada sobre a crista fértil onde pastores guardavam rebanhos destinados aos sacrifícios do Templo (Migdal Eder — Torre do Rebanho).',
          archaeology: 'Basílica da Natividade construída no séc. IV sobre a gruta venerada desde o séc. II (Justino Mártir e Orígenes).',
          verses: ['Rute 1:19', '1 Samuel 16:1', 'Miqueias 5:2', 'Lucas 2:4-15'],
        },
        {
          id: 'cesareia-filipe',
          name: 'Cesareia de Filipe',
          original: 'Καισάρεια Φιλίππου (Banias)',
          etymology: 'Cidade de César (Filipe o Tetrarca)',
          x: 472,
          y: 74,
          lat: 33.2484,
          lng: 35.6944,
          altitude: '+380 m (sopé do Monte Hermom)',
          region: 'Extremo Norte — Nascentes do Rio Jordão',
          summary: 'Cenário da confissão de Pedro ("Tu és o Cristo, o Filho do Deus vivo") e da promessa "as portas do inferno não prevalecerão contra a minha igreja" (Mt 16:18).',
          geography: 'Em frente a um imenso paredão rochoso com uma gruta profunda de onde jorrava água — considerada no paganismo local a "porta do Hades" (santuário do deus Pã)! Jesus escolheu esse cenário exato para proclamar a vitória da Igreja.',
          archaeology: 'Nichos esculpidos na rocha do Templo de Pã, templo de mármore branco de Augusto erguido por Herodes e nascentes caudalosas de Banias.',
          verses: ['Mateus 16:13-20', 'Marcos 8:27-30'],
        },
        {
          id: 'sicar',
          name: 'Sicar / Poço de Jacó (Samaria)',
          original: 'Συχάρ / שְׁכֶם (Siquém)',
          etymology: 'Ombro / Cume entre os montes Ebal e Gerizim',
          x: 378,
          y: 280,
          lat: 32.2094,
          lng: 35.2853,
          altitude: '+510 m (vale entre Mt. Gerizim e Mt. Ebal)',
          region: 'Samaria Central',
          summary: 'Local do encontro transformador de Jesus com a mulher samaritana ao meio-dia (João 4), revelando a verdadeira adoração "em espírito e em verdade".',
          geography: 'Ao dizer "nossos pais adoraram neste monte" (Jo 4:20), a mulher apontava literalmente para o Monte Gerizim logo acima do poço, onde os samaritanos tinham seu templo rival.',
          archaeology: 'O Poço de Jacó, escavado em rocha sólida com mais de 35 metros de profundidade, existe e fornece água fresca até hoje.',
          verses: ['Gênesis 33:18-20', 'Deuteronômio 27:12', 'João 4:4-42'],
        },
        {
          id: 'cesareia-maritima',
          name: 'Cesareia Marítima',
          original: 'Καισάρεια Παράλιος',
          etymology: 'Porto Imperial de César',
          x: 244,
          y: 230,
          lat: 32.5,
          lng: 34.89,
          altitude: 'Nível do mar (0 m)',
          region: 'Planície Costeira do Mediterrâneo',
          summary: 'Sede administrativa dos governadores romanos (Pilatos, Félix, Festo), casa do centurião Cornélio (Pentecostes dos Gentios, At 10) e prisão de Paulo por dois anos.',
          geography: 'Construída por Herodes com o primeiro porto artificial de águas profundas feito de concreto hidráulico submerso no Mediterrâneo.',
          archaeology: 'Teatro romano (onde foi encontrada a Pedra de Pôncio Pilatos), hipódromo, palácio de Herodes sobre o mar e aqueduto monumental.',
          verses: ['Atos 10:1-48', 'Atos 12:19-23', 'Atos 23:23-26:32'],
        },
      ],
    },
    {
      id: 'jerusalem',
      title: 'Jerusalém no 1º Século (Templo & Paixão)',
      subtitle: 'Planta Topográfica dos Eventos da Semana da Paixão e Atos',
      period: 'c. 30–70 d.C.',
      viewBox: '0 0 800 560',
      centerLat: 31.778,
      centerLng: 35.235,
      defaultPin: 'templo',
      svgBg: `
        <rect width="800" height="560" fill="#ede8db"/>
        <!-- Curvas Topográficas & Vales (estilo Google Terrain) -->
        <path d="M535,0 C552,140 526,300 544,560 L608,560 C596,300 618,140 600,0 Z" fill="#d8e3cd" opacity="0.9"/>
        <path d="M568,0 C578,150 562,310 576,560" fill="none" stroke="#7ec4e8" stroke-width="2.2" stroke-dasharray="5,4"/>
        <text x="572" y="455" fill="#1e5a82" font-size="11" font-weight="800" transform="rotate(-86 572 455)">VALE DO CEDROM</text>
        <path d="M50,355 Q138,510 395,525 Q512,528 575,512 L575,560 L50,560 Z" fill="#dcd2bc" opacity="0.9"/>
        <text x="275" y="544" fill="#991b1b" font-size="11" font-weight="800" letter-spacing="1.5">VALE DE HINOM (GEENA)</text>
        <!-- Monte das Oliveiras (Leste — verde topográfico) -->
        <path d="M610,0 L800,0 L800,560 L610,560 C598,320 622,160 610,0 Z" fill="#d4e5c0"/>
        <ellipse cx="715" cy="240" rx="68" ry="155" fill="#c3daa8" opacity="0.55"/>
        <text x="715" y="128" fill="#166534" font-size="13" font-weight="900" text-anchor="middle">MONTE DAS</text>
        <text x="715" y="145" fill="#166534" font-size="13" font-weight="900" text-anchor="middle">OLIVEIRAS</text>
        <text x="715" y="161" fill="#15803d" font-size="10.5" font-weight="700" text-anchor="middle">(+815 m)</text>
        <!-- Malha de Ruas / Arruamento do 1º Século -->
        <path d="M210,130 L515,130 L525,360 L450,485 L220,465 L145,355 L170,210 Z" fill="#f7f3e8" stroke="#b45309" stroke-width="3.5" stroke-linejoin="round"/>
        <g stroke="#d6cfc0" stroke-width="1.2">
          <line x1="210" y1="220" x2="370" y2="220"/><line x1="175" y1="295" x2="370" y2="295"/><line x1="205" y1="375" x2="395" y2="375"/>
          <line x1="265" y1="130" x2="265" y2="465"/><line x1="335" y1="130" x2="335" y2="472"/>
        </g>
        <!-- Esplanada do Templo de Herodes -->
        <rect x="370" y="152" width="136" height="190" rx="4" fill="#efe4c6" stroke="#d97706" stroke-width="2.5"/>
        <rect x="412" y="218" width="54" height="62" rx="3" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>
        <text x="439" y="246" fill="#78350f" font-size="9.5" font-weight="900" text-anchor="middle">SANTO</text>
        <text x="439" y="258" fill="#78350f" font-size="9.5" font-weight="900" text-anchor="middle">TEMPLO</text>
        <!-- Cidade de Davi -->
        <path d="M405,346 L495,346 L445,475 L395,465 Z" fill="#e6dcc6" stroke="#92400e" stroke-width="1.5" stroke-dasharray="4,3"/>
        <text x="444" y="405" fill="#78350f" font-size="10.5" font-weight="800" text-anchor="middle">Cidade de</text>
        <text x="444" y="418" fill="#78350f" font-size="10.5" font-weight="800" text-anchor="middle">Davi</text>
        <!-- Cidade Alta -->
        <text x="275" y="338" fill="#475569" font-size="12" font-weight="800" text-anchor="middle">CIDADE ALTA</text>
        <text x="275" y="353" fill="#64748b" font-size="9.8" font-weight="600" text-anchor="middle">(Palácio de Herodes &amp; Caifás)</text>
        <!-- Rota da Paixão (Via Dolorosa) -->
        <path d="M245,402 Q415,430 595,280 M625,270 Q510,275 315,365 Q310,240 245,170" fill="none" stroke="#dc2626" stroke-width="2.4" stroke-dasharray="6,4" opacity="0.88"/>
        <!-- Escala -->
        <g transform="translate(22, 528)">
          <rect x="0" y="0" width="110" height="20" rx="5" fill="rgba(255,255,255,0.88)" stroke="#cbd5e1"/>
          <line x1="12" y1="13" x2="96" y2="13" stroke="#334155" stroke-width="2"/>
          <text x="54" y="8" fill="#334155" font-size="8.5" font-weight="800" text-anchor="middle">0 — 250 — 500 m</text>
        </g>
      `,
      pins: [
        {
          id: 'templo',
          name: 'Templo de Herodes (Monte Moriá)',
          original: 'בֵּית הַמִּקְדָּשׁ (Beit HaMikdash) / τὸ ἱερόν',
          etymology: 'Casa do Santuário',
          x: 438,
          y: 245,
          lat: 31.7781,
          lng: 35.2354,
          altitude: '+743 m',
          region: 'Monte Moriá (Mesmo monte do sacrifício de Isaque em Gn 22)',
          summary: 'Centro do culto de Israel ampliado por Herodes; local da apresentação de Jesus menino, da purificação do Templo, do rasgar do véu na cruz e da pregação apostólica no Pórtico de Salomão.',
          geography: 'A esplanada artificial construída por Herodes media cerca de 144.000 m² (equivalente a ~20 campos de futebol), com o Pátio dos Gentios, das Mulheres, de Israel, dos Sacerdotes, Santo Lugar e Santo dos Santos.',
          archaeology: 'Pedras gigantescas de fundação (algumas com mais de 500 toneladas), inscrição de advertência do Pátio dos Gentios e pedra do "Lugar do Toque da Trombeta".',
          verses: ['2 Crônicas 3:1', 'João 2:19-21', 'Mateus 27:51', 'Atos 3:11'],
        },
        {
          id: 'getsemani',
          name: 'Jardim do Getsêmani',
          original: 'גַּת שְׁמָנִים (Gat Shemanim)',
          etymology: 'Prensa de Azeite (Lagar de Olivas)',
          x: 632,
          y: 266,
          lat: 31.7794,
          lng: 35.2396,
          altitude: '+720 m (base do Monte das Oliveiras)',
          region: 'Encosta Oeste do Monte das Oliveiras',
          summary: 'Olival onde Jesus orou em agonia ("Abba, Pai... não seja o que eu quero, mas o que tu queres") e foi entregue por Judas na noite da Páscoa.',
          geography: 'Fica logo após atravessar o ribeiro do Cedrom saindo da Cidade Velha. O nome "Prensa de Azeite" retrata profeticamente o esmagamento espiritual suportado por Cristo sob o peso dos nossos pecados.',
          archaeology: 'Oliveiras milenares (raízes datadas por análise botânica de séculos antigos) e caverna com lagar de azeite subterrâneo adjacente.',
          verses: ['Mateus 26:36-46', 'Marcos 14:32-42', 'Lucas 22:39-46', 'João 18:1'],
        },
        {
          id: 'golgota',
          name: 'Gólgota (Calvário)',
          original: 'גָּלְגָּלְתָּא (Gulgulta — Aramaico) / Κρανίον',
          etymology: 'Lugar da Caveira',
          x: 245,
          y: 162,
          lat: 31.7785,
          lng: 35.2296,
          altitude: '+758 m (fora da Segunda Muralha do séc. I)',
          region: 'Noroeste da muralha do 1º século',
          summary: 'Pedreira elevada junto a uma estrada movimentada fora da muralha da cidade onde Jesus foi crucificado e, em um jardim adjacente com túmulo novo na rocha, ressuscitou ao terceiro dia.',
          geography: 'Conforme Hebreus 13:12, Jesus sofreu "fora da porta" da cidade. A Terceira Muralha só foi construída por Herodes Agripa uma década depois da crucificação.',
          archaeology: 'Escavações sob a Igreja do Santo Sepulcro revelaram pedreira do séc. I a.C., restos de jardim e túmulos judaicos do tipo kokhim da era do Segundo Templo.',
          verses: ['Mateus 27:33', 'João 19:17-20', 'João 19:41', 'Hebreus 13:12'],
        },
        {
          id: 'betesda',
          name: 'Tanque de Betesda',
          original: 'בֵּית חֶסְדָּא (Beit Chesda — Aramaico)',
          etymology: 'Casa de Misericórdia',
          x: 468,
          y: 112,
          lat: 31.7814,
          lng: 35.2361,
          altitude: '+735 m (junto à Porta das Ovelhas)',
          region: 'Norte do Templo',
          summary: 'Reservatório de cinco pavilhões onde Jesus curou o paralítico de 38 anos com uma palavra soberana: "Levanta-te, toma o teu leito e anda" (João 5:8).',
          geography: 'Alimentado por águas pluviais de um vale secundário ao norte do Templo, usado para purificações rituais e abastecimento.',
          archaeology: 'Durante séculos críticos duvidaram dos "cinco pavilhões" descritos por João; em 1888 a arqueologia desenterrou exatamente dois tanques gêmeos cercados por 4 pórticos externos e 1 central = 5 pavilhões!',
          verses: ['João 5:1-15'],
        },
        {
          id: 'siloe',
          name: 'Tanque de Siloé',
          original: 'שִׁלוֹחַ (Shiloach) / Σιλωάμ',
          etymology: 'Enviado (João 9:7)',
          x: 425,
          y: 462,
          lat: 31.7706,
          lng: 35.2351,
          altitude: '+625 m (extremidade sul da Cidade de Davi)',
          region: 'Saída do Túnel de Ezequias',
          summary: 'Grande tanque público onde Jesus mandou o cego de nascença lavar os olhos (João 9:7) e de onde os sacerdotes retiravam água viva na Festa dos Tabernáculos (João 7:37).',
          geography: 'Recebia água corrente diretamente da Fonte de Giom através dos 533 metros do Túnel de Ezequias — água "viva" (corrente) ideal para purificação dos peregrinos que subiam ao Templo.',
          archaeology: 'Descoberto acidentalmente em 2004 durante reparo de tubulação: ampla piscina monumental com degraus largos de pedra do século I d.C. e moedas da Revolta Judaica (66–70 d.C.).',
          verses: ['2 Reis 20:20', 'Isaías 8:6', 'João 7:37-38', 'João 9:1-11'],
        },
        {
          id: 'cenaculo',
          name: 'Cenáculo / Monte Sião (Cidade Alta)',
          original: 'ὑπερῷον (hyperōon — Sala Superior)',
          etymology: 'Salão Superior da Última Ceia',
          x: 245,
          y: 404,
          lat: 31.7717,
          lng: 35.2291,
          altitude: '+765 m',
          region: 'Sudoeste da Cidade Alta',
          summary: 'Local tradicional da Última Ceia (instituição da Nova Aliança), do lava-pés, das aparições do Cristo ressurreto e da reunião de oração dos 120 discípulos antes do Pentecostes.',
          geography: 'Bairro residencial mais elevado de Jerusalém no séc. I, próximo à casa do sumo sacerdote Caifás.',
          archaeology: 'Fundações da antiga Sinagoga dos Apóstolos (séc. I–IV) preservadas abaixo da estrutura cruzada atual.',
          verses: ['Lucas 22:12-20', 'João 13–17', 'Atos 1:13-14', 'Atos 2:1-4'],
        },
      ],
    },
    {
      id: 'paulo',
      title: 'Viagens de Paulo & 7 Igrejas do Apocalipse',
      subtitle: 'Expansão do Evangelho no Mediterrâneo (Atos 13–28 & Apocalipse 2–3)',
      period: 'c. 46–95 d.C.',
      viewBox: '0 0 800 560',
      centerLat: 38.2,
      centerLng: 25.0,
      defaultPin: 'efeso',
      hasRoutes: true,
      svgBg: `
        <defs>
          <linearGradient id="medSea" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#8ecae6"/>
            <stop offset="100%" stop-color="#a8daf4"/>
          </linearGradient>
        </defs>
        <rect width="800" height="560" fill="url(#medSea)"/>
        <!-- Grade Náutica Sutil -->
        <g stroke="#1e5a82" stroke-width="0.5" stroke-opacity="0.16">
          <line x1="0" y1="140" x2="800" y2="140"/><line x1="0" y1="280" x2="800" y2="280"/><line x1="0" y1="420" x2="800" y2="420"/>
          <line x1="200" y1="0" x2="200" y2="560"/><line x1="400" y1="0" x2="400" y2="560"/><line x1="600" y1="0" x2="600" y2="560"/>
        </g>
        <!-- Itália -->
        <path d="M35,100 Q72,102 100,114 Q142,175 175,235 L210,260 Q204,282 190,295 L155,342 L126,332 L120,270 Q94,230 70,195 L20,165 Z" fill="#e5e9d3" stroke="#94a3b8" stroke-width="1.3"/>
        <!-- Sicília & Malta -->
        <path d="M105,345 L148,342 L135,382 L95,368 Z" fill="#e5e9d3" stroke="#94a3b8" stroke-width="1.1"/>
        <circle cx="136" cy="412" r="6" fill="#ebe4ce" stroke="#94a3b8" stroke-width="1"/>
        <!-- Grécia & Macedônia -->
        <path d="M230,90 Q310,85 385,95 L410,165 Q376,174 350,185 L340,250 L368,295 L322,338 L280,315 L252,225 L220,175 Z" fill="#dde5cc" stroke="#94a3b8" stroke-width="1.3"/>
        <!-- Creta -->
        <path d="M342,402 Q392,400 442,408 L438,425 Q388,426 340,420 Z" fill="#e5e0ca" stroke="#94a3b8" stroke-width="1.2"/>
        <!-- Ásia Menor (Turquia Atual — relevo anatólico) -->
        <path d="M430,115 Q585,98 745,105 Q766,185 760,260 L720,310 Q672,324 625,318 Q572,336 525,335 Q482,332 450,322 L432,240 L418,165 Z" fill="#ebe3ce" stroke="#94a3b8" stroke-width="1.4"/>
        <ellipse cx="600" cy="210" rx="115" ry="52" fill="#dfd3b6" opacity="0.65"/>
        <!-- Síria & Israel -->
        <path d="M720,310 L760,260 L800,260 L800,560 L665,560 Q674,515 682,470 Q692,420 705,380 Z" fill="#e9dec3" stroke="#94a3b8" stroke-width="1.3"/>
        <!-- Chipre -->
        <path d="M582,368 Q615,356 642,362 Q630,382 590,382 Z" fill="#e5dec8" stroke="#94a3b8" stroke-width="1.2"/>
        <!-- Rótulos Regionais -->
        <text x="72" y="150" fill="#475569" font-size="11" font-weight="800" letter-spacing="1.5">ITÁLIA</text>
        <text x="290" y="140" fill="#475569" font-size="11" font-weight="800" letter-spacing="1.5">MACEDÔNIA</text>
        <text x="278" y="275" fill="#475569" font-size="11" font-weight="800" letter-spacing="1.5">ACAIA</text>
        <text x="580" y="195" fill="#57534e" font-size="12.5" font-weight="800" letter-spacing="2" text-anchor="middle">ÁSIA MENOR (GALÁCIA / ÁSIA)</text>
        <text x="295" y="468" fill="#1e5a82" font-size="14" font-weight="800" letter-spacing="3" opacity="0.85">MAR MEDITERRÂNEO</text>
        <text x="392" y="255" fill="#1e5a82" font-size="10.5" font-weight="700" opacity="0.85">Mar Egeu</text>
        <!-- Rotas de Paulo (alto contraste sobre Google Terrain) -->
        <path data-paulo-route="r1" d="M715,332 Q660,365 612,370 Q570,350 568,312 L592,248 L632,265 L568,312 Q650,328 715,332" fill="none" stroke="#059669" stroke-width="3" stroke-dasharray="6,3"/>
        <path data-paulo-route="r2" d="M715,332 L685,290 L632,265 L525,215 L442,188 L370,152 L335,172 L345,278 L312,295 Q380,315 456,282 Q550,415 692,485 L715,332" fill="none" stroke="#2563eb" stroke-width="3"/>
        <path data-paulo-route="r3" d="M715,332 L640,260 L545,245 L456,282 L440,185 L370,152 L312,295 L456,282 Q550,395 692,485" fill="none" stroke="#d97706" stroke-width="2.8" stroke-dasharray="4,3"/>
        <path data-paulo-route="r4" d="M692,485 L704,420 Q600,340 495,355 Q420,425 350,420 Q230,435 136,412 L138,358 L108,215 L85,175" fill="none" stroke="#dc2626" stroke-width="3" stroke-dasharray="8,4"/>
        <g transform="translate(24, 528)">
          <rect x="0" y="0" width="122" height="20" rx="5" fill="rgba(255,255,255,0.88)" stroke="#cbd5e1"/>
          <line x1="12" y1="13" x2="108" y2="13" stroke="#334155" stroke-width="2"/>
          <text x="60" y="8" fill="#334155" font-size="8.5" font-weight="800" text-anchor="middle">0 — 250 — 500 km</text>
        </g>
      `,
      pins: [
        {
          id: 'efeso',
          name: 'Éfeso (1ª das 7 Igrejas)',
          original: 'Ἔφεσος (Ephesos)',
          etymology: 'Desejável / Capital da Província Romana da Ásia',
          x: 456,
          y: 282,
          lat: 37.9497,
          lng: 27.3639,
          altitude: 'Nível do mar (porto antigo hoje assoreado)',
          region: 'Costa Oeste da Ásia Menor (Turquia)',
          summary: 'Principal centro missionário de Paulo na 3ª viagem (ensinou diariamente na Escola de Tirano por 2 anos, alcançando toda a Ásia, At 19:10), igreja pastoreada por Timóteo e pelo apóstolo João.',
          geography: 'Metrópole cosmopolita de ~250 mil habitantes, ponto de encontro de rotas marítimas e terrestres, famosa pelo Templo de Ártemis (uma das 7 maravilhas do mundo antigo).',
          archaeology: 'Grande Teatro para 24.000 pessoas (onde ocorreu o tumulto de Demétrio em Atos 19:29), Biblioteca de Celso e Via Arcadiana impecavelmente preservadas.',
          verses: ['Atos 19:1-41', 'Efésios 1:1', '1 Timóteo 1:3', 'Apocalipse 2:1-7'],
        },
        {
          id: 'antioquia',
          name: 'Antioquia da Síria',
          original: 'Ἀντιόχεια (Antiocheia)',
          etymology: 'Fundada por Seleuco I em honra a seu pai Antíoco',
          x: 715,
          y: 332,
          lat: 36.2021,
          lng: 36.1604,
          altitude: '+67 m (às margens do Rio Orontes)',
          region: 'Síria Romana',
          summary: 'Terceira maior cidade do Império Romano, igreja multicultural onde os discípulos foram chamados "cristãos" pela primeira vez (At 11:26) e base enviadora das 3 viagens missionárias de Paulo.',
          geography: 'A 25 km do porto de Selêucia, conectando o Oriente (Mesopotâmia/Pérsia) ao Mediterrâneo.',
          archaeology: 'Mosaicos romanos extraordinários de Daphne e a antiga Igreja-Gruta de São Pedro.',
          verses: ['Atos 11:19-26', 'Atos 13:1-3', 'Gálatas 2:11'],
        },
        {
          id: 'filipos',
          name: 'Filipos',
          original: 'Φίλιπποι (Philippoi)',
          etymology: 'Cidade de Filipe II da Macedônia',
          x: 370,
          y: 152,
          lat: 41.0128,
          lng: 24.2869,
          altitude: '+70 m (na Via Egnácia)',
          region: 'Macedônia (Europa)',
          summary: 'Primeira igreja plantada no continente europeu (At 16), iniciada com a conversão de Lídia à beira do rio e do carcereiro após o terremoto enquanto Paulo e Silas cantavam na prisão.',
          geography: 'Colônia romana privilegiada (cidadania romana plena) — por isso Paulo escreve aos filipenses: "a nossa cidadania (politeuma) está nos céus" (Fp 3:20)!',
          archaeology: 'Ruínas da Via Egnácia, fórum romano, teatro e antiga cripta tradicionalmente ligada à prisão de Paulo.',
          verses: ['Atos 16:12-40', 'Filipenses 1:1', 'Filipenses 3:20'],
        },
        {
          id: 'corinto',
          name: 'Corinto',
          original: 'Κόρινθος (Korinthos)',
          etymology: 'Senhora dos Dois Mares',
          x: 312,
          y: 295,
          lat: 37.9056,
          lng: 22.8803,
          altitude: '+80 m (sob o imponente Acrocorinto de 575m)',
          region: 'Istmo da Acaia (Grécia)',
          summary: 'Cidade portuária riquíssima e moralmente dissoluta onde Paulo trabalhou fazendo tendas com Áquila e Priscila por 18 meses (At 18) e para a qual escreveu 1 e 2 Coríntios.',
          geography: 'Construída no estreito istmo de 6 km entre dois portos (Cencreia e Lequeu), sede dos Jogos Ístmicos — inspirando as metáforas esportivas de Paulo em 1 Co 9:24-27.',
          archaeology: 'Tribunal (Bema) de Gálio (At 18:12 — marco cronológico absoluto do NT: 51/52 d.C.), inscrição de Erasto (Rm 16:23) e Templo de Apolo.',
          verses: ['Atos 18:1-18', '1 Coríntios 1:2', '1 Coríntios 9:24-27', 'Romanos 16:23'],
        },
        {
          id: 'atenas',
          name: 'Atenas (Areópago)',
          original: 'Ἀθῆναι (Athēnai)',
          etymology: 'Capital Intelectual e Filosófica do Mundo Antigo',
          x: 345,
          y: 278,
          lat: 37.9722,
          lng: 23.7233,
          altitude: '+115 m (Colina do Areópago ao lado da Acrópole)',
          region: 'Ática, Grécia',
          summary: 'Palco do célebre discurso apologético de Paulo no Areópago (At 17:22-31), usando o altar "Ao Deus Desconhecido" para pregar o Criador e a ressurreição de Cristo aos filósofos estoicos e epicureus.',
          geography: 'A colina rochosa do Areópago fica diretamente abaixo do Partenon repleto de ídolos, explicando por que o espírito de Paulo "se revoltava ao ver a cidade cheia de ídolos" (At 17:16).',
          archaeology: 'Rocha original do Areópago com placa em bronze gravada com o sermão completo de Atos 17 em grego.',
          verses: ['Atos 17:16-34'],
        },
        {
          id: 'patmos',
          name: 'Ilha de Patmos',
          original: 'Πάτμος (Patmos)',
          etymology: 'Ilha Rochosa de Exílio no Mar Egeu',
          x: 428,
          y: 318,
          lat: 37.3144,
          lng: 26.5472,
          altitude: 'Ilha vulcânica de 34 km² a 60 km de Éfeso',
          region: 'Dodecaneso, Mar Egeu',
          summary: 'Colônia penal romana onde o idoso apóstolo João foi exilado sob o imperador Domiciano e recebeu a revelação gloriosa do livro do Apocalipse (Ap 1:9).',
          geography: 'Localizada estrategicamente de frente para a rota postal circular das 7 Igrejas da Ásia (Éfeso, Esmirna, Pérgamo, Tiatira, Sardes, Filadélfia e Laodiceia).',
          archaeology: 'Gruta do Apocalipse preservada na encosta da ilha.',
          verses: ['Apocalipse 1:9-11'],
        },
        {
          id: 'roma',
          name: 'Roma',
          original: 'Ῥώμη (Rhōmē)',
          etymology: 'Capital do Império Romano',
          x: 85,
          y: 175,
          lat: 41.8902,
          lng: 12.4922,
          altitude: '+37 m (Sete Colinas às margens do Tibre)',
          region: 'Lácio, Itália',
          summary: 'Meta missionária de Paulo (At 28:14-31), onde pregou "o Reino de Deus com toda a intrepidez, sem impedimento algum" durante prisão domiciliar e escreveu Efésios, Filipenses, Colossenses e Filemom.',
          geography: 'Ponto central de toda a malha viária do Império (Via Ápia), garantindo que o evangelho irradiasse até os confins da terra.',
          archaeology: 'Via Ápia Antiga, Fórum Romano, Prisão Mamertina e catacumbas cristãs primitivas.',
          verses: ['Romanos 1:15-16', 'Atos 28:14-31', 'Filipenses 1:12-13', '2 Timóteo 4:6-8'],
        },
      ],
    },
    {
      id: 'crescente',
      title: 'Crescente Fértil, Patriarcas & Exílios',
      subtitle: 'De Ur dos Caldeus ao Egito — Jornada de Abraão, Assíria e Babilônia',
      period: 'c. 2100 – 538 a.C.',
      viewBox: '0 0 800 560',
      centerLat: 33.0,
      centerLng: 41.0,
      defaultPin: 'ur',
      svgBg: `
        <rect width="800" height="560" fill="#eee5cf"/>
        <!-- Relevo Montanhoso Zagros / Tauro -->
        <path d="M300,0 L800,0 L800,295 Q685,240 580,145 Q440,70 300,90 Z" fill="#ddd2b5"/>
        <!-- Mar Mediterrâneo -->
        <path d="M0,115 Q120,122 238,142 Q225,235 215,310 Q168,355 128,362 L0,350 Z" fill="#95cde8" stroke="#5aa9d6" stroke-width="1.4"/>
        <!-- Mar Vermelho -->
        <path d="M165,425 L235,560 L190,560 L135,435 Z" fill="#88c5e5" stroke="#5aa9d6" stroke-width="1.3"/>
        <!-- Golfo Pérsico -->
        <path d="M675,415 Q745,455 800,485 L800,560 L640,560 Q636,495 635,445 Z" fill="#88c5e5" stroke="#5aa9d6" stroke-width="1.3"/>
        <!-- Arco do Crescente Fértil (verde natural Google Terrain) -->
        <path d="M185,375 Q220,255 320,165 Q460,115 585,255 Q645,345 660,415 Q600,425 530,335 Q430,210 315,235 Q240,295 210,395 Z" fill="#c7e2b2" opacity="0.72"/>
        <!-- Rios Tigre, Eufrates e Nilo -->
        <path d="M465,75 Q545,165 590,260 Q630,340 658,415" fill="none" stroke="#3b97cc" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M395,90 Q420,185 495,255 Q560,330 650,415" fill="none" stroke="#3b97cc" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M108,350 Q118,440 112,560" fill="none" stroke="#3b97cc" stroke-width="4" stroke-linecap="round"/>
        <!-- Rota de Abraão (Ur -> Harã -> Canaã -> Egito) -->
        <path d="M625,390 Q545,305 425,180 Q335,195 235,295 Q190,340 120,375" fill="none" stroke="#d97706" stroke-width="3" stroke-dasharray="7,4"/>
        <!-- Rótulos -->
        <text x="102" y="242" fill="#1e5a82" font-size="13" font-weight="800" text-anchor="middle">MEDITERRÂNEO</text>
        <text x="385" y="428" fill="#78716c" font-size="13.5" font-weight="800" letter-spacing="3" opacity="0.72">DESERTO DA ARÁBIA</text>
        <text x="530" y="205" fill="#166534" font-size="12" font-weight="800" letter-spacing="1.5">MESOPOTÂMIA</text>
        <text x="72" y="452" fill="#57534e" font-size="13" font-weight="800">EGITO</text>
        <text x="702" y="265" fill="#57534e" font-size="13" font-weight="800">PÉRSIA</text>
        <text x="468" y="315" fill="#0369a1" font-size="10.5" font-weight="800">Rio Eufrates</text>
        <text x="598" y="232" fill="#0369a1" font-size="10.5" font-weight="800">Rio Tigre</text>
        <g transform="translate(24, 528)">
          <rect x="0" y="0" width="122" height="20" rx="5" fill="rgba(255,255,255,0.88)" stroke="#cbd5e1"/>
          <line x1="12" y1="13" x2="108" y2="13" stroke="#334155" stroke-width="2"/>
          <text x="60" y="8" fill="#334155" font-size="8.5" font-weight="800" text-anchor="middle">0 — 250 — 500 km</text>
        </g>
      `,
      pins: [
        {
          id: 'ur',
          name: 'Ur dos Caldeus',
          original: 'אוּר כַּשְׂדִּים (Ur Kasdim)',
          etymology: 'Luz / Cidade do deus-lua Nanna (Suméria)',
          x: 625,
          y: 390,
          lat: 30.9628,
          lng: 46.1031,
          altitude: '+10 m (Sul da Mesopotâmia / Iraque atual)',
          region: 'Baixa Mesopotâmia',
          summary: 'Próspera metrópole suméria de onde Deus chamou Abraão ("Sai da tua terra...", Gn 12:1) para caminhar pela fé rumo a uma terra desconhecida.',
          geography: 'Na antiguidade o Golfo Pérsico avançava mais para o interior, tornando Ur um riquíssimo porto comercial com casas de dois andares, bibliotecas cuneiformes e grande zigurate.',
          archaeology: 'Grande Zigurate de Ur (c. 2100 a.C.) e Túmulos Reais escavados por Sir Leonard Woolley.',
          verses: ['Gênesis 11:31', 'Gênesis 12:1', 'Neemias 9:7', 'Atos 7:2-4'],
        },
        {
          id: 'hara',
          name: 'Harã',
          original: 'חָרָן (Charan)',
          etymology: 'Encruzilhada / Estrada de Caravanas',
          x: 425,
          y: 180,
          lat: 36.865,
          lng: 39.031,
          altitude: '+375 m (Norte da Mesopotâmia / Sudeste da Turquia)',
          region: 'Padã-Arã',
          summary: 'Entroncamento estratégico no topo do Crescente Fértil onde Terá faleceu, Abraão partiu aos 75 anos e Jacó serviu a Labão durante 20 anos.',
          geography: 'Nenhum viajante atravessava o Deserto da Arábia em linha reta: as caravanas subiam o Eufrates até Harã e depois desciam rumo a Canaã.',
          archaeology: 'Casas tradicionais em formato de colmeia e ruínas antigas atestadas nos tabletes de Mari (séc. XVIII a.C.).',
          verses: ['Gênesis 11:31-12:5', 'Gênesis 27:43', 'Gênesis 29:4'],
        },
        {
          id: 'babilonia',
          name: 'Babilônia',
          original: 'בָּבֶל (Bavel)',
          etymology: 'Porta dos Deuses (em acádio) / Confusão (em hebraico, Gn 11:9)',
          x: 565,
          y: 315,
          lat: 32.5364,
          lng: 44.4208,
          altitude: '+32 m (às margens do Eufrates)',
          region: 'Mesopotâmia Central',
          summary: 'Capital de Nabucodonosor II, destino do Exílio de Judá (605–539 a.C.), palco da fidelidade de Daniel, Sadraque, Mesaque e Abede-Nego, e da profecia de Ezequiel junto ao rio Quebar.',
          geography: 'Cortada pelo Rio Eufrates, cercada por muralhas duplas monumentais e pelo famoso Portão de Ishtar de tijolos azuis vitrificados.',
          archaeology: 'Portão de Ishtar, Via Processional, tabletes das rações reais do rei Joaquim (2 Reis 25:27-30!) e o Cilindro de Ciro.',
          verses: ['Gênesis 11:9', '2 Reis 25:1-30', 'Salmos 137:1', 'Daniel 1–5'],
        },
        {
          id: 'ninive',
          name: 'Nínive',
          original: 'נִינְוֵה (Nineveh)',
          etymology: 'Capital do Império Assírio',
          x: 525,
          y: 195,
          lat: 36.3594,
          lng: 43.1528,
          altitude: '+225 m (Margem leste do Rio Tigre)',
          region: 'Assíria (atual Mosul, Iraque)',
          summary: 'A "grande cidade" de três dias de caminhada onde o profeta Jonas pregou arrependimento (Jn 3) e onde posteriormente Naum profetizou a queda definitiva (612 a.C.).',
          geography: 'Metrópole imperial de muralhas imponentes e jardins irrigados por aquedutos, temida pela crueldade militar assíria — explicando a relutância de Jonas.',
          archaeology: 'Palácio de Senaqueribe com relevos em pedra retratando o cerco de Laquis (2 Reis 18) e a Biblioteca de Assurbanípal.',
          verses: ['Gênesis 10:11', 'Jonas 1:2; 3:1-10', 'Naum 1–3', 'Mateus 12:41'],
        },
        {
          id: 'canaa-hebrom',
          name: 'Canaã (Siquém, Betel & Hebrom)',
          original: 'כְּנַעַן (Kenaan) / חֶבְרוֹן (Chevron)',
          etymology: 'Hebrom: Comunhão / Aliança',
          x: 235,
          y: 300,
          lat: 31.5247,
          lng: 35.1107,
          altitude: '+930 m (Hebrom)',
          region: 'Terra da Promessa',
          summary: 'Terra prometida a Abraão e sua descendência; em Hebrom (Carvalhais de Manre) Abraão recebeu a visita do Senhor e comprou a Caverna de Macpela como primeiro marco de posse.',
          geography: 'Ponte terrestre estratégica entre África, Ásia e Europa — "o umbigo da terra" (Ez 38:12), onde Deus posicionou Israel como luz às nações.',
          archaeology: 'Túmulo dos Patriarcas (Macpela) erguido por Herodes com alvenaria idêntica à do Templo de Jerusalém.',
          verses: ['Gênesis 12:6-8', 'Gênesis 13:18', 'Gênesis 23:19', '2 Samuel 2:1-4'],
        },
      ],
    },
    {
      id: 'exodo',
      title: 'Êxodo & Peregrinação no Deserto',
      subtitle: 'Da Escravidão no Egito ao Monte Sinai e às Planícies de Moabe',
      period: 'c. 1446 / 1280 a.C.',
      viewBox: '0 0 800 560',
      centerLat: 29.5,
      centerLng: 34.2,
      defaultPin: 'sinai',
      svgBg: `
        <defs>
          <linearGradient id="sinaiLand" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f1e8d2"/>
            <stop offset="55%" stop-color="#e9dcc0"/>
            <stop offset="100%" stop-color="#e0cfa9"/>
          </linearGradient>
        </defs>
        <rect width="800" height="560" fill="url(#sinaiLand)"/>
        <!-- Cadeia Granítica do Sul do Sinai + Planaltos de Edom/Moabe -->
        <path d="M312,330 Q368,295 420,340 Q402,410 375,445 Q335,415 312,330 Z" fill="#d3c09b" opacity="0.82"/>
        <path d="M510,55 Q585,120 620,255 Q560,290 500,250 Q492,155 510,55 Z" fill="#d9c9a6" opacity="0.68"/>
        <!-- Mar Mediterrâneo (costa orgânica) -->
        <path d="M0,0 L468,0 Q450,55 415,112 Q350,145 276,142 Q212,126 164,116 Q88,125 0,130 Z" fill="#95cde8"/>
        <path d="M468,0 Q450,55 415,112 Q350,145 276,142 Q212,126 164,116 Q88,125 0,130" fill="none" stroke="#5aa9d6" stroke-width="1.6"/>
        <!-- Delta Fértil do Nilo (múltiplos braços) -->
        <path d="M45,122 Q110,115 175,120 L134,225 L92,225 Z" fill="#c2e0a8" opacity="0.88"/>
        <path d="M110,222 Q106,385 102,560" fill="none" stroke="#3b97cc" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M110,222 Q86,168 65,122 M110,222 Q115,168 118,120 M110,222 Q140,172 156,120" fill="none" stroke="#3b97cc" stroke-width="2.4"/>
        <!-- Lagoas Amargas + Canal Natural + Mar Vermelho (Golfos de Suez e Ácaba) -->
        <path d="M214,132 Q218,168 228,200 C268,280 318,375 362,452 L416,560 L356,560 C310,468 262,360 212,248 Q208,195 214,132 Z" fill="#88c5e5" stroke="#4598c9" stroke-width="1.5"/>
        <path d="M484,288 C462,340 434,398 408,452 L384,452 C412,395 440,336 466,282 Z" fill="#88c5e5" stroke="#4598c9" stroke-width="1.5"/>
        <!-- Mar Morto & Vale do Jordão -->
        <path d="M472,66 C488,66 492,115 486,158 C480,168 466,165 464,148 C461,114 462,66 472,66 Z" fill="#7ec4e8" stroke="#3b97cc" stroke-width="1.4"/>
        <line x1="474" y1="0" x2="474" y2="66" stroke="#3b97cc" stroke-width="2.6"/>
        <!-- Rota do Êxodo -->
        <path d="M150,158 L225,185 L252,250 Q285,325 368,382 Q415,310 432,195 Q495,245 535,195 Q545,120 495,72" fill="none" stroke="#dc2626" stroke-width="3.2" stroke-dasharray="7,4"/>
        <!-- Rótulos -->
        <text x="235" y="62" fill="#1e5a82" font-size="14" font-weight="800" letter-spacing="2.2" text-anchor="middle">MAR MEDITERRÂNEO</text>
        <text x="58" y="340" fill="#57534e" font-size="14" font-weight="800" letter-spacing="1.5">EGITO</text>
        <text x="355" y="285" fill="#78350f" font-size="12" font-weight="800" letter-spacing="1.5" text-anchor="middle">PENÍNSULA</text>
        <text x="355" y="301" fill="#78350f" font-size="12" font-weight="800" letter-spacing="1.5" text-anchor="middle">DO SINAI</text>
        <text x="585" y="218" fill="#57534e" font-size="12" font-weight="800">EDOM / MOABE</text>
        <text x="615" y="375" fill="#57534e" font-size="12" font-weight="800">MIDIÃ</text>
        <text x="285" y="425" fill="#1e5a82" font-size="10.5" font-weight="800" transform="rotate(62 285 425)">Golfo de Suez</text>
        <text x="458" y="385" fill="#1e5a82" font-size="10.5" font-weight="800" transform="rotate(-62 458 385)">Golfo de Ácaba</text>
        <g transform="translate(24, 528)">
          <rect x="0" y="0" width="114" height="20" rx="5" fill="rgba(255,255,255,0.88)" stroke="#cbd5e1"/>
          <line x1="12" y1="13" x2="100" y2="13" stroke="#334155" stroke-width="2"/>
          <text x="56" y="8" fill="#334155" font-size="8.5" font-weight="800" text-anchor="middle">0 — 50 — 100 km</text>
        </g>
      `,
      pins: [
        {
          id: 'gosen',
          name: 'Terra de Gósen / Ramessés',
          original: 'גֹּשֶׁן (Goshen)',
          etymology: 'Região Fértil do Delta Oriental do Nilo',
          x: 150,
          y: 158,
          lat: 30.8,
          lng: 31.83,
          altitude: '+12 m (Delta Oriental do Egito)',
          region: 'Baixo Egito',
          summary: 'Região separada por José para a família de Jacó, preservada durante as pragas e ponto de partida da noite histórica da Páscoa (Êx 12:37).',
          geography: 'Rica em pastagens irrigadas pelos braços orientais do Nilo, próxima à fronteira rumo a Canaã.',
          archaeology: 'Escavações em Tell el-Dab’a (Avaris / Pi-Ramessés) revelaram amplos assentamentos semitas no Delta Oriental.',
          verses: ['Gênesis 47:6', 'Êxodo 8:22', 'Êxodo 12:37'],
        },
        {
          id: 'sinai',
          name: 'Monte Sinai / Horebe',
          original: 'הַר סִינַי (Har Sinai) / חֹרֵב (Chorev)',
          etymology: 'Monte da Aliança e da Entrega da Torah',
          x: 368,
          y: 382,
          lat: 28.5392,
          lng: 33.975,
          altitude: '+2.285 m (Jebel Musa — tradição clássica)',
          region: 'Sul da Península do Sinai',
          summary: 'Onde Deus apareceu a Moisés na sarça ardente (Êx 3), firmou a aliança nacional com Israel entregando os Dez Mandamentos (Êx 19–20) e falou a Elias na brisa suave (1 Rs 19).',
          geography: 'Maciço granítico imponente cercado pela ampla planície de er-Raha, capaz de abrigar o acampamento de uma grande multidão diante do cume.',
          archaeology: 'Mosteiro de Santa Catarina (séc. VI) aos pés do monte, onde foi descoberto o célebre Codex Sinaiticus (séc. IV)!',
          verses: ['Êxodo 3:1-5', 'Êxodo 19:16-20', 'Êxodo 20:1-17', '1 Reis 19:8-13'],
        },
        {
          id: 'cades',
          name: 'Cades-Barneia',
          original: 'קָדֵשׁ בַּרְנֵעַ (Qadesh Barnea)',
          etymology: 'Fonte Sagrada / Lugar Consagrado',
          x: 432,
          y: 195,
          lat: 30.6486,
          lng: 34.4222,
          altitude: '+390 m (Oásis no Deserto de Parã/Zim)',
          region: 'Fronteira Sul de Canaã',
          summary: 'Base principal de Israel no deserto por 38 anos após o relatório incrédulo dos 10 espias (Nm 13–14); apenas Josué e Calebe creram na promessa de Deus.',
          geography: 'O maior oásis permanente de todo o norte do Sinai (Ein el-Qudeirat), essencial para sustentar um povo numeroso.',
          archaeology: 'Fortalezas israelitas da Idade do Ferro e antigo sistema de canais de irrigação a partir da nascente perene.',
          verses: ['Números 13:26', 'Números 20:1-13', 'Deuteronômio 1:19'],
        },
        {
          id: 'nebo',
          name: 'Monte Nebo (Planícies de Moabe)',
          original: 'הַר נְבוֹ (Har Nevo)',
          etymology: 'Mirante da Terra Prometida',
          x: 505,
          y: 78,
          lat: 31.7683,
          lng: 35.7253,
          altitude: '+817 m acima do mar (mais de 1.200m acima do Mar Morto!)',
          region: 'Transjordânia (Jordânia atual)',
          summary: 'Cume de onde Moisés contemplou toda a Terra Prometida — de Gileade a Dã, Jericó e Jerusalém — antes de falecer e ser sepultado pelo próprio Senhor (Dt 34).',
          geography: 'Em dias limpos, do topo do Monte Nebo enxerga-se o Vale do Jordão, Jericó, Belém, o Monte das Oliveiras e até as colinas da Galileia.',
          archaeology: 'Memorial de Moisés com esplêndidos mosaicos bizantinos do século IV–VI.',
          verses: ['Deuteronômio 32:49', 'Deuteronômio 34:1-6'],
        },
      ],
    },
    {
      id: 'reinos',
      title: '12 Tribos & Reinos Divididos (Israel × Judá)',
      subtitle: 'Topografia das 4 Faixas Naturais, Profetas Elias/Eliseu e Reis',
      period: 'c. 1200 – 586 a.C.',
      viewBox: '0 0 800 560',
      centerLat: 32.0,
      centerLng: 35.2,
      defaultPin: 'carmelo',
      svgBg: `
        <rect width="800" height="560" fill="#eee8d6"/>
        <path d="M0,0 L280,0 C262,85 230,210 175,355 L95,560 L0,560 Z" fill="#95cde8" stroke="#5aa9d6" stroke-width="1.5"/>
        <!-- Reino do Norte (Israel) -->
        <path d="M265,65 L490,65 L470,320 L215,320 Z" fill="#3b82f6" opacity="0.16"/>
        <!-- Reino do Sul (Judá) -->
        <path d="M215,320 L465,320 L440,515 L155,490 Z" fill="#f59e0b" opacity="0.22"/>
        <!-- Linha de divisão Israel / Judá -->
        <line x1="185" y1="322" x2="485" y2="322" stroke="#dc2626" stroke-width="2.6" stroke-dasharray="7,4"/>
        <text x="515" y="326" fill="#b91c1c" font-size="11" font-weight="800">FRONTEIRA (930 a.C.)</text>
        <!-- Mar da Galileia, Jordão e Mar Morto -->
        <ellipse cx="462" cy="148" rx="18" ry="30" fill="#7fc3eb" stroke="#3b97cc" stroke-width="1.4"/>
        <path d="M462,178 L452,385" fill="none" stroke="#3b97cc" stroke-width="3.2"/>
        <ellipse cx="446" cy="452" rx="22" ry="64" fill="#77bde8" stroke="#3b97cc" stroke-width="1.4"/>
        <!-- Estrada dos Reis (Transjordânia) -->
        <path d="M585,80 Q575,260 560,520" fill="none" stroke="#7c3aed" stroke-width="2.2" stroke-dasharray="5,4"/>
        <text x="598" y="255" fill="#6d28d9" font-size="11" font-weight="800" transform="rotate(86 598 255)">ESTRADA DOS REIS</text>
        <!-- Rótulos -->
        <text x="345" y="205" fill="#1d4ed8" font-size="15.5" font-weight="900" letter-spacing="2">REINO DE ISRAEL</text>
        <text x="345" y="222" fill="#2563eb" font-size="11" font-weight="700">(10 Tribos • Norte)</text>
        <text x="305" y="425" fill="#b45309" font-size="15.5" font-weight="900" letter-spacing="2">REINO DE JUDÁ</text>
        <text x="305" y="442" fill="#d97706" font-size="11" font-weight="700">(Judá &amp; Benjamim • Sul)</text>
        <text x="155" y="425" fill="#b91c1c" font-size="11" font-weight="800">FILÍSTIA</text>
        <text x="95" y="240" fill="#1e5a82" font-size="13.5" font-weight="800" letter-spacing="2" text-anchor="middle">MEDITERRÂNEO</text>
        <g transform="translate(24, 528)">
          <rect x="0" y="0" width="110" height="20" rx="5" fill="rgba(255,255,255,0.88)" stroke="#cbd5e1"/>
          <line x1="12" y1="13" x2="96" y2="13" stroke="#334155" stroke-width="2"/>
          <text x="54" y="8" fill="#334155" font-size="8.5" font-weight="800" text-anchor="middle">0 — 25 — 50 km</text>
        </g>
      `,
      pins: [
        {
          id: 'carmelo',
          name: 'Monte Carmelo',
          original: 'הַר הַכַּרְמֶל (Har HaKarmel)',
          etymology: 'Jardim Frutífero / Vinha de Deus',
          x: 262,
          y: 162,
          lat: 32.7417,
          lng: 35.0497,
          altitude: '+546 m sobre o Mar Mediterrâneo',
          region: 'Noroeste de Israel',
          summary: 'Palco do confronto decisivo entre o profeta Elias e os 450 profetas de Baal (1 Reis 18), onde o fogo do Senhor caiu sobre o altar encharcado e a chuva encerrou três anos e meio de seca.',
          geography: 'Avança como um promontório verde sobre o Mediterrâneo: do cume, o servo de Elias olhou sete vezes para o mar até avistar "uma pequena nuvem do tamanho da mão de um homem" (1 Rs 18:44).',
          archaeology: 'Sítio de Muhraka ("Lugar da Queima"), tradicional memorial do altar de Elias com vista panorâmica do Vale de Jezreel.',
          verses: ['1 Reis 18:19-46', 'Isaías 35:2', 'Amós 1:2'],
        },
        {
          id: 'megido',
          name: 'Megido (Vale de Armagedom)',
          original: 'מְגִדּוֹ (Megiddo) / Ἁρμαγεδών',
          etymology: 'Har-Megiddo = Monte de Megido (Armagedom)',
          x: 320,
          y: 192,
          lat: 32.5853,
          lng: 35.1844,
          altitude: '+170 m (controlando o desfiladeiro da Via Maris)',
          region: 'Vale de Jezreel',
          summary: 'Fortaleza estratégica de Salomão e Acabe que controlava a principal passagem militar entre Egito e Mesopotâmia; símbolo profético da batalha final das nações em Apocalipse 16:16.',
          geography: 'Quem dominava Megido dominava o comércio e a defesa de toda a terra de Israel.',
          archaeology: 'Mais de 25 camadas arqueológicas empilhadas, portão monumental da era salomônica, estábulos de carros de guerra e túnel hidráulico impressionante.',
          verses: ['1 Reis 9:15', '2 Reis 23:29', 'Zacarias 12:11', 'Apocalipse 16:16'],
        },
        {
          id: 'samaria-cap',
          name: 'Samaria (Capital do Norte)',
          original: 'שֹׁמְרוֹן (Shomron)',
          etymology: 'Torre de Vigia / Monte de Semer',
          x: 348,
          y: 262,
          lat: 32.2764,
          lng: 35.195,
          altitude: '+430 m (colina isolada de fácil defesa)',
          region: 'Território de Efraim',
          summary: 'Capital erguida pelo rei Onri e fortificada por Acabe e Jezabel; alvo das advertências dos profetas Elias, Eliseu, Amós e Oseias até cair diante da Assíria em 722 a.C.',
          geography: 'Colina arredondada com visão de 360 graus, resistiu por três anos completos ao cerco do poderoso exército assírio (2 Rs 17:5).',
          archaeology: 'Palácio de marfim de Acabe (1 Rs 22:39; Am 3:15 — centenas de placas de marfim finamente esculpidas encontradas!) e os Óstracos de Samaria.',
          verses: ['1 Reis 16:24', '2 Reis 6:24-7:20', '2 Reis 17:5-6', 'Amós 3:15'],
        },
        {
          id: 'jerusalem-juda',
          name: 'Jerusalém (Capital de Judá)',
          original: 'יְרוּשָׁלַיִם (Yerushalayim)',
          etymology: 'Cidade de Davi e do Templo de Salomão',
          x: 374,
          y: 376,
          lat: 31.7767,
          lng: 35.2345,
          altitude: '+754 m',
          region: 'Montes de Judá',
          summary: 'Trono da dinastia davídica, sede do Primeiro Templo construído por Salomão e centro do ministério profético de Isaías e Jeremias.',
          geography: 'Protegida por desfiladeiros naturais e pelo suprimento secreto de água do Túnel de Ezequias contra o cerco de Senaqueribe (701 a.C.).',
          archaeology: 'Muro Largo de Ezequias, bulas reais (selos de argila) com os nomes do rei Ezequias e do profeta Isaías encontrados na área do Ofel.',
          verses: ['2 Samuel 5:7', '1 Reis 8:1-13', '2 Reis 19:32-35', 'Salmos 48:1-2'],
        },
        {
          id: 'berseba',
          name: 'Berseba',
          original: 'בְּאֵר שֶׁבַע (Be’er Sheva)',
          etymology: 'Poço do Juramento / Poço dos Sete',
          x: 272,
          y: 472,
          lat: 31.245,
          lng: 34.8408,
          altitude: '+280 m (Portal do Deserto do Neguebe)',
          region: 'Extremo Sul de Judá ("De Dã a Berseba")',
          summary: 'Poço da aliança de Abraão e Isaque (Gn 21:31) e marco geográfico do limite sul de Israel na expressão clássica "desde Dã até Berseba".',
          geography: 'Transição entre as colinas férteis de Judá e o deserto árido do Neguebe, onde a água de poço determinava a sobrevivência.',
          archaeology: 'Tel Berseba (Patrimônio UNESCO) com poço profundo de quase 70 metros, sistema hidráulico subterrâneo e altar de quatro chifres desmontado na reforma de Ezequias.',
          verses: ['Gênesis 21:31', 'Gênesis 26:23-33', 'Juízes 20:1', '1 Reis 19:3'],
        },
      ],
    },
  ];

  // =========================================================================
  // GAZETEER BÍBLICO INSTANTÂNEO OFFLINE (0ms • COORDENADAS GPS VERIFICADAS)
  // =========================================================================
  const BIBLICAL_GAZETTEER = [
    { id: 'gz-damasco', name: 'Damasco', original: 'דַּמֶּשֶׂק (Dammeseq) / Δαμασκός', etymology: 'Terra Bem Regada / Cidade Antiga da Síria', lat: 33.5138, lng: 36.2765, altitude: '+680 m (Oásis do Rio Barada)', region: 'Síria (Arã)', period: 'AT & NT', summary: 'Uma das cidades continuamente habitadas mais antigas do mundo; cenário da conversão dramática de Saulo de Tarso no caminho de Damasco (Atos 9) e da Rua chamada Direita.', geography: 'Oásis fértil irrigado pelas águas que descem do Monte Hermom, ponto crucial da Via Maris e da Estrada dos Reis.', archaeology: 'Rua Direita (Via Recta) romana preservada na Cidade Velha e Casa/Capela de Ananias.', verses: ['Gênesis 15:2', '2 Reis 5:12', 'Atos 9:1-25'], relatedMapId: 'paulo' },
    { id: 'gz-tarso', name: 'Tarso da Cilícia', original: 'Ταρσός (Tarsos)', etymology: 'Cidade Natal do Apóstolo Paulo', lat: 36.9165, lng: 34.8952, altitude: '+23 m (Planície da Cilícia)', region: 'Cilícia (Sul da Turquia)', period: 'Século I d.C.', summary: 'Próspero centro universitário estoico e cidade livre romana onde nasceu o apóstolo Paulo ("cidadão de cidade não insignificante", At 21:39) e onde aprendeu o ofício de fazer tendas.', geography: 'Situada às margens do Rio Cidno, próxima às Portas da Cilícia que ligavam a Ásia Menor à Síria.', archaeology: 'Estrada romana calçada com basalto, Portão de Cleópatra e Poço de Paulo.', verses: ['Atos 9:11', 'Atos 21:39', 'Atos 22:3'], relatedMapId: 'paulo' },
    { id: 'gz-emaus', name: 'Emaús', original: 'Ἐμμαούς (Emmaous)', etymology: 'Fontes Termais', lat: 31.8394, lng: 34.9892, altitude: '+250 m (A 60 estádios / ~11 km de Jerusalém)', region: 'Colinas da Judeia', period: 'Século I d.C.', summary: 'Aldeia para onde caminhavam dois discípulos no domingo da ressurreição quando Jesus ressurreto caminhou com eles, expôs todas as Escrituras e se revelou ao partir o pão (Lc 24:13-35).', geography: 'Estrada descendente de Jerusalém em direção à planície costeira (Sefelá).', archaeology: 'Sítios históricos de Emaús-Nicópolis e Abu Ghosh com ruínas romanas e bizantinas.', verses: ['Lucas 24:13-35'], relatedMapId: 'jesus' },
    { id: 'gz-betania', name: 'Betânia', original: 'בֵּית עַנְיָה / Βηθανία', etymology: 'Casa das Tâmaras / Casa dos Aflitos', lat: 31.7712, lng: 35.2615, altitude: '+660 m (Encosta Leste do Monte das Oliveiras)', region: 'Judeia (3 km a leste de Jerusalém)', period: 'Século I d.C.', summary: 'Lar acolhedor dos amigos de Jesus — Marta, Maria e Lázaro —, palco da ressurreição de Lázaro após quatro dias no túmulo (Jo 11) e da unção com nardo puro.', geography: 'Fica logo atrás da crista do Monte das Oliveiras, servindo de refúgio tranquilo para Jesus durante a Semana da Paixão.', archaeology: 'Túmulo tradicional de Lázaro escavado na rocha calcária da encosta.', verses: ['João 11:1-44', 'João 12:1-8', 'Lucas 24:50'], relatedMapId: 'jerusalem' },
    { id: 'gz-cana', name: 'Caná da Galileia', original: 'Κανᾶ τῆς Γαλιλαίας', etymology: 'Lugar dos Juncos', lat: 32.7469, lng: 35.3389, altitude: '+280 m (Baixa Galileia, perto de Nazaré)', region: 'Galileia', period: 'Século I d.C.', summary: 'Aldeia onde Jesus realizou Seu primeiro milagre transformando água em vinho nas bodas (Jo 2), curou à distância o filho do oficial real (Jo 4) e terra natal de Natanael.', geography: 'Pequena aldeia rural nas colinas galileias próxima a Nazaré e ao Vale de Beit Netofa.', archaeology: 'Talhas de pedra calcária judaicas do século I (usadas para purificação ritual, Jo 2:6) descobertas na região.', verses: ['João 2:1-11', 'João 4:46-54', 'João 21:2'], relatedMapId: 'jesus' },
    { id: 'gz-magdala', name: 'Magdala', original: 'מִגְדָּל (Migdal) / Μαγδαλά', etymology: 'Torre (de Salga de Peixes)', lat: 32.8331, lng: 35.5172, altitude: '-206 m (Margem Oeste do Mar da Galileia)', region: 'Galileia', period: 'Século I d.C.', summary: 'Próspero porto pesqueiro e cidade natal de Maria Madalena, fiel discípula e primeira testemunha da ressurreição de Cristo.', geography: 'Localizada na fértil Planície de Genesaré às margens do Mar da Galileia.', archaeology: 'Em 2009 foi escavada uma sinagoga intacta do século I d.C. contendo a famosa "Pedra de Magdala" com o mais antigo relevo da Menorá do Templo!', verses: ['Mateus 15:39', 'Lucas 8:2', 'João 20:1-18'], relatedMapId: 'jesus' },
    { id: 'gz-betsaida', name: 'Betsaida', original: 'בֵּית צַיְדָא / Βηθσαϊδά', etymology: 'Casa da Pesca', lat: 32.9102, lng: 35.6305, altitude: '-200 m (Norte do Mar da Galileia)', region: 'Galileia / Golã', period: 'Século I d.C.', summary: 'Cidade natal dos apóstolos Pedro, André e Filipe (Jo 1:44), palco da cura do cego em duas etapas (Mc 8:22) e próxima à multiplicação dos pães.', geography: 'Situada na foz do Rio Jordão onde ele deságua no Mar da Galileia.', archaeology: 'Escavações em Et-Tell e El-Araj revelaram casas de pescadores, anzóis de ferro, chumbadas de rede e ruínas romanas.', verses: ['João 1:44', 'Marcos 8:22-26', 'Lucas 9:10'], relatedMapId: 'jesus' },
    { id: 'gz-tabor', name: 'Monte Tabor', original: 'הַר תָּבוֹר (Har Tavor)', etymology: 'Altura / Umbigo da Terra', lat: 32.6869, lng: 35.3908, altitude: '+575 m (Eleva-se abruptamente 400m sobre o Vale de Jezreel)', region: 'Baixa Galileia', period: 'AT & NT', summary: 'Ponto de reunião do exército de Débora e Baraque contra Sísera (Jz 4) e local tradicional da Transfiguração de Jesus na presença de Moisés e Elias.', geography: 'Monte solitário em formato de cúpula perfeita com visão estratégica de todo o Vale de Jezreel.', archaeology: 'Fortificações antigas e basílica comemorativa no cume.', verses: ['Juízes 4:6-14', 'Salmos 89:12', 'Mateus 17:1-9'], relatedMapId: 'jesus' },
    { id: 'gz-oliveiras', name: 'Monte das Oliveiras', original: 'הַר הַזֵּיתִים (Har HaZeitim)', etymology: 'Monte Coberto de Olivais', lat: 31.7784, lng: 35.2452, altitude: '+815 m (Superior ao Monte do Templo)', region: 'Leste de Jerusalém', period: 'AT & NT', summary: 'Cenário do choro de Jesus sobre Jerusalém, do Sermão Profético (Mt 24), da oração no Getsêmani, da Ascensão ao céu (At 1:9-12) e da promessa profética do retorno do Messias (Zc 14:4).', geography: 'Separado do Templo pelo Vale do Cedrom; oferece a vista panorâmica mais emblemática da Cidade Santa.', archaeology: 'Antigos túmulos judaicos do Segundo Templo e Capela da Ascensão.', verses: ['Zacarias 14:4', 'Mateus 24:3', 'Lucas 19:37-41', 'Atos 1:9-12'], relatedMapId: 'jerusalem' },
    { id: 'gz-hermom', name: 'Monte Hermom', original: 'הַר חֶרְמוֹן (Har Chermon)', etymology: 'Monte Sagrado / Consagrado', lat: 33.4162, lng: 35.857, altitude: '+2.814 m (Pico mais alto das terras bíblicas)', region: 'Extremo Norte de Israel / Síria / Líbano', period: 'AT & NT', summary: 'Cume coberto de neve cuja condensação gera o famoso "orvalho de Hermom" celebrado no Salmo 133:3; principal candidato geográfico para a Transfiguração de Jesus logo após Cesareia de Filipe (Mt 17).', geography: 'O derretimento de suas neves alimenta as nascentes que formam o Rio Jordão.', archaeology: 'Mais de 20 pequenos santuários antigos escavados em suas encostas.', verses: ['Deuteronômio 3:8', 'Salmos 133:3', 'Mateus 17:1'], relatedMapId: 'jesus' },
    { id: 'gz-ararate', name: 'Monte Ararate', original: 'הָרֵי אֲרָרָט (Harei Ararat)', etymology: 'Montanhas de Urartu (Armênia Antiga)', lat: 39.7024, lng: 44.2991, altitude: '+5.137 m (Vulcão nevado imponente)', region: 'Leste da Turquia (Antigo Reino de Urartu)', period: 'Gênesis / Dilúvio', summary: 'Região montanhosa onde repousou a Arca de Noé após as águas do Dilúvio baixarem (Gn 8:4), marco do recomeço da humanidade e da aliança do arco-íris.', geography: 'Maciço vulcânico de dois picos (Grande e Pequeno Ararate) na interseção da Turquia, Armênia e Irã.', archaeology: 'Inscrições cuneiformes assírias confirmam o poderoso Reino de Urartu ("Ararate" em hebraico).', verses: ['Gênesis 8:4', '2 Reis 19:37', 'Jeremias 51:27'], relatedMapId: 'crescente' },
    { id: 'gz-esmirna', name: 'Esmirna (2ª das 7 Igrejas)', original: 'Σμύρνα (Smyrna)', etymology: 'Mirra (perfume que exala ao ser esmagado)', lat: 38.4192, lng: 27.1287, altitude: 'Nível do mar (atual Izmir, Turquia)', region: 'Ásia Menor', period: 'Século I d.C.', summary: 'Uma das duas igrejas do Apocalipse que não recebeu nenhuma repreensão de Cristo; exortada a ser "fiel até a morte" para receber a coroa da vida (Ap 2:8-11), pastoreada por Policarpo.', geography: 'Porto próspero e leal a Roma, centro do culto ao imperador.', archaeology: 'Ágora romana de Esmirna preservada no coração da cidade moderna.', verses: ['Apocalipse 2:8-11'], relatedMapId: 'paulo' },
    { id: 'gz-pergamo', name: 'Pérgamo (3ª das 7 Igrejas)', original: 'Πέργαμος (Pergamos)', etymology: 'Cidadela Elevada (origem da palavra Pergaminho)', lat: 39.1325, lng: 27.1842, altitude: '+335 m (Acrópole íngreme)', region: 'Ásia Menor (atual Bergama, Turquia)', period: 'Século I d.C.', summary: 'Chamada por Cristo de "onde está o trono de Satanás" (Ap 2:13) devido ao colossal Altar de Zeus e ao templo de Augusto; famosa pela biblioteca de 200 mil pergaminhos.', geography: 'Acrópole vertiginosa com o teatro mais inclinado do mundo antigo.', archaeology: 'Fundações do Grande Altar de Zeus, Templo de Trajano e Asclépio (centro médico antigo).', verses: ['Apocalipse 2:12-17'], relatedMapId: 'paulo' },
    { id: 'gz-tiatira', name: 'Tiatira (4ª das 7 Igrejas)', original: 'Θυάτειρα (Thyatira)', etymology: 'Cidade das Guildas Comerciais e Púrpura', lat: 38.9186, lng: 27.8364, altitude: '+95 m (atual Akhisar, Turquia)', region: 'Lídia, Ásia Menor', period: 'Século I d.C.', summary: 'Cidade natal de Lídia, vendedora de púrpura (At 16:14), e destinatária da carta mais longa das 7 Igrejas (Ap 2:18-29), elogiada pelo amor e serviço mas advertida contra o sincretismo.', geography: 'Situada num vale fértil famoso pelas guildas de tintureiros, ferreiros e tecelões.', archaeology: 'Ruínas da antiga basílica e colunas romanas no centro de Akhisar.', verses: ['Atos 16:14', 'Apocalipse 2:18-29'], relatedMapId: 'paulo' },
    { id: 'gz-sardes', name: 'Sardes (5ª das 7 Igrejas)', original: 'Σάρδεις (Sardeis)', etymology: 'Antiga Capital do Rico Reino da Lídia', lat: 38.4883, lng: 28.0403, altitude: '+120 m (Sopé do Monte Tmolo)', region: 'Ásia Menor', period: 'Século I d.C.', summary: 'Advertida por Jesus: "tens nome de que vives e estás morto; sê vigilante!" (Ap 3:1-3) — alusão direta à sua história, pois sua acrópole "inexpugnável" caiu duas vezes por falta de vigília!', geography: 'Encravada num penhasco natural onde corria o Rio Pactolo rico em ouro.', archaeology: 'Templo monumental de Ártemis e a maior sinagoga antiga já descoberta na diáspora.', verses: ['Apocalipse 3:1-6'], relatedMapId: 'paulo' },
    { id: 'gz-filadelfia', name: 'Filadélfia (6ª das 7 Igrejas)', original: 'Φιλαδέλφεια (Philadelpheia)', etymology: 'Amor Fraternal', lat: 38.3508, lng: 28.5172, altitude: '+189 m (atual Alaşehir, Turquia)', region: 'Ásia Menor', period: 'Século I d.C.', summary: 'Igreja elogiada sem repreensão, a quem Cristo abriu "uma porta aberta que ninguém pode fechar" e prometeu fazer do vencedor "coluna no santuário de Deus" (Ap 3:7-13).', geography: 'Região vulcânica sujeita a terremotos (por isso a metáfora de ser "coluna firme" que nunca mais sairá!).', archaeology: 'Pilares monumentais preservados da antiga igreja bizantina de São João.', verses: ['Apocalipse 3:7-13'], relatedMapId: 'paulo' },
    { id: 'gz-laodiceia', name: 'Laodiceia (7ª das 7 Igrejas)', original: 'Λαοδίκεια (Laodikeia)', etymology: 'Justiça do Povo', lat: 37.8358, lng: 29.1075, altitude: '+280 m (Vale do Lico, perto de Hierápolis e Colossos)', region: 'Frígia, Ásia Menor', period: 'Século I d.C.', summary: 'Repreendida por ser "morna" (Ap 3:14-22): metrópole bancária riquíssima, famosa pela lã negra e pelo colírio frígio — daí Cristo oferecer ouro refinado, vestes brancas e colírio espiritual!', geography: 'Não tinha fonte própria: recebia água quente das termas de Hierápolis por aqueduto de 9 km, que chegava literalmente MORNA e mineralizada!', archaeology: 'Tubulações de pedra calcificadas pelo carbonato de cálcio do aqueduto, dois teatros e igreja do séc. IV.', verses: ['Colossenses 4:16', 'Apocalipse 3:14-22'], relatedMapId: 'paulo' },
    { id: 'gz-colossos', name: 'Colossos', original: 'Κολοσσαί (Kolossai)', etymology: 'Cidade do Vale do Lico', lat: 37.7867, lng: 29.2611, altitude: '+360 m (16 km de Laodiceia)', region: 'Frígia, Ásia Menor', period: 'Século I d.C.', summary: 'Igreja fundada por Epafras e destinatária das epístolas de Paulo aos Colossenses e a Filemom (onde vivia o escravo Onésimo), exaltando a supremacia absoluta de Cristo.', geography: 'Banhada pelas águas frias e refrescantes que desciam do Monte Cadmo.', archaeology: 'Grande tell (colina arqueológica) ainda aguardando escavação extensiva.', verses: ['Colossenses 1:1-2', 'Filemom 1:1-2'], relatedMapId: 'paulo' },
    { id: 'gz-tessalonica', name: 'Tessalônica', original: 'Θεσσαλονίκη (Thessalonikē)', etymology: 'Capital da Província da Macedônia', lat: 40.6401, lng: 22.9444, altitude: 'Nível do mar (Golfo Termaico, Grécia)', region: 'Macedônia', period: 'Século I d.C.', summary: 'Metrópole portuária na Via Egnácia onde Paulo pregou por três sábados (At 17:1-9) e para a qual escreveu 1 e 2 Tessalonicenses sobre a esperança da volta de Cristo.', geography: 'Porto estratégico entre o Oriente e Roma, tornando a fé da igreja conhecida "em todo lugar" (1 Ts 1:8).', archaeology: 'Fórum Romano, Arco de Galério e inscrições confirmando o título raro "politarcas" usado por Lucas em Atos 17:6!', verses: ['Atos 17:1-9', '1 Tessalonicenses 1:1-8'], relatedMapId: 'paulo' },
    { id: 'gz-bereia', name: 'Bereia', original: 'Βέροια (Beroia)', etymology: 'Cidade dos Cristãos Nobres', lat: 40.5244, lng: 22.2024, altitude: '+128 m (Sopé do Monte Vermio, Grécia)', region: 'Macedônia', period: 'Século I d.C.', summary: 'Imortalizada pelo elogio bíblico em Atos 17:11: seus moradores receberam a Palavra com avidez, "examinando as Escrituras todos os dias para ver se as coisas eram de fato assim".', geography: 'Cidade interiorana tranquila a cerca de 75 km a sudoeste de Tessalônica.', archaeology: 'Tribuna (Bema) memorial do apóstolo Paulo com belos mosaicos históricos.', verses: ['Atos 17:10-14', 'Atos 20:4'], relatedMapId: 'paulo' },
    { id: 'gz-tiro', name: 'Tiro', original: 'צֹר (Tsor) / Τύρος', etymology: 'Rocha (Ilha-Fortaleza Fenícia)', lat: 33.2705, lng: 35.2038, altitude: 'Nível do mar (Sul do Líbano)', region: 'Fenícia', period: 'AT & NT', summary: 'Famosa potência marítima fenícia do rei Hirão (cedros do Templo de Salomão), alvo da profecia de Ezequiel 26, região visitada por Jesus (mulher siro-fenícia, Mc 7) e por Paulo (At 21).', geography: 'Originalmente dividida entre a cidade continental e a ilha fortificada, unida ao continente pelo aterro militar construído por Alexandre, o Grande (332 a.C.).', archaeology: 'Hipódromo romano monumental, arcos de triunfo e necrópole fenícia (Patrimônio UNESCO).', verses: ['1 Reis 5:1', 'Ezequiel 26:1-14', 'Marcos 7:24-30', 'Atos 21:3-6'], relatedMapId: 'jesus' },
    { id: 'gz-sidom', name: 'Sidom', original: 'צִידוֹן (Tsidon) / Σιδών', etymology: 'Pescaria / Cidade Fenícia Irmã de Tiro', lat: 33.5571, lng: 35.3729, altitude: 'Nível do mar (Costa do Líbano)', region: 'Fenícia', period: 'AT & NT', summary: 'Antigo porto fenício mencionado desde Gênesis 10; em sua região (Sarepta) Elias foi sustentado pela viúva durante a seca, e nela o centurião Júlio permitiu que Paulo visitasse amigos rumo a Roma (At 27:3).', geography: 'Porto natural protegido por ilhotas rochosas na costa do Mediterrâneo.', archaeology: 'Templo fenício de Eshmoun e castelo marítimo sobre o antigo porto.', verses: ['1 Reis 17:9', 'Mateus 15:21', 'Atos 27:3'], relatedMapId: 'jesus' },
    { id: 'gz-jope', name: 'Jope (Jafa)', original: 'יָפוֹ (Yafo) / Ἰόππη', etymology: 'Bela / Formosura', lat: 32.0543, lng: 34.7517, altitude: '+35 m (Promontório sobre o Mediterrâneo)', region: 'Costa de Israel (atual Tel Aviv-Jafa)', period: 'AT & NT', summary: 'Principal porto antigo de Jerusalém: de onde Jonas embarcou fugindo para Társis (Jn 1:3), onde Pedro ressuscitou Dorcas (At 9:36) e teve a visão do lençol no terraço da casa de Simão, o curtidor (At 10).', geography: 'Único porto natural rochoso na costa sul de Israel.', archaeology: 'Cidade Antiga de Jafa, portão egípcio de Ramsés II e zona portuária histórica.', verses: ['2 Crônicas 2:16', 'Jonas 1:3', 'Atos 9:36-43', 'Atos 10:5-23'], relatedMapId: 'jesus' },
    { id: 'gz-silo', name: 'Siló', original: 'שִׁילֹה (Shiloh)', etymology: 'Lugar de Repouso / Tranquilidade', lat: 32.0558, lng: 35.2895, altitude: '+715 m (Montes de Efraim)', region: 'Samaria / Efraim', period: 'Josué, Juízes & 1 Samuel', summary: 'Primeira capital espiritual de Israel após a conquista (Js 18:1): abrigou o Tabernáculo e a Arca da Aliança por 369 anos; local da oração de Ana e do chamado do menino Samuel (1 Sm 1–3).', geography: 'Bacia protegida no centro geográfico das 12 tribos, acessível de norte a sul.', archaeology: 'Escavações em Tel Shiloh revelaram uma plataforma retangular com as dimensões exatas do pátio do Tabernáculo e enorme depósito de jarros de armazenamento e ossos de animais sacrificiais!', verses: ['Josué 18:1', '1 Samuel 1:3-28', '1 Samuel 3:1-21', 'Jeremias 7:12'], relatedMapId: 'reinos' },
    { id: 'gz-betel', name: 'Betel', original: 'בֵּית־אֵל (Beit-El)', etymology: 'Casa de Deus', lat: 31.9417, lng: 35.2219, altitude: '+880 m (17 km ao norte de Jerusalém)', region: 'Rota dos Patriarcas', period: 'Patriarcas & Reis', summary: 'Onde Abraão ergueu um altar ao chegar a Canaã (Gn 12:8) e onde Jacó sonhou com a escada que tocava o céu com anjos subindo e descendo, declarando: "Este lugar é a Casa de Deus!" (Gn 28:17).', geography: 'Entroncamento elevado na Rota dos Patriarcas.', archaeology: 'Sítio de Beitin com muralhas da Idade do Bronze e estrato de destruição.', verses: ['Gênesis 12:8', 'Gênesis 28:10-22', '1 Reis 12:29'], relatedMapId: 'reinos' },
    { id: 'gz-engedi', name: 'En-Gedi', original: 'עֵין גֶּדִי (Ein Gedi)', etymology: 'Fonte do Cabrito', lat: 31.4667, lng: 35.3833, altitude: '-390 m (Oásis na margem oeste do Mar Morto)', region: 'Deserto da Judeia', period: '1 Samuel & Cantares', summary: 'Oásis deslumbrante com cachoeiras e cavernas no meio do deserto onde Davi se refugiou do rei Saul e poupou-lhe a vida cortando apenas a orla do manto (1 Sm 24), inspirando vários Salmos.', geography: 'Contraste dramático entre o deserto rochoso escaldante e as nascentes de água doce cristalina.', archaeology: 'Cavernas naturais, terraços agrícolas antigos e sinagoga bizantina com famoso mosaico.', verses: ['1 Samuel 23:29', '1 Samuel 24:1-22', 'Cantares 1:14', 'Ezequiel 47:10'], relatedMapId: 'reinos' },
    { id: 'gz-qumran', name: 'Qumran (Manuscritos do Mar Morto)', original: 'חִרְבַּת קוּמְרָן', etymology: 'Sítio dos Rolos do Mar Morto', lat: 31.7414, lng: 35.4594, altitude: '-370 m (Extremo Noroeste do Mar Morto)', region: 'Deserto da Judeia', period: 'c. 200 a.C. – 68 d.C.', summary: 'Comunidade judaica (essênios) que preservou em 11 cavernas os Manuscritos do Mar Morto — incluindo o Rolo Completo de Isaías, 1.000 anos mais antigo que os manuscritos anteriores, confirmando a fidelidade bíblica!', geography: 'Clima hiperárido que preservou pergaminhos de couro e papiros por dois milênios.', archaeology: 'Scriptorium, tanques rituais (mikvaot) e as 11 cavernas dos manuscritos descobertas a partir de 1947.', verses: ['Isaías 40:3', 'Lucas 3:2-4'], relatedMapId: 'jesus' },
    { id: 'gz-susa', name: 'Susa (Capital Persa)', original: 'שׁוּשַׁן (Shushan)', etymology: 'Lírio / Fortaleza Real da Pérsia', lat: 32.1892, lng: 48.2578, altitude: '+87 m (Sudoeste do Irã atual)', region: 'Elão / Império Medo-Persa', period: 'Ester, Neemias & Daniel', summary: 'Palácio de inverno dos reis persas onde a rainha Ester intercedeu para salvar o povo judeu, onde Neemias servia como copeiro do rei Artaxerxes (Ne 1:1) e onde Daniel recebeu a visão de Dn 8.', geography: 'Planície quente do Elão, escolhida pelos reis persas para escapar do inverno rigoroso de Persépolis.', archaeology: 'Palácio de Dario I e Xerxes (Assuero) escavado com precisão que confirma cada detalhe arquitetônico de Ester 1!', verses: ['Neemias 1:1', 'Ester 1:2', 'Daniel 8:2'], relatedMapId: 'crescente' },
    { id: 'gz-alexandria', name: 'Alexandria', original: 'Ἀλεξάνδρεια (Alexandreia)', etymology: 'Metrópole Cultural do Egito', lat: 31.2001, lng: 29.9187, altitude: 'Nível do mar (Delta Oeste do Nilo)', region: 'Egito', period: 'Período Intertestamentário & NT', summary: 'Berço da tradução da Septuaginta (LXX — o AT traduzido para o grego que os apóstolos citavam!), cidade natal do eloquente pregador Apolo (At 18:24) e sede da Igreja fundada por Marcos.', geography: 'Maior porto intelectual do Mediterrâneo antigo, célebre pelo Farol e pela Grande Biblioteca.', archaeology: 'Catacumbas romanas, Coluna de Pompeu e vestígios submersos do antigo porto real.', verses: ['Atos 6:9', 'Atos 18:24', 'Atos 27:6'], relatedMapId: 'paulo' },
    { id: 'gz-creta', name: 'Ilha de Creta (Bons Portos)', original: 'Κρήτη (Krētē)', etymology: 'Maior Ilha do Mar Egeu', lat: 35.2401, lng: 24.8093, altitude: 'Montanhas até +2.456 m', region: 'Mar Mediterrâneo', period: 'Atos 27 & Epístola a Tito', summary: 'Ilha onde o navio de Paulo abrigou-se em Bons Portos antes da tempestade Euroaquilão (At 27:7-13) e onde Paulo deixou Tito para organizar as igrejas e constituir presbíteros (Tt 1:5).', geography: 'Barreira montanhosa de 260 km no sul do Egeu; sua costa sul oferecia abrigo contra ventos do norte.', archaeology: 'Baía de Kali Limenes (Bons Portos) conserva até hoje o nome bíblico original!', verses: ['Atos 2:11', 'Atos 27:7-13', 'Tito 1:5'], relatedMapId: 'paulo' },
    { id: 'gz-malta', name: 'Ilha de Malta (Melita)', original: 'Μελίτη (Melitē)', etymology: 'Refúgio / Ilha do Mel', lat: 35.948, lng: 14.3875, altitude: 'Ilha calcária no Mediterrâneo Central', region: 'Sul da Sicília', period: 'Atos 28 (c. 60 d.C.)', summary: 'Ilha do naufrágio de Paulo sem nenhuma perda de vida (At 27–28), onde sobreviveu ileso à picada de uma víbora, curou o pai de Públio e evangelizou os moradores durante três meses de inverno.', geography: 'Situada exatamente na trajetória de deriva dos ventos nordeste (Euroaquilão) vindos de Creta.', archaeology: 'Baía de São Paulo (St. Paul’s Bay) e catacumbas cristãs primitivas de Rabat.', verses: ['Atos 28:1-11'], relatedMapId: 'paulo' },
    { id: 'gz-chipre', name: 'Ilha de Chipre (Salamina & Pafos)', original: 'Κύπρος (Kypros)', etymology: 'Ilha do Cobre', lat: 34.772, lng: 32.4297, altitude: 'Montes Troodos até +1.952 m', region: 'Mediterrâneo Oriental', period: 'Atos 13', summary: 'Terra natal de Barnabé (At 4:36) e primeira parada da 1ª viagem missionária: em Pafos o procônsul Sérgio Paulo converteu-se após o confronto com o mago Elimas (At 13:4-12).', geography: 'A apenas 100 km da costa da Síria, ponte natural a partir de Antioquia.', archaeology: 'Inscrição grega com o nome de "Sérgio Paulo, procônsul", e ruínas de Pafos e Salamina.', verses: ['Atos 4:36', 'Atos 13:4-13'], relatedMapId: 'paulo' },
    { id: 'gz-galileia-mar', name: 'Mar da Galileia (Lago de Genesaré)', original: 'יָם כִּנֶּרֶת (Yam Kinneret)', etymology: 'Lago em Forma de Harpa (Kinnor)', lat: 32.8231, lng: 35.5831, altitude: '-212 m abaixo do nível do mar', region: 'Galileia', period: 'Evangelhos', summary: 'Lago de água doce de 21×13 km onde Jesus chamou os pescadores, acalmou a tempestade, andou sobre as águas e preparou o desjejum na praia após a ressurreição (Jo 21).', geography: 'Cercado por desfiladeiros das Colinas de Golã, o choque de ventos frios com o ar quente da bacia a -212m provoca tempestades súbitas até hoje!', archaeology: '"Barco da Galileia" do século I d.C. perfeitamente preservado na lama e descoberto em 1986.', verses: ['Mateus 4:18', 'Marcos 4:35-41', 'João 21:1-14'], relatedMapId: 'jesus' },
    { id: 'gz-mar-morto', name: 'Mar Morto (Mar Salgado)', original: 'יָם הַמֶּלַח (Yam HaMelach)', etymology: 'Mar de Sal (Ponto Mais Baixo da Terra)', lat: 31.559, lng: 35.4732, altitude: '-430 m abaixo do nível do mar', region: 'Vale do Rift / Judeia e Moabe', period: 'AT & NT', summary: 'Ponto terrestre mais baixo do planeta (~34% de salinidade, sem vida marinha), limite da Planície de Sodoma/Gomorra e palco da visão profética de Ezequiel 47 onde suas águas serão curadas.', geography: 'Recebe as águas do Rio Jordão mas não tem saída, evaporando sob o calor do deserto.', archaeology: 'Sítios vizinhos de Massada, Qumran, En-Gedi e Bab edh-Dhra.', verses: ['Gênesis 14:3', 'Josué 3:16', 'Ezequiel 47:8-10'], relatedMapId: 'jesus' },
    { id: 'gz-jordao', name: 'Rio Jordão (Betânia Além-Jordão)', original: 'נְהַר הַיַּרְדֵּן (HaYarden)', etymology: 'O Que Desce', lat: 31.8369, lng: 35.5469, altitude: 'Desce de +380 m (Hermom) a -430 m (Mar Morto)', region: 'Vale do Jordão', period: 'AT & NT', summary: 'Aberto milagrosamente para Josué e Israel entrarem em Canaã (Js 3), cenário da cura de Naamã (2 Rs 5), do ministério de João Batista e do Batismo de Jesus quando o céu se abriu (Mt 3:13-17).', geography: 'Percorre um vale de falha geológica sinuoso entre o Mar da Galileia e o Mar Morto.', archaeology: 'Sítio de Qasr el-Yahud / Al-Maghtas (Betânia Além-Jordão, Patrimônio UNESCO).', verses: ['Josué 3:14-17', '2 Reis 5:10-14', 'Mateus 3:13-17'], relatedMapId: 'jesus' },
    { id: 'gz-petra', name: 'Petra / Sela (Edom)', original: 'סֶלַע (Sela) / Πέτρα', etymology: 'A Rocha / Fortaleza dos Edomitas e Nabateus', lat: 30.3285, lng: 35.4444, altitude: '+810 m (Desfiladeiro Siq)', region: 'Edom (Jordânia atual)', period: 'AT (Obadias / 2 Reis) & Era de Paulo', summary: 'Fortaleza esculpida na rocha rosada em Edom ("tu que habitas nas fendas das rochas", Obadias 1:3) e capital do Reino Nabateu (Arábia) onde Paulo passou tempo após sua conversão (Gl 1:17; 2 Co 11:32).', geography: 'Acessível por um cânion estreito de 1,2 km com paredões de 80 metros de altura.', archaeology: 'Fachadas monumentais esculpidas na rocha (Al-Khazneh), sistema hidráulico nabateu e teatro.', verses: ['2 Reis 14:7', 'Obadias 1:3', 'Gálatas 1:17'], relatedMapId: 'exodo' },
  ];

  // =========================================================================
  // RENDERIZAÇÃO: 1. LÉXICO TRILÍNGUE (HEBRAICO, ARAMAICO & GREGO KOINÉ)
  // =========================================================================
  function getMergedLexicon(host) {
    const base = Array.isArray(_lexiconBase) ? _lexiconBase : [];
    const custom = Array.isArray(host.getCustomLexicon()) ? host.getCustomLexicon() : [];
    return [...custom, ...base];
  }

  function langMeta(lang) {
    if (lang === 'hebraico') return { label: 'Hebraico Bíblico (AT)', short: 'Hebraico', dir: 'rtl', badgeCls: 'lex-badge-heb', flag: '🇮🇱' };
    if (lang === 'aramaico') return { label: 'Aramaico Bíblico (AT/NT)', short: 'Aramaico', dir: 'rtl', badgeCls: 'lex-badge-ara', flag: '🏛️' };
    return { label: 'Grego Koiné (NT)', short: 'Grego Koiné', dir: 'ltr', badgeCls: 'lex-badge-gre', flag: '🇬🇷' };
  }

  function renderInlineAudioBarHtml(host) {
    const esc = host.esc;
    const audioSt = host.getStudyAudioState ? host.getStudyAudioState() : { status: 'idle', rate: 1.0, voiceGender: 'male', audioEngineMode: 'hd', title: '' };
    const isActive = audioSt.status && audioSt.status !== 'idle';
    const isLoading = audioSt.status === 'loading';
    const isPaused = audioSt.status === 'paused';
    const rate = Number(audioSt.rate || 1.0);
    const isMale = audioSt.voiceGender !== 'female';
    const isInstant = audioSt.audioEngineMode === 'instant';
    const rates = [0.75, 0.85, 1.0, 1.15, 1.25, 1.5, 1.75, 2.0];

    const statusTxt = isLoading
      ? `⏳ Preparando áudio: ${audioSt.title || ''}...`
      : isPaused
      ? `⏸ Pausado: ${audioSt.title || ''}`
      : isActive
      ? `${audioSt.fromCache ? '⚡ Cache 0ms' : '🔊 Tocando'}: ${audioSt.title || ''}`
      : '🎙️ Pronto • Clique em Pronúncia ou Ouvir Exegese nos cartões';

    return `
      <div class="lex-voice-control-bar" id="lex-inline-audio-bar">
        <div class="lex-voice-status" id="lex-audio-status-txt">${esc(statusTxt)}</div>
        <div class="lex-voice-actions">
          <button class="chip ${isInstant ? 'active' : ''}" id="lex-audio-engine-btn" style="padding:4px 9px;font-size:11.5px;" title="Alternar entre Voz HD (Gemini Neural com Chunking + Cache 0ms) e Voz Instantânea (< 0.1s)">
            ${isInstant ? '⚡ Rápida (<0.1s)' : '✨ Voz HD'}
          </button>
          <div style="display:flex;align-items:center;gap:4px;">
            <button class="chip ${isMale ? 'active' : ''}" id="lex-voice-male" style="padding:4px 9px;font-size:11.5px;">👨 Masc.</button>
            <button class="chip ${!isMale ? 'active' : ''}" id="lex-voice-female" style="padding:4px 9px;font-size:11.5px;">👩 Fem.</button>
          </div>
          <label style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:700;color:var(--text-muted);">
            ⚡ Vel.:
            <select id="lex-audio-rate-sel" class="select-field study-audio-rate-sel" aria-label="Velocidade do áudio do léxico">
              ${rates.map((r) => `<option value="${r.toFixed(2)}" ${Math.abs(rate - r) < 0.04 ? 'selected' : ''}>${r.toFixed(r === 1 || r === 1.5 || r === 2 ? 1 : 2)}x</option>`).join('')}
            </select>
          </label>
          <button class="btn btn-xs ${isPaused ? 'btn-emerald' : 'btn-gold'}" id="lex-audio-pause-btn" ${(!isActive || isLoading) ? 'disabled' : ''}>
            ${isPaused ? '▶ Retomar' : '⏸ Pausar'}
          </button>
          <button class="btn btn-xs btn-danger" id="lex-audio-stop-btn" ${!isActive ? 'disabled' : ''}>
            ⏹ Parar
          </button>
        </div>
      </div>
    `;
  }

  function bindInlineAudioBar(container, host) {
    ensureAudioBarSync();
    const pauseBtn = container.querySelector('#lex-audio-pause-btn');
    const stopBtn = container.querySelector('#lex-audio-stop-btn');
    const rateSel = container.querySelector('#lex-audio-rate-sel');
    const maleBtn = container.querySelector('#lex-voice-male');
    const femBtn = container.querySelector('#lex-voice-female');
    const engBtn = container.querySelector('#lex-audio-engine-btn');

    if (pauseBtn) pauseBtn.onclick = () => host.pauseResumeStudyAudio?.();
    if (stopBtn) stopBtn.onclick = () => host.stopStudyAudio?.();
    if (rateSel) rateSel.onchange = (e) => host.setStudyAudioRate?.(Number(e.target.value));
    if (maleBtn) maleBtn.onclick = () => { host.setVoiceGender?.('male'); renderLexiconView(container, host); };
    if (femBtn) femBtn.onclick = () => { host.setVoiceGender?.('female'); renderLexiconView(container, host); };
    if (engBtn) {
      engBtn.onclick = () => {
        const cur = host.getStudyAudioState ? host.getStudyAudioState().audioEngineMode : 'hd';
        host.setAudioEngineMode?.(cur === 'instant' ? 'hd' : 'instant');
        renderLexiconView(container, host);
      };
    }
  }

  function langNameFull(code) {
    if (code === 'hebraico') return 'Hebraico Bíblico (AT)';
    if (code === 'aramaico') return 'Aramaico Bíblico (AT/NT)';
    if (code === 'grego') return 'Grego Koiné (NT)';
    if (code === 'pt') return 'Português (BR)';
    return 'Detectar Automaticamente';
  }

  function langShortBadge(code) {
    if (code === 'hebraico') return '🇮🇱 Hebraico Bíblico';
    if (code === 'aramaico') return '🏛️ Aramaico Bíblico';
    if (code === 'grego') return '🇬🇷 Grego Koiné';
    if (code === 'pt') return '🇧🇷 Português';
    return '✨ Auto-Detectar';
  }

  async function runBiblicalTranslation(container, host) {
    const raw = (studyState.transInput || '').trim();
    if (!raw) {
      host.showToast('Digite uma palavra, frase ou versículo para traduzir.', 'info');
      return;
    }

    const src = studyState.transSourceLang || 'pt';
    let dst = studyState.transTargetLang || 'hebraico';
    if (src === dst && src !== 'auto') {
      dst = src === 'pt' ? 'hebraico' : 'pt';
      studyState.transTargetLang = dst;
    }

    studyState.transLoading = true;
    renderLexiconView(container, host);

    const apiKey = host.getGeminiKey();
    const allEntries = getMergedLexicon(host);

    // Contingência offline / sem chave API usando base local de verbetes
    if (!apiKey || !navigator.onLine) {
      const normRaw = host.normalizeForRag(raw);
      const words = normRaw.split(/\s+/).filter((w) => w.length >= 2);
      const hits = allEntries.filter((e) => {
        const hay = host.normalizeForRag(`${e.original} ${e.transliteration} ${e.portuguese} ${e.strong}`);
        return hay.includes(normRaw) || words.some((w) => hay.includes(w));
      }).slice(0, 6);

      studyState.transLoading = false;
      if (hits.length > 0) {
        const targetIsOrig = dst !== 'pt';
        const filteredHits = targetIsOrig ? hits.filter((h) => h.language === dst) : hits;
        const usedHits = filteredHits.length ? filteredHits : hits;
        studyState.transResult = {
          id: `tr-off-${Date.now()}`,
          sourceText: raw,
          sourceLang: src,
          targetLang: targetIsOrig ? (usedHits[0].language || dst) : 'pt',
          translatedText: targetIsOrig ? usedHits.map((h) => h.original).join(' • ') : usedHits.map((h) => h.portuguese).join(' | '),
          transliteration: usedHits.map((h) => h.transliteration).join(' • '),
          phonetic: usedHits.map((h) => h.phonetic || h.transliteration).join(' • '),
          literalTranslation: usedHits.map((h) => `${h.transliteration} = ${h.portuguese}`).join('; '),
          interlinear: usedHits.map((h) => ({
            original: h.original,
            transliteration: h.transliteration,
            strong: h.strong,
            morphology: h.morphology || h.root || '-',
            meaning: h.portuguese,
          })),
          exegeticalNote: 'Resultado montado em modo offline a partir dos seus verbetes verificados. Conecte sua chave Gemini Pro online para traduzir frases completas e versículos inteiros com análise gramatical.',
          verses: Array.from(new Set(usedHits.flatMap((h) => h.verses || []))).slice(0, 5),
          isOffline: true,
          createdAt: new Date().toISOString(),
        };
        host.showToast('Tradução gerada em modo offline (base local).', 'info');
      } else {
        host.showToast('Configure sua chave Gemini Pro online para traduzir textos livres nos idiomas bíblicos.', 'warning');
      }
      renderLexiconView(container, host);
      return;
    }

    const prompt = `Você é um Doutor em Linguística Bíblica e Tradutor Exegético especialista em Hebraico Bíblico (AT - Texto Massorético com niqqud), Aramaico Bíblico (Daniel/Esdras/NT) e Grego Koiné (NT - NA28/TR com acentos politônicos).
Traduza o texto abaixo com máximo rigor filológico e teológico:
- Idioma de Origem: ${langNameFull(src)}
- Idioma de Destino: ${langNameFull(dst)}
- Texto: """${raw}"""

Retorne ESTRITAMENTE um JSON válido:
{
  "detectedSourceLang": "pt | hebraico | aramaico | grego",
  "targetLang": "${dst}",
  "translatedText": "tradução principal exata (se Hebraico/Aramaico inclua sinais vocálicos niqqud; se Grego Koiné inclua acentos politônicos)",
  "transliteration": "transliteração acadêmica completa do texto no idioma bíblico",
  "phonetic": "guia simples de pronúncia falada em português para leitura em púlpito",
  "literalTranslation": "tradução literal/interlinear fiel em português",
  "interlinear": [
    {
      "original": "palavra no idioma bíblico",
      "transliteration": "transliteração",
      "strong": "Hxxxx ou Gxxxx",
      "morphology": "classe gramatical, raiz/binyan ou tempo/voz/caso",
      "meaning": "sentido exato em português"
    }
  ],
  "exegeticalNote": "explicação teológica, gramatical e cultural clara sobre as nuances desta tradução (2 a 4 frases)",
  "verses": ["Referência bíblica relacionada 1", "Referência 2"]
}`;

    try {
      const res = await host.callGeminiJson(prompt);
      if (res && res.success && res.data && res.data.translatedText) {
        const d = res.data;
        const resultObj = {
          id: `tr-${Date.now()}`,
          sourceText: raw,
          sourceLang: d.detectedSourceLang || src,
          targetLang: d.targetLang || dst,
          translatedText: String(d.translatedText),
          transliteration: String(d.transliteration || ''),
          phonetic: String(d.phonetic || ''),
          literalTranslation: String(d.literalTranslation || ''),
          interlinear: Array.isArray(d.interlinear) ? d.interlinear.slice(0, 18) : [],
          exegeticalNote: String(d.exegeticalNote || ''),
          verses: Array.isArray(d.verses) ? d.verses.slice(0, 6) : [],
          isOffline: false,
          createdAt: new Date().toISOString(),
        };
        studyState.transResult = resultObj;
        host.addTranslatorHistory?.(resultObj);
        // Speculative Prefetch: pré-aquece silenciosamente a pronúncia original em background (0ms ao clicar!)
        const origLang = resultObj.targetLang !== 'pt' ? resultObj.targetLang : resultObj.sourceLang;
        const spokenPreview = resultObj.targetLang !== 'pt'
          ? `${resultObj.translatedText} ... ${resultObj.phonetic || resultObj.transliteration}`
          : `${resultObj.sourceText} ... ${resultObj.phonetic || resultObj.transliteration} ... Tradução: ${resultObj.translatedText}`;
        host.prefetchStudyPronunciation?.(spokenPreview, { mode: 'original', langLabel: langNameFull(origLang) });
        host.showToast('🌐 Tradução bíblica exegética concluída!', 'success');
      } else {
        host.showToast(`Não foi possível traduzir agora: ${res?.error || 'tente novamente'}`, 'warning');
      }
    } catch (e) {
      host.showToast(`Erro na tradução bíblica: ${e.message}`, 'error');
    } finally {
      studyState.transLoading = false;
      renderLexiconView(container, host);
    }
  }

  function renderTranslatorPanelHtml(host) {
    const esc = host.esc;
    const res = studyState.transResult;
    const history = host.getTranslatorHistory ? host.getTranslatorHistory() : [];
    const targetDir = (res?.targetLang === 'hebraico' || res?.targetLang === 'aramaico') ? 'rtl' : 'ltr';
    const targetIsBiblical = res && res.targetLang !== 'pt';

    const quickExamples = [
      { label: 'O Senhor é o meu pastor', src: 'pt', dst: 'hebraico', txt: 'O Senhor é o meu pastor, nada me faltará.' },
      { label: 'No princípio era o Verbo', src: 'pt', dst: 'grego', txt: 'No princípio era o Verbo, e o Verbo estava com Deus.' },
      { label: 'Abba, Pai (Aramaico)', src: 'pt', dst: 'aramaico', txt: 'Pai querido, seja feita a tua vontade.' },
      { label: 'בְּרֵאשִׁית בָּרָא אֱלֹהִים', src: 'hebraico', dst: 'pt', txt: 'בְּרֵאשִׁית בָּרָא אֱלֹהִים אֵת הַשָּׁמַיִם וְאֵת הָאָרֶץ' },
      { label: 'Ἐν ἀρχῇ ἦν ὁ λόγος', src: 'grego', dst: 'pt', txt: 'Ἐν ἀρχῇ ἦν ὁ λόγος' },
      { label: 'טַלִיתָא קוּמִי (Talita cumi)', src: 'aramaico', dst: 'pt', txt: 'טַלִיתָא קוּמִי' },
    ];

    return `
      <div class="card trans-workbench-card">
        <div class="trans-lang-bar">
          <div class="trans-lang-col">
            <label class="editor-section-label" style="margin-bottom:4px;">Idioma de Origem</label>
            <select id="trans-src-sel" class="select-field">
              <option value="pt" ${studyState.transSourceLang === 'pt' ? 'selected' : ''}>🇧🇷 Português (BR)</option>
              <option value="auto" ${studyState.transSourceLang === 'auto' ? 'selected' : ''}>✨ Detectar Automaticamente</option>
              <option value="hebraico" ${studyState.transSourceLang === 'hebraico' ? 'selected' : ''}>🇮🇱 Hebraico Bíblico (AT)</option>
              <option value="aramaico" ${studyState.transSourceLang === 'aramaico' ? 'selected' : ''}>🏛️ Aramaico Bíblico</option>
              <option value="grego" ${studyState.transSourceLang === 'grego' ? 'selected' : ''}>🇬🇷 Grego Koiné (NT)</option>
            </select>
          </div>
          <button class="btn btn-sm btn-outline trans-swap-btn" id="trans-swap-btn" title="Inverter idiomas de origem e destino">⇄</button>
          <div class="trans-lang-col">
            <label class="editor-section-label" style="margin-bottom:4px;">Traduzir Para</label>
            <select id="trans-dst-sel" class="select-field">
              <option value="hebraico" ${studyState.transTargetLang === 'hebraico' ? 'selected' : ''}>🇮🇱 Hebraico Bíblico (com Niqqud)</option>
              <option value="aramaico" ${studyState.transTargetLang === 'aramaico' ? 'selected' : ''}>🏛️ Aramaico Bíblico (AT/NT)</option>
              <option value="grego" ${studyState.transTargetLang === 'grego' ? 'selected' : ''}>🇬🇷 Grego Koiné (Politônico)</option>
              <option value="pt" ${studyState.transTargetLang === 'pt' ? 'selected' : ''}>🇧🇷 Português (Exegético)</option>
            </select>
          </div>
        </div>

        <textarea id="trans-input-txt" class="textarea-field" rows="3" placeholder="Digite uma palavra, frase ou versículo em Português, Hebraico, Aramaico ou Grego Koiné...">${esc(studyState.transInput)}</textarea>

        <div class="trans-action-row">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <button class="btn btn-purple" id="trans-run-btn" ${studyState.transLoading ? 'disabled' : ''}>
              ${studyState.transLoading ? '⏳ Traduzindo & Analisando...' : '🌐 Traduzir com Rigor Exegético'}
            </button>
            ${studyState.transInput ? `<button class="btn btn-sm btn-outline" id="trans-clear-btn">Limpar</button>` : ''}
          </div>
          <span style="font-size:11.5px;color:var(--text-muted);">Inclui escrita original, transliteração, pronúncia em Voz HD e análise interlinear</span>
        </div>

        <div class="lex-filter-row" style="margin-top:10px;">
          ${quickExamples.map((ex, i) => `<button class="chip" data-trans-example="${i}">⚡ ${esc(ex.label)}</button>`).join('')}
        </div>
      </div>

      ${res ? `
        <div class="card trans-result-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="tag tag-gold">${langShortBadge(res.sourceLang)} → ${langShortBadge(res.targetLang)}</span>
              <span class="tag ${res.isOffline ? 'tag-blue' : 'tag-green'}">${res.isOffline ? 'Base Local Offline' : '✓ Tradução Exegética IA'}</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-xs btn-gold" id="trans-speak-orig-btn">🗣️ Ouvir Pronúncia HD</button>
              <button class="btn btn-xs btn-primary" id="trans-speak-note-btn">🔊 Ouvir Explicação</button>
              <button class="btn btn-xs btn-outline" id="trans-copy-btn">📋 Copiar</button>
            </div>
          </div>

          <div class="trans-output-hero" dir="${targetDir}">
            ${esc(res.translatedText)}
          </div>

          ${res.transliteration ? `
            <div class="lex-detail-item" style="margin-top:10px;">
              <strong>🔤 Transliteração Acadêmica:</strong> <em>${esc(res.transliteration)}</em>
              ${res.phonetic ? `<div style="margin-top:4px;color:var(--text-muted);">🗣️ <strong>Pronúncia guiada:</strong> ${esc(res.phonetic)}</div>` : ''}
            </div>
          ` : ''}

          ${res.literalTranslation ? `
            <div class="lex-detail-item" style="margin-top:8px;">
              <strong>📖 Tradução Literal / Sentido Direto:</strong> ${esc(res.literalTranslation)}
            </div>
          ` : ''}

          ${Array.isArray(res.interlinear) && res.interlinear.length > 0 ? `
            <div style="margin-top:12px;">
              <div style="font-size:12.5px;font-weight:800;color:var(--gold);margin-bottom:6px;">🔬 ANÁLISE INTERLINEAR PALAVRA POR PALAVRA</div>
              <div class="trans-interlinear-wrap">
                <table class="trans-interlinear-table">
                  <thead>
                    <tr>
                      <th>Original</th>
                      <th>Transliteração</th>
                      <th>Strong</th>
                      <th>Morfologia</th>
                      <th>Significado</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${res.interlinear.map((w) => `
                      <tr>
                        <td class="trans-orig-cell" dir="${(res.targetLang === 'hebraico' || res.targetLang === 'aramaico' || res.sourceLang === 'hebraico' || res.sourceLang === 'aramaico') ? 'rtl' : 'ltr'}">${esc(w.original)}</td>
                        <td><em>${esc(w.transliteration)}</em></td>
                        <td><span class="tag tag-gold" style="font-size:10.5px;">${esc(w.strong || '—')}</span></td>
                        <td style="font-size:12px;color:var(--text-muted);">${esc(w.morphology || '—')}</td>
                        <td><strong>${esc(w.meaning)}</strong></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          ` : ''}

          ${res.exegeticalNote ? `
            <div class="lex-detail-item lex-homiletic" style="margin-top:10px;">
              <strong>🎓 Nota Exegética & Cultural:</strong> ${esc(res.exegeticalNote)}
            </div>
          ` : ''}

          ${(res.verses || []).length ? `
            <div class="tags-row" style="margin-top:10px;">
              ${res.verses.map((v) => `<span class="tag tag-blue" style="font-size:11px;">📖 ${esc(v)}</span>`).join('')}
            </div>
          ` : ''}

          <div class="lex-footer-actions" style="margin-top:12px;">
            <button class="btn btn-xs btn-purple" id="trans-ask-ai-btn">🧠 Aprofundar no Teólogo IA</button>
            <button class="btn btn-xs btn-emerald" id="trans-to-sermon-btn">📝 Inserir no Sermão</button>
            ${targetIsBiblical ? `<button class="btn btn-xs btn-outline" id="trans-swap-with-result">⇄ Traduzir Resultado de Volta</button>` : ''}
          </div>
        </div>
      ` : ''}

      ${history.length > 0 ? `
        <div class="card" style="margin-top:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
            <strong style="font-size:13.5px;">🕒 Histórico de Traduções Recentes (${history.length})</strong>
            <button class="btn btn-xs btn-outline" id="trans-clear-hist-btn">Limpar Histórico</button>
          </div>
          <div class="trans-history-list">
            ${history.slice(0, 8).map((h) => `
              <button class="trans-history-item" data-trans-hist-id="${esc(h.id)}">
                <div style="font-size:11px;color:var(--gold);font-weight:800;">${langShortBadge(h.sourceLang)} → ${langShortBadge(h.targetLang)}</div>
                <div style="font-size:13px;font-weight:700;color:var(--text);margin-top:2px;">${esc(h.sourceText.slice(0, 70))}${h.sourceText.length > 70 ? '…' : ''}</div>
                <div style="font-size:13px;color:var(--primary);margin-top:2px;">${esc(h.translatedText.slice(0, 75))}${h.translatedText.length > 75 ? '…' : ''}</div>
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}
    `;
  }

  function bindTranslatorPanel(container, host) {
    const srcSel = container.querySelector('#trans-src-sel');
    const dstSel = container.querySelector('#trans-dst-sel');
    const txtArea = container.querySelector('#trans-input-txt');
    const swapBtn = container.querySelector('#trans-swap-btn');
    const runBtn = container.querySelector('#trans-run-btn');
    const clrBtn = container.querySelector('#trans-clear-btn');

    if (srcSel) srcSel.onchange = () => { studyState.transSourceLang = srcSel.value; };
    if (dstSel) dstSel.onchange = () => { studyState.transTargetLang = dstSel.value; };
    if (txtArea) {
      txtArea.oninput = () => { studyState.transInput = txtArea.value; };
      txtArea.onkeydown = (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          runBiblicalTranslation(container, host);
        }
      };
    }
    if (swapBtn) {
      swapBtn.onclick = () => {
        const curSrc = studyState.transSourceLang === 'auto' ? 'hebraico' : studyState.transSourceLang;
        const curDst = studyState.transTargetLang;
        studyState.transSourceLang = curDst;
        studyState.transTargetLang = curSrc;
        renderLexiconView(container, host);
      };
    }
    if (runBtn) runBtn.onclick = () => runBiblicalTranslation(container, host);
    if (clrBtn) {
      clrBtn.onclick = () => {
        studyState.transInput = '';
        studyState.transResult = null;
        renderLexiconView(container, host);
      };
    }

    const quickExamples = [
      { src: 'pt', dst: 'hebraico', txt: 'O Senhor é o meu pastor, nada me faltará.' },
      { src: 'pt', dst: 'grego', txt: 'No princípio era o Verbo, e o Verbo estava com Deus.' },
      { src: 'pt', dst: 'aramaico', txt: 'Pai querido, seja feita a tua vontade.' },
      { src: 'hebraico', dst: 'pt', txt: 'בְּרֵאשִׁית בָּרָא אֱלֹהִים אֵת הַשָּׁמַיִם וְאֵת הָאָרֶץ' },
      { src: 'grego', dst: 'pt', txt: 'Ἐν ἀρχῇ ἦν ὁ λόγος' },
      { src: 'aramaico', dst: 'pt', txt: 'טַלִיתָא קוּמִי' },
    ];
    container.querySelectorAll('[data-trans-example]').forEach((b) => {
      b.onclick = () => {
        const ex = quickExamples[Number(b.dataset.transExample)];
        if (!ex) return;
        studyState.transSourceLang = ex.src;
        studyState.transTargetLang = ex.dst;
        studyState.transInput = ex.txt;
        runBiblicalTranslation(container, host);
      };
    });

    const res = studyState.transResult;
    if (res) {
      const speakOrigBtn = container.querySelector('#trans-speak-orig-btn');
      const speakNoteBtn = container.querySelector('#trans-speak-note-btn');
      const copyBtn = container.querySelector('#trans-copy-btn');
      const askAiBtn = container.querySelector('#trans-ask-ai-btn');
      const toSermonBtn = container.querySelector('#trans-to-sermon-btn');
      const swapResBtn = container.querySelector('#trans-swap-with-result');

      if (speakOrigBtn) {
        speakOrigBtn.onclick = () => {
          const origLang = res.targetLang !== 'pt' ? res.targetLang : res.sourceLang;
          const spoken = res.targetLang !== 'pt'
            ? `${res.translatedText} ... ${res.phonetic || res.transliteration}`
            : `${res.sourceText} ... ${res.phonetic || res.transliteration} ... Tradução: ${res.translatedText}`;
          host.speakStudyAudio(spoken, {
            mode: 'original',
            langLabel: langNameFull(origLang),
            key: `trans-orig:${res.id}`,
            title: `Pronúncia • ${(res.transliteration || res.sourceText).slice(0, 32)}`,
            btnEl: speakOrigBtn,
          });
        };
      }
      if (speakNoteBtn) {
        speakNoteBtn.onclick = () => {
          const script = `Tradução bíblica: ${res.literalTranslation || res.translatedText}. ${res.exegeticalNote || ''}`;
          host.speakStudyAudio(script, {
            mode: 'narration',
            key: `trans-note:${res.id}`,
            title: `Explicação • ${res.sourceText.slice(0, 32)}`,
            btnEl: speakNoteBtn,
          });
        };
      }
      if (copyBtn) {
        copyBtn.onclick = () => {
          const txt = `${res.sourceText}\n→ ${res.translatedText}\nTransliteração: ${res.transliteration || '-'}\nPronúncia: ${res.phonetic || '-'}\nLiteral: ${res.literalTranslation || '-'}\nNota Exegética: ${res.exegeticalNote || '-'}`;
          navigator.clipboard?.writeText(txt);
          host.showToast('Tradução exegética copiada!', 'success');
        };
      }
      if (askAiBtn) {
        askAiBtn.onclick = () => {
          host.openTheologianWithPrompt(
            `Aprofunde a exegese linguística desta tradução bíblica:\nTexto: "${res.sourceText}"\nTradução (${langNameFull(res.targetLang)}): "${res.translatedText}" (${res.transliteration}).\nExplore a sintaxe, raízes, paralelos bíblicos e aplicação para o púlpito.`
          );
        };
      }
      if (toSermonBtn) {
        toSermonBtn.onclick = () => {
          host.createSermonFromStudy({
            title: `Estudo Exegético: ${res.sourceText.slice(0, 48)}`,
            biblicalReference: (res.verses || [])[0] || 'Escrituras Sagradas',
            introduction: `Original / Tradução (${langNameFull(res.targetLang)}): ${res.translatedText} (${res.transliteration}).`,
            explanation: `Tradução Literal: ${res.literalTranslation}\n\nNota Exegética: ${res.exegeticalNote}`,
            application: 'Aplique a precisão das línguas originais para edificar a igreja com fidelidade às Escrituras.',
          });
        };
      }
      if (swapResBtn) {
        swapResBtn.onclick = () => {
          studyState.transSourceLang = res.targetLang;
          studyState.transTargetLang = 'pt';
          studyState.transInput = res.translatedText;
          runBiblicalTranslation(container, host);
        };
      }
    }

    const hist = host.getTranslatorHistory ? host.getTranslatorHistory() : [];
    container.querySelectorAll('[data-trans-hist-id]').forEach((b) => {
      b.onclick = () => {
        const found = hist.find((x) => x.id === b.dataset.transHistId);
        if (!found) return;
        studyState.transResult = found;
        studyState.transInput = found.sourceText;
        studyState.transSourceLang = found.sourceLang;
        studyState.transTargetLang = found.targetLang;
        renderLexiconView(container, host);
      };
    });
    const clrHistBtn = container.querySelector('#trans-clear-hist-btn');
    if (clrHistBtn) {
      clrHistBtn.onclick = () => {
        host.clearTranslatorHistory?.();
        renderLexiconView(container, host);
        host.showToast('Histórico de traduções limpo.', 'info');
      };
    }
  }

  async function renderLexiconView(container, host) {
    if (!_lexiconBase) {
      container.innerHTML = `<div class="card" style="text-align:center;padding:28px;"><div class="spinner" style="margin:0 auto 10px;"></div><div style="font-size:13.5px;color:var(--text-muted);">Carregando Léxico Bíblico Trilíngue (Hebraico • Aramaico • Grego)...</div></div>`;
      await ensureLexiconLoaded();
    }

    const esc = host.esc;
    const allEntries = getMergedLexicon(host);
    const q = (studyState.lexQuery || '').trim();
    const normQ = host.normalizeForRag(q);

    const filtered = allEntries.filter((item) => {
      if (studyState.lexLang === 'custom' && item.verified) return false;
      if (studyState.lexLang !== 'all' && studyState.lexLang !== 'custom' && item.language !== studyState.lexLang) return false;
      if (!normQ) return true;
      const hay = host.normalizeForRag(
        `${item.original} ${item.transliteration} ${item.phonetic} ${item.strong} ${item.portuguese} ${item.definition} ${(item.verses || []).join(' ')}`
      );
      return hay.includes(normQ);
    });

    const hebCount = allEntries.filter((x) => x.language === 'hebraico').length;
    const araCount = allEntries.filter((x) => x.language === 'aramaico').length;
    const greCount = allEntries.filter((x) => x.language === 'grego').length;
    const customCount = allEntries.filter((x) => !x.verified).length;
    const isTranslator = studyState.lexMode === 'translator';

    container.innerHTML = `
      <div class="card study-hero-card">
        <div class="study-hero-header">
          <div class="study-hero-text">
            <div class="study-kicker">📜 LINGUÍSTICA BÍBLICA • DICIONÁRIO + TRADUTOR INTERLINEAR + VOZ HUMANA HD</div>
            <h2 style="margin:4px 0 4px;font-size:19px;font-weight:900;">${isTranslator ? 'Tradutor Bíblico Trilíngue & Interlinear' : 'Dicionário Bíblico Trilíngue Autodidata'}</h2>
            <p style="margin:0;font-size:13px;color:var(--text-muted);line-height:1.45;">
              ${isTranslator
                ? 'Traduza palavras, frases ou versículos entre <strong>Português, Hebraico Bíblico, Aramaico Bíblico e Grego Koiné</strong> com análise interlinear e pronúncia HD.'
                : 'Pesquise por <strong>Português, Strong (H/G), Transliteração ou Versículo</strong>. Qualquer termo fora da base offline é expandido via IA e salvo permanentemente na sua nuvem.'}
            </p>
          </div>
          <div class="study-stat-pills">
            <span class="tag tag-gold">🇮🇱 ${hebCount} Heb</span>
            <span class="tag tag-blue">🏛️ ${araCount} Ara</span>
            <span class="tag tag-green">🇬🇷 ${greCount} Gre</span>
          </div>
        </div>

        <!-- Seletor de Modo: Dicionário vs Tradutor -->
        <div class="lex-mode-switch" role="tablist">
          <button class="lex-mode-btn ${!isTranslator ? 'active' : ''}" data-lex-mode="dictionary" role="tab">
            📜 Dicionário Exegético (${allEntries.length})
          </button>
          <button class="lex-mode-btn ${isTranslator ? 'active' : ''}" data-lex-mode="translator" role="tab">
            🌐 Tradutor Bíblico (Heb / Ara / Gre)
          </button>
        </div>

        <!-- Barra Integrada de Controle de Voz (Pausar, Parar, Velocidade e Gênero) -->
        ${renderInlineAudioBarHtml(host)}

        ${!isTranslator ? `
          <div class="lex-search-row">
            <input id="lex-search-inp" class="input-field" placeholder="Buscar palavra, Strong (ex: H2617, G4043), chesed, peripateo, abba..." value="${esc(studyState.lexQuery)}">
            <button class="btn btn-sm btn-purple" id="lex-ai-expand-btn" ${studyState.lexExpanding ? 'disabled' : ''}>
              ${studyState.lexExpanding ? '⏳ Pesquisando...' : '✨ Expandir com IA'}
            </button>
          </div>

          <div class="lex-filter-row">
            <button class="chip ${studyState.lexLang === 'all' ? 'active' : ''}" data-lex-lang="all">Todos (${allEntries.length})</button>
            <button class="chip ${studyState.lexLang === 'hebraico' ? 'active' : ''}" data-lex-lang="hebraico">🇮🇱 Hebraico (${hebCount})</button>
            <button class="chip ${studyState.lexLang === 'aramaico' ? 'active' : ''}" data-lex-lang="aramaico">🏛️ Aramaico (${araCount})</button>
            <button class="chip ${studyState.lexLang === 'grego' ? 'active' : ''}" data-lex-lang="grego">🇬🇷 Grego Koiné (${greCount})</button>
            ${customCount > 0 ? `<button class="chip ${studyState.lexLang === 'custom' ? 'active' : ''}" data-lex-lang="custom">✨ Expandidos IA (${customCount})</button>` : ''}
          </div>
        ` : ''}
      </div>

      ${isTranslator ? renderTranslatorPanelHtml(host) : (filtered.length === 0 ? `
        <div class="card" style="text-align:center;padding:26px 16px;">
          <div style="font-size:28px;margin-bottom:8px;">📜</div>
          <strong style="font-size:15px;">"${esc(q)}" ainda não está na sua base offline.</strong>
          <p style="font-size:13.5px;color:var(--text-muted);margin:6px auto 14px;max-width:480px;">
            Clique abaixo para que o Teólogo Linguista IA analise a palavra nos originais (Hebraico, Aramaico ou Grego Koiné), traga código Strong, morfologia, ponte LXX e <strong>salve automaticamente no seu Dicionário Pessoal</strong>!
          </p>
          <button class="btn btn-purple" id="lex-empty-expand-btn" ${studyState.lexExpanding ? 'disabled' : ''}>
            ${studyState.lexExpanding ? '⏳ Elaborando Verbete Acadêmico...' : `✨ Pesquisar & Memorizar "${esc(q || 'Termo Bíblico')}"`}
          </button>
        </div>
      ` : `
        <div class="lex-grid">
          ${filtered.map((item) => {
            const lm = langMeta(item.language);
            const isExpanded = studyState.selectedLexId === item.id;
            return `
              <article class="lex-card ${isExpanded ? 'expanded' : ''}" data-lex-id="${esc(item.id)}">
                <div class="lex-card-top">
                  <div style="min-width:0;flex:1;">
                    <div class="lex-badges-row">
                      <span class="lex-lang-badge ${lm.badgeCls}">${lm.flag} ${lm.short}</span>
                      <span class="tag tag-gold" style="font-size:11px;">${esc(item.strong)}</span>
                      <span class="tag ${item.verified ? 'tag-green' : 'tag-blue'}" style="font-size:10.5px;">
                        ${item.verified ? '✓ Validado Offline' : '✨ Autodidata IA'}
                      </span>
                    </div>
                    <div class="lex-original-line">
                      <span class="lex-original-word" dir="${lm.dir}">${esc(item.original)}</span>
                      <span class="lex-translit">${esc(item.transliteration)}</span>
                    </div>
                    <div class="lex-phonetic">🗣️ Pronúncia: <strong>${esc(item.phonetic || item.transliteration)}</strong></div>
                  </div>
                </div>

                <div class="lex-pt-meaning">${esc(item.portuguese)}</div>
                <p class="lex-def">${esc(item.definition)}</p>

                <!-- Controles de Voz Humana HD + Ação Rápida -->
                <div class="lex-audio-bar">
                  <button class="btn btn-xs btn-gold" data-lex-pronounce="${esc(item.id)}" title="Ouvir pronúncia original em Voz Humana Neural HD">
                    🗣️ Pronúncia
                  </button>
                  <button class="btn btn-xs btn-primary" data-lex-narrate="${esc(item.id)}" title="Ouvir estudo completo do verbete em Voz Humana Neural HD">
                    🔊 Ouvir Exegese
                  </button>
                  <button class="btn btn-xs btn-outline" data-lex-toggle="${esc(item.id)}">
                    ${isExpanded ? '▲ Recolher' : '▼ Exegese Completa'}
                  </button>
                </div>

                ${isExpanded ? `
                  <div class="lex-details">
                    ${item.root ? `<div class="lex-detail-item"><strong>🌱 Raiz / Etimologia:</strong> ${esc(item.root)}</div>` : ''}
                    ${item.morphology ? `<div class="lex-detail-item"><strong>🔬 Morfologia & Força Gramatical:</strong> ${esc(item.morphology)}</div>` : ''}
                    ${item.lxxBridge ? `<div class="lex-detail-item"><strong>🌉 Ponte Septuaginta (LXX) / NT:</strong> ${esc(item.lxxBridge)}</div>` : ''}
                    ${item.synonyms ? `<div class="lex-detail-item"><strong>⚖️ Sinônimos & Contrastes:</strong> ${esc(item.synonyms)}</div>` : ''}
                    ${item.culturalContext ? `<div class="lex-detail-item"><strong>🏛️ Contexto Histórico-Cultural:</strong> ${esc(item.culturalContext)}</div>` : ''}
                    ${item.homileticApplication ? `<div class="lex-detail-item lex-homiletic"><strong>🎯 Aplicação para o Púlpito:</strong> ${esc(item.homileticApplication)}</div>` : ''}
                    ${(item.verses || []).length ? `
                      <div class="tags-row" style="margin-top:8px;">
                        ${item.verses.map((v) => `<span class="tag tag-blue" style="font-size:11px;">📖 ${esc(v)}</span>`).join('')}
                      </div>
                    ` : ''}
                    <div class="lex-footer-actions">
                      <button class="btn btn-xs btn-purple" data-lex-ask-ai="${esc(item.id)}">🧠 Aprofundar no Teólogo IA</button>
                      <button class="btn btn-xs btn-emerald" data-lex-to-sermon="${esc(item.id)}">📝 Criar Sermão</button>
                      <button class="btn btn-xs btn-outline" data-lex-copy="${esc(item.id)}">📋 Copiar</button>
                      ${!item.verified ? `<button class="btn btn-xs btn-outline" data-lex-del="${esc(item.id)}" style="color:var(--danger);">🗑️</button>` : ''}
                    </div>
                  </div>
                ` : ''}
              </article>
            `;
          }).join('')}
        </div>
      `)}
    `;

    // Bind seletor Dicionário vs Tradutor + Barra de Controle de Áudio
    container.querySelectorAll('[data-lex-mode]').forEach((b) => {
      b.onclick = () => {
        studyState.lexMode = b.dataset.lexMode;
        renderLexiconView(container, host);
      };
    });
    bindInlineAudioBar(container, host);

    if (isTranslator) {
      bindTranslatorPanel(container, host);
      return;
    }

    // Bind eventos do Léxico
    const inp = container.querySelector('#lex-search-inp');
    if (inp) {
      inp.oninput = () => {
        studyState.lexQuery = inp.value;
        renderLexiconView(container, host);
        const re = container.querySelector('#lex-search-inp');
        if (re) {
          re.focus();
          re.setSelectionRange(re.value.length, re.value.length);
        }
      };
      inp.onkeydown = (e) => {
        if (e.key === 'Enter' && inp.value.trim()) {
          e.preventDefault();
          expandLexiconTermWithAi(inp.value.trim(), container, host);
        }
      };
    }

    const doExpand = () => {
      const term = (studyState.lexQuery || '').trim();
      if (!term) {
        host.showToast('Digite uma palavra em Português, termo original ou código Strong (ex: H2617, G4043, redenção) para expandir com a IA.', 'info');
        inp?.focus();
        return;
      }
      expandLexiconTermWithAi(term, container, host);
    };

    const expBtn = container.querySelector('#lex-ai-expand-btn');
    if (expBtn) expBtn.onclick = doExpand;
    const emptyExpBtn = container.querySelector('#lex-empty-expand-btn');
    if (emptyExpBtn) emptyExpBtn.onclick = doExpand;

    container.querySelectorAll('[data-lex-lang]').forEach((b) => {
      b.onclick = () => {
        studyState.lexLang = b.dataset.lexLang;
        renderLexiconView(container, host);
      };
    });

    container.querySelectorAll('[data-lex-toggle]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.lexToggle;
        studyState.selectedLexId = studyState.selectedLexId === id ? null : id;
        renderLexiconView(container, host);
      };
    });

    container.querySelectorAll('[data-lex-pronounce]').forEach((b) => {
      b.onclick = () => {
        const item = allEntries.find((x) => x.id === b.dataset.lexPronounce);
        if (!item) return;
        const lm = langMeta(item.language);
        host.speakStudyAudio(
          `${item.original} ... ${item.phonetic || item.transliteration} ... (${item.transliteration}). Significado: ${item.portuguese}.`,
          { mode: 'original', langLabel: lm.label, key: `pron:${item.id}`, title: `Pronúncia • ${item.transliteration}`, btnEl: b }
        );
      };
    });

    container.querySelectorAll('[data-lex-narrate]').forEach((b) => {
      b.onclick = () => {
        const item = allEntries.find((x) => x.id === b.dataset.lexNarrate);
        if (!item) return;
        const lm = langMeta(item.language);
        const script = `${item.transliteration}, no ${lm.label}, código Strong ${item.strong}, significa ${item.portuguese}. ${item.definition} ${item.morphology || ''} ${item.lxxBridge ? 'Ponte com a Septuaginta: ' + item.lxxBridge : ''} ${item.homileticApplication ? 'Aplicação para o púlpito: ' + item.homileticApplication : ''}`;
        host.speakStudyAudio(script, { mode: 'narration', key: `nar:${item.id}`, title: `Exegese • ${item.transliteration}`, btnEl: b });
      };
    });

    container.querySelectorAll('[data-lex-ask-ai]').forEach((b) => {
      b.onclick = () => {
        const item = allEntries.find((x) => x.id === b.dataset.lexAskAi);
        if (!item) return;
        const lm = langMeta(item.language);
        host.openTheologianWithPrompt(
          `Aprofunde a exegese linguística do termo ${item.original} (${item.transliteration}, ${item.strong}) no ${lm.label}, que significa "${item.portuguese}". Explore ocorrências bíblicas comparadas, morfologia (Binyanim ou tempos verbais), ponte na Septuaginta e um esboço breve de aplicação pastoral.`
        );
      };
    });

    container.querySelectorAll('[data-lex-to-sermon]').forEach((b) => {
      b.onclick = () => {
        const item = allEntries.find((x) => x.id === b.dataset.lexToSermon);
        if (!item) return;
        const lm = langMeta(item.language);
        host.createSermonFromStudy({
          title: `Estudo Exegético: ${item.transliteration} (${item.portuguese.split(',')[0]})`,
          biblicalReference: (item.verses || [])[0] || 'Escrituras Sagradas',
          introduction: `No ${lm.label}, o termo original ${item.original} (${item.transliteration} • ${item.strong}) revela: ${item.definition}`,
          explanation: `${item.morphology || ''}\n\nPonte LXX/NT: ${item.lxxBridge || ''}\n\nContexto Cultural: ${item.culturalContext || ''}`.trim(),
          application: item.homileticApplication || '',
        });
      };
    });

    container.querySelectorAll('[data-lex-copy]').forEach((b) => {
      b.onclick = () => {
        const item = allEntries.find((x) => x.id === b.dataset.lexCopy);
        if (!item) return;
        const txt = `${item.original} (${item.transliteration} • ${item.strong}) — ${item.portuguese}\n\nDefinição: ${item.definition}\nMorfologia: ${item.morphology || '-'}\nPonte LXX: ${item.lxxBridge || '-'}\nAplicação: ${item.homileticApplication || '-'}\nReferências: ${(item.verses || []).join(', ')}`;
        navigator.clipboard?.writeText(txt);
        host.showToast('Verbete exegético copiado!', 'success');
      };
    });

    container.querySelectorAll('[data-lex-del]').forEach((b) => {
      b.onclick = () => {
        host.deleteCustomLexiconEntry(b.dataset.lexDel);
        renderLexiconView(container, host);
        host.showToast('Verbete removido do dicionário pessoal.', 'info');
      };
    });
  }

  async function expandLexiconTermWithAi(term, container, host) {
    const apiKey = host.getGeminiKey();
    if (!apiKey || !navigator.onLine) {
      host.showToast('Configure sua chave Gemini Pro online para expandir o léxico com novos verbetes.', 'warning');
      return;
    }
    studyState.lexExpanding = true;
    renderLexiconView(container, host);

    const prompt = `Você é um Doutor em Linguística Bíblica (Hebraico Bíblico, Aramaico Bíblico e Grego Koiné).
Crie um verbete acadêmico completo, preciso e rigoroso para a consulta: "${term}".
Identifique automaticamente qual dos 3 idiomas bíblicos é o mais pertinente ("hebraico", "aramaico" ou "grego").
Retorne ESTRITAMENTE um JSON válido:
{
  "language": "hebraico | aramaico | grego",
  "original": "grafia original exata com niqqud (hebraico/aramaico) ou acentos politônicos (grego)",
  "transliteration": "transliteração acadêmica",
  "phonetic": "guia simples de pronúncia em português (ex: Chê-sed)",
  "strong": "código Strong preciso (ex: H2617 ou G5485)",
  "portuguese": "significados principais em português separados por vírgula",
  "root": "raiz triliteral (shoresh) ou decomposição morfológica grega",
  "morphology": "classe gramatical, Binyan/tempo verbal e força exegética",
  "lxxBridge": "ponte com a Septuaginta (LXX) ou uso paralelo no AT/NT",
  "definition": "definição teológica rica e clara (2 a 3 frases)",
  "synonyms": "contraste com sinônimos próximos no original",
  "culturalContext": "uso real no Antigo Oriente Próximo ou mundo Greco-Romano",
  "verses": ["Ref 1", "Ref 2", "Ref 3", "Ref 4"],
  "homileticApplication": "insight direto e edificante para o púlpito"
}`;

    try {
      const res = await host.callGeminiJson(prompt);
      if (res && res.success && res.data && res.data.original && res.data.definition) {
        const d = res.data;
        const lang = ['hebraico', 'aramaico', 'grego'].includes(String(d.language || '').toLowerCase())
          ? String(d.language).toLowerCase()
          : 'grego';
        const entry = {
          id: `ai-lex-${Date.now()}`,
          language: lang,
          original: String(d.original),
          transliteration: String(d.transliteration || term),
          phonetic: String(d.phonetic || d.transliteration || term),
          strong: String(d.strong || 'Exegese IA'),
          portuguese: String(d.portuguese || term),
          root: String(d.root || ''),
          morphology: String(d.morphology || ''),
          lxxBridge: String(d.lxxBridge || ''),
          definition: String(d.definition || ''),
          synonyms: String(d.synonyms || ''),
          culturalContext: String(d.culturalContext || ''),
          verses: Array.isArray(d.verses) ? d.verses.slice(0, 6) : [],
          homileticApplication: String(d.homileticApplication || ''),
          verified: false,
          createdAt: new Date().toISOString(),
        };
        host.addCustomLexiconEntry(entry);
        studyState.selectedLexId = entry.id;
        studyState.lexLang = 'all';
        studyState.lexQuery = entry.transliteration;
        host.showToast(`📜 Novo verbete "${entry.transliteration}" memorizado no seu Dicionário (+15 XP)!`, 'success');
      } else {
        host.showToast(`Não foi possível gerar o verbete agora: ${res?.error || 'tente novamente'}`, 'warning');
      }
    } catch (e) {
      host.showToast(`Erro ao expandir léxico: ${e.message}`, 'error');
    } finally {
      studyState.lexExpanding = false;
      renderLexiconView(container, host);
    }
  }

  // =========================================================================
  // RENDERIZAÇÃO: 2. ATLAS BÍBLICO HD (GOOGLE TERRAIN + CAMADAS GOOGLE + GAZETEER 0ms)
  // =========================================================================
  const ATLAS_GEO_STOPWORDS = new Set(['de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'monte', 'mt', 'rio', 'mar', 'lago', 'vale', 'ilha', 'cidade', 'terra', 'regiao', 'região', 'santo', 'santa']);

  function getAllAtlasIndex(host) {
    const list = [];
    ATLAS_MAPS.forEach((m) => {
      (m.pins || []).forEach((p) => {
        list.push({ type: 'builtin', mapId: m.id, mapTitle: m.title, pin: p });
      });
    });
    BIBLICAL_GAZETTEER.forEach((gp) => {
      list.push({ type: 'gazetteer', mapId: gp.relatedMapId || 'jesus', mapTitle: 'Gazeteer Bíblico GPS', pin: gp });
    });
    const customPlaces = host.getCustomAtlas ? host.getCustomAtlas() : [];
    customPlaces.forEach((cp) => {
      list.push({ type: 'custom', mapId: cp.relatedMapId || 'jesus', mapTitle: 'Pesquisa IA / GPS', pin: cp });
    });
    return list;
  }

  function scoreAtlasEntryMatch(entry, normQ, host) {
    if (!normQ) return 0;
    const p = entry.pin;
    const normName = host.normalizeForRag(p.name);
    const normFull = host.normalizeForRag(`${p.name} ${p.original} ${p.region} ${p.etymology} ${p.summary} ${(p.verses || []).join(' ')}`);

    if (normName === normQ) return 100;
    if (normName.includes(normQ)) return 85;

    // Matching inteligente por tokens (ex: "monte horebe" -> encontra "Monte Sinai / Horebe" em 0ms!)
    const allTokens = normQ.split(/\s+/).filter((t) => t.length >= 2);
    const sigTokens = allTokens.filter((t) => !ATLAS_GEO_STOPWORDS.has(t));
    const checkTokens = sigTokens.length > 0 ? sigTokens : allTokens;
    if (checkTokens.length === 0) return 0;

    if (checkTokens.every((t) => normName.includes(t))) return 78;
    if (checkTokens.every((t) => normFull.includes(t))) return 55;
    return 0;
  }

  function buildGoogleMapsEmbedUrl(lat, lng, zoom, layer) {
    const z = Math.max(5, Math.min(18, Number(zoom || 12)));
    const q = `${lat.toFixed(5)},${lng.toFixed(5)}`;
    let t = 'p'; // terrain (relevo)
    let extra = '';
    if (layer === 'satellite') t = 'k';
    else if (layer === 'hybrid') t = 'h';
    else if (layer === 'terrain') t = 'p';
    else if (layer === 'roadmap') t = 'm';
    else if (layer === 'traffic') { t = 'm'; extra = '&layer=t'; }
    else if (layer === 'transit') { t = 'm'; extra = '&layer=r'; }
    return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&ll=${encodeURIComponent(q)}&t=${t}${extra}&z=${z}&hl=pt-BR&ie=UTF8&iwloc=&output=embed`;
  }

  async function searchAtlasPlaceWithAi(query, container, host, { forceAi = false } = {}) {
    const q = String(query || '').trim();
    if (!q) {
      host.showToast('Digite um lugar bíblico (ex: Monte Horebe, Damasco, Tarso, Emaús, Laodiceia) para pesquisar.', 'info');
      return;
    }

    // 1. Busca instantânea (0ms) com fuzzy matching nos 6 Mapas HD + Gazeteer 36+ locais + salvos
    if (!forceAi) {
      const allIdx = getAllAtlasIndex(host);
      const normQ = host.normalizeForRag(q);
      const ranked = allIdx
        .map((entry) => ({ entry, score: scoreAtlasEntryMatch(entry, normQ, host) }))
        .filter((x) => x.score >= 55)
        .sort((a, b) => b.score - a.score);

      if (ranked.length > 0) {
        const best = ranked[0].entry;
        if (best.type === 'builtin') {
          studyState.atlasCustomPlaceId = null;
          studyState.atlasMapId = best.mapId;
          studyState.atlasPinId = best.pin.id;
        } else {
          studyState.atlasCustomPlaceId = best.pin.id;
          studyState.atlasViewMode = 'satellite';
          studyState.atlasRealZoom = 12;
        }
        studyState.atlasQuery = '';
        host.showToast(`⚡ Local encontrado instantaneamente: ${best.pin.name}`, 'success');
        renderAtlasView(container, host);
        return;
      }
    }

    // 2. Fast-Path IA + GPS Real (timeout curto 9.5s + maxOutputTokens enxuto) para qualquer lugar fora dos ~70 locais offline
    const apiKey = host.getGeminiKey();
    if (!apiKey || !navigator.onLine) {
      host.showToast(`"${q}" não está na base offline. Conecte sua chave Gemini Pro online para localizar no GPS.`, 'warning');
      return;
    }

    studyState.atlasSearching = true;
    renderAtlasView(container, host);

    const prompt = `Geógrafo bíblico e arqueólogo. Localize "${q}" com coordenadas GPS decimais reais.
Retorne ESTRITAMENTE JSON válido e objetivo:
{
  "name": "Nome bíblico em português",
  "original": "Nome original (Heb/Ara/Gre) com transliteração",
  "etymology": "Significado do nome",
  "lat": 33.5138,
  "lng": 36.2765,
  "altitude": "Altitude e relevo",
  "region": "Região bíblica e país atual",
  "period": "Período bíblico",
  "summary": "Importância bíblica (2 frases)",
  "geography": "Topografia e relevo real (2 frases)",
  "archaeology": "Achados arqueológicos confirmados (1-2 frases)",
  "verses": ["Ref 1", "Ref 2", "Ref 3"],
  "relatedMapId": "jesus | jerusalem | paulo | crescente | exodo | reinos"
}`;

    try {
      const res = await host.callGeminiJson(prompt, { fast: true, timeoutMs: 9500, maxOutputTokens: 900 });
      if (res && res.success && res.data && res.data.name) {
        const d = res.data;
        const latNum = Number(d.lat);
        const lngNum = Number(d.lng);
        const validLat = Number.isFinite(latNum) && Math.abs(latNum) <= 90 ? latNum : 31.7767;
        const validLng = Number.isFinite(lngNum) && Math.abs(lngNum) <= 180 ? lngNum : 35.2345;
        const place = {
          id: `custom-place-${Date.now()}`,
          name: String(d.name),
          original: String(d.original || d.name),
          etymology: String(d.etymology || 'Localidade Bíblica'),
          lat: validLat,
          lng: validLng,
          altitude: String(d.altitude || 'Região Bíblica'),
          region: String(d.region || 'Terras Bíblicas'),
          period: String(d.period || 'Período Bíblico'),
          summary: String(d.summary || ''),
          geography: String(d.geography || ''),
          archaeology: String(d.archaeology || ''),
          verses: Array.isArray(d.verses) ? d.verses.slice(0, 6) : [],
          relatedMapId: ['jesus', 'jerusalem', 'paulo', 'crescente', 'exodo', 'reinos'].includes(d.relatedMapId) ? d.relatedMapId : 'jesus',
          isCustom: true,
          createdAt: new Date().toISOString(),
        };
        host.addCustomAtlasPlace?.(place);
        studyState.atlasCustomPlaceId = place.id;
        studyState.atlasViewMode = 'satellite';
        studyState.atlasRealZoom = 12;
        studyState.atlasQuery = '';
        host.showToast(`🗺️ "${place.name}" localizado no GPS real e salvo no seu Atlas (+10 XP)!`, 'success');
      } else {
        host.showToast(`Não foi possível localizar "${q}": ${res?.error || 'tente outro termo bíblico'}`, 'warning');
      }
    } catch (e) {
      host.showToast(`Erro ao pesquisar no Atlas: ${e.message}`, 'error');
    } finally {
      studyState.atlasSearching = false;
      renderAtlasView(container, host);
    }
  }

  function renderAtlasView(container, host) {
    const esc = host.esc;
    const customPlaces = host.getCustomAtlas ? host.getCustomAtlas() : [];
    const customPlace = studyState.atlasCustomPlaceId
      ? (customPlaces.find((p) => p.id === studyState.atlasCustomPlaceId) || BIBLICAL_GAZETTEER.find((p) => p.id === studyState.atlasCustomPlaceId))
      : null;

    const map = ATLAS_MAPS.find((m) => m.id === (customPlace?.relatedMapId || studyState.atlasMapId)) || ATLAS_MAPS[0];
    let pin = customPlace || map.pins.find((p) => p.id === studyState.atlasPinId) || map.pins.find((p) => p.id === map.defaultPin) || map.pins[0];
    if (!customPlace) studyState.atlasPinId = pin.id;

    // Resultados instantâneos com busca fuzzy por tokens (0ms)
    const q = (studyState.atlasQuery || '').trim();
    const normQ = host.normalizeForRag(q);
    const searchMatches = normQ
      ? getAllAtlasIndex(host)
          .map((entry) => ({ entry, score: scoreAtlasEntryMatch(entry, normQ, host) }))
          .filter((x) => x.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 8)
          .map((x) => x.entry)
      : [];

    const zoomPct = Math.round(studyState.atlasZoom * 100);
    const satLat = Number(pin.lat) || map.centerLat;
    const satLng = Number(pin.lng) || map.centerLng;
    const defaultRealZoom = studyState.atlasMapId === 'jerusalem' && !customPlace ? 15 : studyState.atlasMapId === 'paulo' && !customPlace ? 10 : 12;
    const activeRealZoom = studyState.atlasRealZoom || defaultRealZoom;
    const activeLayer = studyState.atlasMapLayer || 'terrain';
    const googleEmbedUrl = buildGoogleMapsEmbedUrl(satLat, satLng, activeRealZoom, activeLayer);
    const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${satLat.toFixed(5)},${satLng.toFixed(5)}`;

    const MAP_LAYERS = [
      { id: 'satellite', icon: '🛰️', label: 'Satélite' },
      { id: 'hybrid', icon: '🗺️', label: 'Híbrido' },
      { id: 'terrain', icon: '⛰️', label: 'Relevo' },
      { id: 'roadmap', icon: '🧭', label: 'Padrão' },
      { id: 'traffic', icon: '🚦', label: 'Trânsito' },
      { id: 'transit', icon: '🚌', label: 'Transporte' },
    ];

    container.innerHTML = `
      <div class="card study-hero-card">
        <div class="study-hero-header">
          <div class="study-hero-text">
            <div class="study-kicker">🗺️ GEOGRAFIA BÍBLICA & ARQUEOLOGIA • ALTA RESOLUÇÃO VETORIAL + GOOGLE MAPS REAL</div>
            <h2 style="margin:4px 0 4px;font-size:19px;font-weight:900;">${customPlace ? `📍 ${esc(customPlace.name)} (GPS Real)` : esc(map.title)}</h2>
            <p style="margin:0;font-size:13px;color:var(--text-muted);line-height:1.45;">
              ${customPlace ? `${esc(customPlace.region)} • <strong>${esc(customPlace.period || 'Período Bíblico')}</strong>` : `${esc(map.subtitle)} • <strong>${esc(map.period)}</strong>`}
            </p>
          </div>
          <div class="study-hero-actions">
            <button class="btn btn-xs ${studyState.atlasViewMode === 'vector' ? 'btn-gold' : 'btn-outline'}" id="atlas-mode-vec">🗺️ Mapa Bíblico HD</button>
            <button class="btn btn-xs ${studyState.atlasViewMode === 'satellite' ? 'btn-primary' : 'btn-outline'}" id="atlas-mode-sat">🛰️ Mapa Real / Camadas</button>
          </div>
        </div>

        <!-- Barra de Pesquisa Geográfica Livre no Atlas HD -->
        <div class="lex-search-row" style="margin-top:12px;">
          <input id="atlas-search-inp" class="input-field" placeholder="Pesquisar cidade, monte, rio ou local bíblico (ex: Monte Horebe, Damasco, Tarso, Emaús, Laodiceia)..." value="${esc(studyState.atlasQuery)}">
          <button class="btn btn-sm btn-purple" id="atlas-search-go-btn" ${studyState.atlasSearching ? 'disabled' : ''}>
            ${studyState.atlasSearching ? '⏳ Localizando no GPS...' : '🔍 Pesquisar Local'}
          </button>
        </div>

        ${q ? `
          <div class="atlas-search-results">
            ${searchMatches.length > 0 ? `
              <div style="font-size:11.5px;font-weight:800;color:var(--text-muted);margin-bottom:6px;">
                ⚡ Encontrados instantaneamente (${searchMatches.length}):
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
                ${searchMatches.map((m) => `
                  <button class="chip active" data-atlas-pick-match="${esc(m.type)}|${esc(m.mapId)}|${esc(m.pin.id)}">
                    📍 ${esc(m.pin.name)} <span style="opacity:0.75;font-weight:500;">(${esc(m.mapTitle.split(' ')[0])})</span>
                  </button>
                `).join('')}
              </div>
            ` : ''}
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <span style="font-size:12px;color:var(--text-muted);">
                ${searchMatches.length === 0 ? `"${esc(q)}" não está na base offline de 70+ locais.` : `Quer pesquisar via IA um dossiê personalizado para "${esc(q)}"?`}
              </span>
              <button class="btn btn-xs btn-gold" id="atlas-search-ai-force" ${studyState.atlasSearching ? 'disabled' : ''}>
                ✨ Localizar "${esc(q)}" no GPS + Dossiê IA
              </button>
            </div>
          </div>
        ` : ''}

        <div class="atlas-map-tabs">
          ${ATLAS_MAPS.map((m) => `
            <button class="chip ${(!customPlace && m.id === map.id) ? 'active' : ''}" data-atlas-map="${esc(m.id)}">${esc(m.title)}</button>
          `).join('')}
        </div>

        ${customPlaces.length > 0 ? `
          <div class="atlas-pin-chips" style="margin-top:8px;">
            <span style="font-size:11.5px;font-weight:800;color:var(--gold);align-self:center;white-space:nowrap;">✨ Pesquisados (${customPlaces.length}):</span>
            ${customPlaces.slice(0, 12).map((cp) => `
              <button class="chip ${customPlace && customPlace.id === cp.id ? 'active' : ''}" data-atlas-custom-id="${esc(cp.id)}">
                🛰️ ${esc(cp.name)}
              </button>
            `).join('')}
          </div>
        ` : ''}
      </div>

      <div class="atlas-split">
        <!-- Painel Visual do Mapa HD -->
        <div class="card atlas-stage-card">
          <div class="atlas-toolbar">
            <span style="font-size:12px;font-weight:700;color:var(--text-muted);">
              ${studyState.atlasViewMode === 'vector' ? 'Toque nos pinos no mapa para abrir o dossiê geográfico' : `GPS de ${esc(pin.name)}: ${satLat.toFixed(4)}°N, ${satLng.toFixed(4)}°E`}
            </span>
            ${studyState.atlasViewMode === 'vector' ? `
              <div style="display:flex;align-items:center;gap:5px;">
                <button class="btn btn-xs btn-outline" id="atlas-zoom-out" title="Reduzir zoom">−</button>
                <span style="font-size:12px;font-weight:800;min-width:42px;text-align:center;">${zoomPct}%</span>
                <button class="btn btn-xs btn-outline" id="atlas-zoom-in" title="Ampliar mapa sem perda de nitidez">＋</button>
                <button class="btn btn-xs btn-outline" id="atlas-zoom-reset" title="Resetar zoom">↺</button>
              </div>
            ` : `
              <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                <button class="btn btn-xs btn-outline" id="atlas-real-zout" title="Afastar mapa">−</button>
                <span style="font-size:11.5px;font-weight:800;">Z${activeRealZoom}</span>
                <button class="btn btn-xs btn-outline" id="atlas-real-zin" title="Aproximar mapa">＋</button>
                <a class="btn btn-xs btn-outline" href="${streetViewUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;" title="Abrir Street View 360° real no Google">
                  🚶 Street View
                </a>
                <a class="btn btn-xs btn-outline" href="https://www.google.com/maps/@${satLat},${satLng},${activeRealZoom}z/data=!3m1!1e3" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
                  🌍 Abrir Satélite Google
                </a>
              </div>
            `}
          </div>

          ${map.hasRoutes && studyState.atlasViewMode === 'vector' ? `
            <div class="atlas-route-toggles">
              <button class="chip ${studyState.pauloRoutes.r1 ? 'active' : ''}" data-paulo-toggle="r1" style="border-color:#059669;">🟢 1ª Viagem (At 13–14)</button>
              <button class="chip ${studyState.pauloRoutes.r2 ? 'active' : ''}" data-paulo-toggle="r2" style="border-color:#2563eb;">🔵 2ª Viagem (At 15–18)</button>
              <button class="chip ${studyState.pauloRoutes.r3 ? 'active' : ''}" data-paulo-toggle="r3" style="border-color:#d97706;">🟡 3ª Viagem (At 18–21)</button>
              <button class="chip ${studyState.pauloRoutes.r4 ? 'active' : ''}" data-paulo-toggle="r4" style="border-color:#dc2626;">🔴 Viagem a Roma (At 27–28)</button>
            </div>
          ` : ''}

          ${studyState.atlasViewMode === 'vector' ? `
            <div class="atlas-svg-viewport" id="atlas-svg-viewport">
              <div class="atlas-svg-inner" style="transform:scale(${studyState.atlasZoom});transform-origin:center center;">
                <svg class="atlas-svg" viewBox="${map.viewBox}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(map.title)}">
                  <defs>
                    <filter id="pinShadow" x="-30%" y="-30%" width="160%" height="160%">
                      <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#0f172a" flood-opacity="0.35"/>
                    </filter>
                  </defs>
                  ${map.svgBg}
                  <!-- Rosa dos Ventos Cartográfica -->
                  <g transform="translate(748, 48)">
                    <circle cx="0" cy="0" r="20" fill="rgba(255,255,255,0.9)" stroke="#94a3b8" stroke-width="1.2"/>
                    <polygon points="0,-14 4,-2 0,-5 -4,-2" fill="#dc2626"/>
                    <polygon points="0,14 4,2 0,5 -4,2" fill="#64748b"/>
                    <text x="0" y="-23" fill="#1e293b" font-size="10" font-weight="900" text-anchor="middle">N</text>
                  </g>
                  <!-- Pinos Estilo Google Maps com Rótulo Dinâmico (zero cortes!) -->
                  ${map.pins.map((p) => {
                    const active = !customPlace && p.id === pin.id;
                    const shortLabel = p.name.split(' (')[0];
                    const lblW = Math.max(76, Math.min(156, shortLabel.length * 6.4 + 18));
                    const lblX = Math.max(8, Math.min(800 - lblW - 8, p.x - lblW / 2));
                    const lblY = p.y - 42;
                    return `
                      <g class="atlas-pin ${active ? 'active' : ''}" data-atlas-pin="${esc(p.id)}" style="cursor:pointer;">
                        ${active ? `<circle cx="${p.x}" cy="${p.y}" r="16" fill="rgba(220,38,38,0.22)" stroke="#dc2626" stroke-width="1.4"/>` : ''}
                        <!-- Pino Gota estilo Google Maps -->
                        <g transform="translate(${p.x}, ${p.y})" filter="url(#pinShadow)">
                          <path d="M0,0 C-5,-8 -10,-13 -10,-19 A10,10 0 1,1 10,-19 C10,-13 5,-8 0,0 Z" fill="${active ? '#ea4335' : '#2563eb'}" stroke="#ffffff" stroke-width="1.8"/>
                          <circle cx="0" cy="-19" r="3.6" fill="#ffffff"/>
                        </g>
                        <!-- Rótulo de Alto Contraste -->
                        <rect x="${lblX}" y="${lblY}" width="${lblW}" height="18" rx="6" fill="${active ? '#0f172a' : 'rgba(255,255,255,0.94)'}" stroke="${active ? '#f59e0b' : '#94a3b8'}" stroke-width="1.2"/>
                        <text x="${lblX + lblW / 2}" y="${lblY + 12.5}" fill="${active ? '#fef3c7' : '#0f172a'}" font-size="10" font-weight="800" text-anchor="middle">${esc(shortLabel)}</text>
                      </g>
                    `;
                  }).join('')}
                </svg>
              </div>
            </div>
          ` : `
            <!-- Seletor de Camadas Estilo Google Maps (Satélite, Híbrido, Relevo, Padrão, Trânsito, Transporte) -->
            <div class="atlas-layers-bar" role="tablist" aria-label="Camadas do Mapa Real">
              ${MAP_LAYERS.map((ly) => `
                <button class="atlas-layer-pill ${activeLayer === ly.id ? 'active' : ''}" data-atlas-layer="${ly.id}" role="tab">
                  <span class="atlas-layer-ico">${ly.icon}</span>
                  <span>${ly.label}</span>
                </button>
              `).join('')}
            </div>

            <div class="atlas-sat-wrap">
              ${navigator.onLine ? `
                <iframe class="atlas-sat-iframe" src="${googleEmbedUrl}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen title="Mapa Google (${activeLayer}) de ${esc(pin.name)}"></iframe>
              ` : `
                <div style="padding:40px 16px;text-align:center;color:var(--text-muted);">
                  📡 Sem internet no momento. Alterne para <strong>🗺️ Mapa Bíblico HD</strong> acima para visualização 100% offline.
                </div>
              `}
            </div>
          `}

          <!-- Chips rápidos de localidades do mapa -->
          <div class="atlas-pin-chips">
            ${map.pins.map((p) => `
              <button class="chip ${(!customPlace && p.id === pin.id) ? 'active' : ''}" data-atlas-pin="${esc(p.id)}">📍 ${esc(p.name)}</button>
            `).join('')}
          </div>
        </div>

        <!-- Dossiê Geográfico-Arqueológico do Local Selecionado -->
        <aside class="card atlas-dossier-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <div class="study-kicker">📍 DOSSIÊ GEOGRÁFICO & ARQUEOLÓGICO</div>
            ${customPlace && customPlace.isCustom ? `<button class="btn btn-xs btn-outline" id="atlas-del-custom-btn" style="color:var(--danger);" title="Remover local salvo">🗑️</button>` : ''}
          </div>
          <h3 style="margin:4px 0 4px;font-size:20px;font-weight:900;color:var(--gold);">${esc(pin.name)}</h3>
          <div style="font-size:13px;font-weight:700;color:var(--text);margin-bottom:4px;">${esc(pin.original)}</div>
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:12px;">
            <em>Etimologia:</em> ${esc(pin.etymology)}
          </div>

          <div class="atlas-meta-grid">
            <div class="atlas-meta-box">
              <div class="atlas-meta-lbl">⛰️ Altitude & Relevo</div>
              <div class="atlas-meta-val">${esc(pin.altitude)}</div>
            </div>
            <div class="atlas-meta-box">
              <div class="atlas-meta-lbl">🧭 Região Bíblica</div>
              <div class="atlas-meta-val">${esc(pin.region)}</div>
            </div>
          </div>

          <div class="atlas-audio-row">
            <button class="btn btn-sm btn-gold" id="atlas-audioguide-btn" style="flex:1;">
              🎧 Ouvir Audioguia (Voz Humana HD)
            </button>
          </div>

          <div class="lex-detail-item" style="margin-top:10px;">
            <strong>📖 Importância Bíblica:</strong> ${esc(pin.summary)}
          </div>
          <div class="lex-detail-item">
            <strong>🗺️ Geografia & Topografia Real:</strong> ${esc(pin.geography)}
          </div>
          <div class="lex-detail-item">
            <strong>🏺 Evidências Arqueológicas:</strong> ${esc(pin.archaeology)}
          </div>

          <div class="tags-row" style="margin:10px 0 12px;">
            ${(pin.verses || []).map((v) => `<span class="tag tag-blue" style="font-size:11px;">📖 ${esc(v)}</span>`).join('')}
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-xs btn-purple" id="atlas-ask-ai-btn" style="flex:1;">🧠 Estudar Local no Teólogo IA</button>
            <button class="btn btn-xs btn-emerald" id="atlas-to-sermon-btn">📝 Inserir no Sermão</button>
          </div>
        </aside>
      </div>
    `;

    // Aplica visibilidade das rotas de Paulo
    if (map.hasRoutes && studyState.atlasViewMode === 'vector') {
      ['r1', 'r2', 'r3', 'r4'].forEach((rk) => {
        const el = container.querySelector(`[data-paulo-route="${rk}"]`);
        if (el) el.style.display = studyState.pauloRoutes[rk] ? '' : 'none';
      });
    }

    // Bind barra de pesquisa do Atlas HD
    const atlasInp = container.querySelector('#atlas-search-inp');
    if (atlasInp) {
      atlasInp.oninput = () => {
        studyState.atlasQuery = atlasInp.value;
        renderAtlasView(container, host);
        const re = container.querySelector('#atlas-search-inp');
        if (re) {
          re.focus();
          re.setSelectionRange(re.value.length, re.value.length);
        }
      };
      atlasInp.onkeydown = (e) => {
        if (e.key === 'Enter' && atlasInp.value.trim()) {
          e.preventDefault();
          searchAtlasPlaceWithAi(atlasInp.value.trim(), container, host);
        }
      };
    }

    const atlasGoBtn = container.querySelector('#atlas-search-go-btn');
    if (atlasGoBtn) atlasGoBtn.onclick = () => searchAtlasPlaceWithAi(studyState.atlasQuery, container, host);

    const atlasForceAiBtn = container.querySelector('#atlas-search-ai-force');
    if (atlasForceAiBtn) {
      atlasForceAiBtn.onclick = () => searchAtlasPlaceWithAi(studyState.atlasQuery, container, host, { forceAi: true });
    }

    container.querySelectorAll('[data-atlas-pick-match]').forEach((b) => {
      b.onclick = () => {
        const [type, mId, pId] = b.dataset.atlasPickMatch.split('|');
        if (type === 'builtin') {
          studyState.atlasCustomPlaceId = null;
          studyState.atlasMapId = mId;
          studyState.atlasPinId = pId;
        } else {
          studyState.atlasCustomPlaceId = pId;
          studyState.atlasViewMode = 'satellite';
          studyState.atlasRealZoom = 12;
        }
        studyState.atlasQuery = '';
        renderAtlasView(container, host);
      };
    });

    container.querySelectorAll('[data-atlas-layer]').forEach((b) => {
      b.onclick = () => {
        studyState.atlasMapLayer = b.dataset.atlasLayer;
        renderAtlasView(container, host);
      };
    });

    const rzIn = container.querySelector('#atlas-real-zin');
    const rzOut = container.querySelector('#atlas-real-zout');
    if (rzIn) rzIn.onclick = () => { studyState.atlasRealZoom = Math.min(18, activeRealZoom + 1); renderAtlasView(container, host); };
    if (rzOut) rzOut.onclick = () => { studyState.atlasRealZoom = Math.max(5, activeRealZoom - 1); renderAtlasView(container, host); };

    container.querySelectorAll('[data-atlas-custom-id]').forEach((b) => {
      b.onclick = () => {
        studyState.atlasCustomPlaceId = b.dataset.atlasCustomId;
        studyState.atlasViewMode = 'satellite';
        renderAtlasView(container, host);
      };
    });

    const delCustomBtn = container.querySelector('#atlas-del-custom-btn');
    if (delCustomBtn && customPlace) {
      delCustomBtn.onclick = () => {
        host.deleteCustomAtlasPlace?.(customPlace.id);
        studyState.atlasCustomPlaceId = null;
        renderAtlasView(container, host);
        host.showToast('Local removido do seu Atlas pessoal.', 'info');
      };
    }

    // Bind eventos do Atlas
    container.querySelectorAll('[data-atlas-map]').forEach((b) => {
      b.onclick = () => {
        studyState.atlasCustomPlaceId = null;
        studyState.atlasMapId = b.dataset.atlasMap;
        studyState.atlasZoom = 1;
        const nextMap = ATLAS_MAPS.find((x) => x.id === studyState.atlasMapId);
        studyState.atlasPinId = nextMap?.defaultPin || nextMap?.pins?.[0]?.id || null;
        renderAtlasView(container, host);
      };
    });

    container.querySelectorAll('[data-atlas-pin]').forEach((el) => {
      el.onclick = () => {
        studyState.atlasCustomPlaceId = null;
        studyState.atlasPinId = el.dataset.atlasPin;
        renderAtlasView(container, host);
      };
    });

    container.querySelectorAll('[data-paulo-toggle]').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.pauloToggle;
        studyState.pauloRoutes[k] = !studyState.pauloRoutes[k];
        renderAtlasView(container, host);
      };
    });

    const vecBtn = container.querySelector('#atlas-mode-vec');
    const satBtn = container.querySelector('#atlas-mode-sat');
    if (vecBtn) vecBtn.onclick = () => { studyState.atlasViewMode = 'vector'; renderAtlasView(container, host); };
    if (satBtn) satBtn.onclick = () => { studyState.atlasViewMode = 'satellite'; renderAtlasView(container, host); };

    const zIn = container.querySelector('#atlas-zoom-in');
    const zOut = container.querySelector('#atlas-zoom-out');
    const zRes = container.querySelector('#atlas-zoom-reset');
    if (zIn) zIn.onclick = () => { studyState.atlasZoom = Math.min(2.6, Math.round((studyState.atlasZoom + 0.3) * 10) / 10); renderAtlasView(container, host); };
    if (zOut) zOut.onclick = () => { studyState.atlasZoom = Math.max(1, Math.round((studyState.atlasZoom - 0.3) * 10) / 10); renderAtlasView(container, host); };
    if (zRes) zRes.onclick = () => { studyState.atlasZoom = 1; renderAtlasView(container, host); };

    const audioBtn = container.querySelector('#atlas-audioguide-btn');
    if (audioBtn) {
      audioBtn.onclick = () => {
        const script = `Audioguia bíblico de ${pin.name}, ${pin.etymology}. Localizada em ${pin.region}, com altitude de ${pin.altitude}. ${pin.summary} Geografia: ${pin.geography} Arqueologia confirmada: ${pin.archaeology}`;
        host.speakStudyAudio(script, { mode: 'narration', key: `atlas:${pin.id}`, title: `Audioguia • ${pin.name}`, btnEl: audioBtn });
      };
    }

    const askAiBtn = container.querySelector('#atlas-ask-ai-btn');
    if (askAiBtn) {
      askAiBtn.onclick = () => {
        host.openTheologianWithPrompt(
          `Aja como um especialista em geografia bíblica, arqueologia e teologia histórica: aprofunde o estudo sobre ${pin.name} (${pin.original}, região: ${pin.region}). Explique como o relevo, o clima, as rotas antigas e os achados arqueológicos iluminam os textos bíblicos (${(pin.verses || []).join(', ')}) e traga ilustrações ricas para pregação.`
        );
      };
    }

    const toSermonBtn = container.querySelector('#atlas-to-sermon-btn');
    if (toSermonBtn) {
      toSermonBtn.onclick = () => {
        host.createSermonFromStudy({
          title: `Cenário Bíblico: ${pin.name}`,
          biblicalReference: (pin.verses || [])[0] || pin.name,
          introduction: `${pin.name} (${pin.original} — ${pin.etymology}), situada em ${pin.region} (${pin.altitude}): ${pin.summary}`,
          explanation: `Geografia & Topografia: ${pin.geography}\n\nArqueologia: ${pin.archaeology}`,
          application: `Compreender a geografia real de ${pin.name} ilumina a fidelidade histórica das Escrituras e aprofunda nossa confiança na Palavra de Deus.`,
        });
      };
    }
  }

  // =========================================================================
  // RENDERIZAÇÃO: 3. CONTEXTO BÍBLICO (MEDIDAS/MOEDAS, FESTAS & ARQUEOLOGIA + PESQUISA UNIFICADA)
  // =========================================================================
  function matchesContextTokens(haystack, normQ, host) {
    if (!normQ) return true;
    const normHay = host.normalizeForRag(haystack);
    if (normHay.includes(normQ)) return true;
    const tokens = normQ.split(/\s+/).filter((t) => t.length >= 2);
    if (tokens.length === 0) return true;
    return tokens.every((t) => normHay.includes(t));
  }

  async function expandContextItemWithAi(rawQuery, container, host) {
    const q = String(rawQuery || '').trim();
    if (!q) {
      host.showToast('Digite uma medida, moeda, festa bíblica ou achado arqueológico para pesquisar (ex: Purim, Dracma, Pedra Moabita).', 'info');
      return;
    }
    const apiKey = host.getGeminiKey();
    if (!apiKey || !navigator.onLine) {
      host.showToast('Configure sua chave Gemini Pro online para pesquisar e salvar novos itens contextuais.', 'warning');
      return;
    }

    studyState.contextExpanding = true;
    renderContextView(container, host);

    const prompt = `Você é um Doutor em Arqueologia Bíblica, História do Antigo Oriente Próximo e Costumes Bíblicos.
O usuário pesquisou na Enciclopédia Contextual Bíblica o termo: "${q}".
Classifique automaticamente na categoria mais adequada:
- "measures" (pesos, medidas de distância/volume/peso, moedas bíblicas como dracma, mina, estádio, ômer, efa, hin, etc.)
- "feasts" (festas, calendários e solenidades bíblicas/judaicas como Purim, Hanukkah, Ano Sabático, Jubileu, Lua Nova, etc.)
- "archaeology" (achados, inscrições, manuscritos e sítios arqueológicos como Pedra Moabita/Estela de Mesha, Prisma de Senaqueribe, Papiro P52, Ossuário de Caifás, Estela de Merneptah, etc.)

Retorne ESTRITAMENTE um JSON válido:
{
  "kind": "measures | feasts | archaeology",
  "name": "Nome oficial em português",
  "category": "Categoria curta (para measures: ex. Moedas & Pesos / Distância / Volume)",
  "original": "Termo original em Hebraico/Aramaico/Grego com transliteração",
  "valueMetric": 1,
  "unit": "unidade métrica equivalente com explicação breve (apenas se measures, ex: 'g de prata (~1 dia de trabalho)')",
  "context": "Explicação histórica e bíblica clara (para measures)",
  "season": "Estação ou ciclo (apenas se feasts, ex: 'Inverno • Pós-Exílio')",
  "month": "Mês bíblico / calendário aproximado (apenas se feasts, ex: 'Adar (Fev/Mar)')",
  "hebrew": "Nome em hebraico/aramaico com niqqud (para feasts)",
  "historicalMeaning": "Significado histórico no AT/período bíblico (para feasts)",
  "messianicFulfillment": "Aplicação cristocêntrica / teológica no NT (para feasts)",
  "date": "Datação arqueológica (para archaeology, ex: 'c. 840 a.C.')",
  "language": "Idioma/escrita do achado (para archaeology)",
  "location": "Local da descoberta e museu atual (para archaeology)",
  "significance": "Importância histórica e apologética confirmando o texto bíblico (para archaeology)",
  "reference": "Referências bíblicas principais separadas por ponto e vírgula",
  "verses": ["Ref 1", "Ref 2", "Ref 3"]
}`;

    try {
      const res = await host.callGeminiJson(prompt, { fast: true, timeoutMs: 10500, maxOutputTokens: 1000 });
      if (res && res.success && res.data && res.data.name) {
        const d = res.data;
        const kind = ['measures', 'feasts', 'archaeology'].includes(String(d.kind || '').toLowerCase())
          ? String(d.kind).toLowerCase()
          : 'archaeology';
        const id = `custom-ctx-${Date.now()}`;
        const versesArr = Array.isArray(d.verses) ? d.verses.slice(0, 5) : (d.reference ? [String(d.reference)] : []);

        let entry;
        if (kind === 'measures') {
          const valNum = Number(d.valueMetric);
          entry = {
            id,
            name: String(d.name),
            category: String(d.category || 'Medidas & Moedas'),
            original: String(d.original || d.hebrew || ''),
            valueMetric: Number.isFinite(valNum) && valNum > 0 ? valNum : 1,
            unit: String(d.unit || 'unidade equivalente'),
            context: String(d.context || d.significance || ''),
            verses: versesArr,
            isCustom: true,
          };
        } else if (kind === 'feasts') {
          entry = {
            id,
            name: String(d.name),
            season: String(d.season || 'Calendário Bíblico'),
            month: String(d.month || 'Ciclo Anual'),
            hebrew: String(d.hebrew || d.original || ''),
            reference: String(d.reference || versesArr.join('; ') || 'Escrituras Sagradas'),
            historicalMeaning: String(d.historicalMeaning || d.context || ''),
            messianicFulfillment: String(d.messianicFulfillment || d.significance || ''),
            isCustom: true,
          };
        } else {
          entry = {
            id,
            name: String(d.name),
            date: String(d.date || 'Período Bíblico'),
            language: String(d.language || d.original || 'Inscrição Antiga'),
            location: String(d.location || 'Terras Bíblicas'),
            reference: String(d.reference || versesArr.join('; ') || 'Escrituras Sagradas'),
            significance: String(d.significance || d.context || ''),
            isCustom: true,
          };
        }

        host.addCustomContextEntry?.(kind, entry);
        studyState.contextTab = kind;
        studyState.contextQuery = entry.name;
        host.showToast(`🏺 "${entry.name}" adicionado à sua Enciclopédia Contextual (+10 XP)!`, 'success');
      } else {
        host.showToast(`Não foi possível pesquisar "${q}": ${res?.error || 'tente novamente'}`, 'warning');
      }
    } catch (e) {
      host.showToast(`Erro na pesquisa contextual: ${e.message}`, 'error');
    } finally {
      studyState.contextExpanding = false;
      renderContextView(container, host);
    }
  }

  async function renderContextView(container, host) {
    if (!_contextData) {
      container.innerHTML = `<div class="card" style="text-align:center;padding:28px;"><div class="spinner" style="margin:0 auto 10px;"></div><div style="font-size:13.5px;color:var(--text-muted);">Carregando Enciclopédia Contextual Bíblica...</div></div>`;
      await ensureContextLoaded();
    }

    const esc = host.esc;
    const customCtx = host.getCustomContext ? host.getCustomContext() : { measures: [], feasts: [], archaeology: [] };
    const allMeasures = [...(customCtx.measures || []), ...(_contextData.measures || [])];
    const allFeasts = [...(customCtx.feasts || []), ...(_contextData.feasts || [])];
    const allArch = [...(customCtx.archaeology || []), ...(_contextData.archaeology || [])];

    const q = (studyState.contextQuery || '').trim();
    const normQ = host.normalizeForRag(q);

    const measures = allMeasures.filter((m) =>
      matchesContextTokens(`${m.name} ${m.category} ${m.original} ${m.unit} ${m.context} ${(m.verses || []).join(' ')}`, normQ, host)
    );
    const feasts = allFeasts.filter((f) =>
      matchesContextTokens(`${f.name} ${f.season} ${f.month} ${f.hebrew} ${f.reference} ${f.historicalMeaning} ${f.messianicFulfillment}`, normQ, host)
    );
    const archaeology = allArch.filter((a) =>
      matchesContextTokens(`${a.name} ${a.date} ${a.language} ${a.location} ${a.reference} ${a.significance}`, normQ, host)
    );

    const totalFound = measures.length + feasts.length + archaeology.length;
    const totalAll = allMeasures.length + allFeasts.length + allArch.length;

    // Quando o usuário digita uma busca, se a aba atual não tem resultados mas outra tem, mostra visão unificada 'all'
    const effectiveTab = q && studyState.contextTab !== 'all'
      ? ((studyState.contextTab === 'measures' && measures.length === 0) ||
         (studyState.contextTab === 'feasts' && feasts.length === 0) ||
         (studyState.contextTab === 'archaeology' && archaeology.length === 0)) && totalFound > 0
        ? 'all'
        : studyState.contextTab
      : studyState.contextTab;

    const activeMeasure = allMeasures.find((m) => m.id === studyState.convUnitId) || allMeasures[0];
    const qty = Math.max(0.1, Number(studyState.convQty || 1));
    const totalVal = activeMeasure ? Math.round(activeMeasure.valueMetric * qty * 100) / 100 : 0;

    const renderMeasureCard = (m) => `
      <article class="lex-card">
        <div class="lex-badges-row">
          <span class="tag tag-gold" style="font-size:11px;">⚖️ ${esc(m.category)}</span>
          ${m.original ? `<span class="tag tag-blue" style="font-size:11px;">${esc(m.original)}</span>` : ''}
          ${m.isCustom ? `<span class="tag tag-green" style="font-size:10.5px;">✨ Salvo IA</span>` : ''}
        </div>
        <div style="font-size:15.5px;font-weight:800;margin:6px 0 4px;">${esc(m.name)}</div>
        <div style="font-size:13px;font-weight:700;color:var(--green);margin-bottom:6px;">1 unidade ≈ ${m.valueMetric} ${esc(m.unit)}</div>
        <p class="lex-def">${esc(m.context)}</p>
        <div class="tags-row" style="margin-bottom:10px;">
          ${(m.verses || []).map((v) => `<span class="tag tag-blue" style="font-size:11px;">📖 ${esc(v)}</span>`).join('')}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;">
          <button class="btn btn-xs btn-gold" data-ctx-speak-measure="${esc(m.id)}">🔊 Ouvir (Voz HD)</button>
          <button class="btn btn-xs btn-purple" data-ctx-ask-measure="${esc(m.id)}">🧠 Aprofundar IA</button>
          ${m.isCustom ? `<button class="btn btn-xs btn-outline" data-ctx-del="measures|${esc(m.id)}" style="color:var(--danger);" title="Remover item salvo">🗑️</button>` : ''}
        </div>
      </article>
    `;

    const renderFeastCard = (f) => `
      <article class="lex-card">
        <div class="lex-badges-row">
          <span class="tag tag-gold" style="font-size:11px;">📅 ${esc(f.season)} • ${esc(f.month)}</span>
          ${f.hebrew ? `<span class="lex-original-word" dir="rtl" style="font-size:18px;">${esc(f.hebrew)}</span>` : ''}
          ${f.isCustom ? `<span class="tag tag-green" style="font-size:10.5px;">✨ Salvo IA</span>` : ''}
        </div>
        <div style="font-size:16px;font-weight:900;margin:6px 0 4px;">${esc(f.name)}</div>
        <div style="font-size:12px;color:var(--primary);font-weight:700;margin-bottom:8px;">📖 ${esc(f.reference)}</div>
        <div class="lex-detail-item"><strong>🏛️ Significado Histórico (AT):</strong> ${esc(f.historicalMeaning)}</div>
        <div class="lex-detail-item lex-homiletic" style="margin-top:6px;"><strong>✝️ Cumprimento Messiânico em Cristo:</strong> ${esc(f.messianicFulfillment)}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;">
          <button class="btn btn-xs btn-gold" data-ctx-speak-feast="${esc(f.id)}">🔊 Ouvir (Voz HD)</button>
          <button class="btn btn-xs btn-purple" data-ctx-ask-feast="${esc(f.id)}">🧠 Aprofundar IA</button>
          ${f.isCustom ? `<button class="btn btn-xs btn-outline" data-ctx-del="feasts|${esc(f.id)}" style="color:var(--danger);" title="Remover item salvo">🗑️</button>` : ''}
        </div>
      </article>
    `;

    const renderArchCard = (a) => `
      <article class="lex-card">
        <div class="lex-badges-row">
          <span class="tag tag-gold" style="font-size:11px;">🏺 ${esc(a.date)}</span>
          <span class="tag tag-blue" style="font-size:11px;">${esc(a.language)}</span>
          ${a.isCustom ? `<span class="tag tag-green" style="font-size:10.5px;">✨ Salvo IA</span>` : ''}
        </div>
        <div style="font-size:16px;font-weight:900;margin:6px 0 2px;">${esc(a.name)}</div>
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">📍 ${esc(a.location)} • 📖 ${esc(a.reference)}</div>
        <p class="lex-def">${esc(a.significance)}</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;">
          <button class="btn btn-xs btn-gold" data-ctx-speak-arch="${esc(a.id)}">🔊 Ouvir (Voz HD)</button>
          <button class="btn btn-xs btn-purple" data-ctx-ask-arch="${esc(a.id)}">🧠 Estudar no Teólogo IA</button>
          ${a.isCustom ? `<button class="btn btn-xs btn-outline" data-ctx-del="archaeology|${esc(a.id)}" style="color:var(--danger);" title="Remover item salvo">🗑️</button>` : ''}
        </div>
      </article>
    `;

    const quickTags = ['Talento', 'Côvado', 'Denário', 'Páscoa', 'Pentecostes', 'Tabernáculos', 'Mar Morto', 'Cilindro de Ciro'];

    container.innerHTML = `
      <div class="card study-hero-card">
        <div class="study-hero-header">
          <div class="study-hero-text">
            <div class="study-kicker">🏺 ENCICLOPÉDIA CONTEXTUAL DO PREGADOR • PESQUISA UNIFICADA + VOZ HUMANA HD</div>
            <h2 style="margin:4px 0 4px;font-size:19px;font-weight:900;">Medidas, Festas Bíblicas & Arqueologia</h2>
            <p style="margin:0;font-size:13px;color:var(--text-muted);line-height:1.45;">
              Pesquise instantaneamente em <strong>Medidas/Moedas, Festas (Moedim) e Arqueologia</strong> ou expanda novos temas com a IA (salvos no seu aparelho).
            </p>
          </div>
          <div class="study-stat-pills">
            <span class="tag tag-gold">⚖️ ${allMeasures.length} Med</span>
            <span class="tag tag-blue">📅 ${allFeasts.length} Fest</span>
            <span class="tag tag-green">🪨 ${allArch.length} Arq</span>
          </div>
        </div>

        <!-- Campo de Pesquisa Unificada em Contexto Bíblico -->
        <div class="lex-search-row">
          <input id="ctx-search-inp" class="input-field" placeholder="Pesquisar medidas, moedas, festas ou arqueologia (ex: côvado, Páscoa, Purim, Cilindro de Ciro, dracma)..." value="${esc(studyState.contextQuery)}">
          ${q ? `<button class="btn btn-sm btn-outline" id="ctx-search-clear-btn" title="Limpar pesquisa">✕</button>` : ''}
          <button class="btn btn-sm btn-purple" id="ctx-ai-expand-btn" ${studyState.contextExpanding ? 'disabled' : ''}>
            ${studyState.contextExpanding ? '⏳ Pesquisando IA...' : '✨ Pesquisar com IA'}
          </button>
        </div>

        ${!q ? `
          <div class="lex-filter-row" style="margin-top:8px;">
            ${quickTags.map((t) => `<button class="chip" data-ctx-quick="${esc(t)}" style="font-size:11.5px;padding:4px 10px;">🔎 ${esc(t)}</button>`).join('')}
          </div>
        ` : `
          <div style="font-size:12px;color:var(--text-muted);margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span>${totalFound > 0 ? `⚡ <strong>${totalFound}</strong> resultado(s) encontrado(s) para "<strong>${esc(q)}</strong>"` : `Nenhum item offline encontrado para "<strong>${esc(q)}</strong>".`}</span>
            ${totalFound > 0 ? `<button class="btn btn-xs btn-outline" id="ctx-ai-force-btn" ${studyState.contextExpanding ? 'disabled' : ''}>✨ Expandir "${esc(q)}" com IA</button>` : ''}
          </div>
        `}

        <div class="lex-filter-row">
          <button class="chip ${effectiveTab === 'all' ? 'active' : ''}" data-ctx-tab="all">🌐 Todos (${q ? totalFound : totalAll})</button>
          <button class="chip ${effectiveTab === 'measures' ? 'active' : ''}" data-ctx-tab="measures">⚖️ Pesos, Medidas & Moedas (${measures.length})</button>
          <button class="chip ${effectiveTab === 'feasts' ? 'active' : ''}" data-ctx-tab="feasts">📅 Festas Bíblicas (${feasts.length})</button>
          <button class="chip ${effectiveTab === 'archaeology' ? 'active' : ''}" data-ctx-tab="archaeology">🪨 Arqueologia (${archaeology.length})</button>
        </div>
      </div>

      ${q && totalFound === 0 ? `
        <div class="card" style="text-align:center;padding:26px 16px;">
          <div style="font-size:30px;margin-bottom:8px;">🏺</div>
          <strong style="font-size:15.5px;">"${esc(q)}" ainda não está na base offline de Contexto.</strong>
          <p style="font-size:13.5px;color:var(--text-muted);margin:6px auto 14px;max-width:500px;">
            Clique abaixo para que o Especialista em Arqueologia & Costumes Bíblicos IA pesquise <strong>"${esc(q)}"</strong> (classificando automaticamente em Medida, Festa ou Arqueologia) e salve permanentemente na sua enciclopédia!
          </p>
          <button class="btn btn-purple" id="ctx-empty-expand-btn" ${studyState.contextExpanding ? 'disabled' : ''}>
            ${studyState.contextExpanding ? '⏳ Pesquisando & Salvando...' : `✨ Pesquisar & Salvar "${esc(q)}" com IA`}
          </button>
        </div>
      ` : effectiveTab === 'all' ? `
        ${measures.length > 0 ? `
          <div class="ctx-group-heading">⚖️ Pesos, Medidas & Moedas (${measures.length})</div>
          <div class="lex-grid" style="margin-bottom:16px;">${measures.map(renderMeasureCard).join('')}</div>
        ` : ''}
        ${feasts.length > 0 ? `
          <div class="ctx-group-heading">📅 Festas Bíblicas — Moedim (${feasts.length})</div>
          <div class="lex-grid" style="margin-bottom:16px;">${feasts.map(renderFeastCard).join('')}</div>
        ` : ''}
        ${archaeology.length > 0 ? `
          <div class="ctx-group-heading">🪨 Arqueologia Verificada (${archaeology.length})</div>
          <div class="lex-grid">${archaeology.map(renderArchCard).join('')}</div>
        ` : ''}
      ` : effectiveTab === 'measures' ? `
        ${!q ? `
          <div class="card" style="margin-bottom:14px;border-color:rgba(245,158,11,0.4);">
            <div style="font-size:13.5px;font-weight:900;color:var(--gold);margin-bottom:10px;">⚡ Conversor Bíblico Instantâneo (para Ilustrar Sermões)</div>
            <div class="form-grid-2" style="margin-bottom:12px;">
              <div>
                <label class="editor-section-label">Quantidade no Texto Bíblico</label>
                <input id="ctx-conv-qty" type="number" step="any" min="0.1" class="input-field" value="${qty}">
              </div>
              <div>
                <label class="editor-section-label">Unidade / Moeda Bíblica</label>
                <select id="ctx-conv-unit" class="select-field">
                  ${allMeasures.map((m) => `<option value="${esc(m.id)}" ${m.id === activeMeasure?.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
                </select>
              </div>
            </div>
            ${activeMeasure ? `
              <div class="ctx-conv-result">
                <div style="font-size:12px;color:var(--text-muted);font-weight:700;">EQUIVALÊNCIA ESTIMADA:</div>
                <div style="font-size:22px;font-weight:900;color:var(--gold);margin:2px 0 4px;">
                  ${qty} × ${esc(activeMeasure.name.split(' (')[0])} ≈ ${totalVal.toLocaleString('pt-BR')} ${esc(activeMeasure.unit)}
                </div>
                <p style="margin:6px 0 0;font-size:13.5px;line-height:1.5;color:var(--text);">${esc(activeMeasure.context)}</p>
              </div>
            ` : ''}
          </div>
        ` : ''}

        <div class="lex-grid">
          ${measures.map(renderMeasureCard).join('')}
        </div>
      ` : effectiveTab === 'feasts' ? `
        <div class="lex-grid">
          ${feasts.map(renderFeastCard).join('')}
        </div>
      ` : `
        <div class="lex-grid">
          ${archaeology.map(renderArchCard).join('')}
        </div>
      `}
    `;

    // Bind pesquisa unificada de Contexto
    const ctxSearchInp = container.querySelector('#ctx-search-inp');
    if (ctxSearchInp) {
      ctxSearchInp.oninput = () => {
        studyState.contextQuery = ctxSearchInp.value;
        renderContextView(container, host);
        const re = container.querySelector('#ctx-search-inp');
        if (re) {
          re.focus();
          re.setSelectionRange(re.value.length, re.value.length);
        }
      };
      ctxSearchInp.onkeydown = (e) => {
        if (e.key === 'Enter' && ctxSearchInp.value.trim()) {
          e.preventDefault();
          if (totalFound === 0) {
            expandContextItemWithAi(ctxSearchInp.value.trim(), container, host);
          }
        }
      };
    }

    const clrCtxBtn = container.querySelector('#ctx-search-clear-btn');
    if (clrCtxBtn) {
      clrCtxBtn.onclick = () => {
        studyState.contextQuery = '';
        if (studyState.contextTab === 'all') studyState.contextTab = 'measures';
        renderContextView(container, host);
      };
    }

    const doCtxAiExpand = () => expandContextItemWithAi(studyState.contextQuery, container, host);
    const ctxAiBtn = container.querySelector('#ctx-ai-expand-btn');
    if (ctxAiBtn) ctxAiBtn.onclick = doCtxAiExpand;
    const ctxForceBtn = container.querySelector('#ctx-ai-force-btn');
    if (ctxForceBtn) ctxForceBtn.onclick = doCtxAiExpand;
    const ctxEmptyBtn = container.querySelector('#ctx-empty-expand-btn');
    if (ctxEmptyBtn) ctxEmptyBtn.onclick = doCtxAiExpand;

    container.querySelectorAll('[data-ctx-quick]').forEach((b) => {
      b.onclick = () => {
        studyState.contextQuery = b.dataset.ctxQuick;
        renderContextView(container, host);
      };
    });

    // Bind eventos de abas e conversor
    container.querySelectorAll('[data-ctx-tab]').forEach((b) => {
      b.onclick = () => {
        studyState.contextTab = b.dataset.ctxTab;
        renderContextView(container, host);
      };
    });

    const qInp = container.querySelector('#ctx-conv-qty');
    const uSel = container.querySelector('#ctx-conv-unit');
    if (qInp) {
      qInp.oninput = () => {
        studyState.convQty = qInp.value;
        renderContextView(container, host);
        const re = container.querySelector('#ctx-conv-qty');
        if (re) re.focus();
      };
    }
    if (uSel) {
      uSel.onchange = () => {
        studyState.convUnitId = uSel.value;
        renderContextView(container, host);
      };
    }

    container.querySelectorAll('[data-ctx-speak-measure]').forEach((b) => {
      b.onclick = () => {
        const m = allMeasures.find((x) => x.id === b.dataset.ctxSpeakMeasure);
        if (!m) return;
        host.speakStudyAudio(`${m.name}. Uma unidade equivale aproximadamente a ${m.valueMetric} ${m.unit}. ${m.context}`, {
          mode: 'narration',
          key: `meas:${m.id}`,
          title: `Medida • ${m.name.split(' (')[0]}`,
          btnEl: b,
        });
      };
    });

    container.querySelectorAll('[data-ctx-ask-measure]').forEach((b) => {
      b.onclick = () => {
        const m = allMeasures.find((x) => x.id === b.dataset.ctxAskMeasure);
        if (!m) return;
        host.openTheologianWithPrompt(
          `Explique o contexto bíblico, econômico e histórico da medida/moeda "${m.name}" (${m.original}, equivalência: ${m.valueMetric} ${m.unit}). Traga os textos bíblicos onde ela aparece (${(m.verses || []).join(', ')}) e ilustrações práticas para pregação.`
        );
      };
    });

    container.querySelectorAll('[data-ctx-speak-feast]').forEach((b) => {
      b.onclick = () => {
        const f = allFeasts.find((x) => x.id === b.dataset.ctxSpeakFeast);
        if (!f) return;
        host.speakStudyAudio(`${f.name}, celebrada em ${f.month}. Significado histórico: ${f.historicalMeaning} Cumprimento messiânico em Cristo: ${f.messianicFulfillment}`, {
          mode: 'narration',
          key: `feast:${f.id}`,
          title: `Festa • ${f.name.split(' (')[0]}`,
          btnEl: b,
        });
      };
    });

    container.querySelectorAll('[data-ctx-ask-feast]').forEach((b) => {
      b.onclick = () => {
        const f = allFeasts.find((x) => x.id === b.dataset.ctxAskFeast);
        if (!f) return;
        host.openTheologianWithPrompt(
          `Faça um estudo teológico aprofundado sobre a festa bíblica ${f.name} (${f.hebrew}, ${f.reference}): origem em Levítico 23, rituais no período do Segundo Templo, termos hebraicos-chave e cumprimento messiânico em Cristo com aplicação para a Igreja.`
        );
      };
    });

    container.querySelectorAll('[data-ctx-speak-arch]').forEach((b) => {
      b.onclick = () => {
        const a = allArch.find((x) => x.id === b.dataset.ctxSpeakArch);
        if (!a) return;
        host.speakStudyAudio(`${a.name}, datada de ${a.date}, descoberta em ${a.location}. ${a.significance}`, {
          mode: 'narration',
          key: `arch:${a.id}`,
          title: `Arqueologia • ${a.name.split(' (')[0]}`,
          btnEl: b,
        });
      };
    });

    container.querySelectorAll('[data-ctx-ask-arch]').forEach((b) => {
      b.onclick = () => {
        const a = allArch.find((x) => x.id === b.dataset.ctxAskArch);
        if (!a) return;
        host.openTheologianWithPrompt(
          `Aja como um arqueólogo e exegeta bíblico: explique em detalhes o achado "${a.name}" (${a.date}, ${a.location}), seu texto/inscrição original, como ele confirma a historicidade de ${a.reference} e como usar essa evidência em uma pregação apologética.`
        );
      };
    });

    container.querySelectorAll('[data-ctx-del]').forEach((b) => {
      b.onclick = () => {
        const [kind, id] = b.dataset.ctxDel.split('|');
        host.deleteCustomContextEntry?.(kind, id);
        renderContextView(container, host);
        host.showToast('Item removido da sua Enciclopédia Contextual.', 'info');
      };
    });
  }

  window.PregadorStudy = {
    state: studyState,
    renderLexiconView,
    renderAtlasView,
    renderContextView,
    openLexiconWithQuery(q) {
      studyState.lexLang = 'all';
      studyState.lexQuery = String(q || '');
      studyState.selectedLexId = null;
    },
  };
})();

