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

const BLOCK_COMPONENTS = {
  header: HeaderBlock, heading: HeadingBlock, text: TextBlock, image: ImageBlock,
  button: ButtonBlock, columns: ColumnsBlock, divider: DividerBlock, spacer: SpacerBlock,
  social: SocialBlock, footer: FooterBlock,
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