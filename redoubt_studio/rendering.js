// Presentation sizing is independent of the live playback controller.
(() => {
 const observed = new WeakSet();
 const resize = new ResizeObserver(entries => entries.forEach(e => fit(e.target)));
 function fit(slide) {
   for (const block of slide.querySelectorAll('.slideOutputBlock')) {
     const text = block.querySelector('.richOutput');
     if (!text) continue;
     text.style.zoom = '1';
     if (!block.clientHeight || !block.clientWidth) continue;
     // Preserve authored size unless the text would otherwise be clipped.
     let low = 0.05, high = 1;
     const fits = () => text.getBoundingClientRect().height <= block.clientHeight + 0.5 && text.scrollWidth <= text.clientWidth + 1;
     if (fits()) continue;
     for (let i=0;i<12;i++) { const mid=(low+high)/2; text.style.zoom=String(mid); if(fits()) low=mid; else high=mid; }
     text.style.zoom=String(low);
   }
 }
 function scan() { document.querySelectorAll('.slideOutput').forEach(slide => { if (!observed.has(slide)) { observed.add(slide); resize.observe(slide); fit(slide); } }); }
 new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
 document.fonts?.ready.then(()=>document.querySelectorAll('.slideOutput').forEach(fit));
 scan();
})();
