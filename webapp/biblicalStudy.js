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
    atlasCustomPlaceId: null, // quando exibindo um local pesquisado por IA/GPS fora dos pinos fixos
    atlasQuery: '',
    atlasSearching: false,
    atlasZoom: 1,
    atlasViewMode: 'vector', // 'vector' | 'satellite'
    pauloRoutes: { r1: true, r2: true, r3: true, r4: true },
    contextTab: 'measures', // 'measures' | 'feasts' | 'archaeology'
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
      const isActive = d.status && d.status !== 'idle';
      const isLoading = d.status === 'loading';
      const isPaused = d.status === 'paused';
      if (statusEl) {
        statusEl.textContent = isLoading
          ? `⏳ Gerando áudio: ${d.title || ''}...`
          : isPaused
          ? `⏸ Pausado: ${d.title || ''}`
          : isActive
          ? `🔊 Tocando: ${d.title || ''}`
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
            <stop offset="0%" stop-color="#0c4a6e"/>
            <stop offset="100%" stop-color="#075985"/>
          </linearGradient>
          <linearGradient id="landGrad1" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0%" stop-color="#3f3422"/>
            <stop offset="55%" stop-color="#4e4028"/>
            <stop offset="100%" stop-color="#5c4627"/>
          </linearGradient>
          <linearGradient id="hillGrad1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#6b5635" stop-opacity="0.6"/>
            <stop offset="100%" stop-color="#3d301d" stop-opacity="0.25"/>
          </linearGradient>
        </defs>
        <rect width="800" height="560" fill="url(#landGrad1)"/>
        <!-- Mar Mediterrâneo -->
        <path d="M0,0 L285,0 C272,65 256,125 236,195 C215,270 182,360 128,465 L85,560 L0,560 Z" fill="url(#seaGrad1)"/>
        <path d="M285,0 C272,65 256,125 236,195 C215,270 182,360 128,465 L85,560" fill="none" stroke="#38bdf8" stroke-width="2" stroke-opacity="0.6"/>
        <!-- Cadeia Montanhosa Central (Galileia, Samaria, Judeia) -->
        <path d="M350,80 Q410,160 390,260 Q385,370 350,485 Q310,475 295,380 Q305,270 315,170 Z" fill="url(#hillGrad1)"/>
        <!-- Monte Hermom -->
        <polygon points="488,24 456,64 520,64" fill="#cbd5e1" fill-opacity="0.25" stroke="#e2e8f0" stroke-width="1"/>
        <text x="488" y="18" fill="#e2e8f0" font-size="10" text-anchor="middle" font-weight="700">Mt. Hermom (2.814m)</text>
        <!-- Mar da Galileia -->
        <path d="M460,126 C474,126 485,140 482,162 C479,180 468,192 456,190 C444,188 442,166 447,145 C450,132 455,126 460,126 Z" fill="#0284c7" stroke="#7dd3fc" stroke-width="1.5"/>
        <!-- Rio Jordão -->
        <path d="M465,78 Q468,102 464,126 M458,190 C454,230 466,265 456,305 C448,340 458,365 452,390" fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round"/>
        <!-- Mar Morto -->
        <path d="M444,390 C464,390 472,415 470,455 C468,495 458,528 444,530 C430,528 424,492 428,452 C431,418 434,390 444,390 Z" fill="#0369a1" stroke="#38bdf8" stroke-width="1.5"/>
        <!-- Rotas Antigas (Via Maris e Rota dos Patriarcas) -->
        <path d="M160,515 Q220,415 265,305 Q315,215 395,180 Q440,152 475,122 Q525,85 590,45" fill="none" stroke="#fbbf24" stroke-width="1.8" stroke-dasharray="6,5" opacity="0.65"/>
        <text x="200" y="455" fill="#fde68a" font-size="10" font-style="italic" transform="rotate(-55 200 455)">Via Maris</text>
        <path d="M350,495 Q365,420 374,365 Q384,300 375,245" fill="none" stroke="#f97316" stroke-width="1.6" stroke-dasharray="4,4" opacity="0.65"/>
        <!-- Divisões Regionais -->
        <text x="88" y="210" fill="#bae6fd" font-size="15" font-weight="800" letter-spacing="2" opacity="0.8">MAR</text>
        <text x="58" y="230" fill="#bae6fd" font-size="15" font-weight="800" letter-spacing="2" opacity="0.8">MEDITERRÂNEO</text>
        <text x="385" y="128" fill="#fef3c7" font-size="13" font-weight="800" letter-spacing="2" opacity="0.75">GALILEIA</text>
        <text x="355" y="268" fill="#fef3c7" font-size="13" font-weight="800" letter-spacing="2" opacity="0.75">SAMARIA</text>
        <text x="325" y="445" fill="#fef3c7" font-size="13" font-weight="800" letter-spacing="2" opacity="0.75">JUDEIA</text>
        <text x="565" y="210" fill="#fed7aa" font-size="13" font-weight="800" letter-spacing="2" opacity="0.72">DECÁPOLIS</text>
        <text x="530" y="340" fill="#fed7aa" font-size="13" font-weight="800" letter-spacing="2" opacity="0.72">PEREIA</text>
        <text x="515" y="160" fill="#7dd3fc" font-size="10.5" font-weight="700">Mar da Galileia</text>
        <text x="515" y="173" fill="#bae6fd" font-size="9.5">(-212m)</text>
        <text x="485" y="468" fill="#7dd3fc" font-size="10.5" font-weight="700">Mar Morto</text>
        <text x="485" y="481" fill="#bae6fd" font-size="9.5">(-430m)</text>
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
        <rect width="800" height="560" fill="#1e1b18"/>
        <!-- Valas topográficas -->
        <path d="M540,0 C555,140 530,300 545,560 L605,560 C595,300 615,140 600,0 Z" fill="#111827" opacity="0.72"/>
        <text x="572" y="455" fill="#93c5fd" font-size="11" font-weight="700" transform="rotate(-86 572 455)">VALE DO CEDROM</text>
        <path d="M60,360 Q140,515 395,530 Q510,532 570,515 L570,560 L60,560 Z" fill="#0f172a" opacity="0.65"/>
        <text x="275" y="544" fill="#fca5a5" font-size="11" font-weight="700" letter-spacing="1.5">VALE DE HINOM (GEENA)</text>
        <!-- Monte das Oliveiras (Leste) -->
        <path d="M610,0 L800,0 L800,560 L610,560 C600,320 622,160 610,0 Z" fill="#2c3525"/>
        <text x="715" y="135" fill="#bbf7d0" font-size="13" font-weight="800" text-anchor="middle">MONTE DAS</text>
        <text x="715" y="152" fill="#bbf7d0" font-size="13" font-weight="800" text-anchor="middle">OLIVEIRAS</text>
        <text x="715" y="168" fill="#86efac" font-size="10.5" text-anchor="middle">(+815m)</text>
        <!-- Muralhas da Cidade de Jerusalém no Séc. I -->
        <path d="M210,130 L515,130 L525,360 L450,485 L220,465 L145,355 L170,210 Z" fill="#3a3127" stroke="#d97706" stroke-width="3.5"/>
        <!-- Esplanada do Templo de Herodes -->
        <rect x="370" y="152" width="136" height="190" rx="4" fill="#4f4334" stroke="#fbbf24" stroke-width="2.5"/>
        <rect x="412" y="218" width="54" height="62" rx="3" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/>
        <text x="439" y="246" fill="#78350f" font-size="9.5" font-weight="900" text-anchor="middle">SANTO</text>
        <text x="439" y="258" fill="#78350f" font-size="9.5" font-weight="900" text-anchor="middle">TEMPLO</text>
        <!-- Cidade de Davi -->
        <path d="M405,346 L495,346 L445,475 L395,465 Z" fill="#463a2c" stroke="#a8a29e" stroke-width="1.5" stroke-dasharray="4,3"/>
        <text x="444" y="405" fill="#fde68a" font-size="10" font-weight="700" text-anchor="middle">Cidade de</text>
        <text x="444" y="418" fill="#fde68a" font-size="10" font-weight="700" text-anchor="middle">Davi</text>
        <!-- Cidade Alta -->
        <text x="275" y="340" fill="#e7e5e4" font-size="12" font-weight="800" text-anchor="middle" opacity="0.8">CIDADE ALTA</text>
        <text x="275" y="356" fill="#a8a29e" font-size="10" text-anchor="middle">(Palácio de Herodes & Caifás)</text>
        <!-- Rota da Via Dolorosa / Paixão -->
        <path d="M245,402 Q415,430 595,280 M625,270 Q510,275 315,365 Q310,240 245,170" fill="none" stroke="#f87171" stroke-width="2" stroke-dasharray="5,4" opacity="0.85"/>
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
            <stop offset="0%" stop-color="#082f49"/>
            <stop offset="100%" stop-color="#0c4a6e"/>
          </linearGradient>
        </defs>
        <rect width="800" height="560" fill="url(#medSea)"/>
        <!-- Itália -->
        <path d="M35,100 L100,110 L175,235 L210,260 L190,295 L155,340 L125,330 L120,270 L70,195 L20,165 Z" fill="#463a2a" stroke="#a8a29e" stroke-width="1.2"/>
        <!-- Sicília & Malta -->
        <polygon points="105,345 148,342 135,382 95,368" fill="#463a2a" stroke="#a8a29e" stroke-width="1"/>
        <circle cx="136" cy="412" r="6" fill="#574833" stroke="#d6d3d1" stroke-width="1"/>
        <!-- Grécia & Macedônia -->
        <path d="M230,90 L385,95 L410,165 L350,185 L340,250 L368,295 L322,338 L280,315 L252,225 L220,175 Z" fill="#4e402d" stroke="#a8a29e" stroke-width="1.2"/>
        <!-- Creta -->
        <path d="M342,402 L442,408 L438,425 L340,420 Z" fill="#4e402d" stroke="#a8a29e" stroke-width="1.2"/>
        <!-- Ásia Menor (Turquia Atual) -->
        <path d="M430,115 L745,105 L760,260 L720,310 L625,318 L525,335 L450,322 L432,240 L418,165 Z" fill="#54442d" stroke="#d6d3d1" stroke-width="1.4"/>
        <!-- Síria & Israel -->
        <path d="M720,310 L760,260 L800,260 L800,560 L665,560 L682,470 L705,380 Z" fill="#4c3e29" stroke="#d6d3d1" stroke-width="1.2"/>
        <!-- Chipre -->
        <path d="M582,368 Q615,356 642,362 Q630,382 590,382 Z" fill="#5c4b32" stroke="#d6d3d1" stroke-width="1.2"/>
        <!-- Rótulos Regionais -->
        <text x="68" y="150" fill="#fde68a" font-size="11" font-weight="800">ITÁLIA</text>
        <text x="295" y="145" fill="#fde68a" font-size="11" font-weight="800">MACEDÔNIA</text>
        <text x="285" y="275" fill="#fde68a" font-size="11" font-weight="800">ACAIA</text>
        <text x="580" y="195" fill="#fde68a" font-size="13" font-weight="800" letter-spacing="2">ÁSIA MENOR (GALÁCIA / ÁSIA)</text>
        <text x="245" y="455" fill="#bae6fd" font-size="14" font-weight="800" letter-spacing="3" opacity="0.7">MAR MEDITERRÂNEO</text>
        <text x="400" y="258" fill="#7dd3fc" font-size="10" font-weight="700" opacity="0.8">Mar Egeu</text>
        <!-- Rotas de Paulo (controladas por data-route) -->
        <path data-paulo-route="r1" d="M715,332 Q660,365 612,370 Q570,350 568,312 L592,248 L632,265 L568,312 Q650,328 715,332" fill="none" stroke="#34d399" stroke-width="2.5" stroke-dasharray="6,3"/>
        <path data-paulo-route="r2" d="M715,332 L685,290 L632,265 L525,215 L442,188 L370,152 L335,172 L345,278 L312,295 Q380,315 456,282 Q550,415 692,485 L715,332" fill="none" stroke="#60a5fa" stroke-width="2.5"/>
        <path data-paulo-route="r3" d="M715,332 L640,260 L545,245 L456,282 L440,185 L370,152 L312,295 L456,282 Q550,395 692,485" fill="none" stroke="#fbbf24" stroke-width="2.4" stroke-dasharray="3,3"/>
        <path data-paulo-route="r4" d="M692,485 L704,420 Q600,340 495,355 Q420,425 350,420 Q230,435 136,412 L138,358 L108,215 L85,175" fill="none" stroke="#f87171" stroke-width="2.8" stroke-dasharray="8,4"/>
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
        <rect width="800" height="560" fill="#473824"/>
        <!-- Mar Mediterrâneo -->
        <path d="M0,120 L235,140 L215,310 L130,360 L0,350 Z" fill="#0c4a6e"/>
        <!-- Mar Vermelho -->
        <path d="M165,425 L235,560 L190,560 L135,435 Z" fill="#075985"/>
        <!-- Golfo Pérsico -->
        <path d="M675,415 L800,485 L800,560 L640,560 L635,445 Z" fill="#0c4a6e"/>
        <!-- Arco do Crescente Fértil (faixa verde sutil) -->
        <path d="M185,375 Q220,255 320,165 Q460,115 585,255 Q645,345 660,415 Q600,425 530,335 Q430,210 315,235 Q240,295 210,395 Z" fill="#15803d" opacity="0.28"/>
        <!-- Rios Tigre, Eufrates e Nilo -->
        <path d="M465,80 Q545,165 590,260 Q630,340 658,415" fill="none" stroke="#38bdf8" stroke-width="3"/>
        <path d="M395,95 Q420,185 495,255 Q560,330 650,415" fill="none" stroke="#38bdf8" stroke-width="3"/>
        <path d="M108,350 Q118,440 112,560" fill="none" stroke="#38bdf8" stroke-width="3.5"/>
        <!-- Rota de Abraão (Ur -> Harã -> Canaã -> Egito) -->
        <path d="M625,390 Q545,305 425,180 Q335,195 235,295 Q190,340 120,375" fill="none" stroke="#fbbf24" stroke-width="2.8" stroke-dasharray="7,4"/>
        <!-- Rótulos -->
        <text x="68" y="245" fill="#bae6fd" font-size="13" font-weight="800">MEDITERRÂNEO</text>
        <text x="385" y="420" fill="#d6d3d1" font-size="14" font-weight="800" letter-spacing="3" opacity="0.55">DESERTO DA ARÁBIA</text>
        <text x="530" y="210" fill="#bbf7d0" font-size="12" font-weight="800" letter-spacing="1.5">MESOPOTÂMIA</text>
        <text x="72" y="450" fill="#fde68a" font-size="13" font-weight="800">EGITO</text>
        <text x="700" y="265" fill="#fed7aa" font-size="13" font-weight="800">PÉRSIA</text>
        <text x="480" y="310" fill="#7dd3fc" font-size="10.5">Rio Eufrates</text>
        <text x="598" y="235" fill="#7dd3fc" font-size="10.5">Rio Tigre</text>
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
        <rect width="800" height="560" fill="#523f25"/>
        <!-- Mar Mediterrâneo -->
        <path d="M0,0 L465,0 L415,120 L280,145 L165,120 L0,130 Z" fill="#0c4a6e"/>
        <!-- Delta do Nilo -->
        <path d="M75,125 L145,125 L125,220 L95,220 Z" fill="#15803d" opacity="0.45"/>
        <path d="M110,220 L102,560" fill="none" stroke="#38bdf8" stroke-width="5"/>
        <!-- Mar Vermelho (Golfos de Suez e Ácaba) -->
        <path d="M235,205 L360,445 L415,560 L355,560 L215,245 Z" fill="#0369a1" stroke="#38bdf8" stroke-width="1.5"/>
        <path d="M485,295 L410,445 L385,445 L465,285 Z" fill="#0369a1" stroke="#38bdf8" stroke-width="1.5"/>
        <!-- Mar Morto -->
        <path d="M470,70 C486,70 490,115 486,155 C480,165 466,162 464,148 C462,115 462,70 470,70 Z" fill="#0284c7"/>
        <!-- Rota do Êxodo -->
        <path d="M150,158 L225,185 L252,250 Q285,325 368,382 Q415,310 432,195 Q495,245 535,195 Q545,120 495,72" fill="none" stroke="#fbbf24" stroke-width="3" stroke-dasharray="8,4"/>
        <!-- Rótulos -->
        <text x="200" y="65" fill="#bae6fd" font-size="14" font-weight="800" letter-spacing="2">MAR MEDITERRÂNEO</text>
        <text x="65" y="340" fill="#fde68a" font-size="14" font-weight="800">EGITO</text>
        <text x="330" y="290" fill="#fed7aa" font-size="12" font-weight="800" letter-spacing="1.5">PENÍNSULA</text>
        <text x="335" y="306" fill="#fed7aa" font-size="12" font-weight="800" letter-spacing="1.5">DO SINAI</text>
        <text x="580" y="220" fill="#fde68a" font-size="12" font-weight="800">EDOM / MOABE</text>
        <text x="615" y="375" fill="#fde68a" font-size="12" font-weight="800">MIDIÃ</text>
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
        <rect width="800" height="560" fill="#3f3320"/>
        <path d="M0,0 L280,0 C262,85 230,210 175,355 L95,560 L0,560 Z" fill="#0c4a6e"/>
        <!-- Reino do Norte (Israel) -->
        <path d="M265,65 L490,65 L470,320 L215,320 Z" fill="#1d4ed8" opacity="0.22"/>
        <!-- Reino do Sul (Judá) -->
        <path d="M215,320 L465,320 L440,515 L155,490 Z" fill="#b45309" opacity="0.26"/>
        <!-- Linha de divisão Israel / Judá -->
        <line x1="185" y1="322" x2="485" y2="322" stroke="#f87171" stroke-width="2.5" stroke-dasharray="7,4"/>
        <text x="530" y="326" fill="#fca5a5" font-size="11" font-weight="800">FRONTEIRA (930 a.C.)</text>
        <!-- Mar da Galileia, Jordão e Mar Morto -->
        <ellipse cx="462" cy="148" rx="18" ry="30" fill="#0284c7" stroke="#7dd3fc" stroke-width="1.4"/>
        <path d="M462,178 L452,385" fill="none" stroke="#38bdf8" stroke-width="3"/>
        <ellipse cx="446" cy="452" rx="22" ry="64" fill="#0369a1" stroke="#38bdf8" stroke-width="1.4"/>
        <!-- Estrada dos Reis (Transjordânia) -->
        <path d="M585,80 Q575,260 560,520" fill="none" stroke="#a78bfa" stroke-width="2" stroke-dasharray="5,4"/>
        <text x="598" y="255" fill="#ddd6fe" font-size="11" font-weight="700" transform="rotate(86 598 255)">ESTRADA DOS REIS</text>
        <!-- Rótulos -->
        <text x="345" y="205" fill="#93c5fd" font-size="16" font-weight="900" letter-spacing="2">REINO DE ISRAEL</text>
        <text x="345" y="223" fill="#bfdbfe" font-size="11">(10 Tribos • Norte)</text>
        <text x="305" y="425" fill="#fcd34d" font-size="16" font-weight="900" letter-spacing="2">REINO DE JUDÁ</text>
        <text x="305" y="443" fill="#fde68a" font-size="11">(Judá & Benjamim • Sul)</text>
        <text x="160" y="425" fill="#fca5a5" font-size="11" font-weight="800">FILÍSTIA</text>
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
    const audioSt = host.getStudyAudioState ? host.getStudyAudioState() : { status: 'idle', rate: 1.0, voiceGender: 'male', title: '' };
    const isActive = audioSt.status && audioSt.status !== 'idle';
    const isLoading = audioSt.status === 'loading';
    const isPaused = audioSt.status === 'paused';
    const rate = Number(audioSt.rate || 1.0);
    const isMale = audioSt.voiceGender !== 'female';
    const rates = [0.75, 0.85, 1.0, 1.15, 1.25, 1.5, 1.75, 2.0];

    const statusTxt = isLoading
      ? `⏳ Gerando áudio: ${audioSt.title || ''}...`
      : isPaused
      ? `⏸ Pausado: ${audioSt.title || ''}`
      : isActive
      ? `🔊 Tocando: ${audioSt.title || ''}`
      : '🎙️ Pronto • Clique em Pronúncia ou Ouvir Exegese nos cartões';

    return `
      <div class="lex-voice-control-bar" id="lex-inline-audio-bar">
        <div class="lex-voice-status" id="lex-audio-status-txt">${esc(statusTxt)}</div>
        <div class="lex-voice-actions">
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

    if (pauseBtn) pauseBtn.onclick = () => host.pauseResumeStudyAudio?.();
    if (stopBtn) stopBtn.onclick = () => host.stopStudyAudio?.();
    if (rateSel) rateSel.onchange = (e) => host.setStudyAudioRate?.(Number(e.target.value));
    if (maleBtn) maleBtn.onclick = () => { host.setVoiceGender?.('male'); renderLexiconView(container, host); };
    if (femBtn) femBtn.onclick = () => { host.setVoiceGender?.('female'); renderLexiconView(container, host); };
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
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
          <div style="min-width:0;flex:1;">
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
  // RENDERIZAÇÃO: 2. ATLAS BÍBLICO INTERATIVO EM ALTA RESOLUÇÃO (SVG + SATÉLITE + PESQUISA LIVRE)
  // =========================================================================
  function getAllAtlasIndex(host) {
    const list = [];
    ATLAS_MAPS.forEach((m) => {
      (m.pins || []).forEach((p) => {
        list.push({ type: 'builtin', mapId: m.id, mapTitle: m.title, pin: p });
      });
    });
    const customPlaces = host.getCustomAtlas ? host.getCustomAtlas() : [];
    customPlaces.forEach((cp) => {
      list.push({ type: 'custom', mapId: cp.relatedMapId || 'jesus', mapTitle: 'Pesquisa IA / GPS', pin: cp });
    });
    return list;
  }

  async function searchAtlasPlaceWithAi(query, container, host) {
    const q = String(query || '').trim();
    if (!q) {
      host.showToast('Digite um lugar bíblico (ex: Damasco, Tarso, Emaús, Monte Tabor, Laodiceia) para pesquisar.', 'info');
      return;
    }

    // 1. Verifica primeiro se já existe correspondência exata ou forte na base offline + salvos
    const allIdx = getAllAtlasIndex(host);
    const normQ = host.normalizeForRag(q);
    const exactMatch = allIdx.find((entry) => {
      const nName = host.normalizeForRag(entry.pin.name);
      return nName === normQ || nName.startsWith(normQ + ' ') || nName.includes(normQ);
    });

    if (exactMatch) {
      if (exactMatch.type === 'custom') {
        studyState.atlasCustomPlaceId = exactMatch.pin.id;
        studyState.atlasViewMode = 'satellite';
      } else {
        studyState.atlasCustomPlaceId = null;
        studyState.atlasMapId = exactMatch.mapId;
        studyState.atlasPinId = exactMatch.pin.id;
      }
      studyState.atlasQuery = '';
      host.showToast(`📍 Local encontrado no Atlas: ${exactMatch.pin.name}`, 'success');
      renderAtlasView(container, host);
      return;
    }

    // 2. Pesquisa geográfica global via Gemini Pro + GPS real
    const apiKey = host.getGeminiKey();
    if (!apiKey || !navigator.onLine) {
      host.showToast(`"${q}" não está nos pinos offline. Conecte sua chave Gemini Pro online para localizar qualquer lugar bíblico no GPS.`, 'warning');
      return;
    }

    studyState.atlasSearching = true;
    renderAtlasView(container, host);

    const prompt = `Você é um Doutor em Geografia Bíblica, Cartografia Histórica e Arqueologia do Antigo Oriente Próximo e Mediterrâneo.
O usuário pesquisou no Atlas Bíblico o local ou tema geográfico: "${q}".
Forneça um dossiê geográfico-arqueológico rigoroso e as coordenadas GPS reais (latitude e longitude decimais precisas no globo) desse local bíblico.
Retorne ESTRITAMENTE um JSON válido:
{
  "name": "Nome oficial bíblico em português",
  "original": "Nome original em Hebraico/Aramaico/Grego com transliteração",
  "etymology": "Etimologia ou significado do nome",
  "lat": 33.5138,
  "lng": 36.2765,
  "altitude": "Altitude aproximada e relevo (ex: +680 m • Oásis no sopé do Antilíbano)",
  "region": "Região bíblica e país atual",
  "period": "Período bíblico principal (AT / NT)",
  "summary": "Importância bíblica e principais acontecimentos neste local (2 a 3 frases)",
  "geography": "Geografia, clima, rotas antigas e topografia real que iluminam o texto bíblico",
  "archaeology": "Evidências arqueológicas confirmadas e sítios preservados",
  "verses": ["Ref 1", "Ref 2", "Ref 3", "Ref 4"],
  "relatedMapId": "jesus | jerusalem | paulo | crescente | exodo | reinos"
}`;

    try {
      const res = await host.callGeminiJson(prompt);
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
      ? customPlaces.find((p) => p.id === studyState.atlasCustomPlaceId)
      : null;

    const map = ATLAS_MAPS.find((m) => m.id === (customPlace?.relatedMapId || studyState.atlasMapId)) || ATLAS_MAPS[0];
    let pin = customPlace || map.pins.find((p) => p.id === studyState.atlasPinId) || map.pins.find((p) => p.id === map.defaultPin) || map.pins[0];
    if (!customPlace) studyState.atlasPinId = pin.id;

    // Resultados instantâneos conforme usuário digita
    const q = (studyState.atlasQuery || '').trim();
    const normQ = host.normalizeForRag(q);
    const searchMatches = normQ
      ? getAllAtlasIndex(host).filter((entry) => {
          const p = entry.pin;
          const hay = host.normalizeForRag(`${p.name} ${p.original} ${p.region} ${p.summary} ${p.etymology} ${(p.verses || []).join(' ')}`);
          return hay.includes(normQ);
        }).slice(0, 8)
      : [];

    const zoomPct = Math.round(studyState.atlasZoom * 100);
    const satLat = Number(pin.lat) || map.centerLat;
    const satLng = Number(pin.lng) || map.centerLng;
    const delta = customPlace ? 0.35 : studyState.atlasMapId === 'jerusalem' ? 0.025 : studyState.atlasMapId === 'paulo' ? 4.5 : 0.65;
    const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${(satLng - delta).toFixed(4)}%2C${(satLat - delta * 0.65).toFixed(4)}%2C${(satLng + delta).toFixed(4)}%2C${(satLat + delta * 0.65).toFixed(4)}&layer=cyclemap&marker=${satLat.toFixed(4)}%2C${satLng.toFixed(4)}`;

    container.innerHTML = `
      <div class="card study-hero-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
          <div style="min-width:0;flex:1;">
            <div class="study-kicker">🗺️ GEOGRAFIA BÍBLICA & ARQUEOLOGIA • ALTA RESOLUÇÃO VETORIAL + GPS REAL</div>
            <h2 style="margin:4px 0 4px;font-size:19px;font-weight:900;">${customPlace ? `📍 ${esc(customPlace.name)} (Pesquisa GPS)` : esc(map.title)}</h2>
            <p style="margin:0;font-size:13px;color:var(--text-muted);">
              ${customPlace ? `${esc(customPlace.region)} • <strong>${esc(customPlace.period || 'Período Bíblico')}</strong>` : `${esc(map.subtitle)} • <strong>${esc(map.period)}</strong>`}
            </p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-xs ${studyState.atlasViewMode === 'vector' ? 'btn-gold' : 'btn-outline'}" id="atlas-mode-vec">🗺️ Mapa Bíblico HD</button>
            <button class="btn btn-xs ${studyState.atlasViewMode === 'satellite' ? 'btn-primary' : 'btn-outline'}" id="atlas-mode-sat">🛰️ Relevo / GPS Real</button>
          </div>
        </div>

        <!-- Barra de Pesquisa Geográfica Livre no Atlas HD -->
        <div class="lex-search-row" style="margin-top:12px;">
          <input id="atlas-search-inp" class="input-field" placeholder="Pesquisar qualquer cidade, monte, rio ou local bíblico (ex: Damasco, Jericó, Tarso, Monte Tabor, Laodiceia)..." value="${esc(studyState.atlasQuery)}">
          <button class="btn btn-sm btn-purple" id="atlas-search-go-btn" ${studyState.atlasSearching ? 'disabled' : ''}>
            ${studyState.atlasSearching ? '⏳ Localizando no GPS...' : '🔍 Pesquisar Local'}
          </button>
        </div>

        ${q ? `
          <div class="atlas-search-results">
            ${searchMatches.length > 0 ? `
              <div style="font-size:11.5px;font-weight:800;color:var(--text-muted);margin-bottom:6px;">
                Locais encontrados na sua base (${searchMatches.length}):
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
                ${searchMatches.length === 0 ? `"${esc(q)}" ainda não está nos pinos offline.` : `Quer coordenadas GPS e dossiê exclusivo para "${esc(q)}"?`}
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
              ${studyState.atlasViewMode === 'vector' ? 'Toque nos marcadores dourados no mapa para abrir o dossiê' : `Coordenadas reais de ${esc(pin.name)}: ${satLat.toFixed(4)}°N, ${satLng.toFixed(4)}°E`}
            </span>
            ${studyState.atlasViewMode === 'vector' ? `
              <div style="display:flex;align-items:center;gap:5px;">
                <button class="btn btn-xs btn-outline" id="atlas-zoom-out" title="Reduzir zoom">−</button>
                <span style="font-size:12px;font-weight:800;min-width:42px;text-align:center;">${zoomPct}%</span>
                <button class="btn btn-xs btn-outline" id="atlas-zoom-in" title="Ampliar mapa sem perda de nitidez">＋</button>
                <button class="btn btn-xs btn-outline" id="atlas-zoom-reset" title="Resetar zoom">↺</button>
              </div>
            ` : `
              <a class="btn btn-xs btn-outline" href="https://www.google.com/maps/@${satLat},${satLng},13z/data=!3m1!1e3" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
                🌍 Abrir Satélite Google
              </a>
            `}
          </div>

          ${map.hasRoutes && studyState.atlasViewMode === 'vector' ? `
            <div class="atlas-route-toggles">
              <button class="chip ${studyState.pauloRoutes.r1 ? 'active' : ''}" data-paulo-toggle="r1" style="border-color:#34d399;">🟢 1ª Viagem (At 13–14)</button>
              <button class="chip ${studyState.pauloRoutes.r2 ? 'active' : ''}" data-paulo-toggle="r2" style="border-color:#60a5fa;">🔵 2ª Viagem (At 15–18)</button>
              <button class="chip ${studyState.pauloRoutes.r3 ? 'active' : ''}" data-paulo-toggle="r3" style="border-color:#fbbf24;">🟡 3ª Viagem (At 18–21)</button>
              <button class="chip ${studyState.pauloRoutes.r4 ? 'active' : ''}" data-paulo-toggle="r4" style="border-color:#f87171;">🔴 Viagem a Roma (At 27–28)</button>
            </div>
          ` : ''}

          ${studyState.atlasViewMode === 'vector' ? `
            <div class="atlas-svg-viewport" id="atlas-svg-viewport">
              <div class="atlas-svg-inner" style="transform:scale(${studyState.atlasZoom});transform-origin:center center;">
                <svg class="atlas-svg" viewBox="${map.viewBox}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(map.title)}">
                  ${map.svgBg}
                  <!-- Rosa dos Ventos Elegante -->
                  <g transform="translate(748, 48)" opacity="0.82">
                    <circle cx="0" cy="0" r="20" fill="rgba(15,23,42,0.72)" stroke="#fbbf24" stroke-width="1.2"/>
                    <polygon points="0,-14 4,-2 0,-5 -4,-2" fill="#fbbf24"/>
                    <polygon points="0,14 4,2 0,5 -4,2" fill="#94a3b8"/>
                    <text x="0" y="-23" fill="#fde68a" font-size="9.5" font-weight="900" text-anchor="middle">N</text>
                  </g>
                  <!-- Pins Interativos das Localidades Bíblicas -->
                  ${map.pins.map((p) => {
                    const active = !customPlace && p.id === pin.id;
                    return `
                      <g class="atlas-pin ${active ? 'active' : ''}" data-atlas-pin="${esc(p.id)}" style="cursor:pointer;">
                        ${active ? `<circle cx="${p.x}" cy="${p.y}" r="18" fill="rgba(245,158,11,0.32)" stroke="#fbbf24" stroke-width="1.5"/>` : ''}
                        <circle cx="${p.x}" cy="${p.y}" r="${active ? 8.5 : 6.5}" fill="${active ? '#f59e0b' : '#ffffff'}" stroke="#0f172a" stroke-width="2.2"/>
                        <rect x="${p.x - 42}" y="${p.y - 29}" width="84" height="17" rx="5" fill="rgba(15,23,42,0.88)" stroke="${active ? '#fbbf24' : 'rgba(255,255,255,0.25)'}" stroke-width="1"/>
                        <text x="${p.x}" y="${p.y - 17}" fill="${active ? '#fde68a' : '#f8fafc'}" font-size="10.2" font-weight="800" text-anchor="middle">${esc(p.name.split(' (')[0].slice(0, 14))}</text>
                      </g>
                    `;
                  }).join('')}
                </svg>
              </div>
            </div>
          ` : `
            <div class="atlas-sat-wrap">
              ${navigator.onLine ? `
                <iframe class="atlas-sat-iframe" src="${osmUrl}" loading="lazy" title="Mapa Topográfico Real de ${esc(pin.name)}"></iframe>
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
            ${customPlace ? `<button class="btn btn-xs btn-outline" id="atlas-del-custom-btn" style="color:var(--danger);" title="Remover local salvo">🗑️</button>` : ''}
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
      atlasForceAiBtn.onclick = async () => {
        // Força busca IA direta mesmo se houver match parcial
        const qVal = (studyState.atlasQuery || '').trim();
        if (!qVal) return;
        const apiKey = host.getGeminiKey();
        if (!apiKey || !navigator.onLine) {
          host.showToast('Configure sua chave Gemini Pro online para localizar novos locais no GPS.', 'warning');
          return;
        }
        // Usa sufixo temporário para forçar busca IA caso haja match parcial
        const prevQ = studyState.atlasQuery;
        studyState.atlasSearching = true;
        renderAtlasView(container, host);
        const prompt = `Você é um Doutor em Geografia Bíblica, Cartografia Histórica e Arqueologia.
Localize geograficamente o local bíblico exato: "${qVal}".
Retorne ESTRITAMENTE um JSON válido com coordenadas GPS reais (lat, lng):
{
  "name": "Nome oficial bíblico em português",
  "original": "Nome original em Hebraico/Aramaico/Grego com transliteração",
  "etymology": "Etimologia ou significado do nome",
  "lat": 31.7767,
  "lng": 35.2345,
  "altitude": "Altitude aproximada e relevo",
  "region": "Região bíblica e país atual",
  "period": "Período bíblico principal",
  "summary": "Importância bíblica e principais acontecimentos neste local",
  "geography": "Geografia, clima, rotas antigas e topografia real",
  "archaeology": "Evidências arqueológicas confirmadas",
  "verses": ["Ref 1", "Ref 2", "Ref 3"],
  "relatedMapId": "jesus | jerusalem | paulo | crescente | exodo | reinos"
}`;
        try {
          const res = await host.callGeminiJson(prompt);
          if (res?.success && res?.data?.name) {
            const d = res.data;
            const place = {
              id: `custom-place-${Date.now()}`,
              name: String(d.name),
              original: String(d.original || d.name),
              etymology: String(d.etymology || 'Localidade Bíblica'),
              lat: Number.isFinite(Number(d.lat)) ? Number(d.lat) : 31.7767,
              lng: Number.isFinite(Number(d.lng)) ? Number(d.lng) : 35.2345,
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
            studyState.atlasQuery = '';
            host.showToast(`🗺️ "${place.name}" localizado no GPS real e salvo (+10 XP)!`, 'success');
          } else {
            studyState.atlasQuery = prevQ;
            host.showToast(`Não foi possível localizar "${qVal}".`, 'warning');
          }
        } catch (e) {
          studyState.atlasQuery = prevQ;
          host.showToast(`Erro na busca geográfica: ${e.message}`, 'error');
        } finally {
          studyState.atlasSearching = false;
          renderAtlasView(container, host);
        }
      };
    }

    container.querySelectorAll('[data-atlas-pick-match]').forEach((b) => {
      b.onclick = () => {
        const [type, mId, pId] = b.dataset.atlasPickMatch.split('|');
        if (type === 'custom') {
          studyState.atlasCustomPlaceId = pId;
          studyState.atlasViewMode = 'satellite';
        } else {
          studyState.atlasCustomPlaceId = null;
          studyState.atlasMapId = mId;
          studyState.atlasPinId = pId;
        }
        studyState.atlasQuery = '';
        renderAtlasView(container, host);
      };
    });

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
  // RENDERIZAÇÃO: 3. CONTEXTO BÍBLICO (MEDIDAS/MOEDAS, FESTAS & ARQUEOLOGIA)
  // =========================================================================
  async function renderContextView(container, host) {
    if (!_contextData) {
      container.innerHTML = `<div class="card" style="text-align:center;padding:28px;"><div class="spinner" style="margin:0 auto 10px;"></div><div style="font-size:13.5px;color:var(--text-muted);">Carregando Enciclopédia Contextual Bíblica...</div></div>`;
      await ensureContextLoaded();
    }

    const esc = host.esc;
    const measures = _contextData.measures || [];
    const feasts = _contextData.feasts || [];
    const archaeology = _contextData.archaeology || [];

    const activeMeasure = measures.find((m) => m.id === studyState.convUnitId) || measures[0];
    const qty = Math.max(0.1, Number(studyState.convQty || 1));
    const totalVal = activeMeasure ? Math.round(activeMeasure.valueMetric * qty * 100) / 100 : 0;

    container.innerHTML = `
      <div class="card study-hero-card">
        <div class="study-kicker">🏺 ENCICLOPÉDIA CONTEXTUAL DO PREGADOR • VOZ HUMANA HD</div>
        <h2 style="margin:4px 0 8px;font-size:19px;font-weight:900;">Medidas, Festas Bíblicas & Arqueologia</h2>
        <div class="lex-filter-row">
          <button class="chip ${studyState.contextTab === 'measures' ? 'active' : ''}" data-ctx-tab="measures">⚖️ Pesos, Medidas & Moedas</button>
          <button class="chip ${studyState.contextTab === 'feasts' ? 'active' : ''}" data-ctx-tab="feasts">📅 Festas Bíblicas (Moedim)</button>
          <button class="chip ${studyState.contextTab === 'archaeology' ? 'active' : ''}" data-ctx-tab="archaeology">🪨 Arqueologia Verificada</button>
        </div>
      </div>

      ${studyState.contextTab === 'measures' ? `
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
                ${measures.map((m) => `<option value="${esc(m.id)}" ${m.id === activeMeasure?.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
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

        <div class="lex-grid">
          ${measures.map((m) => `
            <article class="lex-card">
              <div class="lex-badges-row">
                <span class="tag tag-gold" style="font-size:11px;">${esc(m.category)}</span>
                <span class="tag tag-blue" style="font-size:11px;">${esc(m.original)}</span>
              </div>
              <div style="font-size:15.5px;font-weight:800;margin:6px 0 4px;">${esc(m.name)}</div>
              <div style="font-size:13px;font-weight:700;color:var(--green);margin-bottom:6px;">1 unidade ≈ ${m.valueMetric} ${esc(m.unit)}</div>
              <p class="lex-def">${esc(m.context)}</p>
              <div class="tags-row" style="margin-bottom:10px;">
                ${(m.verses || []).map((v) => `<span class="tag tag-blue" style="font-size:11px;">📖 ${esc(v)}</span>`).join('')}
              </div>
              <button class="btn btn-xs btn-outline" data-ctx-speak-measure="${esc(m.id)}">🔊 Ouvir Explicação</button>
            </article>
          `).join('')}
        </div>
      ` : studyState.contextTab === 'feasts' ? `
        <div class="lex-grid">
          ${feasts.map((f) => `
            <article class="lex-card">
              <div class="lex-badges-row">
                <span class="tag tag-gold" style="font-size:11px;">${esc(f.season)} • ${esc(f.month)}</span>
                <span class="lex-original-word" dir="rtl" style="font-size:18px;">${esc(f.hebrew)}</span>
              </div>
              <div style="font-size:16px;font-weight:900;margin:6px 0 4px;">${esc(f.name)}</div>
              <div style="font-size:12px;color:var(--primary);font-weight:700;margin-bottom:8px;">📖 ${esc(f.reference)}</div>
              <div class="lex-detail-item"><strong>🏛️ Significado Histórico (AT):</strong> ${esc(f.historicalMeaning)}</div>
              <div class="lex-detail-item lex-homiletic"><strong>✝️ Cumprimento Messiânico em Cristo:</strong> ${esc(f.messianicFulfillment)}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;">
                <button class="btn btn-xs btn-gold" data-ctx-speak-feast="${esc(f.id)}">🔊 Ouvir (Voz HD)</button>
                <button class="btn btn-xs btn-purple" data-ctx-ask-feast="${esc(f.id)}">🧠 Aprofundar IA</button>
              </div>
            </article>
          `).join('')}
        </div>
      ` : `
        <div class="lex-grid">
          ${archaeology.map((a) => `
            <article class="lex-card">
              <div class="lex-badges-row">
                <span class="tag tag-gold" style="font-size:11px;">🏺 ${esc(a.date)}</span>
                <span class="tag tag-blue" style="font-size:11px;">${esc(a.language)}</span>
              </div>
              <div style="font-size:16px;font-weight:900;margin:6px 0 2px;">${esc(a.name)}</div>
              <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">📍 ${esc(a.location)} • 📖 ${esc(a.reference)}</div>
              <p class="lex-def">${esc(a.significance)}</p>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;">
                <button class="btn btn-xs btn-gold" data-ctx-speak-arch="${esc(a.id)}">🔊 Ouvir (Voz HD)</button>
                <button class="btn btn-xs btn-purple" data-ctx-ask-arch="${esc(a.id)}">🧠 Estudar no Teólogo IA</button>
              </div>
            </article>
          `).join('')}
        </div>
      `}
    `;

    // Bind eventos de Contexto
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
        const m = measures.find((x) => x.id === b.dataset.ctxSpeakMeasure);
        if (!m) return;
        host.speakStudyAudio(`${m.name}. Uma unidade equivale aproximadamente a ${m.valueMetric} ${m.unit}. ${m.context}`, {
          mode: 'narration',
          key: `meas:${m.id}`,
          btnEl: b,
        });
      };
    });

    container.querySelectorAll('[data-ctx-speak-feast]').forEach((b) => {
      b.onclick = () => {
        const f = feasts.find((x) => x.id === b.dataset.ctxSpeakFeast);
        if (!f) return;
        host.speakStudyAudio(`${f.name}, celebrada em ${f.month}. Significado histórico: ${f.historicalMeaning} Cumprimento messiânico em Cristo: ${f.messianicFulfillment}`, {
          mode: 'narration',
          key: `feast:${f.id}`,
          btnEl: b,
        });
      };
    });

    container.querySelectorAll('[data-ctx-ask-feast]').forEach((b) => {
      b.onclick = () => {
        const f = feasts.find((x) => x.id === b.dataset.ctxAskFeast);
        if (!f) return;
        host.openTheologianWithPrompt(
          `Faça um estudo teológico aprofundado sobre a festa bíblica ${f.name} (${f.hebrew}, ${f.reference}): origem em Levítico 23, rituais no período do Segundo Templo, termos hebraicos-chave e cumprimento messiânico em Cristo com aplicação para a Igreja.`
        );
      };
    });

    container.querySelectorAll('[data-ctx-speak-arch]').forEach((b) => {
      b.onclick = () => {
        const a = archaeology.find((x) => x.id === b.dataset.ctxSpeakArch);
        if (!a) return;
        host.speakStudyAudio(`${a.name}, datada de ${a.date}, descoberta em ${a.location}. ${a.significance}`, {
          mode: 'narration',
          key: `arch:${a.id}`,
          btnEl: b,
        });
      };
    });

    container.querySelectorAll('[data-ctx-ask-arch]').forEach((b) => {
      b.onclick = () => {
        const a = archaeology.find((x) => x.id === b.dataset.ctxAskArch);
        if (!a) return;
        host.openTheologianWithPrompt(
          `Aja como um arqueólogo e exegeta bíblico: explique em detalhes o achado "${a.name}" (${a.date}, ${a.location}), seu texto/inscrição original, como ele confirma a historicidade de ${a.reference} e como usar essa evidência em uma pregação apologética.`
        );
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

