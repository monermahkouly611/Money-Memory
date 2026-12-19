/* Light Motion boot snippet. Put it INLINE in <head> (not as an external file),
   so it runs before the first paint. It turns on the hidden start states only
   when the visitor did not ask to reduce motion, and removes them again after
   4 s if the runtime never loaded, so content is never left hidden. */
try{if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&document.documentElement.getAttribute("data-lm-motion")!=="off"){var d=document.documentElement;d.classList.add("lm-motion-ok");window.__lmFallback=setTimeout(function(){d.classList.remove("lm-motion-ok")},4000)}}catch(e){}
