"use strict";

const captainChat = (() => {
  const panel = document.getElementById("captain-chat");
  const history = document.getElementById("captain-history");
  const form = document.getElementById("captain-form");
  const input = document.getElementById("captain-input");
  const send = document.getElementById("captain-send");
  const status = document.getElementById("captain-status");
  const characters = {
    captain:{
      key:"scuba-captain-dialogue-v1", name:"Kapitan", title:"Rozmowa z kapitanem",
      greeting:"Ah, a diver. I only understand English. Ask me about this chest, in a proper sentence.",
      placeholder:"What were you guarding?",
    },
    nymph:{
      key:"scuba-nymph-dialogue-v1", name:"Morska nimfa", title:"Rozmowa z morską nimfą",
      greeting:"Easy, diver. The current is strong under this arch. Speak to me in English.",
      placeholder:"What is this place?",
    },
  };
  const freshConversation=()=>({session:crypto.randomUUID(),lines:[],finished:false});
  const conversations=Object.fromEntries(Object.entries(characters).map(([id,character])=>{
    let saved;
    try { saved=JSON.parse(localStorage.getItem(character.key)); } catch {}
    return [id,Array.isArray(saved?.lines) && saved.session ? saved : freshConversation()];
  }));
  let speaker="captain";
  let conversation=conversations[speaker];

  function encodeTurn(message){
    const recent=conversation.lines.slice(-4).map(({role,text})=>({role,text:text.slice(0,150)}));
    const turn={speaker, session:conversation.session,message,recent};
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
    const character=characters[speaker];
    log("captain",character.greeting);
    for(const entry of conversation.lines) log(entry.role,entry.text);
    form.hidden=conversation.finished;
    status.textContent=pending?character.name+" zastanawia się…":"";
    send.disabled=pending;
    input.readOnly=pending;
    history.scrollTop=history.scrollHeight;
  }
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const message=input.value.trim();
    if(!message || pending || conversation.finished) return;
    const activeConversation=conversation;
    const character=characters[speaker];
    pending=true;
    render();
    log("player",message);
    history.scrollTop=history.scrollHeight;
    let errorMessage="";
    const activeRequest=new AbortController();
    request=activeRequest;
    const signal=AbortSignal.any([activeRequest.signal,AbortSignal.timeout(75000)]);
    try{
      const response=await fetch("./api/captain",{
        method:"POST", headers:{"Content-Type":"application/json"}, signal,
        body:encodeTurn(message),
      });
      if(response.status===429) throw new Error("Rozmówca jest teraz zajęty. Spróbuj za chwilę.");
      if(!response.ok) throw new Error(character.name+" teraz nie odpowiada. Spróbuj ponownie.");
      const result=await response.json();
      if(request!==activeRequest || conversation!==activeConversation) return;
      conversation.lines.push({role:"player",text:message},{role:"captain",text:result.reply});
      conversation.lines=conversation.lines.slice(-80);
      conversation.finished=result.finished;
      input.value="";
      try { localStorage.setItem(character.key,JSON.stringify(conversation)); } catch {}
    }catch(error){
      errorMessage=error instanceof Error && error.name==="Error" ?
        error.message : "Brak odpowiedzi. Sprawdź połączenie.";
    }finally{
      if(request===activeRequest && conversation===activeConversation){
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
      for(const [id,character] of Object.entries(characters)){
        conversations[id]=freshConversation();
        try { localStorage.removeItem(character.key); } catch {}
      }
      conversation=conversations[speaker];
      pending=false;
      input.value="";
      render();
    },
    show(id="captain"){
      if(panel.open) return;
      if(id!==speaker){
        request?.abort();
        request=null;
        pending=false;
        speaker=id;
        conversation=conversations[id];
        input.value="";
      }
      const character=characters[id];
      document.getElementById("captain-title").textContent=character.title;
      document.getElementById("conversation-speaker").textContent=character.name;
      input.placeholder=character.placeholder;
      held.clear();
      cancelKick();
      harpoon.reset();
      vx=vy=0;
      render();
      panel.showModal();
      conversationPortraits.start(id);
      if(!conversation.finished) input.focus();
    }
  };
})();
