import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { Extension } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  AlignJustify,
  Bold,
  Eraser,
  Italic,
  Link2,
  List,
  ListOrdered,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
  IndentIncrease,
  IndentDecrease,
  AArrowUp,
  AArrowDown,
  Baseline,
  Highlighter,
  Superscript as Sup,
  Subscript as Sub,
  ImagePlus,
  Table,
  Rows3,
  Columns3,
  Trash2,
  Minus,
  Search,
  Maximize,
  Minimize,
  Eye,
  X,
} from "lucide-react";
import {
  BLOG_FONTS,
  BLOG_SIZES,
  isSafeBlogUrl,
  normalizeBlogContent,
  sanitizeBlogHtml,
} from "../lib/blogContent";
import "../styles/blog-editor.css";

const blocks = ["paragraph", "heading"];
const spacing = Extension.create({
  name: "spacing",
  addGlobalAttributes() {
    const attributes = {};
    for (const [key, css] of Object.entries({
      indent: "margin-left",
      after: "margin-bottom",
      leading: "line-height",
    })) {
      attributes[key] = {
        default: null,
        parseHTML: (el) => el.style.getPropertyValue(css) || null,
        renderHTML: (attrs) => (attrs[key] ? { style: css + ": " + attrs[key] } : {}),
      };
    }
    return [{ types: blocks, attributes }];
  },
});
const extensions = [
  StarterKit.configure({ link: false, heading: { levels: [2, 3, 4] }, code: false, codeBlock: false }),
  TextStyleKit.configure({ lineHeight: false }),
  spacing,
  TextAlign.configure({ types: blocks }),
  Image,
  TableKit,
  Subscript,
  Superscript,
  Link.configure({
    openOnClick: false,
    autolink: true,
    linkOnPaste: true,
    defaultProtocol: "https",
    isAllowedUri: isSafeBlogUrl,
    HTMLAttributes: { target: null, rel: null },
  }),
];

function Dialog({ title, close, children, apply }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
    ref.current.querySelector("input")?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      className="blog-dialog"
      aria-label={title}
      onCancel={close}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target.tagName === "INPUT" && !e.isComposing) {
          e.preventDefault();
          apply?.();
        }
      }}
    >
      <header>
        <strong>{title}</strong>
        <button type="button" aria-label="Close" onClick={close}>
          <X size={18} />
        </button>
      </header>
      {children}
    </dialog>
  );
}

function findMatches(doc, query) {
  const matches = [];
  if (!query) return matches;
  doc.descendants((block, pos) => {
    if (!block.isTextblock) return;
    let text = "";
    block.forEach((child) => {
      text += child.text ?? "\uFFFC";
    });
    let i = text.indexOf(query);
    while (i !== -1) {
      const from = pos + 1 + i;
      matches.push({ from, to: from + query.length });
      i = text.indexOf(query, i + query.length);
    }
    return false;
  });
  return matches;
}

export default function BlogRichTextEditor({
  value,
  onChange,
  disabled = false,
  labelId,
  title,
  featuredImage,
}) {
  const [tab, setTab] = useState("Home");
  const [full, setFull] = useState(false);
  const [modal, setModal] = useState(null);
  const last = useRef(value);
  const linkHandler = useRef();
  linkHandler.current = openLink;
  const [initialContent] = useState(() => normalizeBlogContent(value));
  const editor = useEditor({
    extensions,
    content: initialContent,
    editable: !disabled,
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: { "aria-labelledby": labelId, role: "textbox", "aria-multiline": "true" },
      transformPastedHTML: sanitizeBlogHtml,
      handleKeyDown(view, e) {
        if (view.editable && (e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") {
          e.preventDefault();
          linkHandler.current();
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: current }) => {
      last.current = current.getHTML();
      onChange(last.current);
    },
  });
  useEffect(() => {
    editor?.setEditable(!disabled, false);
  }, [disabled, editor]);
  useEffect(() => {
    if (editor && last.current !== value) {
      last.current = value;
      editor.commands.setContent(normalizeBlogContent(value), { emitUpdate: false });
    }
  }, [editor, value]);
  useEffect(() => {
    if (!full) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [full]);
  if (!editor) return <div aria-busy="true">Loading editor…</div>;

  const chain = () => editor.chain().focus();
  const linked = editor.isActive("link");
  function openLink() {
    const original = editor.state.selection;
    if (original.empty && editor.isActive("link")) editor.commands.extendMarkRange("link");
    const { from, to } = editor.state.selection;
    const attrs = editor.getAttributes("link");
    const text = editor.state.doc.textBetween(from, to, "\n");
    setModal({
      kind: "Link",
      from,
      to,
      original,
      text,
      display: text,
      url: attrs.href || "",
      blank: attrs.target === "_blank",
    });
  }
  function close() {
    if (modal?.original) editor.view.dispatch(editor.state.tr.setSelection(modal.original));
    setModal(null);
    editor.commands.focus();
  }
  function removeLink() {
    const c = chain();
    if (modal) c.setTextSelection({ from: modal.from, to: modal.to });
    c.extendMarkRange("link").unsetLink().run();
    setModal(null);
  }
  function update(patch) {
    setModal({ ...modal, ...patch, error: "" });
  }
  function apply() {
    const { kind, url, display, from, to, text, blank } = modal;
    const href = url.trim();
    if (!isSafeBlogUrl(href) || (kind === "Image" && /^mailto:/i.test(href)))
      return updateError("Enter a valid https:// URL or relative path.");
    if (kind === "Image") chain().setImage({ src: href, alt: display }).run();
    else {
      const c = chain().setTextSelection({ from, to });
      const label = display.trim() ? display : href;
      if (label !== text) {
        c.command(({ tr }) => {
          tr.insertText(label, from, to);
          return true;
        }).setTextSelection({ from, to: from + label.length });
      }
      c.setLink({ href, target: blank ? "_blank" : null, rel: blank ? "noopener noreferrer" : null }).run();
    }
    setModal(null);
  }
  function updateError(error) {
    setModal({ ...modal, error });
  }
  const style = editor.getAttributes("textStyle");
  const level = editor.getAttributes("heading").level;
  const block = editor.getAttributes(level ? "heading" : "paragraph");
  const size = parseInt(style.fontSize) || { 2: 24, 3: 20, 4: 18 }[level] || 16;
  const quote = editor.isActive("blockquote");
  const table = editor.isActive("table");
  function setBlock(attrs) {
    chain().updateAttributes("paragraph", attrs).updateAttributes("heading", attrs).run();
  }
  function indent(step) {
    if (editor.isActive("listItem")) chain()[step > 0 ? "sinkListItem" : "liftListItem"]("listItem").run();
    else setBlock({ indent: Math.min(120, Math.max(0, (parseInt(block.indent) || 0) + 24 * step)) + "px" });
  }
  function button(label, Icon, action, active, off = false) {
    return (
      <button
        key={label}
        type="button"
        className="blog-editor-tool"
        title={label}
        aria-label={label}
        aria-pressed={active}
        disabled={disabled || off}
        onMouseDown={(e) => e.preventDefault()}
        onClick={action}
      >
        <Icon size={17} />
      </button>
    );
  }
  function select(label, current, choices, change) {
    return (
      <select
        aria-label={label}
        title={label}
        disabled={disabled}
        value={current}
        onChange={(e) => change(e.target.value)}
      >
        {choices.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    );
  }
  function color(label, Icon, key, command, fallback) {
    return (
      <label className="blog-editor-tool" title={label} style={{ borderBottomColor: style[key] || fallback }}>
        <Icon size={16} />
        <input
          aria-label={label}
          disabled={disabled}
          type="color"
          defaultValue={fallback}
          onChange={(e) => chain()[command](e.target.value).run()}
        />
      </label>
    );
  }
  const text = editor.getText({ blockSeparator: "\n" });
  const matches = modal?.kind === "Find and replace" ? findMatches(editor.state.doc, modal.query) : [];
  function findNext() {
    if (!matches.length) return;
    const match = matches.find((m) => m.from >= editor.state.selection.to) || matches[0];
    editor.chain().setTextSelection(match).scrollIntoView().run();
    update({ match });
  }
  function replace(all) {
    const tr = editor.state.tr;
    for (const m of all ? [...matches].reverse() : [modal.match])
      tr.insertText(modal.replacement, m.from, m.to);
    editor.view.dispatch(tr);
    update({ match: null });
  }
  return (
    <div
      className={"blog-rich-editor" + (full ? " is-full" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !modal) setFull(false);
      }}
    >
      <div className="blog-editor-toolbar" role="group" aria-label="Formatting tools">
        <div className="blog-tabs">
          {["Home", "Paragraph", "Insert"].map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={tab === name}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setTab(name)}
            >
              {name}
            </button>
          ))}
          <span />
          {button("Find and replace", Search, () =>
            setModal({ kind: "Find and replace", query: "", replacement: "" }),
          )}
          {button("Preview", Eye, () => setModal({ kind: "Preview" }))}
          {button(full ? "Exit fullscreen" : "Fullscreen", full ? Minimize : Maximize, () => setFull(!full))}
        </div>
        <div className="blog-ribbon">
          {tab === "Home" && (
            <>
              <div>
                {button("Undo (Ctrl+Z)", Undo2, () => chain().undo().run(), undefined, !editor.can().undo())}
                {button("Redo (Ctrl+Y)", Redo2, () => chain().redo().run(), undefined, !editor.can().redo())}
              </div>
              <div>
                {select(
                  "Font family",
                  style.fontFamily?.replace(/['"]/g, "") || "Default",
                  ["Default", ...BLOG_FONTS],
                  (v) => (v === "Default" ? chain().unsetFontFamily().run() : chain().setFontFamily(v).run()),
                )}
                {select("Font size (px)", size, BLOG_SIZES, (v) =>
                  chain()
                    .setFontSize(v + "px")
                    .run(),
                )}
                {[-1, 1].map((step) =>
                  button(
                    step > 0 ? "Increase font size" : "Decrease font size",
                    step > 0 ? AArrowUp : AArrowDown,
                    () =>
                      chain()
                        .setFontSize(BLOG_SIZES[BLOG_SIZES.indexOf(size) + step] + "px")
                        .run(),
                    undefined,
                    !BLOG_SIZES[BLOG_SIZES.indexOf(size) + step],
                  ),
                )}
              </div>
              <div>
                {[
                  ["Bold (Ctrl+B)", Bold, "bold", "toggleBold"],
                  ["Italic (Ctrl+I)", Italic, "italic", "toggleItalic"],
                  ["Underline (Ctrl+U)", Underline, "underline", "toggleUnderline"],
                  ["Strikethrough", Strikethrough, "strike", "toggleStrike"],
                ].map(([label, icon, mark, cmd]) =>
                  button(label, icon, () => chain()[cmd]().run(), editor.isActive(mark)),
                )}
                {color("Text color", Baseline, "color", "setColor", "#123456")}
                {color("Highlight color", Highlighter, "backgroundColor", "setBackgroundColor", "#fff176")}
                {button(
                  "Superscript",
                  Sup,
                  () => chain().unsetSubscript().toggleSuperscript().run(),
                  editor.isActive("superscript"),
                )}
                {button(
                  "Subscript",
                  Sub,
                  () => chain().unsetSuperscript().toggleSubscript().run(),
                  editor.isActive("subscript"),
                )}
                {button("Clear formatting", Eraser, () =>
                  chain()
                    .unsetAllMarks()
                    .clearNodes()
                    .resetAttributes("paragraph", ["indent", "after", "leading", "textAlign"])
                    .run(),
                )}
              </div>
            </>
          )}
          {tab !== "Insert" && (
            <div>
              {select(
                "Paragraph style",
                quote ? "Blockquote" : level ? "Heading " + level : "Normal",
                ["Normal", "Heading 2", "Heading 3", "Heading 4", "Blockquote"],
                (v) => {
                  const c = chain();
                  if (quote) c.unsetBlockquote();
                  if (v === "Blockquote") c.setParagraph().setBlockquote();
                  else if (v === "Normal") c.setParagraph();
                  else c.setHeading({ level: Number(v.slice(-1)) });
                  c.run();
                },
              )}
            </div>
          )}
          {tab === "Paragraph" && (
            <>
              <div>
                {[AlignLeft, AlignCenter, AlignRight, AlignJustify].map((icon, i) => {
                  const align = ["left", "center", "right", "justify"][i];
                  return button(
                    "Align " + align,
                    icon,
                    () => chain().setTextAlign(align).run(),
                    (block.textAlign || "left") === align,
                  );
                })}
              </div>
              <div>
                {button(
                  "Bullet list",
                  List,
                  () => chain().toggleBulletList().run(),
                  editor.isActive("bulletList"),
                )}
                {button(
                  "Numbered list",
                  ListOrdered,
                  () => chain().toggleOrderedList().run(),
                  editor.isActive("orderedList"),
                )}
                {button("Decrease indent", IndentDecrease, () => indent(-1))}
                {button("Increase indent", IndentIncrease, () => indent(1))}
              </div>
              <div>
                Line{" "}
                {select("Line spacing", block.leading || "1.75", [1, 1.15, 1.5, 1.75, 2, 2.5], (leading) =>
                  setBlock({ leading }),
                )}
                After{" "}
                {select(
                  "Paragraph spacing",
                  block.after || "12px",
                  [0, 6, 12, 18, 24, 36].map((n) => n + "px"),
                  (after) => setBlock({ after }),
                )}
              </div>
            </>
          )}
          {tab !== "Paragraph" && (
            <div>
              {button("Add or edit link (Ctrl+K)", Link2, openLink, linked)}
              {button("Remove link", Unlink, removeLink, undefined, !linked)}
            </div>
          )}
          {tab === "Insert" && (
            <>
              <div>
                {button("Insert image", ImagePlus, () => setModal({ kind: "Image", url: "", display: "" }))}
                {button("Horizontal divider", Minus, () => chain().setHorizontalRule().run())}
                {button(
                  "Insert table",
                  Table,
                  () => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
                  undefined,
                  table,
                )}
              </div>
              <div>
                {[
                  ["Add row", Rows3, "addRowAfter"],
                  ["Remove row", Rows3, "deleteRow"],
                  ["Add column", Columns3, "addColumnAfter"],
                  ["Remove column", Columns3, "deleteColumn"],
                  ["Delete table", Trash2, "deleteTable"],
                ].map(([label, Icon, cmd]) => (
                  <button
                    key={cmd}
                    type="button"
                    disabled={disabled || !table}
                    title={label}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => chain()[cmd]().run()}
                  >
                    <Icon size={14} />
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      <EditorContent editor={editor} className="blog-editor-surface" />
      <footer>
        {text.trim() ? text.trim().split(/\s+/).length : 0} words · {Array.from(text).length} characters
      </footer>
      {modal && (
        <Dialog title={modal.kind} close={close} apply={modal.kind === "Find and replace" ? findNext : apply}>
          {modal.kind === "Preview" ? (
            <article className="blog-article-content">
              <h2>{title || "Untitled post"}</h2>
              {featuredImage && <img src={featuredImage} alt="" />}
              <div dangerouslySetInnerHTML={{ __html: sanitizeBlogHtml(editor.getHTML()) }} />
            </article>
          ) : modal.kind === "Find and replace" ? (
            <>
              <label>
                Find (case sensitive)
                <input value={modal.query} onChange={(e) => update({ query: e.target.value, match: null })} />
              </label>
              <label>
                Replace with
                <input value={modal.replacement} onChange={(e) => update({ replacement: e.target.value })} />
              </label>
              <output>
                {modal.match ? matches.findIndex((m) => m.from === modal.match.from) + 1 : 0} of{" "}
                {matches.length} matches
              </output>
              <div>
                <button type="button" disabled={!matches.length} onClick={findNext}>
                  Find next
                </button>
                <button type="button" disabled={!modal.match} onClick={() => replace(false)}>
                  Replace
                </button>
                <button type="button" disabled={!matches.length} onClick={() => replace(true)}>
                  Replace all
                </button>
              </div>
            </>
          ) : (
            <>
              <label>
                {modal.kind === "Link" ? "Display text" : "Image description"}
                <input
                  value={modal.display}
                  readOnly={modal.text?.includes("\n")}
                  onChange={(e) => update({ display: e.target.value })}
                />
              </label>
              <label>
                {modal.kind === "Link" ? "Destination URL" : "Image URL"}
                <input
                  inputMode="url"
                  placeholder="/blog or https://example.com"
                  value={modal.url}
                  onChange={(e) => update({ url: e.target.value })}
                />
              </label>
              {modal.kind === "Link" && (
                <label className="blog-check">
                  <input
                    type="checkbox"
                    checked={modal.blank}
                    onChange={(e) => update({ blank: e.target.checked })}
                  />
                  Open in new tab
                </label>
              )}
              {modal.error && <p role="alert">{modal.error}</p>}
              <div>
                <button type="button" className="button" onClick={apply}>
                  Apply
                </button>
                <button type="button" onClick={close}>
                  Cancel
                </button>
                {modal.kind === "Link" && linked && (
                  <button type="button" onClick={removeLink}>
                    Remove link
                  </button>
                )}
              </div>
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}
