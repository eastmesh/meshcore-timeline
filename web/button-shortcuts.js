/* Keyboard access for every button, including buttons created by timeline refreshes. */
(function(){
  'use strict';
  function shortcutCode(index){return String(index+1).padStart(2,'0');}
  function shortcutHint(label,code,direct){return `${String(label||'Button').replace(/\nShortcut: [^\n]+$/,'')}\nShortcut: ${direct?direct+' or ':''}Alt+Shift+K, ${code}, Enter`;}
  function shortcutFromKey(event){
    if(event.ctrlKey||event.metaKey||event.repeat)return null;
    const match=/^(?:Key([A-Z])|Digit([0-9]))$/.exec(event.code||'');
    if(!match)return null;
    const key=match[1]||match[2];
    if(event.altKey && event.shiftKey)return `Alt+Shift+${key}`;
    if(!event.altKey && !event.shiftKey)return key;
    return null;
  }
  function shortcutMayActivate(event){return !event.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');}
  function validateShortcut(bindings,key,chord){
    if(key.startsWith('path:'))return 'This button has no stable identity; use the shortcut picker instead.';
    if(!/^(?:[A-Z0-9]|Alt\+Shift\+[A-Z0-9])$/.test(chord||''))return 'Press a letter or number, optionally with Alt+Shift.';
    if(chord==='Alt+Shift+K')return 'Alt+Shift+K is reserved for the shortcut picker.';
    if(['J','K','L','T','F'].includes(chord))return `${chord} is reserved by the existing timeline shortcuts.`;
    if(Object.entries(bindings).some(([id,value])=>id!==key && value===chord))return 'That shortcut is already assigned to another button.';
    return '';
  }
  if(typeof module!=='undefined' && module.exports)module.exports={shortcutCode,shortcutHint,shortcutFromKey,shortcutMayActivate,validateShortcut};
  if(typeof document==='undefined')return;
  const dialog=document.getElementById('buttonShortcutsDialog'),query=document.getElementById('buttonShortcutQuery'),list=document.getElementById('buttonShortcutList'),status=document.getElementById('buttonShortcutStatus');
  const target=document.getElementById('shortcutTarget'),capture=document.getElementById('shortcutCapture'),editStatus=document.getElementById('shortcutEditStatus');
  const storageKey='farscape.button-shortcuts.v1',bindings=Object.create(null);
  try{const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');if(saved && typeof saved==='object' && !Array.isArray(saved)){for(const [key,chord] of Object.entries(saved))if(!validateShortcut(bindings,key,chord))bindings[key]=chord;}}catch{}
  const keys=new Map(),titleState=new WeakMap(),ariaState=new WeakMap();let next=0,timer=0,entries=[],previousFocus=null;
  function stableKey(button){
    if(button.id)return `id:${button.id}`;
    if(button.dataset.shortcutAction)return `action:${button.dataset.shortcutAction}`;
    if(button.dataset.op)return `op:${button.dataset.op}`;
    if(button.dataset.settingsTab)return `tab:${button.dataset.settingsTab}`;
    if(button.dataset.destination && button.dataset.kind){
      let heading=button.previousElementSibling;while(heading && heading.tagName!=='H2')heading=heading.previousElementSibling;
      return `conversation:${heading?.textContent||''}:${button.dataset.kind}:${button.dataset.destination}`;
    }
    const row=button.closest('[data-track-key]');
    if(row){
      const suffix=button.dataset.timelineKey||['track-reorder','track-hide','track-color-button','name'].find(c=>button.classList.contains(c));
      if(suffix)return `track:${row.dataset.trackKey}:${suffix}`;
    }
    const parts=[];let node=button;
    while(node && node!==document.body){
      if(node.id){parts.push(`#${node.id}`);break;}
      const siblings=node.parentElement?[...node.parentElement.children].filter(el=>el.tagName===node.tagName):[node];
      parts.push(`${node.tagName.toLowerCase()}:${siblings.indexOf(node)}`);node=node.parentElement;
    }
    return `path:${parts.reverse().join('/')}`;
  }
  function baseLabel(button){
    const raw=button.getAttribute('title')||'',state=titleState.get(button);
    if(state && raw===state.hint && !state.fallback)return state.base;
    const title=state && raw===state.hint?'':raw.replace(/\nShortcut: [^\n]+$/,'');
    return title||button.getAttribute('aria-label')||button.textContent.replace(/\s+/g,' ').trim()||'Button';
  }
  function assignButton(button){
    const key=stableKey(button);if(!keys.has(key))keys.set(key,shortcutCode(next++));
    const code=keys.get(key);button.dataset.buttonShortcut=code;button.dataset.buttonShortcutKey=key;
    const raw=button.getAttribute('title')||'',state=titleState.get(button);
    const fallback=state && raw===state.hint?state.fallback:!raw;
    const base=baseLabel(button),value=shortcutHint(base,code,bindings[key]);
    titleState.set(button,{hint:value,base,fallback});
    if(raw!==value)button.setAttribute('title',value);
    if(!ariaState.has(button))ariaState.set(button,button.getAttribute('aria-keyshortcuts')||'');
    const aria=[ariaState.get(button),bindings[key]||''].filter(Boolean).join(' ');
    if(button.getAttribute('aria-keyshortcuts')!==(aria||null)){if(aria)button.setAttribute('aria-keyshortcuts',aria);else button.removeAttribute('aria-keyshortcuts');}
  }
  function assignButtons(){
    const buttons=[...document.querySelectorAll('button')].filter(button=>!dialog.contains(button));
    for(const button of buttons)assignButton(button);
    return buttons;
  }
  function usable(button,activeDialog){
    if(button.matches(':disabled')||button.closest('[hidden],[inert]')||!button.getClientRects().length)return false;
    if(activeDialog && !activeDialog.contains(button))return false;
    const style=getComputedStyle(button);return style.visibility!=='hidden' && style.display!=='none';
  }
  function renderList(){
    const q=query.value.trim().toLowerCase();
    const matches=entries.filter(e=>!q||e.code.toLowerCase().includes(q)||e.label.toLowerCase().includes(q));
    list.replaceChildren(...matches.map(entry=>{const li=document.createElement('li'),key=document.createElement('kbd');key.textContent=entry.code;li.append(key,document.createTextNode(`  ${entry.label}`));return li;}));
    status.textContent=matches.length?`${matches.length} matching button${matches.length===1?'':'s'}. Enter a code or narrow to one result and press Enter.`:'No matching available buttons.';
    return matches;
  }
  function openPicker(){
    if(dialog.open){query.focus();return;}
    const activeDialog=[...document.querySelectorAll('dialog[open]')].filter(d=>d!==dialog).pop();
    entries=assignButtons().filter(b=>usable(b,activeDialog)).map(button=>({button,key:button.dataset.buttonShortcutKey,code:button.dataset.buttonShortcut,label:baseLabel(button)}));
    previousFocus=document.activeElement;query.value='';renderList();dialog.showModal();query.focus();
  }
  function closePicker(){dialog.close();if(previousFocus?.isConnected)previousFocus.focus();}
  function activateMatch(){
    const matches=renderList(),q=query.value.trim().toLowerCase();
    const exact=entries.find(e=>e.code.toLowerCase()===q),chosen=exact|| (matches.length===1?matches[0]:null);
    if(!chosen){status.textContent='Enter an exact code or narrow the list to one button.';return;}
    if(!chosen.button.isConnected){
      const replacements=chosen.key.startsWith('path:')?[]:assignButtons().filter(button=>button.dataset.buttonShortcutKey===chosen.key);
      if(replacements.length!==1){status.textContent='That button changed while the list was open. Close and reopen shortcuts to refresh.';return;}
      chosen.button=replacements[0];
    }
    const activeDialog=[...document.querySelectorAll('dialog[open]')].filter(d=>d!==dialog).pop();
    if(!usable(chosen.button,activeDialog)){status.textContent='That button is no longer available. Close and reopen shortcuts to refresh.';return;}
    closePicker();chosen.button.scrollIntoView({block:'nearest',inline:'nearest'});chosen.button.click();
  }
  function renderTargets(){
    const current=target.value,buttons=assignButtons();
    const options=buttons.map(button=>{const option=document.createElement('option');option.value=button.dataset.buttonShortcutKey;option.disabled=option.value.startsWith('path:');option.textContent=`${baseLabel(button)} [${button.dataset.buttonShortcut}]${option.disabled?' — picker only':''}`;return option;});
    target.replaceChildren(...options);
    if(options.some(option=>option.value===current))target.value=current;
    capture.value=bindings[target.value]||'';
  }
  function saveBinding(clear=false){
    const key=target.value,chord=capture.value;if(!key){editStatus.textContent='Choose a button first.';return;}
    if(!clear){const error=validateShortcut(bindings,key,chord);if(error){editStatus.textContent=error;return;}}
    const updated={...bindings};if(clear)delete updated[key];else updated[key]=chord;
    try{localStorage.setItem(storageKey,JSON.stringify(updated));}catch{editStatus.textContent='Unable to save shortcuts in this browser.';return;}
    if(clear)delete bindings[key];else bindings[key]=chord;
    capture.value=bindings[key]||'';editStatus.textContent=clear?'Shortcut reset.':'Shortcut saved.';assignButtons();
  }
  target.addEventListener('focus',renderTargets);
  target.addEventListener('change',()=>{capture.value=bindings[target.value]||'';editStatus.textContent='';});
  document.getElementById('shortcutSave').addEventListener('click',()=>saveBinding(false));
  document.getElementById('shortcutClear').addEventListener('click',()=>saveBinding(true));
  query.addEventListener('input',renderList);
  document.getElementById('buttonShortcutsClose').addEventListener('click',closePicker);
  dialog.addEventListener('cancel',event=>{event.preventDefault();closePicker();});
  document.addEventListener('keydown',event=>{
    const chord=shortcutFromKey(event);
    if(event.target===capture && event.key!=='Escape'){
      if(chord){event.preventDefault();event.stopImmediatePropagation();capture.value=chord;editStatus.textContent='Press Save shortcut to apply.';}
      else if(!['Alt','Shift','Control','Meta'].includes(event.key)){event.preventDefault();event.stopImmediatePropagation();editStatus.textContent='Press a letter or number, optionally with Alt+Shift.';}
      return;
    }
    if(chord==='Alt+Shift+K'){event.preventDefault();event.stopImmediatePropagation();openPicker();return;}
    if(!dialog.open && chord && Object.values(bindings).includes(chord) && shortcutMayActivate(event)){
      const activeDialog=[...document.querySelectorAll('dialog[open]')].filter(d=>d!==dialog).pop();
      const button=assignButtons().find(b=>bindings[b.dataset.buttonShortcutKey]===chord && usable(b,activeDialog));
      if(button){event.preventDefault();event.stopImmediatePropagation();button.scrollIntoView({block:'nearest',inline:'nearest'});button.click();}
      return;
    }
    if(!dialog.open)return;
    if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();closePicker();}
    else if(event.key==='Enter' && event.target===query){event.preventDefault();event.stopImmediatePropagation();activateMatch();}
  },true);
  function schedule(){if(timer)return;timer=setTimeout(()=>{timer=0;assignButtons();},50);}
  const editor=document.getElementById('shortcutMappingEditor');
  new MutationObserver(records=>{if(records.some(record=>!dialog.contains(record.target) && !editor.contains(record.target)))schedule();}).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('click',event=>{if(event.target.closest?.('[data-settings-tab="shortcuts"]'))setTimeout(renderTargets,0);});
  document.addEventListener('pointerover',event=>{const button=event.target.closest?.('button');if(button&&!dialog.contains(button))assignButton(button);},true);
  document.addEventListener('focusin',event=>{const button=event.target.closest?.('button');if(button&&!dialog.contains(button))assignButton(button);},true);
  assignButtons();
})();
