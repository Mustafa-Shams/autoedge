import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getWishlist } from '../api/storeApi';

/** Number of saved cars for the logged-in customer; refreshes every 30 s and on navigation. */
export default function useWishlistCount(loggedIn) {
  const [count, setCount] = useState(0);
  const { pathname } = useLocation();
  useEffect(() => {
    if (!loggedIn) return undefined;
    let active = true;
    const load = () => getWishlist()
      .then((res) => { if (active) setCount(Array.isArray(res.data) ? res.data.length : 0); })
      .catch(() => {});
    load();
    const timer = setInterval(load, 30000);
    return () => { active = false; clearInterval(timer); };
  }, [loggedIn, pathname]);
  return loggedIn ? count : 0;
}
