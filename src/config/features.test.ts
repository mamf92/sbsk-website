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

  it('builds the v2 column for VITE_FEATURE_SET=v2', () => {
    const flags = resolveFeatures({ VITE_FEATURE_SET: 'v2' });
    for (const [key, feature] of Object.entries(FEATURES)) {
      expect(flags[key as FeatureKey]).toBe(feature.v2);
    }
  });

  it("lets a flag's own variable override either column", () => {
    expect(resolveFeatures({ VITE_ENABLE_REDESIGN: 'true' }).newDesign).toBe(true);
    expect(resolveFeatures({ VITE_ENABLE_CONTACT_FORM: 'false' }).contactForm).toBe(false);
    expect(
      resolveFeatures({ VITE_FEATURE_SET: 'v2', VITE_ENABLE_REDESIGN: 'false' }).newDesign,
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

  // Martin, 15 Dec 2026: the MVP at the root has no sign-in and no app. The board and members
  // sign in at /v2/, which also carries the installable app and push.
  it('keeps sign-in and the app out of the MVP and in v2', () => {
    for (const key of ['memberPortal', 'boardPortal', 'app'] as const) {
      expect(FEATURES[key].live).toBe(false);
      expect(FEATURES[key].v2).toBe(true);
    }
  });

  it('never lets push be on in a column where the app is off', () => {
    for (const set of ['live', 'v2'] as const) {
      if (!FEATURES.app[set]) {
        expect(FEATURES.boardPush[set]).toBe(false);
        expect(FEATURES.memberPush[set]).toBe(false);
      }
    }
  });
});
