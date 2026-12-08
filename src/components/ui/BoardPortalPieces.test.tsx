import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthSheet } from './AuthSheet';
import { HairlineStats } from './HairlineStats';

describe('HairlineStats', () => {
  it('links a number into the page that handles it, and shows «–» for one it could not read', () => {
    render(
      <MemoryRouter>
        <HairlineStats
          label="Dette venter"
          stats={[
            { key: 'a', label: 'Nye meldinger', value: 2, to: '/styreportal/meldinger' },
            { key: 'b', label: 'Søknader', value: null },
          ]}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Nye meldinger: 2' })).toHaveAttribute(
      'href',
      '/styreportal/meldinger',
    );
    expect(screen.getByText('–')).toBeInTheDocument();
    expect(screen.getByText('Nye meldinger').tagName).toBe('DT');
  });

  it('with focus, lights the cells that wait on someone and dims an idle zero', () => {
    render(
      <MemoryRouter>
        <HairlineStats
          focus
          stats={[
            { key: 'a', label: 'Nye meldinger', value: 2, attention: true },
            { key: 'b', label: 'Søknader', value: 0, attention: true },
            { key: 'c', label: 'Aktive', value: 40 },
          ]}
        />
      </MemoryRouter>,
    );
    const cell = (label: string) => screen.getByText(label).parentElement!;
    expect(cell('Nye meldinger').className).toContain('bg-white/10');
    expect(cell('Søknader').className).toContain('text-white/60');
    expect(cell('Aktive').className).not.toMatch(/bg-white\/10|text-white\/60/);
  });

  it('flags a waiting number only when it is not zero', () => {
    const { container } = render(
      <HairlineStats
        stats={[
          { key: 'a', label: 'Nye', value: 3, attention: true },
          { key: 'b', label: 'Søknader', value: 0, attention: true },
        ]}
      />,
    );
    expect(container.querySelectorAll('.bg-orange')).toHaveLength(1);
  });
});

describe('AuthSheet', () => {
  it('puts the page title on the band and the form on a titled sheet', () => {
    render(
      <AuthSheet eyebrow="Min side" title="Glemt passord?" sheetTitle="Få en lenke på e-post">
        <button type="button">Send lenke</button>
      </AuthSheet>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Glemt passord?' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Få en lenke på e-post' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send lenke' })).toBeInTheDocument();
  });
});
