import { type Id, Preconditions, type Primitive, type RegionCode } from "@commutelive/common";

export function makeRegionalId(region: RegionCode, ...idComponents: Primitive[]): Id {
    const idComponentRegex = /^[a-zA-Z0-9_-]+$/;
    Preconditions.assert(
        idComponents.every(s => idComponentRegex.test(s?.toString() ?? "")),
        `Id components must match ${idComponentRegex}. Received ${idComponents}`,
    );
    return [region, ...idComponents].join("|") as Id;
}

export function parseRegionalId(id: Id): [RegionCode, string[]];
export function parseRegionalId(region: RegionCode, id: Id): string[];
export function parseRegionalId(regionOrId: Id | RegionCode, id?: Id): [RegionCode, string[]] | string[] {
    if (id == null) {
        return regionOrId.split("|");
    }

    const [region, ...idComponents] = id.split("|");
    Preconditions.assert(region === regionOrId, `Expected region ${regionOrId}, got ${region}`);
    return idComponents;
}
