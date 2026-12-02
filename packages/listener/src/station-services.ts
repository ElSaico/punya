// Station services are stored as the journal's `StationServices` symbols, lowercased ("dock",
// "commodities", "powerplay", "stationmenu"), whichever source reported them.

/**
 * Spansh's display names for services, as journal symbols. Checked against the symbols EDDN's
 * Docked events carried and the names in Spansh's daily dump (2026-12-02); "Construction Services"
 * is matched only by both appearing at construction depots. Spansh's "Fleet Carrier
 * Administration" has no symbol we have seen, so it is kept as named.
 */
const FROM_SPANSH: ReadonlyMap<string, string> = new Map(
	Object.entries({
		'Apex Interstellar': 'apexinterstellar',
		Autodock: 'autodock',
		Bartender: 'bartender',
		'Black Market': 'blackmarket',
		'Construction Services': 'colonisationcontribution',
		Contacts: 'contacts',
		'Crew Lounge': 'crewlounge',
		Dock: 'dock',
		'Fleet Carrier Fuel': 'carrierfuel',
		'Fleet Carrier Management': 'carriermanagement',
		'Flight Controller': 'flightcontroller',
		'Frontline Solutions': 'frontlinesolutions',
		'Interstellar Factors Contact': 'facilitator',
		Livery: 'livery',
		Market: 'commodities',
		'Material Trader': 'materialtrader',
		Missions: 'missions',
		'Missions Generated': 'missionsgenerated',
		'On Dock Mission': 'ondockmission',
		Outfitting: 'outfitting',
		'Pioneer Supplies': 'pioneersupplies',
		Powerplay: 'powerplay',
		'Redemption Office': 'voucherredemption',
		'Refinery Contact': 'refinery',
		Refuel: 'refuel',
		Repair: 'repair',
		Restock: 'rearm',
		'Search and Rescue': 'searchrescue',
		Shipyard: 'shipyard',
		Shop: 'shop',
		'Social Space': 'socialspace',
		'Squadron Bank': 'squadronbank',
		'Station Menu': 'stationmenu',
		'Station Operations': 'stationoperations',
		'System Colonisation': 'registeringcolonisation',
		'Technology Broker': 'techbroker',
		Tuning: 'tuning',
		'Universal Cartographics': 'exploration',
		'Vista Genomics': 'vistagenomics',
		Workshop: 'engineer'
	})
);

/** A journal `StationServices` symbol as stored; the journal writes a few in camel case. */
export function serviceFromJournal(symbol: string): string {
	return symbol.toLowerCase();
}

/** A Spansh service name as stored; one we can't map is kept, lowercased, as Spansh names it. */
export function serviceFromSpansh(name: string): string {
	return FROM_SPANSH.get(name) ?? name.toLowerCase();
}
