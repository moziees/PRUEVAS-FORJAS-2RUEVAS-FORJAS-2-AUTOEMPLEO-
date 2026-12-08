/* ===================================================================
   ULTRAFORGE · nlp.js — de frases en lenguaje natural a GameSpec
   Léxico ES/EN + extracción de cantidades, títulos, temas, entidades.
   =================================================================== */
(()=>{
  const __UF_FACTORY = function (W) {
  'use strict';
  const H = W.H, UF = W.UF;

  /* números en español/inglés */
  const NUMW = {
    un: 1, una: 1, uno: 1, a: 1, an: 1, one: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4,
    cinco: 5, five: 5, seis: 6, six: 6, siete: 7, seven: 7, ocho: 8, eight: 8, nueve: 9, nine: 9,
    diez: 10, ten: 10, once: 11, doce: 12, quince: 15, veinte: 20, veinticinco: 25, treinta: 30,
    cuarenta: 40, cincuenta: 50, sesenta: 60, ciento: 100, cien: 100, hundred: 100, mil: 1000,
    varios: 6, varias: 6, algunos: 5, algunas: 5, muchos: 14, muchas: 14, monton: 12, puñado: 5,
    par: 2, cientos: 60, bastantes: 9, pocos: 3, pocas: 3, some: 5, many: 14, few: 3, several: 6, lots: 14
  };
  const NUMRE = '(\\d{1,3}|' + Object.keys(NUMW).join('|') + ')';
  const num = s => (/^\d+$/.test(s) ? parseInt(s, 10) : (NUMW[s] || 1));

  /* ---------------- LÉXICOS ---------------- */
  const LEX = {
    mode: {
      fisica: ['angry birds', 'angrybirds', 'tirachinas', 'tirachina', 'honda', 'catapulta', 'fisica', 'físic', 'destruir estructuras', 'estructuras que', 'derrumb', 'lanzar bellotas', 'birds', 'slingshot', 'destru', 'apuntar y disparar'],
      fps: ['fps', 'doom', 'shoot', 'disparos', 'shooter', 'primera persona', 'first person', 'demonios', 'infierno', 'marines', 'pistola', 'escopeta', 'metralleta', 'arena de combate', 'blood', 'matamarcianos'],
      plataformas: ['mario', 'plataforma', 'platformer', 'saltar', 'salto', 'monedas', 'princesa', 'sonic', 'crash bandicoot', 'metroidvania', 'coleccion', 'recolect'],
      arena: ['arena', 'oleadas', 'hordas', 'wave', 'survival', 'supervivencia', 'zombies', 'horda'],
      carrera: ['carrera', 'racing', 'coches', 'carreras', 'circuito', 'karts', 'mario kart', 'conducir', 'velocidad', 'vueltas'],
      sandbox: ['sandbox', 'minecraft', 'explorar', 'mundo abierto', 'open world', 'libre', 'construir']
    },
    theme: {
      bosque: ['bosque', 'forest', 'selva', 'jungla', 'jungle', 'arboles', 'árboles', 'wood'],
      espacio: ['espacio', 'space', 'planeta', 'planet', 'galaxia', 'estelar', 'luna', 'moon', 'alien', 'nasa', 'asteroide', 'marte', 'mars'],
      castillo: ['castillo', 'castle', 'fortaleza', 'fortress', 'medieval', 'reino', 'kingdom', 'princesa', 'rey', 'king', 'dragon', 'caballero'],
      desierto: ['desierto', 'desert', 'arena', 'sand', 'piramide', 'pirámide', 'pyramid', 'egipto', 'egypt', 'duna', 'oasis', 'camello'],
      nieve: ['nieve', 'snow', 'hielo', 'ice', 'polar', 'arctico', 'ártico', 'antartida', 'glaciar', 'frio', 'frío', 'navidad', 'christmas', 'invierno', 'winter'],
      volcan: ['volcan', 'volcán', 'infierno', 'hell', 'lava', 'fuego', 'fire', 'demon', 'demonio', 'apocalipsis', 'magma', 'ardiente'],
      ciudad: ['ciudad', 'city', 'urbano', 'urban', 'edificios', 'buildings', 'calle', 'street', 'rascacielos', 'skyline', 'metropolis', 'traffic'],
      mar: ['isla', 'island', 'mar', 'sea', 'playa', 'beach', 'oceano', 'océano', 'ocean', 'pirata', 'pirate', 'barco', 'ship', 'tropical', 'palmera'],
      submarino: ['submarino', 'underwater', 'fondo del mar', 'arrecife', 'reef', 'peces', 'fish', 'oceano profundo', 'sirena', 'mermaid', 'atlantis', 'coral'],
      cueva: ['cueva', 'cave', 'caverna', 'mina', 'mine', 'subterraneo', 'subterráneo', 'underground', 'minerales', 'estalactita'],
      fabrica: ['fabrica', 'fábrica', 'factory', 'industrial', 'robot', 'robots', 'maquina', 'máquina', 'machine', 'sci-fi', 'scifi', 'futurista', 'future', 'laboratorio', 'lab', 'tecnologi'],
      dulce: ['dulce', 'candy', 'pastel', 'cake', 'chuche', 'golosina', 'azucar', 'azúcar', 'sugar', 'cartoon', 'kawaii', 'cute', 'lollipop', 'galleta'],
      halloween: ['halloween', 'miedo', 'terror', 'horror', 'fantasma', 'ghost', 'zombie', 'zombi', 'bruja', 'witch', 'calabaza', 'pumpkin', 'cementerio', 'graveyard', 'tumba', 'oscur', 'dark', 'spooky', 'noche'],
      neon: ['neon', 'neón', 'cyber', 'cyberpunk', 'tron', 'synthwave', 'retro future', 'vaporwave', 'hacker', 'matrix'],
      granja: ['granja', 'farm', 'campo', 'field', 'ardilla', 'ardillas', 'squirrel', 'pajaro', 'pájaros', 'birds', 'animales', 'animals', 'gallina', 'pollo', 'chicken', 'cerdo', 'pig', 'oveja', 'vaca', 'barn', 'granjero', 'huerto', 'jardin', 'jardín', 'pradera', 'meadow'],
      militar: ['militar', 'guerra', 'war', 'soldado', 'soldier', 'ejercito', 'ejército', 'army', 'combate', 'combat', 'trinchera', 'bunker', 'náutico', 'marine', 'call of duty', 'cod', 'battlefield', 'halo'],
      medieval: ['espada', 'sword', 'flecha', 'arrow', 'mago', 'wizard', 'hechicero', 'rey', 'reino', 'taberna', 'campesino', 'feudal', 'catapulta', 'calabozo', 'dungeon']
    },
    player: {
      heroe: ['heroe', 'héroe', 'hero', 'protagonista', 'personaje principal', 'mario', 'luigi', 'crash', 'spyro', 'plomero', 'fontanero'],
      soldado: ['soldado', 'soldier', 'marine', 'marines', 'militar', 'guerrero', 'warrior', 'comando', 'commando'],
      mago: ['mago', 'wizard', 'hechicero', 'hechicera', 'brujo', 'mage', 'sorcerer', 'bruja'],
      ninja: ['ninja', 'shinobi', 'asesino', 'assassin', 'sigilo', 'stealth'],
      robot: ['robot', 'androide', 'android', 'mecha', 'cyborg', 'maquina', 'drone'],
      ardilla: ['ardilla', 'ardillas', 'squirrel', 'chipmunk'],
      pajaro: ['pajaro', 'pájaro', 'birds', 'bird', 'angry bird', 'pajarito', 'ave', 'aguila', 'águila', 'halcon'],
      cerdo: ['cerdo', 'cerdos', 'pig', 'porky', 'puerco', 'jabali', 'jabalí'],
      gato: ['gato', 'gata', 'cat', 'kitten', 'gatito', 'felino'],
      perro: ['perro', 'dog', 'cachorro', 'puppy', 'can'],
      dragon: ['dragon', 'dragón', 'drake', 'wyvern'],
      alien: ['alien', 'alienigena', 'alienígena', 'extraterrestre', 'et', 'marciano', 'martian', 'xenomorfo'],
      caballero: ['caballero', 'knight', 'paladin', 'paladín', 'templario'],
      coche: ['coche', 'car', 'carro', 'auto', 'vehiculo', 'vehículo', 'kart', 'moto', 'camion', 'camión'],
      nave: ['nave', 'ship', 'spaceship', 'caza', 'fighter', 'starship', 'ovni', 'ufo'],
      fantasma: ['fantasma', 'ghost', 'espiritu', 'espíritu', 'boo', 'specter'],
      mono: ['mono', 'monkeys', 'ape', 'gorila', 'gorilla', 'chimpancé', 'simio'],
      bola: ['bola', 'ball', 'pelota', 'esfera']
    },
    enemy: {
      slime: ['slime', 'limo', 'moco', 'blob', 'gelatina', 'goo'],
      goblin: ['goblin', 'goblins', 'trasgo', 'duende', 'elfo malvado', 'orc', 'orco', 'orcos'],
      dragon: ['dragon', 'dragón', 'dragones', 'wyvern'],
      robot: ['robot', 'robots', 'androide', 'mecha', 'drone', 'drones', 'maquina', 'cyborg'],
      fantasma: ['fantasma', 'fantasmas', 'ghost', 'ghosts', 'espiritu', 'boo'],
      zombie: ['zombie', 'zombies', 'zombi', 'zombis', 'muertos vivientes', 'undead'],
      demonio: ['demonio', 'demonios', 'demon', 'demons', 'diablo', 'devil', 'bestia'],
      imp: ['imp', 'imps', 'duendecillo', 'diablillo', 'minion', 'esbirro'],
      caco: ['cacodemonio', 'caco', 'cabeza voladora', 'ojo volador'],
      soldado: ['soldado enemigo', 'soldados', 'soldier', 'soldiers', 'enemigos armados', 'guardia', 'guards', 'nazis', 'terrorista'],
      cerdo: ['cerdo', 'cerdos', 'pig', 'pigs', 'porky', 'puercos', 'jabali'],
      pajaro: ['pajaro enemigo', 'pajaros enemigos', 'birds enemigos'],
      ardilla: ['ardilla', 'ardillas', 'squirrel', 'squirrels'],
      murcielago: ['murcielago', 'murciélago', 'bat', 'bats', 'murcielagos'],
      arana: ['araña', 'arana', 'spider', 'spiders', 'tarantula', 'arácnido'],
      lobo: ['lobo', 'wolf', 'wolves', 'lobos', 'perro salvaje', 'coyote', 'coyote', 'zorro', 'fox'],
      jefe: ['jefe', 'jefes', 'boss', 'jefe final', 'final boss', 'jefazo', 'big boss'],
      torreta: ['torreta', 'turret', 'torretas', 'cañon automático', 'gun emplacement'],
      bomba: ['bomba', 'bomb', 'bombas', 'explosivo', 'tnt', 'mina'],
      cangrejo: ['cangrejo', 'crab', 'crabs', 'cangrejos'],
      calabaza: ['calabaza', 'pumpkin', 'calabazas', 'jack o lantern']
    },
    weapon: {
      bellota: ['bellota', 'bellotas', 'acorn', 'acorns', 'tirachinas', 'tirachina', 'slingshot', 'honda'],
      piedra: ['piedra', 'piedras', 'stone', 'stones', 'roca', 'rock', 'catapulta'],
      huevo: ['huevo', 'huevos', 'egg', 'eggs', 'lanza huevos', 'lanzahuevos'],
      bala: ['pistola', 'pistol', 'gun', 'arma', 'rifle', 'disparo', 'shoot', 'metralleta', 'submachine'],
      escopeta: ['escopeta', 'shotgun', 'super escopeta', 'recortada'],
      plasma: ['plasma', 'laser', 'láser', 'blaster', 'energia', 'energía', 'rayo laser'],
      cohete: ['cohete', 'rocket', 'lanzacohetes', 'rpg', 'misil', 'missile', 'explosivo'],
      motosierra: ['motosierra', 'chainsaw', 'sierra'],
      punos: ['puño', 'puños', 'fist', 'fists', 'manos', 'melee', 'cuerpo a cuerpo', 'espada', 'sword', 'katana', 'hacha', 'axe'],
      varita: ['varita', 'wand', 'magia', 'magic', 'hechizo', 'spell', 'poder', 'power'],
      arco: ['arco', 'bow', 'flecha', 'arrow', 'flechas', 'arrows', 'ballesta', 'crossbow'],
      rayo: ['rayo', 'lightning', 'relampago', 'relámpago', 'electricidad', 'thunder']
    },
    collectible: {
      moneda: ['moneda', 'monedas', 'coin', 'coins', 'oro', 'gold', 'doblones', 'tesoro'],
      gema: ['gema', 'gemas', 'gem', 'gems', 'diamante', 'diamond', 'cristal', 'crystal', 'joya'],
      estrella: ['estrella', 'estrellas', 'star', 'stars', 'power star'],
      corazon: ['corazon', 'corazón', 'heart', 'hearts', 'vida', 'vidas', 'health', 'salud'],
      llave: ['llave', 'key', 'keys', 'llaves'],
      bellota: ['bellota', 'bellotas', 'acorn', 'acorns'],
      manzana: ['manzana', 'apple', 'apples', 'manzanas', 'fruta', 'fruit'],
      seta: ['seta', 'mushroom', 'champiñon', 'champiñón', 'hongo', 'super mushroom'],
      bateria: ['bateria', 'batería', 'battery', 'pila', 'energia', 'power cell', 'celula'],
      calavera: ['calavera', 'skull', 'skulls', 'calaveras', 'craneo'],
      anillo: ['anillo', 'ring', 'rings', 'anillos'],
      pescado: ['pescado', 'fish', 'pez', 'peces', 'sushi']
    },
    hazard: {
      pinchos: ['pincho', 'pinchos', 'spike', 'spikes', 'pua', 'púas', 'espinas', 'trampas', 'trampas de pinchos'],
      lava: ['lava', 'magma', 'lava ardiente', 'volcan activo'],
      fuego: ['fuego', 'fire', 'llama', 'llamas', 'flames', 'antorcha', 'incendio'],
      agua: ['agua', 'water', 'rio', 'río', 'river', 'lago', 'lake', 'pantano', 'swamp', 'profunda'],
      sierra: ['sierra', 'saw', 'sierras', 'cuchilla', 'blade', 'engranaje', 'gear'],
      rayo: ['descarga', 'zap', 'rayos', 'lightning', 'electrico', 'eléctrico'],
      veneno: ['veneno', 'poison', 'acido', 'ácido', 'acid', 'toxico', 'tóxico', 'goo', 'radiacion', 'radiación'],
      vacio: ['vacio', 'vacío', 'void', 'abismo', 'abyss', 'pozo', 'pit', 'caer al vacio', 'precipicio', 'cliff']
    },
    structure: {
      torre: ['torre', 'tower', 'towers', 'torres'],
      muro: ['muro', 'wall', 'walls', 'muros', 'muralla', 'pared', 'valla', 'fence'],
      castillo: ['castillo', 'castle', 'ciudadela', 'palacio', 'palace'],
      casa: ['casa', 'house', 'casas', 'houses', 'choza', 'cabana', 'cabaña', 'chozas', 'hogar', 'home'],
      piramide: ['piramide', 'pirámide', 'pyramid', 'pyramids', 'piramides'],
      puente: ['puente', 'bridge', 'bridges', 'puentes'],
      templo: ['templo', 'temple', 'temples', 'ruinas', 'ruins', 'columnas', 'columns'],
      choza: ['choza', 'hut', 'chozas', 'tienda', 'tent', 'campamento', 'camp'],
      fabrica: ['fabrica', 'fábrica', 'factory', 'nave industrial', 'planta'],
      nido: ['nido', 'nest', 'nidos', 'nests', 'madriguera', 'burrow'],
      montana: ['montaña', 'montana', 'mountain', 'montañas', 'colina', 'hill', 'hills', 'acantilado', 'cliff'],
      fortaleza: ['fortaleza', 'fortress', 'fuerte', 'stronghold', 'bastion', 'bastión'],
      rascacielos: ['rascacielos', 'skyscraper', 'skyscrapers', 'edificio alto', 'torre alta'],
      aleatorio: ['estructuras', 'estructura', 'structure', 'structures', 'construccion', 'construcción', 'edificacion', 'edificios', 'bloques apilados', 'random', 'aleatorio', 'aleatoria']
    },
    goal: {
      puerta: ['puerta', 'door', 'salida', 'exit', 'portal de salida'],
      bandera: ['bandera', 'flag', 'meta', 'finish', 'goal', 'linea de meta', 'checkpoint final'],
      portal: ['portal', 'portales', 'teletransport', 'warp'],
      castillo: ['rescatar', 'rescue', 'princesa', 'princess', 'llegar al castillo'],
      estrella: ['estrella gigante', 'power star', 'gran estrella'],
      nave: ['nave', 'ship', 'escapar en nave', 'launch'],
      jefe: ['jefe final', 'final boss', 'derrotar al jefe', 'matar al jefe', 'boss fight', 'vencer al jefe'],
      destruir: ['destruir todo', 'destruir todas', 'arrasar', 'demoler', 'derribar todas', 'eliminar a todos', 'destroy everything']
    },
    prop: {
      tree: ['arbol', 'árbol', 'arboles', 'árboles', 'tree', 'trees', 'bosque'],
      pine: ['pino', 'pinos', 'pine', 'abeto'],
      bush: ['arbusto', 'arbustos', 'bush', 'matojos', 'hierba alta'],
      rock: ['roca', 'rocas', 'rock', 'rocks', 'piedra', 'piedras', 'boulder'],
      flower: ['flor', 'flores', 'flower', 'flowers', 'jardin', 'jardín'],
      mushroom: ['seta', 'setas', 'mushroom', 'hongo', 'hongos'],
      crystal: ['cristal', 'cristales', 'crystal', 'crystals', 'gema', 'mineral'],
      cactus: ['cactus', 'cacti'],
      palm: ['palmera', 'palmeras', 'palm', 'palms', 'cocotero'],
      coral: ['coral', 'corales', 'anemona', 'algas', 'seaweed'],
      building: ['edificio', 'edificios', 'building', 'buildings', 'casa', 'casas'],
      tower: ['torre', 'torres', 'tower', 'towers'],
      ruin: ['ruina', 'ruinas', 'ruin', 'ruins', 'columna', 'columnas'],
      fence: ['valla', 'vallas', 'fence', 'cerca'],
      crate: ['caja', 'cajas', 'crate', 'box', 'boxes', 'barril', 'barrel', 'barriles'],
      torch: ['antorcha', 'antorchas', 'torch', 'farola', 'lampara', 'lámpara', 'lamp'],
      skull: ['calavera', 'calaveras', 'skull', 'huesos', 'bones'],
      tomb: ['tumba', 'tumbas', 'tomb', 'lapida', 'lápida', 'cementerio'],
      pumpkin: ['calabaza', 'calabazas', 'pumpkin'],
      cloud: ['nube', 'nubes', 'cloud', 'clouds'],
      star_prop: ['estrella decorativa'],
      antenna: ['antena', 'antenas', 'antenna', 'radar', 'parabolica', 'parabólica'],
      meteor: ['meteorito', 'meteoritos', 'meteor', 'asteroide', 'asteroides'],
      candy: ['caramelo', 'caramelos', 'candy', 'chuche', 'chuches', 'gominola'],
      lollipop: ['piruleta', 'piruletas', 'lollipop'],
      hay: ['paca', 'pacas', 'heno', 'hay', 'paja'],
      barn: ['granero', 'barn', 'establo'],
      sandbag: ['saco de arena', 'sacos', 'sandbag', 'trincheras'],
      pipe: ['tuberia', 'tubería', 'pipe', 'pipes', 'tuberias'],
      boat: ['barco', 'boat', 'bote', 'ship', 'navio', 'navío'],
      snowman: ['muñeco de nieve', 'snowman'],
      tree_dead: ['arbol muerto', 'árbol muerto', 'arboles secos', 'dead tree'],
      crow: ['cuervo', 'cuervos', 'crow', 'crows'],
      hologram: ['holograma', 'hologram', 'pantalla'],
      neon_tower: ['torre neon', 'torre neón', 'neon tower'],
      gear: ['engranaje', 'engranajes', 'gear', 'gears'],
      car: ['coche', 'coches', 'car', 'cars'],
      spike: ['pinchos decorativos'],
      lava_fountain: ['fuente de lava'],
      stalactite: ['estalactita', 'estalactitas', 'estalagmita'],
      seaweed: ['algas', 'seaweed'],
      bubble: ['burbuja', 'burbujas', 'bubble', 'bubbles'],
      banner: ['banderin', 'banderín', 'banner', 'estandarte', 'banderas']
    },
    musicStyle: {
      aventura: ['musica de aventura', 'música de aventura', 'adventure music', 'aventurera'],
      epica: ['epica', 'épica', 'epic', 'heroica', 'heroic', 'orquestal', 'orchestral'],
      tensa: ['tensa', 'tense', 'miedo', 'terror', 'horror', 'oscura', 'dark', 'siniestra', 'inquietante'],
      relajante: ['relajante', 'relaxing', 'chill', 'tranquila', 'calm', 'ambient', 'suave', 'zen'],
      divertida: ['divertida', 'fun', 'alegre', 'happy', 'chiptune', '8 bits', '8bits', 'juguetona', 'fiesta', 'party'],
      medieval: ['medieval', 'folk', 'taberna', 'tavern', 'bard', 'bardo', 'laud', 'laúd'],
      industrial: ['industrial', 'techno', 'electro', 'electronica', 'electrónica', 'edm', 'synthwave', 'dubstep'],
      urbana: ['urbana', 'hip hop', 'hiphop', 'rap', 'lo-fi', 'lofi', 'jazz', 'funk'],
      doom: ['doom metal', 'metal', 'heavy', 'rock duro', 'guitarra electrica', 'brutal']
    }
  };

  const DIFF = [
    { r: /(muy|super|súper) facil|muy fácil|facilísimo|very easy|para niños|for kids|infantil/i, v: 0.4 },
    { r: /facil|fácil|easy|sencillo|simple/i, v: 0.7 },
    { r: /dificil|difícil|hard|complicado|complex|complejo/i, v: 1.6 },
    { r: /muy dificil|muy difícil|extremo|extreme|imposible|brutal|nightmare|pesadilla/i, v: 2.2 }
  ];

  const ESCAPE = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  /* Coincidencia con fronteras de palabra (evita que "punos" salte dentro de
     "plasma y lanzacohetes") y tolerante a plurales. */
  function termRe(term, suffix) {
    return new RegExp('(^|[^a-z0-9áéíóúñü])' + ESCAPE(term.toLowerCase()) + (suffix || 's?') + '([^a-z0-9áéíóúñü]|$)', 'i');
  }
  /* Coincidencia con fronteras de palabra (evita que "punos" salte dentro de
     "plasma y lanzacohetes") y tolerante a plurales. */
  function termRe(term) {
    return new RegExp('(^|[^a-z0-9\u00e1\u00e9\u00ed\u00f3\u00fa\u00f1\u00fc])' + ESCAPE(term.toLowerCase()) + 's?([^a-z0-9\u00e1\u00e9\u00ed\u00f3\u00fa\u00f1\u00fc]|$)', 'i');
  }
  function findAny(text, dict) {
    /* gana el término que aparece ANTES en la frase (el usuario suele poner
       primero la ambientación); desempata el término más largo.
       Extra: "reino de HIELO" → el modificador tras "de/del" manda. */
    let best = null, bestPos = 1e9, bestLen = 0;
    for (const key in dict) for (const term of dict[key]) {
      const m = text.match(termRe(term));
      if (!m) continue;
      let pos = m.index + (m[1] ? m[1].length : 0);
      const before = text.slice(0, pos);
      if (/(?:^|[^\w])(?:de|del)\s+$/i.test(before)) pos -= 20;
      if (pos < bestPos - 1 || (Math.abs(pos - bestPos) <= 1 && term.length > bestLen)) {
        best = key; bestPos = pos; bestLen = term.length;
      }
    }
    return best;
  }
  function findAll(text, dict) {
    const out = [];
    for (const key in dict) for (const term of dict[key]) if (termRe(term).test(text)) { out.push(key); break; }
    return out;
  }
  /* cuenta + entidad: "tres torres", "20 monedas" */
  function countOf(text, dict) {
    const res = {};
    for (const key in dict) for (const term of dict[key]) {
      const re = new RegExp(NUMRE + '\\s+(?:de\\s+)?' + ESCAPE(term.toLowerCase()) + 's?([^a-z0-9\u00e1\u00e9\u00ed\u00f3\u00fa\u00f1\u00fc]|$)', 'i');
      const m = text.match(re);
      if (m) { res[key] = (res[key] || 0) + num(m[1].toLowerCase()); break; }
    }
    return res;
  }
  /* acceso seguro a catálogos */
  const label = (dict, id, fb) => (dict && dict[id] && dict[id].label) || fb || id || '?';

  /* ---------------- PARSER PRINCIPAL ---------------- */
  function parse(text) {
    text = String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
    const exp = [];
    const raw = String(text);
    const say = (icon, msg, conf) => exp.push({ icon, msg, conf: conf === undefined ? 0.8 : conf });

    /* --- título --- */
    let title = null;
    const tm = raw.match(/["«“]([^"»”]{3,50})["»”]/i) || raw.match(/(?:se llama|llamado|llamada|titulado|titulada|named|called|title)\s+[:\-]?\s*([^,.;\n]{3,50})/i);
    if (tm) { title = tm[1].trim().replace(/\.$/, ''); say('🏷️', 'Título detectado: «' + title + '»', 0.95); }

    /* --- modo --- */
    const modeHits = {};
    for (const m in LEX.mode) {
      let score = 0;
      LEX.mode[m].forEach(t => { if (text.indexOf(t.toLowerCase()) >= 0) score += t.length; });
      if (score) modeHits[m] = score;
    }
    let mode = 'plataformas';
    const msort = Object.entries(modeHits).sort((a, b) => b[1] - a[1]);
    if (msort.length) { mode = msort[0][0]; say('🎮', 'Modo de juego: ' + label(UF.MODES, mode), 0.9); }
    else say('🎮', 'No detecto un modo claro → uso Plataformas 3D (el más versátil)', 0.35);

    /* --- tema --- */
    let theme = findAny(text, LEX.theme);
    const themeAll = findAll(text, LEX.theme);
    if (mode === 'fisica' && !theme) theme = 'granja';
    if (mode === 'fps' && !theme) theme = /demon|infierno|hell|doom/.test(text) ? 'volcan' : 'militar';
    if (!theme) theme = 'bosque';
    say('🌄', 'Ambientación: ' + label(UF.THEMES, theme) + (themeAll.length > 1 ? ' (también encajaban: ' + themeAll.slice(1, 3).map(t => label(UF.THEMES, t)).join(', ') + ')' : ''), themeAll.length ? 0.85 : 0.4);

    /* --- jugador --- */
    let player = null;
    const pm = text.match(/(?:juegas con|juegas como|eres|controlas|el protagonista es|la protagonista es|protagonista|play as|you are|player is|mi personaje es)\s+(?:un|una|el|la|los|las|a|an|the)?\s*([a-zñ ]{3,26})/);
    if (pm) {
      const cand = findAny(pm[1], LEX.player);
      if (cand) player = cand;
    }
    if (!player) {
      const all = findAll(text, LEX.player).filter(k => UF.PLAYERS[k]);
      if (all.length) player = all[0];
    }
    if (!player) player = mode === 'fps' ? 'soldado' : mode === 'fisica' ? 'pajaro' : 'heroe';
    say('🧍', 'Protagonista: ' + label(UF.PLAYERS, player), player ? 0.8 : 0.45);

    /* --- enemigos / objetivos --- */
    const enemyCounts = countOf(text, LEX.enemy);
    const enemyAll = findAll(text, LEX.enemy).filter(k => UF.ENEMIES[k]);
    /* "un dragón jefe" → el dragón ES el jefe; no duplicar un enemigo 'jefe' */
    let bossOf = null;
    const bossPhrase = text.match(/([a-záéíóúüñ]{3,14})\s+jef(?:e|es)(?:\s+final)?/i) || text.match(/\bboss\s+([a-z]{3,14})/i);
    if (bossPhrase) {
      const cand = findAll(bossPhrase[1], LEX.enemy).filter(k => UF.ENEMIES[k] && k !== 'jefe')[0];
      if (cand && enemyAll.indexOf(cand) >= 0) bossOf = cand;
    }
    if (bossOf) {
      const totalJefe = (text.match(/jef(?:e|es)|boss/gi) || []).length;
      if (totalJefe <= 1) { const i = enemyAll.indexOf('jefe'); if (i >= 0) enemyAll.splice(i, 1); }
    }
    let enemies = [];
    enemyAll.forEach(e => {
      const def = UF.ENEMIES[e]; if (!def) return;
      const isBoss = e === bossOf;
      enemies.push({
        type: e,
        count: isBoss ? (enemyCounts[e] || 1) : (enemyCounts[e] || (mode === 'fps' ? 8 : mode === 'fisica' ? 3 : 5)),
        ai: isBoss ? 'boss' : def.ai, level: 1
      });
    });
    if (bossOf) say('👑', 'JEFE FINAL: ' + label(UF.ENEMIES, bossOf) + ' (IA de jefe)', 0.95);

    /* --- amigos / defender (modo física) --- */
    /* acepta ambos órdenes: "defender a los pájaros" y "pájaros que defender" */
    const friends = [];
    const DEFV = '(?:defender|defiendes|defend|proteger|proteges|protect|salvar|salvas|save|cuidar|guard)';
    const DESV = '(?:destruir|destruyes|derribar|derribas|demoler|romper|destroy|demolish|knock ?down|smash|apuntar y disparar a|disparar a|disparas a)';
    const grab = verbRe => {
      const pre = [], post = [];
      let m;
      const rePre = new RegExp('([a-záéíóúüñ ,]{3,40})\\s+que\\s+(?:hay\\s+que\\s+)?' + verbRe, 'gi');
      while ((m = rePre.exec(text))) pre.push(m[1]);
      const rePost = new RegExp(verbRe + '\\s+(?:a\\s+)?(?:los|las|the|un|una|a|an)?\\s*([a-záéíóúüñ ,]{3,50})', 'gi');
      while ((m = rePost.exec(text))) post.push(m[1]);
      return pre.length ? pre : post;
    };
    grab(DEFV).forEach(ch => {
      findAll(ch, LEX.player).filter(k => UF.PLAYERS[k]).forEach(f => { if (friends.indexOf(f) < 0) friends.push(f); });
      findAll(ch, LEX.enemy).filter(k => UF.ENEMIES[k]).forEach(f => { if (friends.indexOf(f) < 0) friends.push(f); });
    });
    if (friends.length) say('🛡️', 'Hay que DEFENDER a: ' + friends.map(f => label(UF.PLAYERS, f, label(UF.ENEMIES, f))).join(', '), 0.9);
    /* lo que hay que destruir */
    const destroyTargets = [];
    grab(DESV).forEach(ch => {
      findAll(ch, LEX.enemy).filter(k => UF.ENEMIES[k]).forEach(e => { if (destroyTargets.indexOf(e) < 0) destroyTargets.push(e); });
      findAll(ch, LEX.structure).filter(k => UF.STRUCTURES[k]).forEach(e => { if (destroyTargets.indexOf(e) < 0) destroyTargets.push(e); });
      if (/animal|animales|birds|pajaro|pájaros|ardilla|cerdo/.test(ch)) say('🎯', 'Objetivo: derribar animales/criaturas', 0.9);
    });
    if (destroyTargets.length) say('💥', 'Objetivos a destruir: ' + destroyTargets.map(t => label(UF.ENEMIES, t, label(UF.STRUCTURES, t))).join(', '), 0.88);

    /* modo física: los "enemigos detectados" son objetivos; los amigos se defienden */
    if (mode === 'fisica') {
      /* la especie del jugador es aliada, nunca objetivo */
      enemies = enemies.filter(e => e.type !== player);
      destroyTargets.filter(t => UF.ENEMIES[t] && !enemies.some(e => e.type === t))
        .forEach(t => enemies.push({ type: t, count: enemyCounts[t] || 3, ai: 'static', level: 1 }));
      if (!enemies.length) {
        const tgt = destroyTargets.filter(t => UF.ENEMIES[t]);
        if (tgt.length) tgt.forEach(t => enemies.push({ type: t, count: enemyCounts[t] || 3, ai: 'static', level: 1 }));
        else enemies.push({ type: 'cerdo', count: 3, ai: 'static', level: 1 });
      }
      if (!friends.length) friends.push(player);
    } else if (!enemies.length) {
      const def = mode === 'fps' ? 'imp' : theme === 'halloween' ? 'zombie' : theme === 'volcan' ? 'demonio' : 'slime';
      enemies.push({ type: def, count: mode === 'fps' ? 10 : 5, ai: UF.ENEMIES[def].ai, level: 1 });
      say('👾', 'No citaste enemigos → añado ' + label(UF.ENEMIES, def) + ' x' + (mode === 'fps' ? 10 : 5) + ' acorde al tema', 0.4);
    } else {
      say('👾', 'Enemigos: ' + enemies.map(e => label(UF.ENEMIES, e.type) + ' ×' + e.count).join(', '), 0.9);
    }

    /* --- armas / proyectiles --- */
    const wAll = findAll(text, LEX.weapon).filter(k => UF.WEAPONS[k]);
    let weapons = [];
    if (mode === 'fisica') {
      const w = wAll[0] || 'bellota';
      weapons = [{ id: w }];
      say('🏹', 'Proyectil del tirachinas: ' + label(UF.WEAPONS, w), 0.88);
    } else if (mode === 'fps') {
      weapons = (wAll.length ? wAll : ['bala', 'escopeta']).slice(0, 4).map(id => ({ id }));
      if (weapons.length < 2) weapons.push({ id: 'plasma' });
      if (!weapons.some(w => w.id === 'motosierra' || w.id === 'punos')) weapons.unshift({ id: 'punos' });
      say('🔫', 'Arsenal: ' + weapons.map(w => label(UF.WEAPONS, w.id)).join(', '), 0.85);
    } else {
      weapons = (wAll.length ? wAll : []).map(id => ({ id }));
      if (weapons.length) say('⚔️', 'Arma: ' + weapons.map(w => label(UF.WEAPONS, w.id)).join(', '), 0.85);
    }

    /* --- estructuras --- */
    const sAll = findAll(text, LEX.structure).filter(s => s !== 'aleatorio' && UF.STRUCTURES[s]);
    const sCounts = countOf(text, LEX.structure);
    let structures = [];
    const materials = { madera: 'wood', wood: 'wood', piedra: 'stone', stone: 'stone', hielo: 'ice', ice: 'ice', cristal: 'glass', glass: 'glass', vidrio: 'glass', metal: 'metal', ladrillo: 'brick', brick: 'brick', arena: 'sand', sand: 'sand', marmol: 'marble', mármol: 'marble', oro: 'gold', gold: 'gold', diamante: 'crystal' };
    let material = null;
    for (const k in materials) if (new RegExp('(^|[^a-z])' + ESCAPE(k)).test(text)) { material = materials[k]; break; }
    if (mode === 'fisica') {
      if (!sAll.length) sAll.push('torre', 'muro');
      let x = 26;
      sAll.slice(0, 4).forEach(s => {
        structures.push({ type: s, count: sCounts[s] || 1, material: material || 'mixed', destructible: true, x: x, z: 0 });
        x += ((UF.STRUCTURES[s] || {}).w || 5) + 7;
      });
      say('🏗️', 'Estructuras destructibles: ' + sAll.map(s => label(UF.STRUCTURES, s)).join(', ') + (material ? ' de ' + label(UF.BLOCKS, material) : ''), 0.9);
    } else if (sAll.length) {
      sAll.slice(0, 4).forEach((s, i) => structures.push({ type: s, count: sCounts[s] || 1, material: material || 'stone', destructible: false, x: 20 + i * 16, z: -6 + (i % 2) * 12 }));
      say('🏗️', 'Estructuras del nivel: ' + sAll.map(s => label(UF.STRUCTURES, s)).join(', '), 0.85);
    }

    /* --- coleccionables --- */
    const cCounts = countOf(text, LEX.collectible);
    const cAll = findAll(text, LEX.collectible).filter(k => UF.COLLECTIBLES[k]);
    let collectibles = [];
    if (cAll.length) {
      cAll.forEach(c => collectibles.push({ type: c, count: cCounts[c] || (mode === 'fps' ? 12 : 20), scatter: 'path' }));
      say('✨', 'Coleccionables: ' + collectibles.map(c => label(UF.COLLECTIBLES, c.type) + ' ×' + c.count).join(', '), 0.9);
    } else {
      const defCoin = (mode === 'arena' || mode === 'fps') ? 0 : (mode === 'fisica' ? 0 : 24);
      collectibles = [{ type: mode === 'fisica' ? 'bellota' : 'moneda', count: defCoin, scatter: 'path' }];
      if (collectibles[0].count) say('✨', 'Añado ' + UF.COLLECTIBLES[collectibles[0].type].label + ' ×24 como objetivo secundario', 0.4);
    }

    /* --- peligros --- */
    const hCounts = countOf(text, LEX.hazard);
    const hAll = findAll(text, LEX.hazard).filter(k => UF.HAZARDS[k]);
    let hazards = [];
    if (hAll.length) {
      hAll.forEach(h => hazards.push({ type: h, count: hCounts[h] || 6, scatter: 'path' }));
      say('☠️', 'Peligros: ' + hazards.map(h => label(UF.HAZARDS, h.type) + ' ×' + h.count).join(', '), 0.9);
    } else if (mode === 'plataformas' || mode === 'arena') {
      hazards = [{ type: theme === 'volcan' ? 'lava' : 'pinchos', count: 6, scatter: 'path' }];
      say('☠️', 'Coloco ' + UF.HAZARDS[hazards[0].type].label + ' por el camino', 0.4);
    }

    /* --- decorado --- */
    const props = findAll(text, LEX.prop);
    const themeProps = UF.THEMES[theme].props.slice(0, 4);
    const propKinds = H.uniq(props.concat(themeProps)).slice(0, 8);
    say('🌿', 'Decorado: ' + propKinds.join(', '), props.length ? 0.8 : 0.5);

    /* --- meta --- */
    let goalType = findAny(text, LEX.goal);
    if (!goalType) {
      if (mode === 'fisica') goalType = 'destruir';
      else if (/rescat|princesa|princess/.test(text)) goalType = 'castillo';
      else if (mode === 'fps') goalType = 'jefe';
      else goalType = /espacio|space|nave|ship/.test(text) ? 'nave' : 'puerta';
    }
    say('🏁', 'Objetivo final: ' + label(UF.GOALS, goalType), goalType ? 0.8 : 0.45);

    /* --- dificultad --- */
    let difficulty = 1;
    DIFF.forEach(d => { if (d.r.test(text)) { difficulty = d.v; say('⚖️', 'Dificultad ajustada a ' + d.v.toFixed(1) + '×', 0.85); } });

    /* --- música --- */
    let style = findAny(text, LEX.musicStyle);
    if (!style) style = UF.THEMES[theme].music;
    const bpmM = text.match(/(\d{2,3})\s*bpm/);
    const mus = UF.MUSIC_STYLES[style];
    say('🎵', 'Banda sonora: ' + mus.label + ' · ' + (bpmM ? bpmM[1] : mus.bpm) + ' BPM · tono ' + H.NOTES[mus.key % 12] + ' ' + mus.scale, style ? 0.85 : 0.6);

    /* --- mundo --- */
    const sizeM = text.match(/(?:mundo|mapa|nivel|world|level|map)\s+(?:de\s+)?(\d{2,4})/);
    const lvlM = text.match(/(\d{1,2})\s+(?:niveles|levels|fases|mundos)/);
    const seedM = text.match(/(?:semilla|seed)\s+(\d{1,9})/);
    const grande = /mundo (?:grande|enorme|amplio|extenso)|huge world|large world/.test(text);
    const abierto = /mundo abierto|open world|sin l[ií]mites|sin muros|explorar (?:libremente|todo|sin parar)|sandbox/.test(text);
    const worldSize = sizeM ? H.clamp(parseInt(sizeM[1], 10), 40, UF.LIMITS.sizeMax)
      : grande ? 500 : (mode === 'fisica' ? 90 : mode === 'fps' ? 90 : 130);
    const levels = lvlM ? H.clamp(parseInt(lvlM[1], 10), 1, 12) : 1;
    if (lvlM) say('📈', levels + ' niveles progresivos', 0.9);
    if (abierto) say('🌍', 'Mundo abierto: ' + worldSize + ' m jugables y ' + Math.round(worldSize * UF.LIMITS.openFactor) + ' m de terreno, sin muros y con la niebla cerrando el horizonte', 0.9);

    /* --- intro --- */
    const introStyle = /cinematic|pelicula|película|epic|intro larga/.test(text) ? 'cinematic' : /rapid|fast|sin intro|no intro/.test(text) ? 'none' : 'logo';

    /* --- autor --- */
    const am = raw.match(/(?:por|creado por|de|by)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,20})(?:\s|$|,|\.)/);
    const author = am ? am[1] : 'Tú';

    /* --- nombre por defecto --- */
    if (!title) {
      const clean = t => String(t).replace(/^[^A-Za-z0-9\u00c1-\u00d1\u00e1-\u00f1]+/, '').replace(/\s*3D$/i, '').trim();
      const pn = clean(label(UF.PLAYERS, player, 'Ultra'));
      const mn = clean(label(UF.MODES, mode, 'Aventura'));
      const th = clean(label(UF.THEMES, theme, ''));
      title = pn + (th && th.toLowerCase() !== pn.toLowerCase() ? ' en ' + th.charAt(0).toLowerCase() + th.slice(1) : '') + ' \u00b7 ' + mn + ' 3D';
    }

    const spec = UF.defaultSpec({
      meta: { name: title, author: author, genre: label(UF.MODES, mode).replace(/^[^\w]+\s*/, ''), desc: raw.slice(0, 240), created: Date.now() },
      mode: mode,
      theme: theme,
      world: { size: worldSize, seed: seedM ? parseInt(seedM[1], 10) : (Math.random() * 1e6) | 0, terrain: UF.THEMES[theme].terrain, heightScale: mode === 'fps' ? 2.2 : mode === 'fisica' ? 1.2 : 5.5, water: theme !== 'cueva' && theme !== 'espacio', fog: true, open: abierto, bounds: !abierto },
      player: {
        type: player,
        speed: mode === 'fps' ? 8.4 : mode === 'fisica' ? 6 : 7.4,
        jump: mode === 'fps' ? 7.5 : 11,
        hp: mode === 'fps' ? 100 : 3,
        lives: 3,
        doubleJump: mode === 'plataformas' || mode === 'arena',
        scale: (UF.PLAYERS[player] || {}).scale || 1
      },
      collectibles: collectibles,
      hazards: hazards,
      enemies: enemies,
      structures: structures,
      props: { density: mode === 'fps' ? 0.7 : 1.1, kinds: propKinds },
      weapons: weapons,
      goal: { type: goalType, x: mode === 'fisica' ? 0 : worldSize * 0.36, z: 0, y: 0 },
      friends: friends,
      destroyTargets: destroyTargets,
      levels: levels,
      difficulty: difficulty,
      hud: { score: true, lives: mode !== 'fps', hp: true, ammo: mode !== 'plataformas', timer: mode === 'carrera', minimap: mode === 'sandbox', coins: true },
      music: { style: style, bpm: bpmM ? parseInt(bpmM[1], 10) : mus.bpm, key: mus.key, scale: mus.scale, enabled: true, volume: 0.5, seed: (Math.random() * 1e6) | 0 },
      intro: { enabled: introStyle !== 'none', style: introStyle, duration: introStyle === 'cinematic' ? 5.5 : 3.4, title: title, studio: 'ULTRAFORGE' }
    });

    /* confianza global */
    const conf = H.clamp(exp.reduce((a, e) => a + e.conf, 0) / Math.max(1, exp.length), 0, 1);
    return { spec: spec, explain: exp, confidence: conf, title: title, mode: mode, theme: theme, detected: { mode, theme, player, enemies: enemyAll, structures: sAll, weapons: wAll, friends, destroyTargets } };
  }

  /* ---------------- prompts de ejemplo ---------------- */
  const EXAMPLES = [
    'Hazme un Angry Birds de ardillas: apunto con un tirachinas y disparo bellotas contra estructuras de madera y piedra que se derrumban. Hay pájaros que defender y cerdos que derribar. Ambiente de granja, música divertida.',
    'Créame un Doom 3: soy un marine en una base de Marte infestada de demonios e imps. Escopeta, rifle de plasma y lanzacohetes. Pasillos oscuros con lava, música doom metal.',
    'Un Mario 64 en un reino de hielo: saltas entre plataformas, recoges 30 estrellas y esquivas pinchos y lagos congelados. Enemigos slimes y un dragón jefe al final.',
    'Juego de carreras de coches en una ciudad neón de noche, con 3 vueltas, música industrial y rascacielos.',
    'Aventura submarina: eres un buzo robot que recoge gemas entre corales, medusas y tiburones, con música relajante.',
    'Arena de supervivencia zombie en un cementerio de Halloween: oleadas infinitas, escopeta y motosierra, 5 niveles.',
    'Un mundo sandbox de fantasía con castillos, torres y dragones voladores para explorar libremente.'
  ];

  /* ---------------- parches sugeridos por agentes ---------------- */
  function agentPatches(spec, role, rnd) {
    rnd = rnd || Math.random;
    const out = {};
    if (role === 'arch') {
      out.world = { seed: spec.world.seed, size: H.clamp(spec.world.size + (spec.mode === 'fisica' ? 0 : 10), 60, UF.LIMITS.sizeMax) };
      if (spec.mode === 'plataformas') out.camera = { distance: 9.5, height: 4.8 };
      if (spec.mode === 'fps') out.camera = { fov: 78 };
    }
    if (role === 'art') {
      out.props = { density: H.round((spec.props.density || 1) * 1.25, 2) };
      out.world = { fog: true };
    }
    if (role === 'audio') {
      out.music = { volume: 0.5, bpm: spec.music.bpm };
      out.sfx = { volume: 0.85 };
    }
    if (role === 'phys') {
      out.player = { jump: H.round(spec.player.jump * 1.04, 2) };
      out.world = { gravity: spec.mode === 'fisica' ? 22 : 26 };
    }
    if (role === 'design') {
      out.difficulty = spec.difficulty;
      out.hud = Object.assign({}, spec.hud, { minimap: spec.mode === 'sandbox' || spec.mode === 'fps' });
    }
    return out;
  }

  W.UFNLP = { parse, EXAMPLES, agentPatches, LEX, countOf, findAny, findAll };
};
  (globalThis.__UF_MODULE_FACTORIES ||= {})["nlp.js"] = __UF_FACTORY;
  __UF_FACTORY(typeof window !== 'undefined' ? window : globalThis);
})();
