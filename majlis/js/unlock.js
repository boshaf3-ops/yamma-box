/* المقاتلين المفتوحين: بالبداية عزوز وشافع بس، والباقي ينفتح من طور القصة.
   الأشرار الثلاثة ما يظهرون أصلاً إلا بعد ما تغلبهم كلهم. */
(function () {
  const KEY = 'majlis.unlocked', BASE = ['solar', 'ember'], VILLAINS = ['aftan', 'tokhm', 'khu'];
  let set = null;
  function load() {
    if (set) return set;
    set = new Set(BASE);
    try { (JSON.parse(localStorage.getItem(KEY)) || []).forEach(id => set.add(id)); } catch (e) {}
    return set;
  }
  window.MajlisUnlock = {
    VILLAINS,
    has: id => load().has(id),
    /* يفتح مقاتلين ويرجّع اللي انفتحوا توّهم */
    add(ids) {
      const s = load(), fresh = [...new Set(ids)].filter(id => id && !s.has(id));
      fresh.forEach(id => s.add(id));
      if (fresh.length) { try { localStorage.setItem(KEY, JSON.stringify([...s])); } catch (e) {} }
      return fresh;
    },
    villainsOpen: () => VILLAINS.every(id => load().has(id))
  };
})();
