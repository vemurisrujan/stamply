import { randomBytes } from 'node:crypto';

const MAX_SLUG_LENGTH = 100;
const SUFFIX_LENGTH = 6;
const SEPARATOR_LENGTH = 1;

export function generateBusinessSlug(businessName: string): string {
  const normalizedName = businessName
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const suffix = randomBytes(3).toString('hex');

  const maxBaseLength = MAX_SLUG_LENGTH - SUFFIX_LENGTH - SEPARATOR_LENGTH;

  const baseSlug =
    (normalizedName || 'business')
      .slice(0, maxBaseLength)
      .replace(/-+$/g, '') || 'business';

  return `${baseSlug}-${suffix}`;
}
