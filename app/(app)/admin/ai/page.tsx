import ActionForm from '@/components/ActionForm';
import { getAiSettingsPublic } from '@/lib/ai-settings';
import { requireAdmin } from '@/lib/session';
import { saveAiAction, testAiAction } from './actions';

export default async function AiSetupPage() {
  await requireAdmin(); // layouts don't guard RSC requests on their own
  const s = await getAiSettingsPublic();
  return (
    <>
      <section className="card">
        <h2>AI for photos</h2>
        <p className="muted">
          Used to estimate calories from meal photos and to read nutrition labels. Get a free Gemini key at{' '}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>.
        </p>
        <ActionForm action={saveAiAction} submit="Save">
          <label className="field">
            AI service
            <select name="preset" defaultValue={s.preset}>
              <option value="gemini">Google Gemini</option>
              <option value="groq">Groq</option>
              <option value="openrouter">OpenRouter</option>
            </select>
          </label>
          <label className="field">
            Model
            <input name="model" defaultValue={s.model} autoCapitalize="none" spellCheck={false} />
          </label>
          <label className="field">
            API key
            <input name="apiKey" type="password" autoComplete="off" placeholder={s.keyLast4 ? 'Leave blank to keep the saved key' : 'Paste your key'} />
            <span className={s.keyUnreadable ? 'error small' : 'muted small'}>
              {s.keyUnreadable
                ? "The saved key can't be read (ENCRYPTION_KEY changed). Paste it again."
                : s.keyLast4 ? `Saved key ends in …${s.keyLast4}` : 'No key saved'}
            </span>
          </label>
        </ActionForm>
      </section>
      <section className="card">
        <h2>Test it</h2>
        <ActionForm action={testAiAction} submit="Test connection" />
      </section>
    </>
  );
}
