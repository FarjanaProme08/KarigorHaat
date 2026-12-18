"use client";

import type { IContentBlock } from "@/model/ContentBlock";

interface HTMLBlockProps {
  block: IContentBlock;
}

export default function HTMLBlock({ block }: HTMLBlockProps) {
  const content = block.config?.htmlContent;

  if (!content) return null;

  return (
    <div
      className="sp-html-block prose dark:prose-invert max-w-none text-foreground"
      dangerouslySetInnerHTML={{ __html: content }}
    />
  );
}
