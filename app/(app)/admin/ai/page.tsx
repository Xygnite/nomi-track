import ActionForm from '@/components/ActionForm';
import { listProviders, PRESETS } from '@/lib/ai-settings';
import { requireAdmin } from '@/lib/session';
import ProviderFields from './ProviderFields';
import { addProviderAction, moveProviderAction, removeProviderAction, testProviderAction } from './actions';

export default async function AiSetupPage() {
  await requireAdmin(); // layouts don't guard RSC requests on their own
  const providers = await listProviders();
  return (
    <div className="split wide-first">
      <section className="panel stack" aria-labelledby="ai-h">
        <h2 id="ai-h">AI for photos</h2>
        <p className="muted">
          Photos go to the first service. If it fails (busy, over its limit, bad key, no answer), the next one is
          tried automatically.
        </p>
        {providers.length === 0 && <p className="muted">No AI service yet. Add one below.</p>}
        <ol className="providers">
          {providers.map((p, i) => (
            <li key={p.id} className="user-row">
              <div className="row between wrap">
                <span>
                  <strong>{i + 1}. {PRESETS[p.preset].name}</strong>{' '}
                  <span className="muted small">{p.model}</span>
                </span>
                <span className={p.keyUnreadable ? 'error small' : 'muted small'}>
                  {p.keyUnreadable ? "Key can't be read (ENCRYPTION_KEY changed). Remove and add again." : `Key …${p.keyLast4}`}
                </span>
              </div>
              <div className="row wrap">
                <ActionForm action={testProviderAction} className="inline" submit="Test" quiet>
                  <input type="hidden" name="id" value={p.id} />
                </ActionForm>
                <form action={moveProviderAction} className="inline">
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="dir" value="up" />
                  <button type="submit" className="btn btn-small btn-icon btn-quiet" disabled={i === 0} aria-label={`Move ${PRESETS[p.preset].name} up`}>↑</button>
                </form>
                <form action={moveProviderAction} className="inline">
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="dir" value="down" />
                  <button type="submit" className="btn btn-small btn-icon btn-quiet" disabled={i === providers.length - 1} aria-label={`Move ${PRESETS[p.preset].name} down`}>↓</button>
                </form>
                <form action={removeProviderAction} className="inline">
                  <input type="hidden" name="id" value={p.id} />
                  <button type="submit" className="btn btn-small btn-quiet" aria-label={`Remove ${PRESETS[p.preset].name}`}>Remove</button>
                </form>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel" aria-labelledby="add-ai-h">
        <h2 id="add-ai-h">Add a service</h2>
        <p className="muted small">
          Free keys: <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>,{' '}
          <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer">OpenRouter</a>,{' '}
          <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">Groq</a>. For OpenRouter and Groq, pick a
          model that accepts images (on OpenRouter, free ones end in <code>:free</code>).
        </p>
        <ActionForm action={addProviderAction} submit="Add">
          <ProviderFields options={Object.entries(PRESETS).map(([id, p]) => ({ id, name: p.name, defaultModel: p.defaultModel }))} />
          <label className="field">
            API key
            <input name="apiKey" type="password" autoComplete="off" required />
          </label>
        </ActionForm>
      </section>
    </div>
  );
}
