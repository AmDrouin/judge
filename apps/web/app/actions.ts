'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { askAnswerSchema, type AskAnswer } from '@judge/shared';
import { z } from 'zod';
import { ApiError, api, apiRaw } from '@/lib/api';

/**
 * Server Actions: the browser posts a form, Next.js calls the API with the
 * member's cookie, then refreshes the pages. No API URL or token ever reaches
 * the browser.
 */
export type ActionState = { error?: string; ok?: boolean } | null;

const idSchema = z.object({ id: z.string() });

function done() {
  revalidatePath('/', 'layout');
}

function toError(error: unknown): ActionState {
  if (error instanceof ApiError) {
    if (error.status === 401) return { error: 'Connecte-toi pour continuer.' };
    if (error.status === 402) return { error: 'Fonction réservée à Judge+.' };
    return { error: error.message };
  }
  throw error;
}

export async function logEntry(_: ActionState, form: FormData): Promise<ActionState> {
  const rating = Number(form.get('rating'));
  try {
    await api('/v1/journal', idSchema, {
      method: 'POST',
      body: JSON.stringify({
        filmId: form.get('filmId'),
        watchedOn: form.get('watchedOn'),
        rating: rating > 0 ? rating : null,
        liked: form.get('liked') === 'on',
        review: (form.get('review') as string | null)?.trim() || null,
        containsSpoilers: form.get('containsSpoilers') === 'on',
      }),
    });
  } catch (error) {
    return toError(error);
  }
  done();
  redirect(`/films/${String(form.get('filmId'))}?logged=1`);
}

export async function toggleWatchlist(filmId: string, inWatchlist: boolean) {
  await apiRaw(`/v1/films/${filmId}/watchlist`, {
    method: 'PUT',
    body: JSON.stringify({ inWatchlist }),
  });
  done();
}

export async function setFollow(handle: string, follow: boolean) {
  await apiRaw(`/v1/users/${handle}/follow`, { method: follow ? 'PUT' : 'DELETE' });
  done();
}

export async function postMessage(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    await apiRaw(`/v1/conversations/${String(form.get('conversationId'))}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        body: form.get('body'),
        containsSpoilers: form.get('containsSpoilers') === 'on',
      }),
    });
  } catch (error) {
    return toError(error);
  }
  done();
  return { ok: true };
}

export async function createThread(_: ActionState, form: FormData): Promise<ActionState> {
  let id: string;
  try {
    ({ id } = await api(`/v1/films/${String(form.get('filmId'))}/threads`, idSchema, {
      method: 'POST',
      body: JSON.stringify({
        title: form.get('title'),
        body: form.get('body'),
        containsSpoilers: form.get('containsSpoilers') === 'on',
      }),
    }));
  } catch (error) {
    return toError(error);
  }
  done();
  redirect(`/discussions/${id}`);
}

export async function setMembership(slug: string, join: boolean) {
  await apiRaw(`/v1/clubs/${slug}/membership`, { method: join ? 'PUT' : 'DELETE' });
  done();
}

export async function createClub(_: ActionState, form: FormData): Promise<ActionState> {
  let slug: string;
  try {
    ({ slug } = await api('/v1/clubs', z.object({ slug: z.string() }), {
      method: 'POST',
      body: JSON.stringify({
        name: form.get('name'),
        description: form.get('description') || null,
      }),
    }));
  } catch (error) {
    return toError(error);
  }
  done();
  redirect(`/clubs/${slug}`);
}

export async function createRoom(_: ActionState, form: FormData): Promise<ActionState> {
  // <input type="datetime-local"> has no time zone: the browser sends its offset alongside.
  const offset = String(form.get('tz') ?? '+00:00');
  const at = (name: string) => `${String(form.get(name))}:00${offset}`;
  try {
    await apiRaw(`/v1/clubs/${String(form.get('slug'))}/rooms`, {
      method: 'POST',
      body: JSON.stringify({
        filmId: form.get('filmId'),
        title: form.get('title'),
        opensAt: at('opensAt'),
        closesAt: at('closesAt'),
      }),
    });
  } catch (error) {
    return toError(error);
  }
  done();
  return { ok: true };
}

export async function devCheckout() {
  await apiRaw('/v1/billing/dev-checkout', { method: 'POST' });
  done();
}

export async function cancelPlus() {
  await apiRaw('/v1/billing/subscription', { method: 'DELETE' });
  done();
}

export async function updateBio(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    await apiRaw('/v1/me', {
      method: 'PATCH',
      body: JSON.stringify({ bio: form.get('bio') || null }),
    });
  } catch (error) {
    return toError(error);
  }
  done();
  return { ok: true };
}

export async function markNotificationsRead() {
  await apiRaw('/v1/notifications/read-all', { method: 'POST' });
  done();
}

export type AskState = ({ answer?: AskAnswer } & NonNullable<ActionState>) | null;

export async function ask(_: AskState, form: FormData): Promise<AskState> {
  try {
    const answer = await api('/v1/ai/ask', askAnswerSchema, {
      method: 'POST',
      body: JSON.stringify({ question: form.get('question') }),
    });
    return { answer };
  } catch (error) {
    return toError(error);
  }
}
