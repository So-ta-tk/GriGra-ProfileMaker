const canvas = document.getElementById("profileCanvas");
const ctx = canvas.getContext("2d");


// 24x24 の viewBox 基準の X ロゴパス
const xLogoPath = new Path2D(
  'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z'
);

function drawXLogo(ctx, x, y, size, color = '#000000') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.fillStyle = color;
  ctx.fill(xLogoPath);
  ctx.restore();
}

// 左上 (20, 20) に 48x48px で描画
drawXLogo(ctx, 20, 20, 48, '#000000');

function drawLine(ctx, begin, end, stroke = "black", width = 1, alpha = 0.5) {
    ctx.save(); // 描画設定を一時保存
    ctx.globalAlpha = alpha;
    if (stroke) ctx.strokeStyle = stroke;
    if (width) ctx.lineWidth = width;

    ctx.beginPath();
    ctx.moveTo(...begin);
    ctx.lineTo(...end);
    ctx.stroke();

    ctx.restore(); // 元の描画設定に戻す
}

function countChars(str) {
    let count = 0;
    for (let i = 0; i < str.length; i++) {
        const charCode = str.charCodeAt(i);
        if (charCode >= 0 && charCode <= 255) {
            count += 1; // 半角文字の場合は1文字としてカウント
        } else {
            count += 2; // 全角文字の場合は2文字としてカウント
        }
    }
    return count;
}

function lightenColor(color, amount = 0.4) {
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);

    const newR = Math.round(r + (255 - r) * amount);
    const newG = Math.round(g + (255 - g) * amount);
    const newB = Math.round(b + (255 - b) * amount);

    return `#${[newR, newG, newB]
        .map(v => v.toString(16).padStart(2, "0"))
        .join("")}`;
}

const fontSelect = document.getElementById("fontSelect");

let drawingId = 0;

async function drawProfileWithFont() {
    const currentId = ++drawingId;
    const selectedFont = document.getElementById("fontSelect").value;

    try {
        await document.fonts.load(`30px "${selectedFont}"`);
    } catch (error) {
        console.error("フォントの読み込みに失敗しました:", error);
    }

    // 待っている間に別のフォントが選ばれたら、古い描画はしない
    if (currentId !== drawingId) return;

    drawProfile();
}

function wrapTextByWidth(ctx, str, maxWidth) {
    if (!str) return [];
    const lines = [];
    for (const rawLine of str.split("\n")) {
        if (rawLine === "") {
            lines.push("");
            continue;
        }
        let current = "";
        for (const ch of rawLine) {
            const next = current + ch;
            if (current !== "" && ctx.measureText(next).width > maxWidth) {
                lines.push(current);
                current = ch;
            } else {
                current = next;
            }
        }
        if (current !== "") lines.push(current);
    }
    return lines;
}

function drawCard(ctx, x, y, w, h, radius, strokeColor) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.stroke();
}

function drawPillTitle(ctx, text, centerX, topY, width, height, bgColor, fontSize) {
    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(centerX - width / 2, topY, width, height, 10);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, centerX, topY + height / 2 + 1);
    ctx.restore();
}

function drawFittedText(ctx, text, x, y, maxWidth, baseFontSize, fontFamily, bold = false, align = "left") {
    let size = baseFontSize;
    const prefix = bold ? "bold " : "";
    ctx.font = `${prefix}${size}px "${fontFamily}", sans-serif`;
    while (size > 18 && ctx.measureText(text).width > maxWidth) {
        size -= 2;
        ctx.font = `${prefix}${size}px "${fontFamily}", sans-serif`;
    }
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return ctx.measureText(text).width;
}

function drawMark(ctx, mark, centerX, y, textWidth, fontSize, textColor, gap) {
    ctx.save();
    ctx.strokeStyle = mark === "✕" ? "#c65b65" : textColor;
    ctx.lineWidth = mark === "✕" ? 3.5 : 3;
    ctx.globalAlpha = mark === "✕" ? 0.65 : 0.6;

    const rx = textWidth / 2 + gap / 2;
    const ry = fontSize * 0.72;

    if (mark === "〇") {
        ctx.beginPath();
        ctx.ellipse(centerX, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
    } else if (mark === "◎") {
        ctx.beginPath();
        ctx.ellipse(centerX, y, rx + 2, ry + 2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(centerX, y, Math.max(rx - 5, 6), Math.max(ry - 5, 5), 0, 0, Math.PI * 2);
        ctx.stroke();
    } else if (mark === "✕") {
        const halfW = Math.max(textWidth / 2 + 4, fontSize * 0.55);
        const halfH = fontSize * 0.48;
        ctx.beginPath();
        ctx.moveTo(centerX - halfW, y - halfH);
        ctx.lineTo(centerX + halfW, y + halfH);
        ctx.moveTo(centerX + halfW, y - halfH);
        ctx.lineTo(centerX - halfW, y + halfH);
        ctx.stroke();
    } else if (mark === "△") {
        const r = fontSize * 0.74;
        ctx.beginPath();
        ctx.moveTo(centerX, y - r);
        ctx.lineTo(centerX - r * 0.95, y + r * 0.68);
        ctx.lineTo(centerX + r * 0.95, y + r * 0.68);
        ctx.closePath();
        ctx.stroke();
    }

    ctx.restore();
}

// =========================ボタンを押したときに画像を生成==================
function drawProfile() {
    function getValue(id) {
        return document.getElementById(id).value || "";
    }

    // 画像サイズを固定
    canvas.width = 900;
    canvas.height = 1200;

    const selectedFont = document.getElementById("fontSelect").value;
    const mainColor = document.getElementById("bgColor").value;
    const subColor = lightenColor(mainColor, 0.3);
    const textColor = document.getElementById("textColor").value;

    // 背景
    ctx.fillStyle = lightenColor(mainColor, 0.9);
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // カード枠
    drawCard(ctx, 40, 40, 820, 370, 25, subColor);   // 基本プロフィール
    drawCard(ctx, 40, 420, 405, 736, 24, subColor);  // 部位・プレイ・連絡手段（縦並び）
    drawCard(ctx, 460, 420, 400, 736, 24, subColor); // 自己紹介 / フリースペース

    // ==================== 1. 基本プロフィール（元のレイアウト） ====================
    // アイコン（取得済みの場合のみ描画）
    if (profileAvatar) {
        const cx = 120;
        const cy = 114;
        const radius = 50;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        // 画像の中央を正方形にトリミングして円内に描画
        const imgW = profileAvatar.naturalWidth || profileAvatar.width;
        const imgH = profileAvatar.naturalHeight || profileAvatar.height;
        const side = Math.min(imgW, imgH);
        const sx = (imgW - side) / 2;
        const sy = (imgH - side) / 2;
        ctx.drawImage(profileAvatar, sx, sy, side, side, cx - radius, cy - radius, radius * 2, radius * 2);
        ctx.restore();

        // 枠線
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = subColor;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
    }

    // 名前
    ctx.fillStyle = textColor;
    const nameVal = getValue("name");
    if (profileAvatar) {
        const nameX = 188;
        const nameY = 144;
        const nameWidth = drawFittedText(ctx, nameVal, nameX, nameY, 325, 68, selectedFont, true, "left");
        const lineEnd = Math.min(nameX + Math.max(nameWidth + 10, 140), 515);
        drawLine(ctx, [nameX, nameY + 6], [lineEnd, nameY + 6], subColor, 5, 0.5);
    } else {
        const namePosition = { x: 80, y: 160, fontSize: 75 };
        ctx.font = `bold ${namePosition.fontSize}px "${selectedFont}"`;
        ctx.fillText(nameVal, namePosition.x, namePosition.y);

        const namelen = countChars(nameVal);
        drawLine(
            ctx,
            [namePosition.x + 2, namePosition.y + 5],
            [namePosition.x + 5 + namelen * namePosition.fontSize / 2, namePosition.y + 5],
            subColor,
            5,
            0.5
        );
    }

    // 年齢
    ctx.font = "20px sans-serif";
    ctx.fillStyle = subColor;
    ctx.fillText("年齢", 80, 230);

    ctx.font = `50px "${selectedFont}", ${selectedFont}`;
    ctx.fillStyle = textColor;
    const age = getValue("age");
    ctx.fillText(age, 90, 280);

    const agelen = countChars(age);
    if (agelen > 0) {
        drawLine(ctx, [80, 285], [95 + agelen * 25, 285], subColor, 5, 0.5);
    } else {
        drawLine(ctx, [80, 285], [95 + 4 * 25, 285], subColor, 5, 0.5);
    }

    // 活動エリア
    ctx.font = "20px sans-serif";
    ctx.fillStyle = subColor;
    ctx.fillText("活動エリア", 80, 340);

    ctx.font = `36px "${selectedFont}", sans-serif`;
    ctx.fillStyle = textColor;
    ctx.fillText(getValue("area"), 80, 390);

    const arealen = countChars(getValue("area"));
    if (arealen > 0) {
        drawLine(ctx, [75, 395], [90 + arealen * 18, 395], subColor, 5, 0.5);
    } else {
        drawLine(ctx, [75, 395], [85 + 10 * 18, 395], subColor, 5, 0.5);
    }

    // ぐり：ぐらの比率
    ctx.textAlign = "center";
    const ggPosition = { x: 650, y: 115, gap: 80, fontSize: 80 };
    ctx.font = "30px sans-serif";
    ctx.fillStyle = subColor;
    ctx.fillText("ぐり  ：  ぐら", ggPosition.x, ggPosition.y);

    ctx.font = `${ggPosition.fontSize - 10}px "${selectedFont}", sans-serif`;
    ctx.fillText(":", ggPosition.x, ggPosition.y + 75);

    ctx.textAlign = "right";
    ctx.font = `${ggPosition.fontSize}px "${selectedFont}", sans-serif`;
    ctx.fillStyle = textColor;
    ctx.fillText(getValue("guri") || "0", ggPosition.x - 35, ggPosition.y + ggPosition.gap);
    drawLine(
        ctx,
        [ggPosition.x - (ggPosition.fontSize - 5) * 1.5 - 5, 200],
        [ggPosition.x - (ggPosition.fontSize - 10) / 2, 200],
        subColor,
        5,
        0.5
    );

    ctx.textAlign = "left";
    ctx.fillText(getValue("gura") || "0", ggPosition.x + 35, ggPosition.y + ggPosition.gap);
    drawLine(
        ctx,
        [ggPosition.x + (ggPosition.fontSize - 5) * 1.5 + 5, 200],
        [ggPosition.x + (ggPosition.fontSize - 10) / 2, 200],
        subColor,
        5,
        0.5
    );

    // 性別
    ctx.textAlign = "center";
    ctx.font = "20px sans-serif";
    ctx.fillStyle = subColor;
    ctx.fillText("性別", 300, 230);

    ctx.font = `50px "${selectedFont}", sans-serif`;
    ctx.fillStyle = textColor;
    ctx.fillText(getValue("gender"), 350, 280);

    const genderlen = countChars(getValue("gender"));
    if (genderlen > 0) {
        drawLine(ctx, [350 - genderlen * 25 / 2, 285], [350 + genderlen * 25 / 2, 285], subColor, 5, 0.5);
    } else {
        drawLine(ctx, [350 - 2 * 25 / 2, 285], [350 + 4 * 25 / 2, 285], subColor, 5, 0.5);
    }

    // 募集相手
    const recruitPosition = {
        x: 550,
        y: 300,
        fontSize: 40,
        gap: 35,
        itemGap: 15,
        rowGap: 70
    };

    ctx.font = "20px sans-serif";
    ctx.fillStyle = subColor;
    ctx.fillText("募集相手", recruitPosition.x, recruitPosition.y - 40);

    const recruitRows = [
        ["紳士", "淑女"],
        ["両方", "募集なし"]
    ];

    ctx.font = `${recruitPosition.fontSize}px sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    const recruitSelect = document.getElementById("recruit");
    const selectedRecruit = Array.from(recruitSelect.selectedOptions)
        .map(option => option.textContent);

    recruitRows.forEach((row, rowIndex) => {
        let x = recruitPosition.x;
        const y = recruitPosition.y + rowIndex * recruitPosition.rowGap;

        row.forEach(option => {
            const textWidth = ctx.measureText(option).width;

            ctx.fillStyle = mainColor;
            ctx.fillText(option, x, y);

            ctx.globalAlpha = 0.5;
            if (selectedRecruit.includes(option)) {
                ctx.beginPath();
                ctx.ellipse(
                    x + textWidth / 2,
                    y,
                    textWidth / 2 + recruitPosition.gap / 2,
                    recruitPosition.fontSize * 0.8,
                    0,
                    0,
                    Math.PI * 2
                );
                ctx.strokeStyle = textColor;
                ctx.lineWidth = 3;
                ctx.stroke();
            }
            ctx.globalAlpha = 1;

            x += textWidth + recruitPosition.itemGap + recruitPosition.gap;
        });
    });

    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";

    // ==================== 2. 左列：部位・プレイ・連絡手段（縦並び） ====================
    const leftCenterX = 242.5;
    drawPillTitle(ctx, "部位のOK・NG", leftCenterX, 432, 300, 36, mainColor, 23);

    // 部位
    const partsRows = [
        ["頭", "耳", "首"],
        ["腕", "脇", "脇腹"],
        ["胸", "お腹", "背中"],
        ["お尻", "太もも", "足裏"],
        ["デリケートゾーン"]
    ];
    const partsPos = { centerX: leftCenterX, y: 496, fontSize: 24, gap: 22, itemGap: 12, rowGap: 38 };

    const selectedLikeParts = Array.from(document.querySelectorAll('input[name="like_parts"]:checked'))
        .map(input => input.nextElementSibling.textContent);
    const selectedDislikeParts = Array.from(document.querySelectorAll('input[name="dislike_parts"]:checked'))
        .map(input => input.nextElementSibling.textContent);

    ctx.font = `${partsPos.fontSize}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    partsRows.forEach((row, rowIndex) => {
        const y = partsPos.y + rowIndex * partsPos.rowGap;
        const widths = row.map(opt => ctx.measureText(opt).width);
        const totalWidth = widths.reduce((a, b) => a + b, 0) + (row.length - 1) * (partsPos.itemGap + partsPos.gap);
        let x = partsPos.centerX - totalWidth / 2;

        row.forEach((option, i) => {
            const w = widths[i];
            const cx = x + w / 2;
            ctx.fillStyle = mainColor;
            ctx.fillText(option, cx, y);
            if (selectedLikeParts.includes(option)) {
                drawMark(ctx, "〇", cx, y, w, partsPos.fontSize, textColor, partsPos.gap);
            }
            if (selectedDislikeParts.includes(option)) {
                drawMark(ctx, "✕", cx, y, w, partsPos.fontSize, textColor, partsPos.gap);
            }
            x += w + partsPos.itemGap + partsPos.gap;
        });
    });



    // 区切り線（部位とプレイの間）


    // プレイ・シチュエーション
    drawPillTitle(ctx, "プレイのOK・NG", leftCenterX, 688, 300, 36, mainColor, 23);

    const situRows = [
        ["ハードプレイ", "ソフトプレイ"],
        ["フェザータッチ", "目隠し"],
        ["ローション・オイル"],
        ["パウダー", "ブラシ"],
        ["脱衣", "罰ゲーム", "言葉責め"],
        ["仕返し", "人力拘束"],
        ["精神拘束", "拘束具"]
    ];
    const situPos = { centerX: leftCenterX, y: 752, fontSize: 22, gap: 20, itemGap: 12, rowGap: 35 };

    const selectedLikeSitu = Array.from(document.querySelectorAll('input[name="like_situation"]:checked'))
        .map(input => input.nextElementSibling.textContent);
    const selectedDislikeSitu = Array.from(document.querySelectorAll('input[name="dislike_situation"]:checked'))
        .map(input => input.nextElementSibling.textContent);

    ctx.font = `${situPos.fontSize}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    situRows.forEach((row, rowIndex) => {
        const y = situPos.y + rowIndex * situPos.rowGap;
        const widths = row.map(opt => ctx.measureText(opt).width);
        const totalWidth = widths.reduce((a, b) => a + b, 0) + (row.length - 1) * (situPos.itemGap + situPos.gap);
        let x = situPos.centerX - totalWidth / 2;

        row.forEach((option, i) => {
            const w = widths[i];
            const cx = x + w / 2;
            ctx.fillStyle = mainColor;
            ctx.fillText(option, cx, y);
            if (selectedLikeSitu.includes(option)) {
                drawMark(ctx, "〇", cx, y, w, situPos.fontSize, textColor, situPos.gap);
            }
            if (selectedDislikeSitu.includes(option)) {
                drawMark(ctx, "✕", cx, y, w, situPos.fontSize, textColor, situPos.gap);
            }
            x += w + situPos.itemGap + situPos.gap;
        });
    });

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    // 連絡・その他（左列下部）

    drawPillTitle(ctx, "連絡・その他", leftCenterX, 1002, 300, 36, mainColor, 23);

    const contactPos = { centerX: leftCenterX, y: 1068, fontSize: 25, rowGap: 44, itemGap: 24, gap: 18 };
    const contactRows = [
        ["LINE", "DM", "インスタ"],
        ["イメプ", "その他", "会う"]
    ];
    const contactIds = {
        "DM": "dm",
        "インスタ": "insta",
        "LINE": "line",
        "イメプ": "imagePlay",
        "その他": "other",
        "会う": "meeting"
    };

    ctx.font = `${contactPos.fontSize}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    contactRows.forEach((row, rowIndex) => {
        const y = contactPos.y + rowIndex * contactPos.rowGap;
        const widths = row.map(opt => ctx.measureText(opt).width);
        const totalWidth = widths.reduce((a, b) => a + b, 0) + (row.length - 1) * (contactPos.itemGap + contactPos.gap);
        let x = contactPos.centerX - totalWidth / 2;

        row.forEach((option, i) => {
            const w = widths[i];
            const cx = x + w / 2;
            const value = document.getElementById(contactIds[option]).value;

            let mark = "";
            if (value === "OK") mark = "〇";
            else if (value === "NG") mark = "✕";
            else if (value === "仲良くなってから") mark = "△";
            else if (value === "歓迎") mark = "◎";

            ctx.fillStyle = mainColor;
            ctx.fillText(option, cx, y);

            if (mark !== "") {
                drawMark(ctx, mark, cx, y, w, contactPos.fontSize, textColor, contactPos.gap);
            }

            x += w + contactPos.itemGap + contactPos.gap;
        });
    });

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    // ==================== 3. 右列：自己紹介 / フリースペース ====================
    const rightCenterX = 660;
    drawPillTitle(ctx, "自己紹介 / フリースペース", rightCenterX, 434, 340, 42, mainColor, 23);

    const selfIntroText = getValue("introduction");
    let introLineHeight = 36;
    ctx.font = `26px "${selectedFont}", sans-serif`;
    let introLines = wrapTextByWidth(ctx, selfIntroText, 348);
    if (introLines.length > 17) {
        introLineHeight = 28;
        ctx.font = `21px "${selectedFont}", sans-serif`;
        introLines = wrapTextByWidth(ctx, selfIntroText, 348).slice(0, 22);
    }
    ctx.fillStyle = textColor;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    introLines.forEach((line, index) => {
        ctx.fillText(line, 486, 496 + index * introLineHeight);
    });

    // フッター
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#0b0b0b4c";
    ctx.textAlign = "center";
    ctx.font = "20px sans-serif";
    ctx.fillText("製作： そーた @sugoku_pidahan", 450, 1184);
    ctx.textAlign = "left";
}

let profileAvatar = null;

document.querySelectorAll("input, select, textarea").forEach(element => {
    if (
        element.id === "generate" ||
        element.id === "fontSelect" ||
        element.id === "xId" ||
        element.id === "iconFile"
    ) return;

    element.addEventListener("input", drawProfileWithFont);
    element.addEventListener("change", drawProfileWithFont);
});

// ===== Xアイコン取得 & ローカル画像読み込み（GitHub Pages対応・CORS安全） =====
(function setupXAvatar() {
    const xIdInput = document.getElementById("xId");
    const fetchBtn = document.getElementById("fetchXIcon");
    const clearBtn = document.getElementById("clearXIcon");
    const fileInput = document.getElementById("iconFile");
    const statusEl = document.getElementById("xIconStatus");
    if (!xIdInput || !fetchBtn || !clearBtn || !fileInput || !statusEl) return;

    function setStatus(message, isError = false) {
        statusEl.textContent = message;
        statusEl.classList.toggle("is-error", isError);
    }

    function extractUsername(raw) {
        let text = raw.trim();
        if (!text) return "";
        text = text.replace(/^https?:\/\/(www\.)?(x\.com|twitter\.com)\//i, "");
        text = text.split(/[/?#]/)[0];
        text = text.replace(/^@+/, "");
        return text;
    }

    function loadCorsSafeImage(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
                // Canvas保存時にTainted Canvasにならないか事前チェック
                try {
                    const testCanvas = document.createElement("canvas");
                    testCanvas.width = 16;
                    testCanvas.height = 16;
                    const testCtx = testCanvas.getContext("2d");
                    testCtx.drawImage(img, 0, 0, 16, 16);
                    testCanvas.toDataURL();
                    resolve(img);
                } catch (err) {
                    reject(err);
                }
            };
            img.onerror = () => reject(new Error("Image load failed"));
            img.src = url;
        });
    }

    async function fetchAvatar() {
        const username = extractUsername(xIdInput.value);
        if (!username) {
            setStatus("X IDを入力してください", true);
            return;
        }

        xIdInput.value = username;
        fetchBtn.disabled = true;
        setStatus("アイコンを取得中...");

        const encoded = encodeURIComponent(username);
        const candidates = [
            `https://unavatar.io/x/${encoded}?fallback=false`,
            `https://unavatar.io/twitter/${encoded}?fallback=false`
        ];

        let loaded = null;
        for (const url of candidates) {
            try {
                loaded = await loadCorsSafeImage(url);
                break;
            } catch {
                // 次の候補を試す
            }
        }

        fetchBtn.disabled = false;

        if (loaded) {
            profileAvatar = loaded;
            clearBtn.hidden = false;
            setStatus(`@${username} のアイコンを表示中`);
            drawProfile();
        } else {
            setStatus("取得できませんでした。ID確認か画像ファイルをお試しください", true);
        }
    }

    fetchBtn.addEventListener("click", fetchAvatar);
    xIdInput.addEventListener("keydown", e => {
        if (e.key === "Enter") {
            e.preventDefault();
            fetchAvatar();
        }
    });

    clearBtn.addEventListener("click", () => {
        profileAvatar = null;
        fileInput.value = "";
        clearBtn.hidden = true;
        setStatus("");
        drawProfile();
    });

    fileInput.addEventListener("change", () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;

        const objectUrl = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(objectUrl);
            profileAvatar = img;
            clearBtn.hidden = false;
            setStatus("選択した画像を表示中");
            drawProfile();
        };
        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            setStatus("画像の読み込みに失敗しました", true);
        };
        img.src = objectUrl;
    });
})();

drawProfileWithFont();
fontSelect.addEventListener("change", drawProfileWithFont);

document.getElementById("downloadImage").addEventListener("click", function () {
    const canvas = document.getElementById("profileCanvas");

    canvas.toBlob(function (blob) {
        if (!blob) {
            alert("画像の作成に失敗しました。");
            return;
        }

        const fileName = "ぐりぐらプロフィール.png";

        // 通常のダウンロード（PC・共有できない環境用）
        function downloadFallback() {
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }

        // スマホ(タッチ端末)では共有メニューを開く → 「画像を保存」で写真に保存できる
        const isTouch = window.matchMedia("(pointer: coarse)").matches;
        const file = new File([blob], fileName, { type: "image/png" });

        if (isTouch && navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file] }).catch(error => {
                // 共有をキャンセルしただけなら何もしない
                if (error.name !== "AbortError") {
                    downloadFallback();
                }
            });
        } else {
            downloadFallback();
        }
    }, "image/png");
});

// ===== フォント選択：各フォントの見本ボタンを作る =====
(function buildFontPicker() {
    const picker = document.getElementById("fontPicker");
    if (!picker) return;

    function updateSelected() {
        picker.querySelectorAll(".font-chip").forEach(chip => {
            const selected = chip.dataset.font === fontSelect.value;
            chip.classList.toggle("is-selected", selected);
            chip.setAttribute("aria-selected", selected);
        });
    }

    fontSelect.querySelectorAll("optgroup").forEach(group => {
        const title = document.createElement("div");
        title.className = "font-group-title";
        title.textContent = group.label;
        picker.appendChild(title);

        const list = document.createElement("div");
        list.className = "font-group";

        group.querySelectorAll("option").forEach(option => {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = "font-chip";
            chip.dataset.font = option.value;
            chip.setAttribute("role", "option");

            const sample = document.createElement("span");
            sample.className = "font-sample";
            sample.style.fontFamily = `"${option.value}", sans-serif`;
            sample.textContent = "あいう Abc";

            const name = document.createElement("span");
            name.className = "font-name";
            name.textContent = option.textContent;

            chip.append(sample, name);
            chip.addEventListener("click", () => {
                fontSelect.value = option.value;
                updateSelected();
                drawProfileWithFont(); // フォント読み込みを待ってから再描画
            });

            list.appendChild(chip);
        });

        picker.appendChild(list);
    });

    updateSelected();
})();

// ===== スマホ用：編集 / プレビュー の切り替え =====
document.body.dataset.view = "edit";

document.querySelectorAll(".mobile-tab").forEach(button => {
    button.addEventListener("click", () => {
        document.body.dataset.view = button.dataset.view;

        document.querySelectorAll(".mobile-tab").forEach(tab => {
            tab.classList.toggle("is-active", tab === button);
        });

        window.scrollTo({ top: 0 });
    });
});

// ===== ご意見をくれた方々 ===== /// # thanks
(function setupThanks() {
    // ここに追加していく（xid は @ なしで書く）
    const contributors = [
        { name: "れー｜くすぐり さん", xid: "ray_tkl" },
        { name: "Rio さん", xid: "gBL9IOForW33685" },
    ];

    const dialog = document.getElementById("thanksDialog");
    const list = document.getElementById("thanksList");
    if (!dialog || !list) return;

    contributors.forEach(person => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = `https://x.com/${encodeURIComponent(person.xid)}`;
        a.target = "_blank";
        a.rel = "noopener noreferrer";

        const name = document.createElement("span");
        name.className = "t-name";
        name.textContent = person.name;

        const id = document.createElement("span");
        id.className = "t-id";
        id.textContent = `@${person.xid}`;

        a.append(name, id);
        li.appendChild(a);
        list.appendChild(li);
    });

    document.getElementById("thanksBtn").addEventListener("click", () => dialog.showModal());
    document.getElementById("thanksClose").addEventListener("click", () => dialog.close());

    // 背景（ポップアップの外側）をタップしても閉じる
    dialog.addEventListener("click", e => {
        if (e.target === dialog) dialog.close();
    });
})();
