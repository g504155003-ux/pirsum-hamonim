import React from 'react';
import BlockShell from './BlockShell';
import HeaderBlock from './blocks/HeaderBlock';
import HeadingBlock from './blocks/HeadingBlock';
import TextBlock from './blocks/TextBlock';
import ImageBlock from './blocks/ImageBlock';
import ButtonBlock from './blocks/ButtonBlock';
import ColumnsBlock from './blocks/ColumnsBlock';
import DividerBlock from './blocks/DividerBlock';
import SpacerBlock from './blocks/SpacerBlock';
import SocialBlock from './blocks/SocialBlock';
import FooterBlock from './blocks/FooterBlock';
import ListBlock from './blocks/ListBlock';
import QuoteBlock from './blocks/QuoteBlock';
import GalleryBlock from './blocks/GalleryBlock';
import FaqBlock from './blocks/FaqBlock';
import CouponBlock from './blocks/CouponBlock';
import SignatureBlock from './blocks/SignatureBlock';

const BLOCK_COMPONENTS = {
  header: HeaderBlock, heading: HeadingBlock, text: TextBlock, image: ImageBlock,
  button: ButtonBlock, columns: ColumnsBlock, divider: DividerBlock, spacer: SpacerBlock,
  social: SocialBlock, footer: FooterBlock, list: ListBlock, quote: QuoteBlock,
  gallery: GalleryBlock, faq: FaqBlock, coupon: CouponBlock, signature: SignatureBlock,
};

export default function BlockRenderer({ block, index, total, selected, onSelect, onChange, onDuplicate, onDelete, onMoveUp, onMoveDown, dragHandleProps }) {
  const Comp = BLOCK_COMPONENTS[block.type];
  if (!Comp) return null;
  return (
    <BlockShell
      block={block}
      index={index}
      total={total}
      isSelected={selected}
      onSelect={onSelect}
      onDuplicate={onDuplicate}
      onDelete={onDelete}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
      dragHandleProps={dragHandleProps}
    >
      <Comp block={block} onChange={onChange} />
    </BlockShell>
  );
}