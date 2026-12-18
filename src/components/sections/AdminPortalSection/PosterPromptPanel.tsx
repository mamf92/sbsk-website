import * as React from 'react';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Buttons';
import { ChoiceChips } from '../../ui/ChoiceChips';
import { FormField } from '../../ui/FormField';
import { Input } from '../../ui/Input';
import { Panel } from '../../ui/Panel';
import { Textarea } from '../../ui/Textarea';
import {
  POSTER_FIELD_MAX_LENGTH,
  POSTER_WISHES_MAX_LENGTH,
  buildPosterPrompt,
  isLongPosterLine,
  type PosterDetails,
  type PosterFileType,
  type PosterFormat,
} from '../../../utils/posterPrompt';

type Status = 'idle' | 'copied' | 'empty' | 'failed';
type TextKey = 'title' | 'tagline' | 'date' | 'time' | 'place' | 'wishes';

const OPTIONAL = '(valgfritt)';
const EMPTY: Record<TextKey, string> = {
  title: '',
  tagline: '',
  date: '',
  time: '',
  place: '',
  wishes: '',
};
const FORMATS = [
  { value: 'portrait', label: 'Stående' },
  { value: 'landscape', label: 'Liggende' },
] as const;
const FILE_TYPES = [
  { value: 'image', label: 'Bilde (PNG)' },
  { value: 'pdf', label: 'PDF' },
] as const;

/**
 * Event details in, the club's whole finished-poster prompt out, on the clipboard. The board
 * pastes it into their own AI tool, so this never calls a paid API and holds no key.
 * Every field is optional and an empty one is left out of the prompt. The text fields are
 * what goes ON the poster; «Motiv og stemning» only steers the picture. The tips say what
 * image models do well: a few large words, not long sentences.
 */
export default function PosterPromptPanel({ bare = false }: { bare?: boolean } = {}) {
  const id = React.useId();
  const [values, setValues] = React.useState(EMPTY);
  const [format, setFormat] = React.useState<PosterFormat>('portrait');
  const [file, setFile] = React.useState<PosterFileType>('image');
  const [status, setStatus] = React.useState<Status>('idle');

  const set =
    (key: TextKey) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setValues((prev) => ({ ...prev, [key]: value }));
      setStatus('idle');
    };

  async function copy(event: React.FormEvent) {
    event.preventDefault();
    const details: PosterDetails = { ...values, format, file };
    const prompt = buildPosterPrompt(details);
    if (!prompt) {
      setStatus('empty');
      return;
    }
    try {
      await navigator.clipboard.writeText(prompt);
      setStatus('copied');
    } catch {
      // Insecure origin or a blocked clipboard: say so rather than pretending it worked.
      setStatus('failed');
    }
  }

  function line(key: TextKey, label: string, placeholder: string, longTip = false) {
    const fieldId = `${id}-${key}`;
    const long = longTip && isLongPosterLine(values[key]);
    return (
      <FormField
        id={fieldId}
        label={label}
        optional={OPTIONAL}
        input={
          <Input
            id={fieldId}
            value={values[key]}
            maxLength={POSTER_FIELD_MAX_LENGTH}
            placeholder={placeholder}
            aria-describedby={long ? `${fieldId}-tip` : undefined}
            onChange={set(key)}
          />
        }
        after={
          long ? (
            <p id={`${fieldId}-tip`} className="font-body text-sm" aria-live="polite">
              Lang tekst blir ofte stavet feil på plakaten. Prøv færre ord.
            </p>
          ) : null
        }
      />
    );
  }

  const body = (
    <form className="flex flex-col gap-6" onSubmit={copy} noValidate>
      <p className="font-body">
        Alle feltene er valgfrie. Tomme felt blir utelatt. Du får en ferdig prompt i klubbens
        bildestil, som du limer inn i ditt eget AI-verktøy.
      </p>

      <fieldset className="flex flex-col gap-4">
        <legend className="font-heading text-h4 mb-1 font-bold">Tekst på plakaten</legend>
        <p className="font-body text-sm opacity-85">
          AI-verktøy skriver noen få store ord godt. Lange setninger blir ofte stavet feil, så hold
          deg til en kort overskrift og én kort setning.
        </p>
        {line('title', 'Overskrift', 'Juleavslutning', true)}
        {line('tagline', 'Én kort setning', 'Alle er velkomne', true)}
        <div className="grid gap-4 sm:grid-cols-2">
          {line('date', 'Dato', '13. desember')}
          {line('time', 'Klokkeslett', 'Kl. 18–23')}
        </div>
        {line('place', 'Sted', 'Klubbhuset')}
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="font-heading text-h4 mb-1 font-bold">Bildet</legend>
        <FormField
          id={`${id}-wishes`}
          label="Motiv og stemning"
          optional={OPTIONAL}
          input={
            <Textarea
              id={`${id}-wishes`}
              rows={3}
              className="min-h-24"
              value={values.wishes}
              maxLength={POSTER_WISHES_MAX_LENGTH}
              placeholder="For eksempel: koselig julestemning, en meeple med nisselue ved et spillbrett"
              aria-describedby={`${id}-wishes-tip`}
              onChange={set('wishes')}
            />
          }
          after={
            <p id={`${id}-wishes-tip`} className="font-body text-sm opacity-85">
              Beskriv hva du vil se og hvilken stemning du vil ha. Dette blir ikke skrevet på
              plakaten.
            </p>
          }
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <ChoiceChips
            name={`${id}-format`}
            legend="Format"
            tone="dark"
            options={FORMATS}
            value={format}
            onChange={(value) => {
              setFormat(value);
              setStatus('idle');
            }}
          />
          <ChoiceChips
            name={`${id}-file`}
            legend="Filtype"
            tone="dark"
            options={FILE_TYPES}
            value={file}
            onChange={(value) => {
              setFile(value);
              setStatus('idle');
            }}
          />
        </div>
      </fieldset>

      <div className="flex flex-col gap-3 border-t border-white/25 pt-5">
        {status === 'copied' && (
          <Alert tone="success" id={`${id}-status`}>
            Prompten er kopiert. Lim den inn i AI-verktøyet ditt, og sjekk stavingen på plakaten du
            får.
          </Alert>
        )}
        {status === 'empty' && (
          <Alert tone="warning" id={`${id}-status`}>
            Fyll inn minst ett felt først.
          </Alert>
        )}
        {status === 'failed' && <Alert id={`${id}-status`}>Kunne ikke kopiere. Prøv igjen.</Alert>}
        <Button type="submit" variant="primary" size="md" className="w-full sm:w-fit sm:self-end">
          Kopier prompt
        </Button>
      </div>
    </form>
  );
  // `bare`: inside the new design's «Lag plakat» dialog, which carries its own title.
  return bare ? (
    <div className="font-body text-white">{body}</div>
  ) : (
    <Panel title="Plakat-prompt">{body}</Panel>
  );
}
