/**
 * One-time seed script: writes all 58 Algerian wilayas into the
 * `deliveryPrices` collection in Firestore using the Admin SDK.
 *
 * Usage:
 *   npx tsx scripts/seed-wilayas.ts
 *
 * Requires FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY env vars
 * (or a serviceAccountKey.json in the project root).
 */

import { getAdminDb } from "../lib/firebase/admin";

interface WilayaSeed {
  n: number;
  name: string;
  dp: number; // domicil price (DZD)
  dd: number; // domicil days
  bp: number; // bureau price (DZD)
  bd: number; // bureau days
}

const WILAYAS: WilayaSeed[] = [
  { n: 1,  name: "Adrar",                dp: 700, dd: 5, bp: 400, bd: 3 },
  { n: 2,  name: "Chlef",                dp: 500, dd: 3, bp: 300, bd: 2 },
  { n: 3,  name: "Laghouat",             dp: 600, dd: 4, bp: 350, bd: 3 },
  { n: 4,  name: "Oum El Bouaghi",       dp: 500, dd: 3, bp: 300, bd: 2 },
  { n: 5,  name: "Batna",                dp: 500, dd: 3, bp: 300, bd: 2 },
  { n: 6,  name: "Béjaïa",               dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 7,  name: "Biskra",               dp: 550, dd: 4, bp: 300, bd: 2 },
  { n: 8,  name: "Béchar",               dp: 700, dd: 5, bp: 400, bd: 3 },
  { n: 9,  name: "Blida",                dp: 400, dd: 2, bp: 200, bd: 1 },
  { n: 10, name: "Bouira",               dp: 400, dd: 2, bp: 200, bd: 1 },
  { n: 11, name: "Tamanrasset",          dp: 800, dd: 6, bp: 500, bd: 4 },
  { n: 12, name: "Tébessa",              dp: 500, dd: 3, bp: 300, bd: 2 },
  { n: 13, name: "Tlemcen",              dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 14, name: "Tiaret",               dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 15, name: "Tizi Ouzou",           dp: 400, dd: 2, bp: 200, bd: 1 },
  { n: 16, name: "Alger",                dp: 350, dd: 1, bp: 150, bd: 1 },
  { n: 17, name: "Djelfa",               dp: 550, dd: 4, bp: 300, bd: 2 },
  { n: 18, name: "Jijel",                dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 19, name: "Sétif",                dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 20, name: "Saïda",                dp: 500, dd: 3, bp: 300, bd: 2 },
  { n: 21, name: "Skikda",               dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 22, name: "Sidi Bel Abbès",       dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 23, name: "Annaba",               dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 24, name: "Guelma",               dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 25, name: "Constantine",          dp: 450, dd: 2, bp: 250, bd: 2 },
  { n: 26, name: "Médéa",                dp: 400, dd: 2, bp: 200, bd: 1 },
  { n: 27, name: "Mostaganem",           dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 28, name: "M'Sila",               dp: 500, dd: 3, bp: 300, bd: 2 },
  { n: 29, name: "Mascara",              dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 30, name: "Ouargla",              dp: 600, dd: 4, bp: 350, bd: 3 },
  { n: 31, name: "Oran",                 dp: 400, dd: 2, bp: 200, bd: 1 },
  { n: 32, name: "El Bayadh",            dp: 550, dd: 4, bp: 300, bd: 3 },
  { n: 33, name: "Illizi",               dp: 800, dd: 6, bp: 500, bd: 4 },
  { n: 34, name: "Bordj Bou Arréridj",  dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 35, name: "Boumerdès",            dp: 400, dd: 2, bp: 200, bd: 1 },
  { n: 36, name: "El Tarf",              dp: 500, dd: 3, bp: 300, bd: 2 },
  { n: 37, name: "Tindouf",              dp: 850, dd: 7, bp: 550, bd: 5 },
  { n: 38, name: "Tissemsilt",           dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 39, name: "El Oued",              dp: 550, dd: 4, bp: 300, bd: 3 },
  { n: 40, name: "Khenchela",            dp: 500, dd: 3, bp: 300, bd: 2 },
  { n: 41, name: "Souk Ahras",           dp: 500, dd: 3, bp: 300, bd: 2 },
  { n: 42, name: "Tipaza",               dp: 400, dd: 2, bp: 200, bd: 1 },
  { n: 43, name: "Mila",                 dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 44, name: "Aïn Defla",            dp: 400, dd: 2, bp: 200, bd: 1 },
  { n: 45, name: "Naâma",                dp: 600, dd: 4, bp: 350, bd: 3 },
  { n: 46, name: "Aïn Témouchent",       dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 47, name: "Ghardaïa",             dp: 600, dd: 4, bp: 350, bd: 3 },
  { n: 48, name: "Relizane",             dp: 450, dd: 3, bp: 250, bd: 2 },
  { n: 49, name: "El M'Ghair",           dp: 550, dd: 4, bp: 300, bd: 3 },
  { n: 50, name: "El Meniaa",            dp: 600, dd: 4, bp: 350, bd: 3 },
  { n: 51, name: "Ouled Djellal",        dp: 550, dd: 4, bp: 300, bd: 3 },
  { n: 52, name: "Bordj Badji Mokhtar",  dp: 850, dd: 7, bp: 550, bd: 5 },
  { n: 53, name: "Béni Abbès",           dp: 750, dd: 6, bp: 450, bd: 4 },
  { n: 54, name: "Timimoun",             dp: 750, dd: 6, bp: 450, bd: 4 },
  { n: 55, name: "Touggourt",            dp: 600, dd: 4, bp: 350, bd: 3 },
  { n: 56, name: "Djanet",               dp: 900, dd: 7, bp: 600, bd: 5 },
  { n: 57, name: "In Salah",             dp: 750, dd: 6, bp: 450, bd: 4 },
  { n: 58, name: "In Guezzam",           dp: 900, dd: 7, bp: 600, bd: 5 },
];

async function seed() {
  console.log("Seeding 58 Algerian wilayas into deliveryPrices…");

  const db = getAdminDb();
  const batch = db.batch();

  for (const w of WILAYAS) {
    const ref = db.collection("deliveryPrices").doc(`wilaya-${String(w.n).padStart(2, "0")}`);
    batch.set(ref, {
      wilayaNumber: w.n,
      wilayaName: w.name,
      domicilPrice: w.dp,
      domicilDays: w.dd,
      bureauPrice: w.bp,
      bureauDays: w.bd,
      isActive: true,
    });
  }

  await batch.commit();
  console.log(`✓ Seeded ${WILAYAS.length} wilayas.`);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
