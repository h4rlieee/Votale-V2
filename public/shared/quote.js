// What an order costs. The browser uses this to show the total and the server uses it to charge it.
// Member tickets go first, then early bird, then regular.
// Without a member or early bird price, those count as the regular price.
export function pricesOf({ member, earlyBird, regular }) {
  const cents = (price) => Math.round((price ?? regular.price) * 100);
  return { member: cents(member.price), early: cents(earlyBird?.price), regular: cents(regular.price) };
}

export function quote(qty, { earlyLeft, memberLeft = 0 }, prices) {
  // A member never pays more than everyone else is paying right now.
  const better = prices.member < (earlyLeft ? prices.early : prices.regular);
  const member = better ? Math.min(qty, memberLeft) : 0;
  const early = Math.min(qty - member, earlyLeft);
  const regular = qty - member - early;
  return { member, early, regular, totalCents: member * prices.member + early * prices.early + regular * prices.regular };
}

export const describe = ({ member, early, regular }) => (!member && !early ? `${regular} ${regular === 1 ? 'ticket' : 'tickets'}` :
  [member && `${member} member`, early && `${early} early bird`, regular && `${regular} regular`].filter(Boolean).join(' + '));
