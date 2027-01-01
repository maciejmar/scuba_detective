"use strict";

const captainChat = (() => {
  const panel = document.getElementById("captain-chat");
  const history = document.getElementById("captain-history");
  const form = document.getElementById("captain-form");
  const input = document.getElementById("captain-input");
  const send = document.getElementById("captain-send");
  const status = document.getElementById("captain-status");
  const key = "scuba-captain-dialogue-v1";
  const freshConversation=()=>({session:crypto.randomUUID(),lines:[],finished:false});
  let conversation;
  try { conversation = JSON.parse(localStorage.getItem(key)); } catch {}
  if (!conversation || !Array.isArray(conversation.lines) || !conversation.session) {
    conversation = freshConversation();
  }
  function encodeTurn(message){
    const recent=conversation.lines.slice(-4).map(({role,text})=>({role,text:text.slice(0,150)}));
    const turn={session:conversation.session,message,recent};
    const encoder=new TextEncoder();
    let body=JSON.stringify(turn);
    while(recent.length && encoder.encode(body).length>2048){
      recent.shift();
      body=JSON.stringify(turn);
    }
    return body;
  }
  let pending = false;
  let request=null;
  function log(role,text){
    const bubble = document.createElement("p");
    bubble.className = "chat-bubble " + role;
    bubble.textContent = text;
    history.append(bubble);
  }
  function render(){
    history.replaceChildren();
    log("captain","Ah, a diver. I only understand English. Ask me about this chest, in a proper sentence.");
    for(const entry of conversation.lines) log(entry.role,entry.text);
    form.hidden=conversation.finished;
    status.textContent=pending?"Kapitan zastanawia się…":"";
    send.disabled=pending;
    input.readOnly=pending;
    history.scrollTop=history.scrollHeight;
  }
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const message=input.value.trim();
    if(!message || pending || conversation.finished) return;
    const activeConversation=conversation;
    pending=true;
    render();
    log("player",message);
    history.scrollTop=history.scrollHeight;
    let errorMessage="";
    request=new AbortController();
    const signal=AbortSignal.any([request.signal,AbortSignal.timeout(75000)]);
    try{
      const response=await fetch("./api/captain",{
        method:"POST", headers:{"Content-Type":"application/json"}, signal,
        body:encodeTurn(message),
      });
      if(response.status===429) throw new Error("Kapitan jest zajęty. Spróbuj za chwilę.");
      if(!response.ok) throw new Error("Kapitan teraz nie odpowiada. Spróbuj ponownie.");
      const result=await response.json();
      if(conversation!==activeConversation) return;
      conversation.lines.push({role:"player",text:message},{role:"captain",text:result.reply});
      conversation.lines=conversation.lines.slice(-80);
      conversation.finished=result.finished;
      input.value="";
      try { localStorage.setItem(key,JSON.stringify(conversation)); } catch {}
    }catch(error){
      errorMessage=error instanceof Error && error.name==="Error" ?
        error.message : "Brak odpowiedzi od kapitana. Sprawdź połączenie.";
    }finally{
      if(conversation===activeConversation){
        request=null;
        pending=false;
        render();
        status.textContent=errorMessage || (conversation.finished?"Rozmowa zakończona.":"");
        if(panel.open && !conversation.finished) input.focus();
      }
    }
  });
  document.getElementById("captain-close").addEventListener("click",()=>panel.close());
  panel.addEventListener("close",()=>{
    conversationPortraits.stop();
    held.clear();
  });
  return {
    get open(){return panel.open;},
    reset(){
      request?.abort();
      request=null;
      if(panel.open) panel.close();
      conversation=freshConversation();
      pending=false;
      input.value="";
      try { localStorage.removeItem(key); } catch {}
      render();
    },
    show(){
      if(panel.open) return;
      held.clear();
      cancelKick();
      harpoon.reset();
      vx=vy=0;
      render();
      panel.showModal();
      conversationPortraits.start();
      if(!conversation.finished) input.focus();
    }
  };
})();
