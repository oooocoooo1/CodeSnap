# CodeSnap

一个轻量的代码转 PNG 工具，支持编辑 HTML、SVG 和 Markdown，并在右侧实时预览后导出高清图片。

![CodeSnap 预览](assets/preview.png)

## 功能

- 支持 HTML、SVG、Markdown 三种内容类型
- 左侧 Ace 编辑器，右侧实时预览
- 支持拖拽调整编辑区和预览区宽度
- 支持设置画布宽高、自动识别尺寸
- 支持 1x、2x、3x、4x PNG 导出倍率
- 支持复制、粘贴、打开本地文件

## 使用

直接打开 `code-to-png-new.html` 即可使用。

如果希望通过本地服务预览：

```bash
py -m http.server 8137 --bind 127.0.0.1
```

然后访问：

```text
http://127.0.0.1:8137/code-to-png-new.html
```

## 文件结构

```text
.
├── assets/
│   └── preview.png
├── code-to-png-new.html
├── script.js
├── styles.css
└── README.md
```

## 依赖

页面通过 CDN 加载以下前端库：

- Ace Editor
- marked
- html2canvas
- Lucide Icons
