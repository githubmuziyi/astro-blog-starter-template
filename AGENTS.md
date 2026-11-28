# 博客工作约定

- 创建或更新文章时，按 [README 的博客发布约定](README.md#博客发布约定) 操作。使用 `src/content/blog/` 的 Markdown 或 MDX、现有分类、`BlogPost.astro` 和全站字体。导入原文时保留原文内容和来源。
- 有原文头图就沿用原图。缺少头图时，参考同类文章制作 1020 × 510 px 的横图，优先导出 WebP，以 300 KB 以内为压缩目标。将图片放进 `public/images/`，通过 `heroImage` 引用。
- 用 `npm run build` 验证发布产物。构建时会自动生成字体子集。检查文章详情、列表和分类中的展示效果。
