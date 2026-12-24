// The public pages (home, cars, car pages, booking page) are cached for speed.
// When something they show changes (a car, its price or photos, a confirmed / returned / cancelled booking),
// this tells Next.js to build them again on the next visit, so visitors never see old data.
import { revalidatePath } from 'next/cache';

export function refreshSite() {
  try {
    revalidatePath('/', 'layout');
  } catch (e) {
    // outside a request (e.g. a script): nothing to refresh
  }
}
