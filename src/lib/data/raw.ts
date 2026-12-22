/*
 * Messy raw files for the cleaning chapter. They exist only as files (no SQL table, not in the
 * schema diagram): pandas meets them the way they come in. Keep the text byte-exact; tests pin
 * how pandas reads them.
 *
 * earth_manifest.csv: Mission Control's packing list for the next supply runs, typed on Earth.
 *  - Header names with spaces and capitals (rename).
 *  - "Shipment No" as text ("S-0006"): strip the prefix to match shipments.shipment_id.
 *  - Item names with stray spaces and mixed case; the yeast line is a duplicate once you clean
 *    the case ("yeast" / "Yeast"), not before.
 *  - Qty with the unit inside the text ("25 kg", "80g", "0.5 kg") and an "unknown".
 *  - Shipped in three date formats plus "n/a" (read_csv already reads "n/a" as NaN by default;
 *    "unknown" in Qty stays text).
 *  - Notes mostly empty, one with a comma inside quotes.
 *
 * crew_log.csv: free-text log entries, for .str.contains / .str.extract (module codes,
 * temperatures, kg). They tell the story behind the edge cases in `readings` and `harvests`.
 */

import type { Localized } from '#lib/i18n/langs.ts';

const earthManifest = `Shipment No,Item,Qty,Shipped,Notes
S-0006, Potassium nitrate ,25 kg,2041-03-02,
S-0007,Seed pack: spinach,80g,03/02/2041,
S-0008,yeast,0.5 kg,2 Mar 2041,keep cool
S-0008,Yeast,0.5 kg,2 Mar 2041,keep cool
S-0009,Coffee,6 kg,2041-03-02,
S-0010,Nitrile gloves,200 pcs,n/a,"size M, size L"
S-0011,pH test strips,unknown,2041-03-04,backordered
`;

const crewLog = `logged_at,author,entry
2041-03-14 05:58,Kenji Watanabe,"TYC morning check: all normal, 21.8 C"
2041-03-14 06:21,Priya Nair,PLA sensor offline for 10 min; rebooted
2041-03-14 06:44,Jonas Becker,KEP CO2 probe gave no value
2041-03-14 06:52,Wanjiru Kamau,ARI heater spiked to 31.8 C; reset
2041-03-14 07:05,Ayla Demir,ARI back to 26.5 C after the reset
2041-03-14 07:30,Priya Nair,Harvested 5.8 kg lettuce from PLA
`;

/** What each raw file holds, for the dataset preview. */
export const rawFileInfo: Record<string, Localized> = {
	'earth_manifest.csv': {
		en: 'Mission Control’s packing list for the next supply runs, typed on Earth.',
		de: 'Die Packliste der Missionskontrolle für die nächsten Lieferungen, auf der Erde getippt.'
	},
	'crew_log.csv': {
		en: 'Free-text log entries of the crew on 14 March 2041.',
		de: 'Freitext-Einträge der Crew vom 14. März 2041.'
	}
};

/** File name → text of every raw file. */
export const rawFiles: Record<string, string> = {
	'earth_manifest.csv': earthManifest,
	'crew_log.csv': crewLog
};
