// quests.js — the people of the valley and the five-part story that leads
// from Emberwick Village to the lighthouse. Each quest names where to go,
// what to do there, and what it pays in coins and experience.

export const NPCS = [
  { id: "mara", name: "Elder Mara", role: "Village elder", x: 900, y: 1215, homeX: 900, homeY: 1215, color: "#7a4a8c", wander: 60,
    lines: ["The vale lanterns are going dark, traveller. Five lights, five errands.",
            "Begin at Sunmeadow Shrine — glowshards gather there at the stones.",
            "Take my little red car by the well. Roads are kind to it; rivers are not."] },
  { id: "tomas", name: "Miller Tomas", role: "Windmill keeper", x: 690, y: 580, homeX: 690, homeY: 580, color: "#96613a", wander: 80,
    lines: ["Wind's been fair all week. Flour for the whole village, near enough.",
            "Mind the pines north of here — easy to lose the road in Pinewhisper."] },
  { id: "pip", name: "Pip", role: "Market runner", x: 820, y: 1425, homeX: 820, homeY: 1425, color: "#3f7d6b", wander: 70,
    lines: ["Coins glint all over the vale if you keep your eyes open!",
            "Shift makes you sprint. My legs know. My lungs know better."] },
  { id: "sella", name: "Sella", role: "Harbor fisher", x: 2620, y: 1910, homeX: 2620, homeY: 1910, color: "#2f6f8f", wander: 90,
    lines: ["Gullhaven's catch feeds half the valley. The other half feeds us gossip.",
            "The lighthouse keeper retired. Someone ought to light that lamp again."] },
  { id: "captain", name: "Captain Wren", role: "Keep warden", x: 2720, y: 830, homeX: 2720, homeY: 830, color: "#8c3b3b", wander: 70,
    lines: ["Stormwatch Keep has watched these peaks for two hundred years.",
            "Carry Mara's parcel to Gullhaven, then come back — I will vouch for you at the lighthouse."] },
  { id: "fern", name: "Fern", role: "Shrine tender", x: 760, y: 2140, homeX: 760, homeY: 2140, color: "#5a7d3c", wander: 90,
    lines: ["The shrine stones hum when glowshards are near. Listen — there, that note.",
            "Sheep, flowers, and quiet. Sunmeadow asks very little of anyone."] },
  { id: "otto", name: "Otto", role: "Bridge toll-keeper", x: 1855, y: 1205, homeX: 1855, homeY: 1205, color: "#c98a2d", wander: 45,
    lines: ["Lantern Bridge, finest crossing on the River Lume. Toll is one good story.",
            "East road runs bridge to harbor. North road climbs to the keep. Choose well."] },
  { id: "brin", name: "Brin", role: "Lighthouse keeper's niece", x: 3200, y: 1810, homeX: 3200, homeY: 1810, color: "#a55a7a", wander: 60,
    lines: ["Uncle left the lamp oil, the matches, and a note that just says 'sorry'.",
            "Light it at dusk and the whole lake turns to hammered gold."] },
];

// kind: talk (speak to npc) | collect (gather shards) | drive (arrive in car)
//       | reach (stand at the place). x/y is the objective marker.
export const QUESTS = [
  { title: "The Darkening Vale", kind: "talk", npc: "mara", x: 900, y: 1215,
    text: "Speak with Elder Mara by the village well", coins: 20, xp: 40 },
  { title: "Shards of Sunmeadow", kind: "collect", need: 5, x: 680, y: 2080,
    text: "Gather 5 glowshards around Sunmeadow Shrine", coins: 35, xp: 70 },
  { title: "The Harbor Parcel", kind: "drive", x: 2620, y: 1980,
    text: "Drive Mara's parcel to Gullhaven Harbor (E enters the car)", coins: 50, xp: 100 },
  { title: "The Warden's Word", kind: "talk", npc: "captain", x: 2720, y: 830,
    text: "Report to Captain Wren at Stormwatch Keep", coins: 45, xp: 90 },
  { title: "Light the Vale", kind: "reach", x: 3280, y: 1805,
    text: "Climb to the Vale Lighthouse and light the great lamp", coins: 100, xp: 200 },
];

// Coins sparkle along roads and at landmarks; shards ring the shrine.
export function scatterPickups(rng, distToRoadFn, inWaterFn) {
  const coins = [];
  let guard = 4000;
  while (coins.length < 46 && guard-- > 0) {
    const x = 120 + rng() * 3360, y = 120 + rng() * 2360;
    if (inWaterFn(x, y) || distToRoadFn(x, y) > 260) continue;
    coins.push({ x, y, taken: false, kind: "coin" });
  }
  const shards = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    shards.push({
      x: 680 + Math.cos(a) * (150 + (i % 3) * 70),
      y: 2080 + Math.sin(a) * (130 + (i % 2) * 80),
      taken: false, kind: "shard",
    });
  }
  return { coins, shards };
}

export function levelForXp(xp) {
  return 1 + Math.floor(Math.sqrt(xp / 60));
}
