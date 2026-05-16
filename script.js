document.addEventListener("DOMContentLoaded", () => {
    const editor = ace.edit("editor");
    const codeTypeSelect = document.getElementById("code-type");
    const previewElement = document.getElementById("preview");
    const previewStage = document.getElementById("preview-stage");
    const previewWrapper = document.getElementById("preview-wrapper");
    const widthInput = document.getElementById("width");
    const heightInput = document.getElementById("height");
    const autoSizeBtn = document.getElementById("auto-size");
    const savePngBtn = document.getElementById("save-png");
    const openFileBtn = document.getElementById("open-file");
    const fileInput = document.getElementById("file-input");
    const copyCodeBtn = document.getElementById("copy-code");
    const pasteCodeBtn = document.getElementById("paste-code");
    const zoomInBtn = document.getElementById("zoom-in");
    const zoomOutBtn = document.getElementById("zoom-out");
    const zoomResetBtn = document.getElementById("zoom-reset");
    const zoomLevelElement = document.getElementById("zoom-level");
    const resolutionScaleSelect = document.getElementById("resolution-scale");
    const splitter = document.querySelector(".splitter");
    const toast = document.getElementById("toast");

    const samples = {
        html: `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <style>
    body {
      margin: 0;
      min-height: 700px;
      display: grid;
      place-items: center;
      font-family: "PingFang SC", Arial, sans-serif;
      background: #f4f7f4;
      color: #18231f;
    }
    .poster {
      width: 760px;
      padding: 64px;
      border-radius: 24px;
      background: white;
      box-shadow: 0 24px 60px rgba(19, 34, 29, 0.14);
    }
    h1 { margin: 0 0 18px; font-size: 54px; }
    p { margin: 0; color: #61716b; font-size: 22px; line-height: 1.7; }
    strong { color: #0b8f7c; }
  </style>
</head>
<body>
  <section class="poster">
    <h1>把代码变成图片</h1>
    <p>编辑 HTML、SVG 或 Markdown，预览满意后导出 <strong>PNG</strong>。</p>
  </section>
</body>
</html>`,
        svg: `<svg width="900" height="620" viewBox="0 0 900 620" xmlns="http://www.w3.org/2000/svg">
  <rect width="900" height="620" rx="36" fill="#F7FAF7"/>
  <circle cx="728" cy="120" r="82" fill="#FFE7D9"/>
  <rect x="110" y="110" width="680" height="400" rx="28" fill="white" stroke="#D8E2DC"/>
  <path d="M190 356L322 230L440 332L522 254L708 426H190V356Z" fill="#DFF4EF"/>
  <circle cx="580" cy="198" r="42" fill="#F47B45"/>
  <text x="450" y="528" text-anchor="middle" font-size="40" font-family="Arial, sans-serif" fill="#16221F">SVG Preview</text>
</svg>`,
        markdown: `# CodeSnap

把代码、文档或 SVG 快速排成一张干净的图片。

## 清单

- 支持 HTML、SVG、Markdown
- 可拖动分栏并调节预览缩放
- 可选择 1x 到 4x 导出倍率

> 好看的工具会让反复使用这件事轻一点。

\`\`\`javascript
const exportScale = 2;
console.log("Ready to snap", exportScale);
\`\`\``
    };

    let zoomLevel = 1;
    let toastTimer = 0;

    configureEditor();
    wireEvents();
    setDefaultContent("html");
    updatePreview();
    updateSize();
    updateZoom();
    renderIcons();

    function configureEditor() {
        editor.setTheme("ace/theme/tomorrow_night_eighties");
        editor.session.setMode("ace/mode/html");
        editor.setFontSize(14);
        editor.setOptions({
            wrap: true,
            showPrintMargin: false,
            scrollPastEnd: 0.35,
            highlightActiveLine: true,
            useWorker: false
        });
    }

    function wireEvents() {
        editor.session.on("change", updatePreview);
        codeTypeSelect.addEventListener("change", handleLanguageChange);
        widthInput.addEventListener("input", updateSize);
        heightInput.addEventListener("input", updateSize);
        autoSizeBtn.addEventListener("click", autoDetectSize);
        zoomInBtn.addEventListener("click", () => changeZoom(0.1));
        zoomOutBtn.addEventListener("click", () => changeZoom(-0.1));
        zoomResetBtn.addEventListener("click", resetZoom);
        savePngBtn.addEventListener("click", savePng);
        openFileBtn.addEventListener("click", () => fileInput.click());
        fileInput.addEventListener("change", loadFile);
        copyCodeBtn.addEventListener("click", copyCode);
        pasteCodeBtn.addEventListener("click", pasteCode);
        window.addEventListener("resize", () => {
            editor.resize();
            updateStageSize();
        });
        setupSplitter();
    }

    function renderIcons() {
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    function setDefaultContent(type) {
        editor.setValue(samples[type], -1);
        editor.clearSelection();
    }

    function handleLanguageChange() {
        const type = codeTypeSelect.value;

        if (type === "html") {
            editor.session.setMode("ace/mode/html");
        } else if (type === "svg") {
            editor.session.setMode("ace/mode/xml");
        } else {
            editor.session.setMode("ace/mode/markdown");
        }

        setDefaultContent(type);
        updatePreview();
        autoDetectSize();
    }

    function updatePreview() {
        const code = editor.getValue();
        const type = codeTypeSelect.value;

        previewElement.classList.remove("markdown-content");
        previewElement.replaceChildren();

        if (type === "html") {
            const iframe = document.createElement("iframe");
            iframe.setAttribute("sandbox", "allow-same-origin allow-scripts");
            iframe.srcdoc = code;
            previewElement.appendChild(iframe);
        } else if (type === "svg") {
            previewElement.innerHTML = code;
        } else {
            const html = window.marked ? window.marked.parse(code) : code;
            previewElement.innerHTML = html;
            previewElement.classList.add("markdown-content");
        }

        updateSize();
    }

    function updateSize() {
        const width = toPositiveNumber(widthInput.value, 1000);
        const height = toPositiveNumber(heightInput.value, 700);

        previewElement.style.width = `${width}px`;
        previewElement.style.height = `${height}px`;
        updateStageSize();
    }

    function updateStageSize() {
        const width = toPositiveNumber(widthInput.value, 1000);
        const height = toPositiveNumber(heightInput.value, 700);
        previewStage.style.width = `${Math.ceil(width * zoomLevel)}px`;
        previewStage.style.height = `${Math.ceil(height * zoomLevel)}px`;
    }

    function autoDetectSize() {
        const type = codeTypeSelect.value;

        if (type === "svg") {
            const size = getSvgSize(editor.getValue());
            if (size) {
                widthInput.value = Math.round(size.width);
                heightInput.value = Math.round(size.height);
                updateSize();
                showToast("已读取 SVG 尺寸");
                return;
            }
        }

        if (type === "markdown") {
            widthInput.value = 900;
            heightInput.value = Math.max(700, previewElement.scrollHeight + 88);
            updateSize();
            showToast("已按 Markdown 内容调整");
            return;
        }

        const iframe = previewElement.querySelector("iframe");
        if (iframe) {
            const applyIframeSize = () => {
                const body = iframe.contentDocument && iframe.contentDocument.body;
                if (!body) return;

                widthInput.value = Math.max(900, body.scrollWidth);
                heightInput.value = Math.max(700, body.scrollHeight);
                updateSize();
                showToast("已按 HTML 内容调整");
            };
            iframe.addEventListener("load", applyIframeSize, { once: true });
            setTimeout(applyIframeSize, 80);
        }
    }

    function getSvgSize(code) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(code, "image/svg+xml");
        const svg = doc.querySelector("svg");
        if (!svg || doc.querySelector("parsererror")) return null;

        const width = parseSvgLength(svg.getAttribute("width"));
        const height = parseSvgLength(svg.getAttribute("height"));
        if (width && height) return { width, height };

        const viewBox = svg.getAttribute("viewBox");
        if (!viewBox) return null;

        const parts = viewBox.trim().split(/[\s,]+/).map(Number);
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
            return { width: parts[2], height: parts[3] };
        }

        return null;
    }

    function parseSvgLength(value) {
        if (!value) return 0;
        const match = String(value).match(/^([\d.]+)/);
        return match ? Number(match[1]) : 0;
    }

    function changeZoom(delta) {
        zoomLevel = Math.max(0.2, Math.min(3, Number((zoomLevel + delta).toFixed(2))));
        updateZoom();
    }

    function resetZoom() {
        zoomLevel = 1;
        updateZoom();
    }

    function updateZoom() {
        previewElement.style.transform = `scale(${zoomLevel})`;
        zoomLevelElement.textContent = `${Math.round(zoomLevel * 100)}%`;
        updateStageSize();
    }

    async function savePng() {
        const currentZoom = zoomLevel;
        const scale = toPositiveNumber(resolutionScaleSelect.value, 2);
        const target = getCanvasTarget();

        if (!target) {
            showToast("当前内容暂时无法导出");
            return;
        }

        previewElement.style.transform = "scale(1)";
        savePngBtn.disabled = true;
        showToast(`正在生成 ${scale}x PNG`);

        try {
            await waitForFonts(target);
            const canvas = await html2canvas(target, {
                backgroundColor: "#ffffff",
                scale,
                useCORS: true,
                allowTaint: true,
                logging: false
            });
            const link = document.createElement("a");
            link.download = `codesnap-${scale}x.png`;
            link.href = canvas.toDataURL("image/png");
            link.click();
            showToast("PNG 已生成");
        } catch (error) {
            console.error(error);
            showToast(`导出失败：${error.message}`);
        } finally {
            previewElement.style.transform = `scale(${currentZoom})`;
            savePngBtn.disabled = false;
        }
    }

    function getCanvasTarget() {
        const iframe = previewElement.querySelector("iframe");
        if (iframe && iframe.contentDocument && iframe.contentDocument.body) {
            return iframe.contentDocument.body;
        }
        return previewElement;
    }

    async function waitForFonts(target) {
        const doc = target.ownerDocument;
        if (doc.fonts && doc.fonts.ready) {
            await doc.fonts.ready;
        }
    }

    async function copyCode() {
        try {
            await navigator.clipboard.writeText(editor.getValue());
            showToast("已复制");
        } catch (error) {
            editor.focus();
            editor.selectAll();
            const copied = document.execCommand("copy");
            showToast(copied ? "已复制" : "复制失败");
        }
    }

    async function pasteCode() {
        try {
            const text = await navigator.clipboard.readText();
            if (!text) {
                showToast("剪贴板为空");
                return;
            }
            editor.setValue(text, -1);
            detectCodeType(text);
            updatePreview();
            showToast("已粘贴");
        } catch (error) {
            showToast("浏览器未允许读取剪贴板");
        }
    }

    function loadFile(event) {
        const file = event.target.files && event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = () => {
            const text = String(reader.result || "");
            editor.setValue(text, -1);
            setTypeByFileName(file.name);
            updatePreview();
            autoDetectSize();
            showToast(`已打开 ${file.name}`);
        };
        reader.readAsText(file);
        event.target.value = "";
    }

    function setTypeByFileName(name) {
        const lowerName = name.toLowerCase();
        if (lowerName.endsWith(".svg")) {
            codeTypeSelect.value = "svg";
            editor.session.setMode("ace/mode/xml");
        } else if (lowerName.endsWith(".md") || lowerName.endsWith(".markdown")) {
            codeTypeSelect.value = "markdown";
            editor.session.setMode("ace/mode/markdown");
        } else {
            codeTypeSelect.value = "html";
            editor.session.setMode("ace/mode/html");
        }
    }

    function detectCodeType(text) {
        const code = text.trim().toLowerCase();

        if (code.startsWith("<svg") || code.includes("<svg")) {
            codeTypeSelect.value = "svg";
            editor.session.setMode("ace/mode/xml");
        } else if (code.startsWith("<!doctype html") || code.startsWith("<html") || code.includes("<body")) {
            codeTypeSelect.value = "html";
            editor.session.setMode("ace/mode/html");
        } else {
            codeTypeSelect.value = "markdown";
            editor.session.setMode("ace/mode/markdown");
        }
    }

    function setupSplitter() {
        let startX = 0;
        let startWidth = 0;

        splitter.addEventListener("pointerdown", (event) => {
            if (window.matchMedia("(max-width: 960px)").matches) return;

            startX = event.clientX;
            startWidth = document.querySelector(".editor-pane").getBoundingClientRect().width;
            document.body.classList.add("resizing");
            splitter.setPointerCapture(event.pointerId);
        });

        splitter.addEventListener("pointermove", (event) => {
            if (!document.body.classList.contains("resizing")) return;

            const workspace = document.querySelector(".workspace");
            const workspaceWidth = workspace.getBoundingClientRect().width - splitter.offsetWidth;
            const nextWidth = startWidth + event.clientX - startX;
            const clamped = Math.max(320, Math.min(workspaceWidth * 0.7, nextWidth));
            document.documentElement.style.setProperty("--editor-width", `${clamped}px`);
            editor.resize();
        });

        const stopResize = (event) => {
            if (!document.body.classList.contains("resizing")) return;
            document.body.classList.remove("resizing");
            if (event && typeof event.pointerId === "number" && splitter.hasPointerCapture(event.pointerId)) {
                splitter.releasePointerCapture(event.pointerId);
            }
        };

        splitter.addEventListener("pointerup", stopResize);
        splitter.addEventListener("pointercancel", stopResize);
        window.addEventListener("blur", stopResize);
    }

    function showToast(message) {
        window.clearTimeout(toastTimer);
        toast.textContent = message;
        toast.classList.add("show");
        toastTimer = window.setTimeout(() => {
            toast.classList.remove("show");
        }, 2200);
    }

    function toPositiveNumber(value, fallback) {
        const number = Number(value);
        return Number.isFinite(number) && number > 0 ? number : fallback;
    }
});
