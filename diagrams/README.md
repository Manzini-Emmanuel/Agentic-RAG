# Dissertation Chapter 5 Diagrams & Visuals Guide

This directory contains publication-ready diagrams generated for **Chapter 5: Implementation and Testing**.

---

## 📁 Pre-Rendered Image Files (Ready to Insert)

You do **not** need to manually draw anything. The high-resolution PNG image files have already been rendered and are ready to be dragged and dropped into Microsoft Word, Google Docs, or LaTeX:

| Figure | Filename | Chapter Section | Purpose / Description |
| :--- | :--- | :--- | :--- |
| **Figure 5.18** | [`Figure_5_18_System_Architecture.png`](./Figure_5_18_System_Architecture.png) | Section 5.4.1 | System Architecture, Docker/Network Ports, API Gateway, Agent Core, Persistence, and Dual Inference Providers |
| **Figure 5.19** | [`Figure_5_19_Data_Migration.png`](./Figure_5_19_Data_Migration.png) | Section 5.5 | Dual Data Migration Pipeline: Unstructured Excel Parsing into ChromaDB vs Structured CSV Seeding into SQLite/Postgres |
| **Figure 5.20** | [`Figure_5_20_ReAct_Execution_Flow.png`](./Figure_5_20_ReAct_Execution_Flow.png) | Section 5.2.4 | LangGraph ReAct Autonomous Agent Sequence: User Prompt, Tool Invocation, Reason/Act loop, Thought Stripping, and Final Response |

---

## 🖥️ Method 1: The 1-Click Interactive HTML Exporter (Recommended)

1. Double-click the file [`view_and_export_diagrams.html`](./view_and_export_diagrams.html) in this folder. It opens in Chrome or Microsoft Edge.
2. You will see all diagrams rendered in crisp vector format on a clean white background.
3. Click:
   - **📥 Download High-Res PNG (300 DPI)** for print-quality pictures.
   - **Vector SVG** for infinite resolution without pixelation.
   - **📋 Copy** to immediately paste the diagram into Word with `Ctrl + V`.

---

## 🌐 Method 2: Mermaid Live Editor (Free Online)

If you ever want to change a color, adjust the text, or export different formats online:
1. Visit [https://mermaid.live](https://mermaid.live) in your web browser.
2. Copy the diagram code from `CHAPTER_5_IMPLEMENTATION_AND_TESTING.md`.
3. Paste it into the left editor pane on mermaid.live.
4. Click **Actions** $\rightarrow$ **PNG** or **SVG** to download.

---

## 📝 Method 3: View Diagrams Live in VS Code / IDE

To view all diagrams rendered visually while reading the markdown file:
1. Open VS Code.
2. Go to Extensions (`Ctrl + Shift + X`) and search for **Markdown Preview Mermaid Support** (by Matt Bierner).
3. Click **Install**.
4. Open `CHAPTER_5_IMPLEMENTATION_AND_TESTING.md` and press `Ctrl + Shift + V` (Open Preview).
5. All Mermaid code blocks will render into diagrams.
