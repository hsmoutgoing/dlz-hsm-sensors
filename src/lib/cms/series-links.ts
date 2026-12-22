const unverifiedDefaults: Readonly<Record<string, readonly string[]>> = {
  gofa: ["mps10-rod-displacement-transducer", "mds10-draw-wire-transducer", "mms10-magnetostrictive-displacement-transducer"],
  "emax-3": ["hws10-float-level-switch", "hsm10-thermal-flow-switch", "s400-flow-controller"],
  genix: ["dog200-dissolved-oxygen-meter", "phg-2091pro-ph-orp-controller", "hsm1000-long-range-methane-detector"],
  azipod: ["hsm20-thermal-flow-switch-dual", "hsm30-thermal-flow-switch-digital", "hws10-float-level-switch"],
  "digital-powertrain": ["hsm30-thermal-flow-switch-digital", "er-displacement-sensor", "esc-displacement-sensor"],
};

export function confirmedSeriesLinks(slug: string, links: readonly string[] = [], confirmed = false) {
  const defaults = unverifiedDefaults[slug];
  if (!confirmed && defaults && links.length === defaults.length && defaults.every(key => links.includes(key))) return [];
  return links;
}
