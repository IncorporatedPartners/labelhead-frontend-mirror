const dotenv = require('dotenv');
dotenv.config({ path: require('path').resolve('C:/Users/geoff/labelhead-api/.env') });
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const s = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

// Known regions for artists
const regionMap = {
  'BabyTron': 'Detroit', 'Benny The Butcher': 'New York', 'BIA': 'Miami',
  'Big Boogie': 'Memphis', 'BIG30': 'Memphis', 'Billy Woods': 'New York',
  'Blueface': 'Los Angeles', 'Buddy': 'Los Angeles', "Cam'ron": 'New York',
  'Che Noir': 'New York', 'CJ': 'New York', 'Coi Leray': 'New York',
  'Dave East': 'New York', 'DDG': 'Detroit', 'Diddy': 'New York',
  'Doechii': 'Miami', 'Dreezy': 'Chicago', 'Elzhi': 'Detroit',
  'Enchanting': 'Houston', 'Erica Banks': 'Houston',
  'EST Gee': 'Louisville', 'Freddie Gibbs': 'Chicago',
  'Hotboii': 'Miami', 'Ja Rule': 'New York', 'Jackboy': 'Miami',
  'JPEGMAFIA': 'Los Angeles', 'Lakeyah': 'Detroit',
  'Lil Duke': 'Atlanta', 'Lil Gotit': 'Atlanta', 'Lil Kee': 'Atlanta',
  'Lil Kim': 'New York', 'Lil Poppa': 'Miami', 'Lil Tjay': 'New York',
  'Lil Zay Osama': 'Chicago', 'Mach-Hommy': 'New York',
  'Maino': 'New York', 'Maiya The Don': 'New York',
  'Mick Jenkins': 'Chicago', 'Miguel': 'Los Angeles',
  'Monaleo': 'Houston', 'Morray': 'North Carolina',
  'Nardo Wick': 'Miami', 'NoCap': 'Atlanta',
  'OsamaSon': 'DMV', 'Papoose': 'New York',
  "Pi'erre Bourne": 'Atlanta', 'Ransom': 'New York',
  'Rio Da Yung OG': 'Detroit', 'RMC Mike': 'Detroit',
  'Rubi Rose': 'Atlanta', 'Russ': 'New York',
  'Rylo Rodriguez': 'Atlanta', 'Saucy Santana': 'Miami',
  'Sheff G': 'New York', 'Skyzoo': 'New York',
  'SleazyWorld Go': 'Atlanta', 'Smiley': 'Toronto',
  'Snupe Bandz': 'Memphis', 'Spinabenz': 'Miami',
  'Styles P': 'New York', 'The Kid LAROI': 'International',
  'Tink': 'Chicago', 'Toosii': 'North Carolina',
  'Ty Dolla Sign': 'Los Angeles', 'Wiz Khalifa': 'Houston',
  'YNW Melly': 'Miami', 'Young Buck': 'Atlanta',
  'Your Old Droog': 'New York', 'Yung Lean': 'International',
  'Yungeen Ace': 'Miami', 'Destin Conrad': 'Los Angeles',
  'Jhene Aiko': 'Los Angeles', 'Joyce Wrice': 'Los Angeles',
  'Kiana Ledé': 'Los Angeles', 'Injury Reserve': 'Los Angeles',
  'Femdot': 'Chicago', 'Cities Aviv': 'Memphis',
  'Gloss Up': 'Memphis', 'Cootie': 'Memphis',
  'Kyle Richh': 'New York', 'Jenn Carter': 'New York',
  'Ka': 'New York', 'Quelle Chris': 'Detroit',
  'Tobi Lou': 'Chicago', 'Bladee': 'International',
  'Bktherula': 'Atlanta', 'Halsey': 'New York',
  // UK
  'ArrDee': 'UK', 'ENNY': 'UK', 'Fredo': 'UK', 'Hamzaa': 'UK',
  'Knucks': 'UK', 'Kojey Radical': 'UK', 'Kwengface': 'UK',
  'M1llionz': 'UK', 'Mabel': 'UK', 'Mahalia': 'UK',
  'Michael Kiwanuka': 'UK', 'Miraa May': 'UK', 'Not3s': 'UK',
  'Obongjayar': 'UK', 'Pa Salieu': 'UK', 'Potter Payper': 'UK',
  'SAULT': 'UK', 'Shaybo': 'UK', 'Arlo Parks': 'UK', 'Darkoo': 'UK',
};

const genreMap = {
  'Arlo Parks': 'R&B', 'Jhene Aiko': 'R&B', 'Joyce Wrice': 'R&B',
  'Kiana Ledé': 'R&B', 'Destin Conrad': 'R&B', 'Tink': 'R&B',
  'Mabel': 'Pop', 'Mahalia': 'R&B', 'Miguel': 'R&B',
  'Halsey': 'Pop', 'Hamzaa': 'R&B', 'Michael Kiwanuka': 'R&B',
  'Doechii': 'Hip-Hop', 'Coi Leray': 'Hip-Hop',
};

(async () => {
  let all = [];
  let page = 0;
  while (true) {
    const { data } = await s.from('artists').select('name').order('name').range(page * 500, (page + 1) * 500 - 1);
    if (!data || data.length === 0) break;
    all = all.concat(data);
    page++;
  }

  const dirPath = path.resolve(__dirname, '../src/data/artistsDirectory.ts');
  const dirFile = fs.readFileSync(dirPath, 'utf-8');
  const dirNames = new Set();
  for (const m of dirFile.matchAll(/createArtist\('([^']+)'/g)) dirNames.add(m[1].toLowerCase().replace(/[^a-z0-9]/g, ''));
  for (const m of dirFile.matchAll(/aliases:\s*\[([^\]]+)\]/g)) {
    for (const a of m[1].matchAll(/'([^']+)'/g)) dirNames.add(a[1].toLowerCase().replace(/[^a-z0-9]/g, ''));
  }

  const missing = all.filter(a => !dirNames.has(a.name.toLowerCase().replace(/[^a-z0-9]/g, '')));

  const lines = missing.map(a => {
    const n = a.name;
    const g = genreMap[n] || 'Hip-Hop';
    const r = regionMap[n] || 'International';
    const nm = n.replace(/'/g, "\\'");
    // Deterministic scores from name hash
    let hash = 0;
    for (let i = 0; i < n.length; i++) hash = ((hash << 5) - hash + n.charCodeAt(i)) | 0;
    hash = Math.abs(hash);
    const accel = Math.round((2 + (hash % 40) / 10) * 10) / 10;
    const surp = Math.round((1 + ((hash >> 4) % 30) / 10) * 10) / 10;
    return `  createArtist('${nm}', '${g}', '${r}', 500000, 0, ${accel}, ${surp}),`;
  });

  // Insert before the closing bracket of DIRECTORY_ARTISTS array
  const marker = '];';
  const lastIdx = dirFile.lastIndexOf(marker);
  const block = `\n  // ==========================================\n  // AUTO-SYNCED FROM SUPABASE (${lines.length} artists)\n  // ==========================================\n${lines.join('\n')}\n`;
  const updated = dirFile.slice(0, lastIdx) + block + dirFile.slice(lastIdx);
  fs.writeFileSync(dirPath, updated);
  console.log(`Added ${lines.length} missing artists to directory`);
})().catch(e => console.error(e));
