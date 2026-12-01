/** Catalog systems with known search URL patterns. `{q}` is the encoded search text. */
export const OPACS = [
  { id: "bibliocommons", label: "BiblioCommons", hint: "yourlibrary.bibliocommons.com", path: "/v2/search?searchType=smart&query={q}" },
  { id: "aspen", label: "Aspen Discovery", hint: "catalog.yourlibrary.org", path: "/Search/Results?lookfor={q}&searchIndex=Keyword" },
  { id: "vega", label: "Polaris Vega", hint: "yourlibrary.na.iiivega.com", path: "/search?query={q}&searchType=everything" },
  { id: "polaris", label: "Polaris PowerPAC", hint: "catalog.yourlibrary.org", path: "/polaris/search/searchresults.aspx?term={q}&by=KW" },
  { id: "sirsi", label: "SirsiDynix Enterprise", hint: "yourlibrary.ent.sirsi.net", path: "/client/en_US/default/search/results?qu={q}" },
  { id: "koha", label: "Koha", hint: "catalog.yourlibrary.org", path: "/cgi-bin/koha/opac-search.pl?q={q}" },
  { id: "evergreen", label: "Evergreen", hint: "catalog.yourlibrary.org", path: "/eg/opac/results?query={q}&qtype=keyword" },
  { id: "worldcat", label: "WorldCat Discovery", hint: "yourlibrary.on.worldcat.org", path: "/search?queryString={q}" },
] as const;
export type OpacId = typeof OPACS[number]["id"];

export function opacUrl(id: OpacId, domain: string, query: string) {
  const o = OPACS.find((x) => x.id === id)!;
  const host = domain.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
  if (!host) return "";
  return `https://${host}${o.path.replace("{q}", encodeURIComponent(query.trim()))}`;
}
