export const withdrawnModels = new Set([
  'HWS10', 'HLS01', 'HTS11', 'HWT20', 'HWT2088', 'HWT100', 'HPS20', 'HPS2088', 'HCT40',
  'PDD1020', 'PCC216', 'PCC100', 'TPT2088', 'TPT100', 'HSM300', 'HSM1000', 'HSM-PTZ-M',
]);

export function currentModel(text: string) {
  return text.replace(/\bUB(?=(?:120|200|300|500|1000|2000|4000)(?!\d)|\s+(?:ultrasonic|series|超声波|超音波|Ultraschall|ultrasons|ultrasónicos))/gi, 'HSMUF').replaceAll('HSM HSMUF', 'HSMUF');
}
