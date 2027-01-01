"use strict";
const progress = (() => {
  let db;
  function access(mode, run) {
    return new Promise((resolve,reject) => {
      const tx = db.transaction("dives", mode);
      const request = run(tx.objectStore("dives"));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  }
  async function read(key) {
    let old;
    try { old=JSON.parse(localStorage.getItem(key)); } catch {}
    try {
      db = await new Promise((resolve,reject) => {
        const open = indexedDB.open("scuba-dive",1);
        open.onupgradeneeded = () => open.result.createObjectStore("dives");
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      const current = await access("readonly",store=>store.get("active"));
      return (current?.updated||0) >= (old?.updated||0) ? current ?? old : old;
    } catch { db=null; return old; }
  }
  async function write(key,state) {
    const snapshot = {...state, collected:[...state.collected], updated:Date.now(),version:2};
    if(db) {
      try { await access("readwrite",store=>store.put(snapshot,"active")); return; }
      catch { db=null; }
    }
    try { localStorage.setItem(key,JSON.stringify(snapshot)); }
    catch { showMessage("Brak miejsca na zapis gry.",4); }
  }
  return {read,write};
})();
