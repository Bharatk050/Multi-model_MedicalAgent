const SAMPLE = [
  { brand: "Generic option", generic: "Ask pharmacist for same salt", dosage: "Varies", price: 45, availability: "Typical", link: "https://www.drugs.com/" },
  { brand: "Trusted brand alternative", generic: "Same active ingredient if confirmed", dosage: "Varies", price: 80, availability: "Typical", link: "https://medlineplus.gov/druginformation.html" }
];

export async function compareMedicines(query) {
  const rows = SAMPLE.map((row) => ({ ...row, medicine: query }));
  return {
    query,
    bestValue: rows.sort((a, b) => a.price - b.price)[0],
    alternatives: rows,
    note: "Prices are demo estimates unless connected to licensed pharmacy APIs. Verify medicine salt, dosage, contraindications, and availability with a pharmacist or clinician."
  };
}
