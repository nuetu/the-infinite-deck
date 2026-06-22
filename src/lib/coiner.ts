// Hash → memorable 3-word name. Deterministic from SHA-256.
// 128³ = 2.1M combinations — enough that names rarely repeat at this scale.
// The hash remains the canonical identity; the name is a mnemonic.

const ADJECTIVES = [
  'crimson','scarlet','ruby','rust','copper','bronze','golden','amber',
  'honey','saffron','ochre','mustard','peach','coral','salmon','blush',
  'rose','emerald','jade','mint','sage','mossy','lime','teal',
  'cyan','azure','cobalt','sapphire','indigo','violet','plum','mauve',
  'lilac','ivory','pearl','snowy','frosty','misty','silver','smoky',
  'slate','ashen','onyx','obsidian','twilight','dusky','silken','velvet',
  'satin','crystal','marble','opal','jasper','garnet','quartz','ancient',
  'eternal','gentle','wild','fierce','brave','calm','swift','silent',
  'hidden','sacred','sleepy','dreaming','waking','rising','falling','fading',
  'glowing','shimmering','radiant','blazing','frozen','drifting','soaring','dancing',
  'singing','whispering','roaring','electric','neon','cosmic','lunar','solar',
  'stellar','astral','mythic','royal','noble','secret','vivid','faded',
  'mellow','tender','brisk','dapper','jolly','fearless','restless','weathered',
  'polished','lonely','merry','breezy','windswept','moonlit','sunlit','starry',
  'cloudy','stormy','autumn','winter','summer','spring','eager','patient',
  'cunning','curious','lucid','wandering','feral','tame','keen','sly',
]

const ANIMALS = [
  'falcon','hawk','eagle','owl','raven','crow','magpie','sparrow',
  'swallow','swan','heron','crane','ibis','flamingo','pelican','albatross',
  'cormorant','egret','kingfisher','hummingbird','fox','wolf','lynx','cougar',
  'tiger','lion','cheetah','leopard','jaguar','panther','bear','badger',
  'otter','beaver','raccoon','weasel','mink','marten','ferret','hare',
  'rabbit','squirrel','chipmunk','mouse','hedgehog','mole','bat','deer',
  'elk','moose','bison','boar','stag','fawn','ram','goat',
  'ibex','antelope','gazelle','zebra','horse','pony','donkey','camel',
  'llama','alpaca','yak','dolphin','whale','orca','narwhal','seal',
  'walrus','manatee','octopus','squid','cuttlefish','jellyfish','starfish','urchin',
  'koi','trout','pike','perch','carp','shark','ray','eel',
  'crab','lobster','shrimp','mantis','firefly','moth','cricket','beetle',
  'bumblebee','wasp','dragonfly','butterfly','ladybug','snail','frog','toad',
  'newt','salamander','gecko','iguana','lizard','chameleon','tortoise','turtle',
  'cobra','viper','python','mongoose','pangolin','armadillo','sloth','tapir',
  'lemur','koala','wombat','dingo','wallaby','kestrel','osprey','phoenix',
]

const PLACES = [
  'canyon','meadow','grove','thicket','glade','valley','ridge','summit',
  'peak','mountain','mesa','plateau','prairie','tundra','taiga','desert',
  'dune','oasis','delta','estuary','lagoon','cove','bay','harbor',
  'shore','beach','cliff','reef','atoll','island','peninsula','cape',
  'fjord','strait','channel','river','brook','stream','creek','spring',
  'waterfall','cascade','rapids','pond','lake','marsh','swamp','bog',
  'cavern','grotto','chasm','abyss','crater','caldera','volcano','geyser',
  'glacier','iceberg','comet','meteor','nebula','galaxy','cosmos','planet',
  'orbit','eclipse','aurora','horizon','zenith','solstice','equinox','sunset',
  'sunrise','nightfall','daybreak','evening','ember','flame','blaze','cinder',
  'spark','lantern','beacon','torch','candle','firelight','shadow','echo',
  'melody','harmony','rhythm','cadence','lullaby','anthem','ballad','sonnet',
  'fable','legend','myth','saga','dream','vision','mirage','omen',
  'relic','talisman','amulet','crown','throne','scepter','chalice','spire',
  'tower','castle','keep','citadel','fortress','garden','orchard','vineyard',
  'pasture','field','clearing','sanctuary','shrine','temple','cathedral','observatory',
]

export function hashToName(hash: string): string {
  // Use 3 hex chars (12 bits) per slot to safely fit mod into list size
  const a = parseInt(hash.slice(0, 3), 16) % ADJECTIVES.length
  const b = parseInt(hash.slice(3, 6), 16) % ANIMALS.length
  const c = parseInt(hash.slice(6, 9), 16) % PLACES.length
  if (isNaN(a) || isNaN(b) || isNaN(c)) return 'unknown-unknown-unknown'
  return `${ADJECTIVES[a]}-${ANIMALS[b]}-${PLACES[c]}`
}
