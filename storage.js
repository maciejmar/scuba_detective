"use strict";
const progress = (() => {
  let db;
  let lastTimestamp=0;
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
    lastTimestamp=Math.max(lastTimestamp,old?.updated||0);
    try {
      db = await new Promise((resolve,reject) => {
        const open = indexedDB.open("scuba-dive",1);
        open.onupgradeneeded = () => open.result.createObjectStore("dives");
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      const current = await access("readonly",store=>store.get("active"));
      lastTimestamp=Math.max(lastTimestamp,current?.updated||0);
      return (current?.updated||0) >= (old?.updated||0) ? current ?? old : old;
    } catch { db=null; return old; }
  }
  async function write(key,state,{backup=false}={}) {
    lastTimestamp=Math.max(Date.now(),lastTimestamp+1);
    const snapshot = {...state, collected:[...state.collected], updated:lastTimestamp,version:2};
    if(db) {
      try {
        await access("readwrite",store=>store.put(snapshot,"active"));
        if(backup){
          try { localStorage.setItem(key,JSON.stringify(snapshot)); } catch {}
        }
        return true;
      } catch { db=null; }
    }
    try { localStorage.setItem(key,JSON.stringify(snapshot)); return true; }
    catch { showMessage("Brak miejsca na zapis gry.",4); return false; }
  }
  return {read,write};
})();
