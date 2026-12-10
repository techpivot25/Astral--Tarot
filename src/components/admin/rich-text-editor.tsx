import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Eraser,
  Highlighter,
  Image as ImageIcon,
  Indent,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Outdent,
  Palette,
  Quote,
  Redo2,
  Strikethrough,
  Subscript,
  Superscript,
  Table,
  Underline,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { readingTime, uploadBlogImage } from "@/lib/blog-admin";
import { isSafeHttpOrRelativeUrl } from "@/lib/sanitize-client";

const FONTS = [
  "Default",
  "Poppins",
  "Georgia",
  "Times New Roman",
  "Arial",
  "Verdana",
  "Cinzel",
  "Cormorant Garamond",
  "Courier New",
];

const SIZES: Array<[string, string]> = [
  ["Small (10pt)", "2"],
  ["Normal (12pt)", "3"],
  ["Medium (14pt)", "4"],
  ["Large (18pt)", "5"],
  ["X-Large (24pt)", "6"],
  ["Huge (36pt)", "7"],
];

const BLOCK_STYLES: Array<[string, string]> = [
  ["Normal text", "<p>"],
  ["Heading 1", "<h1>"],
  ["Heading 2", "<h2>"],
  ["Heading 3", "<h3>"],
  ["Heading 4", "<h4>"],
  ["Blockquote", "<blockquote>"],
];

function cmd(name: string, value?: string) {
  document.execCommand(name, false, value);
}

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function RichTextEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (html: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");
  const [linkText, setLinkText] = useState("");

  const [tableDialogOpen, setTableDialogOpen] = useState(false);
  const [tableRows, setTableRows] = useState("3");
  const [tableCols, setTableCols] = useState("3");

  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value;
    }
  }, [value]);

  const stats = useMemo(() => {
    const plain = value
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const words = plain ? plain.split(" ").filter(Boolean).length : 0;
    const chars = plain.length;
    return {
      words,
      chars,
      minutes: readingTime(value),
    };
  }, [value]);

  const push = () => onChange(ref.current?.innerHTML ?? "");

  function saveSelection() {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  }

  function restoreSelection() {
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    } else {
      ref.current?.focus();
    }
  }

  async function onPickImage(file: File) {
    try {
      const url = await uploadBlogImage(file);
      ref.current?.focus();
      cmd(
        "insertHTML",
        `<img src="${escapeAttr(url)}" alt="" style="max-width:100%;border-radius:8px" />`,
      );
      push();
      toast.success("Image added to the post");
    } catch (err) {
      toast.error("Image upload failed", {
        description:
          err instanceof Error ? err.message : "Please try a different file.",
      });
    }
  }

  function insertLink() {
    const trimmed = linkUrl.trim();
    if (!isSafeHttpOrRelativeUrl(trimmed)) {
      toast.error("Invalid link URL", {
        description: "Use a valid https://, http://, or / relative URL.",
      });
      return;
    }
    restoreSelection();
    if (linkText.trim()) {
      cmd(
        "insertHTML",
        `<a href="${escapeAttr(trimmed)}" target="_blank" rel="noopener noreferrer">${escapeAttr(linkText.trim())}</a>`,
      );
    } else {
      cmd("createLink", trimmed);
    }
    push();
    setLinkDialogOpen(false);
    setLinkUrl("https://");
    setLinkText("");
  }

  function insertTable() {
    const rows = Math.min(20, Math.max(1, Number(tableRows) || 3));
    const cols = Math.min(10, Math.max(1, Number(tableCols) || 3));
    const headerCell =
      '<th style="border:1px solid #d4d4d8;padding:8px;text-align:left">Header</th>';
    const bodyCell =
      '<td style="border:1px solid #d4d4d8;padding:8px">&nbsp;</td>';
    const headerRow = `<thead><tr>${headerCell.repeat(cols)}</tr></thead>`;
    const bodyRows = Array.from({ length: Math.max(1, rows - 1) })
      .map(() => `<tr>${bodyCell.repeat(cols)}</tr>`)
      .join("");
    const html = `<table style="border-collapse:collapse;width:100%">${headerRow}<tbody>${bodyRows}</tbody></table><p><br/></p>`;
    restoreSelection();
    cmd("insertHTML", html);
    push();
    setTableDialogOpen(false);
  }

  const Btn = ({
    title,
    onClick,
    children,
  }: {
    title: string;
    onClick: () => void;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      title={title}
      aria-label={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => {
        onClick();
        push();
      }}
      className="grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
    >
      {children}
    </button>
  );

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="space-y-1.5 border-b border-border bg-muted/30 p-2.5">
        <div className="flex flex-wrap items-center gap-1">
          <Btn title="Undo" onClick={() => cmd("undo")}>
            <Undo2 className="size-4" />
          </Btn>
          <Btn title="Redo" onClick={() => cmd("redo")}>
            <Redo2 className="size-4" />
          </Btn>
          <Btn title="Clear formatting" onClick={() => cmd("removeFormat")}>
            <Eraser className="size-4" />
          </Btn>

          <span className="mx-1 h-6 w-px bg-border" />

          <select
            aria-label="Paragraph style"
            defaultValue="<p>"
            onChange={(e) => {
              cmd("formatBlock", e.target.value);
              push();
            }}
            className="h-8 rounded-md border border-border bg-background px-2 text-xs font-medium"
          >
            {BLOCK_STYLES.map(([label, tag]) => (
              <option key={tag} value={tag}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Font family"
            defaultValue="Default"
            onChange={(e) => {
              cmd(
                "fontName",
                e.target.value === "Default" ? "inherit" : e.target.value,
              );
              push();
            }}
            className="h-8 rounded-md border border-border bg-background px-2 text-xs"
          >
            {FONTS.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>

          <select
            aria-label="Font size"
            defaultValue="3"
            onChange={(e) => {
              cmd("fontSize", e.target.value);
              push();
            }}
            className="h-8 rounded-md border border-border bg-background px-2 text-xs"
          >
            {SIZES.map(([label, size]) => (
              <option key={label} value={size}>
                {label}
              </option>
            ))}
          </select>

          <span className="mx-1 h-6 w-px bg-border" />

          <Btn title="Bold" onClick={() => cmd("bold")}>
            <Bold className="size-4" />
          </Btn>
          <Btn title="Italic" onClick={() => cmd("italic")}>
            <Italic className="size-4" />
          </Btn>
          <Btn title="Underline" onClick={() => cmd("underline")}>
            <Underline className="size-4" />
          </Btn>
          <Btn title="Strikethrough" onClick={() => cmd("strikeThrough")}>
            <Strikethrough className="size-4" />
          </Btn>
          <Btn title="Subscript" onClick={() => cmd("subscript")}>
            <Subscript className="size-4" />
          </Btn>
          <Btn title="Superscript" onClick={() => cmd("superscript")}>
            <Superscript className="size-4" />
          </Btn>
        </div>

        <div className="flex flex-wrap items-center gap-1 border-t border-border/60 pt-1.5">
          <label
            title="Text colour"
            className="grid size-8 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Palette className="size-4" />
            <input
              type="color"
              aria-label="Text colour"
              className="sr-only"
              onChange={(e) => {
                cmd("foreColor", e.target.value);
                push();
              }}
            />
          </label>
          <label
            title="Highlight colour"
            className="grid size-8 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Highlighter className="size-4" />
            <input
              type="color"
              aria-label="Highlight colour"
              defaultValue="#fef08a"
              className="sr-only"
              onChange={(e) => {
                cmd("hiliteColor", e.target.value);
                push();
              }}
            />
          </label>

          <span className="mx-1 h-6 w-px bg-border" />

          <Btn title="Bulleted list" onClick={() => cmd("insertUnorderedList")}>
            <List className="size-4" />
          </Btn>
          <Btn title="Numbered list" onClick={() => cmd("insertOrderedList")}>
            <ListOrdered className="size-4" />
          </Btn>
          <Btn title="Decrease indent" onClick={() => cmd("outdent")}>
            <Outdent className="size-4" />
          </Btn>
          <Btn title="Increase indent" onClick={() => cmd("indent")}>
            <Indent className="size-4" />
          </Btn>
          <Btn title="Quote" onClick={() => cmd("formatBlock", "<blockquote>")}>
            <Quote className="size-4" />
          </Btn>

          <span className="mx-1 h-6 w-px bg-border" />

          <Btn title="Align left" onClick={() => cmd("justifyLeft")}>
            <AlignLeft className="size-4" />
          </Btn>
          <Btn title="Align centre" onClick={() => cmd("justifyCenter")}>
            <AlignCenter className="size-4" />
          </Btn>
          <Btn title="Align right" onClick={() => cmd("justifyRight")}>
            <AlignRight className="size-4" />
          </Btn>
          <Btn title="Justify" onClick={() => cmd("justifyFull")}>
            <AlignJustify className="size-4" />
          </Btn>

          <span className="mx-1 h-6 w-px bg-border" />

          <button
            type="button"
            title="Insert link"
            aria-label="Insert link"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              saveSelection();
              const selectedText = window.getSelection()?.toString() ?? "";
              setLinkText(selectedText);
              setLinkDialogOpen(true);
            }}
            className="grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <Link2 className="size-4" />
          </button>
          <Btn title="Insert image" onClick={() => fileRef.current?.click()}>
            <ImageIcon className="size-4" />
          </Btn>
          <button
            type="button"
            title="Insert table"
            aria-label="Insert table"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              saveSelection();
              setTableDialogOpen(true);
            }}
            className="grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <Table className="size-4" />
          </button>
          <Btn
            title="Insert horizontal divider"
            onClick={() => cmd("insertHorizontalRule")}
          >
            <Minus className="size-4" />
          </Btn>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void onPickImage(f);
          e.target.value = "";
        }}
      />

      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={push}
        onBlur={push}
        role="textbox"
        aria-multiline="true"
        aria-label="Blog content"
        className="admin-prose min-h-[440px] w-full bg-background p-6 outline-none"
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/20 px-4 py-2 text-xs text-muted-foreground">
        <span>
          {stats.words} {stats.words === 1 ? "word" : "words"} · {stats.chars}{" "}
          characters
        </span>
        <span>~{stats.minutes} min read</span>
      </div>

      <Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Insert link</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="editor-link-text">Display text</Label>
              <Input
                id="editor-link-text"
                placeholder="Optional link text"
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="editor-link-url">URL</Label>
              <Input
                id="editor-link-url"
                placeholder="https://astraltarot24.in"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLinkDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="button" onClick={insertLink}>
                Insert link
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={tableDialogOpen} onOpenChange={setTableDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Insert table</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="table-rows">Rows</Label>
              <Input
                id="table-rows"
                type="number"
                min={1}
                max={20}
                value={tableRows}
                onChange={(e) => setTableRows(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="table-cols">Columns</Label>
              <Input
                id="table-cols"
                type="number"
                min={1}
                max={10}
                value={tableCols}
                onChange={(e) => setTableCols(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTableDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={insertTable}>
              Insert table
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
