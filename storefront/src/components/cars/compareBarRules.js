/*
 * Where the compare bar shows and what it says (owner decisions A and C, 2026-12-01).
 * Only on the cars list, a car detail page and the compare page; never on Home, account, sign-in, service, contact or
 * any other page. On the detail page of a car that is already selected, the bar does not repeat "1 car selected" for
 * that car (the page button already says "Comparing"); it invites the visitor to choose another car.
 */
const LIST = /^\/cars\/?$/;
const DETAIL = /^\/cars\/(\d+)\/?$/;
const COMPARE = /^\/compare\/?$/;

export const MAX_COMPARE = 3;

export function compareBarVisible(pathname) {
  return LIST.test(pathname) || DETAIL.test(pathname) || COMPARE.test(pathname);
}

/** The car id of a detail page, or null on any other page. */
export function detailCarId(pathname) {
  const match = DETAIL.exec(pathname);
  return match ? Number(match[1]) : null;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** { title, hint } for the bar. `currentId` is the car whose page is open (or null). */
export function compareBarText(compareIds, currentId = null) {
  const ids = compareIds.map(Number);
  const count = ids.length;
  const room = MAX_COMPARE - count;
  const roomHint = room > 0 ? `You can add ${plural(room, 'more car')}` : 'That is the most you can compare at once';
  if (currentId !== null && ids.includes(currentId)) {
    const others = count - 1;
    if (others === 0) return { title: 'Choose another car to compare', hint: 'This car is already in your comparison' };
    return { title: `This car and ${plural(others, 'other car')} selected`, hint: roomHint };
  }
  return { title: `${plural(count, 'car')} selected`, hint: count < 2 ? `Select ${2 - count} more to compare` : roomHint };
}
