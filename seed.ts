import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Sua lista gigantesca de HAs tratada
const haList = [
  "Bulbasaur", "Charmander", "Squirtle", "Caterpie", "Weedle", "Pidgey", "Rattata", "Spearow", "Ekans", "Sandshrew", "Nidoran-f", "Nidoran-m", "Vulpix", "Zubat", "Oddish", "Paras", "Venonat", "Diglett", "Meowth", "Psyduck", "Mankey", "Growlithe", "Poliwag", "Abra", "Machop", "Bellsprout", "Tentacool", "Geodude", "Ponyta", "Slowpoke", "Magnemite", "Farfetchd", "Doduo", "Seel", "Grimer", "Shellder", "Onix", "Drowzee", "Krabby", "Voltorb", "Exeggcute", "Cubone", "Koffing", "Rhyhorn", "Chansey", "Tangela", "Horsea", "Goldeen", "Staryu", "Mr-Mime", "Scyther", "Pinsir", "Tauros", "Magikarp", "Lapras", "Ditto", "Eevee", "Porygon", "Omanyte", "Kabuto", "Aerodactyl", "Dratini",
  "Chikorita", "Cyndaquil", "Totodile", "Sentret", "Hoothoot", "Ledyba", "Spinarak", "Chinchou", "Togepi", "Natu", "Pichu", "Cleffa", "Igglybuff", "Mareep", "Azurill", "Hoppip", "Aipom", "Sunkern", "Yanma", "Wooper", "Murkrow", "Wobbuffet", "Girafarig", "Pineco", "Dunsparce", "Gligar", "Snubbull", "Qwilfish", "Shuckle", "Heracross", "Sneasel", "Teddiursa", "Slugma", "Swinub", "Corsola", "Remoraid", "Mantine", "Skarmory", "Houndour", "Smeargle", "Tyrogue", "Smoochum", "Elekid", "Magby", "Larvitar",
  "Treecko", "Torchic", "Mudkip", "Poochyena", "Zigzagoon", "Wurmple", "Lotad", "Seedot", "Taillow", "Wingull", "Ralts", "Surskit", "Shroomish", "Nincada", "Whismur", "Makuhita", "Nosepass", "Sableye", "Mawile", "Aron", "Meditite", "Electrike", "Minun", "Volbeat", "Illumise", "Roselia", "Gulpin", "Carvanha", "Wailmer", "Numel", "Torkoal", "Spoink", "Trapinch", "Cacnea", "Swablu", "Zangoose", "Seviper", "Barboach", "Corphish", "Lileep", "Anorith", "Feebas", "Kecleon", "Duskull", "Absol", "Snorunt", "Spheal", "Clamperl", "Relicanth", "Luvdisc", "Bagon", "Beldum",
  "Turtwig", "Chimchar", "Piplup", "Starly", "Bidoof", "Kricketot", "Shinx", "Cranidos", "Shieldon", "Burmy", "Combee", "Pachirisu", "Buizel", "Shellos", "Drifloon", "Buneary", "Glameow", "Stunky", "Bronzor", "Bonsly", "Chatot", "Gible", "Munchlax", "Riolu", "Hippopotas", "Skorupi", "Croagunk", "Finneon", "Snover",
  "Snivy", "Tepig", "Oshawott", "Patrat", "Lillipup", "Purrloin", "Pansage", "Pansear", "Panpour", "Munna", "Pidove", "Blitzle", "Roggenrola", "Woobat", "Drilbur", "Audino", "Timburr", "Tympole", "Throh", "Sawk", "Sewaddle", "Venipede", "Cottonee", "Basculin", "Sandile", "Darumaka", "Maractus", "Dwebble", "Scraggy", "Sigilyph", "Tirtouga", "Trubbish", "Minccino", "Gothita", "Solosis", "Ducklett", "Vanillite", "Deerling", "Karrablast", "Foongus", "Frillish", "Alomomola", "Joltik", "Klink", "Elgyem", "Litwick", "Axew", "Cubchoo", "Shelmet", "Mienfoo", "Druddigon", "Golett", "Pawniard", "Rufflet", "Vullaby", "Durant", "Larvesta",
  "Chespin", "Fennekin", "Froakie", "Bunnelby", "Fletchling", "Scatterbug", "Litleo", "Flabebe", "Skiddo", "Pancham", "Espurr", "Spritzee", "Swirlix", "Inkay", "Binacle", "Skrelp", "Helioptile", "Tyrunt", "Amaura", "Carbink", "Goomy", "Phantump", "Pumpkaboo", "Bergmite", "Noibat",
  "Rowlet", "Litten", "Popplio", "Pikipek", "Yungoos", "Cutiefly", "Rockruff", "Mareanie", "Mudbray", "Dewpider", "Fomantis", "Morelull", "Salandit", "Stufful", "Oranguru", "Sandygast", "Pyukumuku", "Togedemaru", "Drampa", "Jangmo-o",
  "Grookey", "Scorbunny", "Sobble", "Rookidee", "Blipbug", "Nickit", "Gossifleur", "Wooloo", "Chewtle", "Yamper", "Rolycoly", "Applin", "Silicobra", "Arrokuda", "Toxel", "Sizzlipede", "Clobbopus", "Sinistea", "Hatenna", "Impidimp", "Milcery", "Falinks", "Pincurchin", "Snom", "Indeedee", "Cufant", "Duraludon", "Dreepy",
  // Formas Regionais
  "Sandshrew-alola", "Vulpix-alola", "Grimer-alola", "Meowth-galar", "Ponyta-galar", "Slowpoke-galar", "Farfetchd-galar", "Corsola-galar", "Zigzagoon-galar", "Mr-Mime-galar", "Darumaka-galar", "Growlithe-hisui"
];

// Limpa os nomes para facilitar a comparação (tira espaços, hifens, etc)
const normalizeString = (str: string) => str.toLowerCase().replace(/[^a-z0-9]/g, '');
const normalizedHaList = haList.map(normalizeString);

async function seed() {
  console.log("⏳ Buscando Pokémons na PokéAPI...");
  
  try {
    // Busca até a 9ª Geração (Aproximadamente 1025 pokémons)
    const res = await fetch('https://pokeapi.co/api/v2/pokemon?limit=1025');
    const data = await res.json();
    
    console.log(`📥 Encontrados ${data.results.length} Pokémons! Populando o banco de dados...`);

    let count = 0;
    for (const p of data.results) {
      const cleanName = normalizeString(p.name);
      const temHa = normalizedHaList.includes(cleanName);

      await prisma.pokemonCatalog.upsert({
        where: { name: p.name }, // Mantém o nome oficial com hífen no banco
        update: {
          hasHa: temHa,
          isAvailable: true
        },
        create: {
          name: p.name,
          hasHa: temHa,
          isAvailable: true
        }
      });
      count++;
    }

    console.log(`✅ Sucesso! ${count} Pokémons cadastrados. Suas HAs foram aplicadas com sucesso.`);
  } catch (error) {
    console.error("❌ Erro ao popular o banco:", error);
  } finally {
    await prisma.$disconnect();
  }
}

seed();