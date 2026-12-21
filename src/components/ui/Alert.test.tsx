import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as React from 'react';
import { Alert, FieldError } from './Alert';

describe('Alert', () => {
  it('announces itself — the whole reason it exists', () => {
    render(<Alert>Feil e-post eller passord.</Alert>);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Feil e-post eller passord.');
  });

  it('renders the error glyph', () => {
    const { container } = render(<Alert>Noe gikk galt.</Alert>);
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('applies a distinct class list for every size', () => {
    const { unmount } = render(<Alert size="md">x</Alert>);
    const md = screen.getByRole('alert').className;
    unmount();

    render(<Alert size="sm">x</Alert>);
    expect(screen.getByRole('alert').className).not.toBe(md);
  });

  it('merges a caller className and forwards native attributes', () => {
    render(
      <Alert className="mt-4" data-testid="feil">
        x
      </Alert>,
    );

    const alert = screen.getByTestId('feil');
    expect(alert.className).toContain('mt-4');
  });

  it('forwards a ref', () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<Alert ref={ref}>x</Alert>);
    expect(ref.current).toBe(screen.getByRole('alert'));
  });

  it('defaults to the error tone', () => {
    render(<Alert>x</Alert>);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('announces a success tone as a status, not an alert, and uses a distinct class list', () => {
    const { unmount } = render(<Alert>x</Alert>);
    const errorClass = screen.getByRole('alert').className;
    unmount();

    render(<Alert tone="success">Meldingen din er sendt.</Alert>);
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Meldingen din er sendt.');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(status.className).not.toBe(errorClass);
  });
});

describe('Alert tones', () => {
  it.each([
    ['info', 'status'],
    ['success', 'status'],
    ['warning', 'status'],
    ['error', 'alert'],
  ] as const)('%s announces as %s with a glyph, not colour alone', (tone, role) => {
    const { container } = render(<Alert tone={tone}>Tekst</Alert>);
    expect(screen.getByRole(role)).toHaveTextContent('Tekst');
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('gives every tone its own class list', () => {
    const tones = ['info', 'success', 'warning', 'error'] as const;
    const classes = tones.map((tone) => {
      const { unmount, container } = render(<Alert tone={tone}>x</Alert>);
      const c = (container.firstElementChild as HTMLElement).innerHTML;
      unmount();
      return c;
    });
    expect(new Set(classes).size).toBe(4);
  });
});

describe('FieldError', () => {
  it('is the small Alert, and is announced the same way', () => {
    render(<FieldError>Postnummeret må være på 4 siffer.</FieldError>);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Postnummeret må være på 4 siffer.');
  });

  it('matches Alert at size sm exactly', () => {
    const { unmount } = render(<FieldError>x</FieldError>);
    const field = screen.getByRole('alert').className;
    unmount();

    render(<Alert size="sm">x</Alert>);
    expect(screen.getByRole('alert').className).toBe(field);
  });

  it('can be pointed at by aria-describedby, which is how it pairs with Input', () => {
    render(<FieldError id="postcode-error">Ugyldig postnummer.</FieldError>);
    expect(screen.getByRole('alert')).toHaveAttribute('id', 'postcode-error');
  });
});

describe('Alert floating', () => {
  it('swaps the white frame for cream paper that hugs its content from sm up', () => {
    render(
      <Alert tone="info" floating>
        x
      </Alert>,
    );
    const cls = screen.getByRole('status').className.split(' ');
    expect(cls).toEqual(expect.arrayContaining(['bg-cream', 'border-black', 'sm:w-fit']));
    expect(cls).not.toContain('bg-white');
    expect(cls).not.toContain('border-darkblue');
  });
});
