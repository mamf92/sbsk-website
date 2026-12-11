import { describe, expect, it } from 'vitest';
import { FEATURES, resolveFeatures, type FeatureKey } from './features';

describe('feature flags', () => {
  it('gives every flag its own environment variable', () => {
    const names = Object.values(FEATURES).map((feature) => feature.env);
    expect(new Set(names).size).toBe(names.length);
    names.forEach((name) => expect(name).toMatch(/^VITE_ENABLE_[A-Z0-9_]+$/));
  });

  it('builds the live column by default', () => {
    const flags = resolveFeatures({});
    for (const [key, feature] of Object.entries(FEATURES)) {
      expect(flags[key as FeatureKey]).toBe(feature.live);
    }
  });

  it('builds the preview column for VITE_FEATURE_SET=preview', () => {
    const flags = resolveFeatures({ VITE_FEATURE_SET: 'preview' });
    for (const [key, feature] of Object.entries(FEATURES)) {
      expect(flags[key as FeatureKey]).toBe(feature.preview);
    }
  });

  it("lets a flag's own variable override either column", () => {
    expect(resolveFeatures({ VITE_ENABLE_REDESIGN: 'true' }).newDesign).toBe(true);
    expect(resolveFeatures({ VITE_ENABLE_CONTACT_FORM: 'false' }).contactForm).toBe(false);
    expect(
      resolveFeatures({ VITE_FEATURE_SET: 'preview', VITE_ENABLE_REDESIGN: 'false' }).newDesign,
    ).toBe(false);
  });

  it('ignores anything but true and false', () => {
    expect(resolveFeatures({ VITE_ENABLE_CONTACT_FORM: '1' }).contactForm).toBe(
      FEATURES.contactForm.live,
    );
  });

  // Member push needs English texts and a board phone test first (push-notifications plan).
  it('keeps member push off on the live site', () => {
    expect(FEATURES.memberPush.live).toBe(false);
  });
});
