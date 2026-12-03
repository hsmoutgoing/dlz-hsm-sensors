export interface SelectionNote {
  slug: string;
  topic: string;
  title: string;
  summary: string;
  published: string;
  image: string;
  sections: readonly { heading: string; paragraphs: readonly string[] }[];
  example: { heading: string; text: string };
  checklist: readonly string[];
  models: readonly string[];
  guide: { label: string; anchor: string };
}

// Original English editions. Dates belong to the publication, not the build.
export const selectionNotes: readonly SelectionNote[] = [
  {
    slug: 'when-pressure-is-not-tank-level',
    topic: 'Tank level',
    title: 'When pressure is not tank level',
    summary: 'A submersible probe measures the weight of liquid above it. Work out what density, tank pressure and probe position will do to the reading before specifying the range.',
    published: '2026-12-03',
    image: '/images/wide-guide-level.webp',
    sections: [
      { heading: 'Draw the zero on the tank', paragraphs: [
        'Start with a section through the vessel. Mark the lowest level the operator needs to see, the highest operating level and the sensing diaphragm. A probe suspended above a layer of sediment will not measure the liquid below its diaphragm. Cable length to the junction box is a separate dimension; it is not the calibrated span.',
        'For a vented tank and a probe referenced to atmosphere, gauge pressure equals density × gravity × liquid height above the diaphragm. The HPS10 uses a vented cable for that reference. Plan a dry termination that lets the vent breathe; sealing the vent to keep water out also isolates the reference from atmosphere.',
      ] },
      { heading: 'Find what else can change the reading', paragraphs: [
        'A pressure instrument cannot tell a taller column from a denser liquid. Ask for the density range at operating temperature, not just the name on the delivery drum. If two liquids stratify, each layer contributes its own head. A single density correction cannot locate their interface.',
        'A gas blanket adds pressure even if the liquid surface stays still. A vented probe alone does not subtract it. For a closed vessel, ask about a differential-pressure installation that also senses the headspace. The PDD3051 is a candidate, but tap elevations, condensate in the reference leg and the vessel pressure limit must be checked before choosing its range.',
      ] },
    ],
    example: { heading: 'A four-metre tank that appears half a metre too full', text: 'Suppose a probe reads metres of water, using 1,000 kg/m³ for its calibration. At a true height of 4.0 m, a liquid at 1,125 kg/m³ produces the same head as 4.5 m of water. The extra 0.5 m is a scaling error, not a span the probe has lost. Changing the zero fixes only one point.' },
    checklist: ['Mark diaphragm, low level, high level and cable termination on a sketch.', 'Give minimum and maximum density, temperature and headspace pressure.', 'State the required display units and what levels should correspond to 4 and 20 mA.'],
    models: ['hps10-submersible-level-transmitter', 'pdd3051-differential-pressure-transmitter'],
    guide: { label: 'Compare level measurement principles', anchor: 'level-principles' },
  },
  {
    slug: 'rtd-probe-or-temperature-transmitter',
    topic: 'Temperature signals',
    title: 'An RTD probe or a 4–20 mA transmitter?',
    summary: 'Start at the input card, not at the pipe. A bare platinum element and a head-mounted transmitter can fit the same tapping but need different wiring and controller settings.',
    published: '2026-12-03',
    image: '/images/products/tpt10-integrated-temperature-transmitter.jpg',
    sections: [
      { heading: 'Identify which end measures resistance', paragraphs: [
        'A TPS10 is a resistance probe. An RTD input or a separate transmitter excites the element and interprets that resistance as temperature. A conventional current input cannot do that job. Record the card part number, element type and wire count before ordering: a Pt1000 is not a higher-range Pt100.',
        'With a two-wire connection the input sees lead resistance as part of the element. A three-wire input compensates on the assumption of matched leads. Four-wire sensing separates excitation and voltage measurement. Extra conductors are useful only when the receiving instrument supports the chosen connection.',
      ] },
      { heading: 'Decide where conversion belongs', paragraphs: [
        'For a long run into an existing current input, the TPT10 converts the probe signal in the head. The pair to the panel then carries current rather than the RTD resistance. Check the temperature at the head as well as at the tip: the catalogue lists −20 to +60 °C ambient for the head. An element suited to a hot pipe does not give its electronics the same rating.',
        'A current loop still needs voltage to operate. At 20 mA, a 250 Ω input drops 5 V. Add the cable drop and any other series loads, then check the remaining voltage at the transmitter against the specified supply limits. Confirm which device powers the loop rather than ordering on “two wire” alone.',
      ] },
    ],
    example: { heading: 'What should 12 mA mean?', text: 'For a linear transmitter ordered as 4 mA = −20 °C and 20 mA = +80 °C, 12 mA is halfway through a 100-degree span: +30 °C. A PLC left at 0 to 100 °C will show +50 °C instead. Write the two endpoints, including units, on both the RFQ and the input schedule.' },
    checklist: ['Give the input card and its supported RTD wiring or current-loop mode.', 'Specify immersion length, connection, process temperature and ambient at the head.', 'For a transmitter, give the supply, total loop load and both calibrated endpoints.'],
    models: ['tps10-rtd-temperature-sensor', 'tpt10-integrated-temperature-transmitter'],
    guide: { label: 'Compare output signals', anchor: 'outputs' },
  },
  {
    slug: 'specifying-a-low-flow-alarm',
    topic: 'Cooling-water flow',
    title: 'Specify the low-flow alarm, not just the pipe size',
    summary: 'Turn a coolant requirement in litres per minute into a velocity, a switching decision and a response time that the machine designer can check.',
    published: '2026-12-03',
    image: '/images/wide-detail-flow.webp',
    sections: [
      { heading: 'Translate the process requirement into probe conditions', paragraphs: [
        'A thermal flow switch detects how fast the moving medium carries heat away from its probe. The HSM10 catalogue gives ranges in metres per second, separately for water, oil and gas. “Five litres per minute” does not define that speed without a pipe bore, and the same velocity in water and oil is not the same thermal duty.',
        'Use the actual internal diameter of the line, not the outside diameter or the thread on the switch. Flow divided by cross-sectional area gives mean velocity in a full pipe. The probe senses local conditions; tell the supplier about elbows, reducers, air pockets and available insertion depth instead of treating the calculation as a field calibration.',
      ] },
      { heading: 'Separate a warning from a trip', paragraphs: [
        'If the controller needs only one contact when coolant falls below a limit, start with the single-set-point HSM10. Specify the required trip velocity and whether technicians must adjust it on site. For an early warning followed by a second switching action, the HSM20 offers two adjustable thresholds on one probe. Two outputs on the same probe are not two independent protection channels.',
        'Match the selected relay or transistor output to the receiving input. A PLC digital input that expects sourcing current is not interchangeable with one that expects sinking current. Ask for the state on loss of power as well as at no flow. Check the permitted detection delay against the complete response, including the probe, switching delay and controller logic.',
      ] },
    ],
    example: { heading: 'Same alarm flow, different velocity', text: 'In a full 20 mm bore, 6 L/min is 0.0001 m³/s divided by an area of about 0.000314 m²: roughly 0.32 m/s. In a 40 mm bore the area is four times larger, so the same alarm flow is only about 0.08 m/s. Confirm that the chosen probe can repeat the lower threshold under actual installation conditions.' },
    checklist: ['Give the fluid, concentration, temperature, pipe bore and mounting position.', 'Specify normal flow, warning and trip values with units and maximum allowable delay.', 'Name the input type, supply and required switch states at low flow and power loss.'],
    models: ['hsm10-thermal-flow-switch', 'hsm20-thermal-flow-switch-dual'],
    guide: { label: 'Compare relay and transistor outputs', anchor: 'outputs' },
  },
  {
    slug: 'ip-rating-for-wet-installations',
    topic: 'Ingress protection',
    title: 'Specify where the water reaches',
    summary: 'A wet probe, a washed-down instrument head and a submerged cable joint present different problems. Describe each exposure before choosing an IP rating.',
    published: '2026-12-03',
    image: '/images/wide-guide-ip.webp',
    sections: [
      { heading: 'Divide the assembly at its seals', paragraphs: [
        'On a pipe-mounted switch, process liquid contacts the probe and the process seal. Water from outside the pipe reaches the housing and connector instead. Process pressure, wetted-material compatibility and enclosure ingress protection answer three different questions. An IP number does not tell you whether the process thread will hold pressure or a cleaning agent will attack a seal.',
        'Walk the cable route. Mark where a connector sits, where a cable changes to a junction box, and how high floodwater could rise. A rated instrument body does not make an unsealed splice or open connector suitable for immersion. Ask for the rating of the assembly with the actual mating connector and cable entry fitted.',
      ] },
      { heading: 'Describe the water test the duty resembles', paragraphs: [
        'In IP65, IP67 and IP68 the first digit, 6, denotes dust-tight construction. The second digit distinguishes water jets, temporary immersion and immersion under specified conditions. These are different tests: do not assume an immersion rating also covers a cleaning jet, steam or a detergent.',
        'For permanent immersion, get the permitted depth and duration for the exact build. The HPS10 is intended for submerged level measurement and uses a vented cable. The immersed end and the breathing end do different jobs; the termination needs a dry location. The HSM10, by contrast, is a pipe-mounted flow switch listed as IP67, not a general-purpose continuously submerged assembly.',
      ] },
    ],
    example: { heading: 'A pump pit that floods overnight', text: 'Suppose the switch normally sees only splashes, but the pit can fill to 1.5 m above its connector for eight hours. “Outdoor, IP67” leaves the exceptional event out of the specification. Record both conditions and the depth of the lowest cable joint. If no suitable assembled rating is available, consider moving the connection above the maximum flood line.' },
    checklist: ['Distinguish rain, jets, occasional flooding and continuous immersion.', 'Record water depth, duration, temperature and any cleaning chemicals.', 'Identify every submerged joint and request written conditions for the assembled instrument.'],
    models: ['hps10-submersible-level-transmitter', 'hsm10-thermal-flow-switch'],
    guide: { label: 'Read the ingress protection guide', anchor: 'ingress-protection' },
  },
];

export function getSelectionNote(slug: string) {
  return selectionNotes.find((note) => note.slug === slug);
}

export function notePath(note: SelectionNote) {
  return `/blog/${note.slug}`;
}
