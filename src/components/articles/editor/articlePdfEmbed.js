import { Quill } from 'react-quill';
import { safeUrl } from '../richArticle';

const Embed = Quill.import('parchment').Embed;
const imageFormat = Quill.import('formats/image');

export class ArticlePdf extends Embed {
  static blotName = 'articlePdf';
  static tagName = 'SPAN';
  static className = 'article-pdf';

  static create(value) {
    const node = super.create();
    node.contentEditable = 'false';
    node.dataset.pdfUrl = safeUrl(value.url, true) || '';
    node.dataset.pdfName = value.name || 'מסמך PDF';
    const image = document.createElement('img');
    image.src = safeUrl(value.cover, true) || '';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'article-pdf-label';
    button.textContent = 'קריאת PDF';
    button.setAttribute('aria-label', 'קריאת PDF · ' + node.dataset.pdfName);
    node.append(image, button);
    return node;
  }

  static value(node) {
    return { url: node.dataset.pdfUrl, name: node.dataset.pdfName, cover: node.querySelector('img')?.src };
  }

  static formats(node) {
    const image = node.querySelector('img');
    if (!image) return {};
    const formats = imageFormat.formats(image);
    if (image.dataset.imageAlign) formats.imageAlign = image.dataset.imageAlign;
    return formats;
  }

  format(name, value) {
    const image = this.domNode.querySelector('img');
    if (name === 'imageAlign') {
      if (['left','center','right'].includes(value)) image.dataset.imageAlign = value;
      else delete image.dataset.imageAlign;
    } else if (['width','height','alt'].includes(name)) {
      if (value) image.setAttribute(name, value);
      else image.removeAttribute(name);
    } else super.format(name, value);
  }
}

Quill.register(ArticlePdf, true);
export function articleMediaBlot(image) {
  return Quill.find(image.closest('.article-pdf') || image);
}
