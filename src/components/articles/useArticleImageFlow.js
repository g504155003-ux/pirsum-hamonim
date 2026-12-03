import { useId, useLayoutEffect, useRef } from 'react';
import './articleImageFlow.css';

// Keep responsive presentation outside Quill's editable HTML and undo history.
export default function useArticleImageFlow(getBody) {
  const scope = 'article-flow-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const styles = useRef(null);
  useLayoutEffect(() => {
    const body = getBody();
    if (!body) return;
    const sheet = styles.current;
    const watched = new Set();
    let frame;
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    }
    const sizes = new ResizeObserver(schedule);
    function update() {
      const images = new Set(body.querySelectorAll('img'));
      for (const image of watched) {
        if (!images.has(image)) { sizes.unobserve(image); watched.delete(image); }
      }
      const rules = [];
      for (const image of images) {
        if (!watched.has(image)) { sizes.observe(image); watched.add(image); }
        const block = image.closest('p,li,h1,h2,h3,h4,blockquote') || body;
        const box = getComputedStyle(block);
        const space = block.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight);
        const width = image.getBoundingClientRect().width;
        const side = image.dataset.imageAlign || (image.closest('.ql-align-center') ? 'center' : image.closest('.ql-align-left') ? 'left' : 'right');
        const wrap = width > 0 && space - width >= 216 && (side === 'left' || side === 'right');
        const path = [];
        for (let node = image.closest('.article-pdf') || image; node !== body; node = node.parentElement) {
          path.unshift(':nth-child(' + (Array.prototype.indexOf.call(node.parentElement.children, node) + 1) + ')');
        }
        const left = wrap ? (side === 'right' ? '16px' : '0') : (side === 'left' ? '0' : 'auto');
        const right = wrap ? (side === 'left' ? '16px' : '0') : (side === 'right' ? '0' : 'auto');
        rules.push('#' + scope + ' ' + (body.id === scope ? '' : '.ql-editor ') + '> ' + path.join(' > ') +
          '{display:block;clear:both;float:' + (wrap ? side : 'none') + ';margin:0 ' + right + ' 8px ' + left + ';}');
      }
      const css = rules.join('\n');
      if (sheet.textContent !== css) sheet.textContent = css;
    }
    sizes.observe(body);
    const changes = new MutationObserver(schedule);
    changes.observe(body, {subtree:true, childList:true, attributes:true, attributeFilter:['width','height','src','class','data-image-align']});
    update();
    return () => { cancelAnimationFrame(frame); changes.disconnect(); sizes.disconnect(); };
  }, [getBody, scope]);
  return {scope, styles};
}
