"""Pure Python standard-library PDF 1.4 generator for SmartLearn reports.

Produces valid, multi-page PDF documents with clean typography, indigo header
bars, section headings, tables, and key-value rows without requiring any external
PDF library.
"""

from typing import List, Sequence, Tuple
import textwrap


def _pdf_escape(text: str) -> str:
    safe = (text or "").encode("latin-1", "replace").decode("latin-1")
    return safe.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


class _PDFPageBuilder:
    PAGE_W = 595.28  # A4 width (pt)
    PAGE_H = 841.89  # A4 height (pt)
    MARGIN_X = 44
    TOP_Y = 795
    BOTTOM_Y = 52

    def __init__(self):
        self.pages: List[List[str]] = []
        self.current: List[str] = []
        self.y = self.TOP_Y
        self._new_page()

    def _new_page(self) -> None:
        if self.current:
            self.pages.append(self.current)
        self.current = []
        self.y = self.TOP_Y

    def ensure_space(self, height: float) -> None:
        if self.y - height < self.BOTTOM_Y:
            self._new_page()

    def rect(self, x: float, y: float, w: float, h: float, fill_rgb: Tuple[float, float, float], stroke_rgb: Tuple[float, float, float] = None) -> None:
        r, g, b = fill_rgb
        self.current.append(f"{r:.3f} {g:.3f} {b:.3f} rg")
        if stroke_rgb:
            sr, sg, sb = stroke_rgb
            self.current.append(f"{sr:.3f} {sg:.3f} {sb:.3f} RG 0.6 w")
            self.current.append(f"{x:.2f} {y:.2f} {w:.2f} {h:.2f} re B")
        else:
            self.current.append(f"{x:.2f} {y:.2f} {w:.2f} {h:.2f} re f")

    def text(self, x: float, y: float, content: str, size: float = 10, font: str = "F1", rgb: Tuple[float, float, float] = (0.12, 0.16, 0.24)) -> None:
        r, g, b = rgb
        self.current.append(
            f"BT /{font} {size:.1f} Tf {r:.3f} {g:.3f} {b:.3f} rg 1 0 0 1 {x:.2f} {y:.2f} Tm ({_pdf_escape(content)}) Tj ET"
        )

    def header_banner(self, title: str, subtitle: str, generated_at: str) -> None:
        bar_h = 68
        self.rect(0, self.PAGE_H - bar_h, self.PAGE_W, bar_h, (0.15, 0.18, 0.44))
        self.rect(0, self.PAGE_H - bar_h - 3, self.PAGE_W, 3, (0.23, 0.51, 0.96))
        self.text(self.MARGIN_X, self.PAGE_H - 30, f"SmartLearn  |  {title}", size=16, font="F2", rgb=(1, 1, 1))
        self.text(self.MARGIN_X, self.PAGE_H - 50, subtitle, size=9.5, font="F1", rgb=(0.82, 0.87, 0.98))
        self.text(self.PAGE_W - self.MARGIN_X - 165, self.PAGE_H - 50, f"Generated: {generated_at}", size=8.5, font="F1", rgb=(0.82, 0.87, 0.98))
        self.y = self.PAGE_H - bar_h - 24

    def section_title(self, label: str) -> None:
        self.ensure_space(34)
        self.y -= 8
        self.text(self.MARGIN_X, self.y, label, size=11.5, font="F2", rgb=(0.15, 0.18, 0.44))
        self.y -= 5
        self.rect(self.MARGIN_X, self.y, self.PAGE_W - 2 * self.MARGIN_X, 1, (0.85, 0.88, 0.94))
        self.y -= 14

    def kpi_row(self, items: Sequence[Tuple[str, str]]) -> None:
        if not items:
            return
        self.ensure_space(56)
        total_w = self.PAGE_W - 2 * self.MARGIN_X
        gap = 8
        card_w = (total_w - gap * (len(items) - 1)) / len(items)
        card_h = 44
        base_y = self.y - card_h
        for idx, (label, value) in enumerate(items):
            x = self.MARGIN_X + idx * (card_w + gap)
            self.rect(x, base_y, card_w, card_h, (0.96, 0.97, 1.0), (0.84, 0.87, 0.95))
            self.text(x + 9, base_y + 27, label[:26], size=7.5, font="F1", rgb=(0.38, 0.44, 0.56))
            self.text(x + 9, base_y + 10, str(value)[:20], size=13, font="F2", rgb=(0.11, 0.14, 0.32))
        self.y = base_y - 14

    def kv_lines(self, pairs: Sequence[Tuple[str, str]]) -> None:
        for k, v in pairs:
            wrapped = textwrap.wrap(str(v), width=68) or [""]
            self.ensure_space(15 * len(wrapped))
            self.text(self.MARGIN_X, self.y, f"{k}:", size=9.2, font="F2", rgb=(0.25, 0.30, 0.42))
            self.text(self.MARGIN_X + 140, self.y, wrapped[0], size=9.2, font="F1", rgb=(0.12, 0.16, 0.24))
            self.y -= 14
            for cont in wrapped[1:]:
                self.text(self.MARGIN_X + 140, self.y, cont, size=9.2, font="F1", rgb=(0.12, 0.16, 0.24))
                self.y -= 13

    def table(self, headers: Sequence[str], rows: Sequence[Sequence[str]], col_weights: Sequence[float]) -> None:
        total_w = self.PAGE_W - 2 * self.MARGIN_X
        weight_sum = sum(col_weights) or 1
        col_widths = [total_w * (w / weight_sum) for w in col_weights]

        def draw_header():
            self.ensure_space(24)
            h = 20
            self.rect(self.MARGIN_X, self.y - h, total_w, h, (0.93, 0.95, 0.99), (0.82, 0.85, 0.92))
            cx = self.MARGIN_X + 6
            for header, w in zip(headers, col_widths):
                self.text(cx, self.y - 13, str(header)[: max(4, int(w / 5.2))], size=8.3, font="F2", rgb=(0.15, 0.18, 0.44))
                cx += w
            self.y -= h

        draw_header()
        if not rows:
            self.ensure_space(20)
            self.rect(self.MARGIN_X, self.y - 20, total_w, 20, (1, 1, 1), (0.89, 0.91, 0.95))
            self.text(self.MARGIN_X + 8, self.y - 13, "No records available for the selected filters.", size=8.5, font="F1", rgb=(0.45, 0.50, 0.60))
            self.y -= 24
            return

        for idx, row in enumerate(rows):
            row_h = 19
            if self.y - row_h < self.BOTTOM_Y:
                self._new_page()
                draw_header()
            bg = (0.985, 0.99, 1.0) if idx % 2 == 1 else (1, 1, 1)
            self.rect(self.MARGIN_X, self.y - row_h, total_w, row_h, bg, (0.90, 0.92, 0.96))
            cx = self.MARGIN_X + 6
            for val, w in zip(row, col_widths):
                max_chars = max(5, int((w - 10) / 4.7))
                txt = str(val if val is not None else "-")
                if len(txt) > max_chars:
                    txt = txt[: max_chars - 2] + ".."
                self.text(cx, self.y - 13, txt, size=8.1, font="F1", rgb=(0.16, 0.20, 0.29))
                cx += w
            self.y -= row_h
        self.y -= 10

    def note(self, message: str) -> None:
        lines = textwrap.wrap(message, width=92)
        self.ensure_space(13 * len(lines) + 8)
        for line in lines:
            self.text(self.MARGIN_X, self.y, line, size=8.4, font="F1", rgb=(0.40, 0.45, 0.55))
            self.y -= 12

    def build_bytes(self) -> bytes:
        if self.current:
            self.pages.append(self.current)
            self.current = []

        total_pages = len(self.pages)
        objects: List[bytes] = []

        def add_obj(body: bytes) -> int:
            objects.append(body)
            return len(objects)

        catalog_id = add_obj(b"")  # placeholder 1
        pages_id = add_obj(b"")    # placeholder 2
        font_regular = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
        font_bold = add_obj(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")

        page_ids = []
        for idx, cmds in enumerate(self.pages, start=1):
            footer = f"BT /F1 7.8 Tf 0.45 0.50 0.60 rg 1 0 0 1 {self.MARGIN_X:.2f} 28 Tm (SmartLearn - Local Prototype Report) Tj ET"
            page_num = f"BT /F1 7.8 Tf 0.45 0.50 0.60 rg 1 0 0 1 {self.PAGE_W - self.MARGIN_X - 58:.2f} 28 Tm (Page {idx} of {total_pages}) Tj ET"
            stream_data = "\n".join(cmds + [footer, page_num]).encode("latin-1", "replace")
            content_id = add_obj(f"<< /Length {len(stream_data)} >>\nstream\n".encode("ascii") + stream_data + b"\nendstream")
            page_obj = (
                f"<< /Type /Page /Parent {pages_id} 0 R "
                f"/MediaBox [0 0 {self.PAGE_W:.2f} {self.PAGE_H:.2f}] "
                f"/Resources << /Font << /F1 {font_regular} 0 R /F2 {font_bold} 0 R >> >> "
                f"/Contents {content_id} 0 R >>"
            ).encode("ascii")
            page_ids.append(add_obj(page_obj))

        kids = " ".join(f"{pid} 0 R" for pid in page_ids)
        objects[pages_id - 1] = f"<< /Type /Pages /Kids [{kids}] /Count {len(page_ids)} >>".encode("ascii")
        objects[catalog_id - 1] = f"<< /Type /Catalog /Pages {pages_id} 0 R >>".encode("ascii")

        buf = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
        offsets = [0]
        for idx, obj in enumerate(objects, start=1):
            offsets.append(len(buf))
            buf.extend(f"{idx} 0 obj\n".encode("ascii"))
            buf.extend(obj)
            buf.extend(b"\nendobj\n")

        xref_offset = len(buf)
        buf.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
        buf.extend(b"0000000000 65535 f \n")
        for off in offsets[1:]:
            buf.extend(f"{off:010d} 00000 n \n".encode("ascii"))
        buf.extend(
            f"trailer\n<< /Size {len(objects) + 1} /Root {catalog_id} 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n".encode("ascii")
        )
        return bytes(buf)


def generate_report_pdf(title: str, subtitle: str, generated_at: str, sections: List[dict]) -> bytes:
    pdf = _PDFPageBuilder()
    pdf.header_banner(title, subtitle, generated_at)
    for sec in sections:
        kind = sec.get("type")
        if sec.get("title"):
            pdf.section_title(sec["title"])
        if kind == "kpis":
            pdf.kpi_row(sec.get("items", []))
        elif kind == "kv":
            pdf.kv_lines(sec.get("pairs", []))
        elif kind == "table":
            pdf.table(sec.get("headers", []), sec.get("rows", []), sec.get("weights", []))
        elif kind == "note":
            pdf.note(sec.get("text", ""))
    return pdf.build_bytes()
