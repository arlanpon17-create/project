import { FormEvent, useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function AppReviewForm({ userId }: { userId?: string }) {
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!userId) return;
    void supabase.from('app_reviews').select('rating,review').eq('user_id', userId).maybeSingle().then(({ data }) => {
      if (data) { setRating(data.rating); setReview(data.review); }
    });
  }, [userId]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!userId || rating < 1) return;
    setSaving(true);
    const { error } = await supabase.from('app_reviews').upsert({ user_id: userId, rating, review: review.trim(), updated_at: new Date().toISOString() });
    setMessage(error ? 'Could not save your review. Please try again.' : 'Thanks! Your review is saved.');
    setSaving(false);
  }

  return <section className="app-review card" aria-labelledby="app-review-title">
    <h3 id="app-review-title">Rate and review</h3>
    {!userId ? <p>Sign in to leave a review.</p> : <form className="auth-form" onSubmit={(event) => void submit(event)}>
      <fieldset className="review-rating">
        <legend>Your rating</legend>
        {[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" aria-label={`${value} star${value === 1 ? '' : 's'}`} aria-pressed={rating === value} onClick={() => setRating(value)}>
          <Star size={24} fill={value <= rating ? 'currentColor' : 'none'} />
        </button>)}
      </fieldset>
      <label>Review
        <textarea value={review} onChange={(event) => setReview(event.target.value.slice(0, 1000))} minLength={5} maxLength={1000} rows={4} required placeholder="What do you think of the app?" />
      </label>
      <button type="submit" disabled={rating < 1 || review.trim().length < 5 || saving}>{saving ? 'Saving…' : 'Save review'}</button>
      {message && <p role="status">{message}</p>}
    </form>}
  </section>;
}
