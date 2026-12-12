// Old Android WebView support (2026-12-09, Play review "does not open" on Android 7.1).
// Loaded before every other script and written in old JavaScript (ES5: var, function, no arrows) so even very old WebViews run it.
// 1. Stand-ins for two newer functions the game uses: Array .at() (WebView 92+) and replaceChildren() (WebView 86+).
// 2. WebViews that cannot read the game's code at all (before 80: no "?." support) get a plain TR/EN message instead of a blank screen.
// The message lives here, not in i18n.js, because i18n.js cannot load on those WebViews.
(function(){
 'use strict';
 function atStandIn(n){n=Math.trunc?Math.trunc(n)||0:(n>0?Math.floor(n):Math.ceil(n))||0;if(n<0)n+=this.length;if(n<0||n>=this.length)return undefined;return this[n];}
 var lists=[Array,typeof Float32Array!=='undefined'?Float32Array:null,typeof Float64Array!=='undefined'?Float64Array:null];
 for(var i=0;i<lists.length;i++){var L=lists[i];if(L&&!L.prototype.at)Object.defineProperty(L.prototype,'at',{value:atStandIn,writable:true,configurable:true});}
 // Store apps only (not the itch.io/CrazyGames browser page): theme.css fills the whole screen on tablets.
 var cap=window.Capacitor;if(cap&&cap.isNativePlatform&&cap.isNativePlatform())document.documentElement.className+=' native-app';
 if(!String.prototype.at)Object.defineProperty(String.prototype,'at',{value:atStandIn,writable:true,configurable:true});
 function replaceStandIn(){while(this.firstChild)this.removeChild(this.firstChild);for(var j=0;j<arguments.length;j++){var x=arguments[j];this.appendChild(typeof x==='string'?document.createTextNode(x):x);}}
 var owners=[typeof Element!=='undefined'?Element:null,typeof DocumentFragment!=='undefined'?DocumentFragment:null];
 for(var k=0;k<owners.length;k++){var O=owners[k];if(O&&!O.prototype.replaceChildren)Object.defineProperty(O.prototype,'replaceChildren',{value:replaceStandIn,writable:true,configurable:true});}
 var modern=true;
 try{new Function('var a={b:1};return a?.b??0;')();}catch(e){modern=false;}
 window.kervanOldWebView=!modern;
 if(modern)return;
 var tr=(navigator.language||'').toLowerCase().indexOf('tr')===0;
 var title=tr?'Güncelleme gerekiyor':'Update needed';
 var text=tr?'Oyunu bu telefonda açmak için Android System WebView güncellenmeli. Play Store\'da "Android System WebView" ve "Chrome"u güncelleyin, sonra oyunu yeniden açın.'
  :'To open the game on this phone, Android System WebView needs an update. Update "Android System WebView" and "Chrome" in the Play Store, then open the game again.';
 function show(){var box=document.createElement('div');box.id='oldWebView';box.setAttribute('role','alert');
  box.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;z-index:99999;background:#20392b;color:#fff3c0;font:16px/1.5 sans-serif;padding:32px 24px;text-align:center;display:block';
  var h=document.createElement('h1');h.style.cssText='font-size:22px;margin:40px 0 16px';h.appendChild(document.createTextNode(title));
  var p=document.createElement('p');p.style.cssText='margin:0 auto;max-width:420px';p.appendChild(document.createTextNode(text));
  box.appendChild(h);box.appendChild(p);document.body.appendChild(box);}
 if(document.body)show();else document.addEventListener('DOMContentLoaded',show);
})();
