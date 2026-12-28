import type { Product, SpecGroup } from '@/lib/content-types';

export const measurementSpecs: readonly SpecGroup[] = [
  {
    title: 'Vibration measurement',
    rows: [
      { label: 'Axes', value: 'X / Y / Z' },
      { label: 'Acceleration range', value: '±16 g' },
      { label: 'Frequency response', value: '10 Hz – 1.6 kHz' },
      { label: 'Samples per acquisition', value: '512 / 1024 / 2048 / 4096' },
      { label: 'Measurement error', value: '< 5%' },
    ],
  },
  {
    title: 'Temperature measurement',
    rows: [
      { label: 'Sensing method', value: 'Digital, temperature compensated' },
      { label: 'Measurement range', value: '−40 … +85 °C' },
      { label: 'Accuracy', value: '±1 °C' },
    ],
  },
];

const wirelessSpecs: readonly SpecGroup[] = [
  {
    title: 'Radio link',
    rows: [
      { label: 'Modulation', value: 'LoRa' },
      { label: 'Network protocol', value: 'FanMesh' },
      { label: 'Frequency band', value: '470–510 MHz' },
      { label: 'Maximum transmit power', value: '22 dBm (automatic power control)' },
      { label: 'Receiver sensitivity', value: '−110 dBm @ 7.8 kbps' },
      { label: 'Air data rate', value: '7.8 kbps' },
      { label: 'Point-to-point range (open field)', value: '2,000 m' },
    ],
  },
  {
    title: 'Battery',
    rows: [
      { label: 'Cell type and voltage', value: '3.6 V Li-SOCl₂' },
      { label: 'Cell model and capacity', value: 'ER34615 · 19,000 mAh' },
      { label: 'Battery life (default settings)', value: '≥ 5 years' },
      { label: 'Sleep current', value: '< 1.5 μA' },
    ],
  },
];

export const environmentSpecs: SpecGroup = {
  title: 'Environment',
  rows: [
    { label: 'Operating temperature', value: '−40 … +85 °C' },
    { label: 'Storage temperature', value: '−40 … +105 °C' },
    { label: 'Humidity (non-condensing)', value: '≤ 95% RH' },
  ],
};

export const mechanicalSpecs: SpecGroup = {
  title: 'Mechanical',
  rows: [
    { label: 'Diameter × height', value: 'Ø43 × 98 mm' },
    { label: 'Mounting', value: 'Magnetic, adhesive or screw' },
    { label: 'Mounting stud', value: 'M6 × 8 mm' },
    { label: 'Ingress protection', value: 'IP67' },
  ],
};

export const wirelessTemperatureVibration: Product = {
  slug: 'hsmwz-211',
  model: 'HSMWZ-211',
  category: 'vibration',
  name: 'Wireless temperature and vibration sensor',
  summary: 'Measure temperature and three-axis vibration. Send readings to a gateway over the FanMesh wireless network.',
  intro: 'The sensor reports acceleration, velocity and displacement on three axes, along with temperature, battery voltage and signal strength.',
  highlights: ['LoRa / FanMesh', 'IP67'],
  image: '/images/products/hsmwz-211-side.jpg',
  gallery: ['/images/products/hsmwz-211-upright.jpg'],
  specs: [
    ...measurementSpecs,
    ...wirelessSpecs,
    environmentSpecs,
    { ...mechanicalSpecs, rows: [...mechanicalSpecs.rows, { label: 'Weight including battery', value: '300 g' }] },
    {
      title: 'Estimated battery life (12.8 kHz, 4096 samples)',
      rows: [
        { label: '5 min · Power saving', value: '110 μA · 9 years' },
        { label: '5 min · Precision', value: '225 μA · 4.8 years' },
        { label: '10 min · Power saving', value: '55 μA · >10 years' },
        { label: '10 min · Precision', value: '115 μA · 9.4 years' },
      ],
    },
  ],
};
