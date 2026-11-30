'use client';

import { useState } from 'react';
import ActionForm from '@/components/ActionForm';
import ProfileFields from '@/components/ProfileFields';
import { calculateGoals, parseGoalProfile, type ProfileDraft } from '@/lib/goal-profile';
import { setupAction } from './actions';

export default function SetupForm({ initial }: { initial: ProfileDraft }) {
  const [draft, setDraft] = useState(initial);
  const profile = parseGoalProfile(draft);
  const goals = typeof profile === 'string' ? null : calculateGoals(profile);
  return (
    <ActionForm action={setupAction} submit="Save and start">
      <ProfileFields value={draft} onChange={setDraft} />
      <div className="well-box" aria-live="polite">
        {goals ? (
          <>
            <h2>Your daily goals</h2>
            <dl className="facts">
              <div><dt>Calories</dt><dd>{goals.calories} kcal</dd></div>
              <div><dt>Protein</dt><dd>{goals.protein} g</dd></div>
              <div><dt>Carbs</dt><dd>{goals.carbs} g</dd></div>
              <div><dt>Fat</dt><dd>{goals.fat} g</dd></div>
              <div><dt>Water</dt><dd>{goals.water} ml</dd></div>
            </dl>
            <p className="muted small">A starting point, not medical advice. Change them any time in Settings, or ask AI there.</p>
          </>
        ) : (
          <p className="muted small">Fill everything in and your daily goals show up here.</p>
        )}
      </div>
    </ActionForm>
  );
}
