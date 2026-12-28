import { measurementSpecs, environmentSpecs, mechanicalSpecs } from './hsmwz-211';
import type { Product } from '@/lib/content-types';

export const temperatureVibration: Product = {
  slug: 'hsmwz-121',
  model: 'HSMWZ-121',
  category: 'vibration',
  name: 'RS485 Temperature and Vibration Sensor',
  summary: 'Monitor temperature and three-axis vibration over RS485. Connect to a PLC or a PC for local monitoring and transfer readings to a server for remote diagnostics.',
  intro: 'Mount the sensor on the machine using its magnetic base. For a wireless link, add a separate converter between the RS485 output and the wireless receiver.',
  highlights: ['Three axes: X, Y and Z', 'Magnetic mounting', 'Five-pin M12 connector'],
  specs: [
    { title: 'Communication', rows: [
      { label: 'Communication interface', value: 'RS485' },
      { label: 'Default Modbus address', value: '1' },
      { label: 'Default baud rate', value: '9600 bps' },
      { label: 'Serial format', value: '8N1' },
    ] },
    ...measurementSpecs,
    environmentSpecs,
    { ...mechanicalSpecs, rows: [
      { label: 'Connection', value: 'M12 (5-pin)' },
      ...mechanicalSpecs.rows,
    ] },
  ],
  image: '/images/products/hsmwz-121.jpg',
  gallery: ['/images/products/hsmwz-121-views.jpg'],
  applications: ['PLC monitoring', 'PC diagnostics', 'Vibration display and alarms'],
};
