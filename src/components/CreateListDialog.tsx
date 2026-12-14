import { useId, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Dialog } from './Dialog';
import { BUTTON_LOOK } from './addons/AddonParts';
import { BUTTON_LG_MD, WATCHLIST_WORDS } from '../lib/chromeWords';
import { LIST_NAME_MAX, createFailure, listName, nameProblem, type CreateProblem } from '../lib/watchlistCreate';

/**
 * create list (docs/chino, watchlist 8.7.1, figure 8.10): the design
 * system's dialog with **Name**, its field, then **cancel**, the quiet
 * button, and **create list**, the emphasized one, never dimmed. The name
 * is checked when create list is pressed, or Enter in the field, not while
 * it is typed: an empty name and one the account has already say so under
 * the field, which keeps what was typed and takes the focus back. A save
 * that fails keeps the dialog open with what was typed and says why in an
 * error banner at its top. Once the list is made the dialog closes, and its
 * row is at the end of the watchlist.
 */
export function CreateListDialog({
  lists,
  create,
  returnTo,
  onClose,
}: {
  lists: readonly { name: string }[];
  create: (name: string) => Promise<unknown>;
  returnTo: HTMLElement | null;
  onClose: () => void;
}) {
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState<CreateProblem | null>(null);
  const [busy, setBusy] = useState(false);
  const field = useRef<HTMLInputElement | null>(null);
  const fieldId = useId();
  const errorId = useId();
  const fieldError = problem && 'field' in problem ? problem.field : null;
  const banner = problem && 'banner' in problem ? problem.banner : null;

  const submit = async () => {
    if (busy) return;
    const before = nameProblem(typed, lists);
    if (before) {
      setProblem(before);
      field.current?.focus();
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await create(listName(typed));
      onClose();
    } catch (e) {
      const after = createFailure(e, typed);
      setProblem(after);
      setBusy(false);
      if ('field' in after) field.current?.focus();
    }
  };

  return (
    <Dialog
      title={WATCHLIST_WORDS.createList}
      returnTo={returnTo}
      initialFocus={field}
      onCancel={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={`${BUTTON_LG_MD} ${BUTTON_LOOK.quiet}`}>
            {WATCHLIST_WORDS.cancel}
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            aria-busy={busy || undefined}
            className={`${BUTTON_LG_MD} ${BUTTON_LOOK.primary}`}
          >
            {WATCHLIST_WORDS.createList}
          </button>
        </>
      }
    >
      {banner ? (
        <div role="alert" className="flex items-start gap-2 mb-4 px-3 py-2 bg-chino-red/10 border border-chino-red/30 text-sm">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-chino-red" aria-hidden="true" />
          <p className="m-0 text-chino-fg">{banner}</p>
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <label htmlFor={fieldId} className="text-[0.8125rem] font-medium text-chino-text">
          {WATCHLIST_WORDS.name}
        </label>
        <input
          id={fieldId}
          ref={field}
          value={typed}
          maxLength={LIST_NAME_MAX}
          autoComplete="off"
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={fieldError ? errorId : undefined}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void submit();
            }
          }}
          className={`w-full h-[2.625rem] md:h-[2.125rem] px-3 bg-chino-bg-2 border text-sm text-chino-fg focus:outline-none ${
            fieldError
              ? 'border-chino-red focus:shadow-[inset_0_0_0_1px_theme(colors.chino.red)]'
              : 'border-[#646C7A] focus:border-chino-accent focus:shadow-[inset_0_0_0_1px_theme(colors.chino.accent)]'
          }`}
        />
        {fieldError ? (
          <p id={errorId} className="m-0 text-xs text-chino-red">
            {fieldError}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
