import { revalidatePath } from 'next/cache';
import { notifyTvDisplay } from '@/lib/tv-events';

/** Invalidates all public pages after a successful CMS mutation. */
export function revalidatePublicPages() {
  revalidatePath('/', 'layout');
}

/** Invalidates all public pages and alerts connected TV displays via SSE. */
export function revalidatePublicPagesAndTv() {
  revalidatePublicPages();
  notifyTvDisplay();
}

