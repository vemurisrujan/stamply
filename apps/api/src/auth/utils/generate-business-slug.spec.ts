import { generateBusinessSlug } from './generate-business-slug';

describe('generateBusinessSlug', () => {
  it('should normalize a business name', () => {
    expect(generateBusinessSlug('Sunrise Coffee')).toMatch(
      /^sunrise-coffee-[a-f0-9]{6}$/,
    );
  });

  it('should normalize special characters', () => {
    expect(generateBusinessSlug('Café & Bakery!')).toMatch(
      /^cafe-bakery-[a-f0-9]{6}$/,
    );
  });

  it('should handle names containing only special characters', () => {
    expect(generateBusinessSlug('!!!')).toMatch(/^business-[a-f0-9]{6}$/);
  });

  it('should generate different suffixes for repeated names', () => {
    const firstSlug = generateBusinessSlug('Sunrise Coffee');
    const secondSlug = generateBusinessSlug('Sunrise Coffee');

    expect(firstSlug).not.toBe(secondSlug);
  });

  it('should never exceed 100 characters', () => {
    const businessName = 'a'.repeat(150);
    const slug = generateBusinessSlug(businessName);

    expect(slug).toHaveLength(100);
    expect(slug).toMatch(/^a{93}-[a-f0-9]{6}$/);
  });

  it('should remove a trailing hyphen after truncation', () => {
    const businessName = `${'a'.repeat(92)} b`;
    const slug = generateBusinessSlug(businessName);

    expect(slug).not.toMatch(/--/);
    expect(slug).toMatch(/^[a-z0-9]+-[a-f0-9]{6}$/);
    expect(slug.length).toBeLessThanOrEqual(100);
  });
});
