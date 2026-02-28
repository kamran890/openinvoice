export type VatCodeDef = {
  code: string;
  label: string;
  percent: number;
  note: string;
};

// Source basis: Finnish Tax Administration invoice guidance and EU VAT invoice wording guidance.
export const VAT_CODES: VatCodeDef[] = [
  {
    code: 'STD',
    label: 'Domestic Finland VAT',
    percent: 25.5,
    note: 'VAT 25.5% (Finland standard rate)'
  },
  {
    code: 'SMALL_BUSINESS',
    label: 'Small business VAT exemption',
    percent: 0,
    note: 'VAT exempt - small-scale business'
  },
  {
    code: 'EU_INTRA',
    label: 'Intra-Community supply (EU B2B)',
    percent: 0,
    note: 'VAT 0%, intra-Community supply'
  },
  {
    code: 'RC_EU_B2B_SERVICE',
    label: 'EU B2B service reverse charge',
    percent: 0,
    note: 'Reverse charge (Article 44 and 196 VAT Directive)'
  },
  {
    code: 'OUTSIDE_EU',
    label: 'Supply outside EU scope',
    percent: 0,
    note: 'VAT 0%, supply outside EU'
  }
];

export function getVatCode(code: string | undefined | null): VatCodeDef {
  if (!code) return VAT_CODES[0];
  const normalized = String(code).trim().toUpperCase().replace(/^FI_/, '');
  return VAT_CODES.find((item) => item.code === normalized) ?? VAT_CODES[0];
}
