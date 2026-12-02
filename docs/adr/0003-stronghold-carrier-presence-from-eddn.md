# Stronghold Carrier presence is read from EDDN by name

The journal has no type for a Stronghold Carrier. Among FSS signals it is a `StationMegaShip`, like any dockable megaship. When docked, its `StationType` is a planetary port (`SurfaceStation`, sometimes `CraterPort`). Its name is the only mark, and the client writes that name in its own language: "Stronghold Carrier", "Hochburg-Carrier", "Porte-vaisseaux de forteresse", "Portanaves bastión", "Transportadora da potência", "Носитель-база", or the key `$ShipName_StrongholdCarrier…`. EDDI and Ardent recognise it the same way.

So the listener records a carrier as **present** when a name from that list appears:

- in `fsssignaldiscovered/1`, which every visitor's client sends on arrival;
- as the station of a journal `Docked` event;
- as the station of a docked `Location` event.

It records the carrier as **absent** in two cases. One is an FSS batch that is the system's arrival list (the nav beacon plus at least one permanent station) without the carrier. The other is a system observed in a state other than Stronghold, as carriers only sit in Strongholds. Presence has its own `observedAt` and is written newer-only. A tie at the same timestamp goes to presence, because the game can split one arrival list over several messages.

We checked this against 25 minutes of live EDDN on 2026-12-02. 32 systems showed a carrier, all of them Strongholds. 64 other Strongholds sent arrival lists without one. No carrier system sent an arrival list that left its carrier out.

We store a Stronghold Carrier as the station type `StrongholdCarrier`, from EDDN and Spansh alike (Spansh calls it a "Planetary Outpost"), so the two sources don't overwrite each other's type.

## Considered Options

- **Signal or station type alone**: they don't tell a carrier from a megaship or a planetary port.
- **Spansh's station list**: Spansh never removes stations, so a carrier that has left would still look present. Spansh doesn't set presence.
- **Presence only, never absence**: a carrier that moves would stay marked forever. That would wrongly block Undermining there.

## Consequences

The names and the arrival-list rule live in one place in the listener (`stronghold-carrier.ts`), so a new localisation or a new journal type is a one-line change. The tie rule lives in the database write alone. The arrival-list rule also drops stored megaships, Resource Extraction Sites and conflict zones that a newer arrival list leaves out, as the store keeps current state only. The weakest part is absence from arrival lists: a list split so that its stations arrive without the carrier, with the carrier's part never sent, would mark the carrier absent until the next visitor arrives. A split list would drop the left-out signals the same way.
