import { useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import Underline from "@tiptap/extension-underline";
import {
  AlignCenter, AlignLeft, AlignRight, Bold, Eraser, Italic, Link2, List, ListOrdered, Redo2, Strikethrough, Underline as UnderlineIcon, Undo2, Unlink,
} from "lucide-react";
import { isSafeBlogUrl, normalizeBlogContent } from "../lib/blogContent";
import "../styles/blog-editor.css";

const FONT_SIZES = ["12px", "14px", "16px", "18px", "20px", "24px", "32px"];

function ToolButton({ label, active = false, disabled = false, onClick, children }) {
  return <button type="button" className="blog-editor-tool" aria-label={label} aria-pressed={active} title={label} disabled={disabled} onClick={onClick}>{children}</button>;
}

export default function BlogRichTextEditor({ value, onChange, disabled = false, labelId }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkNewTab, setLinkNewTab] = useState(false);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: false, underline: false }),
      Underline,
      TextStyleKit.configure({ backgroundColor: false, color: false, fontFamily: false, lineHeight: false }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        validate: isSafeBlogUrl,
        isAllowedUri: isSafeBlogUrl,
        HTMLAttributes: { rel: "noopener noreferrer" },
      }),
    ],
    content: normalizeBlogContent(value),
    editable: !disabled,
    onUpdate: ({ editor: currentEditor }) => onChange(currentEditor.getHTML()),
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [disabled, editor]);

  useEffect(() => {
    if (!editor) return;
    const nextContent = normalizeBlogContent(value);
    if (nextContent !== editor.getHTML()) editor.commands.setContent(nextContent, false);
  }, [editor, value]);

  if (!editor) return <div className="blog-rich-editor blog-rich-editor-loading" aria-busy="true">Loading editor…</div>;

  function openLinkEditor() {
    const attrs = editor.getAttributes("link");
    setLinkUrl(attrs.href || "");
    setLinkNewTab(attrs.target === "_blank");
    setLinkOpen(true);
  }

  function applyLink(event) {
    event.preventDefault();
    const href = linkUrl.trim();
    if (!href || !isSafeBlogUrl(href)) return;
    editor.chain().focus().setLink({ href, target: linkNewTab ? "_blank" : null, rel: linkNewTab ? "noopener noreferrer" : null }).run();
    setLinkOpen(false);
  }

  function removeLink() {
    editor.chain().focus().unsetLink().run();
    setLinkOpen(false);
  }

  function clearFormatting() {
    editor.chain().focus().clearNodes().unsetAllMarks().run();
  }

  const activeFontSize = editor.getAttributes("textStyle").fontSize || "";
  const hasSelection = !editor.state.selection.empty;
  return <div className="blog-rich-editor" aria-labelledby={labelId}>
    <div className="blog-editor-toolbar" role="toolbar" aria-label="Formatting tools">
      <div className="blog-editor-tool-group">
        <ToolButton label="Bold" active={editor.isActive("bold")} disabled={disabled} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={16} /></ToolButton>
        <ToolButton label="Italic" active={editor.isActive("italic")} disabled={disabled} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={16} /></ToolButton>
        <ToolButton label="Underline" active={editor.isActive("underline")} disabled={disabled} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon size={16} /></ToolButton>
        <ToolButton label="Strikethrough" active={editor.isActive("strike")} disabled={disabled} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough size={16} /></ToolButton>
      </div>
      <label className="blog-editor-select-label" title="Font size">Font size<select aria-label="Font size" value={activeFontSize} disabled={disabled || !hasSelection} onChange={(event) => { const size = event.target.value; if (size) editor.chain().focus().setFontSize(size).run(); }}><option value="">Default</option>{FONT_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}</select></label>
      <label className="blog-editor-select-label" title="Block style">Style<select aria-label="Paragraph or heading style" value={editor.isActive("heading", { level: 2 }) ? "h2" : editor.isActive("heading", { level: 3 }) ? "h3" : editor.isActive("heading", { level: 4 }) ? "h4" : "p"} disabled={disabled} onChange={(event) => { const value = event.target.value; if (value === "p") editor.chain().focus().setParagraph().run(); else editor.chain().focus().toggleHeading({ level: Number(value.slice(1)) }).run(); }}><option value="p">Paragraph</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="h4">Heading 4</option></select></label>
      <div className="blog-editor-tool-group">
        <ToolButton label="Align left" active={editor.isActive({ textAlign: "left" })} disabled={disabled} onClick={() => editor.chain().focus().setTextAlign("left").run()}><AlignLeft size={16} /></ToolButton>
        <ToolButton label="Align center" active={editor.isActive({ textAlign: "center" })} disabled={disabled} onClick={() => editor.chain().focus().setTextAlign("center").run()}><AlignCenter size={16} /></ToolButton>
        <ToolButton label="Align right" active={editor.isActive({ textAlign: "right" })} disabled={disabled} onClick={() => editor.chain().focus().setTextAlign("right").run()}><AlignRight size={16} /></ToolButton>
      </div>
      <div className="blog-editor-tool-group">
        <ToolButton label="Bullet list" active={editor.isActive("bulletList")} disabled={disabled} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={16} /></ToolButton>
        <ToolButton label="Numbered list" active={editor.isActive("orderedList")} disabled={disabled} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={16} /></ToolButton>
      </div>
      <div className="blog-editor-tool-group blog-editor-tool-group-end">
        <ToolButton label="Add or edit link" active={editor.isActive("link")} disabled={disabled || !hasSelection} onClick={openLinkEditor}><Link2 size={16} /></ToolButton>
        <ToolButton label="Remove link" disabled={disabled || !editor.isActive("link")} onClick={removeLink}><Unlink size={16} /></ToolButton>
        <ToolButton label="Clear formatting" disabled={disabled} onClick={clearFormatting}><Eraser size={16} /></ToolButton>
        <ToolButton label="Undo" disabled={disabled || !editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}><Undo2 size={16} /></ToolButton>
        <ToolButton label="Redo" disabled={disabled || !editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}><Redo2 size={16} /></ToolButton>
      </div>
    </div>
    {linkOpen && <form className="blog-editor-link-popover" onSubmit={applyLink}><label>URL<input autoFocus type="text" inputMode="url" value={linkUrl} onChange={(event) => setLinkUrl(event.target.value)} placeholder="/properties or https://example.com" aria-label="Link URL" /></label><label className="blog-editor-checkbox"><input type="checkbox" checked={linkNewTab} onChange={(event) => setLinkNewTab(event.target.checked)} /> Open link in a new tab</label><div><button type="submit" className="button" disabled={!isSafeBlogUrl(linkUrl)}>Apply link</button><button type="button" className="admin-sort" onClick={() => setLinkOpen(false)}>Cancel</button>{editor.isActive("link") && <button type="button" className="admin-link admin-blog-delete" onClick={removeLink}>Remove</button>}</div></form>}
    <EditorContent editor={editor} className="blog-editor-surface" />
  </div>;
}
